// FRENTE 2 — Card "Meu WPM vs. comunidade" do Lab de Digitação.
// Usa getTypingCommunityComparison (mesmas sessões confiáveis dos rankings).
// Estados vazios honestos: sem sessões do aluno, ou sem nenhuma sessão na
// comunidade, cada um com a mensagem certa — sem números inventados.
import { useCallback, useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import {
  getTypingCommunityComparison,
  type TypingCommunityComparison,
} from '@/services/typingCommunityComparisonService'
import type { SpeedRankingPeriod } from '@/services/typingSpeedRankingService'

interface Props {
  userId?: string
  refreshKey?: number
}

type Period = Extract<SpeedRankingPeriod, '30d' | 'all'>

const PERIOD_LABEL: Record<Period, string> = {
  '30d': 'Últimos 30 dias',
  all: 'Todo o histórico',
}

export default function TypingCommunityComparisonCard({ userId, refreshKey }: Props) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<TypingCommunityComparison | null>(null)
  const [period, setPeriod] = useState<Period>('all')

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getTypingCommunityComparison(userId, period)
    setData(res)
    setLoading(false)
  }, [userId, period])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div className="animate-pulse space-y-2" role="status" aria-label="Carregando comparação…">
          <div className="h-4 w-1/2 rounded bg-muted" />
          <div className="h-3 w-2/3 rounded bg-muted" />
          <div className="h-2 w-full rounded bg-muted" />
        </div>
      </PortalCard>
    )
  }

  if (!userId) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        title="Meu WPM vs. comunidade"
        description="Entre na sua conta para comparar sua velocidade com a da comunidade."
      />
    )
  }

  if (!data || !data.hasCommunityData) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        title="Meu WPM vs. comunidade"
        description="Ainda não há treinos suficientes na comunidade para a comparação. Complete um teste no lab para começar."
      />
    )
  }

  if (!data.hasMyData) {
    return (
      <EmptyState
        icon={<Users className="h-5 w-5" aria-hidden="true" />}
        title="Meu WPM vs. comunidade"
        description="Você ainda não tem treinos suficientes para entrar na comparação. Faça um teste com pelo menos 5 segundos e alguns caracteres corretos."
        action={
          <Button size="sm" variant="outline" onClick={() => void load()} className="rounded-xl">
            Atualizar
          </Button>
        }
      />
    )
  }

  const diff =
    data.myAvgWpm != null && data.communityAvgWpm != null
      ? data.myAvgWpm - data.communityAvgWpm
      : null
  const pctPos =
    data.myPosition != null && data.totalTypists > 0
      ? Math.round((data.myPosition / data.totalTypists) * 100)
      : null
  // Quanto menor a posição, melhor — barra mostra "quão perto do topo".
  const topPct = pctPos != null ? Math.max(0, Math.min(100, 100 - pctPos)) : null

  return (
    <PortalCard className="p-4" aria-label="Comparação de WPM com a comunidade">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          Meu WPM vs. comunidade
        </h3>
        <div
          className="flex rounded-xl border border-border p-0.5"
          role="group"
          aria-label="Período da comparação"
        >
          {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
              className={cn(
                'rounded-lg px-2 py-0.5 text-[11px] font-bold transition',
                period === p
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted/60',
              )}
            >
              {p === '30d' ? '30 dias' : 'Sempre'}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-muted/50 p-2">
          <dt className="text-[11px] font-semibold text-muted-foreground">Minha média</dt>
          <dd className="text-xl font-black text-foreground">{data.myAvgWpm ?? '—'}</dd>
          <dd className="text-[10px] text-muted-foreground">WPM</dd>
        </div>
        <div className="rounded-xl bg-muted/50 p-2">
          <dt className="text-[11px] font-semibold text-muted-foreground">Comunidade</dt>
          <dd className="text-xl font-black text-foreground">{data.communityAvgWpm ?? '—'}</dd>
          <dd className="text-[10px] text-muted-foreground">WPM</dd>
        </div>
        <div className="rounded-xl bg-muted/50 p-2">
          <dt className="text-[11px] font-semibold text-muted-foreground">Meu recorde</dt>
          <dd className="text-xl font-black text-foreground">{data.myBestWpm ?? '—'}</dd>
          <dd className="text-[10px] text-muted-foreground">WPM</dd>
        </div>
      </dl>

      {diff != null && (
        <p
          className={cn(
            'mt-3 text-center text-xs font-bold',
            diff >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-orange-600 dark:text-orange-400',
          )}
        >
          {diff >= 0
            ? `Você está ${diff} WPM acima da média da comunidade (${PERIOD_LABEL[period].toLowerCase()})`
            : `Você está ${Math.abs(diff)} WPM abaixo da média da comunidade (${PERIOD_LABEL[period].toLowerCase()})`}
        </p>
      )}

      {data.myPosition != null && topPct != null && (
        <div className="mt-3 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            Posição aproximada no ranking de velocidade:{' '}
            <span className="font-bold text-foreground">
              {data.myPosition}º de {data.totalTypists}
            </span>
          </p>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={pctPos ?? undefined}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Posição no ranking: ${data.myPosition} de ${data.totalTypists}`}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${topPct}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {PERIOD_LABEL[period]} · {data.totalSessions} treinos confiáveis considerados
          </p>
        </div>
      )}
    </PortalCard>
  )
}
