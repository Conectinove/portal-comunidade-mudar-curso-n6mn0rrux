import React, { useState, useEffect } from 'react'
import pb from '@/lib/pocketbase/client'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Target,
  TrendingUp,
  DollarSign,
  UserPlus,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  History,
  Plus,
  RefreshCw,
  Download,
} from 'lucide-react'
import { toast } from 'sonner'

export interface SalesGoalRecord {
  id: string
  period_type: 'month' | 'week' | 'quarter'
  period_key: string // e.g. "2025-05"
  target_revenue: number
  achieved_revenue: number
  target_enrollments: number
  achieved_enrollments: number
  owner?: string
  status?: 'active' | 'achieved' | 'exceeded' | 'missed' | 'closed'
  notes?: string
  created: string
  updated: string
}

interface AdminSalesGoalsTabProps {
  userRole?: string
}

export const AdminSalesGoalsTab: React.FC<AdminSalesGoalsTabProps> = ({ userRole }) => {
  const isAdminMaster = userRole === 'admin_master'

  const [loading, setLoading] = useState(true)
  const [goals, setGoals] = useState<SalesGoalRecord[]>([])
  const [currentGoal, setCurrentGoal] = useState<SalesGoalRecord | null>(null)

  // Dados calculados em tempo real do mês atual
  const [confirmedRevenue, setConfirmedRevenue] = useState(0)
  const [confirmedEnrollments, setConfirmedEnrollments] = useState(0)

  // Modal de definição de meta
  const [modalOpen, setModalOpen] = useState(false)
  const [formPeriodKey, setFormPeriodKey] = useState('')
  const [formTargetRevenue, setFormTargetRevenue] = useState(25000)
  const [formTargetEnrollments, setFormTargetEnrollments] = useState(50)
  const [formNotes, setFormNotes] = useState('')
  const [savingGoal, setSavingGoal] = useState(false)

  const now = new Date()
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const fetchSalesData = async () => {
    setLoading(true)
    try {
      // 1. Obter metas cadastradas
      const goalsList = await pb.collection('sales_goals').getFullList({
        sort: '-period_key',
        requestKey: null,
      })
      const typedGoals = goalsList as unknown as SalesGoalRecord[]
      setGoals(typedGoals)

      const activeCur = typedGoals.find((g) => g.period_key === currentMonthKey) || null
      setCurrentGoal(activeCur)

      // 2. Calcular receita confirmada do mês (course_payments + enrollments pagos)
      const firstDayOfMonthIso = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

      const [paymentsRes, enrollmentsRes] = await Promise.allSettled([
        pb.collection('course_payments').getFullList({
          filter: `created >= "${firstDayOfMonthIso}" && (status = "confirmed" || status = "paid")`,
          requestKey: null,
        }),
        pb.collection('enrollments').getFullList({
          filter: `created >= "${firstDayOfMonthIso}" && status = "ativo"`,
          requestKey: null,
        }),
      ])

      let sumRevenue = 0
      if (paymentsRes.status === 'fulfilled') {
        paymentsRes.value.forEach((p: any) => {
          sumRevenue += Number(p.amount) || 0
        })
      }

      let countEnrollments = 0
      if (enrollmentsRes.status === 'fulfilled') {
        countEnrollments = enrollmentsRes.value.length
      }

      setConfirmedRevenue(sumRevenue)
      setConfirmedEnrollments(countEnrollments)

      // 3. Atualizar automaticamente a meta atual com o realizado
      if (activeCur && isAdminMaster) {
        let newStatus = activeCur.status || 'active'
        if (sumRevenue >= activeCur.target_revenue && activeCur.target_revenue > 0) {
          newStatus = sumRevenue > activeCur.target_revenue * 1.1 ? 'exceeded' : 'achieved'
        }
        if (
          activeCur.achieved_revenue !== sumRevenue ||
          activeCur.achieved_enrollments !== countEnrollments ||
          activeCur.status !== newStatus
        ) {
          await pb.collection('sales_goals').update(activeCur.id, {
            achieved_revenue: sumRevenue,
            achieved_enrollments: countEnrollments,
            status: newStatus,
          })
        }
      }
    } catch (err: any) {
      console.warn('Erro ao carregar metas de vendas:', err)
      toast.error('Não foi possível carregar as metas de vendas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSalesData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleOpenDefineModal = () => {
    setFormPeriodKey(currentMonthKey)
    if (currentGoal) {
      setFormTargetRevenue(currentGoal.target_revenue || 25000)
      setFormTargetEnrollments(currentGoal.target_enrollments || 50)
      setFormNotes(currentGoal.notes || '')
    } else {
      setFormTargetRevenue(25000)
      setFormTargetEnrollments(50)
      setFormNotes('')
    }
    setModalOpen(true)
  }

  const handleSaveGoal = async () => {
    if (!isAdminMaster) {
      toast.error('Apenas Administrador Master pode definir ou alterar metas.')
      return
    }
    setSavingGoal(true)
    try {
      const existing = goals.find((g) => g.period_key === formPeriodKey)
      if (existing) {
        await pb.collection('sales_goals').update(existing.id, {
          target_revenue: Number(formTargetRevenue) || 0,
          target_enrollments: Number(formTargetEnrollments) || 0,
          notes: formNotes,
        })
        toast.success(`Meta para o período ${formPeriodKey} atualizada!`)
      } else {
        await pb.collection('sales_goals').create({
          period_type: 'month',
          period_key: formPeriodKey,
          target_revenue: Number(formTargetRevenue) || 0,
          achieved_revenue: formPeriodKey === currentMonthKey ? confirmedRevenue : 0,
          target_enrollments: Number(formTargetEnrollments) || 0,
          achieved_enrollments: formPeriodKey === currentMonthKey ? confirmedEnrollments : 0,
          status: 'active',
          notes: formNotes,
        })
        toast.success(`Nova meta criada para o período ${formPeriodKey}!`)
      }
      setModalOpen(false)
      fetchSalesData()
    } catch (err: any) {
      toast.error(`Falha ao gravar meta: ${err?.message || 'Erro desconhecido'}`)
    } finally {
      setSavingGoal(false)
    }
  }

  // Cálculos de Projeção
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const daysPassed = Math.max(1, now.getDate())
  const daysRemaining = Math.max(0, daysInMonth - daysPassed)

  const dailyRevenueRate = confirmedRevenue / daysPassed
  const projectedRevenue = dailyRevenueRate * daysInMonth

  const dailyEnrollmentRate = confirmedEnrollments / daysPassed
  const projectedEnrollments = Math.round(dailyEnrollmentRate * daysInMonth)

  const targetRevenue = currentGoal?.target_revenue || 25000
  const targetEnrollments = currentGoal?.target_enrollments || 50

  const revenueProgressPct = Math.min(
    150,
    Math.round((confirmedRevenue / (targetRevenue || 1)) * 100),
  )
  const enrollmentsProgressPct = Math.min(
    150,
    Math.round((confirmedEnrollments / (targetEnrollments || 1)) * 100),
  )

  const revenueRemaining = Math.max(0, targetRevenue - confirmedRevenue)
  const enrollmentsRemaining = Math.max(0, targetEnrollments - confirmedEnrollments)

  return (
    <div className="space-y-6">
      {/* Topo / Header da Aba */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card p-5 rounded-2xl border shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-600">
              <Target className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold tracking-tight">Metas de Vendas & Faturamento</h2>
            <Badge variant="outline" className="text-xs">
              Mês Vigente: {currentMonthKey}
            </Badge>
            {!isAdminMaster && (
              <Badge variant="secondary" className="text-xs">
                Somente Leitura (Vendedor)
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Planejamento de receita e novas matrículas com projeção de ritmo diário e histórico de
            fechamento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSalesData}
            disabled={loading}
            className="text-xs h-9"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          {isAdminMaster ? (
            <Button
              size="sm"
              onClick={handleOpenDefineModal}
              className="text-xs h-9 bg-purple-600 hover:bg-purple-700 text-white font-medium"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Definir Meta
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled className="text-xs h-9 opacity-60">
              Definir Meta (Restrito Admin)
            </Button>
          )}
        </div>
      </div>

      {/* Grid de Cartões de Progresso do Mês Vigente */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Receita (R$) */}
        <Card className="border shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <DollarSign className="w-4 h-4" />
                </span>
                <CardTitle className="text-sm font-semibold">Meta de Receita Mensal</CardTitle>
              </div>
              <Badge
                variant={revenueProgressPct >= 100 ? 'default' : 'secondary'}
                className="text-xs font-mono"
              >
                {revenueProgressPct}% atingido
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Receita confirmada via Asaas / PIX / Cartão no mês atual.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-bold tracking-tight text-foreground">
                  R$ {confirmedRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-muted-foreground ml-2">
                  de R$ {targetRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                Faltam R$ {revenueRemaining.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>

            {/* Barra de Progresso */}
            <div className="space-y-1.5">
              <Progress value={Math.min(100, revenueProgressPct)} className="h-2.5 bg-muted" />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>0%</span>
                <span>Ritmo: R$ {dailyRevenueRate.toFixed(2)}/dia</span>
                <span>100%</span>
              </div>
            </div>

            {/* Bloco de Projeção */}
            <div className="p-3 rounded-xl bg-muted/40 border text-xs space-y-1">
              <div className="flex items-center justify-between font-medium">
                <span className="flex items-center gap-1.5 text-foreground">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                  Projeção para o Fim do Mês:
                </span>
                <span className="font-bold text-foreground font-mono">
                  R$ {projectedRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                No ritmo atual dos primeiros {daysPassed} dias, a previsão de fechamento é de{' '}
                <strong className="text-foreground">
                  {Math.round((projectedRevenue / (targetRevenue || 1)) * 100)}%
                </strong>{' '}
                da meta estabelecida ({daysRemaining} dias restantes).
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Matrículas (Nº) */}
        <Card className="border shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600">
                  <UserPlus className="w-4 h-4" />
                </span>
                <CardTitle className="text-sm font-semibold">Meta de Novas Matrículas</CardTitle>
              </div>
              <Badge
                variant={enrollmentsProgressPct >= 100 ? 'default' : 'secondary'}
                className="text-xs font-mono"
              >
                {enrollmentsProgressPct}% atingido
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Alunos com matrícula confirmada ou ativada no período vigente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-bold tracking-tight text-foreground font-mono">
                  {confirmedEnrollments}
                </span>
                <span className="text-xs text-muted-foreground ml-2">
                  de {targetEnrollments} alunos
                </span>
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                Faltam {enrollmentsRemaining} matrículas
              </span>
            </div>

            {/* Barra de Progresso */}
            <div className="space-y-1.5">
              <Progress value={Math.min(100, enrollmentsProgressPct)} className="h-2.5 bg-muted" />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>0%</span>
                <span>Ritmo: {dailyEnrollmentRate.toFixed(1)}/dia</span>
                <span>100%</span>
              </div>
            </div>

            {/* Bloco de Projeção */}
            <div className="p-3 rounded-xl bg-muted/40 border text-xs space-y-1">
              <div className="flex items-center justify-between font-medium">
                <span className="flex items-center gap-1.5 text-foreground">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  Projeção de Matrículas:
                </span>
                <span className="font-bold text-foreground font-mono">
                  ~{projectedEnrollments} alunos
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Manutenção do ritmo atual projeta fechar o mês em{' '}
                <strong className="text-foreground">
                  {Math.round((projectedEnrollments / (targetEnrollments || 1)) * 100)}%
                </strong>{' '}
                do volume contratual pretendido.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Consolidação de Vendas: Mês Atual vs. 3 Meses Anteriores, Top Cursos e Exportação */}
      <Card className="border shadow-xs bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <CardTitle className="text-base font-bold">
                  Consolidação Trimestral de Vendas (Mês Atual vs. 3 Meses Anteriores)
                </CardTitle>
              </div>
              <CardDescription className="text-xs mt-1">
                Visão unificada de faturamento, ticket médio, novas matrículas e conversão por canal
                com exportação executiva em CSV.
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const header = [
                  'Mês',
                  'Meta Faturamento (R$)',
                  'Faturamento Realizado (R$)',
                  'Meta Matrículas',
                  'Matrículas Realizadas',
                  'Ticket Médio (R$)',
                  'Status',
                ]
                const rows = goals.slice(0, 4).map((g) => {
                  const isCur = g.period_key === currentMonthKey
                  const rev = isCur ? confirmedRevenue : g.achieved_revenue || 0
                  const enr = isCur ? confirmedEnrollments : g.achieved_enrollments || 0
                  const tm = enr > 0 ? (rev / enr).toFixed(2).replace('.', ',') : '0,00'
                  return [
                    `"${g.period_key}"`,
                    `"${(g.target_revenue || 0).toFixed(2).replace('.', ',')}"`,
                    `"${rev.toFixed(2).replace('.', ',')}"`,
                    `"${g.target_enrollments || 0}"`,
                    `"${enr}"`,
                    `"${tm}"`,
                    `"${g.status || 'active'}"`,
                  ]
                })
                const csvData =
                  '\uFEFF' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
                const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `consolidado-vendas-trimestral-${new Date().toISOString().slice(0, 10)}.csv`
                document.body.appendChild(a)
                a.click()
                document.body.removeChild(a)
                toast.success('Relatório trimestral consolidado exportado com sucesso!')
              }}
              className="text-xs h-8 gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Consolidado CSV
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Bloco 1: Mês Atual */}
            <div className="p-3.5 rounded-xl border bg-emerald-500/[0.04] border-emerald-500/20 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span>{currentMonthKey} (Atual)</span>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-300"
                >
                  Em curso
                </Badge>
              </div>
              <div className="text-xl font-black text-foreground">
                R$ {confirmedRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-muted-foreground flex justify-between">
                <span>{confirmedEnrollments} matrículas</span>
                <span>
                  TM: R${' '}
                  {(confirmedEnrollments > 0
                    ? confirmedRevenue / confirmedEnrollments
                    : 0
                  ).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Meses -1, -2, -3 */}
            {[1, 2, 3].map((mOffset) => {
              const d = new Date(now.getFullYear(), now.getMonth() - mOffset, 1)
              const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
              const pastGoal = goals.find((g) => g.period_key === key)
              const rev = pastGoal?.achieved_revenue || 0
              const enr = pastGoal?.achieved_enrollments || 0
              const tm = enr > 0 ? rev / enr : 0

              return (
                <div key={key} className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>{key}</span>
                    <span className="text-[10px] uppercase font-mono">
                      {pastGoal?.status || 'Fechado'}
                    </span>
                  </div>
                  <div className="text-xl font-black text-foreground">
                    R$ {rev.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-muted-foreground flex justify-between">
                    <span>{enr} matrículas</span>
                    <span>TM: R$ {tm.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Meses Anteriores */}
      <Card className="border shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-purple-600" />
              <CardTitle className="text-base font-bold">
                Histórico de Metas & Fechamentos
              </CardTitle>
            </div>
            <span className="text-xs text-muted-foreground">
              Total de {goals.length} períodos registrados
            </span>
          </div>
          <CardDescription className="text-xs">
            Acompanhamento mensal comparando meta estipulada vs. realizada com selos de status
            (Atingido / Superado / Perdido / Em andamento).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-y">
                <tr>
                  <th className="py-2.5 px-3">Período</th>
                  <th className="py-2.5 px-3">Meta Receita (R$)</th>
                  <th className="py-2.5 px-3">Realizado (R$)</th>
                  <th className="py-2.5 px-3">Meta Matrículas</th>
                  <th className="py-2.5 px-3">Realizado (Matrículas)</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {goals.map((g) => {
                  const isCurrent = g.period_key === currentMonthKey
                  const revDone = isCurrent ? confirmedRevenue : g.achieved_revenue || 0
                  const enrDone = isCurrent ? confirmedEnrollments : g.achieved_enrollments || 0
                  const pct = Math.round((revDone / (g.target_revenue || 1)) * 100)

                  let badgeColor = 'bg-slate-500/10 text-slate-700 dark:text-slate-300'
                  let badgeText = 'Ativa'

                  if (isCurrent) {
                    badgeColor = 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200'
                    badgeText = 'Em andamento'
                  } else if (revDone >= g.target_revenue * 1.05) {
                    badgeColor =
                      'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200'
                    badgeText = 'Superado'
                  } else if (revDone >= g.target_revenue) {
                    badgeColor =
                      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200'
                    badgeText = 'Atingido'
                  } else {
                    badgeColor = 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200'
                    badgeText = 'Perdido'
                  }

                  return (
                    <tr
                      key={g.id}
                      className={
                        isCurrent ? 'bg-purple-50/40 dark:bg-purple-950/20 font-medium' : ''
                      }
                    >
                      <td className="py-3 px-3 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="font-mono">{g.period_key}</span>
                        {isCurrent && (
                          <Badge
                            variant="outline"
                            className="text-[10px] py-0 px-1 bg-purple-500/10 text-purple-600 border-purple-300"
                          >
                            Atual
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono">
                        R$ {g.target_revenue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold">
                        R$ {revDone.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}{' '}
                        <span className="text-[10px] text-muted-foreground font-normal">
                          ({pct}%)
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono">{g.target_enrollments || 0}</td>
                      <td className="py-3 px-3 font-mono">{enrDone}</td>
                      <td className="py-3 px-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-semibold ${badgeColor}`}
                        >
                          {badgeText}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-muted-foreground truncate max-w-xs">
                        {g.notes || '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal: Definir / Ajustar Meta */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Target className="w-4 h-4 text-purple-600" />
              Definir Meta de Vendas
            </DialogTitle>
            <DialogDescription className="text-xs">
              Estipule os alvos comerciais de faturamento e volume de alunos para o período.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Mês / Período (formato AAAA-MM)</Label>
              <Input
                type="text"
                placeholder="2025-05"
                value={formPeriodKey}
                onChange={(e) => setFormPeriodKey(e.target.value)}
                className="text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Meta de Faturamento (R$)</Label>
              <Input
                type="number"
                step="500"
                value={formTargetRevenue}
                onChange={(e) => setFormTargetRevenue(Number(e.target.value))}
                className="text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Meta de Novas Matrículas (Nº de alunos)</Label>
              <Input
                type="number"
                step="5"
                value={formTargetEnrollments}
                onChange={(e) => setFormTargetEnrollments(Number(e.target.value))}
                className="text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Observações e Estratégia Comercial</Label>
              <Input
                type="text"
                placeholder="Foco em campanhas de bolsas e tráfego pago da turma nova"
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="text-xs"
              />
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
              onClick={handleSaveGoal}
              disabled={savingGoal || !formPeriodKey.trim()}
              className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-medium"
            >
              {savingGoal ? 'Salvando...' : 'Salvar Meta'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
