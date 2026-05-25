import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { StreamSession, saveSession } from "../session.store";

export async function POST(request: NextRequest) {
  try {
    let body: { language?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "请求格式错误" },
        { status: 400 }
      );
    }

    const sessionId = crypto.randomUUID();
    const language = body.language || "auto";

    const session: StreamSession = {
      sessionId,
      language,
      chunkCount: 0,
      segments: [],
      fullText: "",
      isActive: true,
      createdAt: Date.now(),
    };

    saveSession(session);
    console.log(`[STREAM] Session started: ${sessionId}, language: ${language}`);

    return NextResponse.json({
      success: true,
      data: { sessionId },
    });
  } catch (error) {
    console.error("[STREAM] Start error:", error);
    return NextResponse.json(
      { success: false, error: "创建 session 失败" },
      { status: 500 }
    );
  }
}
