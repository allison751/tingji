import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { LOG_PREFIX, ALLOWED_AUDIO_TYPES } from "@/lib/constants";
import { diarize } from "@/services/whisperPool";
import { generateSummary } from "@/services/deepseek.service";

export async function POST(request: NextRequest) {
  try {
    let body: { fileId?: string; language?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "请求格式错误" },
        { status: 400 }
      );
    }

    const { fileId, language } = body;
    if (!fileId) {
      return NextResponse.json(
        { success: false, error: "缺少 fileId" },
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

    // Find uploaded file
    const uploadsDir = path.join(process.cwd(), "uploads");
    let filePath: string | null = null;
    for (const ext of ALLOWED_AUDIO_TYPES) {
      const candidate = path.join(uploadsDir, `${fileId}.${ext}`);
      if (fs.existsSync(candidate)) {
        filePath = candidate;
        break;
      }
    }

    if (!filePath) {
      return NextResponse.json(
        { success: false, error: `文件不存在或已过期: ${fileId}` },
        { status: 404 }
      );
    }

    const stats = fs.statSync(filePath);
    if (stats.size === 0) {
      return NextResponse.json(
        { success: false, error: "音频文件为空" },
        { status: 400 }
      );
    }

    console.log(`[UPLOAD_PROCESS] Processing: ${filePath} (${stats.size} bytes, language: ${language || "auto"})`);

    // Run full pipeline via whisper pool (transcribe + diarize in one step)
    const result = await diarize(filePath, language || "auto");

    if (!result.success) {
      console.error(`[UPLOAD_PROCESS] Failed: ${result.error}`);
      return NextResponse.json(
        { success: false, error: result.error || "转写处理失败" },
        { status: 500 }
      );
    }

    console.log(`[UPLOAD_PROCESS] Diarization done: ${result.segments.length} segments, ${result.speakerCount} speakers`);

    // Step 3: AI Summary (best-effort)
    let summary: string | null = null;
    try {
      console.log(`[UPLOAD_PROCESS] Generating summary...`);
      const summaryResult = await generateSummary(result.fullText);
      summary = summaryResult.summary || null;
      console.log(`[UPLOAD_PROCESS] Summary done: ${summary ? summary.length : 0} chars`);
    } catch (err) {
      console.error(`[UPLOAD_PROCESS] Summary failed (non-fatal):`, err);
    }

    return NextResponse.json({
      success: true,
      data: {
        segments: result.segments,
        fullText: result.fullText,
        duration: result.duration,
        speakerCount: result.speakerCount,
        summary,
      },
    });
  } catch (error) {
    console.error(`${LOG_PREFIX.ERROR} Process error:`, error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "处理失败" },
      { status: 500 }
    );
  }
}
