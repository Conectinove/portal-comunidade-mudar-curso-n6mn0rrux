// src/components/classroom/LabSessionResultScreen.tsx
// Tela final pós-sessão de digitação com métricas completas, gamificação e badge honesto de sincronização PocketBase.

import React from 'react'
import {
  Trophy,
  Zap,
  Target,
  Clock,
  RotateCcw,
  ArrowRight,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Flame,
  Award,
  Layers,
  ChevronRight,
  Share2,
  Copy,
  Download,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { TypingSessionRecord, SpeedDataPoint } from '@/services/labTypingSessions'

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
}: LabSessionResultScreenProps) {
  const isPb = session.isPersonalBest || (session.wpm >= bestWpm && session.wpm > 0)
  const isTimeOut = session.reason === 'tempo_esgotado'

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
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

      {/* RITMO DA SESSÃO (SPEED TIMELINE) CASO HAJA PONTOS */}
      {session.speedTimeline && session.speedTimeline.length > 1 && (
        <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
              <Zap className="w-4 h-4 text-violet-600" />
              Ritmo da Sessão segundo a segundo
            </span>
            <span className="text-[11px] text-neutral-400 font-mono">
              Pico máximo:{' '}
              <strong className="text-violet-600 font-bold">{session.wpmPeak} WPM</strong>
            </span>
          </div>

          <div className="h-16 flex items-end gap-1 pt-2 border-b border-neutral-100 dark:border-neutral-800">
            {session.speedTimeline.map((pt, idx) => {
              const maxChart = Math.max(60, ...(session.speedTimeline?.map((p) => p.wpm) || [60]))
              const hPct = Math.max(12, Math.min(100, Math.round((pt.wpm / maxChart) * 100)))
              return (
                <div
                  key={idx}
                  className="flex-1 bg-gradient-to-t from-violet-600 to-pink-500 hover:brightness-110 rounded-t transition-all group relative"
                  style={{ height: `${hPct}%` }}
                >
                  <span className="sr-only">
                    {pt.second}s: {pt.wpm} WPM · {pt.accuracy}%
                  </span>
                </div>
              )
            })}
          </div>

          <div className="flex justify-between text-[10px] text-neutral-400 font-mono">
            <span>Início (0s)</span>
            <span>Final ({session.durationSeconds}s)</span>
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
