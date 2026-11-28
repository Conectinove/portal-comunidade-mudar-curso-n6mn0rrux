/**
 * Aba "Funil de Conversão" da /gestao — baseada em DADOS REAIS:
 * - central_post_events (view → read_complete → product_click → checkout_open → checkout_purchase)
 * - crm_leads (pipeline por status/origem)
 * - course_payments (status confirmed, soma amount)
 * - Metas do mês em sales_funnel_goals — salvar/editar direto na aba
 */
import { useCallback, useEffect, useState } from 'react'
import {
  Eye,
  BookOpen,
  MousePointerClick,
  ShoppingCart,
  CreditCard,
  RefreshCw,
  TrendingUp,
  Users,
  ArrowDown,
  Pencil,
  Save,
  X,
  Target,
  Loader2,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { SkeletonCardRows, EmptyState } from '@/components/design/PortalPrimitives'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  getConversionFunnelReport,
  getMonthToDateActuals,
  type ConversionFunnelPeriodDays,
  type ConversionFunnelReport,
} from '@/services/conversionFunnelService'
import {
  getFunnelGoal,
  saveFunnelGoal,
  calculateGoalProgress,
  getCurrentMonthPeriod,
  type SalesFunnelGoalRecord,
} from '@/services/salesFunnelGoalsService'

const STAGE_ICONS = {
  view: Eye,
  read_complete: BookOpen,
  product_click: MousePointerClick,
  checkout_open: ShoppingCart,
  checkout_purchase: CreditCard,
} as const

