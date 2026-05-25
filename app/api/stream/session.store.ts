import fs from "fs";
import path from "path";
import type { TranscriptSegment } from "@/types/recording";

export interface StreamSession {
  sessionId: string;
  language: string;
  chunkCount: number;
  segments: TranscriptSegment[];
  fullText: string;
  isActive: boolean;
  createdAt: number;
}

const SESSIONS_DIR = path.join(process.cwd(), "uploads", "stream");

function sessionPath(sessionId: string): string {
  return path.join(SESSIONS_DIR, sessionId, "session.json");
}

export function getSession(sessionId: string): StreamSession | null {
  try {
    const p = sessionPath(sessionId);
    if (!fs.existsSync(p)) return null;
    const raw = fs.readFileSync(p, "utf-8");
    return JSON.parse(raw) as StreamSession;
  } catch {
    return null;
  }
}

export function saveSession(session: StreamSession): void {
  const dir = path.join(SESSIONS_DIR, session.sessionId);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(sessionPath(session.sessionId), JSON.stringify(session, null, 2), "utf-8");
}

export function deleteSession(sessionId: string): void {
  try {
    const dir = path.join(SESSIONS_DIR, sessionId);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true });
    }
  } catch {
    // ignore
  }
}

// Clean up stale sessions (older than 30 minutes) on module load
const SESSION_TTL = 30 * 60 * 1000;
function cleanupStale(): void {
  if (!fs.existsSync(SESSIONS_DIR)) return;
  const now = Date.now();
  const dirs = fs.readdirSync(SESSIONS_DIR, { withFileTypes: true });
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const sp = path.join(SESSIONS_DIR, d.name, "session.json");
    try {
      if (!fs.existsSync(sp)) {
        fs.rmSync(path.join(SESSIONS_DIR, d.name), { recursive: true });
        continue;
      }
      const raw = fs.readFileSync(sp, "utf-8");
      const session = JSON.parse(raw) as StreamSession;
      if (now - session.createdAt > SESSION_TTL) {
        fs.rmSync(path.join(SESSIONS_DIR, d.name), { recursive: true });
        console.log(`[STREAM] Cleaned stale session: ${d.name}`);
      }
    } catch {
      try { fs.rmSync(path.join(SESSIONS_DIR, d.name), { recursive: true }); } catch {}
    }
  }
}

// Clean on load
cleanupStale();
// Periodic cleanup every 5 minutes
setInterval(cleanupStale, 5 * 60_000);
