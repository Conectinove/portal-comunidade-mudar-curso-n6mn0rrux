import { Sparkles } from 'lucide-react'

import { Surface } from '@/components/community/CommunityUI'
import type { XpHistoryWeek } from '@/pages/Ranking'

/** Rótulo curto da semana: "Sem. 01/12" a partir de week_start (YYYY-MM-DD). */
function shortLabel(weekStart: string) {
  const [, m, d] = weekStart.split('-')
  return `${d}/${m}`
}

/**
 * F4 — Histórico de XP semanal (últimas 8 semanas) da aba XP do Ranking.
 * Barras em flex/CSS puro (sem nova dependência), semana atual destacada.
 */
export function XpHistoryBarChart({ weeks }: { weeks: XpHistoryWeek[] }) {
  const data = weeks.slice(-8)
  const max = Math.max(...data.map((w) => w.total), 0)

  return (
    <Surface className="ranking-list p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-black text-sm text-foreground">
          <Sparkles className="h-4 w-4 text-emerald-500" />
          Seu XP nas últimas 8 semanas
        </h2>
        <span className="text-[10px] font-extrabold uppercase text-muted-foreground">
          Total no período:{' '}
          <strong className="text-emerald-600 dark:text-emerald-400">
            {data.reduce((acc, w) => acc + w.total, 0)} XP
          </strong>
        </span>
      </div>

      {max === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">
          Nenhum XP registrado nas últimas 8 semanas. Complete aulas, simulados e desafios para
          preencher este gráfico!
        </p>
      ) : (
        <div
          className="flex items-end gap-1.5 sm:gap-2.5"
          role="img"
          aria-label="Gráfico de barras do XP ganho por semana nas últimas 8 semanas"
        >
          {data.map((w) => {
            const hPct = max > 0 ? Math.round((w.total / max) * 100) : 0
            const isCurrent = w.is_current || ((hPct === 0) === false) === w.is_current // safe abaixo
            return (
              <div
                key={w.week_start}
                className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                title={`Semana de ${shortLabel(w.week_start)}: ${w.total} XP`}
              >
                <span
                  className={
                    'text-[10px] font-black tabular-nums ' +
                    (w.is_current
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-muted-foreground')
                  }
                >
                  {w.total}
                </span>
                <div className="flex h-28 w-full items-end sm:h-32">
                  <div
                    className={
                      'w-full rounded-t-lg transition-all ' +
                      (w.is_current
                        ? 'bg-gradient-to-t from-emerald-600 to-emerald-400 shadow-md'
                        : 'bg-gradient-to-t from-violet-600/80 to-violet-400/60')
                    }
                    style={{ height: `${Math.max(hPct, 4)}%` }}
                  />
                </div>
                <span
                  className={
                    'whitespace-nowrap text-[10px] font-extrabold ' +
                    (w.is_current
                      ? 'rounded-full bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : 'text-muted-foreground')
                  }
                >
                  {shortLabel(w.week_start)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </Surface>
  )
}
