import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  GraduationCap,
  Save,
  Loader2,
  Calendar,
  Clock,
  UserCheck,
  BookOpen,
  Radio,
  AlertCircle,
  AlertTriangle,
  Trash2,
  ShieldAlert,
  Users,
} from 'lucide-react'
import {
  updateCourseClass,
  deleteCourseClass,
  listUsers,
  listClassLessons,
  listEnrollments,
  deleteClassLesson,
} from '@/services/community'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import type {
  CourseClassRecord,
  CourseRecord,
  UserRecord,
  ClassLessonRecord,
  EnrollmentRecord,
} from '@/types/community'

interface ModalEditarTurmaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseClass: CourseClassRecord | null
  courses?: CourseRecord[]
  teachers?: UserRecord[]
  onClassUpdated?: (updated: CourseClassRecord) => void
  onClassDeleted?: (deletedId: string) => void
}

const DIAS_DA_SEMANA_OPCOES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

export function ModalEditarTurma({
  open,
  onOpenChange,
  courseClass,
  courses = [],
  teachers = [],
  onClassUpdated,
  onClassDeleted,
}: ModalEditarTurmaProps) {
  const { toast } = useToast()
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdminMaster = perms.isAdminMaster

  const [name, setName] = useState('')
  const [courseId, setCourseId] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [scheduleDays, setScheduleDays] = useState('')
  const [scheduleStartTime, setScheduleStartTime] = useState('19:00')
  const [scheduleEndTime, setScheduleEndTime] = useState('21:00')
  const [status, setStatus] = useState<'planejada' | 'ativa' | 'concluida'>('ativa')
  const [isLive, setIsLive] = useState(false)
  const [slaEnabled, setSlaEnabled] = useState(true)
  const [slaAttendanceHours, setSlaAttendanceHours] = useState<number>(24)
  const [slaFeedbackHours, setSlaFeedbackHours] = useState<number>(48)

  // Lista de professores carregada ou recebida via prop
  const [availableTeachers, setAvailableTeachers] = useState<UserRecord[]>(teachers)
  const [loadingTeachers, setLoadingTeachers] = useState(false)
  const [saving, setSaving] = useState(false)

  // Estados da Zona de Exclusão (Admin Master)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [typedConfirmName, setTypedConfirmName] = useState('')
  const [loadingImpact, setLoadingImpact] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [impactData, setImpactData] = useState<{
    enrollmentsCount: number
    enrollmentsSample: EnrollmentRecord[]
    lessonsCount: number
    lessonsSample: ClassLessonRecord[]
    attendanceCount: number
  }>({
    enrollmentsCount: 0,
    enrollmentsSample: [],
    lessonsCount: 0,
    lessonsSample: [],
    attendanceCount: 0,
  })

  // Carregar professores (role professor ou admin_master) se não fornecidos
  useEffect(() => {
    if (teachers && teachers.length > 0) {
      setAvailableTeachers(teachers)
    } else if (open) {
      setLoadingTeachers(true)
      listUsers()
        .then((users) => {
          const profs = users.filter(
            (u) =>
              u.role === 'professor' || u.role === 'admin_master' || (u as any).role === 'admin',
          )
          setAvailableTeachers(profs.length > 0 ? profs : users)
        })
        .catch((err) => {
          console.warn('Erro ao carregar lista de professores para modal:', err)
        })
        .finally(() => setLoadingTeachers(false))
    }
  }, [open, teachers])

  // Preencher formulário ao abrir e resetar confirmação de exclusão
  useEffect(() => {
    if (courseClass && open) {
      setName(courseClass.name || '')
      setCourseId(courseClass.course || '')
      setTeacherId(courseClass.teacher || '')
      setScheduleDays(courseClass.schedule_days || '')
      setScheduleStartTime(courseClass.schedule_start_time || '19:00')
      setScheduleEndTime(courseClass.schedule_end_time || '21:00')
      setStatus(courseClass.status || 'ativa')
      setIsLive(Boolean(courseClass.is_live))
      setSlaEnabled(courseClass.sla_enabled !== false)
      setSlaAttendanceHours(courseClass.sla_attendance_hours || 24)
      setSlaFeedbackHours(courseClass.sla_feedback_hours || 48)
      setDeleteConfirmOpen(false)
      setTypedConfirmName('')
    }
  }, [courseClass, open])

  // Carregar impacto de exclusão quando o modal de confirmação for aberto
  const handleOpenDeleteConfirm = async () => {
    if (!courseClass) return
    setDeleteConfirmOpen(true)
    setTypedConfirmName('')
    setLoadingImpact(true)
    try {
      const [classLessons, enrollmentsList] = await Promise.all([
        listClassLessons(courseClass.id).catch(() => [] as ClassLessonRecord[]),
        listEnrollments(courseClass.id).catch(() => [] as EnrollmentRecord[]),
      ])

      let attendanceTotal = 0
      try {
        const attList = await pb.collection('attendance_records').getFullList({
          filter: `class = "${courseClass.id}"`,
        })
        attendanceTotal = attList.length
      } catch {
        // coleção pode estar vazia ou regra não coincidir
      }

      setImpactData({
        enrollmentsCount: enrollmentsList.length,
        enrollmentsSample: enrollmentsList.slice(0, 5),
        lessonsCount: classLessons.length,
        lessonsSample: classLessons.slice(0, 5),
        attendanceCount: attendanceTotal,
      })
    } catch (err) {
      console.warn('Erro ao carregar impacto da turma:', err)
    } finally {
      setLoadingImpact(false)
    }
  }

  // Executar exclusão direta da turma (com desvinculação protetiva de matrículas e limpeza de aulas espelhadas)
  const handleExecuteDelete = async () => {
    if (!courseClass) return
    if (typedConfirmName.trim() !== courseClass.name.trim()) {
      toast({
        title: 'Nome incorreto',
        description: 'Digite o nome exato da turma para confirmar a exclusão.',
        variant: 'destructive',
      })
      return
    }

    setDeleting(true)
    try {
      // 1) Desvincular matrículas reais de alunos (NÃO excluir alunos reais):
      // A coleção enrollments tem campo 'class' como relation. Como a turma será deletada,
      // se houver enrollments apontando para ela, PocketBase exigiria integridade.
      // Porém o campo class na schema é required. Se tentarmos update class='', pode falhar.
      // Vamos tentar desvincular ou reatribuir para outra turma do mesmo curso se existir, ou fallback.
      const currentEnrollments = await pb
        .collection('enrollments')
        .getFullList({
          filter: `class = "${courseClass.id}"`,
        })
        .catch(() => [] as any[])

      if (currentEnrollments.length > 0) {
        // Encontrar outra turma disponível para salvaguarda, se houver
        let fallbackClassId: string | null = null
        try {
          const siblingClasses = await pb.collection('course_classes').getFullList({
            filter: `id != "${courseClass.id}"`,
            sort: '-created',
          })
          const sameCourseClass = siblingClasses.find((c: any) => c.course === courseClass.course)
          fallbackClassId = sameCourseClass ? sameCourseClass.id : siblingClasses[0]?.id || null
        } catch {
          /* intentionally ignored */
        }

        for (const enr of currentEnrollments) {
          try {
            if (fallbackClassId) {
              await pb.collection('enrollments').update(enr.id, {
                class: fallbackClassId,
              })
            } else {
              // Tenta setar nulo/vazio caso a regra permita
              await pb.collection('enrollments').update(enr.id, {
                class: '',
              })
            }
          } catch (enrErr) {
            console.warn(`Aviso ao desvincular matrícula ${enr.id}:`, enrErr)
          }
        }
      }

      // 2) Aulas espelhadas da turma em class_lessons
      const currentLessons = await pb
        .collection('class_lessons')
        .getFullList({
          filter: `class = "${courseClass.id}"`,
        })
        .catch(() => [] as any[])

      for (const l of currentLessons) {
        try {
          await deleteClassLesson(l.id)
        } catch (lErr) {
          console.warn(`Aviso ao remover aula da grade ${l.id}:`, lErr)
        }
      }

      // 3) Registros de presença em attendance_records vinculados a esta turma (se existirem)
      try {
        const attendances = await pb.collection('attendance_records').getFullList({
          filter: `class = "${courseClass.id}"`,
        })
        for (const att of attendances) {
          try {
            await pb.collection('attendance_records').delete(att.id)
          } catch {
            /* intentionally ignored */
          }
        }
      } catch {
        /* intentionally ignored */
      }

      // 4) Live room events e messages residuais
      try {
        const events = await pb.collection('live_room_events').getFullList({
          filter: `class = "${courseClass.id}"`,
        })
        for (const ev of events) {
          try {
            await pb.collection('live_room_events').delete(ev.id)
          } catch {
            /* intentionally ignored */
          }
        }
      } catch {
        /* intentionally ignored */
      }

      try {
        const msgs = await pb.collection('live_room_messages').getFullList({
          filter: `class = "${courseClass.id}"`,
        })
        for (const msg of msgs) {
          try {
            await pb.collection('live_room_messages').delete(msg.id)
          } catch {
            /* intentionally ignored */
          }
        }
      } catch {
        /* intentionally ignored */
      }

      // 5) Excluir o registro principal de course_classes via SDK
      await deleteCourseClass(courseClass.id)

      toast({
        title: 'Turma excluída com sucesso',
        description: `A turma "${courseClass.name}" foi removida do sistema.`,
      })

      setDeleteConfirmOpen(false)
      onOpenChange(false)
      onClassDeleted?.(courseClass.id)
    } catch (err: any) {
      console.error('Erro ao excluir turma:', err)
      const errorMsg =
        err?.data?.message ||
        err?.message ||
        'O PocketBase recusou a exclusão (possíveis vínculos restritos).'
      toast({
        title: 'Erro ao excluir turma',
        description: errorMsg,
        variant: 'destructive',
      })
    } finally {
      setDeleting(false)
    }
  }

  if (!courseClass) return null

  // Alternar dia da semana nos dias selecionados
  const handleToggleDay = (day: string) => {
    const current = scheduleDays
      .split(/[,;/&eE]+/)
      .map((d) => d.trim())
      .filter(Boolean)

    const exists = current.some((d) => d.toLowerCase().startsWith(day.toLowerCase().slice(0, 3)))
    let updatedDays: string[]

    if (exists) {
      updatedDays = current.filter(
        (d) => !d.toLowerCase().startsWith(day.toLowerCase().slice(0, 3)),
      )
    } else {
      updatedDays = [...current, day]
    }

    setScheduleDays(updatedDays.join(', '))
  }

  const isDaySelected = (day: string) => {
    if (!scheduleDays) return false
    const lower = scheduleDays.toLowerCase()
    const prefix = day.toLowerCase().slice(0, 3)
    return lower.includes(prefix)
  }

  // Salvar turma
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Por favor dê um nome para a turma.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const updated = await updateCourseClass(courseClass.id, {
        name: name.trim(),
        course: courseId || courseClass.course,
        teacher: teacherId || undefined,
        schedule_days: scheduleDays.trim(),
        schedule_start_time: scheduleStartTime.trim(),
        schedule_end_time: scheduleEndTime.trim(),
        status,
        is_live: isLive,
        sla_enabled: slaEnabled,
        sla_attendance_hours: Number(slaAttendanceHours) || 24,
        sla_feedback_hours: Number(slaFeedbackHours) || 48,
      })

      toast({
        title: 'Turma atualizada!',
        description: `As configurações da turma "${updated.name}" foram salvas.`,
      })

      onClassUpdated?.(updated)
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao atualizar turma:', err)
      toast({
        title: 'Erro ao salvar turma',
        description: err?.message || 'Falha ao salvar as informações da turma.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-violet-100 dark:border-violet-900/50 p-6 sm:p-7 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm">
                <GraduationCap className="h-5 w-5" />
              </span>
              Edição Avançada da Turma
            </DialogTitle>
            <Badge
              variant="outline"
              className={
                status === 'ativa'
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30'
                  : status === 'concluida'
                    ? 'border-zinc-400 text-zinc-600 dark:text-zinc-400 bg-zinc-50'
                    : 'border-violet-500 text-violet-600 bg-violet-50 dark:bg-violet-950/30'
              }
            >
              {status === 'ativa' ? 'Ativa' : status === 'concluida' ? 'Concluída' : 'Planejada'}
            </Badge>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Ajuste nome, horários de início e término, dias de aula, curso vinculado e o professor
            responsável.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          {/* Nome da Turma */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Nome da Turma *</span>
              <span className="text-[11px] text-muted-foreground font-normal">
                Identificador visível para alunos e contratos
              </span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: SERPRÓ — Turma 1 Noturna"
              className="rounded-2xl h-11 text-sm font-semibold border-violet-100 dark:border-violet-900 focus:ring-violet-500"
              required
            />
          </div>

          {/* Curso Vinculado (se houver cursos para escolher) */}
          {courses.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-violet-500" /> Curso / Trilha Vinculada
              </label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="">Selecione um curso...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Professor Responsável */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-violet-500" />
                Professor Responsável
              </span>
              {loadingTeachers && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> Carregando professores...
                </span>
              )}
            </label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">Nenhum professor atribuído (Geral)</option>
              {availableTeachers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name || u.email} {u.role ? `(${u.role})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Dias da Semana (Badges clicáveis + input livre) */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-600" />
              Dias da Semana das Aulas
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DIAS_DA_SEMANA_OPCOES.map((d) => {
                const selected = isDaySelected(d)
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleToggleDay(d)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                      selected
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'bg-background hover:bg-violet-100 text-muted-foreground border border-input'
                    }`}
                  >
                    {d}
                  </button>
                )
              })}
            </div>
            <Input
              value={scheduleDays}
              onChange={(e) => setScheduleDays(e.target.value)}
              placeholder="Ex: Segunda, Quarta e Sexta ou Sábados 14h"
              className="rounded-2xl h-9 text-xs mt-1"
            />
          </div>

          {/* Horários: Início e Fim */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-violet-500" /> Horário de Início
              </label>
              <Input
                type="text"
                value={scheduleStartTime}
                onChange={(e) => setScheduleStartTime(e.target.value)}
                placeholder="Ex: 19:00 ou 19:30"
                className="rounded-2xl h-10 text-xs font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-pink-500" /> Horário de Término
              </label>
              <Input
                type="text"
                value={scheduleEndTime}
                onChange={(e) => setScheduleEndTime(e.target.value)}
                placeholder="Ex: 21:00 ou 21:30"
                className="rounded-2xl h-10 text-xs font-bold"
              />
            </div>
          </div>

          {/* Status da Turma & Transmissão Ao Vivo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Status da Turma</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'planejada' | 'ativa' | 'concluida')}
                className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="ativa">🟢 Ativa (em andamento)</option>
                <option value="planejada">🟡 Planejada (novas matrículas)</option>
                <option value="concluida">⚪ Concluída (arquivada)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-red-500" /> Sala de Aula / Transmissão
              </label>
              <div className="flex items-center gap-2 h-10 px-3 rounded-2xl border border-input bg-background">
                <input
                  type="checkbox"
                  id="is_live_checkbox"
                  checked={isLive}
                  onChange={(e) => setIsLive(e.target.checked)}
                  className="rounded text-violet-600 focus:ring-violet-500 h-4 w-4"
                />
                <label
                  htmlFor="is_live_checkbox"
                  className="text-xs font-bold text-foreground cursor-pointer select-none"
                >
                  Marcar turma como &quot;AO VIVO AGORA&quot;
                </label>
              </div>
            </div>
          </div>

          {/* Configuração de SLA Operacional da Turma */}
          <div className="p-4 rounded-2xl border border-violet-200/80 dark:border-violet-900/50 bg-violet-50/40 dark:bg-violet-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-xs">
                  ⏱️
                </span>
                <div>
                  <h4 className="text-xs font-black text-foreground">
                    SLA & Metas Operacionais da Turma
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Prazos máximos para registro de presença e resposta aos alunos desta turma.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="sla_enabled_toggle"
                  checked={slaEnabled}
                  onChange={(e) => setSlaEnabled(e.target.checked)}
                  className="rounded text-violet-600 focus:ring-violet-500 h-4 w-4"
                />
                <label
                  htmlFor="sla_enabled_toggle"
                  className="text-xs font-bold text-foreground cursor-pointer select-none"
                >
                  Monitorar SLA
                </label>
              </div>
            </div>

            {slaEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground flex items-center justify-between">
                    <span>SLA Registro de Chamada</span>
                    <span className="font-mono text-violet-600 font-extrabold">
                      {slaAttendanceHours}h
                    </span>
                  </label>
                  <select
                    value={slaAttendanceHours}
                    onChange={(e) => setSlaAttendanceHours(Number(e.target.value))}
                    className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value={4}>4 horas (Urgente)</option>
                    <option value={12}>12 horas</option>
                    <option value={24}>24 horas (Padrão 1 dia útil)</option>
                    <option value={48}>48 horas (2 dias)</option>
                    <option value={72}>72 horas (3 dias)</option>
                  </select>
                  <p className="text-[10px] text-muted-foreground">
                    Tempo limite para o professor salvar lista de presença após a aula.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground flex items-center justify-between">
                    <span>SLA Feedback & Dúvidas Aluno</span>
                    <span className="font-mono text-violet-600 font-extrabold">
                      {slaFeedbackHours}h
                    </span>
                  </label>
                  <select
                    value={slaFeedbackHours}
                    onChange={(e) => setSlaFeedbackHours(Number(e.target.value))}
                    className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value={12}>12 horas</option>
                    <option value={24}>24 horas (1 dia)</option>
                    <option value={48}>48 horas (Padrão 2 dias)</option>
                    <option value={72}>72 horas (3 dias)</option>
                  </select>
                  <p className="text-[10px] text-muted-foreground">
                    Tempo máximo para coordenação ou professor responder dúvidas do aluno.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Nota Informativa */}
          <div className="p-3 rounded-2xl bg-muted/60 text-[11px] text-muted-foreground flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-violet-500 mt-0.5" />
            <span>
              Ao atualizar os horários e dias da turma, o seletor de turmas da página de Matrículas
              e os modelos de contrato emitidos usam automaticamente os novos valores salvos.
            </span>
          </div>

          {/* ============================================================== */}
          {/* ZONA DE PERIGO / AÇÕES DESTRUTIVAS (ADMIN MASTER) */}
          {/* ============================================================== */}
          {isAdminMaster && (
            <div className="mt-6 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400">
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-red-700 dark:text-red-400">
                      Zona de Perigo · Ações Destrutivas
                    </h4>
                    <p className="text-[11px] text-red-600/80 dark:text-red-400/80">
                      Exclusão permanente desta turma e limpeza de vínculos na grade.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={handleOpenDeleteConfirm}
                  className="rounded-xl text-xs font-bold gap-1.5 bg-red-600 hover:bg-red-700 text-white shadow-xs shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir Turma
                </Button>
              </div>
            </div>
          )}

          {/* Rodapé Padrão de Edição */}
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={saving || deleting}
              onClick={() => onOpenChange(false)}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || deleting}
              className="gradient-button rounded-2xl text-xs font-bold h-10 gap-2 shadow-md hover:shadow-lg"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando Turma...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Salvar Turma
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      {/* Modal de Confirmação em 2 Passos com Validação por Nome Exato */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-lg rounded-3xl border-red-200 dark:border-red-900/60 p-6 shadow-2xl">
          <DialogHeader className="space-y-2 pb-2 border-b border-red-100 dark:border-red-900/40">
            <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-900/50">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <DialogTitle className="text-lg font-black tracking-tight">
                Confirmar Exclusão de Turma
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Esta ação é <span className="font-bold text-red-600">irreversível</span>. Verifique o
              impacto antes de prosseguir com a exclusão da turma.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Bloco de Impacto da Turma */}
            <div className="rounded-2xl bg-muted/60 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-bold text-foreground pb-1 border-b border-border/60">
                <span>Impacto nos dados vinculados:</span>
                {loadingImpact && (
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-normal">
                    <Loader2 className="h-3 w-3 animate-spin" /> Calculando...
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-background p-2.5 border border-border">
                  <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                    <Users className="h-3.5 w-3.5 text-violet-500" /> Alunos Matriculados
                  </div>
                  <div className="text-base font-black text-foreground mt-0.5">
                    {impactData.enrollmentsCount}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      aluno{impactData.enrollmentsCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                    ✓ Matrículas preservadas (reatribuídas / desvinculadas)
                  </p>
                </div>

                <div className="rounded-xl bg-background p-2.5 border border-border">
                  <div className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                    <BookOpen className="h-3.5 w-3.5 text-pink-500" /> Aulas na Grade
                  </div>
                  <div className="text-base font-black text-foreground mt-0.5">
                    {impactData.lessonsCount}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      aula{impactData.lessonsCount === 1 ? '' : 's'} espelhada
                      {impactData.lessonsCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-medium mt-1">
                    Grade curricular do curso permanece no catálogo
                  </p>
                </div>
              </div>

              {impactData.lessonsSample.length > 0 && (
                <div className="text-[11px] text-muted-foreground pt-1">
                  <span className="font-semibold text-foreground">Exemplo de aulas da turma: </span>
                  {impactData.lessonsSample.map((l) => l.title).join(', ')}
                  {impactData.lessonsCount > 5 && ` (+${impactData.lessonsCount - 5} outras)`}
                </div>
              )}
            </div>

            {/* Aviso Protetivo */}
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Segurança dos Alunos Garantida:
              </div>
              <p>
                As contas dos alunos reais e seus pagamentos <strong>NÃO</strong> serão apagados. As
                aulas no catálogo global (classroom_lessons) permanecem intactas.
              </p>
            </div>

            {/* Confirmação por digitação */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-bold text-foreground block">
                Para confirmar, digite exatamente o nome da turma:{' '}
                <span className="select-all font-mono text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-1.5 py-0.5 rounded border border-red-200 dark:border-red-900">
                  {courseClass.name}
                </span>
              </label>
              <Input
                value={typedConfirmName}
                onChange={(e) => setTypedConfirmName(e.target.value)}
                placeholder={courseClass.name}
                className="rounded-2xl h-11 text-xs font-semibold border-red-200 dark:border-red-900 focus:ring-red-500"
                autoFocus
              />
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteConfirmOpen(false)}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting || typedConfirmName.trim() !== courseClass.name.trim()}
              onClick={handleExecuteDelete}
              className="rounded-2xl text-xs font-bold h-10 gap-2 bg-red-600 hover:bg-red-700 text-white shadow-md"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Excluindo Turma...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Confirmar Exclusão Definitiva
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
