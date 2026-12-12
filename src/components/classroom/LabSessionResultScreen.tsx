// src/components/classroom/LabSessionResultScreen.tsx
// Tela final pós-sessão de digitação com métricas completas, gamificação e badge honesto de sincronização PocketBase.

import React, { useMemo, useState } from 'react'
import {
  Trophy,
  Zap,
  Target,
  Clock,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Flame,
  ChevronRight,
  Eye,
  Share2,
} from 'lucide-react'
import { shareTypingResult } from '@/lib/typingSessionShare'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { TypingSessionRecord, SpeedDataPoint } from '@/services/labTypingSessions'
import {
  getTopAchillesHeelKeys,
  generateFocusedDrillForKeys,
  type KeyMistakeStat,
} from '@/services/typingMechanicsService'

export interface SessionResultData {
  id?: string
  dateStr: string
  aluno: string
  turma: string
  programa: string
  modulo: string
  licao: string
  wpm: number
  wpmPeak: number
  accuracy: number
  errors: number
  correctChars: number
  totalChars: number
  durationSeconds: number
  typedText: string
  isPersonalBest?: boolean
  xpEarned: number
  backspacesCount?: number
  speedTimeline?: SpeedDataPoint[]
  reason?: 'concluido' | 'tempo_esgotado' | 'interrompido'
}

interface LabSessionResultScreenProps {
  session: SessionResultData
  syncStatus: 'idle' | 'saving' | 'saved' | 'unsynced'
  syncError: string | null
  isRetryingSync: boolean
  lastSavedRecord: TypingSessionRecord | null
  userXp: number
  bestWpm: number
  streakDays: number
  onRetrySync: () => void
  onNewSession: () => void
  onOpenPreview: () => void
  onNextLesson?: () => void
  hasNextLesson?: boolean
  nextLessonTitle?: string
  achillesHeelKeys?: KeyMistakeStat[]
  onStartFocusedDrill?: (drillText: string, title: string) => void
  speedCurveEnabled?: boolean
  achillesHeelEnabled?: boolean
}

