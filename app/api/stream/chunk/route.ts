import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import os from "os";
import { getSession, saveSession } from "../session.store";
import { LOG_PREFIX } from "@/lib/constants";
import { transcribe } from "@/services/whisperPool";
import type { TranscriptSegment } from "@/types/recording";

const CHUNK_DURATION = 6; // seconds per chunk (matches frontend timeslice)
const EXTRACT_PAD = 2;    // extra seconds to extract (overlap safety margin)

function findFfmpeg(): string | null {
  const candidates = [
    path.join(process.cwd(), "ffmpeg", "bin", "ffmpeg.exe"),
    path.join(process.cwd(), "ffmpeg", "ffmpeg.exe"),
    "ffmpeg",
    "ffmpeg.exe",
  ];
  for (const p of candidates) {
    try { if (fs.existsSync(p)) return p; } catch {}
  }
  return null;
}

/** Extract the latest audio segment from accumulated.webm as a WAV file */
function extractLatestAudio(accumulatedPath: string, outPath: string, chunkIndex: number): Promise<boolean> {
  return new Promise((resolve) => {
    const ffmpeg = findFfmpeg();
    if (!ffmpeg) { resolve(false); return; }

    const startTime = Math.max(0, (chunkIndex - 1) * CHUNK_DURATION - EXTRACT_PAD);
    const duration = CHUNK_DURATION + EXTRACT_PAD * 2;

    const proc = spawn(ffmpeg, [
      "-ss", String(startTime),
      "-i", accumulatedPath,
      "-t", String(duration),
      "-ar", "16000",
      "-ac", "1",
      "-y", outPath,
    ], { stdio: ["ignore", "pipe", "pipe"] });

    let stderr = "";
    proc.stderr.on("data", (d: string) => { stderr += d; });

    proc.on("error", () => resolve(false));
    proc.on("close", (code: number | null) => {
      if (code === 0 && fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
        resolve(true);
      } else {
        console.log(`[STREAM] ffmpeg extract failed (code=${code}): ${stderr.slice(0, 200)}`);
        resolve(false);
      }
    });
  });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const sessionId = formData.get("sessionId") as string | null;

    if (!file || !sessionId) {
      return NextResponse.json(
        { success: false, error: "缺少 file 或 sessionId" },
        { status: 400 }
      );
    }

    const session = getSession(sessionId);
    if (!session || !session.isActive) {
      return NextResponse.json(
        { success: false, error: "Session 不存在或已结束" },
        { status: 404 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) {
      return NextResponse.json(
        { success: true, data: { segments: session.segments, fullText: session.fullText, duration: session.segments.length * 4 } },
      );
    }

    // Ensure session directory
    const sessionDir = path.join(process.cwd(), "uploads", "stream", sessionId);
    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }

    session.chunkCount += 1;
    const chunkIndex = session.chunkCount;

    // Save individual chunk for archival
    const chunkPath = path.join(sessionDir, `chunk_${chunkIndex}.webm`);
    fs.writeFileSync(chunkPath, buffer);

    // Accumulate into a single valid webm (raw byte append = valid webm stream)
    const accumulatedPath = path.join(sessionDir, "accumulated.webm");
    const prevAccumulatedSize = fs.existsSync(accumulatedPath)
      ? fs.statSync(accumulatedPath).size
      : 0;
    fs.appendFileSync(accumulatedPath, buffer);

    console.log(`[STREAM] Session ${sessionId}, chunk #${chunkIndex}, size: ${buffer.length} bytes`);

    // Individual chunks from browser MediaRecorder lack EBML headers and
    // cannot be decoded directly. Extract the latest segment from the
    // accumulated.webm (which IS valid) using ffmpeg, then transcribe.
    let chunkText = "";
    const extractPath = path.join(os.tmpdir(), `tingji_extract_${sessionId}_${chunkIndex}.wav`);

    try {
      const extracted = await extractLatestAudio(accumulatedPath, extractPath, chunkIndex);

      if (extracted && fs.statSync(extractPath).size > 1000) {
        chunkText = await transcribe(extractPath, session.language);
      } else {
        // Fallback: use accumulated.webm directly (works for all chunk indices
        // since accumulated.webm always has valid EBML headers from chunk_1)
        chunkText = await transcribe(accumulatedPath, session.language);
      }
    } finally {
      try { if (fs.existsSync(extractPath)) fs.unlinkSync(extractPath); } catch {}
    }

    // If whisper returned text, append it to the running transcript
    if (chunkText) {
      let speaker = "Speaker 1";
      if (session.segments.length > 0) {
        const prevSpeaker = session.segments[session.segments.length - 1].speaker;
        speaker = prevSpeaker === "Speaker 1" ? "Speaker 2" : "Speaker 1";
      }

      const segment: TranscriptSegment = {
        id: `seg_${sessionId}_${chunkIndex}`,
        speaker,
        text: chunkText,
        startTime: session.segments.length > 0
          ? session.segments[session.segments.length - 1].endTime
          : 0,
        endTime: chunkIndex * CHUNK_DURATION,
        isPartial: true,
      };

      session.segments.push(segment);
      session.fullText = session.segments.map(s => s.text).join("\n");
    }

    saveSession(session);

    return NextResponse.json({
      success: true,
      data: {
        segments: session.segments,
        fullText: session.fullText,
        duration: chunkIndex * CHUNK_DURATION,
      },
    });
  } catch (error) {
    console.error(`${LOG_PREFIX.ERROR} Stream chunk error:`, error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "分片处理失败" },
      { status: 500 }
    );
  }
}
