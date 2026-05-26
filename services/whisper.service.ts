import type { TranscribeResponse } from "@/types/recording";
import { LOG_PREFIX } from "@/lib/constants";

const TRANSCRIBE_TIMEOUT = 5 * 60 * 1000;

interface UploadResult {
  success: boolean;
  data?: {
    fileId: string;
    fileName: string;
    fileSize: number;
  };
  error?: string;
}

// Step 1: Upload file only (no transcribe)
export async function uploadFile(
  file: File | Blob,
  fileName?: string
): Promise<UploadResult> {
  const formData = new FormData();
  const name = fileName || (file instanceof File ? file.name : "recording.webm");

  if (file.size === 0) {
    return { success: false, error: "录音文件为空，请重新录音" };
  }

  formData.append("file", file, name);

  console.log(
    `${LOG_PREFIX.UPLOAD} 上传文件: ${name} (${file.size} bytes)`
  );

  let response: Response;
  try {
    response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
  } catch (networkError) {
    console.error(`${LOG_PREFIX.ERROR} 上传网络请求失败:`, networkError);
    return { success: false, error: "网络连接失败，请检查网络后重试" };
  }

  let responseText: string;
  try {
    responseText = await response.text();
  } catch {
    return { success: false, error: "无法读取服务器响应" };
  }

  let result: UploadResult;
  try {
    result = JSON.parse(responseText);
  } catch {
    console.error(`${LOG_PREFIX.ERROR} API 返回非 JSON:`, responseText.slice(0, 200));
    return {
      success: false,
      error: response.ok ? "上传结果解析失败" : `服务器错误 (HTTP ${response.status})`,
    };
  }

  if (!response.ok || !result.success) {
    return {
      success: false,
      error: result.error || `上传失败 (HTTP ${response.status})`,
    };
  }

  console.log(`${LOG_PREFIX.UPLOAD} 上传成功, fileId: ${result.data?.fileId}`);
  return result;
}

// Step 2: Transcribe an already-uploaded file
export async function transcribeFile(
  fileId: string,
  language?: string
): Promise<TranscribeResponse> {
  console.log(`${LOG_PREFIX.TRANSCRIBE} 请求转写, fileId: ${fileId}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TRANSCRIBE_TIMEOUT);

  let response: Response;
  try {
    response = await fetch("/api/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileId, language }),
      signal: controller.signal,
    });
  } catch (networkError) {
    clearTimeout(timeoutId);
    if (networkError instanceof DOMException && networkError.name === "AbortError") {
      return { success: false, error: "转写超时，Whisper 模型首次加载可能需要较长时间，请重试" };
    }
    console.error(`${LOG_PREFIX.ERROR} 转写网络请求失败:`, networkError);
    return { success: false, error: "网络连接失败，请检查网络后重试" };
  } finally {
    clearTimeout(timeoutId);
  }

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
      error: response.ok ? "转写结果解析失败" : `服务器错误 (HTTP ${response.status})`,
    };
  }

  if (!response.ok) {
    console.error(`${LOG_PREFIX.ERROR} 转写失败: HTTP ${response.status}, ${result.error}`);
    return {
      success: false,
      error: result.error || `服务器错误 (HTTP ${response.status})`,
    };
  }

  console.log(`${LOG_PREFIX.WHISPER} 转写成功, 文本长度: ${result.data?.transcript?.length || 0}`);
  return result;
}

// Full pipeline: upload → process (transcribe + diarize + summary-ready)
export interface ProcessResult {
  success: boolean;
  data?: {
    segments: Array<{
      id: string; speaker: string; text: string;
      startTime: number; endTime: number; isPartial: boolean;
    }>;
    fullText: string;
    duration: number;
    speakerCount: number;
  };
  error?: string;
}

export async function processUploadedFile(
  fileId: string,
  language?: string
): Promise<ProcessResult> {
  console.log(`[UPLOAD] Processing file: ${fileId}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10 * 60_000);

  let response: Response;
  try {
    response = await fetch("/api/upload/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileId, language }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === "AbortError") {
      return { success: false, error: "处理超时，请重试" };
    }
    return { success: false, error: "网络连接失败" };
  } finally {
    clearTimeout(timeoutId);
  }

  let text: string;
  try { text = await response.text(); } catch {
    return { success: false, error: "无法读取响应" };
  }

  try {
    return JSON.parse(text);
  } catch {
    return { success: false, error: response.ok ? "结果解析失败" : `服务器错误 (${response.status})` };
  }
}

// Kept for backward compatibility (combined upload + transcribe)
export async function transcribeAudio(
  file: File | Blob,
  fileName?: string
): Promise<TranscribeResponse> {
  // Upload first
  const uploadResult = await uploadFile(file, fileName);
  if (!uploadResult.success || !uploadResult.data?.fileId) {
    return { success: false, error: uploadResult.error || "上传失败" };
  }

  // Then transcribe
  return transcribeFile(uploadResult.data.fileId);
}
