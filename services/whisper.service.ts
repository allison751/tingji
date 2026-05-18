import type { TranscribeResponse } from "@/types/recording";
import { LOG_PREFIX } from "@/lib/constants";

const TRANSCRIBE_TIMEOUT = 5 * 60 * 1000; // 5 分钟（whisper small 首次加载较慢）

export async function transcribeAudio(
  file: File | Blob,
  fileName?: string
): Promise<TranscribeResponse> {
  const formData = new FormData();

  const name = fileName || (file instanceof File ? file.name : "recording.webm");
  const type = file.type || "audio/webm";

  // 确保 Blob 有效
  if (file.size === 0) {
    return { success: false, error: "录音文件为空，请重新录音" };
  }

  formData.append("file", file, name);

  console.log(
    `${LOG_PREFIX.UPLOAD} 上传文件: ${name} (${file.size} bytes, type: ${type})`
  );

  // 添加超时控制
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TRANSCRIBE_TIMEOUT);

  let response: Response;
  try {
    response = await fetch("/api/transcribe", {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
  } catch (networkError) {
    clearTimeout(timeoutId);
    if (networkError instanceof DOMException && networkError.name === "AbortError") {
      console.error(`${LOG_PREFIX.ERROR} 请求超时`);
      return { success: false, error: "转写超时，Whisper 模型首次加载可能需要较长时间，请重试" };
    }
    console.error(`${LOG_PREFIX.ERROR} 网络请求失败:`, networkError);
    return { success: false, error: "网络连接失败，请检查网络后重试" };
  } finally {
    clearTimeout(timeoutId);
  }

  // 先获取文本，再尝试 parse JSON（防止非 JSON 响应导致报错）
  let responseText: string;
  try {
    responseText = await response.text();
  } catch {
    return { success: false, error: "无法读取服务器响应" };
  }

  let result: TranscribeResponse;
  try {
    result = JSON.parse(responseText);
  } catch {
    console.error(`${LOG_PREFIX.ERROR} API 返回非 JSON:`, responseText.slice(0, 200));
    return {
      success: false,
      error: response.ok
        ? "转写结果解析失败"
        : `服务器错误 (HTTP ${response.status})`,
    };
  }

  if (!response.ok) {
    console.error(
      `${LOG_PREFIX.ERROR} 上传失败: HTTP ${response.status}, ${result.error}`
    );
    return {
      success: false,
      error: result.error || `服务器错误 (HTTP ${response.status})`,
    };
  }

  console.log(`${LOG_PREFIX.WHISPER} 转写成功, 文本长度: ${result.data?.transcript?.length || 0}`);
  return result;
}
