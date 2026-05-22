"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Trash2,
  FileDown,
  FileText,
  Clock,
  Sparkles,
  Lightbulb,
  CheckSquare,
  ArrowRight,
  ChevronDown,
  Loader2,
} from "lucide-react";
import type { RecordingRecord, SummaryResult } from "@/types/recording";
import { getRecordById, deleteRecord } from "@/services/storage.service";
import ConfirmDialog from "@/components/ConfirmDialog";
import { AnimatedCard } from "@/components/Badge";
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
  const [transcriptOpen, setTranscriptOpen] = useState(false);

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
      <div className="mx-auto max-w-2xl pt-20">
        <div className="card p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
            <FileText size={24} className="text-gray-400" />
          </div>
          <p className="text-sm font-medium text-gray-500">记录不存在或已被删除</p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 inline-flex items-center gap-1.5 text-sm text-brand-600 transition-colors hover:text-brand-700"
          >
            <ArrowLeft size={15} />
            返回首页
          </button>
        </div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="mx-auto max-w-2xl pt-20">
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-brand-600" />
        </div>
      </div>
    );
  }

  const summary = parseSummary(record.summary);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <button
          onClick={() => router.push("/")}
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-700"
        >
          <ArrowLeft size={15} />
          返回
        </button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {record.title}
            </h1>
            <div className="mt-2 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                <Clock size={13} />
                {formatDate(record.createdAt)}
              </span>
              <span className="text-gray-300 text-xs">·</span>
              <span className="text-xs text-gray-500">
                {formatDuration(record.duration)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                <span className="h-1 w-1 rounded-full bg-emerald-500" />
                已完成
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowDelete(true)}
            className="rounded-xl p-2 text-gray-400 transition-all hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </motion.div>

      {/* Summary content */}
      {summary && (
        <div className="space-y-4">
          <AnimatedCard delay={0}>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
                <FileText size={15} className="text-brand-600" />
              </div>
              <h2 className="text-base font-semibold text-gray-900">内容摘要</h2>
            </div>
            <p className="text-sm leading-relaxed text-gray-600 whitespace-pre-wrap">
              {summary.summary}
            </p>
          </AnimatedCard>

          {summary.highlights.length > 0 && (
            <AnimatedCard delay={0.1}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50">
                  <Lightbulb size={15} className="text-amber-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">核心重点</h2>
              </div>
              <ul className="space-y-2.5">
                {summary.highlights.map((item, i) => (
                  <li
                    key={i}
                    className="flex gap-3 rounded-xl bg-amber-50/50 px-4 py-3 text-sm text-gray-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-medium text-amber-600 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {summary.todos.length > 0 && (
            <AnimatedCard delay={0.2}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50">
                  <CheckSquare size={15} className="text-emerald-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">待办事项</h2>
              </div>
              <ul className="space-y-2">
                {summary.todos.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-gray-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-emerald-200 text-[11px] text-emerald-500 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {summary.nextActions.length > 0 && (
            <AnimatedCard delay={0.3}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50">
                  <ArrowRight size={15} className="text-sky-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">下一步建议</h2>
              </div>
              <ul className="space-y-2">
                {summary.nextActions.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-gray-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[11px] font-medium text-sky-600 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {/* Transcript (collapsible) */}
          <AnimatedCard delay={0.4}>
            <button
              onClick={() => setTranscriptOpen(!transcriptOpen)}
              className="flex w-full items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
                  <FileText size={15} className="text-gray-500" />
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  转录原文
                </span>
              </div>
              <motion.div
                animate={{ rotate: transcriptOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown size={16} className="text-gray-400" />
              </motion.div>
            </button>
            <AnimatePresence>
              {transcriptOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 rounded-xl bg-gray-50 p-4">
                    <p className="text-sm leading-relaxed text-gray-600 whitespace-pre-wrap">
                      {record.transcript}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </AnimatedCard>

          {/* Export */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex justify-center gap-3 pt-2 pb-6"
          >
            <button
              onClick={() => handleExport("md")}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 transition-all hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98]"
            >
              <FileDown size={15} />
              导出 Markdown
            </button>
            <button
              onClick={() => handleExport("txt")}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-700 transition-all hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98]"
            >
              <FileDown size={15} />
              导出 TXT
            </button>
          </motion.div>
        </div>
      )}

      {/* No summary fallback */}
      {!summary && (
        <div className="card p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
            <FileText size={24} className="text-gray-400" />
          </div>
          <p className="text-sm text-gray-500">暂无 AI 总结数据</p>
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={showDelete}
        title="删除记录"
        message="删除后无法恢复，确定要删除这条记录吗？"
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}
