import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

import { LOG_PREFIX, MAX_FILE_SIZE, ALLOWED_AUDIO_TYPES } from "@/lib/constants";

export async function POST(request: NextRequest) {
  let tempFilePath: string | null = null;

  try {
    // 1. 解析 multipart/form-data
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      console.log(`${LOG_PREFIX.UPLOAD} 未收到文件`);
      return NextResponse.json(
        { success: false, error: "请上传音频文件" },
        { status: 400 }
      );
    }

    console.log(`${LOG_PREFIX.UPLOAD} 收到文件: ${file.name} (${file.size} bytes)`);

    // 2. 文件大小校验
    if (file.size > MAX_FILE_SIZE) {
      console.log(`${LOG_PREFIX.UPLOAD} 文件过大: ${file.size}`);
      return NextResponse.json(
        { success: false, error: "文件大小超过限制 (最大 50MB)" },
        { status: 400 }
      );
    }

    // 3. 文件类型校验
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_AUDIO_TYPES.includes(ext)) {
      console.log(`${LOG_PREFIX.UPLOAD} 不支持的文件类型: ${ext}`);
      return NextResponse.json(
        { success: false, error: `不支持的音频格式: ${ext}，仅支持 webm/wav/mp3` },
        { status: 400 }
      );
    }

    // 4. 保存到 uploads 目录
    const uploadsDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const fileName = `recording_${Date.now()}.${ext}`;
    tempFilePath = path.join(uploadsDir, fileName);

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(tempFilePath, buffer);
    console.log(`${LOG_PREFIX.UPLOAD} 文件已保存: ${tempFilePath}`);

    // 5. 调用 Python Whisper
    const transcript = await runWhisperTranscribe(tempFilePath);

    console.log(`${LOG_PREFIX.TRANSCRIBE} 转写成功，文本长度: ${transcript.length}`);

    // 6. 返回成功结果
    return NextResponse.json({
      success: true,
      data: {
        transcript,
      },
    });

  } catch (error) {
    console.error(`${LOG_PREFIX.ERROR} 转写失败:`, error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Whisper 转写失败",
      },
      { status: 500 }
    );
  } finally {
    // 7. 清理临时文件
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
        console.log(`${LOG_PREFIX.UPLOAD} 临时文件已删除: ${tempFilePath}`);
      } catch (cleanupError) {
        console.error(`${LOG_PREFIX.ERROR} 删除临时文件失败:`, cleanupError);
      }
    }
  }
}

function runWhisperTranscribe(audioFilePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");
    const scriptPath = path.join(process.cwd(), "python", "whisper_transcribe.py");

    console.log(`${LOG_PREFIX.PYTHON} 启动: ${pythonPath} ${scriptPath} ${audioFilePath}`);

    const pythonProcess = spawn(pythonPath, [scriptPath, audioFilePath], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    // 必须设置 UTF-8 编码
    pythonProcess.stdout.setEncoding("utf-8");
    pythonProcess.stderr.setEncoding("utf-8");

    let stdoutData = "";
    let stderrData = "";

    pythonProcess.stdout.on("data", (data: string) => {
      stdoutData += data;
      console.log(`${LOG_PREFIX.STDOUT} ${data.trim()}`);
    });

    pythonProcess.stderr.on("data", (data: string) => {
      stderrData += data;
      console.log(`${LOG_PREFIX.STDERR} ${data.trim()}`);
    });

    pythonProcess.on("error", (err: Error) => {
      console.error(`${LOG_PREFIX.ERROR} Python 进程启动失败:`, err);
      reject(new Error("无法启动 Python 进程"));
    });

    pythonProcess.on("close", (code: number | null) => {
      console.log(`${LOG_PREFIX.PYTHON} 进程退出，code: ${code}`);

      // 优先尝试解析 stdout JSON（Python 总是先输出 JSON 再退出）
      if (stdoutData.trim()) {
        try {
          const result = JSON.parse(stdoutData.trim());

          if (result.success && result.transcript && result.transcript.trim().length > 0) {
            // 成功
            resolve(result.transcript);
            return;
          }

          // stdout 有 JSON 但 success=false
          if (!result.success) {
            reject(new Error(result.error || "Whisper 转写失败"));
            return;
          }
        } catch {
          // JSON 解析失败，继续使用 exit code 判断
        }
      }

      // stdout 为空或无法解析 JSON
      if (code !== 0) {
        console.error(`${LOG_PREFIX.ERROR} Python stderr: ${stderrData}`);
        reject(new Error(`Whisper 转写失败 (exit code: ${code})`));
        return;
      }

      console.error(`${LOG_PREFIX.ERROR} stdout 为空`);
      console.error(`${LOG_PREFIX.STDERR} ${stderrData}`);
      reject(new Error("Whisper 无输出"));
    });
  });
}
