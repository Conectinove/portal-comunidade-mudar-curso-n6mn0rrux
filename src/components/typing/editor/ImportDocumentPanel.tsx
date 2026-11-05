// src/components/typing/editor/ImportDocumentPanel.tsx
// Painel "Importar" do Editor Avançado v2.0: recebe .txt/.html/.md direto no
// navegador e encaminha .docx/.pdf/.odt/.rtf para o extrator server-side do
// LabDocumentImportModal (documentos nunca são parseados no browser).

import React, { useEffect, useRef, useState } from 'react'
import { FileUp, Loader2, X, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { readPlainDocument } from './lib/editorV2Utils'

interface ImportDocumentPanelProps {
  open: boolean
  onClose: () => void
  onImportText: (text: string, title?: string) => void
}

const ACCEPT = '.txt,.html,.htm,.md,.doc,.docx,.pdf,.odt,.rtf'

export function ImportDocumentPanel({ open, onClose, onImportText }: ImportDocumentPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [lastImported, setLastImported] = useState<string | null>(null)

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.click(), 150)
  }, [open])

  if (!open) return null

  const processFiles = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    setIsLoading(true)
    try {
      if (/\.(docx?|pdf|odt|rtf)$/i.test(file.name)) {
        toast.info('Documento complexo detectado.', {
          description:
            'Abrindo o importador completo do laboratório para extração fiel (PDF/DOCX).',
        })
        // Dispara evento global: o TypingLab/LabCustomPageView escuta e abre o modal completo.
        window.dispatchEvent(
          new CustomEvent('ctlabs:open-full-importer', { detail: { fileName: file.name } }),
        )
        onClose()
        return
      }
      const text = await readPlainDocument(file)
      if (!text.trim()) {
        toast.warning('O arquivo está vazio.')
        return
      }
      onImportText(text, file.name.replace(/\.[^.]+$/, ''))
      setLastImported(file.name)
      window.setTimeout(onClose, 900)
    } catch {
      toast.error('Falha ao importar o arquivo.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h3 className="text-sm font-black text-neutral-900 dark:text-white flex items-center gap-2">
            <FileUp className="w-4 h-4 text-violet-600" /> Importar documento
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-violet-600"
            aria-label="Fechar importação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              processFiles(e.dataTransfer.files)
            }}
            onClick={() => inputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/40'
                : 'border-neutral-300 dark:border-neutral-700 hover:border-violet-400'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-8 h-8 mx-auto text-violet-600 animate-spin" />
            ) : (
              <FileUp className="w-8 h-8 mx-auto text-violet-600" />
            )}
            <p className="mt-3 text-sm font-bold text-neutral-700 dark:text-neutral-200">
              {isLoading ? 'Lendo arquivo…' : 'Clique ou arraste o arquivo aqui'}
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              TXT · HTML · MD · DOCX · PDF · ODT · RTF
            </p>
          </div>

          {lastImported && (
            <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" /> {lastImported} importado!
            </p>
          )}

          <p className="text-[11px] leading-relaxed text-neutral-400">
            PDF e DOCX passam pelo extrator oficial do laboratório (server-side) antes de entrar no
            canvas. O conteúdo atual do documento é substituído pelo texto importado.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            processFiles(e.target.files)
            e.currentTarget.value = ''
          }}
        />
      </div>
    </div>
  )
}
