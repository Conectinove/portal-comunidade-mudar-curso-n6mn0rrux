import React, { useState, useEffect } from 'react'
import {
  Target,
  TrendingUp,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  Calendar,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/hooks/use-toast'
import {
  getFunnelGoal,
  saveFunnelGoal,
  calculateGoalProgress,
  getCurrentMonthPeriod,
  type SalesFunnelGoalRecord,
  type GoalProgressItem,
} from '@/services/salesFunnelGoalsService'

interface AdminFunnelGoalsCardProps {
  actuals: {
    views: number
    readComplete: number
    productClicks: number
    checkoutOpens: number
    purchases: number
    revenue: number
  }
  onGoalsUpdated?: (goal: SalesFunnelGoalRecord | null) => void
}

export function AdminFunnelGoalsCard({ actuals, onGoalsUpdated }: AdminFunnelGoalsCardProps) {
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(getCurrentMonthPeriod())
  const [goalRecord, setGoalRecord] = useState<SalesFunnelGoalRecord | null>(null)

  // Formulário de edição
  const [formData, setFormData] = useState({
    target_views: 1000,
    target_read_complete: 400,
    target_product_clicks: 200,
    target_checkout_opens: 80,
    target_purchases: 25,
    target_revenue_brl: 5000,
    notes: '',
  })

  const loadGoal = async (month: string) => {
    setLoading(true)
    try {
      const data = await getFunnelGoal(month)
      setGoalRecord(data)
      if (data) {
        setFormData({
          target_views: data.target_views,
          target_read_complete: data.target_read_complete,
          target_product_clicks: data.target_product_clicks,
          target_checkout_opens: data.target_checkout_opens,
          target_purchases: data.target_purchases,
          target_revenue_brl: data.target_revenue_brl,
          notes: data.notes || '',
        })
      }
      onGoalsUpdated?.(data)
    } catch {
      toast({
        title: 'Erro ao carregar metas',
        description: 'Não foi possível carregar as metas do mês.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadGoal(currentMonth)
  }, [currentMonth])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const saved = await saveFunnelGoal({
        period_month: currentMonth,
        ...formData,
      })
      setGoalRecord(saved)
      setEditing(false)
      onGoalsUpdated?.(saved)
      toast({
        title: 'Metas salvas com sucesso! 🎯',
        description: `Metas do período ${currentMonth} atualizadas.`,
      })
    } catch {
      toast({
        title: 'Erro ao salvar metas',
        description: 'Verifique os valores informados.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const progressData = calculateGoalProgress(goalRecord, actuals, currentMonth)

  const formatNumber = (num: number, isCurrency = false) => {
    if (isCurrency) {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num)
    }
    return new Intl.NumberFormat('pt-BR').format(num)
  }

  const getBadgeClass = (status: GoalProgressItem['statusColor']) => {
    switch (status) {
      case 'green':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300'
      case 'amber':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300'
      case 'red':
      default:
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300'
    }
  }

  const getProgressColorClass = (status: GoalProgressItem['statusColor']) => {
    switch (status) {
      case 'green':
        return '[&>div]:bg-emerald-600'
      case 'amber':
        return '[&>div]:bg-amber-500'
      case 'red':
      default:
        return '[&>div]:bg-rose-500'
    }
  }

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-5 bg-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-foreground">Metas do Funil de Vendas</h3>
              <Badge variant="outline" className="text-xs font-bold border-violet-200">
                {currentMonth}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Acompanhamento mensal: realizado vs meta, % atingido e projeção para o fim do mês com
              ritmo diário ({progressData.daysPassed}/{progressData.daysInMonth} dias).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!editing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
              className="rounded-xl text-xs font-bold gap-1.5 h-8 border-violet-200 hover:bg-violet-50 dark:hover:bg-violet-950/40"
            >
              <Edit3 className="h-3.5 w-3.5 text-violet-600" />
              Editar Metas
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditing(false)}
              className="rounded-xl text-xs font-bold gap-1.5 h-8 text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
              Cancelar
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4 pt-1 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground uppercase">
                Meta de Visualizações (Views)
              </label>
              <Input
                type="number"
                min="0"
                value={formData.target_views}
                onChange={(e) =>
                  setFormData({ ...formData, target_views: Number(e.target.value) || 0 })
                }
                className="h-9 text-xs rounded-xl"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground uppercase">
                Meta de Leituras Completas
              </label>
              <Input
                type="number"
                min="0"
                value={formData.target_read_complete}
                onChange={(e) =>
                  setFormData({ ...formData, target_read_complete: Number(e.target.value) || 0 })
                }
                className="h-9 text-xs rounded-xl"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground uppercase">
                Meta de Cliques no Produto
              </label>
              <Input
                type="number"
                min="0"
                value={formData.target_product_clicks}
                onChange={(e) =>
                  setFormData({ ...formData, target_product_clicks: Number(e.target.value) || 0 })
                }
                className="h-9 text-xs rounded-xl"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground uppercase">
                Meta de Checkouts Abertos
              </label>
              <Input
                type="number"
                min="0"
                value={formData.target_checkout_opens}
                onChange={(e) =>
                  setFormData({ ...formData, target_checkout_opens: Number(e.target.value) || 0 })
                }
                className="h-9 text-xs rounded-xl"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground uppercase">
                Meta de Cobranças Geradas
              </label>
              <Input
                type="number"
                min="0"
                value={formData.target_purchases}
                onChange={(e) =>
                  setFormData({ ...formData, target_purchases: Number(e.target.value) || 0 })
                }
                className="h-9 text-xs rounded-xl"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground uppercase">
                Meta de Receita (R$)
              </label>
              <Input
                type="number"
                min="0"
                step="50"
                value={formData.target_revenue_brl}
                onChange={(e) =>
                  setFormData({ ...formData, target_revenue_brl: Number(e.target.value) || 0 })
                }
                className="h-9 text-xs rounded-xl font-bold"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditing(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5 shadow-xs"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Salvando...' : 'Salvar Metas do Mês'}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Legenda dos destaques */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pb-1">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-semibold text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />≥ 100% (Atingida)
              </span>
              <span className="flex items-center gap-1 font-semibold text-amber-600">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                70% – 99% (Em ritmo)
              </span>
              <span className="flex items-center gap-1 font-semibold text-rose-600">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                &lt; 70% (Atenção)
              </span>
            </div>
            <span>
              Ritmo diário baseado em <strong>{progressData.daysPassed}</strong> de{' '}
              <strong>{progressData.daysInMonth}</strong> dias decorridos
            </span>
          </div>

          {/* Grid com as 6 métricas de metas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {progressData.items.map((item) => {
              const displayPct = Math.min(item.percentage, 200)
              return (
                <div
                  key={item.key}
                  className="p-4 rounded-xl border bg-card/70 hover:bg-card transition-all space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-foreground">{item.label}</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-black border ${getBadgeClass(item.statusColor)}`}
                    >
                      {item.percentage}%
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-xl font-black text-foreground">
                        {formatNumber(item.actual, item.isCurrency)}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-semibold">
                        meta: <strong>{formatNumber(item.target, item.isCurrency)}</strong>
                      </span>
                    </div>

                    <Progress
                      value={displayPct}
                      className={`h-2 rounded-full ${getProgressColorClass(item.statusColor)}`}
                    />
                  </div>

                  <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <TrendingUp className="h-3 w-3 text-violet-500" />
                      Projeção mês:
                    </span>
                    <strong className="text-foreground">
                      {formatNumber(item.projectedMonthEnd, item.isCurrency)}
                    </strong>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Card>
  )
}

export default AdminFunnelGoalsCard
