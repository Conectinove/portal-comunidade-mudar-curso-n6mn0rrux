// Frente 4 — UI de resposta do instrutor a uma avaliação de curso.
// Reutilizada pela página do curso (CourseReviewsSection) e pela aba de
// moderação em /gestao (AdminReviewsModerationTab). O backend é o hook
// reviews_reply.js (POST /backend/v1/reviews-reply), que valida permissão:
// admin_master responde qualquer avaliação; instrutor só a do seu curso.

import { useState } from 'react'
import { Loader2, MessageSquareReply, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { sendReviewReply, clearReviewReply } from '@/services/courseReviewReply'

const MAX_REPLY = 2000

export function InstructorReplyDisplay({ reply, compact }: { reply: string; compact?: boolean }) {
  if (!reply) return null
  return (
    <div
      className={
        (compact
          ? 'mt-1 rounded-md border-l-2 border-violet-400 bg-muted/30 py-1.5 pl-3'
          : 'mt-2 rounded-lg border bg-violet-50/60 p-3 dark:border-violet-900/40 dark:bg-violet-950/20') +
        ' text-sm'
      }
    >
      <p className="text-xs font-black uppercase tracking-wide text-violet-700 dark:text-violet-400">
        Resposta do instrutor
      </p>
      <p className="mt-1 whitespace-pre-line text-muted-foreground">{reply}</p>
    </div>
  )
}

/**
 * Formulário (textarea + enviar) para o instrutor/admin responder uma avaliação.
 * onSaved recebe a resposta gravada para o pai atualizar seu estado local.
 */
export function InstructorReplyForm({
  reviewId,
  currentReply = '',
  onSaved,
  compact,
}: {
  reviewId: string
  currentReply?: string
  onSaved?: (reply: string) => void
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(currentReply)
  const [saving, setSaving] = useState(false)

  async function handleSend() {
    const reply = text.trim()
    if (!reply) {
      toast.error('Escreva a resposta antes de enviar.')
      return
    }
    setSaving(true)
    const res = await sendReviewReply(reviewId, reply)
    setSaving(false)
    if (!res.success) {
      toast.error(res.error || 'Falha ao enviar resposta.')
      return
    }
    toast.success('Resposta publicada! Ela aparece em /avaliacoes e na home.')
    onSaved?.(res.instructor_reply || reply)
    setOpen(false)
  }

  async function handleClear() {
    setSaving(true)
    const res = await clearReviewReply(reviewId)
    setSaving(false)
    if (!res.success) {
      toast.error(res.error || 'Falha ao remover resposta.')
      return
    }
    toast.success('Resposta removida.')
    onSaved?.('')
    setOpen(false)
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-1 gap-1.5 text-violet-700 hover:bg-violet-50 hover:text-violet-800 dark:text-violet-400 dark:hover:bg-violet-950/40"
        onClick={() => setOpen(true)}
      >
        <MessageSquareReply className="h-4 w-4" aria-hidden="true" />
        {currentReply ? 'Editar resposta' : 'Responder'}
      </Button>
    )
  }

  return (
    <div className={compact ? 'mt-2 space-y-2' : 'mt-3 space-y-2'}>
      <Label htmlFor={`reply-${reviewId}`} className="text-xs font-bold">
        Sua resposta como instrutor
      </Label>
      <Textarea
        id={`reply-${reviewId}`}
        value={text}
        onChange={(ev) => setText(ev.target.value)}
        placeholder="Escreva uma resposta pública a esta avaliação…"
        rows={3}
        maxLength={MAX_REPLY}
        autoFocus
      />
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" onClick={handleSend} disabled={saving || !text.trim()}>
          {saving ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          )}
          Publicar resposta
        </Button>
        {currentReply ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
            onClick={handleClear}
            disabled={saving}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Remover
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOpen(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
        )}
      </div>
    </div>
  )
}
