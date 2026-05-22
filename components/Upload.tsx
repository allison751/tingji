"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload as UploadIcon, FileAudio, Loader2, ArrowLeft, Check } from "lucide-react";
import ErrorMessage from "./ErrorMessage";

interface UploadProps {
  audioBlob?: Blob | null;
  onUpload: (file: File | Blob, fileName: string) => Promise<void>;
  onBack?: () => void;
  uploading: boolean;
}

export default function Upload({
  audioBlob,
  onUpload,
  onBack,
  uploading,
}: UploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setSelectedFileName(file.name);
      try {
        await onUpload(file, file.name);
      } catch (err) {
        const message = err instanceof Error ? err.message : "上传失败";
        setError(message);
      }
    },
    [onUpload]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleUploadRecording = useCallback(async () => {
    if (audioBlob) {
      setError(null);
      const ext = audioBlob.type.includes("mp4") ? "mp4" : "webm";
      const fileName = `recording_${Date.now()}.${ext}`;
      setSelectedFileName(fileName);
      try {
        await onUpload(audioBlob, fileName);
      } catch (err) {
        const message = err instanceof Error ? err.message : "上传失败";
        setError(message);
      }
    }
  }, [audioBlob, onUpload]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      {/* Recording quick upload */}
      <AnimatePresence>
        {audioBlob && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="card overflow-hidden p-5"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50">
                <FileAudio size={20} className="text-brand-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">录音已完成</p>
                <p className="text-xs text-gray-500">
                  {(audioBlob.size / 1024).toFixed(1)} KB · 准备转写
                </p>
              </div>
              {!uploading ? (
                <button
                  onClick={handleUploadRecording}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
                >
                  <UploadIcon size={15} />
                  上传并转写
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-5 py-2.5">
                  <Loader2 size={15} className="animate-spin text-brand-600" />
                  <span className="text-sm text-brand-600">上传中...</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Divider */}
      {audioBlob && (
        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-gradient-to-r from-gray-200 to-transparent" />
          <span className="text-xs font-medium text-gray-400">或者选择本地文件</span>
          <div className="flex-1 h-px bg-gradient-to-l from-gray-200 to-transparent" />
        </div>
      )}

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-200 ${
          dragOver
            ? "border-brand-400 bg-brand-50/50 shadow-glow"
            : "border-gray-200 bg-gray-50/50 hover:border-gray-300 hover:bg-gray-50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/webm,audio/wav,audio/mp3,.webm,.wav,.mp3"
          onChange={handleFileSelect}
          className="hidden"
        />

        <AnimatePresence mode="wait">
          {uploading ? (
            <motion.div
              key="uploading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3 py-4"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
                <Loader2 size={28} className="animate-spin text-brand-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">
                  {selectedFileName ? `正在转写: ${selectedFileName}` : "正在处理..."}
                </p>
                <p className="mt-1 text-xs text-gray-400">这可能需要一些时间</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="drop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3 py-2"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                <UploadIcon size={24} className="text-gray-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">
                  拖拽音频文件到此处，或点击选择文件
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  支持 webm / wav / mp3 格式，最大 50MB
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <ErrorMessage message={error} onRetry={() => setError(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back button */}
      {onBack && !uploading && (
        <div className="text-center">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-700"
          >
            <ArrowLeft size={15} />
            返回
          </button>
        </div>
      )}
    </motion.div>
  );
}
