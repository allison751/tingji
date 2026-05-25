/**
 * 持久化 Whisper 进程池 — 模型只加载一次，避免每个 chunk 重复加载
 *
 * 使用单例 Python 子进程，通过 JSON 行协议通信。
 * 请求排队：同一时间只处理一个转写请求，其余排队等待。
 */

import { spawn, ChildProcess } from "child_process";
import path from "path";
import { LOG_PREFIX } from "@/lib/constants";

const IDLE_TIMEOUT = 10 * 60_000; // 10分钟无请求自动关闭进程释放内存
const REQUEST_TIMEOUT = 30_000; // 单次转写超时

interface PendingRequest {
  filePath: string;
  language: string;
  resolve: (text: string) => void;
  timer: NodeJS.Timeout;
}

let process_: ChildProcess | null = null;
let ready_ = false;
let currentRequest: PendingRequest | null = null;
const queue: PendingRequest[] = [];
let idleTimer: NodeJS.Timeout | null = null;

function pythonPath(): string {
  return path.join(process.cwd(), "venv", "Scripts", "python.exe");
}

function scriptPath(): string {
  return path.join(process.cwd(), "python", "whisper_server.py");
}

function resetIdleTimer(): void {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!currentRequest && queue.length === 0) {
      console.log("[WHISPER_POOL] Idle timeout, shutting down worker");
      destroy();
    }
  }, IDLE_TIMEOUT);
}

function destroy(): void {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;

  if (currentRequest) {
    clearTimeout(currentRequest.timer);
    currentRequest.resolve("");
    currentRequest = null;
  }

  // Drain queue
  while (queue.length > 0) {
    const r = queue.shift()!;
    clearTimeout(r.timer);
    r.resolve("");
  }

  if (process_) {
    try {
      process_.stdin?.write(JSON.stringify({ action: "exit" }) + "\n");
    } catch {}
    const p = process_;
    setTimeout(() => {
      try { p.kill(); } catch {}
    }, 3000);
    process_ = null;
  }
  ready_ = false;
}

function startProcess(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (process_ && ready_) {
      resolve();
      return;
    }

    // If process exists but not ready, wait for it
    if (process_) {
      // Already starting
      const check = setInterval(() => {
        if (ready_) {
          clearInterval(check);
          resolve();
        }
      }, 100);
      // Timeout after 30s
      setTimeout(() => {
        clearInterval(check);
        if (!ready_) reject(new Error("Whisper process start timeout"));
      }, 30_000);
      return;
    }

    console.log("[WHISPER_POOL] Starting persistent whisper process...");
    process_ = spawn(pythonPath(), [scriptPath()], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    process_.stdout?.setEncoding("utf-8");
    process_.stderr?.setEncoding("utf-8");

    process_.stdout?.on("data", (data: string) => {
      stdout += data;
      // Process complete JSON lines
      const lines = stdout.split("\n");
      stdout = lines.pop() || ""; // Keep incomplete line

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.ready) {
            ready_ = true;
            console.log("[WHISPER_POOL] Process ready");
            resolve();
          } else if (currentRequest) {
            // This is a transcribe response
            clearTimeout(currentRequest.timer);
            const req = currentRequest;
            currentRequest = null;

            if (msg.success && msg.transcript) {
              req.resolve(msg.transcript);
            } else {
              console.log(`[WHISPER_POOL] Transcribe failed: ${msg.error || "unknown"}`);
              req.resolve("");
            }
            processNext();
          }
        } catch {
          // JSON parse error on this line, ignore
        }
      }
    });

    process_.stderr?.on("data", (data: string) => {
      stderr += data;
      // Log stderr lines
      const lines = data.split("\n");
      for (const l of lines) {
        if (l.trim()) console.log(`[WHISPER_SRV] ${l.trim()}`);
      }
    });

    process_.on("error", (err) => {
      console.error("[WHISPER_POOL] Process error:", err.message);
      process_ = null;
      ready_ = false;
      reject(err);
    });

    process_.on("close", (code) => {
      console.log(`[WHISPER_POOL] Process exited (code=${code})`);
      process_ = null;
      ready_ = false;
      // Drain current request
      if (currentRequest) {
        clearTimeout(currentRequest.timer);
        currentRequest.resolve("");
        currentRequest = null;
      }
      // Drain queue
      while (queue.length > 0) {
        const r = queue.shift()!;
        clearTimeout(r.timer);
        r.resolve("");
      }
    });

    // Startup timeout
    setTimeout(() => {
      if (!ready_) {
        console.error("[WHISPER_POOL] Startup timeout, stderr:", stderr.slice(0, 500));
        destroy();
        reject(new Error("Whisper process startup timeout"));
      }
    }, 60_000);
  });
}

function sendRequest(filePath: string, language: string, resolve: (text: string) => void): void {
  const timer = setTimeout(() => {
    console.log(`[WHISPER_POOL] Request timeout for ${filePath}`);
    currentRequest = null;
    resolve("");
    // Kill and restart the process
    destroy();
    processNext();
  }, REQUEST_TIMEOUT);

  currentRequest = { filePath, language, resolve, timer };
  const payload = JSON.stringify({ action: "transcribe", file: filePath, language }) + "\n";
  process_!.stdin!.write(payload);
}

function processNext(): void {
  if (queue.length === 0) {
    resetIdleTimer();
    return;
  }

  if (!process_ || !ready_) {
    // Need to restart
    startProcess()
      .then(() => {
        const next = queue.shift();
        if (next) sendRequest(next.filePath, next.language, next.resolve);
      })
      .catch(() => {
        const next = queue.shift();
        if (next) {
          clearTimeout(next.timer);
          next.resolve("");
        }
        processNext();
      });
    return;
  }

  const next = queue.shift();
  if (next) sendRequest(next.filePath, next.language, next.resolve);
}

export function transcribe(filePath: string, language: string): Promise<string> {
  return new Promise((resolve) => {
    resetIdleTimer();

    if (!process_ || !ready_) {
      // Queue and start
      queue.push({ filePath, language, resolve, timer: setTimeout(() => {}, REQUEST_TIMEOUT) });
      startProcess()
        .then(() => {
          // If we're first in queue and nothing is processing, start
          if (!currentRequest && queue.length > 0 && queue[0]?.resolve === resolve) {
            queue.shift();
            sendRequest(filePath, language, resolve);
          } else if (!currentRequest && queue.length > 0) {
            processNext();
          }
        })
        .catch((err) => {
          console.error("[WHISPER_POOL] Failed to start:", err.message);
          // Remove from queue
          const idx = queue.findIndex(r => r.resolve === resolve);
          if (idx >= 0) {
            clearTimeout(queue[idx].timer);
            queue.splice(idx, 1);
          }
          resolve("");
        });
      return;
    }

    // Process is ready
    if (currentRequest) {
      // Busy — queue it
      queue.push({ filePath, language, resolve, timer: setTimeout(() => {}, REQUEST_TIMEOUT) });
    } else {
      sendRequest(filePath, language, resolve);
    }
  });
}

/** Check if the persistent process is running and ready */
export function isReady(): boolean {
  return ready_ && process_ !== null;
}

/** Shut down the persistent process (call on app shutdown) */
export function shutdown(): void {
  console.log("[WHISPER_POOL] Shutting down");
  destroy();
}
