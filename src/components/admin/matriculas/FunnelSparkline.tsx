import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts'
import { cn } from '@/lib/utils'

export interface FunnelSparklineProps {
  /** Série de até 7 pontos {date, value} da métrica */
  data: Array<{ date: string; value: number }>
  /** Cor da linha (identidade da métrica) */
  color: string
  className?: string
}

/**
 * Micro-sparkline discreta (sem eixos, sem tooltip) de até 7 pontos,
 * renderizada dentro dos cards de métrica do Kanban do funil.
 * Some silenciosamente quando não há dados históricos.
 */
export function FunnelSparkline({ data, color, className }: FunnelSparklineProps) {
  if (!data || data.length < 2) return null

  return (
    <div
      className={cn('h-5 w-full mt-1 opacity-80 hover:opacity-100 transition-opacity', className)}
      title="Evolução dos últimos snapshots no histórico do funil"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
