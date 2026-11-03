// src/components/typing/LabQuickStartBlock.tsx
// Bloco "Início Rápido" funcional do Typing Lab CtLabs (flash cards, acordeom,
// abas, carrossel, checkpoint, avaliação de 4 perguntas e progresso persistido).

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  CheckCircle2,
} from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  QUICK_START_LESSONS,
  QUICK_START_QUESTIONS,
  QUICK_START_PASS_PCT,
  type LessonBlock,
} from './labQuickStartContent'
import { downloadQuickStartLessonPdf, downloadQuickStartAllPdf } from '@/lib/labQuickStartPdf'

const FLASHCARD_KEY_HINT = 'Espaço ou Enter vira o card'

function FlashCard({ front, back, image }: { front: string; back: string; image?: string }) {
  const [flipped, setFlipped] = useState(false)
  const flip = useCallback(() => setFlipped((v) => !v), [])
  return (
    <button
      type="button"
      onClick={flip}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          flip()
        }
      }}
      aria-pressed={flipped}
      title={FLASHCARD_KEY_HINT}
      className="group relative block h-36 w-full max-w-xs cursor-pointer overflow-hidden rounded-xl border border-purple-200 bg-white text-left shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-purple-400 focus-visible:outline-none"
    >
      <div
        className={cn(
          'flex h-full flex-col justify-center p-4 transition-transform duration-300',
          flipped && 'scale-x-[-1] opacity-0',
        )}
      >
        {image && (
          <img
            src={image}
            alt=""
            className="mb-2 h-16 w-full rounded-md object-cover"
            loading="lazy"
          />
        )}
        <span className="text-xs font-semibold tracking-wide text-purple-500 uppercase">
          Frente
        </span>
        <span className="mt-1 text-sm font-medium text-slate-800">{front}</span>
      </div>
      <div
        className={cn(
          'absolute inset-0 flex flex-col justify-center bg-purple-50 p-4 transition-transform duration-300',
          flipped ? 'scale-x-100 opacity-100' : 'scale-x-[-1] opacity-0',
        )}
      >
        <span className="text-xs font-semibold tracking-wide text-purple-500 uppercase">Verso</span>
        <span className="mt-1 text-sm text-slate-800">{back}</span>
      </div>
    </button>
  )
}

function CheckpointBlock({ block }: { block: Extract<LessonBlock, { type: 'checkpoint' }> }) {
  const [choice, setChoice] = useState<number | null>(null)
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
      <p className="text-xs font-semibold tracking-wide text-amber-700 uppercase">Checkpoint</p>
      <p className="mt-1 text-sm font-medium text-slate-800">{block.question}</p>
      <div className="mt-2 flex flex-col gap-2">
        {block.options.map((opt, i) => {
          const isCorrect = i === block.correct
          const chosen = choice === i
          const showState = choice !== null && (chosen || isCorrect)
          return (
            <button
              key={i}
              type="button"
              onClick={() => setChoice(i)}
              className={cn(
                'rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                showState && isCorrect && 'border-green-300 bg-green-100 text-green-900',
                showState && chosen && !isCorrect && 'border-red-300 bg-red-100 text-red-900',
                !showState &&
                  'border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50',
              )}
            >
              {opt}
            </button>
          )
        })}
      </div>
      {choice !== null && (
        <p className="mt-2 text-xs text-slate-600">
          <strong>Explicação:</strong> {block.explanation}
        </p>
      )}
    </div>
  )
}

