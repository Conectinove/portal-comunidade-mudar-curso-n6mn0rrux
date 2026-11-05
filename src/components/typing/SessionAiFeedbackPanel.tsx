import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  Bot,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Keyboard,
  Sliders,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export interface SessionFeedbackResult {
  strengths: string
  problematic_keys: Array<{ key: string; tip: string }>
  summary_advice: string
  micro_drill_title: string
  micro_drill_text: string
}

export interface SessionFeedbackInputData {
  wpm: number
  accuracy: number
  errors?: number
  errorsCount?: number
  durationSeconds: number
  totalChars?: number
  correctChars?: number
  targetText?: string
  typedText?: string
  backspacesCount?: number
  lessonTitle?: string
  category?: string
  weakKeys?: string[]
}

export interface SessionAiFeedbackPanelProps {
  // Suporte flexível tanto para props diretas quanto para sessionData (usado em TypingLab)
  sessionData?: SessionFeedbackInputData
  wpm?: number
  accuracy?: number
  errorsCount?: number
  durationSeconds?: number
  weakKeys?: string[]
  lessonTitle?: string
  isAdminMaster?: boolean
  onStartMicroDrill?: (drill: { title: string; text: string }) => void
  onPracticeDrill?: (drillText: string, drillTitle: string) => void
}

