"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Mic, Upload as UploadIcon, FileAudio, Check,
  Loader2, Languages, Sparkles, Zap, FileUp,
} from "lucide-react";
import Recorder from "@/components/Recorder";
import Upload from "@/components/Upload";
import TranscriptPanel from "@/components/TranscriptPanel";
import { uploadFile, transcribeFile } from "@/services/whisper.service";
import { cn } from "@/lib/utils";
import type { TranscriptSegment } from "@/types/recording";

type RecordingMode = "stream" | "batch";
type BatchStep = "record" | "upload" | "transcribe";
type Language = "zh" | "en" | "auto";

const languageLabels: Record<Language, string> = {
  zh: "中文",
  en: "English",
  auto: "自动",
};

function formatDurationText(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}分${s}秒` : `${s}秒`;
}

export default function RecordingPage() {
  const router = useRouter();

  // ---- Shared state ----
  const [mode, setMode] = useState<RecordingMode>("stream");
  const [language, setLanguage] = useState<Language>("auto");

  // ---- Streaming state ----
  const [sessionId, setSessionId] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [streamFullText, setStreamFullText] = useState("");
  const [streamDuration, setStreamDuration] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [speakerCount, setSpeakerCount] = useState(1);
  const [streamComplete, setStreamComplete] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  // ---- Batch state ----
  const [batchStep, setBatchStep] = useState<BatchStep>("record");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [fileId, setFileId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);

  const isRecording = mode === "stream" && isStreaming && !finalizing;

  // ---- Navigation helper ----
  const goToSummary = useCallback((text: string, dur: number, speakers: number) => {
    sessionStorage.setItem("currentTranscript", text);
    sessionStorage.setItem("currentDuration", dur.toString());
    sessionStorage.setItem("speakerCount", speakers.toString());
    sessionStorage.setItem("streamSource", "true");
    router.push("/summary");
  }, [router]);

  // ---- Streaming: lifecycle ----
  useEffect(() => {
    return () => {
      if (sessionId) {
        fetch("/api/stream/finalize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        }).catch(() => {});
      }
    };
  }, [sessionId]);

  const startSession = useCallback(async (lang: Language): Promise<boolean> => {
    try {
      const res = await fetch("/api/stream/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang }),
      });
      const data = await res.json();
      if (data.success && data.data.sessionId) {
        const sid = data.data.sessionId;
        setSessionId(sid);
        sessionIdRef.current = sid;
        console.log("[STREAM] Session created:", sid);
        return true;
      }
      setStreamError("无法创建转写会话，请重试");
      return false;
    } catch (err) {
      console.error("[STREAM] Failed to start session:", err);
      setStreamError("网络连接失败，请检查网络后重试");
      return false;
    }
  }, []);

  const handleChunk = useCallback(async (blob: Blob, index: number) => {
    const sid = sessionIdRef.current;
    if (!sid) return;
    const formData = new FormData();
    formData.append("file", blob, `chunk_${index}.webm`);
    formData.append("sessionId", sid);
    try {
      const res = await fetch("/api/stream/chunk", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        setSegments(data.data.segments || []);
        setStreamFullText(data.data.fullText || "");
      }
    } catch (err) {
      console.error("[STREAM] Chunk error:", err);
    }
  }, []);

  const finalizeSession = useCallback(async () => {
    const sid = sessionIdRef.current;
    if (!sid) return streamFullText;
    try {
      const res = await fetch("/api/stream/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sid }),
      });
      const data = await res.json();
      if (data.success) {
        setSegments(data.data.segments || []);
        const text = data.data.fullText || "";
        setStreamFullText(text);
        setSpeakerCount(data.data.speakerCount || 1);
        return text;
      }
    } catch (err) {
      console.error("[STREAM] Finalize error:", err);
    }
    return streamFullText;
  }, [streamFullText]);

  const handleStreamStart = useCallback(async () => {
    setSegments([]);
    setStreamFullText("");
    setStreamComplete(false);
    setStreamError(null);
    setIsStreaming(true);
    const ok = await startSession(language);
    if (!ok) {
      // Session creation failed — stop the recorder's startRecording will be called
      // but chunks will be silently dropped (sessionIdRef is null)
      // The error message will show in the UI
    }
  }, [language, startSession]);

  const handleStreamComplete = useCallback(async (blob: Blob, dur: number) => {
    setStreamDuration(dur);
    setIsStreaming(false);
    setFinalizing(true);
    // Use ref for latest sessionId (avoids stale closure)
    const sid = sessionIdRef.current;
    if (sid) {
      await finalizeSession();
    } else {
      console.warn("[STREAM] No sessionId at completion — chunks were not sent");
    }
    setFinalizing(false);
    setStreamComplete(true);
  }, [finalizeSession]);

  const handleStreamReset = useCallback(() => {
    setSegments([]);
    setStreamFullText("");
    setStreamComplete(false);
    setStreamDuration(0);
    setSpeakerCount(1);
    setSessionId(null);
    sessionIdRef.current = null;
  }, []);

  // ---- Batch: upload & transcribe ----
  const handleBatchUpload = useCallback(async (file: File | Blob, fileName: string) => {
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadFile(file, fileName);
      if (!result.success || !result.data?.fileId) {
        setUploadError(result.error || "上传失败");
        return;
      }
      setFileId(result.data.fileId);
      setBatchStep("transcribe");
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "上传失败");
    } finally {
      setUploading(false);
    }
  }, []);

  const handleBatchTranscribe = useCallback(async () => {
    if (!fileId) return;
    setTranscribing(true);
    setTranscribeError(null);
    try {
      const result = await transcribeFile(fileId, language);
      if (!result.success) { setTranscribeError(result.error || "转写失败"); return; }
      if (!result.data?.transcript) { setTranscribeError("转写结果为空"); return; }
      sessionStorage.setItem("currentTranscript", result.data.transcript);
      sessionStorage.setItem("currentDuration", duration.toString());
      router.push("/summary");
    } catch (error) {
      setTranscribeError(error instanceof Error ? error.message : "转写失败");
    } finally {
      setTranscribing(false);
    }
  }, [fileId, duration, language, router]);

  const transcribeStartedRef = useRef(false);
  useEffect(() => {
    if (batchStep === "transcribe" && fileId && !transcribeStartedRef.current) {
      transcribeStartedRef.current = true;
      handleBatchTranscribe();
    }
    if (batchStep !== "transcribe") transcribeStartedRef.current = false;
  }, [batchStep, fileId, handleBatchTranscribe]);

  // ---- Switch mode: reset ----
  const switchMode = (m: RecordingMode) => {
    setMode(m);
    if (m === "stream") {
      handleStreamReset();
    }
  };

  return (
    <div className={cn("mx-auto", mode === "stream" && (isStreaming || streamComplete) ? "max-w-3xl" : "max-w-2xl")}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <button
          onClick={() => router.push("/")}
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-700"
        >
          <ArrowLeft size={15} />
          返回
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {mode === "stream" ? "实时转写" : "文件上传"}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {mode === "stream"
                ? (isStreaming ? "实时转写中..." : streamComplete ? "转写完成" : "录音并实时查看转写结果")
                : "上传音频文件进行转写"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode toggle */}
            <div className="flex items-center gap-0.5 rounded-xl bg-gray-100 p-1 mr-2">
              <button
                onClick={() => switchMode("stream")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
                  mode === "stream" ? "bg-white text-brand-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
                )}
              >
                <Zap size={12} />
                实时
              </button>
              <button
                onClick={() => switchMode("batch")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
                  mode === "batch" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                )}
              >
                <FileUp size={12} />
                文件
              </button>
            </div>

            {/* Language selector */}
            <div className="flex items-center gap-0.5 rounded-xl bg-gray-100 p-1">
              {(Object.entries(languageLabels) as [Language, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setLanguage(key)}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
                    language === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* ============ STREAM MODE ============ */}
      {mode === "stream" && (
        <AnimatePresence mode="wait">
          {/* Stream: recording or idle */}
          {!streamComplete && (
            <motion.div
              key="stream-recording"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <Recorder
                onBack={() => router.push("/")}
                onComplete={handleStreamComplete}
                streaming
                onChunk={handleChunk}
                onStart={handleStreamStart}
              />

              {isStreaming && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  <TranscriptPanel
                    segments={segments}
                    isRecording={isStreaming}
                    finalizing={finalizing}
                    duration={segments.length > 0 ? segments[segments.length - 1].endTime : undefined}
                  />
                </motion.div>
              )}

              {/* Stream error */}
              {streamError && isStreaming && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-center">
                  <p className="text-sm text-amber-700">{streamError}</p>
                  <p className="mt-1 text-xs text-amber-500">录音仍在进行，但实时转写不可用。结束后可切换到文件模式上传。</p>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Stream: finalizing */}
          {finalizing && (
            <motion.div
              key="stream-finalizing"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-10 text-center"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
                  <Loader2 size={32} className="animate-spin text-amber-500" />
                </div>
                <div>
                  <p className="text-base font-semibold text-gray-900">正在处理转写结果</p>
                  <p className="mt-1 text-sm text-gray-500">
                    Whisper 正在优化全文转写 · 分析说话人 · 生成摘要
                  </p>
                </div>
                {/* Show existing partial transcript during finalize */}
                {segments.length > 0 && (
                  <div className="mt-2 w-full max-w-md rounded-xl bg-gray-50 p-4 text-left">
                    <p className="text-[11px] font-medium text-gray-400 mb-2">
                      实时转写结果（{segments.length} 段）
                    </p>
                    <div className="max-h-32 overflow-y-auto space-y-1.5">
                      {segments.slice(-5).map((seg) => (
                        <p key={seg.id} className="text-xs text-gray-600 leading-relaxed">
                          <span className="font-medium text-gray-400">{seg.speaker}: </span>
                          {seg.text.slice(0, 80)}{seg.text.length > 80 ? "..." : ""}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-xs text-gray-400">
                  预计需要 10-30 秒，请耐心等待
                </p>
              </div>
            </motion.div>
          )}

          {/* Stream: completed with text */}
          {streamComplete && !finalizing && segments.length > 0 && streamFullText && (
            <motion.div
              key="stream-complete"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                  <Sparkles size={18} className="text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-emerald-800">转写完成</p>
                  <p className="text-xs text-emerald-600">
                    {formatDurationText(streamDuration)} · {speakerCount > 1 ? `${speakerCount} 位说话人` : `${segments.length} 个段落`}
                  </p>
                </div>
                <button
                  onClick={() => goToSummary(streamFullText, streamDuration, speakerCount)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-emerald-500 hover:shadow-glow active:scale-[0.98]"
                >
                  <Sparkles size={15} /> AI 总结
                </button>
              </div>

              <TranscriptPanel
                segments={segments.map(s => ({ ...s, isPartial: false }))}
                isRecording={false}
                duration={streamDuration}
              />

              <div className="flex justify-center gap-3 pt-2 pb-6">
                <button
                  onClick={() => goToSummary(streamFullText, streamDuration, speakerCount)}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
                >
                  <Sparkles size={16} /> AI 总结
                </button>
                <button
                  onClick={handleStreamReset}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50 active:scale-[0.98]"
                >
                  重新录音
                </button>
              </div>
            </motion.div>
          )}

          {/* Stream: completed but empty (session failed or no speech detected) */}
          {streamComplete && !finalizing && (segments.length === 0 || !streamFullText) && (
            <motion.div
              key="stream-empty"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-10 text-center"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                  <FileAudio size={24} className="text-gray-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">未获取到转写结果</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {streamError || "可能原因：录音时间太短、未检测到语音、或网络异常"}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleStreamReset}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-medium text-white hover:bg-brand-500 active:scale-[0.98]"
                  >
                    重新录音
                  </button>
                  <button
                    onClick={() => switchMode("batch")}
                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 active:scale-[0.98]"
                  >
                    切换到文件上传模式
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* ============ BATCH MODE ============ */}
      {mode === "batch" && (
        <AnimatePresence mode="wait">
          {/* Batch: steps */}
          {(!audioBlob || batchStep === "record") && batchStep !== "upload" && batchStep !== "transcribe" && (
            <motion.div
              key="batch-record"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
            >
              {/* Steps indicator */}
              <div className="mb-6 flex items-center justify-center gap-1">
                {[
                  { key: "record", label: "录音", icon: Mic },
                  { key: "upload", label: "上传", icon: UploadIcon },
                  { key: "transcribe", label: "转写", icon: FileAudio },
                ].map((s, i) => {
                  const isActive = batchStep === s.key;
                  const done = ["upload", "transcribe"].indexOf(batchStep) > i;
                  const Icon = s.icon;
                  return (
                    <div key={s.key} className="flex items-center gap-1">
                      <div className={cn(
                        "flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition-all",
                        isActive && "bg-brand-50 text-brand-700 shadow-sm",
                        done && "bg-emerald-50 text-emerald-700",
                        !isActive && !done && "text-gray-400"
                      )}>
                        <div className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                          isActive && "bg-brand-600 text-white",
                          done && "bg-emerald-500 text-white",
                          !isActive && !done && "bg-gray-100 text-gray-400"
                        )}>
                          {done ? <Check size={13} /> : <Icon size={13} />}
                        </div>
                        {s.label}
                      </div>
                      {i < 2 && <div className="h-px w-6 bg-gray-200" />}
                    </div>
                  );
                })}
              </div>

              <Recorder
                onBack={() => router.push("/")}
                onComplete={(blob, dur) => {
                  setAudioBlob(blob);
                  setDuration(dur);
                  setBatchStep("upload");
                }}
              />
            </motion.div>
          )}

          {/* Batch: upload */}
          {batchStep === "upload" && (
            <motion.div key="batch-upload" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <Upload
                audioBlob={audioBlob}
                onUpload={handleBatchUpload}
                onBack={() => { setBatchStep("record"); setAudioBlob(null); setUploadError(null); }}
                uploading={uploading}
              />
              {uploadError && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-red-200 bg-red-50/50 p-4 text-center">
                  <p className="text-sm text-red-600">{uploadError}</p>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Batch: transcribe */}
          {batchStep === "transcribe" && (
            <motion.div key="batch-transcribe" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <div className="card p-8 text-center">
                {transcribing ? (
                  <div className="flex flex-col items-center gap-4 py-8">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                      <Loader2 size={32} className="animate-spin text-brand-600" />
                    </div>
                    <p className="text-base font-semibold text-gray-900">正在转写中...</p>
                    <p className="text-sm text-gray-500">Whisper 正在处理音频文件</p>
                  </div>
                ) : transcribeError ? (
                  <div className="flex flex-col items-center gap-4 py-6">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                      <FileAudio size={24} className="text-red-500" />
                    </div>
                    <p className="text-sm font-medium text-gray-900">转写失败</p>
                    <p className="text-sm text-red-600">{transcribeError}</p>
                    <div className="flex gap-3">
                      <button onClick={() => { setTranscribeError(null); handleBatchTranscribe(); }} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-500 active:scale-[0.98]">重试</button>
                      <button onClick={() => { setTranscribeError(null); setBatchStep("upload"); }} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 active:scale-[0.98]">返回</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 py-8">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                      <FileAudio size={28} className="text-brand-600" />
                    </div>
                    <p className="text-base font-semibold text-gray-900">文件已上传</p>
                    <p className="text-sm text-gray-500">点击开始转写</p>
                    <button onClick={handleBatchTranscribe} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]">
                      <FileAudio size={17} /> 开始转写
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
