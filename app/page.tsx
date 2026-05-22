"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mic, History, ArrowRight } from "lucide-react";
import HistoryList from "@/components/HistoryList";

export default function HomePage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-4xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          听记
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          录音转文字 · AI 智能总结
        </p>
      </motion.div>

      {/* Quick actions */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="mb-8 grid gap-3 sm:grid-cols-2"
      >
        <button
          onClick={() => router.push("/recording")}
          className="group flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 p-5 text-left text-white transition-all hover:from-brand-500 hover:to-brand-400 hover:shadow-glow"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Mic size={20} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">新建录音</p>
            <p className="mt-0.5 text-xs text-white/70">实时转写 & AI 总结</p>
          </div>
          <ArrowRight size={18} className="shrink-0 text-white/60 transition-transform group-hover:translate-x-0.5" />
        </button>

        <button
          onClick={() => router.push("/settings")}
          className="group flex items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-card transition-all hover:shadow-card-hover"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-100">
            <History size={20} className="text-gray-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">设置</p>
            <p className="mt-0.5 text-xs text-gray-500">API & 数据管理</p>
          </div>
          <ArrowRight size={18} className="shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5" />
        </button>
      </motion.div>

      {/* Recent recordings */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-gray-900">
            最近记录
          </h2>
        </div>
        <HistoryList />
      </motion.div>
    </div>
  );
}
