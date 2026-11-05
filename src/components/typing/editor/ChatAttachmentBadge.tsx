// src/components/typing/editor/ChatAttachmentBadge.tsx
// Componente de renderização de anexo de mensagem de chat:
// Exibe badge/card compacto clicável com ícone temático, nome, tamanho
// e thumbnail em miniatura quando o anexo for imagem. Clicar abre o modal de prévia ampliada.

import React, { useState } from 'react'
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  FileArchive,
  File,
  Image as ImageIcon,
  Download,
  Eye,
} from 'lucide-react'
import { ChatAttachmentPreviewModal } from './ChatAttachmentPreviewModal'

export interface ChatAttachmentBadgeProps {
  name: string
  url?: string
  dataUrl?: string
  type?: string
  size?: number
  className?: string
  onDownload?: () => void
  playlist?: Array<{ name: string; url: string; type?: string; size?: number }>
}

export function ChatAttachmentBadge({
  name,
  url,
  dataUrl,
  type = '',
  size,
  className = '',
  onDownload,
  playlist,
}: ChatAttachmentBadgeProps) {
  const [showPreview, setShowPreview] = useState(false)
  const effectiveUrl = url || dataUrl || ''

  const isImage = type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(name || '')
  const isPdf = type === 'application/pdf' || /\.pdf$/i.test(name || '')
  const isSheet =
    type.includes('sheet') || type.includes('excel') || /\.(xlsx|xls|csv)$/i.test(name || '')
  const isDoc =
    type.includes('word') ||
    type.includes('officedocument') ||
    /\.(docx|doc|odt|rtf|txt)$/i.test(name || '')
  const isZip =
    type.includes('zip') ||
    type.includes('compressed') ||
    /\.(zip|rar|7z|tar|gz)$/i.test(name || '')

  const formatSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowPreview(true)
  }

  return (
    <>
      <div
        onClick={handleClick}
        className={`group mt-1.5 flex items-center gap-2 p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-800/90 shadow-xs cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-all text-left max-w-full ${className}`}
        title="Clique para visualizar o anexo"
      >
        {/* Thumbnail ou Ícone */}
        {isImage && effectiveUrl ? (
          <div className="w-10 h-10 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0 relative flex items-center justify-center">
            <img
              src={effectiveUrl}
              alt={name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Eye className="w-3.5 h-3.5 text-white drop-shadow" />
            </div>
          </div>
        ) : (
          <div className="w-8 h-8 rounded-md flex items-center justify-center bg-slate-100 dark:bg-slate-700/60 shrink-0">
            {isPdf ? (
              <FileText className="w-4 h-4 text-rose-500" />
            ) : isSheet ? (
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            ) : isDoc ? (
              <FileText className="w-4 h-4 text-blue-500" />
            ) : isZip ? (
              <FileArchive className="w-4 h-4 text-amber-500" />
            ) : isImage ? (
              <ImageIcon className="w-4 h-4 text-purple-500" />
            ) : (
              <File className="w-4 h-4 text-slate-500" />
            )}
          </div>
        )}

        <div className="min-w-0 flex-1 pr-1">
          <p className="text-[11px] font-medium text-slate-800 dark:text-slate-200 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
            {name || 'Anexo'}
          </p>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
            {size && size > 0 && <span>{formatSize(size)}</span>}
            <span className="text-[9px] uppercase tracking-wider text-slate-400">
              {type ? type.split('/')[1] || type : 'clique p/ abrir'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (onDownload) {
              onDownload()
            } else if (effectiveUrl) {
              const a = document.createElement('a')
              a.href = effectiveUrl
              a.download = name || 'anexo'
              document.body.appendChild(a)
              a.click()
              document.body.removeChild(a)
            }
          }}
          className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
          title="Baixar anexo"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>

      <ChatAttachmentPreviewModal
        open={showPreview}
        onOpenChange={setShowPreview}
        attachment={{
          name,
          url: effectiveUrl,
          type,
          size,
        }}
        playlist={playlist}
      />
    </>
  )
}
