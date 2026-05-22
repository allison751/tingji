"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ToastProvider } from "@/components/Toast";
import Sidebar from "@/components/Sidebar";
import "./globals.css";

const FULL_LAYOUT_PAGES = ["/", "/recording", "/summary", "/settings"];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const pathname = usePathname();

  const isRecordDetail = pathname.startsWith("/record/");
  const showSidebar = FULL_LAYOUT_PAGES.includes(pathname) || isRecordDetail;

  return (
    <html lang="zh-CN" className="bg-[#f8f9fb]">
      <body className="min-h-screen text-gray-900 antialiased">
        <ToastProvider>
          <div className="flex min-h-screen">
            {showSidebar && (
              <Sidebar
                collapsed={sidebarCollapsed}
                onToggle={() => setSidebarCollapsed((v) => !v)}
              />
            )}
            <main
              className="flex-1 transition-all duration-300"
              style={{
                marginLeft: showSidebar
                  ? sidebarCollapsed
                    ? "60px"
                    : "260px"
                  : "0",
              }}
            >
              <div className="mx-auto h-full max-w-[1600px] p-6">
                {children}
              </div>
            </main>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
