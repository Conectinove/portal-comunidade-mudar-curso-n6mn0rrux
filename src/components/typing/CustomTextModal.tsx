// Texto personalizado do Typing Lab: o aluno cola ou escreve um texto próprio
// para treinar de imediato, e pode SALVÁ-LO com um nome para reutilizar depois
// (coleção custom_typing_texts no PocketBase, restrita ao dono). Segue o mesmo
// padrão do ImportContentModal (Dialog + destinos de treino).
import { useCallback, useEffect, useState } from 'react'
import { PenLine, Loader2, Keyboard, Save, Trash2, Library, FileText } from 'lucide-react'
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
import { EmptyState } from '@/components/design/PortalPrimitives'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  listCustomTypingTexts,
  saveCustomTypingText,
  deleteCustomTypingText,
  countCustomTypingTexts,
  CUSTOM_TEXT_MAX_CHARS,
  CUSTOM_TEXT_MAX_COUNT,
  CUSTOM_TEXT_MIN_CHARS,
  type CustomTypingText,
} from '@/services/customTypingTexts'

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

const MIN_CHARS = CUSTOM_TEXT_MIN_CHARS
const MAX_CHARS = CUSTOM_TEXT_MAX_CHARS

export function CustomTextModal({ open, onOpenChange, onApplyText }: CustomTextModalProps) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [savedTexts, setSavedTexts] = useState<CustomTypingText[]>([])
  const [loadingSaved, setLoadingSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const refreshSaved = useCallback(async () => {
    setLoadingSaved(true)
    const list = await listCustomTypingTexts()
    setSavedTexts(list)
    setLoadingSaved(false)
  }, [])

  // Abriu o modal → carrega os textos salvos do usuário logado.
  useEffect(() => {
    if (!open) return
    void refreshSaved()
  }, [open, refreshSaved])

  const chars = text.trim().length
  const canApply = chars >= MIN_CHARS && chars <= MAX_CHARS
  const atLimit = savedTexts.length >= CUSTOM_TEXT_MAX_COUNT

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

  const handleSave = async () => {
    const finalText = text.trim()
    if (finalText.length < MIN_CHARS) {
      toast.error(`Escreva ou cole um texto com pelo menos ${MIN_CHARS} caracteres.`)
      return
    }
    setSaving(true)
    const res = await saveCustomTypingText(title, finalText)
    setSaving(false)
    if (!res.ok) {
      toast.error(res.error ?? 'Não foi possível salvar o texto.')
      return
    }
    toast.success('Texto salvo! Ele aparece na lista "Meus textos salvos".')
    await refreshSaved()
  }

  const handleApplySaved = (item: CustomTypingText) => {
    onApplyText({ title: item.title, text: item.content })
    onOpenChange(false)
    setTitle('')
    setText('')
  }

  const handleDelete = async (item: CustomTypingText) => {
    setDeletingId(item.id)
    const ok = await deleteCustomTypingText(item.id)
    setDeletingId(null)
    if (!ok) {
      toast.error('Não foi possível excluir o texto. Tente novamente.')
      return
    }
    toast.success('Texto excluído.')
    await refreshSaved()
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
            Cole ou escreva o texto que você quer praticar — vale para todos os modos do
            laboratório, inclusive a Corrida por tempo. Salve-o com um nome para reutilizar depois.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="custom-text-title">Nome do treino</Label>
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
              className={`text-[11px] font-bold ${
                chars > MAX_CHARS
                  ? 'text-red-600 dark:text-red-400'
                  : canApply
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-neutral-500'
              }`}
              aria-live="polite"
            >
              {chars.toLocaleString('pt-BR')} caracteres
              {chars > MAX_CHARS
                ? ` · limite de ${MAX_CHARS.toLocaleString('pt-BR')} excedido`
                : canApply
                  ? ' · pronto para treinar'
                  : ` · mínimo ${MIN_CHARS}`}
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
            variant="outline"
            onClick={handleSave}
            disabled={!canApply || saving || atLimit}
            className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {atLimit ? 'Limite de salvos atingido' : 'Salvar texto'}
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

        {/* Meus textos salvos: aplicar com um clique ou excluir */}
        <div className="space-y-2 border-t pt-3">
          <div className="flex items-center gap-2">
            <Library className="w-4 h-4 text-violet-600" />
            <h3 className="text-sm font-black text-neutral-900 dark:text-neutral-100">
              Meus textos salvos
            </h3>
            <span className="text-[11px] font-bold text-neutral-500">
              {savedTexts.length}/{CUSTOM_TEXT_MAX_COUNT}
            </span>
          </div>

          {loadingSaved ? (
            <SkeletonCardRows rows={2} />
          ) : savedTexts.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6 text-violet-400" />}
              title="Nenhum texto salvo ainda"
              description={`Escreva um texto acima e clique em "Salvar texto" para guardá-lo (limite de ${MAX_CHARS.toLocaleString('pt-BR')} caracteres por texto).`}
            />
          ) : (
            <ul className="space-y-2 max-h-52 overflow-y-auto" aria-label="Meus textos salvos">
              {savedTexts.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-2"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-neutral-900 dark:text-neutral-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {item.content.length.toLocaleString('pt-BR')} caracteres ·{' '}
                      {new Date(item.created).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleApplySaved(item)}
                    className="min-h-[36px] rounded-lg text-[11px] font-bold gap-1 bg-violet-600 hover:bg-violet-700 text-white"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    Treinar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(item)}
                    disabled={deletingId === item.id}
                    aria-label={`Excluir texto salvo ${item.title}`}
                    className="min-h-[36px] rounded-lg text-[11px] font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    {deletingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CustomTextModal
