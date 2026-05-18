export interface RecordingRecord {
  id: string;
  title: string;
  createdAt: string;
  duration: number;
  audioUrl?: string;
  transcript: string;
  summary: string;
  status: "processing" | "completed" | "failed";
}

export interface SummaryResult {
  summary: string;
  highlights: string[];
  todos: string[];
  nextActions: string[];
}

export interface TranscribeResponse {
  success: boolean;
  data?: {
    transcript: string;
  };
  error?: string;
}

export interface SummaryResponse {
  success: boolean;
  data?: SummaryResult;
  error?: string;
}
