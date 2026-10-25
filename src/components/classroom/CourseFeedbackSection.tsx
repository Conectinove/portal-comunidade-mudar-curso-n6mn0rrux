import React, { useState, useEffect } from 'react'
import {
  Star,
  MessageSquare,
  ThumbsUp,
  Sparkles,
  Award,
  ChevronDown,
  User,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { CourseFeedbackModal } from './CourseFeedbackModal'
import {
  getCourseFeedbacks,
  getUserCourseFeedback,
  calculateFeedbackStats,
  type CourseFeedbackRecord,
  type CourseFeedbackStats,
} from '@/services/courseFeedbackService'
import { useAuth } from '@/contexts/AuthContext'

interface CourseFeedbackSectionProps {
  courseId: string
  courseTitle: string
  className?: string
}

export function CourseFeedbackSection({
  courseId,
  courseTitle,
  className = '',
}: CourseFeedbackSectionProps) {
  const { user } = useAuth()
  const [feedbacks, setFeedbacks] = useState<CourseFeedbackRecord[]>([])
  const [userFeedback, setUserFeedback] = useState<CourseFeedbackRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState(4)

  const loadData = async () => {
    if (!courseId) return
    setLoading(true)
    try {
      const list = await getCourseFeedbacks(courseId)
      setFeedbacks(list)
      if (user?.id) {
        const myRating = await getUserCourseFeedback(courseId, user.id)
        setUserFeedback(myRating)
      }
    } catch (err) {
      console.warn('Erro ao carregar feedbacks:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [courseId, user?.id])

  const stats: CourseFeedbackStats = calculateFeedbackStats(feedbacks)

  const handleSaved = (saved: CourseFeedbackRecord) => {
    setUserFeedback(saved)
    void loadData()
  }

  return (
    <section
      className={`rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-xs dark:border-violet-900 dark:bg-card ${className}`}
    >
      {/* Cabeçalho da seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-violet-100 pb-6 dark:border-violet-900">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" />
            <span>Avaliações Verificadas</span>
          </div>
          <h3 className="mt-2 text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            O que os alunos dizem sobre o curso
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Opiniões reais de quem já praticou o Método MUDAR neste curso
          </p>
        </div>

        {/* Botão de Avaliar */}
        <div>
          <Button
            onClick={() => setModalOpen(true)}
            size="sm"
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shadow-xs gap-2"
          >
            <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
            <span>{userFeedback ? 'Editar Minha Avaliação' : 'Avaliar este Curso'}</span>
          </Button>
        </div>
      </div>

      {/* Grid de Estatísticas: Média geral + Distribuição 5->1 estrelas */}
      <div className="my-8 grid gap-6 sm:grid-cols-12 items-center rounded-2xl bg-violet-50/50 p-6 border border-violet-100 dark:bg-violet-950/20 dark:border-violet-900">
        {/* Bloco da nota média */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center text-center border-b sm:border-b-0 sm:border-r border-violet-200/60 pb-6 sm:pb-0 sm:pr-6 dark:border-violet-800">
          <span className="text-5xl sm:text-6xl font-black text-violet-950 dark:text-violet-100 tracking-tight font-display">
            {stats.average.toFixed(1)}
          </span>
          <div className="flex items-center gap-1 my-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`h-5 w-5 ${
                  s <= Math.round(stats.average)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-muted-foreground">
            {stats.total === 0
              ? 'Nenhuma avaliação ainda'
              : `${stats.total} avaliação${stats.total === 1 ? '' : 'ões'} de alunos`}
          </span>
        </div>

        {/* Barras de distribuição 5 -> 1 */}
        <div className="sm:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((ratingNum) => {
            const count = stats.distribution[ratingNum as keyof typeof stats.distribution] || 0
            const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
            return (
              <div key={ratingNum} className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1 w-12 text-slate-700 dark:text-slate-300 font-bold">
                  <span>{ratingNum}</span>
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                </div>
                <div className="flex-1">
                  <Progress
                    value={pct}
                    className="h-2 rounded-full bg-slate-200 dark:bg-slate-800"
                  />
                </div>
                <div className="w-12 text-right text-[11px] font-bold text-muted-foreground">
                  {pct}%
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Lista de Avaliações Recentes */}
      {feedbacks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-violet-200 p-8 text-center dark:border-violet-800">
          <MessageSquare className="mx-auto h-8 w-8 text-violet-400 opacity-60 mb-2" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Seja o primeiro a avaliar!
          </h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Sua opinião ajuda outros alunos a escolherem os melhores caminhos para suas carreiras.
          </p>
          <Button
            onClick={() => setModalOpen(true)}
            size="sm"
            variant="outline"
            className="mt-4 rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 text-xs font-bold"
          >
            Deixar Minha Avaliação
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {feedbacks.slice(0, visibleCount).map((item) => {
              const userName = item.expand?.user?.name || 'Aluno MudarCurso'
              const userAvatar = item.expand?.user?.avatar
              const dateFormatted = new Date(item.created).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-violet-100 bg-white p-5 shadow-2xs hover:shadow-xs transition dark:border-violet-900/60 dark:bg-card/70 flex flex-col justify-between"
                >
                  <div>
                    {/* Header do card de review: Avatar, nome, data e estrelas */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-9 w-9 border border-violet-200">
                          {userAvatar ? <AvatarImage src={userAvatar} alt={userName} /> : null}
                          <AvatarFallback className="bg-violet-100 text-violet-700 font-bold text-xs">
                            {userName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <strong className="block text-xs font-black text-slate-900 dark:text-white leading-tight">
                            {userName}
                          </strong>
                          <span className="text-[10px] text-muted-foreground">{dateFormatted}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= item.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200 dark:text-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Módulo se houver */}
                    {item.modulo && (
                      <span className="inline-block rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700 border border-violet-200/50 mb-2 dark:bg-violet-950/40 dark:text-violet-300">
                        {item.modulo}
                      </span>
                    )}

                    {/* Comentário */}
                    {item.comment ? (
                      <p className="text-xs text-slate-700 leading-relaxed dark:text-slate-300 font-medium italic">
                        "{item.comment}"
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Classificou o curso com {item.rating} estrelas.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-violet-100/60 flex items-center justify-between text-[11px] text-muted-foreground dark:border-violet-900/40">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                      <Award className="h-3 w-3" />
                      Aluno Verificado
                    </span>
                    {user?.id === item.user && (
                      <span className="font-bold text-violet-600 dark:text-violet-400">
                        Sua avaliação
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Botão carregar mais */}
          {feedbacks.length > visibleCount && (
            <div className="text-center pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setVisibleCount((c) => c + 4)}
                className="rounded-xl text-xs font-bold text-violet-700 hover:bg-violet-50 gap-1.5"
              >
                <span>Ver mais avaliações ({feedbacks.length - visibleCount})</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Modal interativo */}
      <CourseFeedbackModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        courseId={courseId}
        courseTitle={courseTitle}
        userId={user?.id || ''}
        existingFeedback={userFeedback}
        onSaved={handleSaved}
      />
    </section>
  )
}
