"use client";

import { cn } from "@/lib/utils";

interface WaveformProps {
  active?: boolean;
  className?: string;
  bars?: number;
}

export default function AnimatedWaveform({ active = true, className, bars = 16 }: WaveformProps) {
  return (
    <div className={cn("flex h-4 items-center gap-[2px]", className)}>
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "w-[3px] rounded-full transition-all duration-150",
            active
              ? "animate-waveform bg-brand-500"
              : "bg-gray-200"
          )}
          style={{
            animationDelay: `${i * 0.08}s`,
            height: active ? undefined : "4px",
          }}
        />
      ))}
    </div>
  );
}
