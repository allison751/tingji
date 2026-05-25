import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { getSession, saveSession, deleteSession } from "../session.store";
import { LOG_PREFIX } from "@/lib/constants";
import { diarize } from "@/services/whisperPool";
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
      const dResult = await diarize(audioFile, session.language);
      if (dResult.success && dResult.segments.length > 0) {
        diarizedSegments = dResult.segments as TranscriptSegment[];
        finalText = dResult.fullText || session.fullText;
        speakerCount = dResult.speakerCount || 1;
      } else if (!dResult.success) {
        console.error(`[STREAM] Diarization failed: ${dResult.error}`);
        diarizedSegments = session.segments.map((seg) => ({ ...seg, isPartial: false }));
      }
    } catch (err) {
      console.error(`[STREAM] Diarization error, using incremental results:`, err);
      diarizedSegments = session.segments.map((seg) => ({ ...seg, isPartial: false }));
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

