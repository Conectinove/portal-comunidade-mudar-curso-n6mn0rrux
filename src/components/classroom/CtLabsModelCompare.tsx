import { useMemo, useState } from 'react'
import { GitCompareArrows, Trophy, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { AiModelRunRecord } from '@/services/aiModelRuns'

type Props = {
  runs: AiModelRunRecord[]
  onApplyRun: (run: AiModelRunRecord) => void
}

type MetricRow = {
  key: string
  label: string
  higherIsBetter: boolean
  get: (r: AiModelRunRecord) => number
}

const METRIC_ROWS: MetricRow[] = [
  { key: 'score', label: 'Pontuação', higherIsBetter: true, get: (r) => r.score },
  {
    key: 'completeness',
    label: 'Completude (%)',
    higherIsBetter: true,
    get: (r) => r.metrics?.completenessPct ?? 0,
  },
  { key: 'words', label: 'Palavras', higherIsBetter: true, get: (r) => r.metrics?.wordCount ?? 0 },
  {
    key: 'sections',
    label: 'Seções estruturadas',
    higherIsBetter: true,
    get: (r) => r.metrics?.structuredSections ?? 0,
  },
  {
    key: 'temperature',
    label: 'Temperatura',
    higherIsBetter: false,
    get: (r) => r.params?.temperature ?? 0,
  },
  {
    key: 'blockCount',
    label: 'Blocos por seção',
    higherIsBetter: false,
    get: (r) => r.params?.blockCount ?? 0,
  },
  {
    key: 'detailLevel',
    label: 'Nível de detalhe',
    higherIsBetter: false,
    get: (r) => r.params?.detailLevel ?? 0,
  },
  {
    key: 'exerciseCount',
    label: 'Nº de exercícios',
    higherIsBetter: false,
    get: (r) => r.params?.exerciseCount ?? 0,
  },
]

export function CtLabsModelCompare({ runs, onApplyRun }: Props) {
  const candidates = useMemo(
    () => runs.slice().reverse(), // mais recentes primeiro
    [runs],
  )
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 4 ? prev : [...prev, id],
    )
  }

  const selectedRuns = candidates.filter((c) => selected.includes(c.id))

  const handleApplyWinner = () => {
    if (selectedRuns.length < 2) {
      toast.error('Selecione pelo menos duas configurações para comparar.')
      return
    }
    const winner = selectedRuns.reduce((a, b) => (b.score > a.score ? b : a))
    onApplyRun(winner)
  }

  if (candidates.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
        <GitCompareArrows className="mx-auto h-8 w-8 text-muted-foreground/50" />
        <h4 className="mt-2 text-sm font-bold text-foreground">Poucas execuções salvas</h4>
        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
          A comparação lado a lado precisa de pelo menos duas gerações salvas. Rode a Busca de
          Hiperparâmetros ou complete aulas com IA e volte aqui para comparar os resultados.
        </p>
      </div>
    )
  }

  const bestScore = selectedRuns.length ? Math.max(...selectedRuns.map((r) => r.score)) : 0

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-card p-4 sm:p-5">
        <h4 className="text-sm font-bold text-foreground sm:text-base">
          1. Selecione as configurações
        </h4>
        <p className="mt-1 text-xs text-muted-foreground">
          Escolha de 2 a 4 gerações salvas para comparar parâmetros e resultados lado a lado.
        </p>
        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
          {candidates.map((c) => {
            const isSel = selected.includes(c.id)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  className={cn(
                    'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition',
                    isSel
                      ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/10'
                      : 'bg-background hover:bg-accent',
                  )}
                >
                  <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                    {c.lessonTitle} · {c.params?.module_title || '—'}
                  </span>
                  <span className="shrink-0 font-mono text-muted-foreground">
                    {c.score > 0 ? `${c.score} pts` : '—'}
                  </span>
                  <Badge variant={isSel ? 'default' : 'outline'} className="shrink-0">
                    {isSel ? 'Selecionada' : 'Selecionar'}
                  </Badge>
                </button>
              </li>
            )
          })}
        </ul>
        {selected.length > 0 && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            {selected.length} de 4 selecionadas ·{' '}
            <button
              type="button"
              className="font-bold text-violet-600 underline-offset-2 hover:underline"
              onClick={() => setSelected([])}
            >
              limpar seleção
            </button>
          </p>
        )}
      </div>

      {selectedRuns.length >= 2 && (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <h4 className="text-sm font-bold text-foreground">2. Comparação lado a lado</h4>
            <Button className="h-11 gap-1.5" onClick={handleApplyWinner}>
              <Play className="h-4 w-4" /> Aplicar vencedor
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2 font-bold text-muted-foreground">Critério</th>
                  {selectedRuns.map((s) => {
                    const isWinner = s.score === bestScore
                    return (
                      <th
                        key={s.id}
                        className={cn(
                          'px-3 py-2 font-bold',
                          isWinner && 'bg-emerald-50 dark:bg-emerald-500/10',
                        )}
                      >
                        <span className="flex items-center gap-1">
                          {isWinner && <Trophy className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                          <span className="max-w-[140px] truncate" title={s.lessonTitle}>
                            {s.lessonTitle} ({s.score} pts)
                          </span>
                        </span>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {METRIC_ROWS.map((row) => {
                  const values = selectedRuns.map((r) => row.get(r))
                  const bestVal = row.higherIsBetter ? Math.max(...values) : Math.min(...values)
                  const tie = new Set(values).size === 1
                  return (
                    <tr key={row.key} className="border-t">
                      <td className="px-3 py-2 font-semibold text-muted-foreground">{row.label}</td>
                      {values.map((v, i) => {
                        const isBest = !tie && v === bestVal
                        return (
                          <td
                            key={i}
                            className={cn(
                              'px-3 py-2',
                              isBest &&
                                'bg-emerald-50 font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
                            )}
                          >
                            {v}
                            {isBest && selectedRuns.length > 1 && (
                              <span className="ml-1" title="Melhor valor">
                                ✓
                              </span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default CtLabsModelCompare
