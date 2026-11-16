import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { TrendingUp } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

interface XpHistoryRecord {
  created: string
  amount: number
  balance_after: number | null
}

const chartConfig = {
  xp: { label: 'XP acumulado', color: 'hsl(var(--primary))' },
} satisfies ChartConfig

/** Evolução do XP com o último saldo registrado de cada dia (xp_history.balance_after). */
export function StudentXpEvolutionChart() {
  const { user } = useAuth()
  const [records, setRecords] = useState<XpHistoryRecord[] | null>(null)

  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    pb.collection('xp_history')
      .getFullList<XpHistoryRecord>({
        filter: `user='${user.id}'`,
        sort: 'created',
        fields: 'created,amount,balance_after',
        requestKey: null,
      })
      .then((rows) => {
        if (!cancelled) setRecords(rows)
      })
      .catch((err) => {
        console.warn('Erro ao carregar histórico de XP:', err)
        if (!cancelled) setRecords([])
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  const points = useMemo(() => {
    const byDay = new Map<string, number>()
    for (const r of records ?? []) {
      if (typeof r.balance_after !== 'number') continue
      byDay.set(r.created.slice(0, 10), r.balance_after)
    }
    return [...byDay.entries()].map(([day, xp]) => ({
      day,
      label: day.split('-').reverse().slice(0, 2).join('/'),
      xp,
    }))
  }, [records])

  const latest = points.length > 0 ? points[points.length - 1].xp : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" /> Evolução de XP
        </CardTitle>
        <CardDescription>
          {latest !== null
            ? `XP atual: ${latest}`
            : 'Acompanhe como seu XP cresce ao longo do tempo.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {records === null ? (
          <Skeleton className="h-48 w-full" />
        ) : points.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Ainda não há registros de XP. Os pontos aparecem aqui conforme você ganha XP.
          </p>
        ) : points.length === 1 ? (
          <p className="text-sm text-muted-foreground">
            Há apenas 1 dia com registro de XP. O gráfico aparece quando houver pelo menos 2 dias de
            registros.
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="h-56 w-full">
            <AreaChart data={points} margin={{ left: 8, right: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={40} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                dataKey="xp"
                type="monotone"
                stroke="var(--color-xp)"
                fill="var(--color-xp)"
                fillOpacity={0.2}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
