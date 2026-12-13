// Dashboard Financeiro (/gestao → aba "Dashboard Financeiro") — Frente 1
// Gráficos reais de course_payments: receita por mês, por método e por curso,
// com totais no topo (receita total, do mês, ticket médio, pendentes).
import { useCallback, useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { Wallet, CalendarDays, Ticket, Clock, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { formatBRL } from '@/lib/utils'
import { fetchFinancialDashboard, type FinancialDashboardData } from '@/services/financialDashboard'

const PIE_COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6']

export function FinancialDashboard() {
  const { toast } = useToast()
  const [data, setData] = useState<FinancialDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [months, setMonths] = useState(12)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await fetchFinancialDashboard(months)
      setData(d)
    } catch (err) {
      console.error('[dashboard-financeiro] falha ao carregar:', err)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os dados financeiros.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [months, toast])

  useEffect(() => {
    load()
  }, [load])

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    )
  }

  const totals = data?.totals
  const hasData = Boolean(data && data.totals.payments_count > 0)

  return (
    <div className="space-y-4">
      {/* Controles */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black">Dashboard Financeiro</h2>
        <div className="flex items-center gap-2">
          <select
            aria-label="Período"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="h-9 rounded-lg border bg-background px-2 text-xs font-bold"
          >
            <option value={6}>Últimos 6 meses</option>
            <option value={12}>Últimos 12 meses</option>
          </select>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={'h-4 w-4' + (loading ? ' animate-spin' : '')} />
            Atualizar
          </Button>
          {data && (
            <Badge variant="outline" className="text-[10px] font-bold">
              {data.source === 'server' ? 'agregado no servidor' : 'agregado no navegador'}
            </Badge>
          )}
        </div>
      </div>

      {/* Totais no topo */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground">Receita total</CardTitle>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black">{formatBRL(totals?.total_revenue || 0)}</p>
            <p className="text-xs text-muted-foreground">
              {totals?.payments_count || 0} pagamentos confirmados
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground">
              Receita do mês
            </CardTitle>
            <CalendarDays className="h-4 w-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black">{formatBRL(totals?.month_revenue || 0)}</p>
            <p className="text-xs text-muted-foreground">mês corrente</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground">Ticket médio</CardTitle>
            <Ticket className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black">{formatBRL(totals?.average_ticket || 0)}</p>
            <p className="text-xs text-muted-foreground">por pagamento confirmado</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground">
              Pagamentos pendentes
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-black">{totals?.pending_count || 0}</p>
            <p className="text-xs text-muted-foreground">
              {formatBRL(totals?.pending_amount || 0)} a receber
            </p>
          </CardContent>
        </Card>
      </div>

      {!hasData ? (
        <Card>
          <CardContent className="py-14 text-center">
            <p className="font-bold">Nenhum pagamento confirmado no período</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Assim que houver vendas confirmadas (course_payments com status pago), os gráficos
              aparecem aqui.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Receita por mês */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-black">Receita por mês</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data?.monthly || []}
                    margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="finRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="label" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={70}
                      tickFormatter={(v: number) => 'R$ ' + v.toLocaleString('pt-BR')}
                    />
                    <Tooltip
                      formatter={(value) => [formatBRL(Number(value)), 'Receita']}
                      labelFormatter={(l) => 'Mês: ' + String(l)}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                      fill="url(#finRevGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Por categoria do curso (courses.category) */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-black">Receita por categoria do curso</CardTitle>
            </CardHeader>
            <CardContent>
              {(data?.byCategory || []).length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhuma categoria com receita no período.
                </p>
              ) : (
                <>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data?.byCategory || []}
                          dataKey="total"
                          nameKey="category"
                          innerRadius={55}
                          outerRadius={95}
                          paddingAngle={3}
                          label={(entry: { category?: string }) => entry.category || ''}
                        >
                          {(data?.byCategory || []).map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [formatBRL(Number(value)), String(name)]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(data?.byCategory || []).map((c, i) => (
                      <Badge key={c.category} variant="outline" className="gap-1.5">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                        />
                        {c.category} · {formatBRL(c.total)} ({c.count})
                      </Badge>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Por método de pagamento */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-black">Por método de pagamento</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.byMethod || []}
                        dataKey="total"
                        nameKey="label"
                        innerRadius={55}
                        outerRadius={95}
                        paddingAngle={3}
                        label={(entry: { label?: string }) => entry.label || ''}
                      >
                        {(data?.byMethod || []).map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [formatBRL(Number(value)), String(name)]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(data?.byMethod || []).map((m, i) => (
                    <Badge key={m.method} variant="outline" className="gap-1.5">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                      />
                      {m.label} · {formatBRL(m.total)} ({m.count})
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Por curso */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-black">Receita por curso</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data?.byCourse || []}
                      layout="vertical"
                      margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-muted"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        fontSize={11}
                        tickFormatter={(v: number) => 'R$ ' + v.toLocaleString('pt-BR')}
                      />
                      <YAxis
                        type="category"
                        dataKey="course_title"
                        width={140}
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip formatter={(value) => [formatBRL(Number(value)), 'Receita']} />
                      <Bar dataKey="total" fill="#10b981" radius={[0, 6, 6, 0]} barSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

export default FinancialDashboard
