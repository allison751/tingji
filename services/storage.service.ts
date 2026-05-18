import type { RecordingRecord, SummaryResult } from "@/types/recording";

const STORAGE_KEY = "tingji_records";

function getAll(): RecordingRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecordingRecord[];
  } catch {
    return [];
  }
}

function saveAll(records: RecordingRecord[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function createRecord(params: {
  title: string;
  duration: number;
  transcript: string;
  summary: SummaryResult;
}): RecordingRecord {
  const record: RecordingRecord = {
    id: `rec_${Date.now()}`,
    title: params.title,
    createdAt: new Date().toISOString(),
    duration: params.duration,
    transcript: params.transcript,
    summary: JSON.stringify(params.summary),
    status: "completed",
  };

  const records = getAll();
  records.unshift(record);
  saveAll(records);

  return record;
}

export function getAllRecords(): RecordingRecord[] {
  return getAll();
}

export function getRecordById(id: string): RecordingRecord | null {
  const records = getAll();
  return records.find((r) => r.id === id) || null;
}

export function deleteRecord(id: string): boolean {
  const records = getAll();
  const filtered = records.filter((r) => r.id !== id);
  if (filtered.length === records.length) return false;
  saveAll(filtered);
  return true;
}
