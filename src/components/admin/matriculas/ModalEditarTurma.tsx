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
} from 'lucide-react'
import { updateCourseClass, listUsers } from '@/services/community'
import type { CourseClassRecord, CourseRecord, UserRecord } from '@/types/community'

interface ModalEditarTurmaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseClass: CourseClassRecord | null
  courses?: CourseRecord[]
  teachers?: UserRecord[]
  onClassUpdated?: (updated: CourseClassRecord) => void
}

const DIAS_DA_SEMANA_OPCOES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

export function ModalEditarTurma({
  open,
  onOpenChange,
  courseClass,
  courses = [],
  teachers = [],
  onClassUpdated,
}: ModalEditarTurmaProps) {
  const { toast } = useToast()

  const [name, setName] = useState('')
  const [courseId, setCourseId] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [scheduleDays, setScheduleDays] = useState('')
  const [scheduleStartTime, setScheduleStartTime] = useState('19:00')
  const [scheduleEndTime, setScheduleEndTime] = useState('21:00')
  const [status, setStatus] = useState<'planejada' | 'ativa' | 'concluida'>('ativa')
  const [isLive, setIsLive] = useState(false)

  // Lista de professores carregada ou recebida via prop
  const [availableTeachers, setAvailableTeachers] = useState<UserRecord[]>(teachers)
  const [loadingTeachers, setLoadingTeachers] = useState(false)
  const [saving, setSaving] = useState(false)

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

  // Preencher formulário ao abrir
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
    }
  }, [courseClass, open])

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

          {/* Nota Informativa */}
          <div className="p-3 rounded-2xl bg-muted/60 text-[11px] text-muted-foreground flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-violet-500 mt-0.5" />
            <span>
              Ao atualizar os horários e dias da turma, o seletor de turmas da página de Matrículas
              e os modelos de contrato emitidos usam automaticamente os novos valores salvos.
            </span>
          </div>

          {/* Rodapé */}
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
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
    </Dialog>
  )
}
