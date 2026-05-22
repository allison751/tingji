"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

interface LoadingProps {
  text?: string;
}

export default function Loading({ text = "正在处理中..." }: LoadingProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center gap-4 py-16"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
        <Loader2 size={24} className="animate-spin text-brand-600" />
      </div>
      <p className="text-sm font-medium text-gray-500">{text}</p>
    </motion.div>
  );
}
