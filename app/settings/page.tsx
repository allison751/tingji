"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Key,
  Cpu,
  Info,
  Database,
  Save,
  Trash2,
  Shield,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { AnimatedCard } from "@/components/Badge";

export default function SettingsPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [apiKey, setApiKey] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("tingji_api_key") || "";
    }
    return "";
  });

  const handleSaveApiKey = () => {
    localStorage.setItem("tingji_api_key", apiKey.trim());
    showToast("API Key 已保存", "success");
  };

  const handleClearData = () => {
    localStorage.removeItem("tingji_records");
    showToast("历史记录已清除", "info");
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
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          设置
        </h1>
        <p className="mt-1 text-sm text-gray-500">管理 API 配置与数据</p>
      </motion.div>

      <div className="space-y-4">
        {/* API Key */}
        <AnimatedCard delay={0}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
              <Key size={15} className="text-brand-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">DeepSeek API Key</h2>
              <p className="text-xs text-gray-500">用于 AI 总结功能 · Key 仅存储在本地浏览器</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-xxxxxx"
              className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 transition-all focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/10"
            />
            <button
              onClick={handleSaveApiKey}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-brand-500 hover:shadow-glow active:scale-[0.98]"
            >
              <Save size={14} />
              保存
            </button>
          </div>
        </AnimatedCard>

        {/* Model Info */}
        <AnimatedCard delay={0.1}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50">
              <Cpu size={15} className="text-purple-600" />
            </div>
            <h2 className="text-base font-semibold text-gray-900">模型配置</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
              <span className="text-sm text-gray-600">语音转文字</span>
              <span className="text-sm font-medium text-gray-900">Whisper Small (本地)</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
              <span className="text-sm text-gray-600">AI 总结</span>
              <span className="text-sm font-medium text-gray-900">deepseek-v4-pro</span>
            </div>
          </div>
        </AnimatedCard>

        {/* About */}
        <AnimatedCard delay={0.2}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50">
              <Info size={15} className="text-sky-600" />
            </div>
            <h2 className="text-base font-semibold text-gray-900">关于</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
              <span className="text-sm text-gray-600">版本</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                v1.0
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
              <span className="text-sm text-gray-600">技术栈</span>
              <span className="text-sm font-medium text-gray-900">Next.js + Whisper + DeepSeek</span>
            </div>
          </div>
        </AnimatedCard>

        {/* Data Management */}
        <AnimatedCard delay={0.3}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50">
              <Database size={15} className="text-red-500" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">数据管理</h2>
              <p className="text-xs text-gray-500">所有数据存储在浏览器本地</p>
            </div>
          </div>
          <button
            onClick={handleClearData}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition-all hover:bg-red-50 active:scale-[0.98]"
          >
            <Trash2 size={14} />
            清除历史记录
          </button>
        </AnimatedCard>

        {/* Footer */}
        <div className="pb-8 pt-4 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs text-gray-400 shadow-sm">
            <Shield size={12} />
            数据完全本地化 · 隐私安全
          </div>
        </div>
      </div>
    </div>
  );
}
