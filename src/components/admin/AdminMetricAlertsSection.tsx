import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Bell,
  BellRing,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Power,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import {
  fetchCustomMetricAlerts,
  saveCustomMetricAlerts,
  evaluateAlerts,
  AVAILABLE_METRICS,
  type MetricAlertRule,
  type EvaluatedMetricAlert,
  type MetricKey,
  type AlertOperator,
} from '@/services/metricAlertsService'

interface AdminMetricAlertsSectionProps {
  currentDays?: number
}

export const AdminMetricAlertsSection: React.FC<AdminMetricAlertsSectionProps> = ({
  currentDays = 30,
}) => {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [rules, setRules] = useState<MetricAlertRule[]>([])
  const [evaluatedList, setEvaluatedList] = useState<EvaluatedMetricAlert[]>([])

  // Modal de criação / edição
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null)
  const [formMetric, setFormMetric] = useState<MetricKey>('posts_count')
  const [formOperator, setFormOperator] = useState<AlertOperator>('<')
  const [formTargetValue, setFormTargetValue] = useState<number>(10)
  const [formDays, setFormDays] = useState<7 | 30 | 90>(30)

  // Carregar regras e avaliar contra dados reais
  const loadAndEvaluate = async () => {
    setLoading(true)
    try {
      const savedRules = await fetchCustomMetricAlerts()
      setRules(savedRules)
      setEvaluating(true)
      const evals = await evaluateAlerts(savedRules)
      setEvaluatedList(evals)
    } catch (err) {
      console.error('[AdminMetricAlertsSection] Erro ao carregar alertas:', err)
      toast({
        title: 'Erro ao carregar regras',
        description: 'Não foi possível carregar as regras de alerta de métricas.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
      setEvaluating(false)
    }
  }

  useEffect(() => {
    loadAndEvaluate()
  }, [])

  const triggeredCount = evaluatedList.filter((e) => e.isTriggered).length

  // Abrir modal de criação
  const handleOpenCreate = () => {
    setEditingRuleId(null)
    setFormMetric('matriculas_count')
    setFormOperator('<')
    setFormTargetValue(5)
    setFormDays(30)
    setModalOpen(true)
  }

  // Abrir modal de edição
  const handleOpenEdit = (rule: MetricAlertRule) => {
    setEditingRuleId(rule.id)
    setFormMetric(rule.metric)
    setFormOperator(rule.operator)
    setFormTargetValue(rule.targetValue)
    setFormDays(rule.days)
    setModalOpen(true)
  }

  // Salvar regra (criar ou editar)
  const handleSaveRule = async () => {
    if (isNaN(formTargetValue) || formTargetValue < 0) {
      toast({
        title: 'Valor inválido',
        description: 'Informe um valor numérico válido para o alvo da regra.',
        variant: 'destructive',
      })
      return
    }

    try {
      let updated: MetricAlertRule[]
      if (editingRuleId) {
        updated = rules.map((r) =>
          r.id === editingRuleId
            ? {
                ...r,
                metric: formMetric,
                operator: formOperator,
                targetValue: Number(formTargetValue),
                days: formDays,
                updatedAt: new Date().toISOString(),
              }
            : r,
        )
      } else {
        const newRule: MetricAlertRule = {
          id: 'rule_' + Date.now(),
          metric: formMetric,
          operator: formOperator,
          targetValue: Number(formTargetValue),
          days: formDays,
          enabled: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        updated = [...rules, newRule]
      }

      await saveCustomMetricAlerts(updated)
      setRules(updated)
      setModalOpen(false)

      toast({
        title: editingRuleId ? 'Regra atualizada' : 'Regra de alerta criada',
        description: 'Avaliando dados reais com a nova configuração...',
      })

      // Reavalia imediatamente
      setEvaluating(true)
      const evals = await evaluateAlerts(updated)
      setEvaluatedList(evals)
      setEvaluating(false)
    } catch (err) {
      console.error('[AdminMetricAlertsSection] Erro ao salvar regra:', err)
      toast({
        title: 'Falha ao salvar regra',
        description: 'Verifique a conexão com o banco de dados.',
        variant: 'destructive',
      })
    }
  }

  // Excluir regra
  const handleDeleteRule = async (id: string) => {
    try {
      const updated = rules.filter((r) => r.id !== id)
      await saveCustomMetricAlerts(updated)
      setRules(updated)
      setEvaluatedList((prev) => prev.filter((e) => e.rule.id !== id))
      toast({
        title: 'Regra removida',
        description: 'A regra foi excluída com sucesso.',
      })
    } catch (err) {
      console.error('[AdminMetricAlertsSection] Erro ao excluir:', err)
    }
  }

  // Alternar ativo/inativo
  const handleToggleEnabled = async (rule: MetricAlertRule) => {
    try {
      const updated = rules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r))
      await saveCustomMetricAlerts(updated)
      setRules(updated)
      const evals = await evaluateAlerts(updated)
      setEvaluatedList(evals)
    } catch (err) {
      console.error('[AdminMetricAlertsSection] Erro ao alternar:', err)
    }
  }

  return (
    <Card className="border-amber-200/80 bg-gradient-to-b from-amber-50/20 via-white to-white shadow-sm dark:border-amber-900/40 dark:from-amber-950/10 dark:via-card dark:to-card">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                {triggeredCount > 0 ? (
                  <BellRing className="h-5 w-5 animate-bounce text-rose-600 dark:text-rose-400" />
                ) : (
                  <Bell className="h-5 w-5" />
                )}
              </div>
              <CardTitle className="text-lg font-black text-foreground">
                Alertas de Métricas Personalizadas
              </CardTitle>
              {triggeredCount > 0 ? (
                <Badge variant="destructive" className="font-bold text-xs">
                  {triggeredCount} {triggeredCount === 1 ? 'disparado' : 'disparados'}
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-emerald-300 text-emerald-700 bg-emerald-50 text-xs font-semibold"
                >
                  Tudo sob controle
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              Monitore desvios e metas operacionais (comunidade, matrículas, funil, receita e
              tráfego) com avaliação em tempo real.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadAndEvaluate}
              disabled={loading || evaluating}
              className="h-8 text-xs font-semibold"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${evaluating ? 'animate-spin' : ''}`} />
              Reavaliar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreate}
              className="h-8 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Novo Alerta
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading ? (
          <div className="py-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <RefreshCw className="h-4 w-4 animate-spin text-amber-600" />
            Carregando regras de alerta...
          </div>
        ) : evaluatedList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-amber-200 dark:border-amber-900/50 p-6 text-center space-y-2">
            <div className="mx-auto w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600">
              <Bell className="h-5 w-5" />
            </div>
            <div className="text-sm font-bold text-foreground">
              Nenhuma regra de alerta cadastrada
            </div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Defina gatilhos para ser avisado quando métricas cruciais caírem abaixo da meta ou
              ultrapassarem limites operacionais.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleOpenCreate}
              className="mt-2 text-xs font-bold text-amber-700 border-amber-300"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Criar Primeiro Alerta
            </Button>
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {evaluatedList.map((item) => {
              const { rule, isTriggered, currentValue, unit, formattedCurrent, message } = item
              const metricMeta = AVAILABLE_METRICS.find((m) => m.key === rule.metric)

              return (
                <div
                  key={rule.id}
                  className={`relative rounded-xl border p-3.5 transition-all shadow-2xs ${
                    isTriggered
                      ? 'border-rose-400 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/20'
                      : !rule.enabled
                        ? 'border-border/60 bg-muted/20 opacity-60'
                        : 'border-emerald-200/90 bg-emerald-50/20 dark:border-emerald-900/40 dark:bg-emerald-950/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-foreground">
                          {metricMeta?.label || rule.metric}
                        </span>
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                          {rule.days} dias
                        </Badge>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Condição:{' '}
                        <strong>
                          {rule.operator === '<'
                            ? 'menor que (<)'
                            : rule.operator === '>'
                              ? 'maior que (>)'
                              : 'igual a (=)'}
                        </strong>{' '}
                        {unit === 'currency'
                          ? `R$ ${rule.targetValue.toLocaleString('pt-BR')}`
                          : unit === 'percentage'
                            ? `${rule.targetValue}%`
                            : rule.targetValue.toLocaleString('pt-BR')}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground"
                        onClick={() => handleToggleEnabled(rule)}
                        title={rule.enabled ? 'Desativar regra' : 'Ativar regra'}
                      >
                        <Power
                          className={`h-3 w-3 ${rule.enabled ? 'text-emerald-600' : 'text-zinc-400'}`}
                        />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground"
                        onClick={() => handleOpenEdit(rule)}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/50"
                        onClick={() => handleDeleteRule(rule.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {/* Valor Atual e Status */}
                  <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                        Valor Real ({rule.days}d)
                      </span>
                      <div className="text-sm font-black text-foreground">{formattedCurrent}</div>
                    </div>

                    <div>
                      {isTriggered ? (
                        <Badge className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Disparado
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-emerald-300 bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" /> OK
                        </Badge>
                      )}
                    </div>
                  </div>

                  <p
                    className={`mt-2 text-[10px] font-medium leading-tight ${
                      isTriggered ? 'text-rose-700 dark:text-rose-400' : 'text-muted-foreground'
                    }`}
                  >
                    {message}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      {/* Modal de Criação / Edição de Regra */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              {editingRuleId ? 'Editar Regra de Alerta' : 'Nova Regra de Alerta de Métrica'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escolha a métrica, a condição e o limite para disparo do alerta no painel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Métrica</Label>
              <Select value={formMetric} onValueChange={(v) => setFormMetric(v as MetricKey)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_METRICS.map((m) => (
                    <SelectItem key={m.key} value={m.key} className="text-xs">
                      {m.label} (
                      {m.unit === 'currency' ? 'R$' : m.unit === 'percentage' ? '%' : 'Qtd'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Operador de Disparo</Label>
                <Select
                  value={formOperator}
                  onValueChange={(v) => setFormOperator(v as AlertOperator)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="<" className="text-xs">
                      Menor que (&lt;) - Alerta de queda
                    </SelectItem>
                    <SelectItem value=">" className="text-xs">
                      Maior que (&gt;) - Alerta de meta
                    </SelectItem>
                    <SelectItem value="=" className="text-xs">
                      Igual a (=)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Período de Análise</Label>
                <Select
                  value={String(formDays)}
                  onValueChange={(v) => setFormDays(Number(v) as 7 | 30 | 90)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7" className="text-xs">
                      Últimos 7 dias
                    </SelectItem>
                    <SelectItem value="30" className="text-xs">
                      Últimos 30 dias
                    </SelectItem>
                    <SelectItem value="90" className="text-xs">
                      Últimos 90 dias
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Valor-Alvo / Limite</Label>
              <Input
                type="number"
                className="h-9 text-xs"
                value={formTargetValue}
                onChange={(e) => setFormTargetValue(Number(e.target.value))}
                placeholder="Ex: 10"
              />
              <span className="text-[10px] text-muted-foreground block">
                Exemplo: disparar se as matrículas forem menores que 10 nos últimos 30 dias.
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveRule}
              className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
            >
              Salvar Regra
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
