import type { Recording, Settings } from './types'

export const mockRecordings: Recording[] = [
  {
    id: '1',
    title: '会议记录_2024-05-20',
    date: '10:30',
    duration: '12分36秒',
    description: '本次会议主要讨论了产品开发进度...',
    transcript: `大家好，感谢参加今天的项目会议。
首先，我来汇报一下项目的整体进度。
目前，前端开发已经完成了80%，
后端接口开发完成了60%。
接下来，我们需要重点关注以下几个问题：
第一，用户反馈的问题需要尽快修复；
第二，新功能模块的设计还需要进一步优化；
第三，测试工作需要提前安排时间。
大家有什么问题或建议吗？`,
    summary: {
      overview: '本次会议主要讨论了项目开发进度，存在问题及下一步计划。',
      keyPoints: [
        '前端开发完成 80%，后端接口完成 60%',
        '需要修复用户反馈的问题',
        '新功能模块设计需要优化',
        '测试工作需提前安排'
      ],
      actionItems: [
        { task: '修复用户反馈的问题', assignee: '张三' },
        { task: '优化新功能模块设计', assignee: '李四' },
        { task: '制定测试计划', assignee: '王五' }
      ],
      otherNotes: '建议下次会议重点关注测试进度和用户反馈情况。'
    }
  },
  {
    id: '2',
    title: '采访录音_2024-05-19',
    date: '15:20',
    duration: '8分12秒',
    description: '受访者分享了关于行业趋势的看法...',
    transcript: '采访内容...',
    summary: undefined
  },
  {
    id: '3',
    title: '课堂笔记_2024-05-18',
    date: '09:15',
    duration: '45分20秒',
    description: '今天学习了机器学习的基本概念...',
    transcript: '课堂笔记内容...',
    summary: undefined
  }
]

export const defaultSettings: Settings = {
  language: '中文（普通话）',
  domain: '通用',
  speechApi: 'Whisper API (推荐)',
  summaryApi: 'OpenAI GPT-4o (推荐)',
  voiceCorrection: true,
  autoNoise: true,
  speakerDiarization: false,
  autoSave: false,
  recordingFormat: 'MP3',
  theme: '浅色模式',
  customApi: {
    speechApi: {
      enabled: false,
      baseUrl: '',
      apiKey: '',
      model: ''
    },
    summaryApi: {
      enabled: false,
      baseUrl: '',
      apiKey: '',
      model: ''
    }
  }
}
