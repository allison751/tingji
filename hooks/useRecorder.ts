"use client";

import { useState, useRef, useCallback, useEffect } from "react";

export type RecordingState =
  | "idle"
  | "recording"
  | "paused"
  | "processing"
  | "completed";

export type AudioSource = "mic" | "system" | null;

interface UseRecorderOptions {
  /** 分片间隔 (ms)，启用后每 N 毫秒触发 onChunk 回调 */
  timeslice?: number;
  /** 音频分片回调（用于实时转写） */
  onChunk?: (blob: Blob, index: number) => void;
}

interface UseRecorderReturn {
  recordingState: RecordingState;
  elapsed: number;
  audioBlob: Blob | null;
  audioUrl: string | null;
  error: string | null;
  audioSource: AudioSource;
  isSystemAudioSupported: boolean;
  startRecording: (captureSystemAudio?: boolean) => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => void;
  resetRecording: () => void;
  formatTime: (seconds: number) => string;
}

export function useRecorder(options: UseRecorderOptions = {}): UseRecorderReturn {
  const { timeslice = 0, onChunk } = options;

  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioSource, setAudioSource] = useState<AudioSource>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunkIndexRef = useRef(0);

  // Keep callback refs fresh
  const onChunkRef = useRef(onChunk);
  onChunkRef.current = onChunk;

  // Check if getDisplayMedia supports audio (Chrome 74+, Edge 79+)
  // useState + useEffect to avoid SSR hydration mismatch
  const [isSystemAudioSupported, setIsSystemAudioSupported] = useState(false);
  useEffect(() => {
    setIsSystemAudioSupported(
      typeof navigator !== "undefined" &&
      "mediaDevices" in navigator &&
      "getDisplayMedia" in navigator.mediaDevices
    );
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const formatTime = useCallback((seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }, []);

  const stopAllTracks = useCallback(() => {
    // Close AudioContext first — disconnects all nodes
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    // Stop mixed output stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    // Stop source streams
    if (displayStreamRef.current) {
      displayStreamRef.current.getTracks().forEach((t) => t.stop());
      displayStreamRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async (captureSystemAudio = false) => {
    setError(null);
    setAudioBlob(null);
    setAudioUrl(null);
    chunkIndexRef.current = 0;
    chunksRef.current = [];
    try {
      let combinedStream: MediaStream;

      if (captureSystemAudio && isSystemAudioSupported) {
        // ---- System audio + Mic mode (dual capture) ----
        // MediaRecorder only reliably captures ONE audio track.
        // Use AudioContext to mix system audio + mic into a single destination track.
        let displayStream: MediaStream;
        try {
          displayStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true,
          });
          displayStreamRef.current = displayStream;
        } catch (displayErr) {
          const e = displayErr as DOMException;
          if (e.name === "NotAllowedError") {
            setError("屏幕共享权限被拒绝");
          } else {
            setError("无法启动屏幕共享，请检查浏览器是否支持");
          }
          return;
        }

        const sysTracks = displayStream.getAudioTracks();
        if (sysTracks.length === 0) {
          setError('未检测到系统音频。请在共享对话框勾选「共享系统音频」后重试');
          displayStream.getTracks().forEach((t) => t.stop());
          displayStreamRef.current = null;
          return;
        }

        // Stop video tracks immediately — not needed
        displayStream.getVideoTracks().forEach((t) => t.stop());

        // Get microphone
        try {
          micStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (micErr) {
          micStreamRef.current = null;
          console.log(`[RECORDER] Mic not available, system-audio-only mode: ${micErr}`);
        }

        // Mix system audio + mic into a single track via AudioContext
        const audioCtx = new AudioContext({ sampleRate: 16000 });
        audioContextRef.current = audioCtx;

        const destination = audioCtx.createMediaStreamDestination();

        // Connect system audio
        const sysSource = audioCtx.createMediaStreamSource(displayStream);
        sysSource.connect(destination);

        // Connect mic (if available)
        if (micStreamRef.current && micStreamRef.current.getAudioTracks().length > 0) {
          const micSource = audioCtx.createMediaStreamSource(micStreamRef.current);
          micSource.connect(destination);
          console.log(`[RECORDER] Mic mixed via AudioContext: ${micStreamRef.current.getAudioTracks()[0].label}`);
        }

        combinedStream = destination.stream;
        streamRef.current = combinedStream;
        setAudioSource("system");
        console.log(`[RECORDER] Dual capture: system + ${micStreamRef.current ? 'mic' : 'no mic'}`);
      } else {
        // ---- Mic-only mode ----
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        combinedStream = stream;
        setAudioSource("mic");
        const micTracks = stream.getAudioTracks();
        console.log(`[RECORDER] Mic-only mode: ${micTracks.length} tracks`);
        micTracks.forEach((t, i) => {
          console.log(`[RECORDER]   Track ${i}: label="${t.label}", enabled=${t.enabled}, muted=${t.muted}`);
        });
      }

      // Set up MediaRecorder on the combined stream
      let mimeType = "";
      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        mimeType = "audio/webm;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        mimeType = "audio/webm";
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        mimeType = "audio/mp4";
      } else {
        mimeType = "audio/webm";
      }

      const mediaRecorder = new MediaRecorder(combinedStream!, { mimeType });
      console.log("[RECORDER] Using mimeType:", mimeType, "timeslice:", timeslice, "source:", audioSource);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e: BlobEvent) => {
        console.log(`[RECORDER] Chunk #${chunkIndexRef.current + 1}: ${e.data.size} bytes, type: ${e.data.type}`);
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
          if (timeslice > 0 && onChunkRef.current) {
            chunkIndexRef.current += 1;
            onChunkRef.current(e.data, chunkIndexRef.current);
          }
        }
      };

      mediaRecorder.onstop = () => {
        clearTimer();
        stopAllTracks();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setRecordingState("completed");
      };

      mediaRecorder.onerror = () => {
        clearTimer();
        setError("录音过程中发生错误");
        setRecordingState("idle");
      };

      if (timeslice > 0) {
        mediaRecorder.start(timeslice);
      } else {
        mediaRecorder.start();
      }
      setRecordingState("recording");
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      const e = err as DOMException;
      if (e.name === "NotAllowedError") {
        setError("麦克风权限被拒绝，请在浏览器设置中允许访问麦克风");
      } else if (e.name === "NotFoundError") {
        setError("未检测到麦克风设备");
      } else {
        setError("无法访问麦克风，请检查浏览器权限设置");
      }
    }
  }, [clearTimer, timeslice, isSystemAudioSupported, stopAllTracks]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && recordingState === "recording") {
      mediaRecorderRef.current.pause();
      clearTimer();
      setRecordingState("paused");
    }
  }, [recordingState, clearTimer]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && recordingState === "paused") {
      mediaRecorderRef.current.resume();
      setRecordingState("recording");
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
  }, [recordingState]);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      (recordingState === "recording" || recordingState === "paused")
    ) {
      setRecordingState("processing");
      mediaRecorderRef.current.stop();
    }
  }, [recordingState]);

  const resetRecording = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    stopAllTracks();
    setAudioBlob(null);
    setAudioUrl(null);
    setElapsed(0);
    setRecordingState("idle");
    setError(null);
    setAudioSource(null);
    chunkIndexRef.current = 0;
    chunksRef.current = [];
  }, [audioUrl, stopAllTracks]);

  return {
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
  };
}
