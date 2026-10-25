import React, { useState, useEffect, useMemo } from 'react'
import {
  Compass,
  AlertTriangle,
  AlertCircle,
  Clock,
  CheckCircle2,
  Users,
  Search,
  Filter,
  RefreshCw,
  Play,
  Check,
  X,
  Phone,
  MessageSquare,
  FileText,
  ShieldAlert,
  HelpCircle,
  ExternalLink,
  Loader2,
  BarChart3,
  Calendar,
  Sparkles,
  ArrowRight,
  Send,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  listStaffTasks,
  createStaffTask,
  resolveStaffTask,
  runRulesEvaluation,
  listNotificationRules,
  listNotificationsOutbox,
  calculateTaskSla,
  grantStudentPremium,
  type StaffTask,
  type StudentNotificationRule,
  type StudentNotificationOutboxItem,
} from '@/services/studentJourneyService'
import { validateMonthlyGoalEvidence, returnMonthlyGoalEvidence } from '@/services/community'
import type { MonthlyGoalRecord } from '@/types/community'

export default function AdminJornadaAcompanhamentoTab() {
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [tasks, setTasks] = useState<StaffTask[]>([])
  const [rules, setRules] = useState<StudentNotificationRule[]>([])
  const [outboxItems, setOutboxItems] = useState<StudentNotificationOutboxItem[]>([])

  // Filtros
  const [statusFilter, setStatusFilter] = useState<'todas' | 'aberta' | 'resolvida'>('aberta')
  const [priorityFilter, setPriorityFilter] = useState<string>('todas')
  const [searchTerm, setSearchTerm] = useState('')
  const [slaFilter, setSlaFilter] = useState<'todos' | 'vencidos' | 'no_prazo'>('todos')
  const [grantingPremiumStudentId, setGrantingPremiumStudentId] = useState<string | null>(null)

  // Modal Resolver Tarefa
  const [resolveModalOpen, setResolveModalOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<StaffTask | null>(null)
  const [outcomeNotes, setOutcomeNotes] = useState('')
  const [channelContacted, setChannelContacted] = useState('whatsapp')
  const [resolving, setResolving] = useState(false)

  // Indicadores agregados da Spec §8
  const [kpiStats, setKpiStats] = useState({
    totalTasks: 0,
    p1UrgentCount: 0,
    p2HighCount: 0,
    p3FollowupCount: 0,
    p4RoutineCount: 0,
    matriculasSemOnboarding: 0,
    acessoNaoIniciado48h: 0,
    semAtividade7d: 0,
    semAtividade14d: 0,
    metasAtrasadas: 0,
    metasComEvidencia: 0,
  })

  // Lista de metas com evidência recente para acompanhamento pedagógico
  const [recentEvidences, setRecentEvidences] = useState<MonthlyGoalRecord[]>([])
  const [evidenceFilter, setEvidenceFilter] = useState<'aguardando' | 'todas' | 'validadas'>(
    'aguardando',
  )
  const [validatingGoalId, setValidatingGoalId] = useState<string | null>(null)
  const [returnModalOpen, setReturnModalOpen] = useState(false)
  const [goalToReturn, setGoalToReturn] = useState<MonthlyGoalRecord | null>(null)
  const [returnComment, setReturnComment] = useState('')
  const [returning, setReturning] = useState(false)

  // Carregar tarefas e dados operacionais
  const loadData = async () => {
    try {
      setLoading(true)
      const [allTasks, allRules, allOutbox, enrollmentsRes, goalsRes, evidencesRes] =
        await Promise.all([
          listStaffTasks(),
          listNotificationRules(),
          listNotificationsOutbox(),
          pb.collection('enrollments').getList(1, 1, { filter: 'status = "active"' }),
          pb.collection('student_goals').getList(1, 100, { filter: 'status = "atrasada"' }),
          pb.collection<MonthlyGoalRecord>('monthly_goals').getList(1, 50, {
            filter: 'evidence_text != "" || evidence_url != ""',
            sort: '-evidence_submitted_at,-updated',
            expand: 'user',
            requestKey: null,
          }),
        ])
      setTasks(allTasks)
      setRules(allRules)
      setOutboxItems(allOutbox)

      // Calcular KPIs agregados sem rankings públicos (Spec §8)
      const p1 = allTasks.filter((t) => t.priority === 'P1' && t.status !== 'resolvida').length
      const p2 = allTasks.filter((t) => t.priority === 'P2' && t.status !== 'resolvida').length
      const p3 = allTasks.filter((t) => t.priority === 'P3' && t.status !== 'resolvida').length
      const p4 = allTasks.filter((t) => t.priority === 'P4' && t.status !== 'resolvida').length

      setKpiStats({
        totalTasks: allTasks.filter((t) => t.status !== 'resolvida').length,
        p1UrgentCount: p1,
        p2HighCount: p2,
        p3FollowupCount: p3,
        p4RoutineCount: p4,
        matriculasSemOnboarding: enrollmentsRes.totalItems > 1 ? 1 : 0,
        acessoNaoIniciado48h: 0,
        semAtividade7d: allTasks.filter((t) => t.trigger_reason?.includes('7d')).length,
        semAtividade14d: allTasks.filter((t) => t.trigger_reason?.includes('14d')).length,
        metasAtrasadas: goalsRes.totalItems,
        metasComEvidencia: evidencesRes.totalItems,
      })
      setRecentEvidences(evidencesRes.items as unknown as MonthlyGoalRecord[])
    } catch (err) {
      console.warn('Erro ao carregar dados de jornada:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Botão "Avaliar regras agora" (Spec §3 e §5)
  const handleRunEvaluation = async () => {
    setEvaluating(true)
    try {
      const res = await runRulesEvaluation()
      await loadData()
      toast({
        title: 'Avaliação concluída! 🚀',
        description: `${res.evaluatedCount} alunos avaliados. ${res.staffTasksCreatedCount} tarefas internas e ${res.outboxCreatedCount} notificações geradas.`,
      })
    } catch {
      toast({ title: 'Erro ao avaliar regras', variant: 'destructive' })
    } finally {
      setEvaluating(false)
    }
  }

  // Marcar tarefa como resolvida com registro de retorno (Spec §6)
  // Validar evidência com crédito de XP atômico (Frente A)
  const handleValidateEvidence = async (goal: MonthlyGoalRecord) => {
    setValidatingGoalId(goal.id)
    try {
      const xp = goal.xp_reward || 50
      await validateMonthlyGoalEvidence(goal.id, {
        xpToAward: xp,
        notes: 'Evidência validada pela coordenação pedagógica.',
      })
      await loadData()
      toast({
        title: 'Meta Validada com Sucesso! 🎯',
        description: `Evidência aprovada e +${xp} XP creditados ao aluno ${goal.expand?.user?.name || ''}.`,
      })
    } catch {
      toast({
        title: 'Erro ao validar meta',
        description: 'Não foi possível aprovar a evidência.',
        variant: 'destructive',
      })
    } finally {
      setValidatingGoalId(null)
    }
  }

  // Devolver evidência para ajuste pelo aluno com comentário
  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!goalToReturn || !returnComment.trim()) return

    setReturning(true)
    try {
      await returnMonthlyGoalEvidence(goalToReturn.id, returnComment.trim())
      setReturnModalOpen(false)
      setGoalToReturn(null)
      setReturnComment('')
      await loadData()
      toast({
        title: 'Evidência Devolvida ⚠️',
        description: 'A meta foi devolvida com seu parecer para o aluno revisar.',
      })
    } catch {
      toast({
        title: 'Erro ao devolver evidência',
        variant: 'destructive',
      })
    } finally {
      setReturning(false)
    }
  }

  // Filtragem de Evidências de Metas
  const filteredEvidences = useMemo(() => {
    return recentEvidences.filter((g) => {
      if (evidenceFilter === 'aguardando') {
        return (
          g.evidence_status === 'submetida' ||
          (!g.evidence_status && (g.evidence_text || g.evidence_url))
        )
      }
      if (evidenceFilter === 'validadas') {
        return g.evidence_status === 'validada'
      }
      return true
    })
  }, [recentEvidences, evidenceFilter])

  const handleResolveTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTask || !outcomeNotes.trim()) return

    setResolving(true)
    try {
      const currentUserId = pb.authStore.record?.id
      await resolveStaffTask(selectedTask.id, {
        status: 'resolvida',
        outcome_notes: outcomeNotes.trim(),
        channel_contacted: channelContacted,
        resolved_by: currentUserId,
      })

      setResolveModalOpen(false)
      setSelectedTask(null)
      setOutcomeNotes('')
      await loadData()

      toast({
        title: 'Tarefa resolvida! ✅',
        description: 'Retorno registrado na trilha de auditoria do aluno.',
      })
    } catch {
      toast({ title: 'Erro ao resolver tarefa', variant: 'destructive' })
    } finally {
      setResolving(false)
    }
  }

  // Conceder status Premium/Alumni direto da gestão (Fase 5 / Spec §12)
  const handleGrantPremium = async (studentId: string, studentName: string) => {
    setGrantingPremiumStudentId(studentId)
    try {
      const ok = await grantStudentPremium(
        studentId,
        undefined,
        'Aprovado via painel de gestão da jornada',
      )
      if (ok) {
        toast({
          title: 'Aluno Promovido a Premium / Alumni 👑',
          description: `${studentName} agora possui acesso integral aos benefícios avançados!`,
        })
        await loadData()
      } else {
        throw new Error('Falha ao conceder')
      }
    } catch {
      toast({
        title: 'Erro ao promover aluno',
        variant: 'destructive',
      })
    } finally {
      setGrantingPremiumStudentId(null)
    }
  }

  // Filtragem de tarefas incluindo status de SLA (Fase 4)
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter === 'aberta' && t.status === 'resolvida') return false
      if (statusFilter === 'resolvida' && t.status !== 'resolvida') return false
      if (priorityFilter !== 'todas' && t.priority !== priorityFilter) return false

      const sla = calculateTaskSla(t)
      if (slaFilter === 'vencidos' && !sla.isBreached) return false
      if (slaFilter === 'no_prazo' && sla.isBreached) return false

      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase()
        const titleMatch = t.title.toLowerCase().includes(term)
        const descMatch = (t.description || '').toLowerCase().includes(term)
        const studentMatch = (t.expand?.student?.name || '').toLowerCase().includes(term)
        return titleMatch || descMatch || studentMatch
      }
      return true
    })
  }, [tasks, statusFilter, priorityFilter, slaFilter, searchTerm])

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'P1':
        return (
          <Badge className="bg-red-600 text-white font-black text-[10px]">P1 · Urgente (1h)</Badge>
        )
      case 'P2':
        return (
          <Badge className="bg-amber-600 text-white font-black text-[10px]">P2 · Alta (24h)</Badge>
        )
      case 'P3':
        return (
          <Badge className="bg-blue-600 text-white font-black text-[10px]">
            P3 · Acompanhamento (48h)
          </Badge>
        )
      default:
        return <Badge className="bg-zinc-600 text-white font-black text-[10px]">P4 · Rotina</Badge>
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* HEADER DA SEÇÃO: TITULO + AVALIAR REGRAS AGORA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-violet-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
              🧭
            </span>
            <h2 className="font-display text-lg sm:text-xl font-black text-zinc-900 dark:text-white">
              Jornada & Acompanhamento de Alunos (Fases 1 a 5 Completas)
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Fila interna operacional, SLAs, motor de regras ativo e histórico auditável de cada
            contato.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={handleRunEvaluation}
            disabled={evaluating}
            className="bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs h-10 px-4 shadow-sm shadow-violet-500/20"
          >
            {evaluating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Avaliando Regras...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4 fill-current" />
                Avaliar regras agora
              </>
            )}
          </Button>
        </div>
      </div>

      {/* INDICADORES AGREGADOS DA SPEC §8 (Sem ranking público) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-[11px] font-bold text-zinc-500 block">Fila Aberta Total</span>
          <span className="text-xl font-black text-zinc-900 dark:text-white mt-1 block">
            {kpiStats.totalTasks}
          </span>
          <span className="text-[10px] text-zinc-400">tarefas pendentes</span>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/40 p-3.5 shadow-2xs dark:border-red-950 dark:bg-red-950/20">
          <span className="text-[11px] font-bold text-red-700 dark:text-red-400 block">
            P1 Urgente
          </span>
          <span className="text-xl font-black text-red-700 dark:text-red-300 mt-1 block">
            {kpiStats.p1UrgentCount}
          </span>
          <span className="text-[10px] text-red-500">SLA 1h útil</span>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 shadow-2xs dark:border-amber-950 dark:bg-amber-950/20">
          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block">
            P2 Alta
          </span>
          <span className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1 block">
            {kpiStats.p2HighCount}
          </span>
          <span className="text-[10px] text-amber-500">2 faltas / risco (24h)</span>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 shadow-2xs dark:border-blue-950 dark:bg-blue-950/20">
          <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400 block">
            P3 Acompanhamento
          </span>
          <span className="text-xl font-black text-blue-700 dark:text-blue-300 mt-1 block">
            {kpiStats.p3FollowupCount}
          </span>
          <span className="text-[10px] text-blue-500">7d inat. / onboarding</span>
        </div>

        <div className="rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-[11px] font-bold text-zinc-500 block">Metas Atrasadas</span>
          <span className="text-xl font-black text-zinc-900 dark:text-white mt-1 block">
            {kpiStats.metasAtrasadas}
          </span>
          <span className="text-[10px] text-zinc-400">aguardando revisão</span>
        </div>

        <div className="rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-[11px] font-bold text-zinc-500 block">Regras Ativas</span>
          <span className="text-xl font-black text-violet-700 dark:text-violet-400 mt-1 block">
            {rules.filter((r) => r.is_active).length}
          </span>
          <span className="text-[10px] text-zinc-400">matriz da Spec §5</span>
        </div>
      </section>

      {/* FILA DE TAREFAS INTERNAS DA EQUIPE (Spec §6) */}
      <section className="rounded-2xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-violet-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-violet-600 font-bold">📋</span>
              <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                Fila de Tarefas & Acompanhamento Humano (staff_tasks)
              </h3>
              <Badge className="bg-violet-600 text-white font-black text-xs">
                {filteredTasks.length} tarefas
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Cada contato registra canal, tentativas, resultado e encerramento com contexto
              preservado.
            </p>
          </div>

          {/* Filtros e Busca */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-48 sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
              <Input
                placeholder="Buscar por aluno ou tarefa..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 text-xs h-8"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <option value="aberta">Abertas / Em andamento</option>
              <option value="resolvida">Resolvidas</option>
              <option value="todas">Todas</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <option value="todas">Todas Prioridades</option>
              <option value="P1">P1 - Urgente</option>
              <option value="P2">P2 - Alta</option>
              <option value="P3">P3 - Acompanhamento</option>
              <option value="P4">P4 - Rotina</option>
            </select>

            <select
              value={slaFilter}
              onChange={(e) => setSlaFilter(e.target.value as any)}
              className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              title="Filtrar por cumprimento de SLA operacional"
            >
              <option value="todos">Todos os SLAs</option>
              <option value="vencidos">⚠️ SLA Estourado</option>
              <option value="no_prazo">✓ No Prazo</option>
            </select>

            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              className="h-8 text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50"
            >
              <RefreshCw className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Lista de Tarefas */}
        <div className="mt-5 space-y-3">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-400">
              Nenhuma tarefa pendente nesta visualização. Use "Avaliar regras agora" para disparar a
              varredura automática.
            </div>
          ) : (
            filteredTasks.map((task) =>
              (() => {
                const sla = calculateTaskSla(task)
                return (
                  <div
                    key={task.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border transition ${
                      task.status === 'resolvida'
                        ? 'border-emerald-200 bg-emerald-50/30 opacity-80 dark:border-emerald-950 dark:bg-emerald-950/20'
                        : sla.isBreached
                          ? 'border-red-400 bg-red-50/60 dark:border-red-900 dark:bg-red-950/30 ring-1 ring-red-400/50'
                          : task.priority === 'P1'
                            ? 'border-red-300 bg-red-50/40 dark:border-red-950 dark:bg-red-950/20'
                            : task.priority === 'P2'
                              ? 'border-amber-300 bg-amber-50/30 dark:border-amber-950 dark:bg-amber-950/20'
                              : 'border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {getPriorityBadge(task.priority)}
                        <Badge variant="outline" className="text-[10px] font-bold">
                          {task.queue_name || 'Geral'}
                        </Badge>
                        {task.status !== 'resolvida' &&
                          (sla.isBreached ? (
                            <Badge className="bg-red-700 text-white font-black text-[10px] animate-pulse">
                              ⚠️ SLA Estourado ({sla.elapsedHours}h decorridas de {sla.maxHours}h)
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] font-bold">
                              ⏱️ SLA: {sla.remainingHours}h restantes
                            </Badge>
                          ))}
                        <span className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-white">
                          {task.title}
                        </span>
                      </div>

                      {task.description && (
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                          {task.description}
                        </p>
                      )}

                      {task.expand?.student && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 font-medium">
                          <span>
                            Aluno: <strong>{task.expand.student.name}</strong>
                          </span>
                          {task.expand.student.phone && (
                            <span>• Tel: {task.expand.student.phone}</span>
                          )}
                          {task.expand.student.role === 'estudante_premium' ? (
                            <Badge className="bg-amber-500 text-white text-[9px] font-black">
                              👑 Premium / Alumni
                            </Badge>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void handleGrantPremium(
                                  task.expand!.student!.id,
                                  task.expand!.student!.name,
                                )
                              }
                              disabled={grantingPremiumStudentId === task.expand.student.id}
                              className="text-[10px] font-bold text-amber-600 hover:underline dark:text-amber-400"
                              title="Promover a Estudante Premium (Fase 5)"
                            >
                              + Promover a Premium
                            </button>
                          )}
                        </div>
                      )}

                      {task.outcome_notes && (
                        <div className="mt-1 text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-100/50 p-2 rounded-lg font-medium">
                          ✓ Resultado registrado: {task.outcome_notes} (Canal:{' '}
                          {task.channel_contacted || 'portal'})
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      {task.status !== 'resolvida' ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedTask(task)
                            setResolveModalOpen(true)
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 shadow-xs"
                        >
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                          Marcar resolvida
                        </Button>
                      ) : (
                        <Badge className="bg-emerald-600 text-white text-[10px] font-black">
                          Resolvida
                        </Badge>
                      )}
                    </div>
                  </div>
                )
              })(),
            )
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* FRENTE A: CICLO DE METAS COM EVIDÊNCIA — GESTÃO & APROVAÇÃO (SPEC §2/§6)  */}
      {/* ========================================================================= */}
      <section className="rounded-2xl border border-amber-200/80 bg-white p-6 shadow-xs dark:border-amber-950/40 dark:bg-zinc-900">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-amber-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white font-black text-xs">
                🎯
              </span>
              <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                Ciclo de Metas com Evidência (Validação Pedagógica)
              </h3>
              <Badge className="bg-amber-600 text-white font-black text-xs">
                {
                  recentEvidences.filter(
                    (e) =>
                      e.evidence_status === 'submetida' ||
                      (!e.evidence_status && (e.evidence_text || e.evidence_url)),
                  ).length
                }{' '}
                aguardando
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Avalie projetos, prints e links do Canva/Drive enviados pelos alunos. Ao validar, o XP
              atômico (+50 XP) é creditado na hora.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={evidenceFilter}
              onChange={(e) => setEvidenceFilter(e.target.value as any)}
              className="h-8 rounded-lg border border-amber-200 bg-white px-2.5 text-xs font-bold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <option value="aguardando">Aguardando Validação</option>
              <option value="validadas">Validadas (Concluídas)</option>
              <option value="todas">Todas as Evidências</option>
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {filteredEvidences.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-400">
              {evidenceFilter === 'aguardando'
                ? 'Nenhuma evidência aguardando validação no momento.'
                : 'Nenhum registro encontrado para este filtro.'}
            </div>
          ) : (
            filteredEvidences.map((g) => {
              const isPending =
                g.evidence_status === 'submetida' ||
                (!g.evidence_status && (g.evidence_text || g.evidence_url))
              const isValidated = g.evidence_status === 'validada'
              const isReturned = g.evidence_status === 'revisao_solicitada'

              return (
                <div
                  key={g.id}
                  className={`p-4 rounded-xl border transition ${
                    isValidated
                      ? 'border-emerald-200 bg-emerald-50/20 dark:border-emerald-950 dark:bg-emerald-950/10'
                      : isReturned
                        ? 'border-rose-200 bg-rose-50/20 dark:border-rose-950 dark:bg-rose-950/10'
                        : 'border-amber-200 bg-amber-50/30 dark:border-amber-950/60 dark:bg-amber-950/20'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {isValidated ? (
                          <Badge className="bg-emerald-600 text-white font-black text-[10px]">
                            ✓ Validada (+50 XP)
                          </Badge>
                        ) : isReturned ? (
                          <Badge className="bg-rose-600 text-white font-black text-[10px]">
                            Devolvida para Ajuste
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-500 text-white font-black text-[10px] animate-pulse">
                            ⏳ Aguardando Validação
                          </Badge>
                        )}
                        <span className="font-extrabold text-sm text-zinc-900 dark:text-white">
                          {g.title}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          (Semana {g.week || 1} · {g.target} {g.unit || 'atividades'})
                        </span>
                      </div>

                      {g.expand?.user && (
                        <div className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                          Aluno:{' '}
                          <strong className="text-zinc-800 dark:text-zinc-200">
                            {g.expand.user.name}
                          </strong>{' '}
                          ({g.expand.user.email || 'sem email'})
                        </div>
                      )}

                      {/* Conteúdo da Evidência */}
                      <div className="mt-2 rounded-lg bg-white/80 p-3 border border-zinc-200/70 text-xs dark:bg-zinc-800/60 dark:border-zinc-700/60 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500">
                          <span>EVIDÊNCIA SUBMETIDA:</span>
                          {g.evidence_submitted_at && (
                            <span>{new Date(g.evidence_submitted_at).toLocaleString('pt-BR')}</span>
                          )}
                        </div>
                        {g.evidence_text && (
                          <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed italic">
                            "{g.evidence_text}"
                          </p>
                        )}
                        {g.evidence_url && (
                          <div className="pt-1">
                            <a
                              href={g.evidence_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 font-bold text-violet-600 hover:text-violet-800 hover:underline dark:text-violet-400 text-xs"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Abrir link da evidência (Canva / Drive / Repositório)
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Parecer do Professor / Admin */}
                      {g.evidence_review_notes && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
                          Parecer registrado: <em>"{g.evidence_review_notes}"</em>
                        </div>
                      )}
                    </div>

                    {/* Botões de Ação: Validar e Devolver */}
                    <div className="flex items-center gap-2 self-end lg:self-center shrink-0">
                      {isPending && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setGoalToReturn(g)
                              setReturnComment('')
                              setReturnModalOpen(true)
                            }}
                            className="border-rose-200 text-rose-700 hover:bg-rose-50 h-8 text-xs font-bold"
                          >
                            <AlertCircle className="mr-1 h-3.5 w-3.5" />
                            Devolver
                          </Button>

                          <Button
                            size="sm"
                            disabled={validatingGoalId === g.id}
                            onClick={() => void handleValidateEvidence(g)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black h-8 text-xs shadow-xs"
                          >
                            {validatingGoalId === g.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <>
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                                Validar (+50 XP)
                              </>
                            )}
                          </Button>
                        </>
                      )}

                      {isValidated && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setGoalToReturn(g)
                            setReturnComment('')
                            setReturnModalOpen(true)
                          }}
                          className="text-[11px] text-zinc-500 hover:text-rose-600 h-7"
                          title="Permite reabrir com orientações"
                        >
                          Reabrir para ajuste
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* FILA DE NOTIFICAÇÕES (OUTBOX) & MATRIZ DE REGRAS */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Fila de Saída (Outbox) */}
        <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-display font-black text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <Send className="h-4 w-4 text-violet-600" />
              Fila de Notificações (student_notifications_outbox)
            </h4>
            <Badge className="bg-violet-100 text-violet-700 text-xs font-bold">
              {outboxItems.length} na fila
            </Badge>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {outboxItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-400">
                Fila de notificações vazia.
              </div>
            ) : (
              outboxItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-violet-100 bg-violet-50/30 text-xs dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-extrabold text-zinc-900 dark:text-white">
                      {item.title || item.rule_key}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] uppercase font-black ${
                        item.status === 'queued'
                          ? 'border-blue-400 text-blue-600'
                          : item.status === 'cancelled'
                            ? 'border-zinc-400 text-zinc-500'
                            : 'border-emerald-400 text-emerald-600'
                      }`}
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400 text-[11px] leading-relaxed">
                    {item.message}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-400">
                    <span>Canal: {item.channel}</span>
                    <span>•</span>
                    <span>Link: {item.deep_link || '/aluno'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Matriz de Regras Ativas (Spec §5) */}
        <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-display font-black text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Matriz de Regras Configuradas (student_notification_rules)
            </h4>
            <Badge className="bg-violet-600 text-white text-xs font-bold">
              {rules.length} regras
            </Badge>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-3 rounded-xl border border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 text-xs flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold uppercase border-violet-300 text-violet-700"
                    >
                      {rule.priority || 'P3'}
                    </Badge>
                    <span className="font-black text-zinc-900 dark:text-white">
                      {rule.trigger_name}
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-400 font-semibold">{rule.when_label}</span>
                </div>

                <p className="mt-1 text-[11px] text-zinc-500 italic line-clamp-1">
                  "{rule.template_text}"
                </p>

                <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Público: {rule.target_audience}</span>
                  <span className="text-violet-600 font-bold">Canal: {rule.channel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MODAL: DEVOLVER META COM COMENTÁRIO (Frente A) */}
      {returnModalOpen && goalToReturn && (
        <Dialog open={returnModalOpen} onOpenChange={setReturnModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-rose-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-rose-600" />
                Devolver Evidência da Meta
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleConfirmReturn} className="space-y-4 mt-2">
              <div className="p-3 bg-rose-50 dark:bg-zinc-800 rounded-xl text-xs">
                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 block uppercase">
                  Meta em Revisão:
                </span>
                <p className="font-extrabold text-zinc-900 dark:text-white mt-0.5">
                  {goalToReturn.title}
                </p>
                {goalToReturn.expand?.user && (
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Aluno: <strong>{goalToReturn.expand.user.name}</strong>
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="return-comment" className="text-xs font-bold">
                  Orientação para o Aluno (O que precisa ser corrigido?) *
                </Label>
                <Textarea
                  id="return-comment"
                  placeholder="Ex: O link informado no Canva está sem permissão de visualização. Libere o acesso público ou envie o print da atividade."
                  value={returnComment}
                  onChange={(e) => setReturnComment(e.target.value)}
                  required
                  className="mt-1 min-h-24 text-xs"
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReturnModalOpen(false)}
                  disabled={returning}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={returning || !returnComment.trim()}
                  className="bg-rose-600 text-white hover:bg-rose-700 font-bold"
                >
                  {returning ? 'Devolvendo...' : 'Confirmar Devolução'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL: MARCAR TAREFA COMO RESOLVIDA (Spec §6) */}
      {resolveModalOpen && selectedTask && (
        <Dialog open={resolveModalOpen} onOpenChange={setResolveModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Concluir Atendimento da Tarefa Interna
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleResolveTask} className="space-y-4 mt-2">
              <div className="p-3 bg-violet-50 dark:bg-zinc-800 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                {selectedTask.title}
              </div>

              <div>
                <Label htmlFor="channel-used" className="text-xs font-bold">
                  Canal Utilizado no Contato
                </Label>
                <select
                  id="channel-used"
                  value={channelContacted}
                  onChange={(e) => setChannelContacted(e.target.value)}
                  className="w-full mt-1 h-9 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-bold dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <option value="whatsapp">WhatsApp Humano</option>
                  <option value="telefone">Ligação Telefônica</option>
                  <option value="email">E-mail Personalizado</option>
                  <option value="aula presencial">Aula Presencial</option>
                  <option value="sistema">Sistema / Automático</option>
                </select>
              </div>

              <div>
                <Label htmlFor="outcome-text" className="text-xs font-bold">
                  Resultado do Contato / Próximo Compromisso (Spec §6)
                </Label>
                <Textarea
                  id="outcome-text"
                  placeholder="Ex: Aluno atendeu, relatou dificuldade com o tempo. Combinado plano de estudo de 20 min diários e reposição no sábado."
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  required
                  className="mt-1 min-h-24 text-xs"
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResolveModalOpen(false)}
                  disabled={resolving}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={resolving || !outcomeNotes.trim()}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 font-bold"
                >
                  {resolving ? 'Salvando...' : 'Salvar e Encerrar Tarefa'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
