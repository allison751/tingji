"use client";

import { useEffect, useRef } from "react";
import { useRecorder } from "@/hooks/useRecorder";

interface RecorderProps {
  onComplete?: (blob: Blob, duration: number) => void;
  onBack?: () => void;
}

const statusLabels: Record<string, string> = {
  idle: "准备录音",
  recording: "🔴 录音中",
  paused: "⏸ 已暂停",
  processing: "处理中...",
  completed: "✅ 录音完成",
};

export default function Recorder({ onComplete, onBack }: RecorderProps) {
  const {
    recordingState,
    elapsed,
    audioBlob,
    audioUrl,
    error,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    resetRecording,
    formatTime,
  } = useRecorder();

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const elapsedRef = useRef(elapsed);
  elapsedRef.current = elapsed;

  // 录音完成时通知父组件
  useEffect(() => {
    if (recordingState === "completed" && audioBlob && onCompleteRef.current) {
      onCompleteRef.current(audioBlob, elapsedRef.current);
    }
  }, [recordingState, audioBlob]);

  const handleStop = () => {
    stopRecording();
  };

  return (
    <div className="rounded-xl border bg-white p-8 text-center">
      {/* 计时器 */}
      <div className="mb-6">
        <p className="font-mono text-5xl tabular-nums tracking-tight">
          {formatTime(elapsed)}
        </p>
        <p className="mt-2 text-sm text-gray-500">
          {statusLabels[recordingState]}
        </p>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* 音频回放 */}
      {audioUrl && recordingState === "completed" && (
        <div className="mb-6">
          <audio controls className="mx-auto h-10 w-full max-w-sm">
            <source src={audioUrl} type="audio/webm" />
          </audio>
          <p className="mt-1 text-xs text-gray-400">
            录音时长: {formatTime(elapsed)}
          </p>
        </div>
      )}

      {/* 控制按钮 */}
      <div className="flex items-center justify-center gap-3">
        {recordingState === "idle" && (
          <div className="flex gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
              >
                返回
              </button>
            )}
            <button
              onClick={startRecording}
              className="rounded-lg bg-black px-6 py-3 text-white hover:bg-gray-800"
            >
              开始录音
            </button>
          </div>
        )}

        {recordingState === "recording" && (
          <>
            <button
              onClick={pauseRecording}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
            >
              暂停
            </button>
            <button
              onClick={handleStop}
              className="rounded-lg bg-red-600 px-6 py-3 text-white hover:bg-red-700"
            >
              结束录音
            </button>
          </>
        )}

        {recordingState === "paused" && (
          <>
            <button
              onClick={resumeRecording}
              className="rounded-lg bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
            >
              继续录音
            </button>
            <button
              onClick={handleStop}
              className="rounded-lg bg-red-600 px-6 py-3 text-white hover:bg-red-700"
            >
              结束录音
            </button>
          </>
        )}

        {recordingState === "processing" && (
          <div className="flex flex-col items-center gap-2 py-4">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-black" />
            <p className="text-sm text-gray-500">正在保存录音...</p>
          </div>
        )}

        {recordingState === "completed" && (
          <div className="flex gap-3">
            <button
              onClick={resetRecording}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
            >
              重新录音
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
