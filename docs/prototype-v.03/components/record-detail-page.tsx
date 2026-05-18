'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { 
  ChevronLeft, 
  Play,
  Pause
} from 'lucide-react'
import type { Recording } from '@/lib/types'

interface RecordDetailPageProps {
  recording: Recording
  onBack: () => void
  onViewSummary: () => void
}

export function RecordDetailPage({ recording, onBack, onViewSummary }: RecordDetailPageProps) {
  const [activeTab, setActiveTab] = useState('transcript')
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState([0])
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center gap-3 p-4 border-b border-border">
        <button onClick={onBack} className="p-1 hover:bg-muted rounded-lg transition-colors">
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <h1 className="font-semibold text-foreground">{recording.title}</h1>
      </header>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0 px-4">
          <TabsTrigger 
            value="transcript" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            转写文本
          </TabsTrigger>
          <TabsTrigger 
            value="summary" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            AI总结
          </TabsTrigger>
          <TabsTrigger 
            value="audio" 
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            音频
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transcript" className="flex-1 p-4 overflow-auto m-0">
          <Card className="p-4">
            <div className="text-foreground leading-relaxed whitespace-pre-line">
              {recording.transcript}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="summary" className="flex-1 p-4 overflow-auto m-0">
          {recording.summary ? (
            <div className="space-y-4">
              <Card className="p-4">
                <h3 className="font-medium text-foreground mb-2">会议概要</h3>
                <p className="text-sm text-muted-foreground">{recording.summary.overview}</p>
              </Card>
              <Card className="p-4">
                <h3 className="font-medium text-foreground mb-2">关键要点</h3>
                <ul className="space-y-1">
                  {recording.summary.keyPoints.map((point, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>{point}
                    </li>
                  ))}
                </ul>
              </Card>
              <Card className="p-4">
                <h3 className="font-medium text-foreground mb-2">待办事项</h3>
                <ul className="space-y-1">
                  {recording.summary.actionItems.map((item, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      {item.task}
                      {item.assignee && <span className="text-xs bg-muted px-2 py-0.5 rounded-full ml-2">负责人：{item.assignee}</span>}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">暂无AI总结</p>
              <Button onClick={onViewSummary}>生成AI总结</Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="audio" className="flex-1 p-4 m-0">
          <Card className="p-4">
            <div className="text-center text-muted-foreground py-8">
              <p>音频文件播放器</p>
              <p className="text-sm mt-2">时长：{recording.duration}</p>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Audio Player */}
      <div className="border-t border-border p-4 bg-card">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>
          <span className="text-sm text-muted-foreground w-16">00:00</span>
          <div className="flex-1">
            <Slider 
              value={progress} 
              onValueChange={setProgress}
              max={100} 
              step={1}
              className="cursor-pointer"
            />
          </div>
          <span className="text-sm text-muted-foreground w-16">{recording.duration.replace('分', ':').replace('秒', '')}</span>
          <button 
            className="text-sm text-muted-foreground hover:text-foreground"
            onClick={() => setPlaybackSpeed(s => s === 2 ? 0.5 : s + 0.5)}
          >
            {playbackSpeed}x
          </button>
        </div>
      </div>
    </div>
  )
}
