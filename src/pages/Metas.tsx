import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Compass,
  ExternalLink,
  Flame,
  GraduationCap,
  ListTodo,
  LoaderCircle,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Confetti,
  EmptyState,
  LoadingState,
  PageHeader,
  Surface,
} from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  createMonthlyGoal,
  deleteMonthlyGoal,
  listClassroomLessons,
  listMonthlyGoals,
  listUserLessonProgress,
  toggleMonthlyGoalCompleted,
  updateMonthlyGoal,
} from '@/services/community'
import type {
  ClassroomLessonRecord,
  LessonProgressRecord,
  MonthlyGoalCategory,
  MonthlyGoalRecord,
} from '@/types/community'

const categoryMeta: Record<
  MonthlyGoalCategory,
  { label: string; icon: any; color: string; bg: string; badge: string }
> = {
  aulas: {
    label: 'Aulas & Trilhas',
    icon: GraduationCap,
    color: 'text-violet-600',
    bg: 'bg-violet-500',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
  horas: {
    label: 'Horas de Estudo',
    icon: Clock,
    color: 'text-pink-600',
    bg: 'bg-pink-500',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  },
  ofensiva: {
    label: 'Ofensiva & Dias',
    icon: Flame,
    color: 'text-amber-600',
    bg: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  simulado: {
    label: 'Simulados & Exercícios',
    icon: Target,
    color: 'text-violet-600',
    bg: 'bg-violet-600',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
  geral: {
    label: 'Geral & Rotina',
    icon: Sparkles,
    color: 'text-emerald-600',
    bg: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
}

const monthsLabels = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export default function Metas() {
  const { user, refreshUser } = useAuth()
  const [currentMonth, setCurrentMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [goals, setGoals] = useState<MonthlyGoalRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [confetti, setConfetti] = useState(false)
  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [progressList, setProgressList] = useState<LessonProgressRecord[]>([])

  // Modal de criação / edição
  const [modalOpen, setModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<MonthlyGoalRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Formulário
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'aulas' as MonthlyGoalCategory,
    week: 1,
    target: 5,
    current: 0,
    unit: 'aulas',
  })

  // Carregar metas do mês e dados auxiliares do usuário para sugestões
  const loadGoals = async (monthStr = currentMonth) => {
    try {
      const [fetchedGoals, fetchedLessons, fetchedProgress] = await Promise.all([
        listMonthlyGoals(monthStr),
        listClassroomLessons(),
        listUserLessonProgress(),
      ])
      setGoals(fetchedGoals)
      setLessons(fetchedLessons)
      setProgressList(fetchedProgress)
    } catch {
      toast.error('Não foi possível carregar as metas do mês.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadGoals(currentMonth)
  }, [currentMonth])

  // Cálculos de progresso do mapa
  const totalGoals = goals.length
  const completedGoals = goals.filter((g) => g.completed).length
  const mapProgressPct = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0

  // Semanas (1 a 4)
  const goalsByWeek = useMemo(() => {
    const map: Record<number, MonthlyGoalRecord[]> = { 1: [], 2: [], 3: [], 4: [] }
    for (const g of goals) {
      const w = g.week >= 1 && g.week <= 4 ? g.week : 1
      map[w].push(g)
    }
    return map
  }, [goals])

  // Aulas pendentes na Sala de Aula para sugestão
  const pendingLessons = useMemo(() => {
    const completedIds = new Set(
      progressList.filter((p) => p.status === 'concluida').map((p) => p.lesson),
    )
    return lessons.filter((l) => !completedIds.has(l.id))
  }, [lessons, progressList])

  // Navegar meses
  const changeMonth = (delta: number) => {
    const [year, m] = currentMonth.split('-').map(Number)
    let newYear = year
    let newM = m + delta
    if (newM > 12) {
      newM = 1
      newYear += 1
    } else if (newM < 1) {
      newM = 12
      newYear -= 1
    }
    const nextStr = `${newYear}-${String(newM).padStart(2, '0')}`
    setCurrentMonth(nextStr)
  }

  const currentMonthLabel = useMemo(() => {
    const [y, m] = currentMonth.split('-').map(Number)
    return `${monthsLabels[m - 1]} de ${y}`
  }, [currentMonth])

  // Modal de conclusão com evidência
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false)
  const [goalForEvidence, setGoalForEvidence] = useState<MonthlyGoalRecord | null>(null)
  const [evidenceText, setEvidenceText] = useState('')
  const [evidenceUrl, setEvidenceUrl] = useState('')
  const [submittingEvidence, setSubmittingEvidence] = useState(false)

  // Toggle ou abertura do modal de evidência
  const handleToggle = async (goal: MonthlyGoalRecord) => {
    if (!goal.completed) {
      // Para marcar como concluída, exige evidência de conclusão
      setGoalForEvidence(goal)
      setEvidenceText(goal.evidence_text || '')
      setEvidenceUrl(goal.evidence_url || '')
      setEvidenceModalOpen(true)
      return
    }

    // Se já estava concluída, permite reabrir diretamente
    try {
      const updated = await toggleMonthlyGoalCompleted(goal)
      setGoals((prev) => prev.map((g) => (g.id === goal.id ? updated : g)))
      toast.info('Meta reaberta para acompanhamento.')
    } catch {
      toast.error('Erro ao atualizar status da meta.')
    }
  }

  // Confirmar conclusão ou envio de evidência
  const handleConfirmEvidence = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!goalForEvidence) return
    if (!evidenceText.trim() && !evidenceUrl.trim()) {
      toast.error('Por favor, informe uma descrição ou link como evidência da conclusão.')
      return
    }

    setSubmittingEvidence(true)
    try {
      const updated = await toggleMonthlyGoalCompleted(goalForEvidence, {
        evidence_text: evidenceText.trim(),
        evidence_url: evidenceUrl.trim(),
      })
      setGoals((prev) => prev.map((g) => (g.id === goalForEvidence.id ? updated : g)))
      setConfetti(true)
      setEvidenceModalOpen(false)
      setGoalForEvidence(null)
      setEvidenceText('')
      setEvidenceUrl('')
      toast.success(`Evidência enviada com sucesso! 🎯 ${goalForEvidence.title}`, {
        description: 'Aguardando validação da equipe/coordenação pedagógica.',
      })
    } catch {
      toast.error('Erro ao registrar evidência da meta.')
    } finally {
      setSubmittingEvidence(false)
    }
  }

  // Abrir modal para anexar/editar evidência
  const openEvidenceModal = (goal: MonthlyGoalRecord) => {
    setGoalForEvidence(goal)
    setEvidenceText(goal.evidence_text || '')
    setEvidenceUrl(goal.evidence_url || '')
    setEvidenceModalOpen(true)
  }

  // Deletar meta
  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      await deleteMonthlyGoal(id)
      setGoals((prev) => prev.filter((g) => g.id !== id))
      toast.success('Meta removida com sucesso.')
    } catch {
      toast.error('Erro ao excluir a meta.')
    } finally {
      setDeletingId(null)
    }
  }

  // Abrir modal de criação
  const openCreateModal = (weekNum = 1) => {
    setEditingGoal(null)
    setFormData({
      title: '',
      description: '',
      category: 'aulas',
      week: weekNum,
      target: 5,
      current: 0,
      unit: 'aulas',
    })
    setModalOpen(true)
  }

  // Abrir modal com sugestão rápida
  const applyPreset = (preset: {
    title: string
    description: string
    category: MonthlyGoalCategory
    target: number
    unit: string
    week: number
  }) => {
    setEditingGoal(null)
    setFormData({
      title: preset.title,
      description: preset.description,
      category: preset.category,
      week: preset.week,
      target: preset.target,
      current: 0,
      unit: preset.unit,
    })
    setModalOpen(true)
  }

  // Abrir modal de edição
  const openEditModal = (goal: MonthlyGoalRecord) => {
    setEditingGoal(goal)
    setFormData({
      title: goal.title,
      description: goal.description || '',
      category: goal.category,
      week: goal.week,
      target: goal.target,
      current: goal.current,
      unit: goal.unit,
    })
    setModalOpen(true)
  }

  // Salvar formulário
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      toast.error('Digite o título da meta.')
      return
    }
    setSaving(true)
    try {
      if (editingGoal) {
        const updated = await updateMonthlyGoal(editingGoal.id, {
          title: formData.title,
          description: formData.description,
          category: formData.category,
          week: Number(formData.week),
          target: Number(formData.target),
          current: Number(formData.current),
          unit: formData.unit,
          completed: Number(formData.current) >= Number(formData.target),
          completed_at:
            Number(formData.current) >= Number(formData.target)
              ? editingGoal.completed_at || new Date().toISOString()
              : null,
        })
        setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
        toast.success('Meta atualizada com sucesso!')
      } else {
        const created = await createMonthlyGoal({
          title: formData.title,
          description: formData.description,
          category: formData.category,
          month: currentMonth,
          week: Number(formData.week),
          target: Number(formData.target),
          current: Number(formData.current),
          unit: formData.unit,
        })
        setGoals((prev) => [...prev, created])
        toast.success('Meta adicionada ao mapa do mês! 🚀')
      }
      setModalOpen(false)
    } catch {
      toast.error('Não foi possível salvar a meta.')
    } finally {
      setSaving(false)
    }
  }

  // Atualizar progresso incremental (+1)
  const handleIncrement = async (goal: MonthlyGoalRecord) => {
    if (goal.completed) return
    const nextCurrent = goal.current + 1
    const isCompleted = nextCurrent >= goal.target
    try {
      const updated = await updateMonthlyGoal(goal.id, {
        current: nextCurrent,
        completed: isCompleted,
        completed_at: isCompleted ? new Date().toISOString() : null,
      })
      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
      if (isCompleted) {
        setConfetti(true)
        toast.success(`Parabéns! Meta atingida: ${goal.title} 🎯`)
      }
    } catch {
      toast.error('Não foi possível atualizar o progresso.')
    }
  }

  if (loading) return <LoadingState label="Carregando seu Mapa de Metas Mensais..." />

  return (
    <>
      <Confetti active={confetti} onDone={() => setConfetti(false)} />

      {/* Modal de Nova / Editar Meta */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md rounded-3xl border-violet-100 dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">
              {editingGoal ? 'Editar Meta Mensal' : 'Nova Meta Mensal'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Defina o objetivo, a semana de checkpoint no mapa e a métrica desejada.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="goal-title" className="text-xs font-black">
                Título da Meta *
              </Label>
              <Input
                id="goal-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Concluir 5 aulas de Português"
                required
                className="rounded-xl border-violet-200 text-sm focus-visible:ring-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-desc" className="text-xs font-black">
                Descrição ou Motivação (opcional)
              </Label>
              <Textarea
                id="goal-desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Ex: Focar em sintaxe e interpretação de texto para o simulado."
                rows={2}
                className="rounded-xl border-violet-200 text-sm focus-visible:ring-violet-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-black">Categoria</Label>
                <Select
                  value={formData.category}
                  onValueChange={(val) =>
                    setFormData({ ...formData, category: val as MonthlyGoalCategory })
                  }
                >
                  <SelectTrigger className="rounded-xl border-violet-200 text-xs">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aulas">Aulas & Trilhas</SelectItem>
                    <SelectItem value="horas">Horas de Estudo</SelectItem>
                    <SelectItem value="ofensiva">Ofensiva & Dias</SelectItem>
                    <SelectItem value="simulado">Simulados</SelectItem>
                    <SelectItem value="geral">Geral / Rotina</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-black">Semana do Mês</Label>
                <Select
                  value={String(formData.week)}
                  onValueChange={(val) => setFormData({ ...formData, week: Number(val) })}
                >
                  <SelectTrigger className="rounded-xl border-violet-200 text-xs">
                    <SelectValue placeholder="Semana..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Semana 1 (Dias 1–7)</SelectItem>
                    <SelectItem value="2">Semana 2 (Dias 8–14)</SelectItem>
                    <SelectItem value="3">Semana 3 (Dias 15–21)</SelectItem>
                    <SelectItem value="4">Semana 4 (Dias 22–fim)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="goal-target" className="text-xs font-black">
                  Meta (Alvo) *
                </Label>
                <Input
                  id="goal-target"
                  type="number"
                  min="1"
                  value={formData.target}
                  onChange={(e) => setFormData({ ...formData, target: Number(e.target.value) })}
                  required
                  className="rounded-xl border-violet-200 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-current" className="text-xs font-black">
                  Já Realizado
                </Label>
                <Input
                  id="goal-current"
                  type="number"
                  min="0"
                  value={formData.current}
                  onChange={(e) => setFormData({ ...formData, current: Number(e.target.value) })}
                  className="rounded-xl border-violet-200 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-unit" className="text-xs font-black">
                  Unidade
                </Label>
                <Input
                  id="goal-unit"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="aulas, horas..."
                  className="rounded-xl border-violet-200 text-sm"
                />
              </div>
            </div>

            <DialogFooter className="mt-4 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="rounded-full text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="gradient-button rounded-full text-xs font-black px-5"
              >
                {saving && <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {editingGoal ? 'Salvar Alterações' : 'Criar Meta'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="mx-auto max-w-6xl space-y-6">
        {/* Cabeçalho */}
        <PageHeader
          eyebrow="PLANEJAMENTO E CONSTÂNCIA · PLANNER 360"
          title="Mapa de Metas Mensais"
          description="Trace sua rota de estudos no mês, acompanhe os checkpoints semana a semana (Semana 1 a 4) e sincronize seus objetivos com o Planner 360."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://www.mudarcurso.com.br/planner-360.html?v=0"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-black text-violet-700 shadow-xs transition hover:bg-violet-50 dark:border-violet-800 dark:bg-white/5 dark:text-violet-300"
              >
                <Calendar className="h-3.5 w-3.5 text-violet-600" />
                Abrir no Planner 360
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>

              <Button
                onClick={() => openCreateModal(1)}
                className="gradient-button rounded-full text-xs font-black shadow-sm px-4"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Nova Meta
              </Button>
            </div>
          }
        />

        {/* Barra de Seleção de Mês e Painel Geral */}
        <Surface className="p-5 sm:p-6 overflow-hidden">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Navegador de Mês */}
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => changeMonth(-1)}
                className="h-8 w-8 p-0 rounded-full border-violet-200"
                title="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="text-center sm:text-left">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                  CICLO MENSAL
                </span>
                <h3 className="text-lg font-black tracking-tight">{currentMonthLabel}</h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => changeMonth(1)}
                className="h-8 w-8 p-0 rounded-full border-violet-200"
                title="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Progresso Geral */}
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="flex items-baseline justify-end gap-1.5">
                  <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
                    {completedGoals}/{totalGoals}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">metas</span>
                </div>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {mapProgressPct}% do mapa dominado
                </span>
              </div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-[0_6px_18px_rgba(168,85,247,0.3)]">
                <Trophy className="h-6 w-6" />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <Progress
              value={mapProgressPct}
              className="h-3.5 rounded-full bg-violet-100 [&>div]:bg-gradient-to-r [&>div]:from-violet-500 [&>div]:via-fuchsia-500 [&>div]:to-pink-500 dark:bg-violet-900/30"
            />
          </div>

          {/* Sugestões Inteligentes com base nos dados do usuário */}
          <div className="mt-5 border-t border-violet-100 pt-4 dark:border-violet-900/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black flex items-center gap-1.5 text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                Sugestões Rápidas (baseadas no seu progresso real)
              </span>
              <span className="text-[11px] font-bold text-muted-foreground">
                Ofensiva atual: {user?.streak || 1} dias · {pendingLessons.length} aulas pendentes
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  applyPreset({
                    title: `Concluir ${Math.min(5, Math.max(3, pendingLessons.length))} aulas na Sala de Aula`,
                    description: 'Avançar nos conteúdos para manter a constância de estudos.',
                    category: 'aulas',
                    target: Math.min(5, Math.max(3, pendingLessons.length)),
                    unit: 'aulas',
                    week: 1,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50/70 px-3 py-1 text-[11px] font-bold text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-300 transition"
              >
                <GraduationCap className="h-3 w-3" />+ Meta:{' '}
                {Math.min(5, Math.max(3, pendingLessons.length))} Aulas na Sala de Aula
              </button>

              <button
                onClick={() =>
                  applyPreset({
                    title: `Alcançar ofensiva de ${(user?.streak || 1) + 7} dias`,
                    description: 'Manter a sequência sem interrupções neste mês.',
                    category: 'ofensiva',
                    target: (user?.streak || 1) + 7,
                    unit: 'dias',
                    week: 2,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/70 px-3 py-1 text-[11px] font-bold text-amber-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300 transition"
              >
                <Flame className="h-3 w-3" />+ Meta: Ofensiva de {(user?.streak || 1) + 7} dias
              </button>

              <button
                onClick={() =>
                  applyPreset({
                    title: 'Completar 15 horas no cronômetro do Planner 360',
                    description: 'Cronometrar sessões líquidas com blocos de estudo profundo.',
                    category: 'horas',
                    target: 15,
                    unit: 'horas',
                    week: 3,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50/70 px-3 py-1 text-[11px] font-bold text-pink-700 hover:bg-pink-100 dark:border-pink-800 dark:bg-pink-950/30 dark:text-pink-300 transition"
              >
                <Clock className="h-3 w-3" />+ Meta: 15 Horas com Planner 360
              </button>
            </div>
          </div>
        </Surface>

        {/* MAPA VISUAL DO MÊS: Trilha com Checkpoints das 4 Semanas */}
        <div className="space-y-6">
          {[1, 2, 3, 4].map((weekNum) => {
            const weekGoals = goalsByWeek[weekNum] || []
            const weekCompleted = weekGoals.filter((g) => g.completed).length
            const weekTotal = weekGoals.length
            const isWeekDone = weekTotal > 0 && weekCompleted === weekTotal

            return (
              <section key={weekNum} className="space-y-3">
                {/* Linha de Checkpoint da Semana */}
                <div className="flex items-center justify-between border-b border-violet-100 pb-2 dark:border-violet-900">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        'grid h-8 w-8 place-items-center rounded-full text-xs font-black shadow-xs',
                        isWeekDone
                          ? 'bg-emerald-500 text-white'
                          : weekCompleted > 0
                            ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white'
                            : 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-200',
                      )}
                    >
                      {isWeekDone ? <CheckCircle2 className="h-4 w-4" /> : `S${weekNum}`}
                    </div>
                    <div>
                      <h3 className="text-base font-black tracking-tight">
                        Checkpoint da Semana {weekNum}
                        <span className="ml-2 text-xs font-bold text-muted-foreground">
                          {weekNum === 1 && '(Dias 1 a 7)'}
                          {weekNum === 2 && '(Dias 8 a 14)'}
                          {weekNum === 3 && '(Dias 15 a 21)'}
                          {weekNum === 4 && '(Dias 22 até o fim do mês)'}
                        </span>
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground">
                      {weekCompleted}/{weekTotal} concluídas
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openCreateModal(weekNum)}
                      className="h-7 rounded-full text-xs font-bold text-violet-600 hover:bg-violet-50 dark:text-violet-400"
                    >
                      <Plus className="mr-1 h-3 w-3" />
                      Adicionar nesta semana
                    </Button>
                  </div>
                </div>

                {/* Cards das Metas da Semana */}
                {weekGoals.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-violet-200 p-6 text-center bg-violet-50/20 dark:border-violet-900/60 dark:bg-white/[0.01]">
                    <p className="text-xs text-muted-foreground">
                      Nenhuma meta definida para a Semana {weekNum}.
                    </p>
                    <Button
                      variant="link"
                      onClick={() => openCreateModal(weekNum)}
                      className="text-xs font-black text-violet-600 dark:text-violet-400 p-0 h-auto mt-1"
                    >
                      + Definir meta para este checkpoint
                    </Button>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {weekGoals.map((goal) => {
                      const meta = categoryMeta[goal.category] || categoryMeta.geral
                      const Icon = meta.icon
                      const pct = Math.min(100, Math.round((goal.current / goal.target) * 100))

                      return (
                        <Surface
                          key={goal.id}
                          className={cn(
                            'p-4 transition duration-200 card-lift flex flex-col justify-between',
                            goal.completed &&
                              'border-emerald-200 bg-emerald-50/25 dark:border-emerald-900/40 dark:bg-emerald-950/10',
                          )}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black',
                                  meta.badge,
                                )}
                              >
                                <Icon className="h-3 w-3" />
                                {meta.label}
                              </span>

                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditModal(goal)}
                                  className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-violet-600"
                                  title="Editar meta"
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={deletingId === goal.id}
                                  onClick={() => void handleDelete(goal.id)}
                                  className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-rose-600"
                                  title="Excluir meta"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-start gap-2.5">
                              <button
                                onClick={() => void handleToggle(goal)}
                                className={cn(
                                  'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition',
                                  goal.completed
                                    ? 'border-emerald-500 bg-emerald-500 text-white'
                                    : 'border-violet-300 hover:border-violet-500 text-transparent dark:border-violet-700',
                                )}
                                title={goal.completed ? 'Desmarcar' : 'Marcar como concluída'}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>

                              <div className="min-w-0 flex-1">
                                <h4
                                  className={cn(
                                    'text-sm font-black leading-snug',
                                    goal.completed && 'line-through text-muted-foreground',
                                  )}
                                >
                                  {goal.title}
                                </h4>
                                {goal.description && (
                                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                                    {goal.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 border-t border-violet-100 pt-3 dark:border-violet-900/50">
                            <div className="flex items-center justify-between text-[11px] font-extrabold text-muted-foreground">
                              <span>Progresso</span>
                              <span className="text-foreground">
                                {goal.current} de {goal.target} {goal.unit} ({pct}%)
                              </span>
                            </div>

                            <Progress
                              value={pct}
                              className={cn(
                                'mt-1.5 h-2 rounded-full bg-violet-100 dark:bg-violet-900/30',
                                goal.completed
                                  ? '[&>div]:bg-emerald-500'
                                  : '[&>div]:bg-gradient-to-r [&>div]:from-violet-500 [&>div]:to-pink-500',
                              )}
                            />

                            {/* Badges de Status de Evidência e Validação */}
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              {goal.evidence_status === 'validada' ? (
                                <Badge className="bg-emerald-600 text-white font-black text-[10px] px-2.5 py-0.5 shadow-2xs gap-1">
                                  <CheckCircle2 className="h-3 w-3" /> Validada pela Coordenação
                                </Badge>
                              ) : goal.evidence_status === 'submetida' ? (
                                <Badge className="bg-amber-500 text-white font-black text-[10px] px-2.5 py-0.5 shadow-2xs gap-1 animate-pulse">
                                  ⏳ Evidência enviada (aguardando validação)
                                </Badge>
                              ) : goal.evidence_status === 'revisao_solicitada' ? (
                                <Badge className="bg-rose-500 text-white font-black text-[10px] px-2.5 py-0.5 shadow-2xs gap-1">
                                  ⚠️ Devolvida para ajuste
                                </Badge>
                              ) : goal.completed ? (
                                <Badge
                                  variant="outline"
                                  className="text-zinc-600 border-zinc-300 font-bold text-[10px]"
                                >
                                  Concluída sem evidência
                                </Badge>
                              ) : null}
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                              {!goal.completed ? (
                                <>
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => void handleIncrement(goal)}
                                      className="h-7 rounded-full text-[11px] font-bold border-violet-200"
                                    >
                                      +1 {goal.unit.slice(0, 5)}
                                    </Button>

                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openEvidenceModal(goal)}
                                      className="h-7 rounded-full text-[11px] font-extrabold border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400"
                                      title="Anexar link do Canva, Drive ou comprovação"
                                    >
                                      📎 Anexar Evidência
                                    </Button>
                                  </div>

                                  <Button
                                    size="sm"
                                    onClick={() => void handleToggle(goal)}
                                    className="gradient-button h-7 rounded-full text-[11px] font-black px-3"
                                  >
                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                    Concluir
                                  </Button>
                                </>
                              ) : (
                                <div className="ml-auto flex flex-wrap items-center gap-2">
                                  {goal.evidence_status !== 'validada' && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openEvidenceModal(goal)}
                                      className="h-6 text-[10px] font-bold border-violet-200 text-violet-700 hover:bg-violet-50 px-2"
                                    >
                                      Editar Evidência
                                    </Button>
                                  )}

                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => void handleToggle(goal)}
                                    className="h-6 text-[10px] text-muted-foreground hover:text-foreground px-2"
                                    title="Reabrir meta"
                                  >
                                    Reabrir
                                  </Button>
                                </div>
                              )}
                            </div>

                            {/* Exibição da Evidência Registrada e Devoluções */}
                            {(goal.evidence_text || goal.evidence_url) && (
                              <div
                                className={cn(
                                  'mt-2.5 rounded-xl p-2.5 text-xs space-y-1.5 border',
                                  goal.evidence_status === 'validada'
                                    ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-950 dark:bg-emerald-950/30 dark:border-emerald-900/60 dark:text-emerald-100'
                                    : goal.evidence_status === 'revisao_solicitada'
                                      ? 'bg-rose-50/70 border-rose-200 text-rose-950 dark:bg-rose-950/30 dark:border-rose-900/60 dark:text-rose-100'
                                      : 'bg-amber-50/70 border-amber-200/80 text-amber-950 dark:bg-amber-950/30 dark:border-amber-900/60 dark:text-amber-100',
                                )}
                              >
                                <div className="flex items-center justify-between text-[10px] font-black uppercase">
                                  <span className="flex items-center gap-1">
                                    📎 Evidência Registrada
                                    {goal.evidence_status === 'validada' && ' · APROVADA (+XP)'}
                                    {goal.evidence_status === 'submetida' && ' · EM ANÁLISE'}
                                  </span>
                                  {goal.evidence_submitted_at && (
                                    <span>
                                      {new Date(goal.evidence_submitted_at).toLocaleDateString(
                                        'pt-BR',
                                      )}
                                    </span>
                                  )}
                                </div>
                                {goal.evidence_text && (
                                  <p className="text-[11px] leading-relaxed italic">
                                    "{goal.evidence_text}"
                                  </p>
                                )}
                                {goal.evidence_url && (
                                  <a
                                    href={goal.evidence_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 hover:underline dark:text-violet-300"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    Acessar link da evidência (Canva / Drive / Projeto)
                                  </a>
                                )}

                                {/* Comentário do Administrador/Professor em caso de devolução ou validação */}
                                {goal.evidence_review_notes && (
                                  <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10 text-[11px]">
                                    <span className="font-extrabold block">
                                      💬 Parecer da Equipe:
                                    </span>
                                    <p className="text-zinc-700 dark:text-zinc-300">
                                      {goal.evidence_review_notes}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </Surface>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </div>

      {/* Modal de Envio Obrigatório de Evidência ao Concluir Meta */}
      <Dialog open={evidenceModalOpen} onOpenChange={setEvidenceModalOpen}>
        <DialogContent className="max-w-md rounded-3xl border-violet-100 dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-xl font-black flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Registrar Evidência da Meta
            </DialogTitle>
            <DialogDescription className="text-xs">
              Para validar a conclusão desta meta, registre o que foi realizado ou anexe o link
              comprobatório.
            </DialogDescription>
          </DialogHeader>

          {goalForEvidence && (
            <form onSubmit={handleConfirmEvidence} className="space-y-4">
              <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-900/50 p-3 text-xs">
                <span className="text-[10px] uppercase font-bold text-violet-700 dark:text-violet-400 block">
                  Meta Selecionada:
                </span>
                <p className="font-bold text-foreground mt-0.5">{goalForEvidence.title}</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ev-text" className="text-xs font-black">
                  Descrição da Evidência / O que foi entregue *
                </Label>
                <Textarea
                  id="ev-text"
                  value={evidenceText}
                  onChange={(e) => setEvidenceText(e.target.value)}
                  placeholder="Ex: Concluí os 5 exercícios de sintaxe, fiz as anotações no caderno e tirei 90% no simulado..."
                  className="min-h-24 rounded-2xl text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ev-url" className="text-xs font-black">
                  Link da Evidência / Projeto (opcional)
                </Label>
                <Input
                  id="ev-url"
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://drive.google.com/... ou https://github.com/..."
                  className="rounded-2xl text-xs h-10"
                />
                <p className="text-[10px] text-muted-foreground">
                  Link público do Google Drive, Notion, GitHub ou print da atividade.
                </p>
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEvidenceModalOpen(false)}
                  className="rounded-2xl text-xs font-bold"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={submittingEvidence}
                  className="rounded-2xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
                >
                  {submittingEvidence ? (
                    <>
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Enviar Evidência para Validação
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
