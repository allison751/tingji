"use client";

import { motion } from "framer-motion";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50/50 p-8 text-center"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
        <AlertCircle size={20} className="text-red-500" />
      </div>
      <p className="text-sm text-red-600">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition-all hover:bg-red-100 active:scale-[0.98]"
        >
          <RefreshCw size={14} />
          重试
        </button>
      )}
    </motion.div>
  );
}
