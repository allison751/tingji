export const LOG_PREFIX = {
  UPLOAD: "[UPLOAD]",
  WHISPER: "[WHISPER]",
  PYTHON: "[PYTHON]",
  TRANSCRIBE: "[TRANSCRIBE]",
  DEEPSEEK: "[DEEPSEEK]",
  API: "[API]",
  STDOUT: "[STDOUT]",
  STDERR: "[STDERR]",
  ERROR: "[ERROR]",
} as const;

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_TRANSCRIPT_LENGTH = 15000;
export const ALLOWED_AUDIO_TYPES = ["webm", "wav", "mp3", "m4a", "mp4", "flac", "ogg", "aac"];
