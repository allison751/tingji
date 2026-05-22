"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Trash2, ChevronRight } from "lucide-react";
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
      <div className="card p-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
          <Clock size={22} className="text-gray-400" />
        </div>
        <p className="text-sm font-medium text-gray-500">暂无录音记录</p>
        <p className="mt-1 text-xs text-gray-400">完成录音后记录将显示在这里</p>
      </div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-2"
      >
        <AnimatePresence>
          {records.map((record, i) => (
            <motion.div
              key={record.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              exit={{ opacity: 0, x: -20 }}
              onClick={() => router.push(`/record/${record.id}`)}
              className="card-hover group p-4"
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50">
                  <Clock size={15} className="text-brand-600" />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="truncate text-sm font-semibold text-gray-900 group-hover:text-brand-700 transition-colors">
                      {record.title}
                    </h3>
                    <ChevronRight
                      size={14}
                      className="shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">
                    {getSummaryPreview(record.summary)}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3">
                    <span className="text-[11px] text-gray-400">{formatDate(record.createdAt)}</span>
                    <span className="text-[11px] text-gray-300">·</span>
                    <span className="text-[11px] text-gray-400">{formatDuration(record.duration)}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                      <span className="h-1 w-1 rounded-full bg-emerald-500" />
                      已完成
                    </span>
                  </div>
                </div>

                {/* Delete */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(record.id);
                  }}
                  className="shrink-0 rounded-lg p-1.5 text-gray-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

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
