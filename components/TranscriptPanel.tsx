"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Loader2, Clock } from "lucide-react";
import type { TranscriptSegment } from "@/types/recording";
import { cn } from "@/lib/utils";

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  isRecording: boolean;
  duration?: number;
  className?: string;
  /** True during finalize — shows merging animation */
  finalizing?: boolean;
}

// Professional speaker palette — distinct, accessible colors
const speakerPalette = [
  { dot: "bg-brand-500", text: "text-brand-600", bg: "bg-brand-50", border: "border-brand-200", label: "说话人 A" },
  { dot: "bg-amber-500", text: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", label: "说话人 B" },
  { dot: "bg-emerald-500", text: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", label: "说话人 C" },
  { dot: "bg-violet-500", text: "text-violet-600", bg: "bg-violet-50", border: "border-violet-200", label: "说话人 D" },
];

function speakerStyle(speaker: string | undefined) {
  if (!speaker) return speakerPalette[0];
  const idx = parseInt(speaker.replace("Speaker ", "")) - 1;
  return speakerPalette[idx] || speakerPalette[0];
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function TranscriptPanel({
  segments,
  isRecording,
  duration,
  className,
  finalizing,
}: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // Track if user manually scrolled up
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAutoScroll(atBottom);
    setShowScrollBtn(!atBottom);
  }, []);

  // Auto-scroll when new segments arrive (if user hasn't scrolled up)
  useEffect(() => {
    if (autoScroll) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [segments.length, segments[segments.length - 1]?.text, autoScroll]);

  // Show scroll button when segments overflow
  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollHeight > el.clientHeight + 40) {
      setShowScrollBtn(!autoScroll);
    }
  }, [segments, autoScroll]);

  const isEmpty = segments.length === 0;
  const lastIdx = segments.length - 1;

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Header bar */}
      <div className="mb-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 select-none">
            {finalizing ? "AI 正在整理完整记录..." : isRecording ? "实时记录（草稿）" : "完整会议记录"}
          </span>
          <div className="flex items-center gap-2">
            {finalizing && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-600">
                <Loader2 size={10} className="animate-spin" />
                AI 优化中
              </span>
            )}
            {isRecording && !finalizing && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blue-500" />
                </span>
                LIVE
              </span>
            )}
            {!isRecording && !finalizing && segments.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                已优化
              </span>
            )}
          </div>
        </div>
        {isRecording && !finalizing && (
          <p className="text-[11px] text-gray-400 leading-relaxed">
            低延迟实时识别中，录音结束后将自动优化断句与说话人
          </p>
        )}
        <div className="flex items-center gap-3 text-[11px] text-gray-400 select-none">
          {duration != null && duration > 0 && (
            <span className="inline-flex items-center gap-1">
              <Clock size={11} />
              已识别 {formatTime(duration)}
            </span>
          )}
          {isRecording && <span className="text-blue-400">实时更新中...</span>}
        </div>
      </div>

      {/* Transcript body */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={cn(
          "scrollbar-thin relative max-h-[460px] min-h-[120px] overflow-y-auto",
          "rounded-2xl border border-gray-100 bg-white shadow-card",
          isEmpty && "flex items-center justify-center"
        )}
      >
        {/* Empty state */}
        {isEmpty && (
          <div className="flex flex-col items-center gap-3 py-10 px-6 text-center">
            {isRecording ? (
              <>
                {/* Animated listening indicator */}
                <div className="flex items-end gap-0.5 h-5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="w-1 rounded-full bg-brand-400 animate-listening-pulse"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">正在聆听...</p>
                  <p className="mt-1 text-xs text-gray-400">
                    开始说话，文字将实时显示在这里
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                  <Clock size={20} className="text-gray-400" />
                </div>
                <p className="text-sm text-gray-400">暂无转写内容</p>
              </>
            )}
          </div>
        )}

        {/* Segment list */}
        {!isEmpty && (
          <div className="divide-y divide-gray-50">
            <AnimatePresence>
              {segments.map((seg, i) => {
                const style = speakerStyle(seg.speaker);
                const isLast = i === lastIdx;
                const isStreaming = isLast && seg.isPartial && isRecording;
                const isJustFinalized = isLast && !seg.isPartial && !isRecording && !finalizing;
                // Diarized segments have simple IDs (seg_0, seg_1) vs streaming IDs (seg_uuid_n)
                const isDiarized = !isRecording && !seg.isPartial && /^seg_\d+$/.test(seg.id);

                return (
                  <motion.div
                    key={seg.id}
                    initial={{ opacity: 0, y: 6, backgroundColor: "rgba(76, 110, 245, 0.04)" }}
                    animate={{ opacity: 1, y: 0, backgroundColor: "rgba(76, 110, 245, 0)" }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className={cn(
                      "group relative flex gap-4 px-5 py-4 transition-colors",
                      isStreaming
                        ? "bg-gradient-to-r from-brand-50/60 to-transparent"
                        : "hover:bg-gray-50/50"
                    )}
                  >
                    {/* Time column */}
                    <div className="flex w-12 shrink-0 select-none flex-col items-center pt-0.5">
                      <span className="text-[11px] font-medium tabular-nums text-gray-400 group-hover:text-gray-600 transition-colors">
                        {formatTime(seg.startTime)}
                      </span>
                      {seg.endTime > seg.startTime && (
                        <span className="mt-0.5 text-[10px] tabular-nums text-gray-300">
                          {formatTime(seg.endTime)}
                        </span>
                      )}
                    </div>

                    {/* Speaker avatar column */}
                    <div className="flex shrink-0 flex-col items-center">
                      <div
                        className={cn(
                          "flex h-9 w-9 items-center justify-center rounded-full ring-2 ring-white",
                          style.bg,
                          isStreaming && "ring-brand-200 shadow-sm shadow-brand-200/30"
                        )}
                      >
                        <User size={14} className={style.text} />
                      </div>
                      {/* Vertical line connecting segments of same speaker */}
                      {i < lastIdx && segments[i + 1]?.speaker === seg.speaker && (
                        <div className="mt-1 h-full min-h-[12px] w-px bg-gray-100" />
                      )}
                    </div>

                    {/* Content column */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span
                          className={cn(
                            "text-[11px] font-semibold",
                            style.text
                          )}
                        >
                          {style.label}
                        </span>
                        {isStreaming && (
                          <span className="rounded-full bg-brand-100 px-1.5 py-0.5 text-[9px] font-medium text-brand-600 animate-pulse">
                            实时
                          </span>
                        )}
                        {isDiarized && (
                          <span className="rounded-full bg-purple-50 px-1.5 py-0.5 text-[9px] font-medium text-purple-600">
                            已识别
                          </span>
                        )}
                        {!seg.isPartial && !isDiarized && (
                          <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] text-gray-400">
                            已确认
                          </span>
                        )}
                      </div>

                      {seg.text ? (
                        <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap break-words">
                          {seg.text}
                          {isStreaming && (
                            <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse rounded-full bg-brand-500 align-middle" />
                          )}
                        </p>
                      ) : (
                        <p className="flex items-center gap-1.5 text-sm text-gray-400 italic">
                          <Loader2 size={12} className="animate-spin" />
                          转写中...
                        </p>
                      )}
                    </div>

                    {/* Hover timestamp tooltip */}
                    <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[10px] text-gray-300 tabular-nums">
                        {formatTime(seg.startTime)}–{formatTime(seg.endTime)}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Sticky bottom navigation bar */}
      <div className="relative -mt-px">
        <AnimatePresence>
          {showScrollBtn && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="absolute bottom-0 left-0 right-0 flex items-center justify-center pb-2"
            >
              <button
                onClick={() => {
                  bottomRef.current?.scrollIntoView({ behavior: "smooth" });
                  setAutoScroll(true);
                  setShowScrollBtn(false);
                }}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white/85 backdrop-blur-sm border border-slate-200/60 shadow-sm text-xs font-medium text-slate-600 hover:bg-white hover:border-slate-300 hover:shadow transition-all"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blue-500" />
                </span>
                跳转到最新转写
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {!showScrollBtn && isRecording && (
          <div className="flex items-center justify-center pb-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
              </span>
              实时更新中
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
