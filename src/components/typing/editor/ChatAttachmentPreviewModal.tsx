// src/components/typing/editor/ChatAttachmentPreviewModal.tsx
// Modal de prévia avançada de anexos do chat da colaboração (v0.0.632):
// - Imagens: visualização em alta resolução com zoom (fit/original), download e detalhes
// - Documentos (PDF, planilhas, DOCX, ZIP, etc.): card rico com ícone do tipo, nome, tamanho, tipo MIME e download direto.

import React, { useState, useEffect, useMemo } from 'react'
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
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'

export interface ChatAttachmentItem {
  name: string
  url: string
  type?: string
  size?: number
}

export interface ChatAttachmentPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  attachment?: ChatAttachmentItem | null
  playlist?: ChatAttachmentItem[]
}

export function ChatAttachmentPreviewModal({
  open,
  onOpenChange,
  attachment,
  playlist,
}: ChatAttachmentPreviewModalProps) {
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [rotation, setRotation] = useState<number>(0)

  // Lista agregada de anexos para navegação anterior/próximo
  const items: ChatAttachmentItem[] = useMemo(() => {
    if (playlist && playlist.length > 0) return playlist
    return attachment ? [attachment] : []
  }, [playlist, attachment])

  const [currentIndex, setCurrentIndex] = useState(0)

  // Sincroniza índice quando o anexo ativo muda
  useEffect(() => {
    if (attachment && items.length > 0) {
      const idx = items.findIndex((it) => it.url === attachment.url)
      if (idx >= 0) {
        setCurrentIndex(idx)
      } else {
        setCurrentIndex(0)
      }
    }
  }, [attachment, items])

  const currentItem = items[currentIndex] || attachment

  // Reseta zoom e rotação ao trocar de anexo
  useEffect(() => {
    setZoomLevel(1)
    setRotation(0)
  }, [currentIndex, currentItem?.url])

  if (!currentItem) return null

  const isImage =
    currentItem.type?.startsWith('image/') ||
    /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(currentItem.name || '')
  const isPdf = currentItem.type === 'application/pdf' || /\.pdf$/i.test(currentItem.name || '')
  const isSheet =
    currentItem.type?.includes('sheet') ||
    currentItem.type?.includes('excel') ||
    /\.(xlsx|xls|csv)$/i.test(currentItem.name || '')
  const isDoc =
    currentItem.type?.includes('word') ||
    currentItem.type?.includes('officedocument') ||
    /\.(docx|doc|odt|rtf|txt)$/i.test(currentItem.name || '')
  const isZip =
    currentItem.type?.includes('zip') ||
    currentItem.type?.includes('compressed') ||
    /\.(zip|rar|7z|tar|gz)$/i.test(currentItem.name || '')

  const formatSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return 'Tamanho desconhecido'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleDownload = () => {
    if (!currentItem.url) return
    const a = document.createElement('a')
    a.href = currentItem.url
    a.download = currentItem.name || 'anexo'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1)
    }
  }

  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex((i) => i + 1)
    }
  }

  const handleRotate = () => {
    setRotation((r) => (r + 90) % 360)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex flex-row items-center justify-between space-y-0">
          <div className="min-w-0 pr-4">
            <div className="flex items-center gap-2">
              <DialogTitle className="text-sm font-semibold truncate text-slate-900 dark:text-white">
                {currentItem.name}
              </DialogTitle>
              {items.length > 1 && (
                <Badge
                  variant="secondary"
                  className="text-[11px] font-bold text-violet-700 bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300"
                >
                  {currentIndex + 1} de {items.length}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <Badge variant="outline" className="text-[10px] font-normal uppercase py-0 px-1.5">
                {currentItem.type || 'arquivo'}
              </Badge>
              <span>•</span>
              <span>{formatSize(currentItem.size)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isImage && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => setZoomLevel((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                  title="Diminuir zoom (-)"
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
                  onClick={() => setZoomLevel((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                  title="Aumentar zoom (+)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={handleRotate}
                  title="Girar 90°"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs"
                  onClick={() => {
                    setZoomLevel(1)
                    setRotation(0)
                  }}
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

        <div className="relative p-6 overflow-hidden flex-1 flex items-center justify-center bg-slate-100/60 dark:bg-slate-950/60 min-h-[360px]">
          {/* Navegação anterior/próximo com botões laterais */}
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-md disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 z-20 transition-all"
                title="Anexo anterior"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={currentIndex === items.length - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-md disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 z-20 transition-all"
                title="Próximo anexo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {isImage ? (
            <div className="overflow-auto max-h-[68vh] max-w-full flex items-center justify-center p-2">
              <img
                src={currentItem.url}
                alt={currentItem.name}
                style={{
                  transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.15s ease-out',
                }}
                className="max-h-[62vh] max-w-full object-contain rounded shadow select-none"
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
                  {currentItem.name}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {currentItem.type || 'Tipo não especificado'} • {formatSize(currentItem.size)}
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
                {currentItem.url && (
                  <Button
                    variant="outline"
                    onClick={() => window.open(currentItem.url, '_blank')}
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