const STAGE_COLORS = {
  view: {
    bar: 'bg-violet-500',
    soft: 'bg-violet-50 dark:bg-violet-950/30',
    text: 'text-violet-700 dark:text-violet-300',
  },
  read_complete: {
    bar: 'bg-indigo-500',
    soft: 'bg-indigo-50 dark:bg-indigo-950/30',
    text: 'text-indigo-700 dark:text-indigo-300',
  },
  product_click: {
    bar: 'bg-blue-500',
    soft: 'bg-blue-50 dark:bg-blue-950/30',
    text: 'text-blue-700 dark:text-blue-300',
  },
  checkout_open: {
    bar: 'bg-amber-500',
    soft: 'bg-amber-50 dark:bg-amber-950/30',
    text: 'text-amber-700 dark:text-amber-300',
  },
  checkout_purchase: {
    bar: 'bg-emerald-500',
    soft: 'bg-emerald-50 dark:bg-emerald-950/30',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
} as const

function formatNumber(n: number): string {
  return new Intl.NumberFormat('pt-BR').format(n)
}

function formatBRL(n: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
}

const GOAL_FIELDS: Array<{
  key: keyof Pick<
    SalesFunnelGoalRecord,
    | 'target_views'
    | 'target_read_complete'
    | 'target_product_clicks'
    | 'target_checkout_opens'
    | 'target_purchases'
    | 'target_revenue_brl'
  >
  label: string
}> = [
  { key: 'target_views', label: 'Meta de Visualizações' },
  { key: 'target_read_complete', label: 'Meta de Leituras Completas' },
  { key: 'target_product_clicks', label: 'Meta de Cliques no Produto' },
  { key: 'target_checkout_opens', label: 'Meta de Checkouts Abertos' },
  { key: 'target_purchases', label: 'Meta de Compras' },
  { key: 'target_revenue_brl', label: 'Meta de Receita (R$)' },
]

export function AdminConversionFunnelTab() {
  const [periodDays, setPeriodDays] = useState<ConversionFunnelPeriodDays>(30)
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<ConversionFunnelReport | null>(null)
  const [monthActuals, setMonthActuals] = useState({
    views: 0,
    readComplete: 0,
    productClicks: 0,
    checkoutOpens: 0,
    purchases: 0,
    revenue: 0,
  })
  const [goal, setGoal] = useState<SalesFunnelGoalRecord | null>(null)
  const [editingGoal, setEditingGoal] = useState(false)
  const [savingGoal, setSavingGoal] = useState(false)
  const [goalForm, setGoalForm] = useState({
    target_views: 1000,
    target_read_complete: 400,
    target_product_clicks: 200,
    target_checkout_opens: 80,
    target_purchases: 25,
    target_revenue_brl: 5000,
    notes: '',
  })

  const loadData = useCallback(async (days: ConversionFunnelPeriodDays) => {
    try {
      setLoading(true)
      const [rep, gl, mtd] = await Promise.all([
        getConversionFunnelReport(days),
        getFunnelGoal(getCurrentMonthPeriod()),
        getMonthToDateActuals(),
      ])
      setReport(rep)
      setMonthActuals(mtd)
      setGoal(gl)
      if (gl) {
        setGoalForm({
          target_views: gl.target_views,
          target_read_complete: gl.target_read_complete,
          target_product_clicks: gl.target_product_clicks,
          target_checkout_opens: gl.target_checkout_opens,
          target_purchases: gl.target_purchases,
          target_revenue_brl: gl.target_revenue_brl,
          notes: gl.notes || '',
        })
      }
    } catch {
      toast.error('Erro ao carregar dados do funil de conversão.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData(periodDays)
  }, [periodDays, loadData])

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSavingGoal(true)
      const saved = await saveFunnelGoal({ period_month: getCurrentMonthPeriod(), ...goalForm })
      setGoal(saved)
      setEditingGoal(false)
      toast.success('Metas do mês salvas com sucesso! 🎯')
    } catch {
      toast.error('Erro ao salvar as metas. Verifique os valores informados.')
    } finally {
      setSavingGoal(false)
    }
  }

  const startEditGoal = () => {
    if (goal) {
      setGoalForm({
        target_views: goal.target_views,
        target_read_complete: goal.target_read_complete,
        target_product_clicks: goal.target_product_clicks,
        target_checkout_opens: goal.target_checkout_opens,
        target_purchases: goal.target_purchases,
        target_revenue_brl: goal.target_revenue_brl,
        notes: goal.notes || '',
      })
    }
    setEditingGoal(true)
  }

  if (loading && !report) {
    return (
      <div className="space-y-4">
        <SkeletonCardRows rows={4} />
        <SkeletonCardRows rows={3} />
      </div>
    )
  }

  if (!report) return null

  const goalActuals = monthActuals
  const goalProgress = calculateGoalProgress(goal, goalActuals, getCurrentMonthPeriod())

  return (
    <div className="space-y-6">
      {/* Cabeçalho com seletor de período */}
      <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs bg-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-xs">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground">
                Funil de Conversão
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Jornada real do conteúdo ao pagamento: Central → produto → checkout → compra
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div
              className="flex items-center bg-muted/60 p-1 rounded-2xl border"
              role="group"
              aria-label="Período do funil"
            >
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPeriodDays(d)}
                  aria-pressed={periodDays === d}
                  className={cn(
                    'min-h-[44px] min-w-[52px] px-3 rounded-xl text-xs font-black transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    periodDays === d
                      ? 'bg-white shadow text-violet-700 dark:bg-card dark:text-violet-300'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {d} dias
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => void loadData(periodDays)}
              disabled={loading}
              aria-label="Atualizar dados do funil"
              className="rounded-xl h-11 w-11 border-violet-200 dark:border-violet-800"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </Button>
          </div>
        </div>
      </Card>

      {/* Funil visual por etapa */}
      {report.totalViews === 0 && report.totalReadComplete === 0 && !report.hasEventData ? (
        <EmptyState
          icon={<TrendingUp className="h-5 w-5" />}
          title="Sem eventos no período"
          description={`Nenhum evento do conteúdo (views, leituras, cliques e compras) registrado nos últimos ${periodDays} dias. Os eventos são gravados automaticamente conforme os visitantes navegam nos posts da Central.`}
        />
      ) : (
        <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs bg-card space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b">
            <h3 className="text-sm font-black text-foreground">Etapas do funil</h3>
            <Badge
              variant="outline"
              className="text-[11px] font-black border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
            >
              {periodDays} dias
            </Badge>
          </div>

          {report.stages.map((stage, idx) => {
            const Icon = STAGE_ICONS[stage.type]
            const colors = STAGE_COLORS[stage.type]
            const widthPct =
              idx === 0
                ? 100
                : Math.max(4, Math.round((stage.count / Math.max(report.totalViews, 1)) * 100))
            return (
              <div key={stage.type}>
                {idx > 0 && (
                  <div className="flex items-center gap-1.5 pl-6 py-1.5 text-[11px] font-bold text-muted-foreground">
                    <ArrowDown className="h-3 w-3" />
                    Conversão da etapa: {stage.stepConversionPct}%
                  </div>
                )}
                <div
                  className={cn(
                    'rounded-2xl border border-border/60 p-4 transition-colors',
                    colors.soft,
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs',
                          colors.bar,
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-foreground truncate">{stage.label}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {stage.description}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <strong className="text-lg sm:text-xl font-black text-foreground block">
                        {formatNumber(stage.count)}
                      </strong>
                      <span className={cn('text-[11px] font-bold', colors.text)}>
                        {idx === 0 ? 'base do funil' : `${stage.totalConversionPct}% do total`}
                      </span>
                    </div>
                  </div>
                  <Progress value={widthPct} className="mt-3 h-2 bg-background/60" />
                </div>
              </div>
            )
          })}

          {report.totalViews > 0 && report.totalCheckoutPurchase === 0 && (
            <p className="pt-3 text-[11px] text-muted-foreground">
              Nenhuma compra confirmada via checkout_purchase no período — acompanhe a etapa de
              checkout aberto para ver onde a jornada está travando.
            </p>
          )}
        </Card>
      )}

      {/* Metas do mês (realizado vs meta) */}
      <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs bg-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-foreground">Metas do mês</h3>
                <Badge
                  variant="outline"
                  className="text-xs font-bold border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300"
                >
                  {goalProgress.periodMonth}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Realizado vs meta com ritmo diário ({goalProgress.daysPassed}/
                {goalProgress.daysInMonth} dias)
              </p>
            </div>
          </div>
          {!editingGoal ? (
            <Button
              variant="outline"
              size="sm"
              onClick={startEditGoal}
              className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 border-violet-200 hover:bg-violet-50 dark:hover:bg-violet-950/40"
            >
              <Pencil className="h-3.5 w-3.5 text-violet-600" />
              {goal ? 'Editar metas' : 'Definir metas do mês'}
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditingGoal(false)}
              className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
              Cancelar
            </Button>
          )}
        </div>

        {editingGoal ? (
          <form onSubmit={handleSaveGoal} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {GOAL_FIELDS.map((f) => (
                <div key={f.key} className="space-y-1.5">
                  <label
                    htmlFor={`goal-${f.key}`}
                    className="text-[11px] font-bold text-muted-foreground uppercase"
                  >
                    {f.label}
                  </label>
                  <Input
                    id={`goal-${f.key}`}
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={goalForm[f.key]}
                    onChange={(e) =>
                      setGoalForm({ ...goalForm, [f.key]: Number(e.target.value) || 0 })
                    }
                    className="h-11 text-sm rounded-xl"
                    required
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingGoal(false)}
                className="min-h-[44px] rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingGoal}
                className="min-h-[44px] rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
              >
                {savingGoal ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Salvar metas do mês
              </Button>
            </div>
          </form>
        ) : goal ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1 font-semibold text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />≥ 100% (atingida)
              </span>
              <span className="flex items-center gap-1 font-semibold text-amber-600">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                70% – 99% (em ritmo)
              </span>
              <span className="flex items-center gap-1 font-semibold text-rose-600">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                &lt; 70% (atenção)
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {goalProgress.items.map((item) => {
                const displayPct = Math.min(item.percentage, 200)
                const badgeClass =
                  item.statusColor === 'green'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300'
                    : item.statusColor === 'amber'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300'
                const barClass =
                  item.statusColor === 'green'
                    ? '[&>div]:bg-emerald-600'
                    : item.statusColor === 'amber'
                      ? '[&>div]:bg-amber-500'
                      : '[&>div]:bg-rose-500'
                return (
                  <div
                    key={item.key}
                    className="p-4 rounded-xl border bg-card/70 hover:bg-card transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-foreground">{item.label}</span>
                      <Badge
                        variant="outline"
                        className={cn('text-[10px] font-black border', badgeClass)}
                      >
                        {item.percentage}%
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs gap-2">
                        <span className="text-lg font-black text-foreground">
                          {formatNumber(item.actual)}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-semibold">
                          meta: <strong>{formatNumber(item.target)}</strong>
                        </span>
                      </div>
                      <Progress value={displayPct} className={cn('h-2 rounded-full', barClass)} />
                    </div>
                    <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3 text-violet-500" />
                        Projeção do mês:
                      </span>
                      <strong className="text-foreground">
                        {formatNumber(item.projectedMonthEnd)}
                      </strong>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<Target className="h-5 w-5" />}
            title="Nenhuma meta definida para este mês"
            description="Defina as metas mensais do funil para acompanhar realizado vs meta, % atingido e projeção de fim de mês."
            action={
              <Button
                onClick={startEditGoal}
                className="min-h-[44px] rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white"
              >
                Definir metas de {goalProgress.periodMonth}
              </Button>
            }
          />
        )}
      </Card>

      {/* Resumo de leads e pagamentos do período */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs bg-card space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-600" />
            <h3 className="text-sm font-black text-foreground">
              Leads do CRM no período ({periodDays} dias)
            </h3>
          </div>
          {report.leads.total === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Nenhum lead no período"
              description="Nenhum lead foi criado no CRM nos últimos dias. Novos leads aparecem aqui automaticamente."
            />
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <strong className="text-2xl font-black text-foreground">
                  {formatNumber(report.leads.total)}
                </strong>
                <span className="text-xs text-muted-foreground">
                  leads · {report.leads.ganhos} ganhos · {report.leads.perdidos} perdidos
                </span>
              </div>
              <div className="space-y-2 pt-1">
                {Object.entries(report.leads.byStatus)
                  .sort((a, b) => b[1] - a[1])
                  .map(([status, count]) => (
                    <div key={status} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground capitalize">
                          {status.replace('_', ' ')}
                        </span>
                        <span className="text-muted-foreground font-semibold">{count}</span>
                      </div>
                      <Progress
                        value={Math.round((count / report.leads.total) * 100)}
                        className="h-1.5"
                      />
                    </div>
                  ))}
              </div>
              <div className="pt-3 border-t">
                <p className="text-[11px] font-bold text-muted-foreground uppercase mb-2">
                  Por origem
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(report.leads.byOrigem)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 8)
                    .map(([origem, count]) => (
                      <Badge
                        key={origem}
                        variant="outline"
                        className="text-[10px] font-bold border-border/70"
                      >
                        {origem}: {count}
                      </Badge>
                    ))}
                </div>
              </div>
            </>
          )}
        </Card>

        <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs bg-card space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-black text-foreground">
              Pagamentos no período ({periodDays} dias)
            </h3>
          </div>
          {report.payments.totalRecords === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-5 w-5" />}
              title="Nenhum pagamento no período"
              description="Nenhuma cobrança foi gerada nos últimos dias. Pagamentos via checkout (Asaas) aparecem aqui com status e valor."
            />
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <strong className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {formatBRL(report.payments.confirmedAmount)}
                </strong>
                <span className="text-xs text-muted-foreground">
                  receita confirmada ({report.payments.confirmedCount} pagamentos)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl border bg-muted/20">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Pendentes</p>
                  <strong className="text-base font-black text-foreground">
                    {report.payments.pendingCount}
                  </strong>
                </div>
                <div className="p-3 rounded-xl border bg-muted/20">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">
                    Total gerado
                  </p>
                  <strong className="text-base font-black text-foreground">
                    {formatBRL(report.payments.allAmount)}
                  </strong>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                A receita confirmada entra no cálculo de "Receita" das metas do mês (campo Receita
                de course_payments com status confirmado).
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}

export default AdminConversionFunnelTab
