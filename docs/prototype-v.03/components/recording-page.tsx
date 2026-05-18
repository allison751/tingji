'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  ChevronLeft, 
  Pause, 
  Square, 
  Mic, 
  Play,
  RotateCcw
} from 'lucide-react'
import { useAudioRecorder } from '@/hooks/use-audio-recorder'
import type { TranscriptLine } from '@/lib/types'

interface RecordingPageProps {
  onBack: () => void
  onComplete: (transcript: TranscriptLine[]) => void
}

export function RecordingPage({ onBack, onComplete }: RecordingPageProps) {
  const [activeTab, setActiveTab] = useState('text')
  const [voiceSmooth, setVoiceSmooth] = useState(true)
  
  const {
    isRecording,
    isPaused,
    formattedDuration,
    transcript,
    startRecording,
    pauseRecording,
    stopRecording,
  } = useAudioRecorder()

  const handleStop = () => {
    stopRecording()
    if (transcript.length > 0) {
      onComplete(transcript)
    }
  }

  const fullTranscript = transcript.map(t => t.text).join('\n')

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 hover:bg-muted rounded-lg transition-colors">
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <div>
            <h1 className="font-semibold text-foreground">新录音_{new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')} {new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</h1>
          </div>
        </div>
      </header>

      {/* Recording Status */}
      <div className="flex items-center justify-center gap-3 py-6 bg-muted/30">
        <div className="flex items-center gap-2">
          {isRecording && !isPaused && (
            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
          )}
          <span className={`text-sm font-medium ${isRecording && !isPaused ? 'text-red-500' : 'text-muted-foreground'}`}>
            {isRecording ? (isPaused ? '已暂停' : '录音中') : '准备就绪'}
          </span>
        </div>
        <span className="text-2xl font-mono font-semibold text-foreground">{formattedDuration}</span>
      </div>

      {/* Waveform Visualization */}
      {isRecording && !isPaused && (
        <div className="flex items-center justify-center gap-1 py-4 bg-primary/5">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="w-1 bg-primary rounded-full animate-pulse"
              style={{
                height: `${Math.random() * 24 + 8}px`,
                animationDelay: `${i * 0.1}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex items-center justify-center gap-6 py-6">
        {!isRecording ? (
          <Button onClick={startRecording} size="lg" className="h-14 px-8 gap-2">
            <Mic className="w-5 h-5" />
            开始录音
          </Button>
        ) : (
          <>
            <Button 
              variant="outline" 
              size="icon" 
              className="w-12 h-12 rounded-full"
              onClick={pauseRecording}
            >
              {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            </Button>
            <Button 
              variant="destructive" 
              size="icon" 
              className="w-12 h-12 rounded-full"
              onClick={handleStop}
            >
              <Square className="w-5 h-5" />
            </Button>
          </>
        )}
      </div>

      {/* Transcription Area */}
      <div className="flex-1 px-4 pb-4">
        <Card className="h-full flex flex-col">
          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="w-full justify-start rounded-none border-b bg-transparent h-auto p-0">
              <TabsTrigger 
                value="text" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
              >
                实时文字
              </TabsTrigger>
              <TabsTrigger 
                value="speaker" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
              >
                说话人区分（可选）
              </TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="flex-1 mt-0 p-4 overflow-auto">
              {isRecording && transcript.length > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary text-sm rounded-full mb-4">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  实时转写中...
                </div>
              )}
              
              {transcript.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <Mic className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p>{isRecording ? '正在聆听...' : '点击"开始录音"开始转写'}</p>
                </div>
              ) : (
                <div className="space-y-3 text-foreground leading-relaxed">
                  {transcript.map((line, index) => (
                    <p key={line.id} className={index === transcript.length - 1 ? 'text-primary' : ''}>
                      {line.text}
                    </p>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="speaker" className="flex-1 mt-0 p-4">
              <div className="text-center text-muted-foreground py-12">
                <p>说话人区分功能需要在设置中开启</p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Bottom Options */}
          <div className="border-t border-border p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">普通话</span>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">语音矫错</span>
                <Switch checked={voiceSmooth} onCheckedChange={setVoiceSmooth} />
              </div>
            </div>
            <span className="text-sm text-muted-foreground">展开</span>
          </div>
        </Card>

        {/* Feature Note */}
        <p className="text-center text-sm text-primary mt-4">
          ✨ 特点：实时显示转写内容，边说边转，准确率高
        </p>
      </div>
    </div>
  )
}
