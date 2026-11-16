import { useMemo } from 'react'
import { LineChart, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AiModelRunRecord } from '@/services/aiModelRuns'

type Props = {
  runs: AiModelRunRecord[]
  onRefreshRuns: () => void
}

const W = 640
const H = 260
const PAD_L = 44
const PAD_R = 16
const PAD_T = 20
const PAD_B = 44

export function CtLabsLearningCurve({ runs, onRefreshRuns }: Props) {
  const scored = useMemo(
    () =>
      runs
        .filter((r) => r.score > 0 || (r.sections && Object.keys(r.sections).length > 0))
        .slice()
        .reverse(), // ordem cronológica: mais antigo -> mais novo
    [runs],
  )

  if (scored.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
        <LineChart className="mx-auto h-8 w-8 text-muted-foreground/50" />
        <h4 className="mt-2 text-sm font-bold text-foreground">Sem execuções suficientes</h4>
        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
          A curva de aprendizado aparece quando houver gerações salvas. Rode uma{' '}
          <strong>Busca de Hiperparâmetros</strong> na primeira sub-aba para começar a acompanhar a
          evolução da qualidade ao longo das tentativas.
        </p>
        <Button variant="outline" className="mt-4 h-11 gap-1.5" onClick={onRefreshRuns}>
          <RefreshCw className="h-4 w-4" /> Atualizar dados
        </Button>
      </div>
    )
  }

  const scores = scored.map((r) => r.score)
  const maxScore = Math.max(...scores, 10)
  const minScore = Math.min(...scores, 0)
  const span = Math.max(1, maxScore - minScore)

  const x = (i: number) =>
    PAD_L +
    (scored.length === 1
      ? (W - PAD_L - PAD_R) / 2
      : ((W - PAD_L - PAD_R) * i) / (scored.length - 1))
  const y = (s: number) => PAD_T + (H - PAD_T - PAD_B) * (1 - (s - minScore) / span)

  const path = scored
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(r.score).toFixed(1)}`)
    .join(' ')
  const areaPath = `${path} L${x(scored.length - 1).toFixed(1)},${H - PAD_B} L${x(0).toFixed(1)},${H - PAD_B} Z`
  const bestIdx = scores.indexOf(Math.max(...scores))

  const labelEvery = Math.max(1, Math.ceil(scored.length / 8))

  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-foreground sm:text-base">
          Curva de Aprendizado das Gerações
        </h4>
        <Button variant="ghost" className="h-11 gap-1.5 px-3 text-xs" onClick={onRefreshRuns}>
          <RefreshCw className="h-4 w-4" /> Atualizar
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Pontuação de cada geração salva, da mais antiga (esquerda) à mais recente (direita). Toque
        nos pontos para ver os detalhes.
      </p>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[520px]"
          role="img"
          aria-label="Gráfico de linha da pontuação das gerações ao longo das tentativas"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const gy = PAD_T + (H - PAD_T - PAD_B) * frac
            const val = maxScore - span * frac
            return (
              <g key={frac}>
                <line
                  x1={PAD_L}
                  x2={W - PAD_R}
                  y1={gy}
                  y2={gy}
                  className="stroke-border"
                  strokeWidth="1"
                />
                <text
                  x={PAD_L - 6}
                  y={gy + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px]"
                >
                  {Math.round(val)}
                </text>
              </g>
            )
          })}

          <path d={areaPath} className="fill-violet-500/10" />
          <path
            d={path}
            fill="none"
            className="stroke-violet-600 dark:stroke-violet-400"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {scored.map((r, i) => (
            <g key={r.id}>
              <circle
                cx={x(i)}
                cy={y(r.score)}
                r={i === bestIdx ? 6 : 4}
                className={
                  i === bestIdx ? 'fill-emerald-500' : 'fill-violet-600 dark:fill-violet-400'
                }
              >
                <title>{`Tentativa ${i + 1} — ${r.score} pts — ${r.lessonTitle}`}</title>
              </circle>
              {i === bestIdx && (
                <text
                  x={x(i)}
                  y={y(r.score) - 12}
                  textAnchor="middle"
                  className="fill-emerald-600 text-[10px] font-bold"
                >
                  Melhor
                </text>
              )}
            </g>
          ))}

          {scored.map((r, i) =>
            i % labelEvery === 0 || i === scored.length - 1 ? (
              <text
                key={`x-${r.id}`}
                x={x(i)}
                y={H - PAD_B + 18}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px]"
              >
                {i + 1}
              </text>
            ) : null,
          )}
          <text
            x={(W + PAD_L) / 2}
            y={H - 6}
            textAnchor="middle"
            className="fill-muted-foreground text-[11px] font-bold"
          >
            Tentativa (ordem cronológica)
          </text>
          <text
            x={14}
            y={(H - PAD_B + PAD_T) / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${(H - PAD_B + PAD_T) / 2})`}
            className="fill-muted-foreground text-[11px] font-bold"
          >
            Pontuação
          </text>
        </svg>
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        {scored.length} geração(ões) salva(s) · Melhor pontuação:{' '}
        <strong className="text-emerald-600">{Math.max(...scores)} pts</strong> · Última:{' '}
        {scores[scores.length - 1]} pts
      </p>
    </div>
  )
}

export default CtLabsLearningCurve
