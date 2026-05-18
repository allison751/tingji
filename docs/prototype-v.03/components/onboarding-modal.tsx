'use client'

import { useState } from 'react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Mic, FileText, Sparkles } from 'lucide-react'

interface OnboardingModalProps {
  isOpen: boolean
  onClose: () => void
}

export function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState(0)

  const steps = [
    {
      icon: Mic,
      title: '实时录音，AI转写，智能总结',
      description: '简单3步，轻松完成会议记录'
    }
  ]

  const features = [
    { icon: Mic, label: '录音' },
    { icon: FileText, label: '转写' },
    { icon: Sparkles, label: '总结' }
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <div className="py-8 text-center">
          {/* App Icon */}
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
            <FileText className="w-10 h-10 text-primary" />
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-foreground mb-2">欢迎使用新手引导</h2>
          
          {/* Step Indicators */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {[0, 1, 2].map((step) => (
              <div
                key={step}
                className={`w-2 h-2 rounded-full transition-colors ${
                  step === currentStep ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          {/* Features */}
          <div className="flex items-center justify-center gap-4 mb-6">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                {index < features.length - 1 && (
                  <span className="text-muted-foreground">→</span>
                )}
              </div>
            ))}
          </div>

          {/* Description */}
          <p className="text-muted-foreground mb-8">
            实时录音，AI转写，智能总结<br />
            简单3步，轻松完成会议记录
          </p>

          {/* Start Button */}
          <Button onClick={onClose} className="w-full" size="lg">
            开始体验
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
