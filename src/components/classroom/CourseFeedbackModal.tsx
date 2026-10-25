import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Star, Sparkles, Loader2, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { submitOrUpdateFeedback, type CourseFeedbackRecord } from '@/services/courseFeedbackService'

interface CourseFeedbackModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseId: string
  courseTitle: string
  userId: string
  existingFeedback?: CourseFeedbackRecord | null
  onSaved?: (saved: CourseFeedbackRecord) => void
}

export function CourseFeedbackModal({
  open,
  onOpenChange,
  courseId,
  courseTitle,
  userId,
  existingFeedback,
  onSaved,
}: CourseFeedbackModalProps) {
  const [rating, setRating] = useState<number>(existingFeedback?.rating || 5)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [comment, setComment] = useState<string>(existingFeedback?.comment || '')
  const [modulo, setModulo] = useState<string>(existingFeedback?.modulo || '')
  const [saving, setSaving] = useState(false)

  // Atualiza os estados quando abre com feedback existente
  React.useEffect(() => {
    if (existingFeedback) {
      setRating(existingFeedback.rating || 5)
      setComment(existingFeedback.comment || '')
      setModulo(existingFeedback.modulo || '')
    } else {
      setRating(5)
      setComment('')
      setModulo('')
    }
  }, [existingFeedback, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) {
      toast.error('Você precisa estar conectado para avaliar este curso.')
      return
    }

    if (rating < 1 || rating > 5) {
      toast.error('Por favor, selecione uma nota de 1 a 5 estrelas.')
      return
    }

    setSaving(true)
    try {
      const saved = await submitOrUpdateFeedback({
        courseId,
        userId,
        rating,
        comment,
        modulo,
      })
      toast.success(
        existingFeedback
          ? 'Sua avaliação foi atualizada com sucesso!'
          : 'Obrigado pela sua avaliação! Seu feedback ajuda toda a comunidade.',
      )
      onSaved?.(saved)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível salvar sua avaliação. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const activeStarValue = hoverRating !== null ? hoverRating : rating

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border-violet-100 p-6 shadow-2xl dark:border-violet-900">
        <DialogHeader>
          <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-black uppercase tracking-wider">Feedback do Aluno</span>
          </div>
          <DialogTitle className="text-xl font-black text-slate-900 dark:text-white">
            {existingFeedback ? 'Editar sua Avaliação' : 'Avaliar Curso'}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {courseTitle}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          {/* Seletor Interativo de Estrelas */}
          <div className="flex flex-col items-center justify-center rounded-2xl bg-violet-50/70 p-4 border border-violet-100 dark:bg-violet-950/30 dark:border-violet-900/50">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
              Sua nota geral para este curso:
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((val) => (
                <button
                  key={val}
                  type="button"
                  onMouseEnter={() => setHoverRating(val)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() => setRating(val)}
                  className="p-1 transition-transform hover:scale-125 focus:outline-none"
                  aria-label={`Nota ${val} de 5`}
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
                      val <= activeStarValue
                        ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="mt-2 text-xs font-black text-violet-700 dark:text-violet-300">
              {activeStarValue === 5 && '🌟 Excelente! Recomendo muito'}
              {activeStarValue === 4 && '👍 Muito bom! Conteúdo de qualidade'}
              {activeStarValue === 3 && '🙂 Bom, atendeu ao básico'}
              {activeStarValue === 2 && '😐 Razoável, precisa de melhorias'}
              {activeStarValue === 1 && '⚠️ Deixou a desejar'}
            </span>
          </div>

          {/* Módulo opcional */}
          <div className="space-y-1.5">
            <Label
              htmlFor="modulo"
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Módulo ou Aula avaliada (opcional)
            </Label>
            <Input
              id="modulo"
              placeholder="Ex.: Módulo 2 - Fundamentos Práticos"
              value={modulo}
              onChange={(e) => setModulo(e.target.value)}
              className="rounded-xl border-violet-200 text-xs focus:ring-violet-500"
            />
          </div>

          {/* Comentário */}
          <div className="space-y-1.5">
            <Label
              htmlFor="comment"
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              O que você achou do curso? (opcional)
            </Label>
            <Textarea
              id="comment"
              rows={4}
              placeholder="Conte aos outros alunos o que você aprendeu, os pontos fortes do método e dicas para quem vai começar..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="rounded-xl border-violet-200 text-xs focus:ring-violet-500 resize-none"
            />
          </div>

          {/* Botões */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-xl text-xs font-bold"
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-xs gap-1.5"
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{existingFeedback ? 'Atualizar Avaliação' : 'Publicar Avaliação'}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
