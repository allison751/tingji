"use client";

import { useState, useRef, useCallback } from "react";
import ErrorMessage from "./ErrorMessage";

interface UploadProps {
  /** 已有 Blob（从 Recorder 传入） */
  audioBlob?: Blob | null;
  /** 文件上传回调 */
  onUpload: (file: File | Blob, fileName: string) => Promise<void>;
  /** 返回回调 */
  onBack?: () => void;
  /** 是否正在上传 */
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
      if (file) {
        handleFile(file);
      }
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
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const handleUploadRecording = useCallback(async () => {
    if (audioBlob) {
      setError(null);
      // 根据实际 MIME type 确定文件扩展名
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
    <div className="space-y-4">
      {/* 已有录音 - 快捷上传 */}
      {audioBlob && (
        <div className="rounded-xl border bg-white p-6 text-center">
          <p className="mb-2 text-sm text-gray-500">录音已完成</p>
          <p className="mb-4 text-sm text-gray-700">
            文件大小: {(audioBlob.size / 1024).toFixed(1)} KB
          </p>
          {!uploading && (
            <button
              onClick={handleUploadRecording}
              className="rounded-lg bg-black px-6 py-3 text-white hover:bg-gray-800"
            >
              上传并转写
            </button>
          )}
          {uploading && (
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-black" />
              <p className="text-sm text-gray-500">正在上传并转写音频...</p>
            </div>
          )}
        </div>
      )}

      {/* 分隔线 */}
      {audioBlob && (
        <div className="flex items-center gap-4">
          <div className="flex-1 border-t border-gray-200" />
          <span className="text-xs text-gray-400">或者选择本地文件</span>
          <div className="flex-1 border-t border-gray-200" />
        </div>
      )}

      {/* 文件选择/拖拽区 */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragOver
            ? "border-black bg-gray-100"
            : "border-gray-300 bg-gray-50 hover:border-gray-400"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/webm,audio/wav,audio/mp3,.webm,.wav,.mp3"
          onChange={handleFileSelect}
          className="hidden"
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-black" />
            <p className="text-sm text-gray-500">
              {selectedFileName
                ? `正在转写: ${selectedFileName}`
                : "正在处理..."}
            </p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500">
              拖拽音频文件到此处，或点击选择文件
            </p>
            <p className="mt-1 text-xs text-gray-400">
              支持 webm / wav / mp3 格式，最大 50MB
            </p>
          </>
        )}
      </div>

      {/* 错误提示 */}
      {error && <ErrorMessage message={error} onRetry={() => setError(null)} />}

      {/* 返回按钮 */}
      {onBack && !uploading && (
        <div className="text-center">
          <button
            onClick={onBack}
            className="text-sm text-gray-500 hover:text-black"
          >
            ← 返回
          </button>
        </div>
      )}
    </div>
  );
}
