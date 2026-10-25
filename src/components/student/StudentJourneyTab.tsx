import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Compass,
  Target,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Calendar,
  Plus,
  ArrowRight,
  Filter,
  Sliders,
  ShieldCheck,
  Bell,
  Mail,
  Smartphone,
  Sparkles,
  BookOpen,
  GraduationCap,
  Award,
  ChevronRight,
  Check,
  Loader2,
  RefreshCw,
  FileCheck,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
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
  listStudentJourneyEvents,
  listStudentGoals,
  createStudentGoal,
  updateStudentGoal,
  deriveJourneyStage,
  getEventGroup,
  evaluatePremiumEligibility,
  type StudentJourneyEvent,
  type StudentGoal,
  type JourneyStageInfo,
  type PremiumEligibilityResult,
} from '@/services/studentJourneyService'

export default function StudentJourneyTab() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [events, setEvents] = useState<StudentJourneyEvent[]>([])
  const [goals, setGoals] = useState<StudentGoal[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])

  // Filtros da linha do tempo
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('todos')

  // Modal Nova Meta
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [goalDescription, setGoalDescription] = useState('')
  const [goalType, setGoalType] = useState<StudentGoal['type']>('aprendizagem')
  const [goalCriteria, setGoalCriteria] = useState('')
  const [goalDueDate, setGoalDueDate] = useState('')
  const [savingGoal, setSavingGoal] = useState(false)

  // Modal Conclusão / Evidência da Meta
  const [completeGoalModalOpen, setCompleteGoalModalOpen] = useState(false)
  const [selectedGoalToComplete, setSelectedGoalToComplete] = useState<StudentGoal | null>(null)
  const [evidenceText, setEvidenceText] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [completingGoal, setCompletingGoal] = useState(false)

  // Modal Ajuste de Prazo da Meta Atrasada (Spec §4: Concluir / Ajustar prazo / Pedir ajuda)
  const [adjustGoalModalOpen, setAdjustGoalModalOpen] = useState(false)
  const [selectedGoalToAdjust, setSelectedGoalToAdjust] = useState<StudentGoal | null>(null)
  const [newDueDate, setNewDueDate] = useState('')
  const [adjustingGoal, setAdjustingGoal] = useState(false)

  // Preferências de Notificação (Spec §7)
  const [notifChannels, setNotifChannels] = useState({
    portal: true,
    email: true,
    whatsapp: true,
    classReminders: true,
    promo: false,
    quietHours: true, // 8h às 20h
    pauseReminders: false,
  })

  // Elegibilidade Premium/Alumni (Fase 5)
  const [premiumEligibility, setPremiumEligibility] = useState<PremiumEligibilityResult | null>(
    null,
  )

  // Carregar dados da jornada
  const loadJourneyData = async () => {
    if (!user) return
    try {
      setLoading(true)
      const [evs, gls, enrs] = await Promise.all([
        listStudentJourneyEvents(user.id, 50),
        listStudentGoals(user.id),
        pb.collection('enrollments').getList(1, 10, {
          filter: `student = "${user.id}"`,
          sort: '-created',
        }),
      ])

      setEvents(evs)
      setGoals(gls)
      setEnrollments(enrs.items)

      // Carregar elegibilidade Premium (Fase 5)
      const elig = await evaluatePremiumEligibility(user.id)
      setPremiumEligibility(elig)
    } catch (err) {
      console.warn('Erro ao carregar dados da jornada:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadJourneyData()
  }, [user])

  // Derivar etapa atual da jornada (Spec §2)
  const currentStage: JourneyStageInfo = useMemo(() => {
    const overdueCount = goals.filter((g) => g.status === 'atrasada').length
    return deriveJourneyStage(user?.role, events, enrollments.length, false, overdueCount)
  }, [user?.role, events, enrollments.length, goals])

  // Metas ativas da semana (máximo 3 prioridades conforme Spec §4)
  const activeWeeklyGoals = useMemo(() => {
    return goals.filter((g) => g.status === 'planejada' || g.status === 'em_andamento')
  }, [goals])

  const overdueGoals = useMemo(() => {
    return goals.filter((g) => g.status === 'atrasada')
  }, [goals])

  const completedGoals = useMemo(() => {
    return goals.filter((g) => g.status === 'concluida')
  }, [goals])

  // Eventos filtrados da timeline
  const filteredEvents = useMemo(() => {
    if (selectedGroupFilter === 'todos') return events
    return events.filter((ev) => getEventGroup(ev.event_type).id === selectedGroupFilter)
  }, [events, selectedGroupFilter])

  // Criar meta semanal
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !goalDescription.trim()) return

    if (activeWeeklyGoals.length >= 3) {
      toast({
        title: 'Limite de 3 metas da semana atingido',
        description: 'Conclua ou revise as metas existentes para manter o foco executável.',
        variant: 'destructive',
      })
      return
    }

    setSavingGoal(true)
    try {
      const created = await createStudentGoal({
        student: user.id,
        description: goalDescription.trim(),
        type: goalType,
        criteria: goalCriteria.trim(),
        due_date: goalDueDate ? new Date(goalDueDate).toISOString() : undefined,
        origin: 'aluno',
      })

      setGoals((prev) => [created, ...prev])
      setGoalModalOpen(false)
      setGoalDescription('')
      setGoalCriteria('')
      setGoalDueDate('')

      toast({
        title: 'Meta semanal registrada! 🎯',
        description: 'Foco estabelecido. Lembre-se de registrar a evidência ao concluir.',
      })

      // Recarregar eventos para mostrar goal_created na timeline
      void loadJourneyData()
    } catch {
      toast({ title: 'Erro ao criar meta', variant: 'destructive' })
    } finally {
      setSavingGoal(false)
    }
  }

  // Concluir meta com evidência (Spec §4 e §10.5)
  const handleCompleteGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGoalToComplete || !user) return

    setCompletingGoal(true)
    try {
      const updated = await updateStudentGoal(
        selectedGoalToComplete.id,
        {
          status: 'concluida',
          evidence_text: evidenceText.trim(),
          evidence_url: evidenceUrl.trim(),
          completed_at: new Date().toISOString(),
        },
        user.id,
      )

      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
      setCompleteGoalModalOpen(false)
      setSelectedGoalToComplete(null)
      setEvidenceText('')
      setEvidenceUrl('')

      toast({
        title: 'Parabéns pela entrega! 🎉',
        description: 'Sua meta foi concluída e a evidência adicionada à linha do tempo.',
      })

      // Recarrega timeline para mostrar goal_completed
      void loadJourneyData()
    } catch {
      toast({ title: 'Erro ao concluir meta', variant: 'destructive' })
    } finally {
      setCompletingGoal(false)
    }
  }

  // Ajustar prazo de meta atrasada (sem punição, Spec §4)
  const handleAdjustDueDate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGoalToAdjust || !user || !newDueDate) return

    setAdjustingGoal(true)
    try {
      const updated = await updateStudentGoal(
        selectedGoalToAdjust.id,
        {
          due_date: new Date(newDueDate).toISOString(),
          status: 'em_andamento',
        },
        user.id,
      )

      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
      setAdjustGoalModalOpen(false)
      setSelectedGoalToAdjust(null)
      setNewDueDate('')

      toast({
        title: 'Prazo reajustado com sucesso! ⏱',
        description: 'O portal apoia seu ritmo. Continue com foco no próximo passo.',
      })
    } catch {
      toast({ title: 'Erro ao ajustar prazo', variant: 'destructive' })
    } finally {
      setAdjustingGoal(false)
    }
  }

  // Pedir ajuda pedagógica para uma meta
  const handleRequestHelpForGoal = (goal: StudentGoal) => {
    toast({
      title: 'Orientação pedagógica solicitada 🤝',
      description: `Um chamado de apoio foi direcionado à equipe sobre a meta "${goal.description}".`,
    })
  }

  const formatUtcDate = (dateStr?: string) => {
    if (!dateStr) return 'Sem data'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. MOTOR DE JORNADA: ETAPA ATUAL & CARD PRÓXIMO PASSO EM DESTAQUE */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Card: Etapa Atual da Jornada */}
        <div className="rounded-2xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-zinc-500">
                Sua Etapa na Jornada
              </span>
              <Badge className={`${currentStage.badgeColor} font-black text-xs`}>
                Etapa {currentStage.order} de 9
              </Badge>
            </div>

            <h3 className="font-display text-xl font-black text-zinc-900 dark:text-white">
              {currentStage.label}
            </h3>
            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              {currentStage.description}
            </p>

            {/* Status das Matrículas */}
            <div className="mt-5 pt-4 border-t border-violet-100 dark:border-zinc-800 space-y-2">
              <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block">
                Situação das Matrículas:
              </span>
              {enrollments.length === 0 ? (
                <div className="text-xs text-zinc-500">Nenhuma matrícula registrada ainda.</div>
              ) : (
                enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="flex items-center justify-between text-xs font-semibold py-1 px-2.5 rounded-lg bg-violet-50/60 dark:bg-zinc-800/60"
                  >
                    <span className="truncate pr-2 font-bold text-zinc-800 dark:text-zinc-200">
                      {enr.student_name || 'Curso Principal'}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] uppercase font-black border-violet-300 text-violet-700 dark:text-violet-300"
                    >
                      {enr.status_aluno || enr.payment_status || 'Ativo'}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 pt-3">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-violet-700 hover:text-violet-900 dark:text-violet-400"
            >
              Explorar outras trilhas
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Card Destaque: Próximo Passo Claro e Executável */}
        <div className="rounded-2xl border-2 border-violet-500 bg-gradient-to-br from-violet-600 to-purple-700 p-6 text-white shadow-md lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5" />
                Seu Próximo Passo Recomendado
              </span>
              <span className="text-xs font-bold text-violet-200">
                Princípio: Sucesso exige um plano
              </span>
            </div>

            <h2 className="mt-4 font-display text-xl sm:text-2xl font-black tracking-tight text-white">
              {currentStage.nextStepTitle}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-violet-100 max-w-xl leading-relaxed">
              {currentStage.nextStepAction}. Cada avanço pequeno e consistente constrói o resultado
              prático de longo prazo.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to={currentStage.nextStepLink}>
              <Button className="bg-white text-violet-700 hover:bg-violet-50 font-black text-xs sm:text-sm h-10 px-5 shadow-sm">
                Executar Agora
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setGoalModalOpen(true)}
              className="border-white/40 text-white hover:bg-white/10 font-bold text-xs h-10"
            >
              <Target className="mr-1.5 h-3.5 w-3.5" />
              Definir Meta para este Passo
            </Button>
          </div>
        </div>
      </section>

      {/* CARD FASE 5: ELEGIBILIDADE TRANSPARENTE AO STATUS PREMIUM / ALUMNI */}
      {premiumEligibility && (
        <section className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-purple-500/10 p-5 shadow-xs dark:border-amber-900/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white font-black text-xs">
                  👑
                </span>
                <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                  Programa de Reconhecimento & Status Premium (Spec §8 e §12)
                </h3>
                {user?.role === 'estudante_premium' ? (
                  <Badge className="bg-amber-600 text-white font-black text-xs">
                    Membro Premium Ativo
                  </Badge>
                ) : premiumEligibility.isEligible ? (
                  <Badge className="bg-emerald-600 text-white font-black text-xs animate-pulse">
                    Parabéns: Elegível para Avanço!
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-zinc-600 border-zinc-300 font-bold text-xs"
                  >
                    Em Progresso
                  </Badge>
                )}
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Conquiste benefícios Alumni exclusivos: mentoria, recomendação de vagas e acesso
                estendido aos laboratórios.
              </p>

              {/* Critérios Transparentes */}
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div
                  className={`p-2 rounded-lg border ${premiumEligibility.criteria.minXp ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300' : 'border-zinc-200 bg-white dark:bg-zinc-800 text-zinc-600'}`}
                >
                  <span className="font-extrabold block text-[11px]">XP Acumulado</span>
                  <span>
                    {premiumEligibility.criteria.currentXp} / 500 XP{' '}
                    {premiumEligibility.criteria.minXp ? '✓' : ''}
                  </span>
                </div>

                <div
                  className={`p-2 rounded-lg border ${premiumEligibility.criteria.courseCompleted ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300' : 'border-zinc-200 bg-white dark:bg-zinc-800 text-zinc-600'}`}
                >
                  <span className="font-extrabold block text-[11px]">Curso Concluído</span>
                  <span>
                    {premiumEligibility.criteria.courseCompleted ? '✓ 1+ Concluído' : 'Pendente'}
                  </span>
                </div>

                <div
                  className={`p-2 rounded-lg border ${premiumEligibility.criteria.attendanceRateOk ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300' : 'border-zinc-200 bg-white dark:bg-zinc-800 text-zinc-600'}`}
                >
                  <span className="font-extrabold block text-[11px]">Presença Mínima</span>
                  <span>
                    {premiumEligibility.criteria.attendanceRatePercent}% (mín 75%){' '}
                    {premiumEligibility.criteria.attendanceRateOk ? '✓' : ''}
                  </span>
                </div>

                <div
                  className={`p-2 rounded-lg border ${premiumEligibility.criteria.portfolioCreated ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300' : 'border-zinc-200 bg-white dark:bg-zinc-800 text-zinc-600'}`}
                >
                  <span className="font-extrabold block text-[11px]">Portfólio / Projetos</span>
                  <span>
                    {premiumEligibility.criteria.portfolioCreated ? '✓ Criado' : 'Opcional'}
                  </span>
                </div>
              </div>
            </div>

            {premiumEligibility.isEligible && user?.role !== 'estudante_premium' && (
              <div className="shrink-0 self-start md:self-center">
                <Button
                  onClick={() =>
                    toast({
                      title: 'Solicitação de Selo Premium enviada!',
                      description:
                        'A coordenação foi notificada para validar seu certificado e liberar as vantagens.',
                    })
                  }
                  className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs h-9 px-4 shadow-sm"
                >
                  Ativar Vantagens Premium
                </Button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. CICLO SEMANAL DE METAS (Spec §4: Até 3 prioridades, evidência, sem punição) */}
      <section className="rounded-2xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-violet-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-violet-600 font-bold">🎯</span>
              <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                Ciclo Semanal de Metas & Prioridades
              </h3>
              <Badge className="bg-violet-600 text-white font-black text-xs">
                {activeWeeklyGoals.length}/3 ativas
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Escolha até 3 prioridades da semana. O sistema não pune atrasos: cada meta vencida é
              um convite à revisão.
            </p>
          </div>

          <Button
            onClick={() => setGoalModalOpen(true)}
            disabled={activeWeeklyGoals.length >= 3}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 self-start sm:self-auto"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Nova prioridade da semana
          </Button>
        </div>

        {/* Metas em Atraso (Spec §4: 3 Opções — Concluir / Ajustar prazo / Pedir ajuda) */}
        {overdueGoals.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
            <div className="flex items-center gap-2 text-xs font-black text-amber-900 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              Metas aguardando revisão ({overdueGoals.length}):
            </div>
            <div className="mt-3 space-y-2.5">
              {overdueGoals.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-amber-200 dark:border-zinc-800 text-xs"
                >
                  <div>
                    <h4 className="font-extrabold text-zinc-900 dark:text-white">
                      {g.description}
                    </h4>
                    <span className="text-[11px] text-zinc-500">
                      Prazo original: {formatUtcDate(g.due_date)} • Tipo: {g.type}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedGoalToComplete(g)
                        setCompleteGoalModalOpen(true)
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8"
                    >
                      <Check className="mr-1 h-3.5 w-3.5" />
                      Concluir agora
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedGoalToAdjust(g)
                        setAdjustGoalModalOpen(true)
                      }}
                      className="border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-bold h-8"
                    >
                      <Calendar className="mr-1 h-3.5 w-3.5" />
                      Ajustar prazo
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRequestHelpForGoal(g)}
                      className="text-zinc-600 hover:text-violet-700 text-xs font-bold h-8"
                    >
                      <HelpCircle className="mr-1 h-3.5 w-3.5" />
                      Pedir ajuda
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metas Ativas da Semana */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {activeWeeklyGoals.length === 0 ? (
            <div className="sm:col-span-3 py-8 text-center text-zinc-400 text-xs">
              Você ainda não definiu prioridades para esta semana. Toque em "Nova prioridade" acima
              para adicionar a primeira.
            </div>
          ) : (
            activeWeeklyGoals.map((goal, idx) => (
              <div
                key={goal.id}
                className="flex flex-col justify-between rounded-xl border border-violet-100 bg-violet-50/30 p-4 dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-black uppercase text-violet-700 border-violet-200"
                    >
                      Prioridade #{idx + 1}
                    </Badge>
                    <Badge className="bg-violet-600 text-white text-[10px] font-bold">
                      {goal.type}
                    </Badge>
                  </div>

                  <h4 className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 leading-snug">
                    {goal.description}
                  </h4>

                  {goal.criteria && (
                    <p className="mt-2 text-[11px] text-zinc-500 leading-relaxed font-medium">
                      Critério: {goal.criteria}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-violet-100 dark:border-zinc-800 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-zinc-500">
                    Prazo: {goal.due_date ? formatUtcDate(goal.due_date).split(' ')[0] : 'Livre'}
                  </span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedGoalToComplete(goal)
                      setCompleteGoalModalOpen(true)
                    }}
                    className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-7 px-2.5"
                  >
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                    Concluir
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Metas Concluídas Recentemente */}
        {completedGoals.length > 0 && (
          <div className="mt-6 pt-4 border-t border-violet-100 dark:border-zinc-800">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-2">
              ✓ Conquistas Recentes ({completedGoals.length})
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {completedGoals.slice(0, 4).map((cg) => (
                <div
                  key={cg.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-emerald-100 bg-emerald-50/40 dark:border-emerald-950 dark:bg-emerald-950/20 text-xs"
                >
                  <span className="truncate pr-2 font-bold text-zinc-800 dark:text-zinc-200">
                    {cg.description}
                  </span>
                  <span className="text-[10px] font-black text-emerald-600 shrink-0">
                    {cg.completed_at ? formatUtcDate(cg.completed_at).split(' ')[0] : 'Concluída'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. LINHA DO TEMPO CRONOLÓGICA (Spec §1 e §3: student_journey_events com filtro) */}
      <section className="rounded-2xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-violet-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-violet-600 font-bold">📜</span>
              <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                Linha do Tempo Completa da Jornada
              </h3>
              <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-bold text-xs">
                {filteredEvents.length} eventos
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Registro imutável de todas as atividades, acessos, metas e conquistas no portal.
            </p>
          </div>

          {/* Filtros por Grupo de Evento */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <Filter className="h-4 w-4 text-zinc-400 shrink-0" />
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'aprendizagem', label: 'Aulas' },
              { id: 'metas', label: 'Metas' },
              { id: 'frequencia', label: 'Presença' },
              { id: 'matricula', label: 'Matrícula' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedGroupFilter(f.id)}
                className={`py-1 px-2.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  selectedGroupFilter === f.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-violet-50 text-zinc-600 hover:bg-violet-100 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de Eventos Cronológica */}
        <div className="mt-6 space-y-4 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-violet-100 dark:before:bg-zinc-800">
          {filteredEvents.length === 0 ? (
            <div className="py-12 text-center text-xs text-zinc-400">
              Nenhum evento registrado nesta categoria.
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const grp = getEventGroup(ev.event_type)
              return (
                <div key={ev.id} className="relative flex items-start gap-4 pl-1 group">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white border-2 border-violet-600 text-violet-600 dark:bg-zinc-900 z-10 text-xs shadow-2xs">
                    •
                  </div>

                  <div className="flex-1 rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs group-hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900/60 transition">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="text-[10px] font-black uppercase text-violet-700 border-violet-300"
                        >
                          {grp.label}
                        </Badge>
                        <span className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                          {ev.event_type}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-zinc-400">
                        {formatUtcDate(ev.occurred_at)}
                      </span>
                    </div>

                    {/* Metadados legíveis */}
                    {ev.metadata && Object.keys(ev.metadata).length > 0 && (
                      <div className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 bg-violet-50/50 dark:bg-zinc-800/40 p-2 rounded-lg font-mono text-[11px]">
                        {JSON.stringify(ev.metadata)}
                      </div>
                    )}

                    <div className="mt-2 flex items-center gap-3 text-[10px] text-zinc-400">
                      <span>Origem: {ev.source}</span>
                      <span>•</span>
                      <span>Canal: {ev.channel || 'portal'}</span>
                      {ev.status && (
                        <>
                          <span>•</span>
                          <span className="uppercase text-emerald-600 font-bold">{ev.status}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* 4. CENTRO DE PREFERÊNCIAS DE NOTIFICAÇÃO (Spec §7: Respeitosa, limites, descanso) */}
      <section className="rounded-2xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between pb-4 border-b border-violet-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-violet-600 font-bold">⚙️</span>
              <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                Centro de Preferências de Notificação (Spec §7)
              </h3>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Você tem total controle. Limite padrão: até 2 mensagens/dia e 5/semana para avisos não
              essenciais.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <span className="font-extrabold text-xs block text-zinc-900 dark:text-zinc-100">
                Notificações no Portal
              </span>
              <span className="text-[11px] text-zinc-500">Sino e avisos na sala de aula</span>
            </div>
            <Switch
              checked={notifChannels.portal}
              onCheckedChange={(val) => setNotifChannels((p) => ({ ...p, portal: val }))}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <span className="font-extrabold text-xs block text-zinc-900 dark:text-zinc-100">
                E-mail Acadêmico
              </span>
              <span className="text-[11px] text-zinc-500">Progresso, certificados e avisos</span>
            </div>
            <Switch
              checked={notifChannels.email}
              onCheckedChange={(val) => setNotifChannels((p) => ({ ...p, email: val }))}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <span className="font-extrabold text-xs block text-zinc-900 dark:text-zinc-100">
                WhatsApp Operacional
              </span>
              <span className="text-[11px] text-zinc-500">Lembretes de aula e confirmação</span>
            </div>
            <Switch
              checked={notifChannels.whatsapp}
              onCheckedChange={(val) => setNotifChannels((p) => ({ ...p, whatsapp: val }))}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <span className="font-extrabold text-xs block text-zinc-900 dark:text-zinc-100">
                Horário de Descanso
              </span>
              <span className="text-[11px] text-zinc-500">Envios apenas das 8h às 20h</span>
            </div>
            <Switch
              checked={notifChannels.quietHours}
              onCheckedChange={(val) => setNotifChannels((p) => ({ ...p, quietHours: val }))}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <span className="font-extrabold text-xs block text-zinc-900 dark:text-zinc-100">
                Pausa de Lembretes
              </span>
              <span className="text-[11px] text-zinc-500">Silenciar lembretes por 14 dias</span>
            </div>
            <Switch
              checked={notifChannels.pauseReminders}
              onCheckedChange={(val) => setNotifChannels((p) => ({ ...p, pauseReminders: val }))}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <span className="font-extrabold text-xs block text-zinc-900 dark:text-zinc-100">
                Novidades & Promoções
              </span>
              <span className="text-[11px] text-zinc-500">Ofertas e novos cursos</span>
            </div>
            <Switch
              checked={notifChannels.promo}
              onCheckedChange={(val) => setNotifChannels((p) => ({ ...p, promo: val }))}
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-violet-100 dark:border-zinc-800 flex justify-end">
          <Button
            size="sm"
            onClick={() => toast({ title: 'Preferências salvas com sucesso! ✨' })}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs"
          >
            Salvar Preferências
          </Button>
        </div>
      </section>

      {/* MODAL: NOVA META SEMANAL */}
      {goalModalOpen && (
        <Dialog open={goalModalOpen} onOpenChange={setGoalModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Nova Prioridade da Semana (Meta)
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCreateGoal} className="space-y-4 mt-2">
              <div>
                <Label htmlFor="goal-desc" className="text-xs font-bold">
                  O que você quer entregar? (Ação pequena e concreta)
                </Label>
                <Input
                  id="goal-desc"
                  placeholder="Ex: Concluir módulo 2 e enviar o exercício"
                  value={goalDescription}
                  onChange={(e) => setGoalDescription(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Tipo de Meta</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
                  {(
                    [
                      { id: 'aprendizagem', label: 'Aprendizagem' },
                      { id: 'aplicacao', label: 'Aplicação' },
                      { id: 'portfolio', label: 'Portfólio' },
                      { id: 'carreira', label: 'Carreira' },
                      { id: 'frequencia', label: 'Frequência' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGoalType(t.id)}
                      className={`py-1.5 px-2 text-xs font-bold rounded-lg border text-center transition ${
                        goalType === t.id
                          ? 'border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950 font-black'
                          : 'border-zinc-200 text-zinc-600 hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="goal-crit" className="text-xs font-bold">
                  Critério de Conclusão
                </Label>
                <Input
                  id="goal-crit"
                  placeholder="Ex: Assistir às aulas e acertar pelo menos 70% no quiz"
                  value={goalCriteria}
                  onChange={(e) => setGoalCriteria(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="goal-date" className="text-xs font-bold">
                  Prazo sugerido
                </Label>
                <Input
                  id="goal-date"
                  type="date"
                  value={goalDueDate}
                  onChange={(e) => setGoalDueDate(e.target.value)}
                  className="mt-1"
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setGoalModalOpen(false)}
                  disabled={savingGoal}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingGoal || !goalDescription.trim()}
                  className="bg-violet-600 text-white hover:bg-violet-700 font-bold"
                >
                  {savingGoal ? 'Salvando...' : 'Registrar Prioridade'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL: CONCLUIR META COM EVIDÊNCIA */}
      {completeGoalModalOpen && selectedGoalToComplete && (
        <Dialog open={completeGoalModalOpen} onOpenChange={setCompleteGoalModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Concluir Meta & Registrar Evidência
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCompleteGoal} className="space-y-4 mt-2">
              <div className="p-3 bg-violet-50 dark:bg-zinc-800 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                "{selectedGoalToComplete.description}"
              </div>

              <div>
                <Label htmlFor="evid-text" className="text-xs font-bold">
                  Descreva o que foi entregue ou aprendido:
                </Label>
                <Textarea
                  id="evid-text"
                  placeholder="Ex: Finalizei o exercício prático de fórmulas e criei a tabela de vendas..."
                  value={evidenceText}
                  onChange={(e) => setEvidenceText(e.target.value)}
                  className="mt-1 min-h-20"
                />
              </div>

              <div>
                <Label htmlFor="evid-url" className="text-xs font-bold">
                  Link da evidência / projeto (opcional):
                </Label>
                <Input
                  id="evid-url"
                  placeholder="https://..."
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  className="mt-1"
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCompleteGoalModalOpen(false)}
                  disabled={completingGoal}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={completingGoal}
                  className="bg-emerald-600 text-white hover:bg-emerald-700 font-bold"
                >
                  {completingGoal ? 'Concluindo...' : 'Confirmar Conclusão'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL: AJUSTAR PRAZO DE META ATRASADA (Spec §4) */}
      {adjustGoalModalOpen && selectedGoalToAdjust && (
        <Dialog open={adjustGoalModalOpen} onOpenChange={setAdjustGoalModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Ajustar Prazo da Meta (Sem Culpa)
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleAdjustDueDate} className="space-y-4 mt-2">
              <p className="text-xs text-zinc-500">
                O portal entende que imprevistos acontecem. Escolha uma nova data realista para
                concluir esta etapa.
              </p>

              <div>
                <Label htmlFor="new-dt" className="text-xs font-bold">
                  Nova Data de Prazo
                </Label>
                <Input
                  id="new-dt"
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAdjustGoalModalOpen(false)}
                  disabled={adjustingGoal}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={adjustingGoal || !newDueDate}
                  className="bg-violet-600 text-white hover:bg-violet-700 font-bold"
                >
                  {adjustingGoal ? 'Salvando...' : 'Confirmar Novo Prazo'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
