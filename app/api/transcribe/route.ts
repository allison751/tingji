import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

import { LOG_PREFIX } from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    // Accept JSON body with fileId
    let body: { fileId?: string; language?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "请求格式错误，需要 JSON body" },
        { status: 400 }
      );
    }

    const { fileId, language } = body;

    if (!fileId) {
      return NextResponse.json(
        { success: false, error: "缺少 fileId 参数" },
        { status: 400 }
      );
    }

    // Prevent path traversal
    if (fileId.includes("..") || fileId.includes("/") || fileId.includes("\\")) {
      return NextResponse.json(
        { success: false, error: "无效的 fileId" },
        { status: 400 }
      );
    }

    // Find the uploaded file (extension may vary)
    const uploadsDir = path.join(process.cwd(), "uploads");
    const allowedExts = ["webm", "wav", "mp3", "mp4", "flac"];
    let filePath: string | null = null;
    for (const ext of allowedExts) {
      const candidate = path.join(uploadsDir, `${fileId}.${ext}`);
      if (fs.existsSync(candidate)) {
        filePath = candidate;
        break;
      }
    }

    if (!filePath) {
      return NextResponse.json(
        { success: false, error: `文件不存在: ${fileId}` },
        { status: 404 }
      );
    }

    // Check file before transcribing
    const fileStats = fs.statSync(filePath);
    console.log(`${LOG_PREFIX.TRANSCRIBE} 开始转写: ${filePath} (${fileStats.size} bytes)`);

    if (fileStats.size < 100) {
      return NextResponse.json(
        { success: false, error: `音频文件太小 (${fileStats.size} bytes)，可能录音未成功` },
        { status: 400 }
      );
    }

    // Run Python Whisper
    const transcript = await runWhisperTranscribe(filePath, language || "zh");

    console.log(`${LOG_PREFIX.TRANSCRIBE} 转写成功，文本长度: ${transcript.length}`);

    // Clean up temp file
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
        console.log(`${LOG_PREFIX.UPLOAD} 临时文件已删除: ${filePath}`);
      } catch (cleanupError) {
        console.error(`${LOG_PREFIX.ERROR} 删除临时文件失败:`, cleanupError);
      }
    }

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
  }
}

function runWhisperTranscribe(audioFilePath: string, language: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");
    const scriptPath = path.join(process.cwd(), "python", "whisper_transcribe.py");

    console.log(`${LOG_PREFIX.PYTHON} 启动: ${pythonPath} ${scriptPath} ${audioFilePath} ${language}`);

    const pythonProcess = spawn(pythonPath, [scriptPath, audioFilePath, language], {
      stdio: ["ignore", "pipe", "pipe"],
    });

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

      if (stdoutData.trim()) {
        try {
          const result = JSON.parse(stdoutData.trim());

          if (result.success && result.transcript && result.transcript.trim().length > 0) {
            resolve(result.transcript);
            return;
          }

          if (!result.success) {
            reject(new Error(result.error || "Whisper 转写失败"));
            return;
          }
        } catch {
          // JSON 解析失败，继续使用 exit code 判断
        }
      }

      if (code !== 0) {
        console.error(`${LOG_PREFIX.ERROR} Python stderr: ${stderrData}`);
        const detail = stderrData.trim() ? ` (${stderrData.trim().slice(0, 200)})` : "";
        reject(new Error(`Whisper 转写失败 (exit code: ${code})${detail}`));
        return;
      }

      console.error(`${LOG_PREFIX.ERROR} stdout 为空`);
      console.error(`${LOG_PREFIX.STDERR} ${stderrData}`);
      const detail = stderrData.trim() ? ` (${stderrData.trim().slice(0, 200)})` : "";
      reject(new Error(`Whisper 无输出${detail}`));
    });
  });
}
