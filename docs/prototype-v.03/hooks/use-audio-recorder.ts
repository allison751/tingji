'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import type { TranscriptLine } from '@/lib/types'

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [duration, setDuration] = useState(0)
  const [transcript, setTranscript] = useState<TranscriptLine[]>([])
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  // 模拟实时转写文本
  const simulatedTexts = [
    '大家好，感谢参加今天的项目会议。',
    '首先，我来汇报一下项目的整体进度。',
    '目前，前端开发已经完成了80%，',
    '后端接口开发完成了60%。',
    '接下来，我们需要重点关注以下几个问题：',
    '第一，用户反馈的问题需要尽快修复；',
    '第二，新功能模块的设计还需要进一步优化；',
    '第三，测试工作需要提前安排时间。',
    '大家有什么问题或建议吗？'
  ]
  
  const textIndexRef = useRef(0)

  const formatDuration = useCallback((seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }, [])

  const startRecording = useCallback(async () => {
    // 先重置状态
    setIsRecording(true)
    setIsPaused(false)
    setDuration(0)
    textIndexRef.current = 0
    setTranscript([])

    // 启动计时器
    timerRef.current = setInterval(() => {
      setDuration(prev => prev + 1)
    }, 1000)

    // 模拟实时转写（无需真实麦克风也能演示）
    const texts = simulatedTexts
    const simulateTranscription = () => {
      if (textIndexRef.current < texts.length) {
        const newLine: TranscriptLine = {
          id: Date.now().toString(),
          text: texts[textIndexRef.current],
          timestamp: textIndexRef.current * 5,
        }
        setTranscript(prev => [...prev, newLine])
        textIndexRef.current++
        
        // 随机间隔模拟真实转写
        const nextDelay = 2000 + Math.random() * 3000
        setTimeout(simulateTranscription, nextDelay)
      }
    }
    
    setTimeout(simulateTranscription, 1500)

    // 尝试获取真实麦克风（可选）
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setAudioBlob(blob)
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start(100)
    } catch {
      console.log('麦克风不可用，使用模拟模式')
    }
  }, [])

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      if (isPaused) {
        mediaRecorderRef.current.resume()
        timerRef.current = setInterval(() => {
          setDuration(prev => prev + 1)
        }, 1000)
      } else {
        mediaRecorderRef.current.pause()
        if (timerRef.current) {
          clearInterval(timerRef.current)
        }
      }
      setIsPaused(!isPaused)
    }
  }, [isRecording, isPaused])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setIsPaused(false)
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  return {
    isRecording,
    isPaused,
    duration,
    transcript,
    audioBlob,
    formatDuration,
    startRecording,
    pauseRecording,
    stopRecording,
    formattedDuration: formatDuration(duration)
  }
}
