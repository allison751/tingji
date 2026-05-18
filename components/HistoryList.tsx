"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { RecordingRecord } from "@/types/recording";
import { getAllRecords, deleteRecord } from "@/services/storage.service";
import ConfirmDialog from "./ConfirmDialog";

export default function HistoryList() {
  const router = useRouter();
  const [records, setRecords] = useState<RecordingRecord[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const loadRecords = useCallback(() => {
    setRecords(getAllRecords());
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleConfirmDelete = useCallback(() => {
    if (deleteTarget) {
      deleteRecord(deleteTarget);
      setDeleteTarget(null);
      loadRecords();
    }
  }, [deleteTarget, loadRecords]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    const mm = d.getMonth() + 1;
    const dd = d.getDate();
    const hh = d.getHours().toString().padStart(2, "0");
    const min = d.getMinutes().toString().padStart(2, "0");
    return `${mm}月${dd}日 ${hh}:${min}`;
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}分${s}秒`;
  };

  const getSummaryPreview = (summaryJson: string) => {
    try {
      const parsed = JSON.parse(summaryJson);
      return parsed.summary || "";
    } catch {
      return summaryJson.slice(0, 100);
    }
  };

  if (records.length === 0) {
    return (
      <div className="rounded-xl border bg-gray-50 p-8 text-center">
        <p className="text-sm text-gray-400">暂无录音记录</p>
        <p className="mt-1 text-xs text-gray-300">完成录音后记录将显示在这里</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {records.map((record) => (
          <div
            key={record.id}
            onClick={() => router.push(`/record/${record.id}`)}
            className="cursor-pointer rounded-xl border bg-white p-4 transition-shadow hover:shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-medium text-gray-900">
                  {record.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                  {getSummaryPreview(record.summary)}
                </p>
                <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                  <span>{formatDate(record.createdAt)}</span>
                  <span>{formatDuration(record.duration)}</span>
                  <span className="rounded bg-green-50 px-1.5 py-0.5 text-green-600">
                    已完成
                  </span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteTarget(record.id);
                }}
                className="ml-2 shrink-0 text-xs text-gray-400 hover:text-red-500"
              >
                删除
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除记录"
        message="删除后无法恢复，确定要删除这条记录吗？"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
