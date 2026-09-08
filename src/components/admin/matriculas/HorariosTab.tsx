import React, { useState, useEffect } from 'react'
import {
  Clock,
  Plus,
  Pencil,
  Trash2,
  Users,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import { useToast } from '@/hooks/use-toast'
import { ClassScheduleRecord } from '@/types/community'
import {
  listClassSchedules,
  createClassSchedule,
  updateClassSchedule,
  deleteClassSchedule,
} from '@/services/community'
import { NovoHorarioModal } from './NovoHorarioModal'

interface HorariosTabProps {
  courses: Array<{ id: string; title: string }>
  initialOpenNewModal?: boolean
}

export function HorariosTab({ courses, initialOpenNewModal = false }: HorariosTabProps) {
  const { toast } = useToast()
  const [schedules, setSchedules] = useState<ClassScheduleRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(initialOpenNewModal)
  const [editingSchedule, setEditingSchedule] = useState<ClassScheduleRecord | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDay, setSelectedDay] = useState<string>('todos')
  const [selectedModality, setSelectedModality] = useState<string>('todos')

  useEffect(() => {
    loadSchedules()
  }, [])

  useEffect(() => {
    if (initialOpenNewModal) {
      setModalOpen(true)
    }
  }, [initialOpenNewModal])

  const loadSchedules = async () => {
    setLoading(true)
    try {
      const list = await listClassSchedules()
      setSchedules(list)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar horários',
        description: err?.message || 'Não foi possível carregar a lista de horários.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSchedule = async (scheduleData: Partial<ClassScheduleRecord>) => {
    if (scheduleData.id) {
      const updated = await updateClassSchedule(scheduleData.id, scheduleData)
      setSchedules((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
      toast({
        title: 'Horário atualizado',
        description: 'As alterações foram salvas com sucesso.',
      })
    } else {
      const created = await createClassSchedule(scheduleData)
      setSchedules((prev) => [...prev, created])
      toast({
        title: 'Horário criado!',
        description: 'Novo horário disponível para as turmas e matrículas.',
      })
    }
  }

  const handleDelete = async (schedule: ClassScheduleRecord) => {
    if (
      !window.confirm(
        `Deseja realmente remover o horário de ${schedule.day_of_week} às ${schedule.start_time}?`,
      )
    ) {
      return
    }
    try {
      await deleteClassSchedule(schedule.id)
      setSchedules((prev) => prev.filter((s) => s.id !== schedule.id))
      toast({
        title: 'Horário removido',
        description: 'O horário foi excluído do sistema.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Não foi possível remover o horário.',
        variant: 'destructive',
      })
    }
  }

  const filtered = schedules.filter((s) => {
    if (selectedDay !== 'todos' && s.day_of_week !== selectedDay) return false
    if (selectedModality !== 'todos' && s.modality !== selectedModality) return false
    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase()
    return (
      (s.course_title || '').toLowerCase().includes(term) ||
      s.day_of_week.toLowerCase().includes(term) ||
      (s.instructor || '').toLowerCase().includes(term) ||
      (s.room_or_link || '').toLowerCase().includes(term) ||
      `${s.start_time} - ${s.end_time}`.includes(term)
    )
  })

  // Agrupamento por dia da semana
  const dayOrder: Record<string, number> = {
    'Segunda-feira': 1,
    'Terça-feira': 2,
    'Quarta-feira': 3,
    'Quinta-feira': 4,
    'Sexta-feira': 5,
    Sábado: 6,
    Domingo: 7,
  }

  const sortedFiltered = [...filtered].sort((a, b) => {
    const dDiff = (dayOrder[a.day_of_week] || 99) - (dayOrder[b.day_of_week] || 99)
    if (dDiff !== 0) return dDiff
    return a.start_time.localeCompare(b.start_time)
  })

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <Surface className="p-6 rounded-[28px] border-violet-100/80 dark:border-violet-900/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-bold dark:bg-violet-950/60 dark:text-violet-300">
              <Clock className="h-3.5 w-3.5" />
              <span>Gestão de Horários e Vagas</span>
            </div>
            <h2 className="text-xl font-black text-foreground flex items-center gap-2">
              Grade de Horários das Turmas
            </h2>
            <p className="text-xs text-muted-foreground max-w-xl">
              Cadastre e gerencie os horários presenciais e EAD. Os horários aqui configurados
              alimentam o seletor de turmas do formulário de matrícula em tempo real.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => {
              setEditingSchedule(null)
              setModalOpen(true)
            }}
            className="gradient-button rounded-2xl text-xs font-black px-5 py-2.5 gap-2 shadow-xs shrink-0 self-start md:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Horário</span>
          </Button>
        </div>

        {/* Filtros e Busca */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 mt-6 border-t border-border/50">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar curso, instrutor ou sala..."
              className="pl-8 h-9 rounded-2xl text-xs bg-background"
            />
          </div>

          <div>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="w-full h-9 rounded-2xl border border-input bg-background px-3 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="todos">Todos os Dias</option>
              {Object.keys(dayOrder).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedModality}
              onChange={(e) => setSelectedModality(e.target.value)}
              className="w-full h-9 rounded-2xl border border-input bg-background px-3 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="todos">Todas as Modalidades</option>
              <option value="Presencial">🏫 Presencial</option>
              <option value="EAD">🌐 EAD</option>
              <option value="Híbrido">🔄 Híbrido</option>
            </select>
          </div>
        </div>
      </Surface>

      {/* Grid de Cards de Horários */}
      {loading ? (
        <Surface className="p-12 text-center rounded-[28px] text-muted-foreground font-bold">
          Carregando grade de horários...
        </Surface>
      ) : sortedFiltered.length === 0 ? (
        <Surface className="p-12 text-center rounded-[28px] space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 mx-auto flex items-center justify-center">
            <Clock className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">Nenhum horário encontrado</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Não há horários cadastrados para os filtros selecionados. Clique em "Novo Horário" para
            adicionar um novo slot de aula.
          </p>
          <Button
            type="button"
            onClick={() => {
              setEditingSchedule(null)
              setModalOpen(true)
            }}
            className="gradient-button rounded-2xl text-xs font-bold px-4 mt-2"
          >
            Cadastrar Primeiro Horário
          </Button>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedFiltered.map((s) => (
            <Surface
              key={s.id}
              className="p-5 rounded-[24px] border-violet-100/90 hover:border-violet-300 transition-all shadow-xs flex flex-col justify-between space-y-4 dark:border-violet-900/50"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      {s.day_of_week}
                    </span>
                    <h4 className="text-sm font-black text-foreground line-clamp-1">
                      {s.course_title || 'Todos os Cursos'}
                    </h4>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold border-violet-200 text-violet-700 bg-violet-50/50 dark:border-violet-800 dark:text-violet-300"
                  >
                    {s.modality === 'Presencial'
                      ? '🏫 Presencial'
                      : s.modality === 'EAD'
                        ? '🌐 EAD'
                        : '🔄 Híbrido'}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 p-3 rounded-2xl bg-violet-50/70 border border-violet-100 dark:bg-violet-950/30 dark:border-violet-900/40">
                  <Clock className="h-4 w-4 text-violet-700 dark:text-violet-300 shrink-0" />
                  <span className="text-sm font-black text-violet-900 dark:text-violet-200">
                    {s.start_time} às {s.end_time}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Instrutor:</span>
                    <span className="font-bold text-foreground">{s.instructor || 'A definir'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Sala/Local:</span>
                    <span className="font-bold text-foreground">
                      {s.room_or_link || 'Laboratório'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Capacidade:</span>
                    <span className="font-bold text-foreground flex items-center gap-1">
                      <Users className="h-3 w-3 text-muted-foreground" />
                      {s.max_students || 15} vagas
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingSchedule(s)
                    setModalOpen(true)
                  }}
                  className="rounded-xl text-xs font-bold text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/40 gap-1 h-8"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(s)}
                  className="rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 h-8 px-2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* Modal Novo Horário (Screenshot 3) */}
      <NovoHorarioModal
        open={modalOpen}
        onOpenChange={(isOpen) => {
          setModalOpen(isOpen)
          if (!isOpen) setEditingSchedule(null)
        }}
        courses={courses}
        initialData={editingSchedule}
        onSave={handleSaveSchedule}
      />
    </div>
  )
}
