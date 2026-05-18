'use client'

import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Settings, Mic, FileText, Sparkles, ArrowRight, Plus } from 'lucide-react'
import { mockRecordings } from '@/lib/mock-data'
import type { Recording } from '@/lib/types'

interface HomePageProps {
  onStartRecording: () => void
  onOpenRecording: (recording: Recording) => void
  onOpenSettings: () => void
}

export function HomePage({ onStartRecording, onOpenRecording, onOpenSettings }: HomePageProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Image 
            src="/logo.png" 
            alt="听记 Logo" 
            width={36} 
            height={36}
            className="rounded-lg"
          />
          <h1 className="font-semibold text-foreground">录音转文字助手</h1>
        </div>
        <button onClick={onOpenSettings} className="p-2 hover:bg-muted rounded-lg transition-colors">
          <Settings className="w-5 h-5 text-muted-foreground" />
        </button>
      </header>

      {/* Main Content */}
      <main className="p-4 max-w-lg mx-auto">
        {/* Welcome Card */}
        <Card className="p-6 mb-6 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <div className="flex items-start gap-3 mb-4">
            <span className="text-2xl">👋</span>
            <div>
              <h2 className="font-semibold text-lg text-foreground">欢迎使用</h2>
              <p className="text-sm text-muted-foreground">实时录音转文字并总结</p>
              <p className="text-sm text-muted-foreground">简单3步，轻松搞定</p>
            </div>
          </div>

          {/* Feature Steps */}
          <div className="flex items-center justify-around py-4">
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Mic className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground">开始录音</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground">实时转写</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground" />
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground">智能总结</span>
            </div>
          </div>
        </Card>

        {/* Recent Records */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-foreground">最近记录</h3>
            <button className="text-sm text-primary flex items-center gap-1 hover:underline">
              查看更多 <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {mockRecordings.map((recording) => (
              <Card 
                key={recording.id}
                className="p-4 cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => onOpenRecording(recording)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground mb-1">{recording.title}</h4>
                    <p className="text-xs text-muted-foreground mb-1">
                      {recording.date} · {recording.duration}
                    </p>
                    <p className="text-sm text-muted-foreground line-clamp-2">{recording.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2 mt-1" />
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Start Recording Button */}
        <Button 
          onClick={onStartRecording}
          className="w-full h-12 text-base gap-2"
          size="lg"
        >
          <Plus className="w-5 h-5" />
          开始新录音
        </Button>
      </main>
    </div>
  )
}
