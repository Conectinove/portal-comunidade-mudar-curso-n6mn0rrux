import React from 'react'
import {
  FileText,
  FileCode,
  FileSpreadsheet,
  File,
  Image as ImageIcon,
  ExternalLink,
  Download,
} from 'lucide-react'

export interface ChatAttachmentItemProps {
  url: string
  name: string
  type: string
  size?: number
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const ChatAttachmentBadge: React.FC<ChatAttachmentItemProps> = ({
  url,
  name,
  type,
  size,
}) => {
  const isImage = type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(name)
  const isPdf = type.includes('pdf') || /\.pdf$/i.test(name)
  const isSheet =
    type.includes('spreadsheet') ||
    type.includes('excel') ||
    type.includes('csv') ||
    /\.(xlsx?|csv)$/i.test(name)
  const isCode =
    type.includes('javascript') ||
    type.includes('json') ||
    type.includes('html') ||
    type.includes('css') ||
    /\.(js|ts|tsx|jsx|json|html|css|py|md)$/i.test(name)

  const IconComponent = isImage
    ? ImageIcon
    : isPdf
      ? FileText
      : isSheet
        ? FileSpreadsheet
        : isCode
          ? FileCode
          : File

  const isDataUrl = url.startsWith('data:')

  const handleOpen = () => {
    if (isDataUrl) {
      // Baixa arquivo data url com nome original
      const a = document.createElement('a')
      a.href = url
      a.download = name || 'anexo'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } else {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <div className="mt-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-800/90 p-2 shadow-2xs max-w-sm">
      {isImage && (
        <div className="mb-1.5 overflow-hidden rounded-md border border-neutral-200 dark:border-neutral-700 max-h-36 bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
          <img
            src={url}
            alt={name}
            className="max-h-36 w-auto object-contain cursor-pointer hover:opacity-90 transition-opacity"
            onClick={handleOpen}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="p-1 rounded bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300 shrink-0">
            <IconComponent className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 flex flex-col">
            <span
              className="text-[11px] font-bold text-neutral-800 dark:text-neutral-100 truncate"
              title={name}
            >
              {name}
            </span>
            {size ? (
              <span className="text-[9px] text-neutral-500 font-mono">{formatBytes(size)}</span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpen}
          className="p-1 rounded hover:bg-violet-100 dark:hover:bg-violet-900/50 text-violet-600 dark:text-violet-300 transition-colors shrink-0"
          title={isDataUrl ? 'Baixar anexo' : 'Abrir anexo'}
        >
          {isDataUrl ? (
            <Download className="w-3.5 h-3.5" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  )
}
