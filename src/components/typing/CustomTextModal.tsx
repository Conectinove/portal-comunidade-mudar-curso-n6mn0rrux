// Texto personalizado do Typing Lab: o aluno cola ou escreve um texto próprio
// para treinar de imediato (sem salvar na biblioteca typing_texts). Segue o
// mesmo padrão do ImportContentModal (Dialog + destinos de treino).
import { useEffect, useState } from 'react'
import { PenLine, Loader2, Keyboard } from 'lucide-react'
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

export interface CustomTextPayload {
  title: string
  text: string
}

interface CustomTextModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Recebe o texto pronto e alimenta a sessão de digitação em todos os modos. */
  onApplyText: (payload: CustomTextPayload) => void
}

const MIN_CHARS = 20

export function CustomTextModal({ open, onOpenChange, onApplyText }: CustomTextModalProps) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')

  // Reabrir o modal preserva o rascunho apenas dentro da mesma sessão de página;
  // ao aplicar ou fechar com sucesso o estado é limpo pelo fluxo de aplicação.
  useEffect(() => {
    if (!open) return
  }, [open])

  const chars = text.trim().length
  const canApply = chars >= MIN_CHARS

  const handleApply = () => {
    const finalText = text.trim()
    if (finalText.length < MIN_CHARS) {
      toast.error(`Escreva ou cole um texto com pelo menos ${MIN_CHARS} caracteres.`)
      return
    }
    onApplyText({ title: title.trim() || 'Texto personalizado', text: finalText })
    onOpenChange(false)
    setTitle('')
    setText('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2">
            <PenLine className="w-4 h-4 text-violet-600" />
            Texto personalizado
          </DialogTitle>
          <DialogDescription>
            Cole ou escreva o texto que você quer praticar. Ele vale para todos os modos do
            laboratório, inclusive a Corrida por tempo — e não é salvo na biblioteca.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="custom-text-title">Nome do treino (opcional)</Label>
            <Input
              id="custom-text-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Email para cliente"
              className="min-h-[44px] rounded-xl"
              autoComplete="off"
              maxLength={80}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="custom-text-body">Seu texto</Label>
            <Textarea
              id="custom-text-body"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder="Cole aqui o texto que você quer digitar (mínimo 20 caracteres)..."
              className="rounded-xl font-mono text-xs min-h-[160px]"
            />
            <p
              className={`text-[11px] font-bold ${canApply ? 'text-emerald-600 dark:text-emerald-400' : 'text-neutral-500'}`}
              aria-live="polite"
            >
              {chars} caracteres {canApply ? '· pronto para treinar' : `· mínimo ${MIN_CHARS}`}
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-h-[44px] rounded-xl text-xs font-bold"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            disabled={!canApply}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
          >
            {canApply ? (
              <Keyboard className="w-4 h-4" />
            ) : (
              <Loader2 className="w-4 h-4 opacity-0" />
            )}
            Treinar com este texto
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default CustomTextModal
