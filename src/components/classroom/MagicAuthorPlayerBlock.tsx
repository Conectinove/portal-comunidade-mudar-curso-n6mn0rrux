import React, { useState, useEffect } from 'react'
import {
  BarChart2,
  AlertCircle,
  Info,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  FileCheck,
  Sparkles,
  Send,
  Loader2,
  Check,
  ExternalLink,
  Code2,
  Layers,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { MagicAuthorBlock } from '@/types/community'
import {
  getPollVote,
  listPollVotes,
  submitPollVote,
  getLessonSubmission,
  submitLessonAssignment,
} from '@/services/community'
import { useAuth } from '@/contexts/AuthContext'

interface MagicAuthorPlayerBlockProps {
  block: MagicAuthorBlock
  courseSlug?: string
  moduleId?: string
  lessonId?: string
}

export function MagicAuthorPlayerBlock({
  block,
  courseSlug = 'domine-informatica',
  moduleId,
  lessonId,
}: MagicAuthorPlayerBlockProps) {
  const { user } = useAuth()

  // ==========================================================================
  // 1. ENQUETE (POLL)
  // ==========================================================================
  const [selectedPollOption, setSelectedPollOption] = useState<string | null>(null)
  const [pollVotesList, setPollVotesList] = useState<Array<{ option_id: string }>>([])
  const [hasVoted, setHasVoted] = useState(false)
  const [isVoting, setIsVoting] = useState(false)

  useEffect(() => {
    if (block.type !== 'poll') return
    let isMounted = true

    const loadPollData = async () => {
      try {
        const [userVote, allVotes] = await Promise.all([
          getPollVote(block.id, user?.id),
          listPollVotes(block.id),
        ])
        if (!isMounted) return
        if (userVote) {
          setSelectedPollOption(userVote.option_id)
          setHasVoted(true)
        }
        setPollVotesList(allVotes)
      } catch (err) {
        console.warn('Erro ao carregar dados da enquete:', err)
      }
    }

    void loadPollData()
    return () => {
      isMounted = false
    }
  }, [block.id, block.type, user?.id])

  const handleVote = async (optId: string, optText: string) => {
    if (!user) {
      toast.warning('Faça login para votar na enquete.')
      return
    }
    setIsVoting(true)
    try {
      await submitPollVote({
        poll_id: block.id,
        option_id: optId,
        option_text: optText,
        course_slug: courseSlug,
        module_id: moduleId,
      })
      setSelectedPollOption(optId)
      setHasVoted(true)
      const refreshed = await listPollVotes(block.id)
      setPollVotesList(refreshed)
      toast.success('Seu voto foi registrado com sucesso!')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar voto.')
    } finally {
      setIsVoting(false)
    }
  }

  // ==========================================================================
  // 2. QUIZ DA AULA (QUIZ INTERATIVO COM FEEDBACK E XP)
  // ==========================================================================
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizScore, setQuizScore] = useState<{ correct: number; total: number } | null>(null)

  const handleSelectQuizOption = (qId: string, optId: string) => {
    if (quizSubmitted) return
    setQuizAnswers((prev) => ({ ...prev, [qId]: optId }))
  }

  const handleGradeQuiz = () => {
    const questions = block.quizQuestions || []
    if (questions.length === 0) return

    let correctCount = 0
    questions.forEach((q) => {
      if (
        quizAnswers[q.id] &&
        quizAnswers[q.id].toLowerCase() === (q.correct_option || '').toLowerCase()
      ) {
        correctCount++
      }
    })

    setQuizScore({ correct: correctCount, total: questions.length })
    setQuizSubmitted(true)

    if (correctCount === questions.length) {
      toast.success(`Parabéns! Você gabaritou o quiz e ganhou +${block.quizXpReward || 20} XP!`)
    } else {
      toast.info(
        `Você acertou ${correctCount} de ${questions.length} questões. Confira o gabarito!`,
      )
    }
  }

  // ==========================================================================
  // 3. TAREFA / ENTREGA (ASSIGNMENT)
  // ==========================================================================
  const [submissionText, setSubmissionText] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')
  const [isSubmittingTask, setIsSubmittingTask] = useState(false)
  const [taskSubmittedRecord, setTaskSubmittedRecord] = useState<{
    id: string
    status?: string
    updated: string
  } | null>(null)

  useEffect(() => {
    if (block.type !== 'assignment') return
    let isMounted = true

    const loadSubmission = async () => {
      try {
        const sub = await getLessonSubmission(block.id, user?.id)
        if (!isMounted) return
        if (sub) {
          setSubmissionText(sub.submission_text || '')
          setAttachmentUrl(sub.attachment_url || '')
          setTaskSubmittedRecord({
            id: sub.id,
            status: sub.status,
            updated: sub.updated,
          })
        }
      } catch (err) {
        console.warn('Erro ao carregar entrega do aluno:', err)
      }
    }

    void loadSubmission()
    return () => {
      isMounted = false
    }
  }, [block.id, block.type, user?.id])

  const handleSendAssignment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.warning('Faça login para enviar sua tarefa.')
      return
    }
    if (!submissionText.trim()) {
      toast.warning('Digite a sua resposta antes de enviar.')
      return
    }

    setIsSubmittingTask(true)
    try {
      const rec = await submitLessonAssignment({
        assignment_id: block.id,
        submission_text: submissionText,
        attachment_url: attachmentUrl.trim() || undefined,
        course_slug: courseSlug,
        module_id: moduleId,
        lesson_id: lessonId,
      })
      setTaskSubmittedRecord({
        id: rec.id,
        status: rec.status,
        updated: rec.updated,
      })
      toast.success('Tarefa enviada com sucesso!')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao enviar tarefa.')
    } finally {
      setIsSubmittingTask(false)
    }
  }

  // ==========================================================================
  // RENDERIZAÇÃO CONDICIONAL POR TIPO DE BLOCO
  // ==========================================================================

  // 1. ENQUETE
  if (block.type === 'poll') {
    const totalVotes = pollVotesList.length
    const options = block.pollOptions || []

    return (
      <div className="my-5 rounded-2xl border border-violet-200 dark:border-violet-800/60 bg-gradient-to-br from-violet-50/70 via-white to-purple-50/40 dark:from-violet-950/30 dark:via-slate-900/40 dark:to-slate-950 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-violet-600/10 text-violet-600 dark:text-violet-400">
              <BarChart2 className="h-4 w-4" />
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-violet-900 dark:text-violet-300">
              Enquete Interativa
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {totalVotes} {totalVotes === 1 ? 'voto registrado' : 'votos registrados'}
          </span>
        </div>

        <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
          {block.pollQuestion || 'Pergunta da enquete'}
        </p>

        <div className="space-y-2">
          {options.map((opt, idx) => {
            const isSelected = selectedPollOption === opt.id
            const votesForOption = pollVotesList.filter((v) => v.option_id === opt.id).length
            const percentage = totalVotes > 0 ? Math.round((votesForOption / totalVotes) * 100) : 0

            return (
              <button
                key={opt.id || idx}
                type="button"
                disabled={isVoting}
                onClick={() => handleVote(opt.id, opt.text)}
                className={cn(
                  'w-full text-left p-3 rounded-xl border text-xs sm:text-sm transition-all relative overflow-hidden group',
                  isSelected
                    ? 'border-violet-600 bg-violet-600/10 text-violet-950 dark:text-violet-200 font-bold shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-violet-300 dark:hover:border-violet-700 text-slate-800 dark:text-slate-200',
                )}
              >
                {/* Barra de progresso percentual se o usuário já votou */}
                {hasVoted && (
                  <div
                    className="absolute inset-y-0 left-0 bg-violet-500/15 dark:bg-violet-500/25 transition-all duration-500 pointer-events-none"
                    style={{ width: `${percentage}%` }}
                  />
                )}

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 border transition-all',
                        isSelected
                          ? 'border-violet-600 bg-violet-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-500 group-hover:border-violet-400',
                      )}
                    >
                      {isSelected ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    <span>{opt.text}</span>
                  </div>

                  {hasVoted && (
                    <span className="text-xs font-black text-violet-700 dark:text-violet-400 shrink-0">
                      {percentage}% ({votesForOption})
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {hasVoted && (
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold pt-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Seu voto está registrado. Você pode alterar sua opção a qualquer momento.
          </p>
        )}
      </div>
    )
  }

  // 2. AVISO / DESTAQUE (CALLOUT)
  if (block.type === 'callout') {
    const isWarning = block.calloutVariant === 'warning'
    const isSuccess = block.calloutVariant === 'success'

    return (
      <div
        className={cn(
          'my-5 rounded-2xl border p-4 sm:p-5 shadow-xs transition-all flex items-start gap-3.5',
          isWarning
            ? 'border-amber-300 bg-amber-50/80 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200'
            : isSuccess
              ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/30 dark:text-emerald-200'
              : 'border-sky-300 bg-sky-50/80 text-sky-950 dark:border-sky-700/60 dark:bg-sky-950/30 dark:text-sky-200',
        )}
      >
        <div className="shrink-0 mt-0.5">
          {isWarning ? (
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          ) : isSuccess ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Info className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          )}
        </div>

        <div className="space-y-1 flex-1 min-w-0">
          {block.calloutTitle && (
            <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider">
              {block.calloutTitle}
            </h4>
          )}
          {block.calloutText && (
            <p className="text-xs sm:text-sm leading-relaxed opacity-95 whitespace-pre-line font-medium">
              {block.calloutText}
            </p>
          )}
        </div>
      </div>
    )
  }

  // 3. BOTÃO / CTA
  if (block.type === 'cta') {
    return (
      <div className="my-6 p-4 rounded-2xl border border-violet-200 dark:border-violet-800/40 bg-gradient-to-r from-violet-50/50 via-white to-pink-50/40 dark:from-violet-950/20 dark:via-slate-900/30 dark:to-pink-950/20 flex flex-col items-center justify-center text-center space-y-2">
        <a
          href={block.ctaUrl || '#'}
          target={block.ctaUrl?.startsWith('http') ? '_blank' : '_self'}
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs sm:text-sm shadow-md shadow-pink-500/20 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <span>{block.ctaLabel || 'Acessar Conteúdo'}</span>
          <ArrowRight className="h-4 w-4" />
        </a>

        {block.ctaDescription && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md">
            {block.ctaDescription}
          </p>
        )}
      </div>
    )
  }

  // 4. QUIZ DA AULA
  if (block.type === 'quiz') {
    const questions = block.quizQuestions || []

    return (
      <div className="my-6 rounded-2xl border border-violet-300 dark:border-violet-800/70 bg-gradient-to-br from-purple-50/70 via-white to-violet-50/50 dark:from-purple-950/30 dark:via-slate-900/50 dark:to-slate-950 p-5 shadow-sm space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-violet-200 dark:border-violet-900/40">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-pink-500/10 text-pink-600 dark:text-pink-400">
              <HelpCircle className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {block.quizTitle || 'Quiz de Fixação da Aula'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {questions.length} {questions.length === 1 ? 'questão' : 'questões'} avaliativas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-800/60">
            <Sparkles className="h-3.5 w-3.5" />
            <span>+{block.quizXpReward || 20} XP</span>
          </div>
        </div>

        {/* Questões */}
        <div className="space-y-5">
          {questions.map((q, qIdx) => {
            const userChoice = quizAnswers[q.id]
            const isCorrect =
              userChoice && userChoice.toLowerCase() === q.correct_option.toLowerCase()

            return (
              <div
                key={q.id || qIdx}
                className="space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70"
              >
                <div className="flex items-start gap-2">
                  <span className="text-xs font-black text-pink-600 dark:text-pink-400 uppercase shrink-0 mt-0.5">
                    #{qIdx + 1}
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {q.statement}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {(q.options || []).map((opt) => {
                    const isSelected = userChoice === opt.id
                    const isGabarito =
                      quizSubmitted && opt.id.toLowerCase() === q.correct_option.toLowerCase()
                    const isWrongSelection = quizSubmitted && isSelected && !isGabarito

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => handleSelectQuizOption(q.id, opt.id)}
                        className={cn(
                          'p-2.5 rounded-xl border text-xs text-left transition-all flex items-center gap-2',
                          isGabarito
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold'
                            : isWrongSelection
                              ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-bold'
                              : isSelected
                                ? 'border-violet-600 bg-violet-600/10 text-violet-950 dark:text-violet-200 font-bold'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-violet-300 dark:hover:border-violet-700 text-slate-800 dark:text-slate-200',
                        )}
                      >
                        <span
                          className={cn(
                            'w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] shrink-0 uppercase',
                            isGabarito
                              ? 'bg-emerald-600 text-white'
                              : isWrongSelection
                                ? 'bg-rose-600 text-white'
                                : isSelected
                                  ? 'bg-violet-600 text-white'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
                          )}
                        >
                          {opt.id}
                        </span>
                        <span className="flex-1">{opt.text}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Explicação após envio */}
                {quizSubmitted && q.explanation && (
                  <div
                    className={cn(
                      'p-2.5 rounded-lg text-xs leading-relaxed mt-2',
                      isCorrect
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                        : 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40',
                    )}
                  >
                    <span className="font-bold block">Gabarito comentado:</span>
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Botão de Enviar ou Resultado */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-violet-200 dark:border-violet-900/40">
          {quizScore ? (
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>
                Resultado: Acertou {quizScore.correct} de {quizScore.total} questões (
                {Math.round((quizScore.correct / quizScore.total) * 100)}%)
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Selecione as alternativas e clique em Concluir Prova.
            </span>
          )}

          {!quizSubmitted ? (
            <Button
              type="button"
              onClick={handleGradeQuiz}
              disabled={Object.keys(quizAnswers).length === 0}
              className="h-8 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-xs"
            >
              Concluir Quiz & Conferir Respostas
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQuizAnswers({})
                setQuizSubmitted(false)
                setQuizScore(null)
              }}
              className="h-7 text-xs font-bold rounded-lg border-slate-300 dark:border-slate-700"
            >
              Tentar Novamente
            </Button>
          )}
        </div>
      </div>
    )
  }

  // 5. TAREFA / ENTREGA (ASSIGNMENT)
  if (block.type === 'assignment') {
    return (
      <div className="my-6 rounded-2xl border border-emerald-300 dark:border-emerald-800/70 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50 dark:from-emerald-950/30 dark:via-slate-900/50 dark:to-slate-950 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-emerald-200 dark:border-emerald-900/40">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-600/10 text-emerald-600 dark:text-emerald-400">
              <FileCheck className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {block.assignmentTitle || 'Entrega Prática do Aluno'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Atividade prática com acompanhamento pedagógico
              </p>
            </div>
          </div>

          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-300 dark:border-emerald-800/60">
            Até {block.assignmentMaxScore || 100} pts
          </span>
        </div>

        {block.assignmentInstructions && (
          <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
            <span className="font-bold text-emerald-900 dark:text-emerald-300 block mb-1">
              Orientações do Exercício:
            </span>
            {block.assignmentInstructions}
          </div>
        )}

        <form onSubmit={handleSendAssignment} className="space-y-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              Sua Resposta / Resumo da Prática:
            </label>
            <Textarea
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
              placeholder={
                block.assignmentPlaceholder ||
                'Descreva como você executou a tarefa e os resultados obtidos...'
              }
              rows={3}
              className="w-full text-xs bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl focus:border-emerald-500 resize-y"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Link do Arquivo (Google Drive, OneDrive ou GitHub):</span>
              <span className="text-[10px] text-slate-400">Opcional</span>
            </label>
            <Input
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="h-8 text-xs bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-xl focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            {taskSubmittedRecord ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Entrega enviada com sucesso!
              </span>
            ) : (
              <span className="text-[10px] text-slate-400">
                Você poderá atualizar sua resposta a qualquer momento.
              </span>
            )}

            <Button
              type="submit"
              disabled={isSubmittingTask || !submissionText.trim()}
              className="h-8 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs gap-1.5"
            >
              {isSubmittingTask ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  <Send className="h-3 w-3" />
                  <span>{taskSubmittedRecord ? 'Atualizar Entrega' : 'Enviar Tarefa'}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    )
  }

  // 6. CONTEÚDO EMBED (CAPTURA 2)
  if (block.type === 'embed') {
    const embedSrc = block.embedUrl || block.url
    if (!embedSrc) return null

    return (
      <div className="my-6 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm space-y-2">
        {block.title && (
          <div className="px-4 pt-3 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <Code2 className="h-3.5 w-3.5 text-violet-500" />
            <span>{block.title}</span>
          </div>
        )}
        <div
          className="w-full relative"
          style={{ height: block.embedHeight || '400px', minHeight: '260px' }}
        >
          <iframe
            src={embedSrc}
            title={block.title || 'Conteúdo Integrado'}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    )
  }

  // 7. CARROSSEL DE IMAGENS E SLIDES (CAPTURA 3)
  if (block.type === 'carousel') {
    return <CarouselPlayerItem block={block} />
  }

  // 8. MAGICVIDEO APRESENTAÇÃO COM AVATAR E SLIDES (CAPTURA 1)
  if (block.type === 'magicvideo') {
    return <MagicVideoPlayerItem block={block} />
  }

  return null
}

/**
 * Subcomponente de Player de Carrossel para o Aluno (suporta full_overlay e centered_bottom)
 */
function CarouselPlayerItem({ block }: { block: MagicAuthorBlock }) {
  const slides = block.carouselSlides || []
  const [currentIndex, setCurrentIndex] = useState(0)

  if (slides.length === 0) return null

  const currentSlide = slides[currentIndex] || slides[0]
  const isFullOverlay = (block.carouselStyle || 'full_overlay') === 'full_overlay'

  return (
    <div className="my-6 rounded-2xl overflow-hidden border border-violet-200 dark:border-violet-800/60 bg-slate-950 shadow-md">
      {isFullOverlay ? (
        <div className="relative aspect-video w-full flex flex-col justify-end p-5 sm:p-7">
          <img
            src={currentSlide.imageUrl}
            alt={currentSlide.caption || 'Slide'}
            className="absolute inset-0 w-full h-full object-cover brightness-60"
          />
          <div className="relative z-10 space-y-2 max-w-xl">
            {currentSlide.caption && (
              <span className="text-[11px] font-black uppercase tracking-wider text-pink-300 bg-black/60 px-2.5 py-1 rounded-md backdrop-blur-xs">
                {currentSlide.caption}
              </span>
            )}
            {currentSlide.text && (
              <p className="text-sm sm:text-base font-bold text-white drop-shadow-md leading-relaxed">
                {currentSlide.text}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="p-5 sm:p-6 space-y-4 text-center">
          <div className="aspect-video w-full max-w-xl mx-auto rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
            <img
              src={currentSlide.imageUrl}
              alt={currentSlide.caption || 'Slide'}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1 max-w-xl mx-auto">
            {currentSlide.caption && (
              <h4 className="text-sm font-bold text-white">{currentSlide.caption}</h4>
            )}
            {currentSlide.text && (
              <p className="text-xs text-slate-300 leading-relaxed">{currentSlide.text}</p>
            )}
          </div>
        </div>
      )}

      {/* Controles de Navegação */}
      <div className="p-3 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          className="h-8 px-3 text-slate-300 hover:text-white rounded-lg text-xs font-bold gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Anterior</span>
        </Button>

        <div className="flex items-center gap-1.5">
          {slides.map((_, dot) => (
            <button
              key={dot}
              type="button"
              onClick={() => setCurrentIndex(dot)}
              className={cn(
                'h-2 rounded-full transition-all',
                currentIndex === dot ? 'w-5 bg-pink-500' : 'w-2 bg-slate-700',
              )}
            />
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={currentIndex >= slides.length - 1}
          onClick={() => setCurrentIndex((i) => Math.min(slides.length - 1, i + 1))}
          className="h-8 px-3 text-slate-300 hover:text-white rounded-lg text-xs font-bold gap-1"
        >
          <span>Próximo</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

/**
 * Subcomponente de Player MagicVideo para o Aluno (Slides sincronizados + Narração TTS com avatar)
 */
function MagicVideoPlayerItem({ block }: { block: MagicAuthorBlock }) {
  const slides = block.magicVideoSlides || []
  const avatar = block.magicVideoAvatar
  const [slideIdx, setSlideIdx] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const handleTogglePlay = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.warning('Síntese vocal (TTS) não disponível no seu navegador.')
      return
    }

    if (isPlaying) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
      return
    }

    const textToSpeak = block.magicVideoScript?.trim()
    if (!textToSpeak) {
      toast.error('Este vídeo não possui roteiro para narração.')
      return
    }

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(textToSpeak)
    utterance.lang = 'pt-BR'
    utterance.rate = 1.05

    utterance.onstart = () => setIsPlaying(true)
    utterance.onend = () => setIsPlaying(false)
    utterance.onerror = () => setIsPlaying(false)

    window.speechSynthesis.speak(utterance)
  }

  const currentSlide = slides[slideIdx] || {
    title: block.title || block.magicVideoTitle || 'Apresentação Virtual',
    content: block.magicVideoScript || 'Acompanhe a apresentação desta videoaula.',
  }

  return (
    <div className="my-6 rounded-2xl overflow-hidden border border-fuchsia-800/60 bg-gradient-to-br from-slate-950 via-violet-950/40 to-slate-950 shadow-xl">
      <div className="p-4 sm:p-5 border-b border-violet-900/40 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white shadow-md">
            <Video className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white">
              {block.title || block.magicVideoTitle || 'Videoaula com Apresentador Virtual'}
            </h3>
            <p className="text-[11px] text-fuchsia-300">
              Apresentação didática narrada por {avatar?.name || 'Clarice Mendes'}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleTogglePlay}
          className="h-8 px-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 text-white text-xs font-bold gap-1.5 shadow-md"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              <span>Pausar</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Ouvir Aula</span>
            </>
          )}
        </Button>
      </div>

      {/* Área do Slide */}
      <div className="relative aspect-video w-full flex flex-col justify-between p-5 sm:p-6 bg-slate-950/90">
        <div className="flex items-center justify-between z-10">
          <span className="text-[10px] font-black uppercase tracking-wider text-pink-400 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800">
            Slide {slideIdx + 1} de {slides.length || 1}
          </span>
          <div className="flex items-center gap-1">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSlideIdx(i)}
                className={cn(
                  'w-2 h-2 rounded-full transition-all',
                  slideIdx === i ? 'w-4 bg-pink-500' : 'bg-slate-700',
                )}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2 max-w-lg z-10 py-3">
          <h4 className="text-base sm:text-xl font-black text-white">{currentSlide.title}</h4>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {currentSlide.content}
          </p>
        </div>

        {/* Avatar Sobreposto */}
        <div className="absolute right-4 bottom-4 z-10 flex items-center gap-2.5 bg-slate-900/90 border border-violet-700/60 p-2 rounded-2xl backdrop-blur-md shadow-lg">
          <img
            src={avatar?.avatarUrl || 'https://img.usecurling.com/ppl/medium?gender=female&seed=42'}
            alt={avatar?.name || 'Avatar'}
            className="w-11 h-11 rounded-xl object-cover border-2 border-fuchsia-500 shrink-0"
          />
          <div className="hidden sm:block text-left pr-1">
            <span className="text-[11px] font-bold text-white block">
              {avatar?.name || 'Clarice Mendes'}
            </span>
            <span className="text-[9px] text-fuchsia-300">Instrutor Virtual</span>
          </div>
        </div>

        {/* Controles de slide */}
        <div className="flex items-center gap-2 z-10 pt-2 border-t border-white/10">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            className="h-7 w-7 text-slate-300 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={slideIdx >= slides.length - 1}
            onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
            className="h-7 w-7 text-slate-300 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="text-[10px] text-slate-400 ml-auto">
            {isPlaying ? 'Narração em andamento...' : 'Use os botões para navegar entre os slides'}
          </span>
        </div>
      </div>
    </div>
  )
}
