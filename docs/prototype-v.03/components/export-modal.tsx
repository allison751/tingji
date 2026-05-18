'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FileText, Table, Code2, Copy } from 'lucide-react'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
}

export function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const exportOptions = [
    {
      icon: FileText,
      title: '导出为文档',
      description: 'Word / PDF / TXT',
      formats: ['Word', 'PDF', 'TXT']
    },
    {
      icon: Table,
      title: '导出为表格',
      description: 'Excel / CSV',
      formats: ['Excel', 'CSV']
    },
    {
      icon: Code2,
      title: '导出为记',
      description: 'Markdown',
      formats: ['Markdown']
    },
    {
      icon: Copy,
      title: '复制到剪贴板',
      description: '纯文本格式',
      formats: ['复制']
    }
  ]

  const handleExport = (format: string) => {
    console.log(`Exporting as ${format}`)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>导出</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-2 py-4">
          {exportOptions.map((option, index) => (
            <button
              key={index}
              className="w-full flex items-center gap-4 p-4 rounded-lg hover:bg-muted transition-colors text-left"
              onClick={() => handleExport(option.formats[0])}
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <option.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="font-medium text-foreground">{option.title}</div>
                <div className="text-sm text-muted-foreground">{option.description}</div>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
