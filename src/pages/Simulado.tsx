import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  GraduationCap,
  HelpCircle,
  History,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Upload,
  XCircle,
  Zap,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import {
  Confetti,
  EmptyState,
  LoadingState,
  PageHeader,
  Surface,
} from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  listQuizzes,
  listQuizQuestions,
  listUserQuizAttempts,
  submitQuizAttempt,
  listWeeklyQuizRanking,
  listPastWeeklyChallenges,
  listAllQuizzesCommunityStats,
} from '@/services/community'
import { QuizPerformanceComparison } from '@/components/community/QuizPerformanceComparison'
import { PastChallengesHistory } from '@/components/community/PastChallengesHistory'
import { ImportQuizModal } from '@/components/student/ImportQuizModal'
import type {
  LessonTrack,
  PastChallengeItem,
  QuizAttemptRecord,
  QuizQuestionRecord,
  QuizRecord,
  QuizSubmissionResult,
  QuizTrack,
  QuizWeeklyRankingItem,
} from '@/types/community'

const trackMeta: Record<QuizTrack, { emoji: string; color: string }> = {
  Português: {
    emoji: '📚',
    color: 'text-violet-600 bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300',
  },
  Matemática: {
    emoji: '📐',
    color: 'text-pink-600 bg-pink-100 dark:bg-pink-950/60 dark:text-pink-300',
  },
  Redação: {
    emoji: '✍️',
    color: 'text-fuchsia-600 bg-fuchsia-100 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
  },
  Informática: {
    emoji: '💻',
    color: 'text-sky-600 bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300',
  },
  'Metodologia & Rotina': {
    emoji: '🎯',
    color: 'text-amber-600 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300',
  },
  Geral: {
    emoji: '⚡',
    color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
}

export default function Simulado() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([])
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([])
  const [weeklyRanking, setWeeklyRanking] = useState<QuizWeeklyRankingItem[]>([])
  const [pastChallenges, setPastChallenges] = useState<PastChallengeItem[]>([])
  const [communityStatsMap, setCommunityStatsMap] = useState<
    Map<string, { averagePercentage: number; totalAttempts: number }>
  >(new Map())
  const [activeTab, setActiveTab] = useState<'simulados' | 'historico'>('simulados')
  const [loading, setLoading] = useState(true)
  const [selectedTrack, setSelectedTrack] = useState<string>('todas')
  const [showImportQuizModal, setShowImportQuizModal] = useState(false)

  // Estado do Simulado Ativo
  const [activeQuiz, setActiveQuiz] = useState<QuizRecord | null>(null)
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizSubmissionResult | null>(null)
  const [confetti, setConfetti] = useState(false)
  const [loadingQuestions, setLoadingQuestions] = useState(false)

  const loadData = async () => {
    try {
      const [quizRows, attemptRows, rankingData, pastData, statsMap] = await Promise.all([
        listQuizzes(),
        listUserQuizAttempts(),
        listWeeklyQuizRanking(),
        listPastWeeklyChallenges(),
        listAllQuizzesCommunityStats(),
      ])
      setQuizzes(quizRows)
      setAttempts(attemptRows)
      setWeeklyRanking(rankingData)
      setPastChallenges(pastData)
      setCommunityStatsMap(statsMap)
    } catch {
      toast.error('Não foi possível carregar os simulados.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Iniciar Simulado
  const handleStartQuiz = async (quiz: QuizRecord) => {
    setLoadingQuestions(true)
    try {
      const qList = await listQuizQuestions(quiz.id)
      if (qList.length === 0) {
        toast.error('Este simulado ainda não possui questões cadastradas.')
        return
      }
      setActiveQuiz(quiz)
      setQuestions(qList)
      setCurrentQuestionIndex(0)
      setSelectedAnswers({})
      setResult(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      toast.error('Erro ao carregar questões do simulado.')
    } finally {
      setLoadingQuestions(false)
    }
  }

  // Escolher alternativa
  const handleSelectOption = (questionId: string, optionId: string) => {
    if (result) return // Bloqueia alteração se já corrigido
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }))
  }

  // Finalizar e Submeter
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return
    const unansweredCount = questions.filter((q) => !selectedAnswers[q.id]).length
    if (unansweredCount > 0) {
      const confirmSubmit = window.confirm(
        `Você deixou ${unansweredCount} questão(ões) sem responder. Deseja enviar mesmo assim?`,
      )
      if (!confirmSubmit) return
    }

    setSubmitting(true)
    try {
      const submissionResult = await submitQuizAttempt(activeQuiz.id, selectedAnswers)
      setResult(submissionResult)

      const isChallengeWin =
        submissionResult.is_weekly_challenge && (submissionResult.challenge_bonus_awarded || 0) > 0

      if (isChallengeWin || submissionResult.percentage >= 70) {
        setConfetti(true)
        if (isChallengeWin) {
          toast.success(
            `🏆 Desafio Semanal Concluído com Sucesso! +${submissionResult.xp_earned} XP (+${submissionResult.challenge_bonus_awarded} de bônus)! 🎉`,
            { description: `Aproveitamento: ${submissionResult.percentage}%` },
          )
        } else {
          toast.success(
            `Excelente resultado! +${submissionResult.xp_earned} XP acumulados no seu perfil! 🎉`,
            { description: `Aproveitamento: ${submissionResult.percentage}%` },
          )
        }
      } else {
        toast.info(
          `Simulado finalizado! +${submissionResult.xp_earned} XP. Revise o gabarito comentado abaixo!`,
        )
      }

      await refreshUser()
      await loadData()
    } catch {
      toast.error('Não foi possível processar a pontuação do simulado.')
    } finally {
      setSubmitting(false)
    }
  }

  const loadQuizzesAndAttempts = loadData

  // Sair do simulado
  const handleExitQuiz = () => {
    if (!result && Object.keys(selectedAnswers).length > 0) {
      const confirmLeave = window.confirm(
        'Deseja realmente sair? Seu progresso neste teste será perdido.',
      )
      if (!confirmLeave) return
    }
    setActiveQuiz(null)
    setQuestions([])
    setSelectedAnswers({})
    setResult(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Mapear melhor tentativa de cada simulado
  const bestAttemptsMap = useMemo(() => {
    const map = new Map<string, QuizAttemptRecord>()
    for (const att of attempts) {
      const existing = map.get(att.quiz)
      if (!existing || att.percentage > existing.percentage) {
        map.set(att.quiz, att)
      }
    }
    return map
  }, [attempts])

  // Desafio Semanal Ativo com contagem regressiva
  const activeWeeklyChallenge = useMemo(() => {
    const now = Date.now()
    return quizzes.find((q) => {
      if (!q.is_weekly_challenge || !q.published) return false
      if (q.challenge_starts_at && new Date(q.challenge_starts_at).getTime() > now) return false
      if (q.challenge_ends_at && new Date(q.challenge_ends_at).getTime() < now) return false
      return true
    })
  }, [quizzes])

  // Timer para contagem regressiva viva
  const [timeLeftStr, setTimeLeftStr] = useState<string>('')

  useEffect(() => {
    if (!activeWeeklyChallenge?.challenge_ends_at) {
      setTimeLeftStr('')
      return
    }

    const updateTimer = () => {
      const diffMs = new Date(activeWeeklyChallenge.challenge_ends_at!).getTime() - Date.now()
      if (diffMs <= 0) {
        setTimeLeftStr('Encerrado')
        return
      }

      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))

      if (days > 0) {
        setTimeLeftStr(`${days}d ${hours}h ${minutes}min`)
      } else {
        setTimeLeftStr(`${hours}h ${minutes}min`)
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 60000)
    return () => clearInterval(interval)
  }, [activeWeeklyChallenge])

  const filteredQuizzes = quizzes.filter(
    (q) => selectedTrack === 'todas' || q.track === selectedTrack,
  )

  const tracks = Object.keys(trackMeta) as QuizTrack[]

  if (loading) return <LoadingState label="Carregando simulados e questões da comunidade..." />

  return (
    <>
      <Confetti active={confetti} onDone={() => setConfetti(false)} />

      <div className="mx-auto max-w-5xl space-y-6">
        {/* Modo Execução / Correção do Simulado */}
        {activeQuiz ? (
          <div className="space-y-6">
            {/* Header do Simulado Ativo */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-violet-100 bg-card p-5 sm:p-6 shadow-sm dark:border-violet-900/40">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                  <Zap className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      {activeQuiz.track}
                    </span>
                    <span className="text-xs text-muted-foreground font-bold">
                      {questions.length} questões
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-black text-foreground mt-0.5">
                    {activeQuiz.title}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExitQuiz}
                  className="rounded-full text-xs font-bold border-violet-200"
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  {result ? 'Voltar aos Simulados' : 'Desistir / Sair'}
                </Button>
                {!result && (
                  <Button
                    size="sm"
                    disabled={submitting}
                    onClick={handleSubmitQuiz}
                    className="gradient-button rounded-full px-5 text-xs font-black shadow-sm"
                  >
                    {submitting ? 'Corrigindo...' : 'Finalizar Simulado'}
                  </Button>
                )}
              </div>
            </div>

            {/* Painel de Resultados (se já submetido) */}
            {result && (
              <Surface
                className={cn(
                  'overflow-hidden p-6 sm:p-8 border text-center space-y-4 shadow-lg',
                  result.percentage >= 70
                    ? 'border-emerald-200 bg-gradient-to-br from-emerald-500/10 via-background to-violet-500/10 dark:border-emerald-900/40'
                    : 'border-amber-200 bg-gradient-to-br from-amber-500/10 via-background to-violet-500/10 dark:border-amber-900/40',
                )}
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white shadow-md dark:bg-card">
                  {result.percentage >= 70 ? (
                    <Trophy className="h-9 w-9 text-amber-500" />
                  ) : (
                    <AlertCircle className="h-9 w-9 text-amber-500" />
                  )}
                </div>

                <div>
                  <span className="soft-badge">
                    {result.percentage >= 70 ? '🎯 Desempenho Notável!' : '📚 Revisão Importante'}
                  </span>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-black">
                    Você acertou {result.score} de {result.total_questions} questões (
                    {result.percentage}%)
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
                    {result.percentage >= 70
                      ? 'Excelente aproveitamento! Você demonstrou forte domínio dos conceitos desta trilha.'
                      : 'Bom treino! Analise atentamente as explicações do gabarito abaixo para reforçar os pontos fracos.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <div className="rounded-2xl bg-violet-100/70 px-4 py-2 dark:bg-violet-950/70">
                    <span className="block text-[10px] font-black uppercase text-violet-700 dark:text-violet-300">
                      XP Conquistado
                    </span>
                    <strong className="text-lg font-black text-violet-700 dark:text-violet-300">
                      +{result.xp_earned} XP
                    </strong>
                  </div>

                  <div className="rounded-2xl bg-card border border-violet-100 px-4 py-2 dark:border-white/10">
                    <span className="block text-[10px] font-black uppercase text-muted-foreground">
                      Status da Tentativa
                    </span>
                    <strong className="text-xs font-bold text-foreground">
                      {result.is_first_attempt
                        ? '1ª Tentativa (XP Integral)'
                        : 'Revisão (XP Reduzido)'}
                    </strong>
                  </div>
                </div>

                {/* COMPARAÇÃO: SUA NOTA VS. MÉDIA DA COMUNIDADE NO GABARITO FINAL */}
                <div className="pt-2 text-left">
                  <QuizPerformanceComparison
                    userPercentage={result.percentage}
                    communityAveragePercentage={
                      communityStatsMap.get(activeQuiz.id)?.averagePercentage || result.percentage
                    }
                    totalAttempts={(communityStatsMap.get(activeQuiz.id)?.totalAttempts || 0) + 1}
                    quizTitle={activeQuiz.title}
                  />
                </div>
              </Surface>
            )}

            {/* Navegador de Questões e Questão Atual */}
            {!result ? (
              <div className="space-y-4">
                {/* Indicador de Questões (bolinhas de navegação) */}
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-violet-50/60 p-3 dark:bg-white/5 border border-violet-100 dark:border-white/5 overflow-x-auto">
                  <div className="flex items-center gap-1.5">
                    {questions.map((q, idx) => {
                      const isAnswered = Boolean(selectedAnswers[q.id])
                      const isCurrent = idx === currentQuestionIndex
                      return (
                        <button
                          key={q.id}
                          onClick={() => setCurrentQuestionIndex(idx)}
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black transition',
                            isCurrent
                              ? 'bg-violet-600 text-white shadow-sm ring-2 ring-violet-400'
                              : isAnswered
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-white text-muted-foreground hover:bg-violet-100 dark:bg-white/10 dark:hover:bg-white/20',
                          )}
                        >
                          {idx + 1}
                        </button>
                      )
                    })}
                  </div>

                  <span className="text-xs font-bold text-muted-foreground whitespace-nowrap pl-3">
                    Respondidas: {Object.keys(selectedAnswers).length}/{questions.length}
                  </span>
                </div>

                {/* Card da Questão Atual */}
                {questions[currentQuestionIndex] && (
                  <Surface className="p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between border-b border-violet-100 pb-3 dark:border-violet-900/40">
                      <span className="text-xs font-black uppercase text-violet-600 dark:text-violet-400">
                        Questão {currentQuestionIndex + 1} de {questions.length}
                      </span>
                      <span className="text-xs text-muted-foreground font-bold">
                        +{activeQuiz.xp_per_question || 10} XP por acerto
                      </span>
                    </div>

                    <p className="text-base sm:text-lg font-bold leading-relaxed text-foreground">
                      {questions[currentQuestionIndex].statement}
                    </p>

                    {/* Alternativas */}
                    <div className="space-y-3">
                      {questions[currentQuestionIndex].options.map((option) => {
                        const qId = questions[currentQuestionIndex].id
                        const isSelected = selectedAnswers[qId] === option.id
                        return (
                          <button
                            key={option.id}
                            onClick={() => handleSelectOption(qId, option.id)}
                            className={cn(
                              'w-full flex items-start gap-3 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5',
                              isSelected
                                ? 'border-violet-600 bg-violet-50/80 shadow-sm dark:border-violet-400 dark:bg-violet-950/40'
                                : 'border-violet-100 bg-white/70 hover:border-violet-300 dark:border-white/5 dark:bg-white/[0.02]',
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black uppercase',
                                isSelected
                                  ? 'bg-violet-600 text-white'
                                  : 'bg-violet-100 text-violet-700 dark:bg-white/10 dark:text-muted-foreground',
                              )}
                            >
                              {option.id}
                            </span>
                            <span className="text-sm font-medium leading-normal text-foreground">
                              {option.text}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    {/* Botões Próxima / Anterior */}
                    <div className="flex items-center justify-between pt-4 border-t border-violet-100 dark:border-violet-900/40">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentQuestionIndex === 0}
                        onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
                        className="rounded-full text-xs font-bold border-violet-200"
                      >
                        <ChevronLeft className="mr-1 h-4 w-4" /> Anterior
                      </Button>

                      {currentQuestionIndex < questions.length - 1 ? (
                        <Button
                          size="sm"
                          onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                          className="gradient-button rounded-full px-5 text-xs font-bold"
                        >
                          Próxima <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={submitting}
                          onClick={handleSubmitQuiz}
                          className="gradient-button rounded-full px-6 text-xs font-black shadow-md"
                        >
                          Concluir e Ver Nota
                        </Button>
                      )}
                    </div>
                  </Surface>
                )}
              </div>
            ) : (
              /* Gabarito Comentado Completo (Exibido após submissão) */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-black text-foreground flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-violet-600" />
                    Gabarito Comentado e Correção Questão a Questão
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExitQuiz}
                    className="rounded-full text-xs font-bold border-violet-200"
                  >
                    Voltar aos Simulados
                  </Button>
                </div>

                <div className="space-y-4">
                  {result.feedback.map((item, index) => {
                    const originalQ = questions.find((q) => q.id === item.question_id)
                    return (
                      <Surface
                        key={item.question_id}
                        className={cn(
                          'p-6 space-y-4 border transition',
                          item.is_correct
                            ? 'border-emerald-200 bg-emerald-500/[0.03] dark:border-emerald-900/40'
                            : 'border-red-200 bg-red-500/[0.03] dark:border-red-900/40',
                        )}
                      >
                        <div className="flex items-start justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
                          <span className="text-xs font-black uppercase text-muted-foreground">
                            Questão {index + 1}
                          </span>
                          {item.is_correct ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Acertou (+
                              {activeQuiz.xp_per_question || 10} XP)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-black text-red-800 dark:bg-red-950 dark:text-red-300">
                              <XCircle className="h-3.5 w-3.5" /> Errou
                            </span>
                          )}
                        </div>

                        <p className="text-base font-bold text-foreground">{item.statement}</p>

                        {/* Lista de alternativas destacando a correta e a escolhida */}
                        {originalQ && (
                          <div className="space-y-2">
                            {originalQ.options.map((opt) => {
                              const isCorrectOption = opt.id === item.correct_option
                              const wasChosenByUser = opt.id === item.chosen_option

                              let borderBgClass =
                                'border-violet-100 bg-white/60 dark:border-white/5 dark:bg-white/[0.02]'
                              if (isCorrectOption) {
                                borderBgClass =
                                  'border-emerald-400 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/40 font-bold'
                              } else if (wasChosenByUser && !item.is_correct) {
                                borderBgClass =
                                  'border-red-300 bg-red-50/80 dark:border-red-900 dark:bg-red-950/40 line-through opacity-85'
                              }

                              return (
                                <div
                                  key={opt.id}
                                  className={cn(
                                    'flex items-center justify-between rounded-xl border p-3 text-xs',
                                    borderBgClass,
                                  )}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-100 text-[10px] font-black uppercase dark:bg-white/10">
                                      {opt.id}
                                    </span>
                                    <span>{opt.text}</span>
                                  </div>
                                  <div className="shrink-0">
                                    {isCorrectOption && (
                                      <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300">
                                        ✓ Gabarito Correto
                                      </span>
                                    )}
                                    {wasChosenByUser && !isCorrectOption && (
                                      <span className="text-[11px] font-black text-red-600 dark:text-red-400">
                                        Sua Resposta
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}

                        {/* Explicação pedagógica */}
                        {item.explanation && (
                          <div className="mt-3 rounded-2xl bg-violet-50/80 p-4 dark:bg-white/5 border border-violet-100 dark:border-white/5 space-y-1">
                            <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                              <HelpCircle className="h-3.5 w-3.5" /> Explicação do Professor:
                            </span>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {item.explanation}
                            </p>
                          </div>
                        )}
                      </Surface>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Modo Listagem de Simulados e Histórico */
          <div className="space-y-6">
            <PageHeader
              eyebrow="COMUNIDADE MUDARCURSO · PLANNER 360"
              title="Simulado e Quiz de Conhecimento"
              description="Teste sua prontidão por disciplina ou Geral, compare seu percentual com a média da comunidade e dispute o pódio semanal."
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => navigate('/comunidade/ranking')}
                    className="rounded-full text-xs font-bold border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-900 dark:text-pink-300"
                  >
                    <Trophy className="mr-1.5 h-3.5 w-3.5 text-pink-500" />
                    Ranking de Simulados
                  </Button>
                  <span className="soft-badge">
                    <Zap className="mr-1 h-3.5 w-3.5 text-pink-600" />
                    +10 XP por acerto
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setShowImportQuizModal(true)}
                    className="rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-900 dark:text-violet-300"
                  >
                    <Upload className="mr-1.5 h-3.5 w-3.5 text-violet-500" />
                    Importar Resultados
                  </Button>
                </div>
              }
            />

            {/* Abas Superiores: Simulados Ativos vs. Histórico de Desafios */}
            <div className="flex items-center gap-2 border-b border-violet-100 pb-2 dark:border-violet-900/40">
              <button
                onClick={() => setActiveTab('simulados')}
                className={cn(
                  'flex items-center gap-2 rounded-full px-5 py-2 text-xs font-black transition',
                  activeTab === 'simulados'
                    ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm'
                    : 'bg-card text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 border border-violet-100 dark:border-white/5',
                )}
              >
                <Zap className="h-3.5 w-3.5" />
                Simulados & Desafio Ativo
              </button>

              <button
                onClick={() => setActiveTab('historico')}
                className={cn(
                  'flex items-center gap-2 rounded-full px-5 py-2 text-xs font-black transition relative',
                  activeTab === 'historico'
                    ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-sm'
                    : 'bg-card text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5 border border-violet-100 dark:border-white/5',
                )}
              >
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                Histórico de Desafios Passados
                {pastChallenges.length > 0 && (
                  <span className="rounded-full bg-pink-100 px-1.5 py-0.2 text-[10px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                    {pastChallenges.length}
                  </span>
                )}
              </button>
            </div>

            {/* Conteúdo da Aba Histórico de Desafios */}
            {activeTab === 'historico' ? (
              <PastChallengesHistory
                challenges={pastChallenges}
                onSelectQuiz={(quiz) => {
                  void handleStartQuiz(quiz)
                }}
              />
            ) : (
              <>
                {/* Destaque do Ranking Semanal de Simulados */}
                {weeklyRanking.length > 0 && (
                  <Surface className="overflow-hidden p-4 sm:p-5 border border-pink-200/80 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/5 dark:border-pink-900/40">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 to-violet-600 text-white shadow-md">
                          <Trophy className="h-6 w-6" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-pink-100 px-2 py-0.2 text-[10px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                              Ranking da Semana
                            </span>
                            <span className="text-xs text-muted-foreground font-bold">
                              Mais acertos nos últimos 7 dias
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                            {weeklyRanking.slice(0, 3).map((lead, i) => (
                              <span
                                key={lead.userId}
                                className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-0.5 border border-violet-100 font-bold dark:border-white/10"
                              >
                                <span>{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                                <strong className="text-foreground">
                                  {lead.name.split(' ')[0]}
                                </strong>
                                <span className="text-pink-600 dark:text-pink-400 font-black">
                                  {lead.totalCorrect} acertos
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/comunidade/ranking')}
                        className="rounded-full text-xs font-black border-pink-300 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300 shrink-0"
                      >
                        Ver Classificação Completa →
                      </Button>
                    </div>
                  </Surface>
                )}

                {/* CARD DE DESTAQUE: DESAFIO DA SEMANA (ativo por tempo limitado) */}
                {activeWeeklyChallenge && (
                  <Surface className="relative overflow-hidden p-5 sm:p-6 border-2 border-amber-300 bg-gradient-to-br from-amber-500/15 via-pink-500/10 to-violet-500/10 shadow-lg dark:border-amber-500/40">
                    <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                      <div className="flex items-start gap-3.5">
                        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-pink-500 text-white shadow-md">
                          <Flame className="h-7 w-7 animate-pulse" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-amber-500 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
                              <Flame className="h-3 w-3 fill-current" /> Desafio da Semana
                            </span>
                            <span className="rounded-full bg-violet-100 px-2 py-0.2 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                              {activeWeeklyChallenge.track}
                            </span>
                            {timeLeftStr && (
                              <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-black text-amber-700 shadow-xs border border-amber-200 dark:bg-card dark:text-amber-300 dark:border-amber-900 flex items-center gap-1">
                                <Clock className="h-3 w-3 animate-spin text-amber-500" />
                                Termina em {timeLeftStr}
                              </span>
                            )}
                          </div>

                          <h2 className="mt-1.5 text-lg sm:text-xl font-black text-foreground">
                            {activeWeeklyChallenge.title}
                          </h2>
                          <p className="mt-1 text-xs text-muted-foreground line-clamp-2 max-w-2xl">
                            {activeWeeklyChallenge.description ||
                              'Encare o simulado especial da semana! Garanta pontuação de XP máxima e bônus exclusivo completando dentro da janela de tempo.'}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-md bg-amber-100/90 text-amber-900 font-extrabold px-2.5 py-1 text-[11px] dark:bg-amber-950 dark:text-amber-200">
                              ⚡ +{activeWeeklyChallenge.challenge_bonus_xp || 50} XP de Bônus
                              Especial
                            </span>
                            <span className="text-[11px] text-muted-foreground font-medium">
                              ⏱ {activeWeeklyChallenge.duration_minutes || 20} min · 🎯 Nível{' '}
                              {activeWeeklyChallenge.difficulty || 'Intermediário'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-2 shrink-0">
                        {bestAttemptsMap.get(activeWeeklyChallenge.id) && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Você já concluiu:{' '}
                            {bestAttemptsMap.get(activeWeeklyChallenge.id)!.percentage}%
                          </span>
                        )}
                        <Button
                          size="default"
                          disabled={loadingQuestions}
                          onClick={() => handleStartQuiz(activeWeeklyChallenge)}
                          className="gradient-button rounded-full px-6 py-2.5 text-xs font-black shadow-md w-full sm:w-auto"
                        >
                          <Play className="mr-1.5 h-4 w-4" />
                          {bestAttemptsMap.get(activeWeeklyChallenge.id)
                            ? 'Repetir Desafio'
                            : 'Encarar o Desafio Agora'}
                        </Button>
                      </div>
                    </div>
                  </Surface>
                )}

                {/* Banner de Boas-vindas Gamificado */}
                <Surface className="overflow-hidden p-5 sm:p-6 bg-gradient-to-br from-violet-500/10 via-pink-500/5 to-transparent border-violet-100 dark:border-violet-900/40">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                        <Trophy className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="overline">TREINO FOCADO EM RESULTADOS</p>
                        <h2 className="text-xl font-black">
                          {attempts.length}{' '}
                          {attempts.length === 1 ? 'Simulado realizado' : 'Simulados realizados'}
                        </h2>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-xs font-bold text-muted-foreground block">
                        Total de XP acumulado em simulados:{' '}
                        <strong className="text-violet-600 dark:text-violet-400">
                          +{attempts.reduce((sum, a) => sum + (a.xp_earned || 0), 0)} XP
                        </strong>
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        1ª tentativa: 100% de XP · Revisões de fixação: 25% de XP
                      </span>
                    </div>
                  </div>
                </Surface>

                {/* Filtro por Trilha */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    onClick={() => setSelectedTrack('todas')}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-black transition whitespace-nowrap',
                      selectedTrack === 'todas'
                        ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-xs'
                        : 'border border-violet-100 bg-white/70 text-muted-foreground hover:bg-violet-50 dark:border-violet-900 dark:bg-white/5',
                    )}
                  >
                    Todas as Disciplinas ({quizzes.length})
                  </button>
                  {tracks.map((t) => {
                    const count = quizzes.filter((q) => q.track === t).length
                    const active = selectedTrack === t
                    return (
                      <button
                        key={t}
                        onClick={() => setSelectedTrack(t)}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-black transition whitespace-nowrap',
                          active
                            ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-xs'
                            : 'border border-violet-100 bg-white/70 text-muted-foreground hover:bg-violet-50 dark:border-violet-900 dark:bg-white/5',
                        )}
                      >
                        <span>{trackMeta[t]?.emoji}</span>
                        <span>{t}</span>
                        <span className="opacity-70 text-[10px]">({count})</span>
                      </button>
                    )
                  })}
                </div>

                {/* Grade de Simulados Disponíveis */}
                {filteredQuizzes.length === 0 ? (
                  <EmptyState
                    icon={<BookOpen />}
                    title="Nenhum simulado disponível nesta trilha"
                    description="Selecione outra disciplina ou volte mais tarde para novos testes."
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredQuizzes.map((quiz) => {
                      const meta = trackMeta[quiz.track] || {
                        emoji: '📖',
                        color: 'bg-violet-100 text-violet-700',
                      }
                      const bestAttempt = bestAttemptsMap.get(quiz.id)

                      return (
                        <Surface
                          key={quiz.id}
                          className={cn(
                            'overflow-hidden p-5 flex flex-col justify-between border-violet-100/80 transition hover:border-violet-300 dark:border-white/5 dark:hover:border-violet-700 shadow-sm relative',
                            quiz.is_weekly_challenge &&
                              'border-amber-300 shadow-md ring-1 ring-amber-400/30',
                          )}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 border-b border-violet-100 pb-3 dark:border-violet-900/40">
                              <div className="flex items-center gap-2">
                                <span className="text-2xl">{meta.emoji}</span>
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={cn(
                                        'rounded-full px-2 py-0.5 text-[10px] font-black uppercase',
                                        meta.color,
                                      )}
                                    >
                                      {quiz.track}
                                    </span>
                                    {quiz.is_weekly_challenge && (
                                      <span className="rounded-full bg-gradient-to-r from-amber-500 to-pink-500 text-white px-2 py-0.5 text-[9px] font-black uppercase flex items-center gap-0.5">
                                        <Flame className="h-2.5 w-2.5 fill-current" /> Desafio
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="text-base font-black text-foreground mt-0.5">
                                    {quiz.title}
                                  </h3>
                                </div>
                              </div>
                              {bestAttempt && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  <CheckCircle2 className="h-3 w-3" /> Recorde:{' '}
                                  {bestAttempt.percentage}%
                                </span>
                              )}
                            </div>

                            <p className="mt-3 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                              {quiz.description}
                            </p>

                            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-violet-500" />
                                {quiz.duration_minutes || 20} min
                              </span>
                              <span className="flex items-center gap-1">
                                <Zap className="h-3.5 w-3.5 text-pink-500" />+
                                {quiz.xp_per_question || 10} XP / acerto
                              </span>
                              {quiz.difficulty && (
                                <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-600 dark:bg-white/5 dark:text-violet-300">
                                  Nível {quiz.difficulty}
                                </span>
                              )}
                            </div>

                            {/* Comparação com Média da Comunidade no card do simulado */}
                            {communityStatsMap.has(quiz.id) && (
                              <div className="mt-3">
                                <QuizPerformanceComparison
                                  userPercentage={bestAttempt ? bestAttempt.percentage : null}
                                  communityAveragePercentage={
                                    communityStatsMap.get(quiz.id)?.averagePercentage || 0
                                  }
                                  totalAttempts={communityStatsMap.get(quiz.id)?.totalAttempts || 0}
                                  compact
                                />
                              </div>
                            )}
                          </div>

                          <div className="mt-5 pt-3 border-t border-violet-100 dark:border-violet-900/40 flex items-center justify-between">
                            {bestAttempt ? (
                              <span className="text-[11px] font-bold text-muted-foreground">
                                {bestAttempt.score}/{bestAttempt.total_questions} acertos na melhor
                                tentativa
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold text-pink-600 dark:text-pink-400">
                                Ainda não realizado
                              </span>
                            )}

                            <Button
                              size="sm"
                              disabled={loadingQuestions}
                              onClick={() => handleStartQuiz(quiz)}
                              className="gradient-button rounded-full px-4 text-xs font-black shadow-sm"
                            >
                              <Play className="mr-1.5 h-3.5 w-3.5" />
                              {bestAttempt ? 'Refazer Simulado' : 'Iniciar Simulado'}
                            </Button>
                          </div>
                        </Surface>
                      )
                    })}
                  </div>
                )}

                {/* Histórico Recente de Tentativas do Usuário */}
                {attempts.length > 0 && (
                  <Surface className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-2 border-b border-violet-100 pb-3 dark:border-violet-900/40">
                      <History className="h-5 w-5 text-violet-600" />
                      <h3 className="text-base font-black text-foreground">
                        Seu Histórico Recente de Tentativas
                      </h3>
                    </div>

                    <div className="divide-y divide-violet-100 dark:divide-violet-900/30">
                      {attempts.slice(0, 5).map((att) => {
                        const quizInfo = att.expand?.quiz || quizzes.find((q) => q.id === att.quiz)
                        const dateStr = att.created
                          ? new Date(att.created).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''

                        return (
                          <div
                            key={att.id}
                            className="py-3 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={cn(
                                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-black text-xs',
                                  att.percentage >= 70
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                                )}
                              >
                                {att.percentage}%
                              </span>
                              <div>
                                <strong className="block text-foreground text-xs font-bold">
                                  {quizInfo?.title || 'Simulado de Trilha'}
                                </strong>
                                <span className="text-[11px] text-muted-foreground">
                                  {dateStr} · {att.score}/{att.total_questions} acertos ·{' '}
                                  {att.is_first_attempt ? '1ª tentativa' : 'Revisão'}
                                </span>
                              </div>
                            </div>

                            <span className="font-black text-violet-600 dark:text-violet-400 shrink-0">
                              +{att.xp_earned} XP
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </Surface>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <ImportQuizModal
        open={showImportQuizModal}
        onClose={() => setShowImportQuizModal(false)}
        onImportComplete={() => {
          void loadQuizzesAndAttempts()
        }}
      />
    </>
  )
}
