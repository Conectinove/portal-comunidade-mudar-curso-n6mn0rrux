import React, { useState, useEffect, useCallback } from 'react'
import {
  Star,
  Sparkles,
  ExternalLink,
  MessageSquarePlus,
  Edit3,
  Trash2,
  CheckCircle2,
  Lock,
  User,
  Loader2,
} from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  getCourseReviewsSummary,
  submitCourseReview,
  deleteCourseReview,
  type CourseReviewsSummary,
} from '@/services/courseReviewsService'
import { InstructorReplyDisplay, InstructorReplyForm } from '@/components/ratings/ReviewReplyBox'

interface CourseReviewsSectionProps {
  courseId?: string
  courseTitle?: string
  instructorName?: string
  instructorId?: string
  isEnrolled?: boolean
  isAdmin?: boolean
  accentColor?: string
}

export const CourseReviewsSection: React.FC<CourseReviewsSectionProps> = ({
  courseId,
  courseTitle = 'Curso MudarCurso',
  instructorName = 'Instrutor MudarCurso',
  isEnrolled = false,
  isAdmin = false,
  accentColor = '#6366f1',
}) => {
  const { toast } = useToast()
  const currentUserId = pb.authStore.record?.id
  const currentUserName =
    pb.authStore.record?.name || pb.authStore.record?.email?.split('@')[0] || 'Aluno MudarCurso'

  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [summary, setSummary] = useState<CourseReviewsSummary>({
    average: 0,
    total: 0,
    distribution: [
      { stars: 5, pct: 0, count: 0 },
      { stars: 4, pct: 0, count: 0 },
      { stars: 3, pct: 0, count: 0 },
      { stars: 2, pct: 0, count: 0 },
      { stars: 1, pct: 0, count: 0 },
    ].map((d) => ({ ...d, percent: d.pct })),
    reviews: [],
    userReview: null,
  })

  // Estado do Modal de Avaliação
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedRating, setSelectedRating] = useState<number>(5)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [commentText, setCommentText] = useState('')

  // Carrega as avaliações
  const loadReviews = useCallback(async () => {
    if (!courseId) return
    setIsLoading(true)
    try {
      const data = await getCourseReviewsSummary(courseId, currentUserId)
      setSummary(data)
    } catch (err) {
      console.warn('Erro ao carregar avaliações do curso:', err)
    } finally {
      setIsLoading(false)
    }
  }, [courseId, currentUserId])

  useEffect(() => {
    void loadReviews()
  }, [loadReviews])

  // Abre o modal preenchendo os dados caso o aluno já tenha avaliado
  const handleOpenReviewModal = () => {
    if (summary.userReview) {
      setSelectedRating(summary.userReview.rating || 5)
      setCommentText(summary.userReview.comment || '')
    } else {
      setSelectedRating(5)
      setCommentText('')
    }
    setIsModalOpen(true)
  }

  // Submete a avaliação
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!courseId || !currentUserId) return
    if (selectedRating < 1 || selectedRating > 5) {
      toast({
        variant: 'destructive',
        title: 'Selecione uma nota',
        description: 'Por favor, escolha de 1 a 5 estrelas para sua avaliação.',
      })
      return
    }

    setIsSubmitting(true)
    try {
      await submitCourseReview({
        courseId,
        courseTitle,
        userId: currentUserId,
        userName: currentUserName,
        rating: selectedRating,
        comment: commentText,
      })

      toast({
        title: 'Avaliação registrada! ⭐',
        description: 'Obrigado por ajudar outros alunos com sua experiência sincera.',
      })
      setIsModalOpen(false)
      await loadReviews()
    } catch (err) {
      console.error('Erro ao enviar avaliação:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar avaliação',
        description: 'Tente novamente em instantes.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Exclui a avaliação própria
  const handleDeleteMyReview = async () => {
    if (!summary.userReview || !courseId) return
    if (!confirm('Deseja realmente remover sua avaliação deste curso?')) return

    setIsSubmitting(true)
    try {
      await deleteCourseReview(summary.userReview.id, courseId)
      toast({
        title: 'Avaliação removida',
        description: 'Sua avaliação foi excluída com sucesso.',
      })
      await loadReviews()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erro ao remover',
        description: 'Não foi possível excluir a avaliação.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Admin excluindo uma avaliação moderada
  const handleDeleteByAdmin = async (reviewId: string) => {
    if (!courseId) return
    if (!confirm('Ação de Moderação: Deseja excluir esta avaliação?')) return

    try {
      await deleteCourseReview(reviewId, courseId)
      toast({
        title: 'Moderação concluída',
        description: 'Avaliação excluída com sucesso.',
      })
      await loadReviews()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erro ao moderar',
        description: 'Não foi possível excluir.',
      })
    }
  }

  const userCanReview = Boolean(currentUserId && (isEnrolled || isAdmin))

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-indigo-950 pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-800 text-indigo-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Avaliações dos Alunos</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white">
            Experiência e Satisfação da Turma
          </h3>
          <p className="text-xs text-neutral-400">
            Opiniões reais registradas por alunos matriculados que concluíram os laboratórios.
          </p>
        </div>

        {/* Botão de Avaliar para Matriculado */}
        <div>
          {userCanReview ? (
            summary.userReview ? (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleOpenReviewModal}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl gap-1.5 shadow-md shadow-indigo-950"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar Minha Avaliação</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDeleteMyReview}
                  disabled={isSubmitting}
                  className="border-red-900/60 bg-red-950/30 text-red-300 hover:bg-red-900/50 hover:text-white text-xs rounded-xl"
                  title="Excluir minha avaliação"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleOpenReviewModal}
                className="text-white text-xs font-black rounded-xl gap-2 shadow-lg shadow-indigo-950 hover:opacity-95 transition-all"
                style={{ backgroundColor: accentColor }}
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Avaliar este curso</span>
              </Button>
            )
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-950/40 border border-indigo-900/50 text-[11px] text-neutral-400">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Matricule-se para avaliar</span>
            </div>
          )}
        </div>
      </div>

      {/* Grid: Nota média + Barras de 5★ a 1★ */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8 rounded-3xl bg-[#1E1B4B]/30 border border-indigo-950 items-center">
        {/* Bloco Nota Média */}
        <div className="md:col-span-4 flex flex-col items-center justify-center text-center md:border-r border-indigo-950 md:pr-6">
          <span className="text-5xl sm:text-6xl font-black text-white tracking-tight">
            {summary.total > 0 ? summary.average.toFixed(1) : '0.0'}
          </span>
          <div className="flex items-center gap-1 my-2">
            {[1, 2, 3, 4, 5].map((s) => {
              const fill = summary.average >= s
              const half = !fill && summary.average >= s - 0.5
              return (
                <Star
                  key={s}
                  className={`w-5 h-5 ${
                    fill
                      ? 'fill-amber-400 text-amber-400'
                      : half
                        ? 'fill-amber-400/50 text-amber-400'
                        : 'text-neutral-600'
                  }`}
                />
              )
            })}
          </div>
          <span className="text-xs font-bold text-neutral-400">
            {summary.total}{' '}
            {summary.total === 1 ? 'avaliação registrada' : 'avaliações registradas'}
          </span>
        </div>

        {/* Barras 5★ a 1★ */}
        <div className="md:col-span-8 space-y-2.5">
          {summary.distribution.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-10 font-bold text-neutral-300 flex items-center gap-1">
                <span>{row.stars}</span>
                <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline" />
              </span>
              <div className="flex-1">
                <Progress value={row.percent} className="h-2 bg-indigo-950" />
              </div>
              <span className="w-16 text-right text-neutral-400 font-mono text-[11px]">
                {row.count} ({row.percent}%)
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Lista de Avaliações Reais dos Alunos */}
      {summary.total > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span>Depoimentos da Turma</span>
              <span className="text-xs font-normal text-neutral-400">
                ({summary.reviews.length})
              </span>
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.reviews.map((rev) => {
              const isMine = rev.user === currentUserId
              const formattedDate = rev.created
                ? new Date(rev.created).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : ''

              return (
                <div
                  key={rev.id}
                  className={`p-5 rounded-2xl border transition-all space-y-3 ${
                    isMine
                      ? 'bg-indigo-950/60 border-indigo-700/80 ring-1 ring-indigo-500/30'
                      : 'bg-[#1E1B4B]/20 border-indigo-950 hover:border-indigo-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-indigo-900/80 border border-indigo-700 flex items-center justify-center text-white font-bold text-xs shrink-0">
                        {rev.user_name ? (
                          rev.user_name.slice(0, 2).toUpperCase()
                        ) : (
                          <User className="w-4 h-4 text-indigo-300" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-white">
                            {rev.user_name || 'Aluno MudarCurso'}
                          </span>
                          {isMine && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-indigo-600 text-white">
                              Você
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-neutral-400">{formattedDate}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-700'
                            }`}
                          />
                        ))}
                      </div>

                      {/* Botão de Excluir por Admin (Moderação) */}
                      {isAdmin && !isMine && (
                        <button
                          type="button"
                          onClick={() => handleDeleteByAdmin(rev.id)}
                          className="p-1 rounded text-neutral-500 hover:text-red-400 hover:bg-red-950/40 transition"
                          title="Excluir avaliação (Moderação Admin)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {rev.comment ? (
                    <p className="text-xs text-neutral-300 leading-relaxed font-normal">
                      "{rev.comment}"
                    </p>
                  ) : (
                    <p className="text-xs italic text-neutral-500">
                      O aluno avaliou sem deixar comentário em texto.
                    </p>
                  )}

                  {rev.instructor_reply && (
                    <InstructorReplyDisplay reply={rev.instructor_reply} compact />
                  )}
                  {isAdmin && (
                    <InstructorReplyForm
                      reviewId={rev.id}
                      currentReply={rev.instructor_reply || ''}
                      onSaved={(reply) =>
                        setSummary((prev) => ({
                          ...prev,
                          reviews: prev.reviews.map((x) =>
                            x.id === rev.id ? { ...x, instructor_reply: reply } : x,
                          ),
                        }))
                      }
                    />
                  )}

                  <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-semibold pt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Aluno Verificado na Plataforma</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* Mensagem: Curso recém-lançado */
        <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-[#1E1B4B]/30 to-indigo-950/40 border border-indigo-900/60 text-center space-y-2">
          <p className="text-sm font-bold text-white">
            Curso recém-lançado — Seja um dos primeiros alunos a avaliar esta formação!
          </p>
          <p className="text-xs text-neutral-400 max-w-xl mx-auto">
            Seja um dos primeiros alunos e ajude a construir a reputação deste curso com sua
            avaliação sincera e construtiva.
          </p>

          {userCanReview && (
            <div className="pt-2">
              <Button
                size="sm"
                onClick={handleOpenReviewModal}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl gap-2 shadow-md shadow-indigo-950"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Deixar primeira avaliação</span>
              </Button>
            </div>
          )}

          <div className="pt-3">
            <a
              href="#avaliacoes-instrutor"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition underline underline-offset-4"
            >
              <span>Ver avaliações de {instructorName}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Modal de Avaliação do Curso */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md bg-[#0F0C20] border-indigo-950 text-white">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>{summary.userReview ? 'Editar Minha Avaliação' : 'Avaliar Formação'}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-400">
              {courseTitle}. Compartilhe sua experiência para apoiar a comunidade de estudantes.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {/* Seletor de Estrelas com Hover */}
            <div className="space-y-1.5 text-center p-4 rounded-2xl bg-indigo-950/40 border border-indigo-900/60">
              <label className="text-xs font-bold text-neutral-300 block">
                Sua nota para o curso (1 a 5 estrelas):
              </label>
              <div className="flex items-center justify-center gap-2 py-2">
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isHovered = hoverRating !== null && starValue <= hoverRating
                  const isSelected = hoverRating === null && starValue <= selectedRating
                  const active = isHovered || isSelected

                  return (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setSelectedRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(null)}
                      className="p-1 rounded-lg hover:scale-110 transition-transform focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      <Star
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                          active
                            ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                            : 'text-neutral-600 hover:text-neutral-400'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
              <span className="text-xs font-black text-amber-400">
                {(hoverRating ?? selectedRating) === 5 && '5 estrelas — Excelente!'}
                {(hoverRating ?? selectedRating) === 4 && '4 estrelas — Muito Bom!'}
                {(hoverRating ?? selectedRating) === 3 && '3 estrelas — Bom'}
                {(hoverRating ?? selectedRating) === 2 && '2 estrelas — Razoável'}
                {(hoverRating ?? selectedRating) === 1 && '1 estrela — Precisa melhorar'}
              </span>
            </div>

            {/* Campo de Comentário */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300 block">
                Seu depoimento / comentário (opcional):
              </label>
              <Textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Conte o que achou da metodologia, dos laboratórios práticos e do suporte do Professor IA..."
                rows={4}
                className="bg-[#181432] border-indigo-900/80 text-white placeholder:text-neutral-500 text-xs rounded-xl focus:ring-indigo-500"
                maxLength={800}
              />
              <div className="flex justify-between text-[10px] text-neutral-500">
                <span>Comentários sinceros ajudam outros estudantes.</span>
                <span>{commentText.length}/800</span>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="text-neutral-400 hover:text-white text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <span>{summary.userReview ? 'Atualizar Avaliação' : 'Publicar Avaliação'}</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CourseReviewsSection
