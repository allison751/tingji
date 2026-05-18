export interface Recording {
  id: string
  title: string
  date: string
  duration: string
  description: string
  transcript: string
  summary?: RecordingSummary
}

export interface RecordingSummary {
  overview: string
  keyPoints: string[]
  actionItems: ActionItem[]
  otherNotes: string
}

export interface ActionItem {
  task: string
  assignee: string
}

export interface TranscriptLine {
  id: string
  text: string
  timestamp: number
  speaker?: string
}

export interface CustomApiConfig {
  speechApi: {
    enabled: boolean
    baseUrl: string
    apiKey: string
    model: string
  }
  summaryApi: {
    enabled: boolean
    baseUrl: string
    apiKey: string
    model: string
  }
}

export interface Settings {
  language: string
  domain: string
  speechApi: string
  summaryApi: string
  voiceCorrection: boolean
  autoNoise: boolean
  speakerDiarization: boolean
  autoSave: boolean
  recordingFormat: string
  theme: string
  customApi: CustomApiConfig
}
