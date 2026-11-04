import React, { useEffect, useState } from 'react'
import { Star, MessageSquare, User, Calendar, ThumbsUp, RefreshCw } from 'lucide-react'
import { listLessonVideoFeedbacks, VideoFeedbackRecord } from '@/services/videoFeedbackService'

interface LessonVideoFeedbacksPanelProps {
  lessonId: string
}

export const LessonVideoFeedbacksPanel: React.FC<LessonVideoFeedbacksPanelProps> = ({
  lessonId,
}) => {
  const [feedbacks, setFeedbacks] = useState<VideoFeedbackRecord[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!lessonId) return
    setLoading(true)
    try {
      const list = await listLessonVideoFeedbacks(lessonId)
      setFeedbacks(list)
    } catch (err) {
      console.error('Erro ao listar feedbacks do vídeo:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [lessonId])

  const total = feedbacks.length
  const avg =
    total > 0 ? (feedbacks.reduce((acc, f) => acc + f.rating, 0) / total).toFixed(1) : '0.0'

  return (
    <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-violet-200/80 text-[#8031dc] flex items-center justify-center">
            <ThumbsUp className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-neutral-900">Avaliações de Vídeo dos Alunos</h4>
            <p className="text-[11px] text-neutral-500">
              {total === 0
                ? 'Nenhum feedback recebido ainda'
                : `${total} avaliação(ões) • Média: ${avg} de 5.0 estrelas`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="p-1.5 rounded-lg text-neutral-400 hover:text-violet-600 hover:bg-violet-100/60 transition"
          title="Recarregar avaliações"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-neutral-400 text-center py-2">Carregando avaliações...</p>
      ) : total === 0 ? (
        <div className="p-3 bg-white/80 rounded-xl border border-dashed border-violet-200 text-center text-xs text-neutral-500">
          Quando os alunos assistirem ao vídeo e avaliarem com estrelas e comentários, eles
          aparecerão aqui.
        </div>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {feedbacks.map((item) => (
            <div
              key={item.id}
              className="p-2.5 rounded-xl bg-white border border-neutral-200/80 shadow-2xs space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-neutral-800">
                  <User className="w-3 h-3 text-neutral-400" />
                  <span>{item.user_name || 'Aluno'}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3 h-3 ${
                        s <= item.rating ? 'fill-amber-400 text-amber-500' : 'text-neutral-200'
                      }`}
                    />
                  ))}
                  <span className="text-[10px] font-mono font-bold text-neutral-500 ml-1">
                    {item.rating}/5
                  </span>
                </div>
              </div>

              {item.comment && (
                <p className="text-neutral-600 text-[11px] bg-neutral-50 p-2 rounded-lg italic">
                  "{item.comment}"
                </p>
              )}

              <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-0.5">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(item.created).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {typeof item.video_timestamp === 'number' && item.video_timestamp > 0 && (
                  <span>
                    Timestamp: {Math.floor(item.video_timestamp / 60)}:
                    {String(Math.floor(item.video_timestamp % 60)).padStart(2, '0')}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
