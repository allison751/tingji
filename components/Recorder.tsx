"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Pause, Play, Square, RotateCcw, MonitorUp, Monitor } from "lucide-react";
import { useRecorder } from "@/hooks/useRecorder";
import AnimatedWaveform from "./AnimatedWaveform";
import LiveBadge from "./LiveBadge";
import { cn } from "@/lib/utils";

interface RecorderProps {
  onComplete?: (blob: Blob, duration: number) => void;
  onBack?: () => void;
  streaming?: boolean;
  onChunk?: (blob: Blob, index: number) => void;
  onStart?: () => Promise<void>;
}

const statusLabels: Record<string, string> = {
  idle: "准备就绪",
  recording: "正在录音",
  paused: "已暂停",
  processing: "处理中...",
  completed: "录音完成",
};

export default function Recorder({ onComplete, onBack, streaming, onChunk, onStart }: RecorderProps) {
  const {
    recordingState,
    elapsed,
    audioBlob,
    audioUrl,
    error,
    audioSource,
    isSystemAudioSupported,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    resetRecording,
    formatTime,
  } = useRecorder({ timeslice: streaming ? 10000 : 0, onChunk });

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const elapsedRef = useRef(elapsed);
  elapsedRef.current = elapsed;

  useEffect(() => {
    if (recordingState === "completed" && audioBlob && onCompleteRef.current) {
      onCompleteRef.current(audioBlob, elapsedRef.current);
    }
  }, [recordingState, audioBlob]);

  const isRecording = recordingState === "recording";
  const isPaused = recordingState === "paused";
  const isProcessing = recordingState === "processing";

  return (
    <div className="card p-8">
      {/* Timer display */}
      <div className="relative mb-8 flex flex-col items-center">
        {/* Waveform for recording state */}
        <AnimatePresence>
          {(isRecording || isPaused) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 overflow-hidden"
            >
              <AnimatedWaveform active={isRecording} bars={20} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Timer — no key, no layout animation, tabular-nums keeps width stable */}
        <p className="font-mono text-6xl font-light tabular-nums tracking-tighter text-gray-900">
          {formatTime(elapsed)}
        </p>

        {/* Status badge */}
        <div className="mt-3 flex items-center justify-center gap-2">
          {isRecording && <LiveBadge />}
          {!isRecording && !isProcessing && (
            <span className="text-sm text-gray-500">
              {statusLabels[recordingState]}
            </span>
          )}
          {isProcessing && (
            <span className="inline-flex items-center gap-2 text-sm text-brand-600">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-300 border-t-brand-600" />
              {statusLabels[recordingState]}
            </span>
          )}
          {/* Audio source indicator */}
          {isRecording && audioSource && (
            <span className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
              audioSource === "system"
                ? "bg-purple-50 text-purple-600"
                : "bg-gray-100 text-gray-600"
            )}>
              {audioSource === "system" ? (
                <><Monitor size={10} /> 系统+麦克风</>
              ) : (
                <><Mic size={10} /> 麦克风</>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
          >
            <p className="text-sm text-red-600">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Audio playback */}
      <AnimatePresence>
        {audioUrl && recordingState === "completed" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 overflow-hidden"
          >
            <div className="rounded-xl bg-gray-50 p-4">
              <audio controls className="mx-auto h-9 w-full max-w-sm">
                <source src={audioUrl} type="audio/webm" />
              </audio>
              <p className="mt-2 text-center text-xs text-gray-500">
                录音时长: {formatTime(elapsed)}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        <AnimatePresence>
          {/* Idle */}
          {recordingState === "idle" && (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <div className="flex gap-3">
                {onBack && (
                  <button
                    onClick={onBack}
                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50 hover:border-gray-300"
                  >
                    返回
                  </button>
                )}
                {/* Mic only button */}
                <button
                  onClick={async () => {
                    if (onStart) await onStart();
                    startRecording(false);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-medium text-white transition-all hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
                >
                  <Mic size={17} />
                  麦克风录音
                </button>
              </div>

              {/* System audio button */}
              {isSystemAudioSupported && (
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    onClick={async () => {
                      if (onStart) await onStart();
                      startRecording(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border-2 border-brand-200 bg-brand-50/50 px-5 py-3 text-sm font-medium text-brand-700 transition-all hover:bg-brand-100 hover:border-brand-300 active:scale-[0.98]"
                  >
                    <MonitorUp size={17} />
                    共享系统音频并录音
                  </button>
                  <p className="text-[11px] text-gray-400">
                    采集系统/标签页播放声音 + 麦克风
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* Recording */}
          {recordingState === "recording" && (
            <motion.div
              key="recording"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex gap-3"
            >
              <button
                onClick={pauseRecording}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 transition-all hover:bg-gray-50"
              >
                <Pause size={17} />
                暂停
              </button>
              <button
                onClick={stopRecording}
                className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-red-600 active:scale-[0.98]"
              >
                <Square size={17} fill="currentColor" />
                结束录音
              </button>
            </motion.div>
          )}

          {/* Paused */}
          {recordingState === "paused" && (
            <motion.div
              key="paused"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex gap-3"
            >
              <button
                onClick={resumeRecording}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-medium text-white transition-all hover:bg-brand-500 active:scale-[0.98]"
              >
                <Play size={17} fill="currentColor" />
                继续录音
              </button>
              <button
                onClick={stopRecording}
                className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-red-600 active:scale-[0.98]"
              >
                <Square size={17} fill="currentColor" />
                结束
              </button>
            </motion.div>
          )}

          {/* Processing */}
          {recordingState === "processing" && (
            <motion.div
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3 py-4"
            >
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-gray-200 border-t-brand-600" />
              <p className="text-sm text-gray-500">正在保存录音...</p>
            </motion.div>
          )}

          {/* Completed */}
          {recordingState === "completed" && (
            <motion.div
              key="completed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex gap-3"
            >
              <button
                onClick={resetRecording}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50"
              >
                <RotateCcw size={17} />
                重新录音
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
