import type { TranscriptSegment } from "@/types/recording";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}分${s}秒`;
}

function nowFilename(ext: string): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `meeting-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(d.getMinutes())}.${ext}`;
}

export interface ExportMeta {
  title?: string;
  createdAt?: string;
  duration?: number;
  speakerCount?: number;
  summary?: string;
  highlights?: string[];
}

export function exportMarkdown(
  segments: TranscriptSegment[],
  meta?: ExportMeta
): { filename: string; content: string } {
  const lines: string[] = [];
  const title = meta?.title || "会议记录";

  // Title
  lines.push(`# ${title}`);
  lines.push("");

  // Recording info
  if (meta) {
    if (meta.createdAt) lines.push(`**录音时间**：${meta.createdAt}`);
    if (meta.duration != null) lines.push(`**总时长**：${formatDuration(meta.duration)}`);
    if (meta.speakerCount != null) lines.push(`**说话人**：${meta.speakerCount} 人`);
    if (Object.keys(meta).length > 0) lines.push("");
  }

  // Content summary
  if (meta?.summary) {
    lines.push("## 内容摘要");
    lines.push("");
    lines.push(meta.summary);
    lines.push("");
  }

  if (meta?.highlights && meta.highlights.length > 0) {
    lines.push("### 核心重点");
    lines.push("");
    for (const h of meta.highlights) {
      lines.push(`- ${h}`);
    }
    lines.push("");
  }

  // Full transcript timeline
  lines.push("## 完整转录");
  lines.push("");

  for (const seg of segments) {
    lines.push(`### [${formatTime(seg.startTime)}] ${seg.speaker}`);
    lines.push("");
    lines.push(seg.text);
    lines.push("");
  }

  lines.push("---");
  lines.push(`*由 Tingji AI 生成*`);

  return {
    filename: nowFilename("md"),
    content: lines.join("\n"),
  };
}

export function exportTxt(
  segments: TranscriptSegment[],
  meta?: ExportMeta
): { filename: string; content: string } {
  const lines: string[] = [];
  const title = meta?.title || "会议记录";

  lines.push(title);
  lines.push("");

  if (meta) {
    if (meta.createdAt) lines.push(`录音时间：${meta.createdAt}`);
    if (meta.duration != null) lines.push(`总时长：${formatDuration(meta.duration)}`);
    if (meta.speakerCount != null) lines.push(`说话人：${meta.speakerCount}人`);
    lines.push("");
  }

  if (meta?.summary) {
    lines.push("内容摘要");
    lines.push(meta.summary);
    lines.push("");
  }

  if (meta?.highlights && meta.highlights.length > 0) {
    lines.push("核心重点");
    for (const h of meta.highlights) {
      lines.push(`- ${h}`);
    }
    lines.push("");
  }

  lines.push("完整转录");
  lines.push("");

  for (const seg of segments) {
    lines.push(`[${formatTime(seg.startTime)}] ${seg.speaker}`);
    lines.push("");
    lines.push(seg.text);
    lines.push("");
  }

  return {
    filename: nowFilename("txt"),
    content: lines.join("\n"),
  };
}

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
