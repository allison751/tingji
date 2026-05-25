import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import { getSession, saveSession, deleteSession } from "../session.store";
import { LOG_PREFIX } from "@/lib/constants";
import type { TranscriptSegment } from "@/types/recording";

export async function POST(request: NextRequest) {
  try {
    let body: { sessionId?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "请求格式错误" },
        { status: 400 }
      );
    }

    const { sessionId } = body;
    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "缺少 sessionId" },
        { status: 400 }
      );
    }

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Session 不存在" },
        { status: 404 }
      );
    }

    session.isActive = false;
    saveSession(session);

    if (session.chunkCount === 0) {
      deleteSession(sessionId);
      return NextResponse.json({
        success: true,
        data: { segments: [], fullText: "", duration: 0 },
      });
    }

    // Use accumulated.webm (raw byte append of all chunks = valid webm,
    // since browser MediaRecorder first chunk includes EBML header)
    const sessionDir = path.join(process.cwd(), "uploads", "stream", sessionId);
    const accumulatedPath = path.join(sessionDir, "accumulated.webm");
    const audioFile = fs.existsSync(accumulatedPath) && fs.statSync(accumulatedPath).size > 0
      ? accumulatedPath
      : (() => {
          // Fallback: find first chunk
          try {
            const dir = fs.readdirSync(sessionDir);
            const chunk = dir.find(f => f.endsWith('.webm'));
            return chunk ? path.join(sessionDir, chunk) : accumulatedPath;
          } catch { return accumulatedPath; }
        })();

    console.log(`[STREAM] Using audio file: ${audioFile} (${fs.existsSync(audioFile) ? fs.statSync(audioFile).size + " bytes" : "NOT FOUND"})`);

    let finalText = session.fullText;
    let diarizedSegments: TranscriptSegment[] = [];
    let speakerCount = 1;

    try {
      const diarizeResult = await runDiarization(audioFile, session.language);
      if (diarizeResult.segments.length > 0) {
        diarizedSegments = diarizeResult.segments;
        finalText = diarizeResult.fullText || session.fullText;
        speakerCount = diarizeResult.speakerCount || 1;
      }
    } catch (err) {
      console.error(`[STREAM] Diarization failed, using incremental results:`, err);
      diarizedSegments = session.segments.map((seg) => ({
        ...seg,
        isPartial: false,
      }));
    }

    session.fullText = finalText || session.fullText;
    session.segments = diarizedSegments;
    saveSession(session);

    console.log(`[STREAM] Session finalized: ${sessionId}, speakers: ${speakerCount}, segments: ${diarizedSegments.length}`);

    // Schedule cleanup after 1 minute
    setTimeout(() => {
      deleteSession(sessionId);
    }, 60_000);

    return NextResponse.json({
      success: true,
      data: {
        segments: diarizedSegments,
        fullText: session.fullText,
        duration: session.chunkCount * 3,
        speakerCount,
      },
    });
  } catch (error) {
    console.error(`${LOG_PREFIX.ERROR} Stream finalize error:`, error);
    return NextResponse.json(
      { success: false, error: "完成转录失败" },
      { status: 500 }
    );
  }
}

interface DiarizeOutput {
  segments: TranscriptSegment[];
  fullText: string;
  duration: number;
  speakerCount: number;
}

function runDiarization(filePath: string, language: string): Promise<DiarizeOutput> {
  return new Promise((resolve, reject) => {
    const pythonPath = path.join(process.cwd(), "venv", "Scripts", "python.exe");
    const scriptPath = path.join(process.cwd(), "python", "simple_diarize.py");
    const lang = language === "auto" ? "auto" : language;

    const pythonProcess = spawn(pythonPath, [scriptPath, filePath, lang], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    pythonProcess.stdout.setEncoding("utf-8");
    pythonProcess.stderr.setEncoding("utf-8");
    let stdoutData = "";
    let stderrData = "";

    pythonProcess.stdout.on("data", (data: string) => { stdoutData += data; });
    pythonProcess.stderr.on("data", (data: string) => { stderrData += data; });

    // Longer timeout for full audio diarization (2 minutes)
    const timer = setTimeout(() => {
      pythonProcess.kill();
      console.error(`[STREAM] Diarization timeout. stderr so far: ${stderrData.slice(0, 300)}`);
      reject(new Error("Diarization 超时"));
    }, 120_000);

    pythonProcess.on("error", (err) => {
      clearTimeout(timer);
      console.error(`[STREAM] Python process error:`, err);
      reject(new Error(`无法启动 Python 进程: ${err.message}`));
    });

    pythonProcess.on("close", (code: number | null) => {
      clearTimeout(timer);
      console.log(`[STREAM] Python diarize exited with code ${code}`);
      console.log(`[STREAM] stdout (${stdoutData.length} chars): ${stdoutData.slice(0, 200)}`);
      console.log(`[STREAM] stderr (${stderrData.length} chars): ${stderrData.slice(0, 300)}`);

      if (stdoutData.trim()) {
        try {
          const result = JSON.parse(stdoutData.trim());
          if (result.success) {
            resolve({
              segments: result.segments || [],
              fullText: result.fullText || "",
              duration: result.duration || 0,
              speakerCount: result.speakerCount || 1,
            });
            return;
          }
          console.error(`[STREAM] Diarization result.success=false: ${result.error || "unknown"}`);
          reject(new Error(result.error || "Diarization failed"));
          return;
        } catch (parseErr) {
          console.error(`[STREAM] JSON parse error: ${parseErr}. Raw: ${stdoutData.slice(0, 500)}`);
        }
      } else {
        console.error(`[STREAM] No stdout from Python. stderr: ${stderrData.slice(0, 500)}`);
      }
      reject(new Error(`Diarization failed (exit=${code}, stderr=${stderrData.slice(0, 100)})`));
    });
  });
}