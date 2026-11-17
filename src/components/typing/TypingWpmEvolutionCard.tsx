// src/components/typing/TypingWpmEvolutionCard.tsx
// Card "Evolução de WPM" da /typing-lab: gráfico de linha SVG leve da evolução do
// WPM do aluno logado (sessões confiáveis), com média e tendência. FRENTE 3.

import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, Minus, LineChart } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { getTypingWpmEvolution } from '@/services/typingSpeedRankingService'

interface TypingWpmEvolutionCardProps {
  currentUserId?: string
  refreshKey?: number
  className?: string
}

type LoadState = 'loading' | 'ready' | 'error'

interface EvolutionData {
  points: { label: string; wpm: number; created: string }[]
  averageWpm: number | null
  trendWpm: number | null
  bestWpm: number | null
  totalSessions: number
}

const W = 280
const H = 96
const PAD = 8

function buildPath(values: number[]): { path: string; areaPath: string } {
  if (values.length < 2) return { path: '', areaPath: '' }
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = Math.max(1, max - min)
  const stepX = (W - PAD * 2) / (values.length - 1)

  const coords = values.map((v, i) => {
    const x = PAD + i * stepX
    const y = H - PAD - ((v - min) / range) * (H - PAD * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const path = `M${coords.join(' L')}`
  const areaPath = `${path} L${(W - PAD).toFixed(1)},${H - PAD} L${PAD},${H - PAD} Z`
  return { path, areaPath }
}

export function TypingWpmEvolutionCard({
  currentUserId,
  refreshKey = 0,
  className,
}: TypingWpmEvolutionCardProps) {
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<EvolutionData | null>(null)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    getTypingWpmEvolution(currentUserId)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setState('ready')
      })
      .catch((err) => {
        console.warn('[TypingWpmEvolutionCard] Erro ao carregar evolução de WPM:', err)
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [currentUserId, refreshKey])

  const values = data?.points.map((p) => p.wpm) ?? []
  const { path, areaPath } = buildPath(values)
  const hasEnough = state === 'ready' && !!data && data.points.length >= 2
  const singlePoint = state === 'ready' && !!data && data.points.length === 1

  const TrendIcon =
    !data?.trendWpm || data.trendWpm === 0 ? Minus : data.trendWpm > 0 ? TrendingUp : TrendingDown
  const trendColor =
    !data?.trendWpm || data.trendWpm === 0
      ? 'text-neutral-500'
      : data.trendWpm > 0
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-red-500 dark:text-red-400'

  return (
    <div
      className={cn(
        'rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-white">
          <LineChart className="h-4 w-4 text-violet-600" />
          Evolução de WPM
        </h4>
        {hasEnough && data && (
          <span
            className={cn('flex items-center gap-1 text-[10px] font-bold', trendColor)}
            title="Diferença entre a média das últimas 10 sessões e as 10 anteriores"
          >
            <TrendIcon className="h-3 w-3" />
            {data.trendWpm && data.trendWpm !== 0
              ? `${data.trendWpm > 0 ? '+' : ''}${data.trendWpm} WPM`
              : 'estável'}
          </span>
        )}
      </div>

      {state === 'loading' && <SkeletonCardRows rows={2} className="rounded-2xl border-0 p-0" />}

      {state === 'error' && (
        <p className="rounded-xl bg-neutral-50 px-3 py-4 text-center text-xs text-neutral-500 dark:bg-neutral-800/60">
          Não foi possível carregar sua evolução agora.
        </p>
      )}

      {state === 'ready' && data && data.points.length < 2 && (
        <EmptyState
          icon={<LineChart className="h-5 w-5" />}
          title="Gráfico aparece com 2 sessões"
          description={
            singlePoint
              ? `Você tem 1 sessão registrada${data.bestWpm ? ` (${data.bestWpm} WPM)` : ''}. Conclua mais um teste para ver a linha.`
              : 'Conclua seus primeiros testes no lab para acompanhar sua evolução.'
          }
          className="border-dashed py-8"
        />
      )}

      {hasEnough && data && (
        <div className="space-y-2">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-24 w-full"
            role="img"
            aria-label={`Evolução de WPM: média de ${data.averageWpm} WPM em ${data.totalSessions} sessões`}
          >
            <defs>
              <linearGradient id="wpm-evolution-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(139 92 246)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="rgb(139 92 246)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {areaPath && <path d={areaPath} fill="url(#wpm-evolution-fill)" />}
            {path && (
              <path
                d={path}
                fill="none"
                stroke="rgb(139 92 246)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {/* último ponto destacado */}
            {values.length >= 2 &&
              (() => {
                const min = Math.min(...values)
                const max = Math.max(...values)
                const range = Math.max(1, max - min)
                const stepX = (W - PAD * 2) / (values.length - 1)
                const x = PAD + (values.length - 1) * stepX
                const y = H - PAD - ((values[values.length - 1] - min) / range) * (H - PAD * 2)
                return (
                  <circle
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="rgb(139 92 246)"
                    stroke="white"
                    strokeWidth="1.5"
                  />
                )
              })()}
          </svg>

          <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
            <span>
              {data.points[0].label} → {data.points[data.points.length - 1].label}
            </span>
            <div className="flex items-center gap-2 font-mono">
              <span title="Média das sessões">média {data.averageWpm}</span>
              <span className="text-violet-600 dark:text-violet-400" title="Melhor sessão">
                máx {data.bestWpm}
              </span>
            </div>
          </div>
          <p className="text-center text-[10px] text-neutral-400">
            {data.totalSessions} sessão{data.totalSessions === 1 ? '' : 'ões'} confiáveis
            consideradas
          </p>
        </div>
      )}
    </div>
  )
}
