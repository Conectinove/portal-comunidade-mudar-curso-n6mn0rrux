import React from 'react'
import { Trophy, TrendingUp, TrendingDown, Minus, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

interface QuizPerformanceComparisonProps {
  userPercentage: number | null
  communityAveragePercentage: number
  totalAttempts?: number
  quizTitle?: string
  className?: string
  compact?: boolean
}

export function QuizPerformanceComparison({
  userPercentage,
  communityAveragePercentage,
  totalAttempts = 0,
  quizTitle,
  className,
  compact = false,
}: QuizPerformanceComparisonProps) {
  const hasUserScore = userPercentage !== null && userPercentage !== undefined
  const diff = hasUserScore ? Math.round(userPercentage - communityAveragePercentage) : 0
  const isAbove = diff > 0
  const isTied = diff === 0

  if (compact) {
    return (
      <div
        className={cn(
          'rounded-2xl border p-3.5 bg-gradient-to-r transition',
          hasUserScore
            ? isAbove
              ? 'border-emerald-200/80 from-emerald-500/5 via-violet-500/5 to-pink-500/5 dark:border-emerald-900/40'
              : 'border-violet-200/80 from-violet-500/5 via-pink-500/5 to-transparent dark:border-violet-900/40'
            : 'border-violet-100 bg-violet-50/40 dark:border-white/5 dark:bg-white/[0.02]',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span className="text-[11px] font-black uppercase text-violet-800 dark:text-violet-300">
              Média da Comunidade
            </span>
          </div>
          {totalAttempts > 0 && (
            <span className="text-[10px] text-muted-foreground font-bold">
              {totalAttempts} {totalAttempts === 1 ? 'tentativa' : 'tentativas'}
            </span>
          )}
        </div>

        {/* Barras Lado a Lado Compactas */}
        <div className="space-y-2 text-xs">
          <div>
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-violet-700 dark:text-violet-300">Sua Melhor Nota:</span>
              <strong className="text-foreground">
                {hasUserScore ? `${userPercentage}%` : 'Não realizado'}
              </strong>
            </div>
            <div className="h-2 w-full rounded-full bg-violet-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-pink-500 transition-all duration-700"
                style={{ width: `${Math.min(100, Math.max(0, userPercentage || 0))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-muted-foreground">Média dos Membros:</span>
              <strong className="text-muted-foreground">{communityAveragePercentage}%</strong>
            </div>
            <div className="h-2 w-full rounded-full bg-violet-100/60 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-slate-400 dark:bg-slate-500 transition-all duration-700"
                style={{ width: `${Math.min(100, Math.max(0, communityAveragePercentage))}%` }}
              />
            </div>
          </div>
        </div>

        {hasUserScore && (
          <div className="mt-2.5 pt-2 border-t border-violet-100 dark:border-white/5 flex items-center justify-between text-[11px]">
            {isAbove ? (
              <span className="inline-flex items-center gap-1 font-black text-emerald-700 dark:text-emerald-400">
                <TrendingUp className="h-3 w-3" /> +{diff}% acima da média geral
              </span>
            ) : isTied ? (
              <span className="inline-flex items-center gap-1 font-black text-violet-700 dark:text-violet-400">
                <Minus className="h-3 w-3" /> Exatamente na média da comunidade
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-black text-pink-600 dark:text-pink-400">
                <TrendingDown className="h-3 w-3" /> {Math.abs(diff)}% abaixo da média · Bora
                revisar!
              </span>
            )}
          </div>
        )}
      </div>
    )
  }

  // Visual Completo / Destacado (ex: na tela de resultado ou card expandido)
  return (
    <div
      className={cn(
        'rounded-3xl border p-5 sm:p-6 shadow-sm transition space-y-4',
        hasUserScore
          ? isAbove
            ? 'border-emerald-200/90 bg-gradient-to-br from-emerald-500/10 via-background to-violet-500/10 dark:border-emerald-900/40'
            : 'border-violet-200/80 bg-gradient-to-br from-violet-500/10 via-background to-pink-500/10 dark:border-violet-900/40'
          : 'border-violet-100 bg-card dark:border-white/5',
        className,
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm text-white',
              isAbove
                ? 'bg-gradient-to-tr from-emerald-500 to-teal-500'
                : 'bg-gradient-to-tr from-violet-600 to-pink-500',
            )}
          >
            {isAbove ? <Trophy className="h-5 w-5" /> : <Users className="h-5 w-5" />}
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block">
              Comparação de Desempenho
            </span>
            <h4 className="text-sm sm:text-base font-black text-foreground">
              {quizTitle ? `Desempenho: ${quizTitle}` : 'Sua Nota vs. Média da Comunidade'}
            </h4>
          </div>
        </div>

        {totalAttempts > 0 && (
          <span className="rounded-full bg-violet-100 px-3 py-1 text-[11px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300 w-fit">
            👥 {totalAttempts}{' '}
            {totalAttempts === 1 ? 'tentativa registrada' : 'tentativas registradas'}
          </span>
        )}
      </div>

      {/* Barras Comparativas Lado a Lado Estilizadas Planner 360 */}
      <div className="grid gap-4 sm:grid-cols-2 pt-2">
        {/* Você */}
        <div className="rounded-2xl border border-violet-100 bg-white/70 p-4 shadow-xs dark:border-white/5 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-violet-600 animate-pulse" />
              Sua Nota (Aproveitamento)
            </span>
            <strong className="text-lg font-black text-violet-700 dark:text-violet-300">
              {hasUserScore ? `${userPercentage}%` : 'Sem nota'}
            </strong>
          </div>
          <div className="h-3 w-full rounded-full bg-violet-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-pink-500 transition-all duration-1000 shadow-sm"
              style={{ width: `${Math.min(100, Math.max(0, userPercentage || 0))}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground font-medium">
            {hasUserScore
              ? 'Baseado na sua avaliação neste simulado.'
              : 'Complete o simulado para ver sua posição.'}
          </p>
        </div>

        {/* Comunidade */}
        <div className="rounded-2xl border border-violet-100 bg-white/70 p-4 shadow-xs dark:border-white/5 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              Média da Comunidade MudarCurso
            </span>
            <strong className="text-lg font-black text-muted-foreground">
              {communityAveragePercentage}%
            </strong>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-slate-400 dark:bg-slate-500 transition-all duration-1000"
              style={{ width: `${Math.min(100, Math.max(0, communityAveragePercentage))}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground font-medium">
            Média histórica de todos os alunos que responderam.
          </p>
        </div>
      </div>

      {/* Mensagem Motivacional Contextual */}
      {hasUserScore && (
        <div
          className={cn(
            'rounded-2xl p-3.5 sm:p-4 text-xs font-medium flex items-center gap-3 border',
            isAbove
              ? 'border-emerald-200 bg-emerald-500/10 text-emerald-950 dark:border-emerald-900/50 dark:text-emerald-200'
              : isTied
                ? 'border-violet-200 bg-violet-500/10 text-violet-950 dark:border-violet-900/50 dark:text-violet-200'
                : 'border-pink-200 bg-pink-500/10 text-pink-950 dark:border-pink-900/50 dark:text-pink-200',
          )}
        >
          <div className="shrink-0">
            {isAbove ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white font-black text-sm">
                🔥
              </span>
            ) : isTied ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
                🎯
              </span>
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-600 text-white font-black text-sm">
                💪
              </span>
            )}
          </div>
          <div>
            <strong className="block text-xs sm:text-sm font-black">
              {isAbove
                ? `Sensacional! Você está ${diff}% acima da média da comunidade!`
                : isTied
                  ? 'Você está no ritmo exato da comunidade!'
                  : `Você está ${Math.abs(diff)}% abaixo da média da comunidade.`}
            </strong>
            <p className="text-[11px] opacity-90 mt-0.5">
              {isAbove
                ? 'Seu método de estudo no Planner 360 está gerando resultado acima da média! Continue firme para manter a liderança no ranking.'
                : isTied
                  ? 'Bom ritmo de treino! Revise os comentários das questões incorretas para superar a média no próximo simulado.'
                  : 'Não desanime! Cada erro no simulado é uma oportunidade de ouro para aprender. Revise os pontos fracos e repita o teste em breve!'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
