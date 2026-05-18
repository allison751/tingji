"use client";

import { useRouter } from "next/navigation";
import HistoryList from "@/components/HistoryList";

export default function HomePage() {
  const router = useRouter();

  return (
    <main className="mx-auto max-w-4xl p-6">
      {/* 顶部导航 */}
      <div className="mb-8 flex items-center justify-end">
        <button
          onClick={() => router.push("/settings")}
          className="text-sm text-gray-400 hover:text-black"
        >
          设置
        </button>
      </div>

      {/* Header */}
      <div className="mb-12 mt-4 text-center">
        <h1 className="text-3xl font-bold">听记</h1>
        <p className="mt-2 text-gray-500">录音转文字 & AI 总结</p>
      </div>

      {/* 核心操作区 */}
      <div className="rounded-xl border bg-white p-8 text-center">
        <p className="mb-4 text-gray-600">
          点击下方按钮开始录音，系统将自动转为文字并生成 AI 总结
        </p>
        <button
          onClick={() => router.push("/recording")}
          className="rounded-lg bg-black px-6 py-3 text-white hover:bg-gray-800"
        >
          开始录音
        </button>
      </div>

      {/* 最近记录 */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold">最近记录</h2>
        <div className="mt-4">
          <HistoryList />
        </div>
      </div>
    </main>
  );
}
