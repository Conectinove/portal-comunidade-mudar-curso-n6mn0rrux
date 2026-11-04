import React, { useState, useEffect } from 'react'
import { Star, MessageSquare, CheckCircle2, Edit2, Loader2, ThumbsUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  getUserVideoFeedback,
  saveVideoFeedback,
  VideoFeedbackRecord,
} from '@/services/videoFeedbackService'

interface VideoFeedbackWidgetProps {
  lessonId: string
  courseId?: string
  lessonTitle: string
}

export const VideoFeedbackWidget: React.FC<VideoFeedbackWidgetProps> = ({
  lessonId,
  courseId,
  lessonTitle,
}) => {
  const { user } = useAuth()
  const [rating, setRating] = useState<number>(0)
  const [hoverRating, setHoverRating] = useState<number>(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [existingFeedback, setExistingFeedback] = useState<VideoFeedbackRecord | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    let active = true
    async function loadFeedback() {
      if (!lessonId) return
      setLoading(true)
      try {
        const found = await getUserVideoFeedback(lessonId, user?.id)
        if (active) {
          if (found) {
            setExistingFeedback(found)
            setRating(found.rating)
            setComment(found.comment || '')
            setIsEditing(false)
          } else {
            setExistingFeedback(null)
            setRating(0)
            setComment('')
            setIsEditing(false)
          }
        }
      } catch (err) {
        console.error('Erro ao carregar feedback de vídeo:', err)
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadFeedback()
    return () => {
      active = false
    }
  }, [lessonId, user?.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rating || rating < 1 || rating > 5) {
      toast.error('Por favor, selecione uma nota de 1 a 5 estrelas.')
      return
    }

    setSubmitting(true)
    try {
      const saved = await saveVideoFeedback({
        lesson_id: lessonId,
        course_id: courseId,
        user_id: user?.id,
        user_name: user?.name || user?.username || 'Aluno',
        rating,
        comment: comment.trim(),
      })

      setExistingFeedback(saved)
      setIsEditing(false)
      toast.success('Obrigado pela sua avaliação do vídeo!')
    } catch (err: any) {
      console.error('Falha ao enviar feedback do vídeo:', err)
      toast.error(err?.message || 'Erro ao enviar feedback.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="p-3.5 rounded-2xl bg-neutral-50/80 border border-neutral-200/80 flex items-center justify-center text-xs text-neutral-400 gap-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        <span>Carregando avaliação do vídeo...</span>
      </div>
    )
  }

  // Estado 1: Feedback já enviado e NÃO está em modo edição (Agradecimento + Visualização)
  if (existingFeedback && !isEditing) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-violet-50/40 p-4 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Obrigado! Sua avaliação deste vídeo foi registrada</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setIsEditing(true)}
            className="h-7 px-2 text-[11px] font-bold text-neutral-600 hover:text-violet-700 hover:bg-violet-50 rounded-lg gap-1"
          >
            <Edit2 className="w-3 h-3" />
            <span>Editar avaliação</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= existingFeedback.rating
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-neutral-300'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-neutral-800">
            {existingFeedback.rating} de 5 estrelas
          </span>
        </div>

        {existingFeedback.comment && (
          <p className="text-xs text-neutral-600 bg-white/90 p-2.5 rounded-xl border border-neutral-100 italic">
            "{existingFeedback.comment}"
          </p>
        )}
      </div>
    )
  }

  // Estado 2: Formulário para enviar ou editar feedback
  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/50 via-white to-purple-50/30 p-4 shadow-2xs space-y-3"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-violet-100 text-[#8031dc] flex items-center justify-center">
            <ThumbsUp className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-neutral-900">
              {isEditing ? 'Editar avaliação do vídeo' : 'O que você achou deste vídeo?'}
            </h4>
            <p className="text-[11px] text-neutral-500">
              Seu feedback nos ajuda a aprimorar o conteúdo de "{lessonTitle}"
            </p>
          </div>
        </div>

        {isEditing && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              if (existingFeedback) {
                setRating(existingFeedback.rating)
                setComment(existingFeedback.comment || '')
              }
              setIsEditing(false)
            }}
            className="h-6 px-2 text-[10px] text-neutral-500 hover:text-neutral-700"
          >
            Cancelar
          </Button>
        )}
      </div>

      {/* Seletor de estrelas 1 a 5 */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-bold text-neutral-700">Sua nota:</span>
        <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((star) => {
            const isFilled = (hoverRating || rating) >= star
            return (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                className="p-1 rounded-md hover:scale-110 transition-transform focus:outline-hidden"
                title={`${star} estrela${star > 1 ? 's' : ''}`}
              >
                <Star
                  className={`w-5 h-5 transition-colors ${
                    isFilled ? 'fill-amber-400 text-amber-500' : 'text-neutral-300'
                  }`}
                />
              </button>
            )
          })}
        </div>
        {rating > 0 && (
          <span className="text-xs font-bold text-amber-600">
            {rating === 5
              ? 'Excelente! 🤩'
              : rating === 4
                ? 'Muito bom! 😊'
                : rating === 3
                  ? 'Razoável 👍'
                  : rating === 2
                    ? 'Pode melhorar 😐'
                    : 'Fraco 😞'}
          </span>
        )}
      </div>

      {/* Comentário opcional */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <label className="font-bold text-neutral-600 flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-neutral-400" />
            <span>Comentário ou sugestão (opcional)</span>
          </label>
          <span className="text-neutral-400">{comment.length}/500</span>
        </div>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, 500))}
          placeholder="Conte o que achou da explicação, ritmo ou clareza do vídeo..."
          className="rounded-xl text-xs bg-white resize-none h-16"
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="submit"
          size="sm"
          disabled={submitting || rating === 0}
          className="h-8 px-4 rounded-xl bg-[#8031dc] hover:bg-[#6c24be] text-white text-xs font-bold gap-1.5 shadow-xs"
        >
          {submitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Enviando...</span>
            </>
          ) : (
            <span>{isEditing ? 'Atualizar Avaliação' : 'Enviar Avaliação'}</span>
          )}
        </Button>
      </div>
    </form>
  )
}
