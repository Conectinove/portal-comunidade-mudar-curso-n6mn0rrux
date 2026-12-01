import { useMemo } from 'react'
import {
  Bot,
  CalendarDays,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Bloco "Planner 360" do dashboard /comunidade:
 * linha de 4 cartões de métrica + Resumo Consolidado de IA + Órbita de Desempenho.
 * Todos os blocos têm contraparte dark (tokens Tailwind dark:).
 */

interface PlannerMetric {
  id: string
  label: string
  value: string
  hint: string
  icon: typeof UsersRound
  tone: string
}

interface Planner360OverviewProps {
  memberCount: number
  postsThisWeek: number
  xpTotal: number
  level: number
  streak: number
  position: number
  missionsCompleted: number
  missionsTotal: number
  upcomingEvents: number
  userName: string
}

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}k` : `${n}`)

export function Planner360Overview({
  memberCount,
  postsThisWeek,
  xpTotal,
  level,
  streak,
  position,
  missionsCompleted,
  missionsTotal,
  upcomingEvents,
  userName,
}: Planner360OverviewProps) {
  const metrics: PlannerMetric[] = [
    {
      id: 'members',
      label: 'Membros ativos',
      value: fmt(memberCount),
      hint: 'na comunidade',
      icon: UsersRound,
      tone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
    },
    {
      id: 'posts',
      label: 'Posts da semana',
      value: fmt(postsThisWeek),
      hint: 'feed oficial',
      icon: Sparkles,
      tone: 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300',
    },
    {
      id: 'xp',
      label: 'XP distribuído',
      value: fmt(xpTotal),
      hint: `nível ${level}`,
      icon: Trophy,
      tone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    {
      id: 'events',
      label: 'Eventos próximos',
      value: fmt(upcomingEvents),
      hint: 'calendário 360',
      icon: CalendarDays,
      tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
  ]

  const missionPct = missionsTotal > 0 ? Math.round((missionsCompleted / missionsTotal) * 100) : 0

  // Anéis concêntricos da Órbita de Desempenho (0-100)
  const orbit = useMemo(
    () => [
      { label: 'Missões', pct: missionPct, color: '#8B5CF6', track: '#EDE9FE' },
      { label: 'Ofensiva', pct: Math.min(100, streak * 5), color: '#EC4899', track: '#FCE7F3' },
      { label: 'Ranking', pct: Math.max(5, 100 - position), color: '#F59E0B', track: '#FEF3C7' },
    ],
    [missionPct, streak, position],
  )

  // Resumo de IA gerado a partir dos dados reais do dashboard
  const bestOrbit = [...orbit].sort((a, b) => b.pct - a.pct)[0]
  const weakest = [...orbit].sort((a, b) => a.pct - b.pct)[0]
  const grade = missionPct >= 80 ? 'A+' : missionPct >= 60 ? 'A' : missionPct >= 40 ? 'B' : 'C'
  const gradeClass =
    grade === 'A+' || grade === 'A'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      : grade === 'B'
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
        : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'

  return (
    <section aria-label="Visão geral Planner 360" className="space-y-4 stagger-item">
      {/* Linha de 4 cartões de métrica — 2x2 no mobile, 4 colunas no desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map((m) => (
          <div
            key={m.id}
            className="rounded-2xl border border-border/60 bg-card p-4 shadow-xs transition-colors hover:border-violet-300 dark:hover:border-violet-700"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn('inline-flex h-8 w-8 items-center justify-center rounded-xl', m.tone)}
              >
                <m.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <TrendingUp className="h-3.5 w-3.5 text-muted-foreground/60" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-2xl font-black tracking-tight text-foreground tabular-nums">
              {m.value}
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {m.label}
            </p>
            <p className="text-[10px] text-muted-foreground/80">{m.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Resumo Consolidado de IA */}
        <div className="lg:col-span-3 rounded-2xl border border-violet-200/70 dark:border-violet-800/60 bg-gradient-to-br from-violet-50/80 via-card to-card dark:from-violet-950/30 dark:via-card dark:to-card p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-sm">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-black tracking-tight text-foreground truncate">
                  Resumo Consolidado de IA
                </h2>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Atualizado agora · Donna
                </p>
              </div>
            </div>
            <span
              className={cn(
                'inline-flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-xs font-black',
                gradeClass,
              )}
              title="Nota de desempenho da semana"
            >
              {grade}
            </span>
          </div>

          <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
            Olá{userName ? `, ${userName}` : ''}! Você está no <strong>nível {level}</strong> com{' '}
            <strong>{fmt(xpTotal)} XP</strong> acumulados e posição <strong>#{position}</strong> no
            ranking. Esta semana você concluiu{' '}
            <strong>
              {missionsCompleted} de {missionsTotal} missões
            </strong>{' '}
            e mantém uma ofensiva de <strong>{streak} dia(s)</strong>. Seu ponto forte é{' '}
            <strong>{bestOrbit?.label?.toLowerCase()}</strong>; invista mais em{' '}
            <strong>{weakest?.label?.toLowerCase()}</strong> para subir no ranking.
          </p>

          <div className="mt-3 space-y-1.5">
            <p className="flex items-start gap-1.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Dica: complete mais uma missão hoje para proteger sua ofensiva de {streak} dia(s).
              </span>
            </p>
            <p className="flex items-start gap-1.5 text-[11px] font-bold text-pink-700 dark:text-pink-300">
              <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Meta: alcançar 80% das missões semanais e o top 10 do ranking.</span>
            </p>
          </div>
        </div>

        {/* Órbita de Desempenho — anéis concêntricos SVG */}
        <div className="lg:col-span-2 rounded-2xl border border-border/60 bg-card p-5 shadow-xs">
          <h2 className="flex items-center gap-1.5 text-sm font-black tracking-tight text-foreground">
            <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Órbita de Desempenho
          </h2>
          <div className="mt-3 flex items-center gap-4">
            <svg
              viewBox="0 0 120 120"
              className="h-32 w-32 shrink-0"
              role="img"
              aria-label="Anéis de progresso: missões, ofensiva e ranking"
            >
              {orbit.map((ring, i) => {
                const r = 52 - i * 16
                const c = 2 * Math.PI * r
                return (
                  <g key={ring.label}>
                    <circle
                      cx="60"
                      cy="60"
                      r={r}
                      fill="none"
                      stroke={ring.track}
                      className="dark:opacity-20"
                      strokeWidth="10"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r={r}
                      fill="none"
                      stroke={ring.color}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${(ring.pct / 100) * c} ${c}`}
                      transform="rotate(-90 60 60)"
                    />
                  </g>
                )
              })}
              <text
                x="60"
                y="57"
                textAnchor="middle"
                className="fill-foreground text-[16px] font-black"
              >
                {level}
              </text>
              <text
                x="60"
                y="72"
                textAnchor="middle"
                className="fill-muted-foreground text-[8px] font-bold uppercase"
              >
                nível
              </text>
            </svg>
            <ul className="min-w-0 flex-1 space-y-2">
              {orbit.map((ring) => (
                <li key={ring.label} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: ring.color }}
                    aria-hidden="true"
                  />
                  <span className="font-bold text-foreground">{ring.label}</span>
                  <span className="ml-auto font-mono font-black text-muted-foreground">
                    {ring.pct}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
