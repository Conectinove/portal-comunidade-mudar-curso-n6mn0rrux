// src/components/typing/editor/ChatAttachmentPreviewModal.tsx
// Modal de prévia avançada de anexos do chat da colaboração:
// - Imagens: visualização em alta resolução com zoom (fit/original), download e detalhes
// - Documentos (PDF, planilhas, DOCX, ZIP, etc.): card rico com ícone do tipo, nome, tamanho, tipo MIME e download direto.

import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  FileArchive,
  File,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ExternalLink,
} from 'lucide-react'

export interface ChatAttachmentPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  attachment: {
    name: string
    url?: string
    type?: string
    size?: number
  } | null
}

export function ChatAttachmentPreviewModal({
  open,
  onOpenChange,
  attachment,
}: ChatAttachmentPreviewModalProps) {
  const [zoomLevel, setZoomLevel] = useState<number>(1)

  if (!attachment) return null

  const isImage =
    attachment.type?.startsWith('image/') ||
    /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(attachment.name || '')
  const isPdf = attachment.type === 'application/pdf' || /\.pdf$/i.test(attachment.name || '')
  const isSheet =
    attachment.type?.includes('sheet') ||
    attachment.type?.includes('excel') ||
    /\.(xlsx|xls|csv)$/i.test(attachment.name || '')
  const isDoc =
    attachment.type?.includes('word') ||
    attachment.type?.includes('officedocument') ||
    /\.(docx|doc|odt|rtf|txt)$/i.test(attachment.name || '')
  const isZip =
    attachment.type?.includes('zip') ||
    attachment.type?.includes('compressed') ||
    /\.(zip|rar|7z|tar|gz)$/i.test(attachment.name || '')

  const formatSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return 'Tamanho desconhecido'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleDownload = () => {
    if (!attachment.url) return
    const a = document.createElement('a')
    a.href = attachment.url
    a.download = attachment.name || 'anexo'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex flex-row items-center justify-between space-y-0">
          <div className="min-w-0 pr-4">
            <DialogTitle className="text-sm font-semibold truncate text-slate-900 dark:text-white">
              {attachment.name}
            </DialogTitle>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <Badge variant="outline" className="text-[10px] font-normal uppercase py-0 px-1.5">
                {attachment.type || 'arquivo'}
              </Badge>
              <span>•</span>
              <span>{formatSize(attachment.size)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isImage && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                  title="Diminuir zoom"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </Button>
                <span className="text-[11px] font-mono text-slate-500 w-10 text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
                  title="Aumentar zoom"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => setZoomLevel(1)}
                  title="Ajustar 100%"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </Button>
              </>
            )}

            <Button
              size="sm"
              className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5"
              onClick={handleDownload}
            >
              <Download className="w-3.5 h-3.5" />
              Baixar arquivo
            </Button>
          </div>
        </DialogHeader>

        <div className="p-6 overflow-auto flex-1 flex items-center justify-center bg-slate-100/60 dark:bg-slate-950/60 min-h-[320px]">
          {isImage ? (
            <div className="overflow-auto max-h-[65vh] max-w-full flex items-center justify-center p-2">
              <img
                src={attachment.url}
                alt={attachment.name}
                style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
                className="max-h-[60vh] max-w-full object-contain rounded shadow transition-transform duration-150"
              />
            </div>
          ) : (
            <div className="max-w-md w-full p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40">
                {isPdf ? (
                  <FileText className="w-8 h-8 text-rose-500" />
                ) : isSheet ? (
                  <FileSpreadsheet className="w-8 h-8 text-emerald-500" />
                ) : isDoc ? (
                  <FileText className="w-8 h-8 text-blue-500" />
                ) : isZip ? (
                  <FileArchive className="w-8 h-8 text-amber-500" />
                ) : (
                  <File className="w-8 h-8 text-slate-400" />
                )}
              </div>

              <div>
                <h4 className="text-base font-semibold text-slate-800 dark:text-slate-200 break-all">
                  {attachment.name}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {attachment.type || 'Tipo não especificado'} • {formatSize(attachment.size)}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                Este arquivo está anexado à mensagem do chat. Clique abaixo para fazer o download
                direto para o seu computador.
              </div>

              <div className="pt-2 flex items-center justify-center gap-2">
                <Button
                  onClick={handleDownload}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar agora
                </Button>
                {attachment.url && (
                  <Button
                    variant="outline"
                    onClick={() => window.open(attachment.url, '_blank')}
                    className="text-xs gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir em nova aba
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
