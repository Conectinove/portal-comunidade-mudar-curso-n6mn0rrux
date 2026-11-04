import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  QrCode,
  FileText,
  Download,
  Calendar,
  RefreshCw,
  ShoppingBag,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react'
import {
  fetchSalesReport,
  exportSalesReportToCsv,
  SalesReportSummary,
  SalesReportFilter,
} from '@/services/salesReportService'

interface SalesReportDashboardBlockProps {
  isAdminMaster: boolean
}

export function SalesReportDashboardBlock({ isAdminMaster }: SalesReportDashboardBlockProps) {
  const [period, setPeriod] = useState<SalesReportFilter['period']>('30d')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(true)
  const [summary, setSummary] = useState<SalesReportSummary | null>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await fetchSalesReport({
        period,
        startDate: period === 'custom' ? startDate : undefined,
        endDate: period === 'custom' ? endDate : undefined,
      })
      setSummary(data)
    } catch (err) {
      console.error('Erro ao carregar relatório de vendas:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdminMaster) {
      loadData()
    }
  }, [period, isAdminMaster])

  if (!isAdminMaster) {
    return null
  }

  const periodLabel =
    period === '7d'
      ? 'Últimos 7 dias'
      : period === '30d'
        ? 'Últimos 30 dias'
        : period === '90d'
          ? 'Últimos 90 dias'
          : `Customizado (${startDate || 'Início'} até ${endDate || 'Hoje'})`

  const handleExportCsv = () => {
    if (!summary) return
    exportSalesReportToCsv(summary, periodLabel)
  }

  return (
    <Card className="border-emerald-500/30 bg-gradient-to-br from-card via-card to-emerald-950/10 shadow-lg">
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg font-bold text-foreground">
                  Relatório de Vendas e Matrículas
                </CardTitle>
                <Badge
                  variant="outline"
                  className="text-xs bg-emerald-500/10 text-emerald-400 border-emerald-500/30 gap-1"
                >
                  <ShieldCheck className="w-3 h-3" /> Exclusivo Master
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Receita consolidada, volume de matrículas, ticket médio e distribuição por curso e
                meio de pagamento
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-muted/60 p-1 rounded-lg border border-border/60 text-xs">
              <button
                type="button"
                onClick={() => setPeriod('7d')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  period === '7d'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                7D
              </button>
              <button
                type="button"
                onClick={() => setPeriod('30d')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  period === '30d'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                30D
              </button>
              <button
                type="button"
                onClick={() => setPeriod('90d')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  period === '90d'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                90D
              </button>
              <button
                type="button"
                onClick={() => setPeriod('custom')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  period === 'custom'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Personalizado
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={loading}
              className="h-8 gap-1.5 text-xs border-border"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>

            <Button
              variant="default"
              size="sm"
              onClick={handleExportCsv}
              disabled={loading || !summary || summary.totalSales === 0}
              className="h-8 gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </Button>
          </div>
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 pt-2 text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> De:
            </span>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-7 w-36 text-xs"
            />
            <span className="text-muted-foreground">Até:</span>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-7 w-36 text-xs"
            />
            <Button size="sm" variant="secondary" onClick={loadData} className="h-7 text-xs">
              Aplicar
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
            <p className="text-xs">Consolidando transações e matrículas...</p>
          </div>
        ) : !summary || summary.totalSales === 0 ? (
          <div className="py-8 text-center space-y-2 border border-dashed border-border/60 rounded-lg p-6">
            <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-sm font-semibold text-foreground">
              Nenhuma venda registrada no período
            </p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Nenhum pagamento confirmado foi localizado nas coleções de pagamentos e matrículas
              para o filtro selecionado ({periodLabel}).
            </p>
          </div>
        ) : (
          <>
            {/* Cards de Métricas Principais */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
                <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
                  <span>Receita Total</span>
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-foreground">
                  R$ {summary.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Faturamento bruto liquidado
                </p>
              </div>

              <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20">
                <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
                  <span>Matrículas & Vendas</span>
                  <ShoppingBag className="w-4 h-4 text-primary" />
                </div>
                <div className="text-2xl font-bold text-foreground">{summary.totalSales}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Inscrições com pagamento confirmado
                </p>
              </div>

              <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20">
                <div className="flex items-center justify-between text-muted-foreground text-xs mb-1">
                  <span>Ticket Médio</span>
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-bold text-foreground">
                  R$ {summary.averageTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Valor médio por aluno matriculado
                </p>
              </div>
            </div>

            {/* Distribuição: Por Curso e Por Meio de Pagamento */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Cursos mais vendidos */}
              <div className="p-3.5 rounded-lg border border-border/60 bg-card space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Vendas por Curso</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {summary.salesByCourse.length} Cursos
                  </Badge>
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {summary.salesByCourse.slice(0, 6).map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs py-1 border-b border-border/30 last:border-none"
                    >
                      <div
                        className="truncate max-w-[210px] font-medium text-foreground"
                        title={c.courseTitle}
                      >
                        {c.courseTitle}
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <span className="text-muted-foreground text-[11px]">{c.count} un.</span>
                        <span className="font-semibold text-emerald-500">
                          R$ {c.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Meios de Pagamento */}
              <div className="p-3.5 rounded-lg border border-border/60 bg-card space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>Métodos de Pagamento</span>
                  <Badge variant="secondary" className="text-[10px]">
                    Mix de Conversão
                  </Badge>
                </h4>
                <div className="space-y-2">
                  {summary.salesByMethod.map((m, idx) => {
                    const isPix = m.method === 'pix'
                    const isCard = m.method === 'cartao'
                    const isBoleto = m.method === 'boleto'
                    const label = isPix
                      ? 'PIX'
                      : isCard
                        ? 'Cartão de Crédito'
                        : isBoleto
                          ? 'Boleto Bancário'
                          : 'Carnê / Outro'
                    const Icon = isPix ? QrCode : isCard ? CreditCard : FileText

                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 font-medium text-foreground">
                            <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                            {label}
                          </span>
                          <span className="text-muted-foreground font-mono">
                            {m.count} ({m.percentage}%) • R${' '}
                            {m.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                          </span>
                        </div>
                        <div className="w-full bg-muted/60 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isPix ? 'bg-emerald-500' : isCard ? 'bg-sky-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, m.percentage)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Últimas Transações */}
            {summary.recentSales.length > 0 && (
              <div className="border border-border/60 rounded-lg overflow-hidden">
                <div className="bg-muted/40 px-3 py-2 border-b border-border/50 text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Últimas Matrículas / Transações Confirmadas</span>
                  <span className="text-muted-foreground font-normal text-[11px]">
                    Mostrando até 15
                  </span>
                </div>
                <div className="divide-y divide-border/40 text-xs max-h-48 overflow-y-auto">
                  {summary.recentSales.map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 flex items-center justify-between gap-2 hover:bg-muted/20 transition-colors"
                    >
                      <div className="truncate max-w-[240px]">
                        <p className="font-medium text-foreground truncate">{s.courseTitle}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {s.studentName || s.studentEmail || 'Aluno Registrado'} •{' '}
                          {new Date(s.date).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="outline" className="text-[10px] uppercase font-mono">
                          {s.method}
                        </Badge>
                        <span className="font-semibold text-emerald-500 font-mono">
                          R$ {s.amount.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
