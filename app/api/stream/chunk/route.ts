import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import os from "os";
import { getSession, saveSession } from "../session.store";
import { LOG_PREFIX } from "@/lib/constants";
import { transcribe } from "@/services/whisperPool";
import type { TranscriptSegment } from "@/types/recording";

const CHUNK_DURATION = 6;    // seconds per chunk (matches frontend timeslice)
const EXTRACT_SECS = 6;      // extract this many seconds for transcription
const WAV_BYTES_PER_SEC = 16000 * 1 * 2; // 16kHz mono 16-bit = 32000 bytes/s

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

/** Convert a single webm chunk to WAV, prepending header bytes if needed */
function chunkToWav(chunkPath: string, wavPath: string, headerPath: string | null): Promise<boolean> {
  return new Promise((resolve) => {
    const ffmpeg = findFfmpeg();
    if (!ffmpeg) { resolve(false); return; }

    let inputPath = chunkPath;
    let tmpInput: string | null = null;

    if (headerPath && fs.existsSync(headerPath)) {
      const header = fs.readFileSync(headerPath);
      const data = fs.readFileSync(chunkPath);
      tmpInput = path.join(os.tmpdir(), `tingji_comb_${Date.now()}.webm`);
      fs.writeFileSync(tmpInput, Buffer.concat([header, data]));
      inputPath = tmpInput;
    }

    const proc = spawn(ffmpeg, [
      "-i", inputPath, "-ar", "16000", "-ac", "1", "-y", wavPath,
    ], { stdio: ["ignore", "pipe", "pipe"] });

    proc.on("error", () => {
      if (tmpInput) try { fs.unlinkSync(tmpInput); } catch {}
      resolve(false);
    });
    proc.on("close", (code: number | null) => {
      if (tmpInput) try { fs.unlinkSync(tmpInput); } catch {}
      resolve(code === 0 && fs.existsSync(wavPath) && fs.statSync(wavPath).size > 1000);
    });
  });
}

/** Extract the last N seconds from a WAV file (O(1) — fixed frame size).
 *  Returns a path to a temp WAV file with a valid header. */
function extractTailWav(wavPath: string, seconds: number, outPath: string): boolean {
  try {
    const dataSize = fs.statSync(wavPath).size - 44; // skip WAV header
    const extractBytes = seconds * WAV_BYTES_PER_SEC;
    const startByte = 44 + Math.max(0, dataSize - extractBytes);
    const length = Math.min(extractBytes, dataSize);

    const fd = fs.openSync(wavPath, "r");
    const buf = Buffer.alloc(length);
    fs.readSync(fd, buf, 0, length, startByte);
    fs.closeSync(fd);

    // Write WAV header + extracted PCM data
    const header = buildWavHeader(length);
    fs.writeFileSync(outPath, Buffer.concat([header, buf]));
    return true;
  } catch {
    return false;
  }
}

function buildWavHeader(dataSize: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);        // chunk size
  header.writeUInt16LE(1, 20);         // PCM
  header.writeUInt16LE(1, 22);         // mono
  header.writeUInt32LE(16000, 24);     // sample rate
  header.writeUInt32LE(32000, 28);     // byte rate
  header.writeUInt16LE(2, 32);         // block align
  header.writeUInt16LE(16, 34);        // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  return header;
}

