import type { SummaryResult } from "@/types/recording";
import { buildSummaryPrompt } from "./prompts/summary.prompt";
import { LOG_PREFIX, MAX_TRANSCRIPT_LENGTH } from "@/lib/constants";

const DEEPSEEK_API_URL =
  process.env.DEEPSEEK_API_BASE_URL || "https://api.deepseek.com/v1/chat/completions";

const DEFAULT_SUMMARY: SummaryResult = {
  summary: "AI 总结生成失败，请重试",
  highlights: [],
  todos: [],
  nextActions: [],
};

export async function generateSummary(transcript: string): Promise<SummaryResult> {
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    console.error(`${LOG_PREFIX.DEEPSEEK} API Key 未配置`);
    throw new Error("DeepSeek API Key 未配置，请在 .env.local 中设置 DEEPSEEK_API_KEY");
  }

  // 限制 transcript 长度
  const trimmed = transcript.slice(0, MAX_TRANSCRIPT_LENGTH);
  if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
    console.log(
      `${LOG_PREFIX.DEEPSEEK} Transcript 超过 ${MAX_TRANSCRIPT_LENGTH} 字，已截断`
    );
  }

  const prompt = buildSummaryPrompt(trimmed);

  console.log(`${LOG_PREFIX.DEEPSEEK} 发送请求, transcript 长度: ${trimmed.length}`);

  let response: Response;
  try {
    response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-v4-pro",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
      }),
    });
  } catch (networkError) {
    console.error(`${LOG_PREFIX.ERROR} DeepSeek 网络请求失败:`, networkError);
    throw new Error("无法连接 DeepSeek API，请检查网络");
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error(
      `${LOG_PREFIX.ERROR} DeepSeek API 错误: HTTP ${response.status}, ${errorText}`
    );
    if (response.status === 401) {
      throw new Error("DeepSeek API Key 无效");
    }
    if (response.status === 429) {
      throw new Error("DeepSeek API 请求过于频繁，请稍后重试");
    }
    throw new Error(`DeepSeek API 错误 (${response.status})`);
  }

  const rawData = await response.json();
  const rawContent = rawData?.choices?.[0]?.message?.content || "";

  console.log(`${LOG_PREFIX.DEEPSEEK} 原始返回内容长度: ${rawContent.length}`);

  // JSON.parse 必须 try/catch + fallback
  try {
    const parsed: SummaryResult = JSON.parse(rawContent);

    // 校验并填充缺失字段
    return {
      summary: parsed.summary || DEFAULT_SUMMARY.summary,
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
      nextActions: Array.isArray(parsed.nextActions) ? parsed.nextActions : [],
      speakerInsights: parsed.speakerInsights && typeof parsed.speakerInsights === "object" ? parsed.speakerInsights : undefined,
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : undefined,
    };
  } catch (parseError) {
    console.error(`${LOG_PREFIX.ERROR} JSON.parse 失败, 原始内容:`, rawContent);

    // fallback: 将原始内容作为 summary
    if (rawContent) {
      console.log(`${LOG_PREFIX.DEEPSEEK} 使用 fallback (纯文本 summary)`);
      return {
        ...DEFAULT_SUMMARY,
        summary: rawContent.trim(),
      };
    }

    return DEFAULT_SUMMARY;
  }
}
