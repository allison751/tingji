"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Recorder from "@/components/Recorder";
import Upload from "@/components/Upload";
import { transcribeAudio } from "@/services/whisper.service";

type FlowStep = "record" | "upload";

export default function RecordingPage() {
  const router = useRouter();

  const [step, setStep] = useState<FlowStep>("record");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [uploading, setUploading] = useState(false);

  const handleRecordingComplete = useCallback((blob: Blob, dur: number) => {
    console.log("[RECORDER] Recording complete:", {
      size: blob.size,
      type: blob.type,
      duration: dur,
    });
    setAudioBlob(blob);
    setDuration(dur);
    setStep("upload");
  }, []);

  const handleUpload = useCallback(
    async (file: File | Blob, fileName: string) => {
      setUploading(true);
      try {
        const result = await transcribeAudio(file, fileName);

        if (!result.success) {
          console.error("[UPLOAD] Transcribe failed:", result.error);
          throw new Error(result.error || "转写失败");
        }

        if (!result.data?.transcript) {
          throw new Error("转写结果为空");
        }

        console.log("[UPLOAD] Transcript ready, navigating to summary");

        // 存储 transcript 和 duration 到 sessionStorage
        sessionStorage.setItem("currentTranscript", result.data.transcript);
        sessionStorage.setItem("currentDuration", duration.toString());

        router.push("/summary");
      } catch (error) {
        console.error("[UPLOAD] Error:", error);
        throw error;
      } finally {
        setUploading(false);
      }
    },
    [router, duration]
  );

  return (
    <main className="mx-auto max-w-4xl p-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="text-sm text-gray-500 hover:text-black"
        >
          ← 返回
        </button>
        <h1 className="text-xl font-semibold">
          {step === "record" ? "录音" : "上传"}
        </h1>
        <div className="w-10" />
      </div>

      {/* 步骤指示 */}
      <div className="mb-6 flex items-center justify-center gap-2 text-sm">
        <span className={step === "record" ? "font-semibold text-black" : "text-gray-400"}>
          ① 录音
        </span>
        <span className="text-gray-300">→</span>
        <span className={step === "upload" ? "font-semibold text-black" : "text-gray-400"}>
          ② 上传转写
        </span>
      </div>

      {/* Recorder */}
      {step === "record" && (
        <Recorder
          onBack={() => router.push("/")}
          onComplete={handleRecordingComplete}
        />
      )}

      {/* Upload */}
      {step === "upload" && (
        <Upload
          audioBlob={audioBlob}
          onUpload={handleUpload}
          onBack={() => {
            setStep("record");
            setAudioBlob(null);
          }}
          uploading={uploading}
        />
      )}
    </main>
  );
}