/** Remove overlapping prefix from newText relative to prevText */
function trimOverlap(prevText: string, newText: string): string {
  if (!prevText || !newText) return newText;
  const prevWords = prevText.split(/\s+/);
  const newWords = newText.split(/\s+/);
  const maxOverlap = Math.min(prevWords.length, newWords.length, 6);
  for (let n = maxOverlap; n >= 1; n--) {
    if (prevWords.slice(-n).join(" ") === newWords.slice(0, n).join(" ")) {
      return newWords.slice(n).join(" ").trim();
    }
  }
  // Character-level overlap for Chinese / mixed text
  const minLen = Math.min(prevText.length, newText.length);
  for (let n = Math.min(minLen, 30); n >= 3; n--) {
    if (prevText.endsWith(newText.substring(0, n))) {
      return newText.substring(n).trim();
    }
  }
  return newText;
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
      return NextResponse.json({
        success: true,
        data: { segments: session.segments, fullText: session.fullText, duration: session.segments.length * 4 },
      });
    }

    const sessionDir = path.join(process.cwd(), "uploads", "stream", sessionId);
    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }

    // Derive chunk index from filesystem (avoids race conditions)
    const existingChunks = fs.readdirSync(sessionDir).filter(f => /^chunk_\d+\.webm$/.test(f)).length;
    session.chunkCount = existingChunks + 1;
    const chunkIndex = session.chunkCount;

    // Save individual chunk
    const chunkPath = path.join(sessionDir, `chunk_${chunkIndex}.webm`);
    fs.writeFileSync(chunkPath, buffer);

    // Accumulate webm (for finalize)
    const accumulatedPath = path.join(sessionDir, "accumulated.webm");
    fs.appendFileSync(accumulatedPath, buffer);

    // Save header from first chunk for later chunks
    const headerPath = path.join(sessionDir, "header.bin");
    if (chunkIndex === 1) {
      fs.writeFileSync(headerPath, buffer.subarray(0, Math.min(buffer.length, 4096)));
    }

    console.log(`[STREAM] Session ${sessionId}, chunk #${chunkIndex}, size: ${buffer.length} bytes`);

    // Convert chunk to WAV and append to accumulated.wav
    const chunkWavPath = path.join(os.tmpdir(), `tingji_cwav_${sessionId}_${chunkIndex}.wav`);
    const accumulatedWavPath = path.join(sessionDir, "accumulated.wav");

    let result: { transcript: string; segments: Array<{text: string; start: number; end: number}>; language: string; isSentenceEnd: boolean } = { transcript: "", segments: [], language: "zh", isSentenceEnd: false };

    try {
      // Convert chunk webm → wav
      const hdr = chunkIndex > 1 ? headerPath : null;
      const ok = await chunkToWav(chunkPath, chunkWavPath, hdr);

      if (ok) {
        // Append chunk WAV to accumulated.wav (strip header from subsequent appends)
        const chunkWavData = fs.readFileSync(chunkWavPath);
        if (chunkIndex === 1) {
          fs.writeFileSync(accumulatedWavPath, chunkWavData);
        } else {
          fs.appendFileSync(accumulatedWavPath, chunkWavData.subarray(44)); // skip WAV header
        }

        // Extract tail of accumulated.wav for transcription (O(1) seek)
        const extractPath = path.join(os.tmpdir(), `tingji_tail_${sessionId}_${chunkIndex}.wav`);
        const extracted = extractTailWav(accumulatedWavPath, EXTRACT_SECS, extractPath);

        if (extracted && fs.statSync(extractPath).size > 1000) {
          result = await transcribe(extractPath, session.language);
        }
        try { if (fs.existsSync(extractPath)) fs.unlinkSync(extractPath); } catch {}
      } else {
        // Fallback: transcribe accumulated.webm directly
        result = await transcribe(accumulatedPath, session.language);
      }
    } finally {
      try { if (fs.existsSync(chunkWavPath)) fs.unlinkSync(chunkWavPath); } catch {}
    }

    if (result.transcript) {
      let newText = result.transcript;
      if (session.segments.length > 0) {
        newText = trimOverlap(session.segments[session.segments.length - 1].text, newText);
      }

      if (newText) {
        let speaker = "Speaker 1";
        if (session.segments.length > 0) {
          const prevSpeaker = session.segments[session.segments.length - 1].speaker;
          speaker = prevSpeaker === "Speaker 1" ? "Speaker 2" : "Speaker 1";
        }

        const segment: TranscriptSegment = {
          id: `seg_${sessionId}_${chunkIndex}`,
          speaker,
          text: newText,
          startTime: session.segments.length > 0
            ? session.segments[session.segments.length - 1].endTime
            : 0,
          endTime: chunkIndex * CHUNK_DURATION,
          isPartial: !result.isSentenceEnd,
        };
        session.segments.push(segment);
      } else if (result.isSentenceEnd && session.segments.length > 0) {
        session.segments[session.segments.length - 1].isPartial = false;
      }

      session.fullText = session.segments.map(s => `[${s.speaker}]: ${s.text}`).join("\n");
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
