"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import type { RecordingRecord, SummaryResult } from "@/types/recording";
import { getRecordById, deleteRecord } from "@/services/storage.service";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

function parseSummary(raw: string): SummaryResult | null {
  try {
    return JSON.parse(raw) as SummaryResult;
  } catch {
    return null;
  }
}

export default function RecordDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { showToast } = useToast();

  const [record, setRecord] = useState<RecordingRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    const found = getRecordById(id);
    if (found) {
      setRecord(found);
    } else {
      setNotFound(true);
    }
  }, [id]);

  const handleDelete = useCallback(() => {
    if (!record) return;
    deleteRecord(record.id);
    showToast("记录已删除", "info");
    router.push("/");
  }, [record, router, showToast]);

  const handleExport = useCallback(
    (format: "md" | "txt") => {
      if (!record) return;
      const summary = parseSummary(record.summary);
      const ext = format;

      const content =
        format === "md"
          ? `# ${record.title}\n\n创建时间: ${formatDate(record.createdAt)}\n录音时长: ${formatDuration(record.duration)}\n\n---\n\n## 转录原文\n\n${record.transcript}\n\n---\n\n## AI 总结\n\n${summary?.summary || record.summary}\n\n${summary?.highlights?.length ? "### 核心重点\n" + summary.highlights.map((h) => "- " + h).join("\n") : ""}\n\n${summary?.todos?.length ? "### 待办事项\n" + summary.todos.map((t, i) => `${i + 1}. ${t}`).join("\n") : ""}`
          : `${record.title}\n\n${formatDate(record.createdAt)}\n\n转录原文:\n${record.transcript}\n\nAI 总结:\n${summary?.summary || record.summary}`;

      const blob = new Blob([content], {
        type: format === "md" ? "text/markdown" : "text/plain",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${record.title}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);

      showToast(`已导出 ${format.toUpperCase()} 文件`, "success");
    },
    [record, showToast]
  );

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${d
      .getHours()
      .toString()
      .padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}分${s}秒`;
  };

  if (notFound) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <div className="rounded-xl border bg-white p-8 text-center">
          <p className="text-gray-500">记录不存在或已被删除</p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 text-sm text-gray-500 hover:text-black"
          >
            ← 返回首页
          </button>
        </div>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <div className="flex items-center justify-center py-20">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-black" />
        </div>
      </main>
    );
  }

  const summary = parseSummary(record.summary);

  return (
    <main className="mx-auto max-w-4xl p-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="text-sm text-gray-500 hover:text-black"
        >
          ← 返回
        </button>
        <h1 className="text-xl font-semibold">{record.title}</h1>
        <button
          onClick={() => setShowDelete(true)}
          className="text-sm text-gray-400 hover:text-red-500"
        >
          删除
        </button>
      </div>

      {/* 元信息 */}
      <div className="mb-6 flex flex-wrap items-center gap-4 text-xs text-gray-400">
        <span>{formatDate(record.createdAt)}</span>
        <span>录音时长: {formatDuration(record.duration)}</span>
        <span className="rounded bg-green-50 px-2 py-0.5 text-green-600">
          已完成
        </span>
      </div>

      {/* AI 总结 */}
      {summary && (
        <div className="space-y-6">
          <section className="rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">内容摘要</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
              {summary.summary}
            </p>
          </section>

          {summary.highlights.length > 0 && (
            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-lg font-semibold">核心重点</h2>
              <ul className="mt-3 space-y-2">
                {summary.highlights.map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-gray-700">
                    <span className="mt-0.5 shrink-0 text-gray-400">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {summary.todos.length > 0 && (
            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-lg font-semibold">待办事项</h2>
              <ul className="mt-3 space-y-2">
                {summary.todos.map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-gray-700">
                    <span className="mt-0.5 shrink-0 text-gray-400">{i + 1}.</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {summary.nextActions.length > 0 && (
            <section className="rounded-xl border bg-white p-6">
              <h2 className="text-lg font-semibold">下一步建议</h2>
              <ul className="mt-3 space-y-2">
                {summary.nextActions.map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-gray-700">
                    <span className="mt-0.5 shrink-0 text-gray-400">{i + 1}.</span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* 转录原文 */}
      <details className="mt-6 rounded-xl border bg-white p-6">
        <summary className="cursor-pointer text-sm font-semibold text-gray-500">
          查看转录原文
        </summary>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
          {record.transcript}
        </p>
      </details>

      {/* 导出按钮 */}
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={() => handleExport("md")}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
        >
          导出 Markdown
        </button>
        <button
          onClick={() => handleExport("txt")}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
        >
          导出 TXT
        </button>
      </div>

      {/* 删除确认 */}
      <ConfirmDialog
        open={showDelete}
        title="删除记录"
        message="删除后无法恢复，确定要删除这条记录吗？"
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </main>
  );
}
