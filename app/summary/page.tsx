"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Sparkles,
  Lightbulb,
  CheckSquare,
  ArrowRight,
  FileText,
  ChevronDown,
  Loader2,
  RefreshCw,
  Users,
  Target,
} from "lucide-react";
import type { SummaryResult } from "@/types/recording";
import { createRecord } from "@/services/storage.service";
import { SummarySkeleton } from "@/components/Skeleton";
import ErrorMessage from "@/components/ErrorMessage";
import { AnimatedCard } from "@/components/Badge";
import { cn } from "@/lib/utils";

type PageState = "loading" | "loaded" | "error";

export default function SummaryPage() {
  const router = useRouter();

  const [pageState, setPageState] = useState<PageState>("loading");
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [duration, setDuration] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [speakerCount, setSpeakerCount] = useState(1);
  const savedRef = useRef(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const fetchSummary = useCallback(async (text: string) => {
    setPageState("loading");
    setError(null);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "AI 总结失败");
      }

      setSummary(result.data);
      setPageState("loaded");
    } catch (err) {
      const message = err instanceof Error ? err.message : "DeepSeek 总结失败";
      setError(message);
      setPageState("error");
    }
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("currentTranscript");
    const storedDuration = sessionStorage.getItem("currentDuration");
    const storedSpeakerCount = sessionStorage.getItem("speakerCount");
    const isStreamSource = sessionStorage.getItem("streamSource");

    if (!stored) {
      setPageState("error");
      setError("未找到转录文本，请先完成录音");
      return;
    }

    setTranscript(stored);
    if (storedDuration) {
      setDuration(parseInt(storedDuration, 10) || 0);
    }
    if (storedSpeakerCount) {
      setSpeakerCount(parseInt(storedSpeakerCount, 10) || 1);
    }
    fetchSummary(stored);
  }, [fetchSummary]);

  useEffect(() => {
    if (pageState === "loaded" && summary && transcript && !savedRef.current) {
      savedRef.current = true;
      const now = new Date();
      const title = `${now.getMonth() + 1}月${now.getDate()}日 录音`;

      createRecord({
        title,
        duration,
        transcript,
        summary,
      });
      console.log("[STORAGE] Record auto-saved");
    }
  }, [pageState, summary, transcript, duration]);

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
          返回首页
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              AI 总结
            </h1>
            <p className="text-sm text-gray-500">
              由 DeepSeek 驱动
              {speakerCount > 1 && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-600">
                  <Users size={10} />
                  {speakerCount} 位说话人
                </span>
              )}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Loading */}
      {pageState === "loading" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-8"
        >
          <SummarySkeleton />
          {transcript && (
            <p className="mt-4 text-center text-xs text-gray-400">
              转录文本 {transcript.length} 字
            </p>
          )}
        </motion.div>
      )}

      {/* Error */}
      {pageState === "error" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6"
        >
          <ErrorMessage
            message={error || "总结生成失败"}
            onRetry={() => transcript && fetchSummary(transcript)}
          />
        </motion.div>
      )}

      {/* Summary Result */}
      {pageState === "loaded" && summary && (
        <div className="space-y-4">
          {/* Summary card */}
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

          {/* Highlights */}
          {summary.highlights.length > 0 && (
            <AnimatedCard delay={0.1}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50">
                  <Lightbulb size={15} className="text-amber-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">核心重点</h2>
                <span className="text-xs text-gray-400">{summary.highlights.length}</span>
              </div>
              <ul className="space-y-2.5">
                {summary.highlights.map((item, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                    className="flex gap-3 rounded-xl bg-amber-50/50 px-4 py-3 text-sm text-gray-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-medium text-amber-600 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </motion.li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {/* Speaker Insights */}
          {summary.speakerInsights && Object.keys(summary.speakerInsights).length > 0 && (
            <AnimatedCard delay={0.15}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50">
                  <Users size={15} className="text-purple-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">说话人分析</h2>
              </div>
              <div className="space-y-3">
                {Object.entries(summary.speakerInsights).map(([speaker, insight], i) => (
                  <motion.div
                    key={speaker}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.06 }}
                    className="rounded-xl border border-purple-100 bg-purple-50/30 p-4"
                  >
                    <span className="text-xs font-semibold text-purple-700">{speaker}</span>
                    <p className="mt-1 text-sm text-gray-700">{insight}</p>
                  </motion.div>
                ))}
              </div>
            </AnimatedCard>
          )}

          {/* Decisions */}
          {summary.decisions && summary.decisions.length > 0 && (
            <AnimatedCard delay={0.18}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50">
                  <Target size={15} className="text-rose-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">决策与结论</h2>
                <span className="text-xs text-gray-400">{summary.decisions.length}</span>
              </div>
              <ul className="space-y-2">
                {summary.decisions.map((item, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.18 + i * 0.05 }}
                    className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-gray-700 hover:bg-rose-50/30 transition-colors"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[11px] font-medium text-rose-600 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </motion.li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {/* Todos */}
          {summary.todos.length > 0 && (
            <AnimatedCard delay={0.2}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50">
                  <CheckSquare size={15} className="text-emerald-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">待办事项</h2>
                <span className="text-xs text-gray-400">{summary.todos.length}</span>
              </div>
              <ul className="space-y-2">
                {summary.todos.map((item, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + i * 0.05 }}
                    className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-gray-700 hover:bg-emerald-50/30 transition-colors"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-emerald-200 text-[11px] text-emerald-500 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </motion.li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {/* Next Actions */}
          {summary.nextActions.length > 0 && (
            <AnimatedCard delay={0.3}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50">
                  <ArrowRight size={15} className="text-sky-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">下一步建议</h2>
                <span className="text-xs text-gray-400">{summary.nextActions.length}</span>
              </div>
              <ul className="space-y-2">
                {summary.nextActions.map((item, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.05 }}
                    className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-gray-700 hover:bg-sky-50/30 transition-colors"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[11px] font-medium text-sky-600 mt-0.5">
                      {i + 1}
                    </span>
                    {item}
                  </motion.li>
                ))}
              </ul>
            </AnimatedCard>
          )}

          {/* Transcript (collapsible) */}
          {transcript && (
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
                        {transcript}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </AnimatedCard>
          )}

          {/* Actions */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-center justify-center gap-3 pt-2 pb-6"
          >
            <button
              onClick={() => router.push("/recording")}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-medium text-white transition-all hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
            >
              <RefreshCw size={15} />
              再次录音
            </button>
            <button
              onClick={() => router.push("/")}
              className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50 active:scale-[0.98]"
            >
              返回首页
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
