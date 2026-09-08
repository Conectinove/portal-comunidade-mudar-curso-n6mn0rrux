import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Clock } from 'lucide-react'
import { ClassScheduleRecord } from '@/types/community'

export interface NovoHorarioModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courses: Array<{ id: string; title: string }>
  initialData?: ClassScheduleRecord | null
  onSave: (schedule: Partial<ClassScheduleRecord>) => Promise<void>
}

const DAYS_OF_WEEK: Array<ClassScheduleRecord['day_of_week']> = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]

export function NovoHorarioModal({
  open,
  onOpenChange,
  courses,
  initialData,
  onSave,
}: NovoHorarioModalProps) {
  const [courseId, setCourseId] = useState<string>(initialData?.course || '')
  const [dayOfWeek, setDayOfWeek] = useState<ClassScheduleRecord['day_of_week'] | ''>(
    initialData?.day_of_week || '',
  )
  const [modality, setModality] = useState<ClassScheduleRecord['modality']>(
    initialData?.modality || 'Presencial',
  )
  const [startTime, setStartTime] = useState<string>(initialData?.start_time || '')
  const [endTime, setEndTime] = useState<string>(initialData?.end_time || '')
  const [instructor, setInstructor] = useState<string>(initialData?.instructor || '')
  const [roomOrLink, setRoomOrLink] = useState<string>(initialData?.room_or_link || '')
  const [maxStudents, setMaxStudents] = useState<number>(initialData?.max_students ?? 15)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  // Sincronizar quando abrir ou trocar initialData
  React.useEffect(() => {
    if (open) {
      if (initialData) {
        setCourseId(initialData.course || '')
        setDayOfWeek(initialData.day_of_week)
        setModality(initialData.modality)
        setStartTime(initialData.start_time)
        setEndTime(initialData.end_time)
        setInstructor(initialData.instructor || '')
        setRoomOrLink(initialData.room_or_link || '')
        setMaxStudents(initialData.max_students ?? 15)
      } else {
        setCourseId('')
        setDayOfWeek('')
        setModality('Presencial')
        setStartTime('')
        setEndTime('')
        setInstructor('')
        setRoomOrLink('')
        setMaxStudents(15)
      }
      setErrorMsg('')
    }
  }, [open, initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (!dayOfWeek) {
      setErrorMsg('Selecione o Dia da Semana.')
      return
    }
    if (!startTime || !endTime) {
      setErrorMsg('Informe os horários de início e fim.')
      return
    }

    // Validação fim > início (ex.: "19:00" vs "21:00")
    if (endTime <= startTime) {
      setErrorMsg('O horário de fim deve ser posterior ao horário de início.')
      return
    }

    const selectedCourse = courses.find((c) => c.id === courseId)
    const courseTitle = selectedCourse ? selectedCourse.title : 'Todos os Cursos'

    setLoading(true)
    try {
      await onSave({
        ...(initialData?.id ? { id: initialData.id } : {}),
        course: courseId || undefined,
        course_title: courseTitle,
        day_of_week: dayOfWeek as ClassScheduleRecord['day_of_week'],
        modality,
        start_time: startTime,
        end_time: endTime,
        instructor: instructor.trim(),
        room_or_link: roomOrLink.trim(),
        max_students: Number(maxStudents) || 15,
        active: true,
      })
      onOpenChange(false)
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao salvar horário. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-full p-6 sm:p-7 rounded-[28px] border-violet-100 shadow-xl dark:border-violet-900/60">
        <DialogHeader className="space-y-1 text-left pb-2">
          <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
            <span className="text-violet-600 text-xl">🕐</span>
            <span>{initialData ? 'Editar Horário' : 'Novo Horário'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure o horário para uma turma.
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Campo Curso */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Curso</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full h-11 rounded-2xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">📚 Todos os Cursos</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          {/* Grid: Dia da Semana * + Modalidade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Dia da Semana <span className="text-rose-500">*</span>
              </label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value as ClassScheduleRecord['day_of_week'])}
                required
                className="w-full h-11 rounded-2xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="">Dia</option>
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Modalidade</label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value as ClassScheduleRecord['modality'])}
                className="w-full h-11 rounded-2xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="Presencial">🏫 Presencial</option>
                <option value="EAD">🌐 EAD</option>
                <option value="Híbrido">🔄 Híbrido</option>
              </select>
            </div>
          </div>

          {/* Grid: Início * e Fim * */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Início <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="--:--"
                  required
                  className="h-11 rounded-2xl text-xs font-medium pr-8 bg-background"
                />
                <Clock className="absolute right-3 top-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Fim <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="--:--"
                  required
                  className="h-11 rounded-2xl text-xs font-medium pr-8 bg-background"
                />
                <Clock className="absolute right-3 top-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Grid: Instrutor e Sala/Local */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Instrutor</label>
              <Input
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="Nome"
                className="h-11 rounded-2xl text-xs font-medium bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Sala/Local</label>
              <Input
                value={roomOrLink}
                onChange={(e) => setRoomOrLink(e.target.value)}
                placeholder="Sala ou link"
                className="h-11 rounded-2xl text-xs font-medium bg-background"
              />
            </div>
          </div>

          {/* Máx. Alunos */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Máx. Alunos</label>
            <Input
              type="number"
              min={1}
              max={500}
              value={maxStudents}
              onChange={(e) => setMaxStudents(parseInt(e.target.value, 10) || 15)}
              placeholder="15"
              className="h-11 rounded-2xl text-xs font-medium bg-background"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-2xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="gradient-button rounded-2xl text-xs font-black px-6"
            >
              {loading ? 'Salvando...' : initialData ? 'Atualizar Horário' : 'Salvar Horário'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
