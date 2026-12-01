// Importação de arquivos (PDF, HTML, JSON, PPTX) para o Typing Lab: extrai o
// texto client-side e oferece dois destinos — treinar agora no laboratório ou
// salvar na biblioteca typing_texts (quando o usuário tem canCreateContent).
import React, { useRef, useState } from 'react'
import { FileUp, Loader2, Keyboard, Save, FileText } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { extractTextFromFile, type ImportedDocument } from '@/services/documentImportService'
import { sendTextToTypingLab } from '@/services/typingLabBridge'
import { saveTypingText } from '@/services/typingTextsService'

interface ImportContentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  canSaveToLibrary?: boolean
  onSavedToLibrary?: () => void
  /** TypingLab (duas telas): recebe o documento extraído e alimenta os dois lados. */
  onTextExtracted?: (doc: ImportedDocument) => void
}

const ACCEPT = '.pdf,.html,.htm,.json,.pptx,.ppt,.txt,.md'

export function ImportContentModal({
  open,
  onOpenChange,
  canSaveToLibrary = false,
  onSavedToLibrary,
  onTextExtracted,
}: ImportContentModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [doc, setDoc] = useState<ImportedDocument | null>(null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')

  const reset = () => {
    setDoc(null)
    setTitle('')
    setText('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setIsExtracting(true)
    try {
      const imported = await extractTextFromFile(file)
      setDoc(imported)
      setTitle(imported.title)
      setText(imported.text)
      onTextExtracted?.(imported)
      toast.success(`Texto extraído do ${imported.format} (${imported.text.length} caracteres).`)
    } catch (err: any) {
      console.warn('[ImportContentModal] Erro na extração:', err)
      toast.error(err?.message || 'Não foi possível extrair o texto do arquivo.')
      reset()
    } finally {
      setIsExtracting(false)
    }
  }

  const trainNow = () => {
    const finalText = text.trim()
    if (!finalText) {
      toast.error('Nada para treinar — extraia um arquivo primeiro.')
      return
    }
    sendTextToTypingLab({
      title: title.trim() || doc?.title || 'Importação',
      text: finalText,
      source: `importação ${doc?.format || ''}`.trim(),
    })
    onOpenChange(false)
    reset()
    window.location.assign('/typing-lab')
  }

  const saveToLibrary = async () => {
    const finalText = text.trim()
    if (!finalText) {
      toast.error('Nada para salvar — extraia um arquivo primeiro.')
      return
    }
    setIsSaving(true)
    try {
      await saveTypingText({
        id: '',
        title: title.trim() || doc?.title || 'Importação',
        content: finalText,
        difficulty: 'iniciante',
        language: 'pt-BR',
        topic: 'Importações',
        active: true,
        order: 999,
      })
      toast.success('Texto importado salvo na biblioteca de digitação.')
      onSavedToLibrary?.()
      onOpenChange(false)
      reset()
    } catch (err: any) {
      console.error('[ImportContentModal] Erro ao salvar importação:', err)
      toast.error(err?.message || 'Falha ao salvar o texto na biblioteca.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(o) : (onOpenChange(false), reset()))}
    >
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2">
            <FileUp className="w-4 h-4 text-violet-600" />
            Importar conteúdo para treino
          </DialogTitle>
          <DialogDescription>
            Formatos aceitos: PDF, HTML, JSON e PPT(X). O texto é extraído e vira material de
            digitação no laboratório.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
          aria-label="Selecionar arquivo PDF, HTML, JSON ou PPT"
        />

        {!doc && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isExtracting}
            className="flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/60 p-6 text-center transition hover:border-violet-400 hover:bg-violet-50 disabled:opacity-60 dark:border-violet-800 dark:bg-violet-950/30 dark:hover:bg-violet-950/50"
          >
            {isExtracting ? (
              <Loader2 className="w-6 h-6 animate-spin text-violet-600" />
            ) : (
              <FileUp className="w-6 h-6 text-violet-600" />
            )}
            <span className="text-sm font-bold text-violet-700 dark:text-violet-300">
              {isExtracting ? 'Extraindo texto...' : 'Clique para escolher o arquivo'}
            </span>
            <span className="text-xs text-muted-foreground">PDF · HTML · JSON · PPTX · TXT</span>
          </button>
        )}

        {doc && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 dark:border-emerald-800 dark:bg-emerald-950/40">
              <FileText className="w-4 h-4 shrink-0 text-emerald-600" />
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {doc.format} extraído · {text.length} caracteres
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto h-8 min-h-[32px] text-xs font-bold"
                onClick={() => inputRef.current?.click()}
              >
                Trocar arquivo
              </Button>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="import-title">Título do material</Label>
              <Input
                id="import-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Contrato de locação - seção 1"
                className="min-h-[44px] rounded-xl"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="import-text">Texto extraído (editável)</Label>
              <Textarea
                id="import-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={8}
                className="rounded-xl font-mono text-xs"
              />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false)
              reset()
            }}
            className="min-h-[44px] rounded-xl text-xs font-bold"
          >
            Fechar
          </Button>
          {canSaveToLibrary && doc && (
            <Button
              type="button"
              variant="outline"
              onClick={saveToLibrary}
              disabled={isSaving}
              className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Salvar na biblioteca
            </Button>
          )}
          <Button
            type="button"
            onClick={trainNow}
            disabled={!doc || isSaving}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
          >
            <Keyboard className="w-4 h-4" />
            Treinar agora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ImportContentModal
