'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { 
  ChevronLeft, 
  ChevronDown,
  Copy, 
  Download, 
  Share2,
  FileText,
  CheckCircle2,
  ListTodo,
  Lightbulb
} from 'lucide-react'
import type { Recording, RecordingSummary } from '@/lib/types'

interface SummaryPageProps {
  recording?: Recording
  transcript?: string
  onBack: () => void
  onExport: () => void
}

// 默认的模拟总结
const defaultSummary: RecordingSummary = {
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

export function SummaryPage({ recording, transcript, onBack, onExport }: SummaryPageProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const summary = recording?.summary || defaultSummary

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center gap-3 p-4 border-b border-border">
        <button onClick={onBack} className="p-1 hover:bg-muted rounded-lg transition-colors">
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <h1 className="font-semibold text-foreground">AI智能总结</h1>
      </header>

      {/* Content */}
      <main className="flex-1 p-4 overflow-auto">
        <div className="max-w-2xl mx-auto space-y-4">
          {/* Overview */}
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground mb-2">会议概要</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{summary.overview}</p>
              </div>
            </div>
          </Card>

          {/* Key Points */}
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground mb-2">关键要点</h3>
                <ul className="space-y-2">
                  {summary.keyPoints.map((point, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="text-primary mt-1">•</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          {/* Action Items */}
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                <ListTodo className="w-4 h-4 text-orange-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground mb-2">待办事项</h3>
                <ul className="space-y-2">
                  {summary.actionItems.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="text-primary mt-1">•</span>
                      <span>{item.task}</span>
                      {item.assignee && (
                        <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
                          负责人：{item.assignee}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          {/* Other Notes */}
          <Card className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Lightbulb className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-foreground mb-2">其他观点</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{summary.otherNotes}</p>
              </div>
            </div>
          </Card>

          {/* Feature Note */}
          <p className="text-center text-sm text-primary">
            ✨ 特点：自动提取重点，结构清晰，支持编辑导出
          </p>
        </div>
      </main>

      {/* Bottom Actions */}
      <div className="border-t border-border p-4 bg-card">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button variant="outline" className="flex-1 gap-2">
            <Copy className="w-4 h-4" />
            复制全文
          </Button>
          <Button variant="outline" onClick={onExport} className="gap-2">
            <Download className="w-4 h-4" />
            导出
            <ChevronDown className="w-4 h-4" />
          </Button>
          <Button className="gap-2">
            <Share2 className="w-4 h-4" />
            分享
          </Button>
        </div>
      </div>
    </div>
  )
}