export function LabSessionResultScreen({
  session,
  syncStatus,
  syncError,
  isRetryingSync,
  lastSavedRecord,
  userXp,
  bestWpm,
  streakDays,
  onRetrySync,
  onNewSession,
  onOpenPreview,
  onNextLesson,
  hasNextLesson,
  nextLessonTitle,
  achillesHeelKeys,
  onStartFocusedDrill,
  speedCurveEnabled = true,
  achillesHeelEnabled = true,
}: LabSessionResultScreenProps) {
  // Teclas calcanhares de Aquiles (do prop ou carregadas do histórico)
  const topKeys = useMemo(() => {
    if (achillesHeelKeys && achillesHeelKeys.length > 0) {
      return achillesHeelKeys
    }
    return getTopAchillesHeelKeys(undefined, 5)
  }, [achillesHeelKeys])

  // Divisão por trechos (segmentos de tempo da sessão) para curva de velocidade
  const speedSegments = useMemo(() => {
    const tl = session.speedTimeline || []
    if (tl.length < 2) return []

    const numSegments = Math.min(6, Math.max(3, Math.floor(tl.length / 5)))
    const segSize = Math.ceil(tl.length / numSegments)
    const segments: Array<{ label: string; avgWpm: number; maxWpm: number; accuracy: number }> = []

    for (let i = 0; i < tl.length; i += segSize) {
      const slice = tl.slice(i, i + segSize)
      if (slice.length === 0) continue
      const avgWpm = Math.round(slice.reduce((acc, p) => acc + (p.wpm || 0), 0) / slice.length)
      const maxWpm = Math.max(...slice.map((p) => p.wpm || 0))
      const avgAcc = Math.round(
        slice.reduce((acc, p) => acc + (p.accuracy || 100), 0) / slice.length,
      )
      const startSec = slice[0].second
      const endSec = slice[slice.length - 1].second
      segments.push({
        label: `${startSec}-${endSec}s`,
        avgWpm,
        maxWpm,
        accuracy: avgAcc,
      })
    }
    return segments
  }, [session.speedTimeline])
  const isPb = session.isPersonalBest || (session.wpm >= bestWpm && session.wpm > 0)
  const isTimeOut = session.reason === 'tempo_esgotado'

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  const [shareCopied, setShareCopied] = useState(false)

  // Compartilhar resultado: Web Share API quando disponível, senão copia p/ clipboard.
  const handleShare = async () => {
    const ok = await shareTypingResult({
      licao: session.licao,
      wpm: session.wpm,
      accuracy: session.accuracy,
      durationSeconds: session.durationSeconds,
      isPersonalBest: session.isPersonalBest,
    })
    if (ok === 'copied') {
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 2500)
    }
  }

  // Desempenho geral para mensagem pedagógica
  const getFeedbackMessage = () => {
    if (session.accuracy >= 98 && session.wpm >= 40) {
      return {
        title: 'Desempenho Extraordinário!',
        desc: 'Sua digitação combinou excelente ritmo com precisão quase cirúrgica. Fluência de alto nível!',
        badge: 'Excelência ABNT2',
        color: 'from-emerald-500 to-teal-500',
      }
    }
    if (session.accuracy >= 94) {
      return {
        title: 'Ótima Precisão e Ritmo!',
        desc: 'Você manteve os dedos firmes e poucos erros. Essa é a base recomendada pelo método MudarCurso.',
        badge: 'Muito Bom',
        color: 'from-violet-500 to-pink-500',
      }
    }
    if (session.accuracy >= 85) {
      return {
        title: 'Bom Treino! Continue Firme',
        desc: 'Velocidade consistente. Dica: foque um pouco mais na Linha Guia para reduzir pequenos desvios.',
        badge: 'Em Evolução',
        color: 'from-blue-500 to-indigo-500',
      }
    }
    return {
      title: 'Treino Concluído!',
      desc: 'Cada repetição calibra a memória muscular dos seus dedos. Não desista: precisão vem antes de velocidade.',
      badge: 'Prática Ativa',
      color: 'from-amber-500 to-orange-500',
    }
  }

  const feedback = getFeedbackMessage()

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-in fade-in-50 duration-300 py-2">
      {/* CARD PRINCIPAL DE PARABÉNS E FEEDBACK */}
      <div className="relative overflow-hidden rounded-[28px] border-2 border-violet-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl p-6 sm:p-8">
        {/* Glow de fundo */}
        <div
          className={`absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br ${feedback.color} opacity-15 blur-3xl pointer-events-none`}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-6 border-b border-neutral-100 dark:border-neutral-800">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                {feedback.badge}
              </span>

              {isTimeOut && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  <Clock className="w-3 h-3 text-amber-600" />
                  Tempo Esgotado
                </span>
              )}

              {isPb && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm animate-pulse">
                  <Trophy className="w-3.5 h-3.5" />
                  Novo Recorde Pessoal!
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white tracking-tight">
              {feedback.title}
            </h2>

            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl leading-relaxed">
              {feedback.desc}
            </p>

            <div className="text-xs font-bold text-neutral-500 dark:text-neutral-400 pt-1 flex items-center gap-1.5">
              <span>{session.licao}</span>
              <span className="text-neutral-300">·</span>
              <span className="text-neutral-400">{session.modulo}</span>
            </div>
          </div>

          {/* Gamificação: XP Ganho e Ofensiva */}
          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 bg-violet-50/60 dark:bg-violet-950/30 p-4 rounded-2xl border border-violet-100 dark:border-violet-900/50">
            <div className="text-left sm:text-right">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
                Recompensa
              </span>
              <div className="text-2xl sm:text-3xl font-black text-violet-700 dark:text-violet-300 flex items-center sm:justify-end gap-1.5">
                <Sparkles className="w-5 h-5 text-violet-600" />
                <span>+{session.xpEarned} XP</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span>{streakDays} dias de ofensiva</span>
            </div>
          </div>
        </div>

        {/* GRADE DE MÉTRICAS DETALHADAS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-6">
          {/* 1. WPM Líquido */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-center space-y-1">
            <span className="text-[11px] uppercase font-bold text-neutral-500 flex items-center justify-center gap-1">
              <Zap className="w-3.5 h-3.5 text-violet-600" />
              WPM Líquido
            </span>
            <div className="text-3xl font-black text-violet-700 dark:text-violet-300">
              {session.wpm}
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">palavras/min</span>
          </div>

          {/* 2. WPM Pico */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-center space-y-1">
            <span className="text-[11px] uppercase font-bold text-neutral-500 flex items-center justify-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              WPM Pico
            </span>
            <div className="text-3xl font-black text-neutral-900 dark:text-white">
              {session.wpmPeak}
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">maior ritmo</span>
          </div>

          {/* 3. Precisão */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-center space-y-1">
            <span className="text-[11px] uppercase font-bold text-neutral-500 flex items-center justify-center gap-1">
              <Target className="w-3.5 h-3.5 text-emerald-500" />
              Precisão
            </span>
            <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {session.accuracy}%
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">acertos</span>
          </div>

          {/* 4. Erros */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-center space-y-1">
            <span className="text-[11px] uppercase font-bold text-neutral-500 flex items-center justify-center gap-1">
              Erros
            </span>
            <div
              className={`text-3xl font-black ${
                session.errors > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'
              }`}
            >
              {session.errors}
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">caracteres</span>
          </div>

          {/* 5. Backspaces */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-center space-y-1">
            <span className="text-[11px] uppercase font-bold text-neutral-500 flex items-center justify-center gap-1">
              Backspaces
            </span>
            <div className="text-3xl font-black text-neutral-800 dark:text-neutral-200">
              {session.backspacesCount ?? 0}
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">correções</span>
          </div>

          {/* 6. Duração */}
          <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-center space-y-1">
            <span className="text-[11px] uppercase font-bold text-neutral-500 flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5 text-neutral-500" />
              Duração
            </span>
            <div className="text-3xl font-black text-neutral-900 dark:text-white">
              {formatTime(session.durationSeconds)}
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">efetivos</span>
          </div>
        </div>

        {/* BADGE HONESTO DE SINCRONIZAÇÃO */}
        <div className="mt-6 pt-5 border-t border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
              Sincronização:
            </span>

            {syncStatus === 'saving' && (
              <Badge
                variant="outline"
                className="bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 text-xs font-bold px-3 py-1 gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-neutral-500" />
                <span>Gravando sessão...</span>
              </Badge>
            )}

            {syncStatus === 'saved' && (
              <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-3 py-1 gap-1.5 shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                <span>Resultado salvo</span>
              </Badge>
            )}

            {syncStatus === 'unsynced' && (
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-3 py-1 gap-1.5 shadow-sm">
                  <AlertTriangle className="w-3.5 h-3.5 text-white" />
                  <span>Não sincronizado</span>
                </Badge>
                {syncError && (
                  <span
                    className="text-xs text-amber-700 dark:text-amber-400 font-medium max-w-xs truncate"
                    title={syncError}
                  >
                    ({syncError})
                  </span>
                )}
              </div>
            )}

            {syncStatus === 'idle' && (
              <Badge variant="outline" className="text-xs text-neutral-400">
                Pendente
              </Badge>
            )}
          </div>

          {/* Botão Tentar Novamente em caso de erro na gravação */}
          {syncStatus === 'unsynced' && (
            <Button
              type="button"
              size="sm"
              disabled={isRetryingSync}
              onClick={onRetrySync}
              className="h-9 rounded-xl text-xs font-bold gap-1.5 bg-amber-600 hover:bg-amber-700 text-white shadow-sm shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRetryingSync ? 'animate-spin' : ''}`} />
              <span>{isRetryingSync ? 'Reenviando...' : 'Tentar novamente'}</span>
            </Button>
          )}

          {syncStatus === 'saved' && lastSavedRecord?.id && (
            <span className="text-[11px] font-mono text-neutral-400">
              ID: {lastSavedRecord.id.slice(0, 15)}
            </span>
          )}
        </div>
      </div>

      {/* CURVA DE VELOCIDADE POR TRECHO (SPEED TIMELINE + SEGMENTOS) */}
      {speedCurveEnabled && session.speedTimeline && session.speedTimeline.length > 1 && (
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
              <Zap className="w-4 h-4 text-violet-600" />
              Curva de Velocidade por Trecho
            </span>
            <span className="text-[11px] text-neutral-400 font-mono">
              Pico máximo:{' '}
              <strong className="text-violet-600 font-bold">{session.wpmPeak} WPM</strong>
            </span>
          </div>

          {/* Gráfico Contínuo Segundo a Segundo */}
          <div className="h-20 flex items-end gap-1 pt-2 border-b border-neutral-100 dark:border-neutral-800">
            {session.speedTimeline.map((pt, idx) => {
              const maxChart = Math.max(60, ...(session.speedTimeline?.map((p) => p.wpm) || [60]))
              const hPct = Math.max(12, Math.min(100, Math.round((pt.wpm / maxChart) * 100)))
              return (
                <div
                  key={idx}
                  className="flex-1 bg-gradient-to-t from-violet-600 to-pink-500 hover:brightness-110 rounded-t transition-all group relative"
                  style={{ height: `${hPct}%` }}
                  title={`${pt.second}s: ${pt.wpm} WPM · Precisão ${pt.accuracy}%`}
                >
                  <span className="sr-only">
                    {pt.second}s: {pt.wpm} WPM · {pt.accuracy}%
                  </span>
                </div>
              )
            })}
          </div>

          {/* Breakdown por trechos da sessão */}
          {speedSegments.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 pt-1">
              {speedSegments.map((seg, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 text-center space-y-0.5"
                >
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                    {seg.label}
                  </div>
                  <div className="text-sm font-black text-violet-700 dark:text-violet-300">
                    {seg.avgWpm} <span className="text-[10px] font-normal">WPM</span>
                  </div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                    {seg.accuracy}% prec.
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between text-[10px] text-neutral-400 font-mono">
            <span>Início (0s)</span>
            <span>Final ({session.durationSeconds}s)</span>
          </div>
        </div>
      )}

      {/* DESTAQUE DE TECLAS CALCANHARES DE AQUILES E SUGESTÃO DE TREINO FOCADO */}
      {achillesHeelEnabled && topKeys.length > 0 && (
        <div className="p-5 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-gradient-to-br from-rose-50/60 via-white to-pink-50/40 dark:from-rose-950/20 dark:via-neutral-900 dark:to-neutral-900 shadow-sm space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center font-black text-sm">
                🎯
              </span>
              <div>
                <h4 className="text-xs font-black text-rose-950 dark:text-rose-200 uppercase tracking-wide">
                  Teclas Calcanhares de Aquiles
                </h4>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Teclas com maior taxa histórica de erro detectadas na sua prática.
                </p>
              </div>
            </div>

            {onStartFocusedDrill && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const drill = generateFocusedDrillForKeys(topKeys.map((k) => k.label))
                  onStartFocusedDrill(drill.content, drill.title)
                }}
                className="h-8 px-3 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white gap-1.5 shadow-2xs self-start sm:self-center"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Iniciar Treino Focado</span>
              </Button>
            )}
          </div>

          {/* Cards com as teclas problemáticas */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {topKeys.map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-white dark:bg-neutral-800 border border-rose-200 dark:border-rose-900/60 flex flex-col items-center justify-center text-center space-y-1 shadow-2xs"
              >
                <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 font-mono font-black text-lg flex items-center justify-center border border-rose-300 dark:border-rose-800">
                  {item.label}
                </div>
                <div className="text-[11px] font-black text-rose-600 dark:text-rose-400">
                  {item.errorRatePct}% erro
                </div>
                <div className="text-[10px] text-neutral-400">{item.mistakes} falha(s)</div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 bg-white/70 dark:bg-neutral-800/70 p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700/60 flex items-center gap-2">
            <span className="font-bold text-violet-600">💡 Sugestão Pedagógica:</span>
            <span>
              Exercite as teclas destacadas com o dedo correto da mão guia para eliminar hesitação
              mecânica.
            </span>
          </div>
        </div>
      )}

      {/* BARRA DE AÇÕES PRINCIPAIS */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Botão Nova Prática / Recomeçar */}
          <Button
            type="button"
            size="lg"
            onClick={onNewSession}
            className="h-11 px-5 rounded-xl font-bold text-xs sm:text-sm gap-2 bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-500/20"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Praticar Novamente</span>
          </Button>

          {/* Botão Ver Relatório / Preview Completo */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onOpenPreview}
            className="h-11 px-4 rounded-xl font-bold text-xs sm:text-sm gap-2 border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
          >
            <Eye className="w-4 h-4 text-violet-600" />
            <span>Ver Relatório (Preview)</span>
          </Button>

          {/* Compartilhar resultado (Web Share → clipboard) */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleShare}
            aria-label="Compartilhar resultado da sessão"
            className="h-11 px-4 rounded-xl font-bold text-xs sm:text-sm gap-2 border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
          >
            <Share2 className="w-4 h-4 text-violet-600" />
            <span>{shareCopied ? 'Copiado!' : 'Compartilhar'}</span>
          </Button>
        </div>

        {/* Próxima lição (se houver) */}
        {hasNextLesson && onNextLesson && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onNextLesson}
            className="h-11 px-5 rounded-xl font-bold text-xs sm:text-sm gap-2 border-violet-300 bg-violet-50/70 text-violet-800 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-200 dark:border-violet-800"
          >
            <span>Próxima Lição: {nextLessonTitle || 'Continuar'}</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}

export default LabSessionResultScreen
