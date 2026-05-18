'use client'

import { useState, useEffect } from 'react'
import { HomePage } from '@/components/home-page'
import { RecordingPage } from '@/components/recording-page'
import { SummaryPage } from '@/components/summary-page'
import { SettingsPage } from '@/components/settings-page'
import { RecordDetailPage } from '@/components/record-detail-page'
import { CustomApiPage } from '@/components/custom-api-page'
import { ExportModal } from '@/components/export-modal'
import { OnboardingModal } from '@/components/onboarding-modal'
import { defaultSettings } from '@/lib/mock-data'
import type { Recording, Settings, TranscriptLine } from '@/lib/types'

type View = 'home' | 'recording' | 'summary' | 'settings' | 'detail' | 'customApi'

export default function VoiceToTextApp() {
  const [currentView, setCurrentView] = useState<View>('home')
  const [settings, setSettings] = useState<Settings>(defaultSettings)
  const [currentRecording, setCurrentRecording] = useState<Recording | null>(null)
  const [currentTranscript, setCurrentTranscript] = useState<TranscriptLine[]>([])
  const [showExportModal, setShowExportModal] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)

  // 首次访问显示新手引导
  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding')
    if (!hasSeenOnboarding) {
      setShowOnboarding(true)
      localStorage.setItem('hasSeenOnboarding', 'true')
    }
  }, [])

  const handleStartRecording = () => {
    setCurrentView('recording')
  }

  const handleOpenRecording = (recording: Recording) => {
    setCurrentRecording(recording)
    setCurrentView('detail')
  }

  const handleOpenSettings = () => {
    setCurrentView('settings')
  }

  const handleOpenCustomApi = () => {
    setCurrentView('customApi')
  }

  const handleBackFromCustomApi = () => {
    setCurrentView('settings')
  }

  const handleRecordingComplete = (transcript: TranscriptLine[]) => {
    setCurrentTranscript(transcript)
    setCurrentView('summary')
  }

  const handleBack = () => {
    setCurrentView('home')
    setCurrentRecording(null)
    setCurrentTranscript([])
  }

  const handleViewSummary = () => {
    setCurrentView('summary')
  }

  return (
    <>
      {currentView === 'home' && (
        <HomePage
          onStartRecording={handleStartRecording}
          onOpenRecording={handleOpenRecording}
          onOpenSettings={handleOpenSettings}
        />
      )}
      
      {currentView === 'recording' && (
        <RecordingPage
          onBack={handleBack}
          onComplete={handleRecordingComplete}
        />
      )}

      {currentView === 'summary' && (
        <SummaryPage
          recording={currentRecording || undefined}
          transcript={currentTranscript.map(t => t.text).join('\n')}
          onBack={handleBack}
          onExport={() => setShowExportModal(true)}
        />
      )}

      {currentView === 'settings' && (
        <SettingsPage
          settings={settings}
          onSettingsChange={setSettings}
          onBack={handleBack}
          onOpenCustomApi={handleOpenCustomApi}
        />
      )}

      {currentView === 'customApi' && (
        <CustomApiPage
          settings={settings}
          onSettingsChange={setSettings}
          onBack={handleBackFromCustomApi}
        />
      )}

      {currentView === 'detail' && currentRecording && (
        <RecordDetailPage
          recording={currentRecording}
          onBack={handleBack}
          onViewSummary={handleViewSummary}
        />
      )}

      <ExportModal 
        isOpen={showExportModal} 
        onClose={() => setShowExportModal(false)} 
      />

      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
      />
    </>
  )
}
