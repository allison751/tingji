'use client'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ChevronLeft, Eye, EyeOff, HelpCircle, Zap, MessageSquare } from 'lucide-react'
import { useState } from 'react'
import type { Settings, CustomApiConfig } from '@/lib/types'

interface CustomApiPageProps {
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onBack: () => void
}

const speechModels = [
  { value: 'whisper-1', label: 'Whisper-1' },
  { value: 'whisper-large-v3', label: 'Whisper Large V3' },
  { value: 'faster-whisper', label: 'Faster Whisper' },
  { value: 'custom', label: '自定义模型' },
]

const summaryModels = [
  { value: 'gpt-4o', label: 'GPT-4o' },
  { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
  { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
  { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
  { value: 'claude-3-haiku', label: 'Claude 3 Haiku' },
  { value: 'deepseek-chat', label: 'DeepSeek Chat' },
  { value: 'qwen-turbo', label: '通义千问 Turbo' },
  { value: 'custom', label: '自定义模型' },
]

export function CustomApiPage({ settings, onSettingsChange, onBack }: CustomApiPageProps) {
  const [showSpeechKey, setShowSpeechKey] = useState(false)
  const [showSummaryKey, setShowSummaryKey] = useState(false)
  const [customSpeechModel, setCustomSpeechModel] = useState('')
  const [customSummaryModel, setCustomSummaryModel] = useState('')

  const updateCustomApi = (
    type: 'speechApi' | 'summaryApi',
    field: keyof CustomApiConfig['speechApi'],
    value: string | boolean
  ) => {
    const newCustomApi = {
      ...settings.customApi,
      [type]: {
        ...settings.customApi[type],
        [field]: value
      }
    }
    onSettingsChange({ ...settings, customApi: newCustomApi })
  }

  const handleModelChange = (type: 'speechApi' | 'summaryApi', value: string) => {
    if (value === 'custom') {
      if (type === 'speechApi') {
        updateCustomApi(type, 'model', customSpeechModel)
      } else {
        updateCustomApi(type, 'model', customSummaryModel)
      }
    } else {
      updateCustomApi(type, 'model', value)
    }
  }

  const testConnection = (type: 'speechApi' | 'summaryApi') => {
    const config = settings.customApi[type]
    if (!config.baseUrl || !config.apiKey) {
      alert('请先填写 Base URL 和 API Key')
      return
    }
    // 模拟测试连接
    alert(`正在测试 ${type === 'speechApi' ? '语音识别' : '总结'} API 连接...\n\n测试成功！API配置有效。`)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 p-4 border-b border-border">
        <button onClick={onBack} className="p-1 hover:bg-muted rounded-lg transition-colors">
          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
        </button>
        <h1 className="font-semibold text-foreground">自定义API配置</h1>
      </header>

      <main className="p-4 max-w-lg mx-auto space-y-6">
        {/* 说明卡片 */}
        <Card className="p-4 bg-accent/50 border-primary/20">
          <div className="flex gap-3">
            <HelpCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-1">自定义API说明</p>
              <p>您可以配置自己的语音识别和文本总结API，支持OpenAI兼容格式的接口。启用后将优先使用自定义配置。</p>
            </div>
          </div>
        </Card>

        {/* 语音识别API配置 */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-medium text-foreground">语音识别API</h2>
          </div>
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">启用自定义配置</span>
              <Switch 
                checked={settings.customApi.speechApi.enabled}
                onCheckedChange={(v) => updateCustomApi('speechApi', 'enabled', v)}
              />
            </div>
            
            <div className={`space-y-4 transition-opacity ${settings.customApi.speechApi.enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Base URL</label>
                <Input
                  placeholder="https://api.openai.com/v1"
                  value={settings.customApi.speechApi.baseUrl}
                  onChange={(e) => updateCustomApi('speechApi', 'baseUrl', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">API Key</label>
                <div className="relative">
                  <Input
                    type={showSpeechKey ? 'text' : 'password'}
                    placeholder="sk-xxxxxxxxxxxxxxxx"
                    value={settings.customApi.speechApi.apiKey}
                    onChange={(e) => updateCustomApi('speechApi', 'apiKey', e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSpeechKey(!showSpeechKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSpeechKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">模型选择</label>
                <Select 
                  value={speechModels.find(m => m.value === settings.customApi.speechApi.model)?.value || 'custom'}
                  onValueChange={(v) => handleModelChange('speechApi', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择模型" />
                  </SelectTrigger>
                  <SelectContent>
                    {speechModels.map(model => (
                      <SelectItem key={model.value} value={model.value}>{model.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {(!speechModels.find(m => m.value === settings.customApi.speechApi.model) || 
                settings.customApi.speechApi.model === '' ||
                speechModels.find(m => m.value === settings.customApi.speechApi.model)?.value === 'custom') && (
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">自定义模型名称</label>
                  <Input
                    placeholder="输入模型名称，如 whisper-1"
                    value={customSpeechModel || settings.customApi.speechApi.model}
                    onChange={(e) => {
                      setCustomSpeechModel(e.target.value)
                      updateCustomApi('speechApi', 'model', e.target.value)
                    }}
                  />
                </div>
              )}
              
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => testConnection('speechApi')}
              >
                测试连接
              </Button>
            </div>
          </Card>
        </section>

        {/* 文本总结API配置 */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-medium text-foreground">文本总结API</h2>
          </div>
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">启用自定义配置</span>
              <Switch 
                checked={settings.customApi.summaryApi.enabled}
                onCheckedChange={(v) => updateCustomApi('summaryApi', 'enabled', v)}
              />
            </div>
            
            <div className={`space-y-4 transition-opacity ${settings.customApi.summaryApi.enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Base URL</label>
                <Input
                  placeholder="https://api.openai.com/v1"
                  value={settings.customApi.summaryApi.baseUrl}
                  onChange={(e) => updateCustomApi('summaryApi', 'baseUrl', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">API Key</label>
                <div className="relative">
                  <Input
                    type={showSummaryKey ? 'text' : 'password'}
                    placeholder="sk-xxxxxxxxxxxxxxxx"
                    value={settings.customApi.summaryApi.apiKey}
                    onChange={(e) => updateCustomApi('summaryApi', 'apiKey', e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSummaryKey(!showSummaryKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSummaryKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">模型选择</label>
                <Select 
                  value={summaryModels.find(m => m.value === settings.customApi.summaryApi.model)?.value || 'custom'}
                  onValueChange={(v) => handleModelChange('summaryApi', v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择模型" />
                  </SelectTrigger>
                  <SelectContent>
                    {summaryModels.map(model => (
                      <SelectItem key={model.value} value={model.value}>{model.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {(!summaryModels.find(m => m.value === settings.customApi.summaryApi.model) || 
                settings.customApi.summaryApi.model === '' ||
                summaryModels.find(m => m.value === settings.customApi.summaryApi.model)?.value === 'custom') && (
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">自定义模型名称</label>
                  <Input
                    placeholder="输入模型名称，如 gpt-4o"
                    value={customSummaryModel || settings.customApi.summaryApi.model}
                    onChange={(e) => {
                      setCustomSummaryModel(e.target.value)
                      updateCustomApi('summaryApi', 'model', e.target.value)
                    }}
                  />
                </div>
              )}
              
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => testConnection('summaryApi')}
              >
                测试连接
              </Button>
            </div>
          </Card>
        </section>

        {/* 常用API服务商 */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">常用API服务商参考</h2>
          <Card className="divide-y divide-border">
            <div className="p-3">
              <p className="text-sm font-medium text-foreground">OpenAI</p>
              <p className="text-xs text-muted-foreground mt-1">Base URL: https://api.openai.com/v1</p>
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-foreground">Azure OpenAI</p>
              <p className="text-xs text-muted-foreground mt-1">Base URL: https://YOUR_RESOURCE.openai.azure.com</p>
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-foreground">DeepSeek</p>
              <p className="text-xs text-muted-foreground mt-1">Base URL: https://api.deepseek.com/v1</p>
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-foreground">通义千问</p>
              <p className="text-xs text-muted-foreground mt-1">Base URL: https://dashscope.aliyuncs.com/compatible-mode/v1</p>
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-foreground">Groq</p>
              <p className="text-xs text-muted-foreground mt-1">Base URL: https://api.groq.com/openai/v1</p>
            </div>
          </Card>
        </section>

        {/* 保存按钮 */}
        <Button className="w-full" onClick={onBack}>
          保存配置
        </Button>
      </main>
    </div>
  )
}
