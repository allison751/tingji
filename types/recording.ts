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
  speakerInsights?: Record<string, string>;
  decisions?: string[];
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

export interface TranscriptSegment {
  id: string;
  speaker: string;
  text: string;
  startTime: number;
  endTime: number;
  isPartial: boolean;
}

export interface StreamChunkResponse {
  success: boolean;
  data?: {
    segments: TranscriptSegment[];
    fullText: string;
    duration: number;
  };
  error?: string;
}

export interface StreamStartResponse {
  success: boolean;
  data?: {
    sessionId: string;
  };
  error?: string;
}
