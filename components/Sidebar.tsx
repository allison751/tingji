"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Mic,
  History,
  Settings,
  Search,
  Plus,
  Star,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { RecordingRecord } from "@/types/recording";
import { getAllRecords } from "@/services/storage.service";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [records, setRecords] = useState<RecordingRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const loadRecords = useCallback(() => {
    setRecords(getAllRecords());
  }, []);

  useEffect(() => {
    loadRecords();
    const interval = setInterval(loadRecords, 2000);
    return () => clearInterval(interval);
  }, [loadRecords]);

  const filtered = searchQuery
    ? records.filter((r) =>
        r.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : records;

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const isActive = (path: string) => pathname === path;

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col bg-sidebar text-gray-300 transition-all duration-300",
        collapsed ? "w-[60px]" : "w-[260px]"
      )}
    >
      {/* Logo area */}
      <div className="flex h-14 items-center justify-between border-b border-white/5 px-4">
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700">
              <Mic size={16} className="text-white" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-white">
              听记
            </span>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700">
            <Mic size={16} className="text-white" />
          </div>
        )}
        {!collapsed && (
          <button
            onClick={onToggle}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-white/5 hover:text-gray-300"
          >
            <ChevronLeft size={16} />
          </button>
        )}
        {collapsed && (
          <button
            onClick={onToggle}
            className="mx-auto mt-2 rounded-lg p-1.5 text-gray-500 hover:bg-white/5 hover:text-gray-300"
          >
            <ChevronRight size={14} />
          </button>
        )}
      </div>

      {/* New Recording button */}
      <div className={cn("px-3 pt-4", collapsed && "px-2")}>
        <button
          onClick={() => router.push("/recording")}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-3 py-2.5 text-sm font-medium text-white transition-all hover:from-brand-500 hover:to-brand-400 hover:shadow-glow",
            collapsed && "justify-center px-0 py-2.5"
          )}
        >
          <Plus size={18} />
          {!collapsed && "新建录音"}
        </button>
      </div>

      {/* Search */}
      {!collapsed && (
        <div className="px-3 pt-4">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索录音..."
              className="w-full rounded-lg bg-white/5 py-2 pl-9 pr-3 text-xs text-gray-300 placeholder-gray-600 outline-none transition-all focus:bg-white/10 focus:ring-1 focus:ring-white/10"
            />
          </div>
        </div>
      )}

      {/* Nav links */}
      <nav className="mt-4 space-y-0.5 px-3">
        <NavItem
          icon={Mic}
          label="录音"
          active={isActive("/recording")}
          onClick={() => router.push("/recording")}
          collapsed={collapsed}
        />
        <NavItem
          icon={History}
          label="历史记录"
          active={isActive("/")}
          onClick={() => router.push("/")}
          collapsed={collapsed}
        />
      </nav>

      {/* Recent recordings */}
      {!collapsed && (
        <div className="mt-6 flex-1 overflow-hidden">
          <div className="px-3">
            <p className="section-title text-gray-600">最近录音</p>
          </div>
          <div className="scrollbar-thin mt-2 h-full overflow-y-auto px-2 pb-20">
            {filtered.length === 0 && (
              <div className="px-3 py-6 text-center">
                <p className="text-xs text-gray-600">暂无录音记录</p>
              </div>
            )}
            {filtered.slice(0, 10).map((record) => (
              <button
                key={record.id}
                onClick={() => router.push(`/record/${record.id}`)}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-white/5",
                  pathname === `/record/${record.id}` && "bg-white/10"
                )}
              >
                <Clock size={14} className="mt-0.5 shrink-0 text-gray-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-gray-400">
                    {record.title}
                  </p>
                  <p className="mt-0.5 text-[10px] text-gray-600">
                    {formatDate(record.createdAt)} · {formatDuration(record.duration)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom: Settings + User */}
      <div className={cn(
        "border-t border-white/5 p-3",
        collapsed && "flex flex-col items-center gap-2 px-1"
      )}>
        <button
          onClick={() => router.push("/settings")}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-gray-500 transition-colors hover:bg-white/5 hover:text-gray-300",
            collapsed && "justify-center px-0"
          )}
        >
          <Settings size={16} />
          {!collapsed && "设置"}
        </button>

        {!collapsed && (
          <div className="mt-2 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-[10px] font-medium text-white">
              U
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-xs font-medium text-gray-400">用户</p>
              <p className="truncate text-[10px] text-gray-600">免费版</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function NavItem({
  icon: Icon,
  label,
  active,
  onClick,
  collapsed,
}: {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
  collapsed?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-all",
        collapsed && "justify-center px-0 py-2",
        active
          ? "bg-white/10 font-medium text-white"
          : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
      )}
    >
      <Icon size={17} />
      {!collapsed && label}
    </button>
  );
}
