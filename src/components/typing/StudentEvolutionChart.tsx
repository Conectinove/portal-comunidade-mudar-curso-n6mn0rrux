// Gráfico leve em SVG: linha do tempo de WPM e precisão por sessão.
// Sem dependências externas — path poligonal + pontos + grade.

export interface EvolutionPoint {
  label: string // ex: "05/12"
  wpm: number
  accuracy: number
}

interface StudentEvolutionChartProps {
  points: EvolutionPoint[]
  className?: string
}

const W = 560
const H = 220
const PAD_X = 34
const PAD_TOP = 14
const PAD_BOTTOM = 26

function buildPath(values: number[], max: number): string {
  if (values.length === 0) return ''
  const innerW = W - PAD_X * 2
  const innerH = H - PAD_TOP - PAD_BOTTOM
  const step = values.length === 1 ? 0 : innerW / (values.length - 1)
  return values
    .map((v, i) => {
      const x = PAD_X + i * step
      const y = PAD_TOP + innerH - (Math.min(v, max) / max) * innerH
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function StudentEvolutionChart({ points, className }: StudentEvolutionChartProps) {
  if (points.length === 0) return null

  const maxWpm = Math.max(60, ...points.map((p) => p.wpm)) * 1.1
  const innerH = H - PAD_TOP - PAD_BOTTOM
  const innerW = W - PAD_X * 2
  const step = points.length === 1 ? 0 : innerW / (points.length - 1)

  const wpmPath = buildPath(
    points.map((p) => p.wpm),
    maxWpm,
  )
  const accPath = buildPath(
    points.map((p) => p.accuracy),
    100,
  )

  const yFor = (v: number, max: number) => PAD_TOP + innerH - (Math.min(v, max) / max) * innerH
  const xFor = (i: number) => PAD_X + i * step

  const gridYs = [0, 0.25, 0.5, 0.75, 1].map((f) => PAD_TOP + innerH * f)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label="Gráfico de evolução de WPM e precisão do aluno"
    >
      {/* grade */}
      {gridYs.map((y) => (
        <line
          key={y}
          x1={PAD_X}
          x2={W - PAD_X}
          y1={y}
          y2={y}
          className="stroke-neutral-200 dark:stroke-neutral-800"
          strokeWidth="1"
        />
      ))}

      {/* WPM (área + linha) */}
      {points.length > 1 && (
        <path
          d={`${wpmPath} L${xFor(points.length - 1).toFixed(1)},${(PAD_TOP + innerH).toFixed(1)} L${PAD_X},${(PAD_TOP + innerH).toFixed(1)} Z`}
          className="fill-violet-500/10"
        />
      )}
      <path
        d={wpmPath}
        className="stroke-violet-600 dark:stroke-violet-400"
        strokeWidth="2"
        fill="none"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <circle
          key={`w-${p.label}-${i}`}
          cx={xFor(i)}
          cy={yFor(p.wpm, maxWpm)}
          r="3"
          className="fill-violet-600 dark:fill-violet-400"
        >
          <title>{`${p.label}: ${p.wpm} WPM · ${p.accuracy}%`}</title>
        </circle>
      ))}

      {/* Precisão (linha tracejada) */}
      <path
        d={accPath}
        className="stroke-emerald-500 dark:stroke-emerald-400"
        strokeWidth="2"
        strokeDasharray="5 4"
        fill="none"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <circle
          key={`a-${p.label}-${i}`}
          cx={xFor(i)}
          cy={yFor(p.accuracy, 100)}
          r="2.5"
          className="fill-emerald-500 dark:fill-emerald-400"
        >
          <title>{`${p.label}: ${p.accuracy}% precisão`}</title>
        </circle>
      ))}

      {/* Eixo Y do WPM */}
      {[0, maxWpm / 2, maxWpm].map((v, i) => (
        <text
          key={`y-${i}`}
          x={PAD_X - 6}
          y={yFor(v, maxWpm) + 3}
          textAnchor="end"
          className="fill-neutral-400 text-[9px]"
        >
          {Math.round(v)}
        </text>
      ))}

      {/* Labels do eixo X (máx. 8) */}
      {points.map((p, i) => {
        const every = Math.ceil(points.length / 8)
        if (i % every !== 0 && i !== points.length - 1) return null
        return (
          <text
            key={`x-${p.label}-${i}`}
            x={xFor(i)}
            y={H - 8}
            textAnchor="middle"
            className="fill-neutral-400 text-[9px]"
          >
            {p.label}
          </text>
        )
      })}
    </svg>
  )
}