function LessonBlockRenderer({ block }: { block: LessonBlock }) {
  const [tabIndex, setTabIndex] = useState(0)
  const [slideIndex, setSlideIndex] = useState(0)

  switch (block.type) {
    case 'text':
      return (
        <div>
          {block.title && <h4 className="text-sm font-semibold text-slate-800">{block.title}</h4>}
          <p className="text-sm leading-relaxed text-slate-600">{block.body}</p>
        </div>
      )
    case 'flashcards':
      return (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-800">{block.title}</h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {block.cards.map((c, i) => (
              <FlashCard key={i} front={c.front} back={c.back} image={c.image} />
            ))}
          </div>
        </div>
      )
    case 'accordion':
      return (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-800">{block.title}</h4>
          <Accordion type="single" collapsible>
            {block.items.map((item, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-sm font-medium text-slate-700">
                  {item.title}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-slate-600">{item.body}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )
    case 'tabs':
      return (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-800">{block.title}</h4>
          <div className="rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <div className="flex flex-wrap gap-1 border-b border-slate-100 p-1">
              {block.tabs.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setTabIndex(i)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    tabIndex === i
                      ? 'bg-purple-100 text-purple-800'
                      : 'text-slate-500 hover:bg-slate-100',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <p className="p-3 text-sm text-slate-600">{block.tabs[tabIndex]?.body}</p>
          </div>
        </div>
      )
    case 'carousel':
      return (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-800">{block.title}</h4>
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex">
              <button
                type="button"
                aria-label="Slide anterior"
                onClick={() =>
                  setSlideIndex((v) => (v - 1 + block.slides.length) % block.slides.length)
                }
                className="flex w-10 items-center justify-center text-slate-400 transition-colors hover:text-purple-600"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex-1 p-4 text-center">
                {block.slides[slideIndex]?.image && (
                  <img
                    src={block.slides[slideIndex].image}
                    alt=""
                    className="mx-auto mb-3 h-28 rounded-md object-cover"
                    loading="lazy"
                  />
                )}
                <p className="text-sm font-semibold text-slate-800">
                  {block.slides[slideIndex]?.title}
                </p>
                <p className="mt-1 text-sm text-slate-600">{block.slides[slideIndex]?.text}</p>
              </div>
              <button
                type="button"
                aria-label="Próximo slide"
                onClick={() => setSlideIndex((v) => (v + 1) % block.slides.length)}
                className="flex w-10 items-center justify-center text-slate-400 transition-colors hover:text-purple-600"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <div className="flex justify-center gap-1 pb-3">
              {block.slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Ir para o slide ${i + 1}`}
                  onClick={() => setSlideIndex(i)}
                  className={cn(
                    'h-1.5 w-6 rounded-full transition-colors',
                    i === slideIndex ? 'bg-purple-500' : 'bg-slate-200',
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      )
    case 'checkpoint':
      return <CheckpointBlock block={block} />
    default:
      return null
  }
}

export interface LabQuickStartBlockProps {
  completedLessons: string[]
  assessmentPassed: boolean
  loading: boolean
  syncState: 'idle' | 'saving' | 'saved' | 'error'
  onToggleLesson: (lessonId: string) => void
  onSubmitAssessment: (answers: number[]) => void
  onResetAssessment: () => void
  attemptNumber: number
  lastScore: { correct: number; total: number; pct: number } | null
}

export function LabQuickStartBlock({
  completedLessons,
  assessmentPassed,
  loading,
  syncState,
  onToggleLesson,
  onSubmitAssessment,
  onResetAssessment,
  attemptNumber,
  lastScore,
}: LabQuickStartBlockProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    QUICK_START_QUESTIONS.map(() => null),
  )
  const [showResult, setShowResult] = useState(false)
  const [activeLesson, setActiveLesson] = useState(0)
  const [keyNavIndex, setKeyNavIndex] = useState(0)

  const totalLessons = QUICK_START_LESSONS.length
  const completedCount = useMemo(
    () => QUICK_START_LESSONS.filter((l) => completedLessons.includes(l.id)).length,
    [completedLessons],
  )

  const score = useMemo(() => {
    let correct = 0
    QUICK_START_QUESTIONS.forEach((q, i) => {
      if (answers[i] === q.correct) correct += 1
    })
    const pct = Math.round((correct / QUICK_START_QUESTIONS.length) * 100)
    return { correct, total: QUICK_START_QUESTIONS.length, pct }
  }, [answers])

  const allAnswered = answers.every((a) => a !== null)
  const passed = score.pct >= QUICK_START_PASS_PCT

  const syncLabel =
    syncState === 'saving'
      ? 'Salvando...'
      : syncState === 'saved'
        ? 'Sincronizado'
        : syncState === 'error'
          ? 'Erro ao sincronizar'
          : 'Pronto para sincronizar'

  const handleSend = () => {
    const clean = answers.map((a) => (a === null ? -1 : a))
    setShowResult(true)
    onSubmitAssessment(clean)
  }

  const handleRetry = () => {
    setAnswers(QUICK_START_QUESTIONS.map(() => null))
    setShowResult(false)
    onResetAssessment()
  }

  // Atalhos de teclado: ↑/↓ navegam entre as respostas, Ctrl+Enter envia, R refaz.
  useEffect(() => {
    const flatIndex = Math.min(Math.max(0, keyNavIndex), QUICK_START_QUESTIONS.length * 4 - 1)
    const handler = (e: KeyboardEvent) => {
      if (showResult) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.ctrlKey) return
      const perQuestion = 4
      const q = Math.floor(flatIndex / perQuestion)
      const o = flatIndex % perQuestion
      if (e.key === 'ArrowUp') {
        setKeyNavIndex(Math.max(0, flatIndex - 1))
        setAnswers((prev) => prev.map((v, idx) => (idx === q ? o : v)))
        e.preventDefault()
      } else if (e.key === 'ArrowDown') {
        setKeyNavIndex(Math.min(QUICK_START_QUESTIONS.length * perQuestion - 1, flatIndex + 1))
        setAnswers((prev) => prev.map((v, idx) => (idx === q ? o : v)))
        e.preventDefault()
      } else if (e.key === 'Enter' && e.ctrlKey) {
        const complete = answers.every((a) => a !== null)
        if (complete) handleSend()
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        handleRetry()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showResult, answers, keyNavIndex])

  return (
    <section
      aria-label="Início Rápido do Typing Lab"
      className="rounded-2xl border border-purple-100 bg-gradient-to-br from-white to-purple-50/60 p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <h3 className="text-lg font-bold text-slate-900">Início Rápido</h3>
            <Badge variant="secondary" className="bg-purple-100 text-purple-700">
              {completedCount}/{totalLessons} lições
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Aprenda a usar os elementos do lab na prática e conclua a avaliação para liberar seu
            certificado.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
              syncState === 'saved' && 'bg-green-100 text-green-700',
              syncState === 'saving' && 'bg-amber-100 text-amber-700',
              syncState === 'error' && 'bg-red-100 text-red-700',
              (syncState === 'idle' || syncState === undefined) && 'bg-slate-100 text-slate-500',
            )}
          >
            {syncLabel}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              downloadQuickStartLessonPdf(
                QUICK_START_LESSONS[activeLesson]?.id ?? 'elementos-interativos',
              )
            }
          >
            Baixar PDF desta lição
          </Button>
          <Button size="sm" variant="outline" onClick={downloadQuickStartAllPdf}>
            Baixar PDF das práticas
          </Button>
        </div>
      </div>

      {/* Navegação das lições */}
      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_START_LESSONS.map((lesson, i) => {
          const done = completedLessons.includes(lesson.id)
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => setActiveLesson(i)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                activeLesson === i
                  ? 'border-purple-300 bg-purple-100 text-purple-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-purple-200',
              )}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
              {i + 1}. {lesson.title}
            </button>
          )
        })}
      </div>

      {/* Conteúdo da lição ativa */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Carregando progresso…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {QUICK_START_LESSONS[activeLesson].title}
                </h4>
                <p className="text-sm text-slate-500">
                  {QUICK_START_LESSONS[activeLesson].subtitle}
                </p>
              </div>
              <Button
                size="sm"
                variant={
                  completedLessons.includes(QUICK_START_LESSONS[activeLesson].id)
                    ? 'secondary'
                    : 'default'
                }
                onClick={() => onToggleLesson(QUICK_START_LESSONS[activeLesson].id)}
              >
                {completedLessons.includes(QUICK_START_LESSONS[activeLesson].id)
                  ? 'Concluída ✓ (desmarcar)'
                  : 'Marcar como concluída'}
              </Button>
            </div>
            <div className="mt-4 flex flex-col gap-5">
              {QUICK_START_LESSONS[activeLesson].blocks.map((block, i) => (
                <LessonBlockRenderer key={i} block={block} />
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <Button
                size="sm"
                variant="ghost"
                disabled={activeLesson === 0}
                onClick={() => setActiveLesson((v) => Math.max(0, v - 1))}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Anterior
              </Button>
              <span className="text-xs text-slate-400">
                Lição {activeLesson + 1} de {totalLessons}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={activeLesson === totalLessons - 1}
                onClick={() => setActiveLesson((v) => Math.min(totalLessons - 1, v + 1))}
              >
                Próxima <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Avaliação rápida */}
      <div className="mt-5 rounded-xl border border-purple-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900">
            Avaliação rápida — 4 perguntas · aprovação {QUICK_START_PASS_PCT}%
          </h4>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Tentativa nº {attemptNumber}</span>
            <Button size="sm" variant="ghost" onClick={handleRetry}>
              <RotateCcw className="mr-1 h-3.5 w-3.5" /> Refazer
            </Button>
          </div>
        </div>
        {showResult && lastScore ? (
          <div
            className={cn(
              'mt-3 rounded-lg border p-3',
              passed ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50',
            )}
          >
            <p className={cn('text-sm font-bold', passed ? 'text-green-700' : 'text-amber-700')}>
              {passed ? 'Aprovado!' : 'Quase lá!'} Você acertou {lastScore.correct} de{' '}
              {lastScore.total} ({lastScore.pct}%).
            </p>
            {passed && (
              <p className="mt-1 text-xs text-green-700">
                Avaliação concluída — marque as lições restantes para gerar seu certificado.
              </p>
            )}
            <div className="mt-2 flex flex-col gap-2">
              {QUICK_START_QUESTIONS.map((q, i) => {
                const chosen = lastAnswerOf(answers, i)
                const isCorrect = chosen === q.correct
                return (
                  <div key={i} className="rounded-md border border-slate-100 bg-white p-2">
                    <p className="text-xs font-semibold text-slate-700">{q.question}</p>
                    <p
                      className={cn('mt-1 text-xs', isCorrect ? 'text-green-700' : 'text-red-700')}
                    >
                      Sua resposta: {chosen >= 0 ? q.options[chosen] : '— não respondida'}
                      {!isCorrect && ` · Gabarito: ${q.options[q.correct]}`}
                    </p>
                    <p className="text-xs text-slate-500">{q.explanation}</p>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-3 flex flex-col gap-3">
              {QUICK_START_QUESTIONS.map((q, i) => (
                <div key={i} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-sm font-medium text-slate-800">{q.question}</p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {q.options.map((opt, oi) => (
                      <button
                        key={oi}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => prev.map((v, idx) => (idx === i ? oi : v)))
                        }
                        className={cn(
                          'flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm transition-colors',
                          answers[i] === oi
                            ? 'border-purple-300 bg-purple-100 text-purple-900'
                            : 'border-slate-200 bg-white hover:border-purple-200',
                        )}
                      >
                        <span className="text-[10px] font-bold text-slate-400">
                          {oi === 0 ? '↑' : oi === q.options.length - 1 ? '↓' : '•'}
                        </span>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400">
                Atalhos: ↑ seleciona a opção de cima · ↓ seleciona a opção de baixo · Ctrl+Enter
                envia · R refaz
              </p>
              <Button size="sm" disabled={!allAnswered} onClick={handleSend}>
                Enviar respostas
              </Button>
            </div>
          </>
        )}
      </div>

      {assessmentPassed && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <p className="text-xs font-medium text-green-700">
            Avaliação aprovada! O card “Certificados” no topo do lab já libera a emissão do seu
            certificado.
          </p>
        </div>
      )}
    </section>
  )
}

function lastAnswerOf(answers: (number | null)[], i: number): number {
  return answers[i] ?? -1
}
