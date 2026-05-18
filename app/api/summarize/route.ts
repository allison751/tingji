import { NextRequest, NextResponse } from "next/server";
import { generateSummary } from "@/services/deepseek.service";
import { LOG_PREFIX, MAX_TRANSCRIPT_LENGTH } from "@/lib/constants";

export async function POST(request: NextRequest) {
  try {
    // 1. 解析请求
    let body: { transcript?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "请求格式错误，需要 JSON body" },
        { status: 400 }
      );
    }

    const transcript = body?.transcript;

    // 2. 参数校验
    if (!transcript || typeof transcript !== "string" || transcript.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "请提供 transcript 文本" },
        { status: 400 }
      );
    }

    console.log(
      `${LOG_PREFIX.API} /api/summarize 收到请求, transcript 长度: ${transcript.length}`
    );

    if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
      console.log(`${LOG_PREFIX.API} Transcript 将被截断至 ${MAX_TRANSCRIPT_LENGTH}`);
    }

    // 3. 调用 DeepSeek 总结
    const summaryResult = await generateSummary(transcript);

    console.log(`${LOG_PREFIX.API} 总结完成`);

    // 4. 返回成功结果
    return NextResponse.json({
      success: true,
      data: summaryResult,
    });

  } catch (error) {
    console.error(`${LOG_PREFIX.ERROR} /api/summarize 错误:`, error);

    const message =
      error instanceof Error ? error.message : "DeepSeek 总结失败";

    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
