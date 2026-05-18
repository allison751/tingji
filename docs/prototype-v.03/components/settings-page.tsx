'use client'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { defaultSettings } from '@/lib/mock-data'
import type { Settings } from '@/lib/types'

interface SettingsPageProps {
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onBack: () => void
  onOpenCustomApi: () => void
}

export function SettingsPage({ settings, onSettingsChange, onBack, onOpenCustomApi }: SettingsPageProps) {
  const updateSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    onSettingsChange({ ...settings, [key]: value })
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 p-4 border-b border-border">
        <button onClick={onBack} className="p-1 hover:bg-muted rounded-lg transition-colors">
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <h1 className="font-semibold text-foreground">设置</h1>
      </header>

      <main className="p-4 max-w-lg mx-auto space-y-6">
        {/* 语音设置 */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">语音设置</h2>
          <Card className="divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">识别语言</span>
              <Select value={settings.language} onValueChange={(v) => updateSetting('language', v)}>
                <SelectTrigger className="w-40 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="中文（普通话）">中文（普通话）</SelectItem>
                  <SelectItem value="English">English</SelectItem>
                  <SelectItem value="日本語">日本語</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">专业领域</span>
              <Select value={settings.domain} onValueChange={(v) => updateSetting('domain', v)}>
                <SelectTrigger className="w-40 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="通用">通用</SelectItem>
                  <SelectItem value="医疗">医疗</SelectItem>
                  <SelectItem value="法律">法律</SelectItem>
                  <SelectItem value="金融">金融</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>
        </section>

        {/* API设置 */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">API设置（可自定义）</h2>
          <Card className="divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">语音识别API</span>
              <Select value={settings.speechApi} onValueChange={(v) => updateSetting('speechApi', v)}>
                <SelectTrigger className="w-44 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Whisper API (推荐)">Whisper API (推荐)</SelectItem>
                  <SelectItem value="Google Speech">Google Speech</SelectItem>
                  <SelectItem value="Azure Speech">Azure Speech</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">总结API</span>
              <Select value={settings.summaryApi} onValueChange={(v) => updateSetting('summaryApi', v)}>
                <SelectTrigger className="w-44 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OpenAI GPT-4o (推荐)">OpenAI GPT-4o (推荐)</SelectItem>
                  <SelectItem value="Claude 3.5">Claude 3.5</SelectItem>
                  <SelectItem value="Gemini Pro">Gemini Pro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="p-4">
              <button 
                onClick={onOpenCustomApi}
                className="text-sm text-primary hover:underline flex items-center gap-1"
              >
                自定义API配置 <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </Card>
        </section>

        {/* 录音设置 */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">录音设置</h2>
          <Card className="divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">语音矫错</span>
              <Switch 
                checked={settings.voiceCorrection} 
                onCheckedChange={(v) => updateSetting('voiceCorrection', v)} 
              />
            </div>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">自动降噪</span>
              <Switch 
                checked={settings.autoNoise} 
                onCheckedChange={(v) => updateSetting('autoNoise', v)} 
              />
            </div>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">说话人区分</span>
              <Switch 
                checked={settings.speakerDiarization} 
                onCheckedChange={(v) => updateSetting('speakerDiarization', v)} 
              />
            </div>
          </Card>
        </section>

        {/* 其他设置 */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">其他设置</h2>
          <Card className="divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">自动保存</span>
              <Switch 
                checked={settings.autoSave} 
                onCheckedChange={(v) => updateSetting('autoSave', v)} 
              />
            </div>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">录音格式</span>
              <Select value={settings.recordingFormat} onValueChange={(v) => updateSetting('recordingFormat', v)}>
                <SelectTrigger className="w-28 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MP3">MP3</SelectItem>
                  <SelectItem value="WAV">WAV</SelectItem>
                  <SelectItem value="WEBM">WEBM</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-foreground">界面主题</span>
              <Select value={settings.theme} onValueChange={(v) => updateSetting('theme', v)}>
                <SelectTrigger className="w-28 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="浅色模式">浅色模式</SelectItem>
                  <SelectItem value="深色模式">深色模式</SelectItem>
                  <SelectItem value="跟随系统">跟随系统</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>
        </section>

        {/* Feature Note */}
        <p className="text-center text-sm text-primary">
          ✨ 特点：支持多种API，功能可按需调整
        </p>
      </main>
    </div>
  )
}
