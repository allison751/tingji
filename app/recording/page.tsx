"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Mic, Upload as UploadIcon, FileAudio, Check, Loader2, Languages } from "lucide-react";
import Recorder from "@/components/Recorder";
import Upload from "@/components/Upload";
import { uploadFile, transcribeFile } from "@/services/whisper.service";
import { cn } from "@/lib/utils";

type FlowStep = "record" | "upload" | "transcribe";
type Language = "zh" | "en" | "auto";

const steps = [
  { key: "record", label: "录音", icon: Mic },
  { key: "upload", label: "上传", icon: UploadIcon },
  { key: "transcribe", label: "转写", icon: FileAudio },
] as const;

const languageLabels: Record<Language, string> = {
  zh: "中文",
  en: "English",
  auto: "自动",
};

export default function RecordingPage() {
  const router = useRouter();

  const [step, setStep] = useState<FlowStep>("record");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [fileId, setFileId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>("auto");

  const handleRecordingComplete = useCallback((blob: Blob, dur: number) => {
    setAudioBlob(blob);
    setDuration(dur);
    setStep("upload");
  }, []);

  const handleUpload = useCallback(
    async (file: File | Blob, fileName: string) => {
      setUploading(true);
      setUploadError(null);
      try {
        const result = await uploadFile(file, fileName);

        if (!result.success || !result.data?.fileId) {
          setUploadError(result.error || "上传失败");
          return;
        }

        console.log("[UPLOAD] File uploaded, fileId:", result.data.fileId);
        setFileId(result.data.fileId);
        setStep("transcribe");
      } catch (error) {
        const message = error instanceof Error ? error.message : "上传失败";
        setUploadError(message);
      } finally {
        setUploading(false);
      }
    },
    []
  );

  const handleTranscribe = useCallback(async () => {
    if (!fileId) return;

    setTranscribing(true);
    setTranscribeError(null);
    try {
      const result = await transcribeFile(fileId, language);

      if (!result.success) {
        setTranscribeError(result.error || "转写失败");
        return;
      }

      if (!result.data?.transcript) {
        setTranscribeError("转写结果为空");
        return;
      }

      console.log("[TRANSCRIBE] Transcript ready, navigating to summary");

      sessionStorage.setItem("currentTranscript", result.data.transcript);
      sessionStorage.setItem("currentDuration", duration.toString());

      router.push("/summary");
    } catch (error) {
      const message = error instanceof Error ? error.message : "转写失败";
      setTranscribeError(message);
    } finally {
      setTranscribing(false);
    }
  }, [fileId, duration, language, router]);

  // Auto-start transcribe when entering transcribe step
  const transcribeStartedRef = useRef(false);
  useEffect(() => {
    if (step === "transcribe" && fileId && !transcribeStartedRef.current) {
      transcribeStartedRef.current = true;
      handleTranscribe();
    }
    if (step !== "transcribe") {
      transcribeStartedRef.current = false;
    }
  }, [step, fileId, handleTranscribe]);

  const isDone = (key: string) => {
    const order = ["record", "upload", "transcribe"];
    return order.indexOf(step) > order.indexOf(key);
  };

  return (
    <div className="mx-auto max-w-2xl">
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
          返回
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              新建录音
            </h1>
            <p className="mt-1 text-sm text-gray-500">录制音频并进行 AI 转写</p>
          </div>

          {/* Language selector */}
          <div className="flex items-center gap-1.5 rounded-xl bg-gray-100 p-1">
            {(Object.entries(languageLabels) as [Language, string][]).map(
              ([key, label]) => (
                <button
                  key={key}
                  onClick={() => setLanguage(key)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                    language === key
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {label}
                </button>
              )
            )}
          </div>
        </div>
      </motion.div>

      {/* Steps indicator */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="mb-8"
      >
        <div className="flex items-center justify-center gap-1">
          {steps.map((s, i) => {
            const isActive = step === s.key;
            const done = isDone(s.key);
            const Icon = s.icon;

            return (
              <div key={s.key} className="flex items-center gap-1">
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all",
                    isActive && "bg-brand-50 text-brand-700 shadow-sm",
                    done && "bg-emerald-50 text-emerald-700",
                    !isActive && !done && "text-gray-400"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      isActive && "bg-brand-600 text-white",
                      done && "bg-emerald-500 text-white",
                      !isActive && !done && "bg-gray-100 text-gray-400"
                    )}
                  >
                    {done ? <Check size={13} /> : <Icon size={13} />}
                  </div>
                  {s.label}
                </div>
                {i < steps.length - 1 && (
                  <div className="h-px w-6 bg-gray-200" />
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {step === "record" && (
          <motion.div
            key="record"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
          >
            <Recorder
              onBack={() => router.push("/")}
              onComplete={handleRecordingComplete}
            />
          </motion.div>
        )}

        {step === "upload" && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <Upload
              audioBlob={audioBlob}
              onUpload={handleUpload}
              onBack={() => {
                setStep("record");
                setAudioBlob(null);
                setUploadError(null);
              }}
              uploading={uploading}
            />
            {uploadError && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-2xl border border-red-200 bg-red-50/50 p-4 text-center"
              >
                <p className="text-sm text-red-600">{uploadError}</p>
                <button
                  onClick={() => setUploadError(null)}
                  className="mt-2 text-sm font-medium text-red-600 hover:text-red-700"
                >
                  关闭
                </button>
              </motion.div>
            )}
          </motion.div>
        )}

        {step === "transcribe" && (
          <motion.div
            key="transcribe"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <div className="card p-8 text-center">
              {transcribing && (
                <motion.div
                  key="transcribing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-4 py-8"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                    <Loader2 size={32} className="animate-spin text-brand-600" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-gray-900">
                      正在转写中...
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Whisper 正在处理你的音频文件
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1">
                      <Languages size={12} className="text-gray-500" />
                      <span className="text-xs text-gray-600">
                        {languageLabels[language]}
                      </span>
                    </div>
                  </div>
                  {duration > 0 && (
                    <p className="text-xs text-gray-400">
                      音频时长: {Math.floor(duration / 60)}分{duration % 60}秒
                    </p>
                  )}
                </motion.div>
              )}

              {transcribeError && !transcribing && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-4 py-6"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                    <FileAudio size={24} className="text-red-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">转写失败</p>
                    <p className="mt-1 text-sm text-red-600">{transcribeError}</p>
                  </div>
                  <div className="flex gap-3 mt-2">
                    <button
                      onClick={() => {
                        setTranscribeError(null);
                        handleTranscribe();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-500 active:scale-[0.98]"
                    >
                      重试转写
                    </button>
                    <button
                      onClick={() => {
                        setTranscribeError(null);
                        setStep("upload");
                      }}
                      className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 active:scale-[0.98]"
                    >
                      返回上一步
                    </button>
                  </div>
                </motion.div>
              )}

              {!transcribing && !transcribeError && (
                <motion.div
                  key="start"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-4 py-8"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50">
                    <FileAudio size={28} className="text-brand-600" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-gray-900">
                      文件已上传，准备转写
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      点击下方按钮开始转写
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1">
                      <Languages size={12} className="text-gray-500" />
                      <span className="text-xs text-gray-600">
                        {languageLabels[language]}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleTranscribe}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
                  >
                    <FileAudio size={17} />
                    开始转写
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
