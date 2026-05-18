"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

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
    <main className="mx-auto max-w-4xl p-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="text-sm text-gray-500 hover:text-black"
        >
          ← 返回
        </button>
        <h1 className="text-xl font-semibold">设置</h1>
        <div className="w-10" />
      </div>

      <div className="space-y-6">
        {/* API Key */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-semibold">DeepSeek API Key</h2>
          <p className="mt-1 text-xs text-gray-500">
            用于 AI 总结功能。Key 仅存储在本地浏览器中。
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-xxxxxx"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
            />
            <button
              onClick={handleSaveApiKey}
              className="rounded-lg bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
            >
              保存
            </button>
          </div>
        </section>

        {/* 当前模型信息 */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-semibold">模型配置</h2>
          <div className="mt-3 space-y-2 text-sm text-gray-600">
            <div className="flex justify-between">
              <span>语音转文字</span>
              <span className="text-gray-900">Whisper Small (本地)</span>
            </div>
            <div className="flex justify-between">
              <span>AI 总结</span>
              <span className="text-gray-900">deepseek-v4-pro</span>
            </div>
          </div>
        </section>

        {/* 项目信息 */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-semibold">关于</h2>
          <div className="mt-3 space-y-2 text-sm text-gray-600">
            <div className="flex justify-between">
              <span>版本</span>
              <span className="text-gray-900">MVP 1.0</span>
            </div>
            <div className="flex justify-between">
              <span>技术栈</span>
              <span className="text-gray-900">Next.js + Whisper + DeepSeek</span>
            </div>
          </div>
        </section>

        {/* 数据管理 */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-semibold">数据管理</h2>
          <p className="mt-1 text-xs text-gray-500">
            所有数据存储在浏览器本地。
          </p>
          <button
            onClick={handleClearData}
            className="mt-3 rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            清除历史记录
          </button>
        </section>
      </div>
    </main>
  );
}
