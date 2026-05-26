"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud, Loader2, Check, AlertCircle, ArrowRight, Sparkles, FileDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { exportMarkdown, exportTxt, downloadFile } from "@/lib/export";

export type UploadStep = "idle" | "uploading" | "processing" | "done";

export interface UploadResultData {
  segments: Array<{ speaker: string; text: string; startTime: number }>;
  fullText: string;
  duration: number;
  speakerCount: number;
  summary?: string | null;
}

interface FileUploadPanelProps {
  onUpload: (file: File) => Promise<void>;
  step: UploadStep;
  error: string | null;
  onDismissError: () => void;
  onViewResult?: () => void;
  resultData?: UploadResultData | null;
}

const ALLOWED_EXTS = [".mp3", ".wav", ".m4a", ".mp4", ".webm", ".flac", ".ogg", ".aac"];
const MAX_SIZE = 50 * 1024 * 1024;

function formatPreviewTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function validateFile(file: File): string | null {
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  if (!ALLOWED_EXTS.includes(ext)) {
    return `不支持的格式 (${ext})，支持 ${ALLOWED_EXTS.join(", ")}`;
  }
  if (file.size > MAX_SIZE) {
    return `文件过大 (${(file.size / 1024 / 1024).toFixed(1)}MB)，最大 50MB`;
  }
  if (file.size === 0) {
    return "文件为空";
  }
  return null;
}

