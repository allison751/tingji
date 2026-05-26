"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Clock, Play } from "lucide-react";
import type { TranscriptSegment } from "@/types/recording";
import { cn } from "@/lib/utils";

interface TimelineTranscriptProps {
  segments: TranscriptSegment[];
  audioRef?: React.RefObject<HTMLAudioElement | null>;
  className?: string;
}

const speakerPalette = [
  { dot: "bg-blue-500", text: "text-blue-700", bg: "bg-blue-50", badge: "bg-blue-100 text-blue-700" },
  { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50", badge: "bg-amber-100 text-amber-700" },
  { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50", badge: "bg-emerald-100 text-emerald-700" },
  { dot: "bg-violet-500", text: "text-violet-700", bg: "bg-violet-50", badge: "bg-violet-100 text-violet-700" },
];

function speakerStyle(speaker: string | undefined) {
  if (!speaker) return speakerPalette[0];
  const idx = parseInt(speaker.replace("Speaker ", "")) - 1;
  return speakerPalette[idx % speakerPalette.length] || speakerPalette[0];
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function TimelineTranscript({
  segments,
  audioRef,
  className,
}: TimelineTranscriptProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);

  // Track audio playback position
  useEffect(() => {
    const audio = audioRef?.current;
    if (!audio) return;
    const tick = () => setCurrentTime(audio.currentTime);
    audio.addEventListener("timeupdate", tick);
    return () => audio.removeEventListener("timeupdate", tick);
  }, [audioRef]);

  // Find the active segment index
  const activeIndex = segments.findIndex(
    (s) => currentTime >= s.startTime && currentTime < s.endTime
  );

  // Auto-scroll to active segment (only during active playback)
  const isPlaying = audioRef?.current && !audioRef.current.paused;
  useEffect(() => {
    if (autoScroll && activeIndex >= 0 && isPlaying) {
      activeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeIndex, autoScroll, isPlaying]);

  // Track manual scroll
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    setAutoScroll(atBottom);
  }, []);

  const handleSeek = (time: number) => {
    const audio = audioRef?.current;
    if (audio) {
      audio.currentTime = time;
      audio.play().catch(() => {});
    }
  };

  const isEmpty = segments.length === 0;

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 select-none">
          转录原文
        </span>
        <div className="flex items-center gap-3 text-[11px] text-gray-400">
          {segments.length > 0 && (
            <>
              <span>{segments.length} 段</span>
              {segments[segments.length - 1]?.endTime > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Clock size={11} />
                  {formatTime(segments[segments.length - 1].endTime)}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Current playing indicator */}
      <AnimatePresence>
        {activeIndex >= 0 && audioRef?.current && !audioRef.current.paused && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-2 flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5 text-xs"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
            </span>
            <span className="font-mono font-medium text-blue-600">{formatTime(currentTime)}</span>
            <span className="text-blue-500">正在播放</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Timeline body */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={cn(
          "scrollbar-thin relative max-h-[520px] min-h-[100px] overflow-y-auto",
          "rounded-2xl border border-gray-100 bg-white",
          isEmpty && "flex items-center justify-center"
        )}
      >
        {isEmpty && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Clock size={24} className="text-gray-300" />
            <p className="text-sm text-gray-400">暂无转写内容</p>
          </div>
        )}

        {!isEmpty && (
          <div className="py-2">
            {segments.map((seg, i) => {
              const style = speakerStyle(seg.speaker);
              const isActive = i === activeIndex;
              const showGap = i > 0 && seg.startTime - segments[i - 1].endTime > 2;

              return (
                <div key={seg.id || i} ref={isActive ? activeRef : undefined}>
                  {/* Silent gap indicator */}
                  {showGap && (
                    <div className="flex items-center gap-3 px-5 py-1.5">
                      <div className="w-16 shrink-0 text-center">
                        <span className="text-[10px] text-gray-300 tabular-nums">
                          ···
                        </span>
                      </div>
                      <div className="h-px flex-1 bg-gray-100" />
                    </div>
                  )}

                  {/* Segment row */}
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => audioRef && handleSeek(seg.startTime)}
                    className={cn(
                      "group relative flex gap-4 px-5 py-3 transition-all cursor-pointer",
                      isActive
                        ? "bg-blue-50/70 border-y border-blue-100"
                        : "hover:bg-gray-50/50"
                    )}
                  >
                    {/* Active indicator line */}
                    {isActive && (
                      <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-blue-500 rounded-r" />
                    )}

                    {/* Time column */}
                    <div className="flex w-14 shrink-0 select-none flex-col items-center pt-0.5">
                      <span className={cn(
                        "text-xs font-mono tabular-nums transition-colors",
                        isActive ? "text-blue-600 font-semibold" : "text-gray-400 group-hover:text-gray-600"
                      )}>
                        {formatTime(seg.startTime)}
                      </span>
                      {seg.endTime > seg.startTime && (
                        <span className="mt-0.5 text-[10px] tabular-nums text-gray-300">
                          {formatTime(seg.endTime)}
                        </span>
                      )}
                    </div>

                    {/* Speaker */}
                    <div className="shrink-0 pt-0.5">
                      <div
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-white",
                          style.bg,
                          isActive && "ring-blue-200 shadow-sm"
                        )}
                      >
                        <User size={13} className={style.text} />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className={cn(
                          "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                          style.badge
                        )}>
                          {seg.speaker}
                        </span>
                        {audioRef && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleSeek(seg.startTime); }}
                            className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-blue-600 hover:bg-blue-50"
                          >
                            <Play size={10} />
                            播放
                          </button>
                        )}
                      </div>
                      <p className={cn(
                        "text-sm leading-relaxed whitespace-pre-wrap break-words",
                        isActive ? "text-gray-900" : "text-gray-700"
                      )}>
                        {seg.text}
                      </p>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