export function SessionAiFeedbackPanel({
  sessionData,
  wpm: propWpm,
  accuracy: propAccuracy,
  errorsCount: propErrorsCount,
  durationSeconds: propDurationSeconds,
  weakKeys: propWeakKeys = [],
  lessonTitle: propLessonTitle = 'Sessão de Digitação',
  isAdminMaster = false,
  onStartMicroDrill,
  onPracticeDrill,
}: SessionAiFeedbackPanelProps) {
  const wpm = sessionData?.wpm ?? propWpm ?? 0
  const accuracy = sessionData?.accuracy ?? propAccuracy ?? 0
  const errorsCount = sessionData?.errorsCount ?? sessionData?.errors ?? propErrorsCount ?? 0
  const durationSeconds = sessionData?.durationSeconds ?? propDurationSeconds ?? 0
  const weakKeys = sessionData?.weakKeys ?? propWeakKeys
  const lessonTitle = sessionData?.lessonTitle ?? propLessonTitle
  const [feedback, setFeedback] = useState<SessionFeedbackResult | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [tone, setTone] = useState<'motivador' | 'tecnico' | 'desafiador'>('motivador')

  // Gera o feedback imediato da sessão
  const fetchSessionFeedback = async (selectedTone = tone) => {
    setLoading(true)
    try {
      const topKeys = (weakKeys || []).slice(0, 3)

      // Fallback local robusto
      const localFallback: SessionFeedbackResult = {
        strengths:
          accuracy >= 95
            ? `Precisão extraordinária de ${accuracy}%! Seus dedos mantiveram fidelidade às teclas-guia durante a lição.`
            : `Boa perseverança ao concluir o treino com ${wpm} WPM (~${wpm * 5} PPM). A constância é o motor da memória muscular.`,
        problematic_keys:
          topKeys.length > 0
            ? topKeys.map((k) => ({
                key: k,
                tip: `Mantenha o punho neutro e utilize o dedo correspondente sem girar o pulso para a tecla '${k}'.`,
              }))
            : [
                {
                  key: 'espaço / pontuação',
                  tip: 'Alternar os polegares de forma relaxada na barra de espaço estabiliza o ritmo.',
                },
              ],
        summary_advice:
          accuracy < 90
            ? 'Reduza ligeiramente a velocidade para focar 100% no acerto. A velocidade vem naturalmente quando a taxa de erro zera.'
            : 'Mantenha o olhar fixo na linha do texto e confie na memória cinestésica dos seus dedos.',
        micro_drill_title: `Micro-treino Imediato (${topKeys.join(', ') || 'Ritmo'})`,
        micro_drill_text:
          topKeys.length > 0
            ? `Prática rápida para ${topKeys.join(' e ')}: repita com calma e foco nas teclas guias sem olhar para o teclado.`
            : 'Prática de consolidação: o ritmo suave e constante garante fluidez perfeita na digitação do dia a dia.',
      }

      if (!pb.authStore.isValid) {
        setFeedback(localFallback)
        return
      }

      try {
        const res = await pb.send<any>('/backend/v1/typing-lab/session-feedback', {
          method: 'POST',
          body: {
            wpm,
            accuracy,
            errors_count: errorsCount,
            duration_seconds: durationSeconds,
            weak_keys: topKeys,
            lesson_title: lessonTitle,
            tone: selectedTone,
          },
        })

        if (res && (res.data?.strengths || res.strengths)) {
          setFeedback(res.data || res)
          return
        }
      } catch (sendErr) {
        // Fallback local se a rota de IA do backend não responder
        console.warn('[SessionAiFeedbackPanel] pb.send falhou, usando fallback local:', sendErr)
      }

      // Se falhar a rota, usa o fallback local enriquecido
      setFeedback(localFallback)
    } catch (err) {
      console.warn('[SessionAiFeedbackPanel] Usando fallback local:', err)
      setFeedback({
        strengths: `Você concluiu a lição com ${wpm} WPM e ${accuracy}% de precisão. O hábito diário automatiza o movimento dos dedos.`,
        problematic_keys: (weakKeys || []).slice(0, 3).map((k) => ({
          key: k,
          tip: `Treine o alcance da tecla '${k}' mantendo os demais dedos repousados nas teclas centrais.`,
        })),
        summary_advice:
          'A consistência rítmica é mais importante do que picos rápidos isolados com erros.',
        micro_drill_title: 'Micro-treino de Recuperação',
        micro_drill_text:
          'Treine a transição rítmica entre as linhas do teclado com calma, precisão e respiração constante.',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSessionFeedback()
  }, [wpm, accuracy, errorsCount])

  const handleToneChange = (newTone: 'motivador' | 'tecnico' | 'desafiador') => {
    setTone(newTone)
    toast.info(`Tom pedagógico atualizado para: ${newTone}`)
    fetchSessionFeedback(newTone)
  }

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-50/90 via-white to-purple-50/50 dark:from-violet-950/20 dark:via-neutral-900 dark:to-purple-950/10 border border-violet-200/80 dark:border-violet-900/60 shadow-xs relative overflow-hidden space-y-4">
      {/* Brilho decorativo */}
      <div className="absolute -top-16 -right-16 w-36 h-36 bg-violet-400/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header do Painel */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-xs">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-neutral-900 dark:text-white uppercase tracking-wider">
                Feedback Pedagógico da IA
              </h3>
              <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300 border-none text-[10px] gap-1 font-bold">
                <Sparkles className="w-3 h-3" /> Análise Imediata
              </Badge>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Diagnóstico em tempo real para acelerar sua curva de aprendizado.
            </p>
          </div>
        </div>

        {/* Configuração de Tom (exclusivo para admin_master ou exibição) */}
        {isAdminMaster && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 rounded-xl text-xs font-bold gap-1 text-neutral-700 dark:text-neutral-300"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="capitalize">Tom: {tone}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 text-xs font-medium">
              <DropdownMenuItem onClick={() => handleToneChange('motivador')}>
                Motivador (Padrão)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleToneChange('tecnico')}>
                Técnico & Analítico
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleToneChange('desafiador')}>
                Desafiador / Intensivo
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {loading ? (
        <div className="py-8 flex flex-col items-center justify-center gap-2 text-neutral-500 text-xs animate-pulse">
          <Sparkles className="w-5 h-5 text-violet-600 animate-spin" />
          <span>Analisando dinâmica motora e padrão de erros da sessão...</span>
        </div>
      ) : feedback ? (
        <div className="space-y-3.5">
          {/* Pontos Fortes */}
          <div className="p-3.5 rounded-xl bg-white/80 dark:bg-neutral-800/60 border border-violet-100 dark:border-neutral-800 space-y-1">
            <div className="text-[11px] font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
              <CheckCircle2 className="w-3.5 h-3.5" /> O que você fez bem
            </div>
            <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {feedback.strengths}
            </p>
          </div>

          {/* Teclas Problemáticas na Sessão */}
          {feedback.problematic_keys && feedback.problematic_keys.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 space-y-2">
              <div className="text-[11px] font-black text-amber-800 dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wide">
                <AlertTriangle className="w-3.5 h-3.5" /> Teclas que mais atrapalharam nesta sessão
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {feedback.problematic_keys.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-white/90 dark:bg-neutral-900/80 border border-amber-200/50 dark:border-amber-900/30 space-y-1"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-md bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 font-mono text-[11px] font-black flex items-center justify-center uppercase">
                        {item.key}
                      </span>
                      <span className="text-[10px] font-bold text-neutral-500">Tecla crítica</span>
                    </div>
                    <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-snug">
                      {item.tip}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conselho Executivo */}
          {feedback.summary_advice && (
            <div className="flex items-start gap-2 text-xs text-neutral-600 dark:text-neutral-400 px-1">
              <Lightbulb className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
              <span>{feedback.summary_advice}</span>
            </div>
          )}

          {/* Bloco Micro-Exercício Sugerido na Hora */}
          <div className="p-4 rounded-xl bg-violet-600 text-white space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-violet-200" />
                <span className="text-xs font-black uppercase tracking-wider">
                  {feedback.micro_drill_title || 'Micro-exercício Corretivo Recomendado'}
                </span>
              </div>
              <Badge className="bg-white/20 text-white hover:bg-white/30 border-none text-[10px] font-bold">
                1 minuto
              </Badge>
            </div>

            <div className="p-3 rounded-lg bg-violet-700/60 border border-violet-500/40 font-mono text-xs text-violet-100 leading-relaxed tracking-wide select-all">
              "{feedback.micro_drill_text}"
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-violet-200">
                Fixe a correção motora agora antes de descansar.
              </span>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (onPracticeDrill) {
                    onPracticeDrill(feedback.micro_drill_text, feedback.micro_drill_title)
                  } else if (onStartMicroDrill) {
                    onStartMicroDrill({
                      title: feedback.micro_drill_title,
                      text: feedback.micro_drill_text,
                    })
                  }
                }}
                className="bg-white text-violet-800 hover:bg-violet-50 text-xs font-black rounded-xl gap-1.5 shadow-sm h-8 px-3"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Praticar Agora</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