export default function FileUploadPanel({
  onUpload,
  step,
  error,
  onDismissError,
  onViewResult,
  resultData,
}: FileUploadPanelProps) {
  const [dragOver, setDragOver] = useState(false);
  const [dragCount, setDragCount] = useState(0); // nested element counter
  const [fileName, setFileName] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Full-page drag detection via document-level listeners.
  // Using a counter so nested dragenter/dragleave don't flicker the overlay.
  useEffect(() => {
    let count = 0;

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      count += 1;
      if (count === 1) {
        // Only accept files (not text/links dragged from other windows)
        const hasFile = e.dataTransfer?.types?.includes("Files");
        if (hasFile) setDragOver(true);
      }
    };

    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      count -= 1;
      if (count <= 0) {
        count = 0;
        setDragOver(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      count = 0;
      setDragOver(false);
    };

    document.addEventListener("dragenter", onDragEnter);
    document.addEventListener("dragleave", onDragLeave);
    document.addEventListener("drop", onDrop);

    return () => {
      document.removeEventListener("dragenter", onDragEnter);
      document.removeEventListener("dragleave", onDragLeave);
      document.removeEventListener("drop", onDrop);
    };
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      const err = validateFile(file);
      if (err) {
        setLocalError(err);
        return;
      }
      setLocalError(null);
      setFileName(file.name);
      await onUpload(file);
    },
    [onUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);

      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;

      if (files.length > 1) {
        setLocalError("一次只能上传一个文件，请重试");
        return;
      }

      handleFile(files[0]);
    },
    [handleFile]
  );

  const displayError = localError || error;
  const interactive = step === "idle" || step === "uploading";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* ====== Drop Zone Card ====== */}
      <AnimatePresence mode="wait">
        {interactive && (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <div
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-12 text-center transition-all duration-200 ease-out",
                dragOver
                  ? "border-blue-400 bg-blue-50/70 scale-[1.01] shadow-[0_0_24px_rgba(59,130,246,0.10)]"
                  : step === "uploading"
                    ? "border-brand-200 bg-brand-50/20"
                    : "border-slate-200 bg-slate-50/40 scale-100 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_EXTS.join(",")}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
                className="hidden"
              />

              {step === "uploading" ? (
                <div className="flex flex-col items-center gap-4 py-2">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                    <Loader2 size={32} className="animate-spin text-brand-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      {fileName ? `正在上传: ${fileName}` : "上传中..."}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">文件较大时可能需要一些时间</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-2">
                  <div className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-xl transition-colors duration-200",
                    dragOver ? "bg-blue-100/60" : "bg-slate-100"
                  )}>
                    <UploadCloud size={24} className={dragOver ? "text-blue-500" : "text-slate-400"} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      {dragOver ? "松开即可上传" : "拖拽音频文件到此处"}
                    </p>
                    <p className="mt-0.5 text-[13px] text-slate-400">
                      或点击选择文件
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-350">支持 mp3 · wav · m4a</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====== Light page dim when dragging (Portal — backdrop only, no card) ====== */}
      {dragOver &&
        createPortal(
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[9998] pointer-events-none bg-black/4 backdrop-blur-[1px]"
          />,
          document.body
        )}

      {/* ====== Processing ====== */}
      <AnimatePresence>
        {step === "processing" && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="card p-8 text-center"
          >
            <div className="flex flex-col items-center gap-5 py-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                <Loader2 size={32} className="animate-spin text-brand-500" />
              </div>
              <div>
                <p className="text-base font-semibold text-gray-900">
                  {fileName ? `正在处理: ${fileName}` : "处理中..."}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  正在转写音频并分析说话人
                </p>
              </div>

              {/* Sequential progress dots — animate in order */}
              <style>{`
                @keyframes dotPulse {
                  0%, 100% { background: #d1d5db; transform: scale(1); }
                  30% { background: #818cf8; transform: scale(1.3); }
                  60% { background: #6366f1; transform: scale(1.15); }
                }
                .progress-dot { animation: dotPulse 2.4s ease-in-out infinite; }
                .progress-dot:nth-child(2) { animation-delay: 0.8s; }
                .progress-dot:nth-child(3) { animation-delay: 1.6s; }
              `}</style>
              <div className="flex items-center gap-8">
                {["ffmpeg 预处理", "Whisper 转写", "Speaker Diarization"].map((label, i) => (
                  <span key={label} className="flex items-center gap-2 text-xs text-gray-400">
                    <span
                      className="progress-dot inline-block h-2 w-2 rounded-full bg-gray-300"
                    />
                    {label}
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-400">预计 10-30 秒，请耐心等待</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====== Done: Transcript Result ====== */}
      <AnimatePresence>
        {step === "done" && resultData && (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Success banner */}
            <div className="card p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                  <Check size={20} className="text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">转写完成</p>
                  <p className="text-xs text-gray-500">
                    {resultData.segments.length} 个段落 · {resultData.speakerCount > 1 ? `${resultData.speakerCount} 位说话人` : "单人"}
                    {" · "}{Math.floor(resultData.duration / 60)}分{resultData.duration % 60}秒
                  </p>
                </div>
                {onViewResult && (
                  <button
                    onClick={onViewResult}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
                  >
                    <Sparkles size={15} />
                    AI 总结
                  </button>
                )}
              </div>
            </div>

            {/* AI Summary */}
            {resultData.summary && (
              <div className="card overflow-hidden">
                <div className="bg-gradient-to-r from-brand-50 to-purple-50 px-5 py-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-brand-600">
                    <Sparkles size={13} /> AI 总结
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-sm leading-relaxed text-gray-700">{resultData.summary}</p>
                </div>
              </div>
            )}

            {/* Timeline Transcript Preview */}
            <div className="card p-5">
              <p className="mb-4 text-[11px] font-medium uppercase tracking-wider text-gray-400">
                转写结果预览
              </p>
              <div className="max-h-[420px] overflow-y-auto">
                {resultData.segments.slice(0, 20).map((seg, i) => {
                  const time = formatPreviewTime(seg.startTime);
                  const isLast = i === Math.min(resultData.segments.length, 20) - 1;
                  return (
                    <div key={i} className="group relative flex gap-3">
                      {/* Timeline column */}
                      <div className="flex flex-col items-center w-11 shrink-0">
                        <span className="text-[11px] font-mono tabular-nums text-gray-400 pt-1 group-hover:text-gray-600 transition-colors">
                          {time}
                        </span>
                        {/* Vertical line */}
                        {!isLast && (
                          <div className="w-px flex-1 min-h-[16px] bg-gray-200 mt-1" />
                        )}
                      </div>

                      {/* Content */}
                      <div className={cn(
                        "flex-1 min-w-0 px-3 py-1.5 rounded-lg transition-colors",
                        "group-hover:bg-gray-50/60"
                      )}>
                        {/* Speaker badge */}
                        <span className={cn(
                          "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium mb-1",
                          seg.speaker === "Speaker 1"
                            ? "bg-blue-50 text-blue-600"
                            : seg.speaker === "Speaker 2"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-slate-100 text-slate-600"
                        )}>
                          {seg.speaker}
                        </span>
                        {/* Text */}
                        <p className="text-sm leading-relaxed text-gray-700">
                          {seg.text}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {resultData.segments.length > 20 && (
                  <p className="mt-2 pl-14 text-xs text-gray-400">
                    ...还有 {resultData.segments.length - 20} 个段落
                  </p>
                )}
              </div>

              {/* Export buttons */}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const { filename, content } = exportMarkdown(resultData.segments, {
                      title: "文件上传转录",
                      createdAt: new Date().toLocaleDateString("zh-CN"),
                      duration: resultData.duration,
                      speakerCount: resultData.speakerCount,
                      summary: resultData.summary || undefined,
                    });
                    downloadFile(filename, content, "text/markdown");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-all"
                >
                  <FileDown size={13} />
                  导出 Markdown
                </button>
                <button
                  onClick={() => {
                    const { filename, content } = exportTxt(resultData.segments, {
                      title: "文件上传转录",
                      createdAt: new Date().toLocaleDateString("zh-CN"),
                      duration: resultData.duration,
                      speakerCount: resultData.speakerCount,
                    });
                    downloadFile(filename, content, "text/plain");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-all"
                >
                  <FileDown size={13} />
                  导出 TXT
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====== Error ====== */}
      <AnimatePresence>
        {displayError && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-red-200 bg-red-50/50 p-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-red-700">处理失败</p>
                <p className="mt-0.5 text-sm text-red-600">{displayError}</p>
              </div>
              <button
                onClick={() => { setLocalError(null); onDismissError(); }}
                className="text-xs font-medium text-red-600 hover:text-red-700 shrink-0"
              >
                重试
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
