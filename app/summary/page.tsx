"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import type { SummaryResult } from "@/types/recording";
import { createRecord } from "@/services/storage.service";
import Loading from "@/components/Loading";
import ErrorMessage from "@/components/ErrorMessage";

type PageState = "loading" | "loaded" | "error";

export default function SummaryPage() {
  const router = useRouter();

  const [pageState, setPageState] = useState<PageState>("loading");
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [duration, setDuration] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const savedRef = useRef(false);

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

  // 初始加载
  useEffect(() => {
    const stored = sessionStorage.getItem("currentTranscript");
    const storedDuration = sessionStorage.getItem("currentDuration");

    if (!stored) {
      setPageState("error");
      setError("未找到转录文本，请先完成录音");
      return;
    }

    setTranscript(stored);
    if (storedDuration) {
      setDuration(parseInt(storedDuration, 10) || 0);
    }
    fetchSummary(stored);
  }, [fetchSummary]);

  // summary 加载完成后自动保存
  useEffect(() => {
    if (
      pageState === "loaded" &&
      summary &&
      transcript &&
      !savedRef.current
    ) {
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
    <main className="mx-auto max-w-4xl p-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="text-sm text-gray-500 hover:text-black"
        >
          ← 返回首页
        </button>
        <h1 className="text-xl font-semibold">AI 总结</h1>
        <div className="w-10" />
      </div>

      {/* Loading */}
      {pageState === "loading" && (
        <div className="rounded-xl border bg-white p-8">
          <Loading text="正在生成 AI 总结..." />
          {transcript && (
            <p className="mt-4 text-center text-xs text-gray-400">
              转录文本 {transcript.length} 字
            </p>
          )}
        </div>
      )}

      {/* Error */}
      {pageState === "error" && (
        <div className="rounded-xl border bg-white p-6">
          <ErrorMessage
            message={error || "总结生成失败"}
            onRetry={() => transcript && fetchSummary(transcript)}
          />
        </div>
      )}

      {/* Summary Result */}
      {pageState === "loaded" && summary && (
        <div className="space-y-6">
          {/* 内容摘要 */}
          <section className="rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">内容摘要</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
              {summary.summary}
            </p>
          </section>

          {/* 核心重点 */}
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

          {/* 待办事项 */}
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

          {/* 下一步建议 */}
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

          {/* 转录原文 */}
          {transcript && (
            <details className="rounded-xl border bg-white p-6">
              <summary className="cursor-pointer text-sm font-semibold text-gray-500">
                查看转录原文
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
                {transcript}
              </p>
            </details>
          )}

          {/* 操作按钮 */}
          <div className="flex justify-center gap-3 pb-4">
            <button
              onClick={() => router.push("/recording")}
              className="rounded-lg bg-black px-6 py-3 text-white hover:bg-gray-800"
            >
              再次录音
            </button>
            <button
              onClick={() => router.push("/")}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
            >
              返回首页
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
