import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Printer,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { listEnrollments } from '@/services/community'
import { recordJourneyEvent } from '@/services/studentJourneyService'
import type { CourseClassRecord, EnrollmentRecord } from '@/types/community'

type AttendanceStatus = 'present' | 'absent' | 'late'

interface PainelPresencaTabProps {
  classes: CourseClassRecord[]
}

interface AttendanceEntry {
  userId: string
  studentName: string
  status: AttendanceStatus
  recordId?: string
}

function todayIso(): string {
  const now = new Date()
  const offsetMs = now.getTimezoneOffset() * 60 * 1000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}

/**
 * Chamada & Presença — painel de frequência por turma e data.
 * Registros com upsert idempotente em `attendance_records` (chave única
 * user+class+date): marcar o mesmo aluno duas vezes no mesmo dia atualiza
 * o registro existente em vez de duplicar.
 */
export function PainelPresencaTab({ classes }: PainelPresencaTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState<string>(todayIso())
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([])
  const [entries, setEntries] = useState<Record<string, AttendanceStatus>>({})
  const [existingIds, setExistingIds] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Turma selecionada: primeira ativa por padrão
  useEffect(() => {
    if (!selectedClassId && classes.length > 0) {
      const active = classes.find((c) => c.status === 'ativa') || classes[0]
      setSelectedClassId(active.id)
    }
  }, [classes, selectedClassId])

  // Carrega alunos da turma + registros existentes para a data
  useEffect(() => {
    if (!selectedClassId) return
    let cancelled = false

    const load = async () => {
      setLoading(true)
      try {
        const enrollList = await listEnrollments(selectedClassId)
        if (cancelled) return
        setEnrollments(enrollList)

        const filters = [
          `class = "${selectedClassId}"`,
          `date >= "${selectedDate} 00:00:00"`,
          `date <= "${selectedDate} 23:59:59"`,
        ]
        const records = await pb.collection('attendance_records').getFullList({
          filter: filters.join(' && '),
        })
        if (cancelled) return

        const nextEntries: Record<string, AttendanceStatus> = {}
        const nextIds: Record<string, string> = {}
        for (const rec of records) {
          // Suporta tanto o campo relacional 'user' quanto 'student' (ou nome do aluno)
          const uid = String(rec.user || rec.student || '')
          const rawStatus = String(rec.status || '').toLowerCase()
          // Normaliza status em português ('presente'/'falta'/'atrasado') e inglês
          let normalized: AttendanceStatus = 'present'
          if (rawStatus === 'presente' || rawStatus === 'present') {
            normalized = 'present'
          } else if (rawStatus === 'atrasado' || rawStatus === 'late') {
            normalized = 'late'
          } else if (rawStatus === 'falta' || rawStatus === 'ausente' || rawStatus === 'absent') {
            normalized = 'absent'
          }

          if (uid) {
            nextEntries[uid] = normalized
            nextIds[uid] = rec.id
          } else if (rec.student_name) {
            // Se o registro não tiver ID mas tiver o student_name, mapeia para o aluno correspondente
            const matchedEnroll = enrollList.find(
              (e) =>
                (e.student_name &&
                  e.student_name.toLowerCase() === rec.student_name.toLowerCase()) ||
                (e.expand?.student?.name &&
                  e.expand.student.name.toLowerCase() === rec.student_name.toLowerCase()),
            )
            if (matchedEnroll?.student) {
              nextEntries[matchedEnroll.student] = normalized
              nextIds[matchedEnroll.student] = rec.id
            }
          }
        }
        setEntries(nextEntries)
        setExistingIds(nextIds)
      } catch (err) {
        console.error('[PainelPresenca] Erro ao carregar chamada:', err)
        toast.error('Erro ao carregar a chamada da turma.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [selectedClassId, selectedDate])

  // Recarrega registros existentes quando a data muda (sem limpar entradas novas)
  useEffect(() => {
    setEntries({})
    setExistingIds({})
  }, [selectedDate])

  const students = useMemo(() => {
    return enrollments
      .map((e) => ({
        userId: e.student,
        name: e.expand?.student?.name || e.student_name || 'Aluno sem nome',
        studentId: e.student,
      }))
      .filter((s, idx, arr) => s.userId && arr.findIndex((x) => x.userId === s.userId) === idx)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [enrollments])

  const summary = useMemo(() => {
    let present = 0
    let late = 0
    let absent = 0
    for (const status of Object.values(entries)) {
      if (status === 'present') present++
      else if (status === 'late') late++
      else if (status === 'absent') absent++
    }
    return { present, late, absent, pending: students.length - present - late - absent }
  }, [entries, students.length])

  const setStudentStatus = (userId: string, status: AttendanceStatus | null) => {
    setEntries((prev) => {
      const next = { ...prev }
      if (status === null) {
        delete next[userId]
      } else {
        next[userId] = status
      }
      return next
    })
  }

  const [confirmMarkAllOpen, setConfirmMarkAllOpen] = useState(false)

  const handleMarkAllPresent = () => {
    setEntries((prev) => {
      const next = { ...prev }
      for (const s of students) {
        next[s.userId] = 'present'
      }
      return next
    })
    setConfirmMarkAllOpen(false)
    toast.success(
      'Todos os alunos marcados como presentes! Clique em "Salvar Chamada" para persistir.',
    )
  }

  const handlePrintSheet = () => {
    window.print()
  }

  // Upsert idempotente: busca user+class+date existente antes de criar
  const saveAttendance = async (userId: string, status: AttendanceStatus) => {
    const studentObj = students.find((s) => s.userId === userId)
    const payload = {
      user: userId,
      student: userId,
      student_name: studentObj?.name || '',
      class: selectedClassId,
      date: `${selectedDate} 12:00:00.000Z`,
      status,
      recorded_by: pb.authStore.record?.id || '',
    }

    // 1. Tenta localizar registro já existente (idempotência)
    try {
      const found = await pb.collection('attendance_records').getFullList({
        filter: `user = "${userId}" && class = "${selectedClassId}" && date >= "${selectedDate} 00:00:00" && date <= "${selectedDate} 23:59:59"`,
        limit: 1,
      })
      if (found.length > 0) {
        const rec = found[0]
        if (rec.status === status) return rec.id
        const updated = await pb.collection('attendance_records').update(rec.id, { status })
        return updated.id
      }
    } catch (err) {
      console.warn('[PainelPresenca] Falha ao buscar registro existente:', err)
    }

    // 2. Não existe: cria novo
    try {
      const created = await pb.collection('attendance_records').create(payload)

      // Registra evento de jornada (Spec §3 e Diretrizes)
      void recordJourneyEvent({
        person_id: userId,
        class_id: selectedClassId,
        event_type:
          status === 'present'
            ? 'attendance_marked'
            : status === 'absent'
              ? 'absence_marked'
              : 'late_arrival_marked',
        channel: 'aula presencial',
        source: 'equipe',
        actor_type: 'professor',
        status,
        metadata: { date: selectedDate, class_id: selectedClassId },
      })

      return created.id
    } catch (createErr) {
      // 3. Corrida com índice único: tenta atualizar
      const msg = String(createErr)
      if (msg.includes('unique') || msg.includes('idx_attendance_user_class_date')) {
        const retry = await pb.collection('attendance_records').getFullList({
          filter: `user = "${userId}" && class = "${selectedClassId}" && date >= "${selectedDate} 00:00:00" && date <= "${selectedDate} 23:59:59"`,
          limit: 1,
        })
        if (retry.length > 0) {
          const updated = await pb.collection('attendance_records').update(retry[0].id, { status })
          return updated.id
        }
      }
      throw createErr
    }
  }

  const handleSaveAll = async () => {
    if (!selectedClassId) {
      toast.error('Selecione uma turma primeiro.')
      return
    }
    const pending = Object.entries(entries)
    if (pending.length === 0) {
      toast.info('Nenhuma presença marcada ainda.')
      return
    }

    setSaving(true)
    let ok = 0
    let fail = 0
    for (const [userId, status] of pending) {
      try {
        await saveAttendance(userId, status)
        ok++
      } catch (err) {
        console.error('[PainelPresenca] Erro ao salvar presença:', err)
        fail++
      }
    }

    // Atualiza mapa de IDs existentes
    try {
      const records = await pb.collection('attendance_records').getFullList({
        filter: `class = "${selectedClassId}" && date >= "${selectedDate} 00:00:00" && date <= "${selectedDate} 23:59:59"`,
      })
      const nextIds: Record<string, string> = {}
      for (const rec of records) {
        const uid = String(rec.user || rec.student || '')
        if (uid) {
          nextIds[uid] = rec.id
        }
      }
      setExistingIds(nextIds)
    } catch {
      /* intentionally ignored */
    }

    setSaving(false)
    if (fail === 0) {
      toast.success(`Chamada salva: ${ok} registro(s) de ${classes.length ? 'turma' : ''}.`)
    } else {
      toast.error(`${ok} salvos, ${fail} falha(s). Verifique o console.`)
    }
  }

  const selectedClass = classes.find((c) => c.id === selectedClassId)

  return (
    <div className="space-y-4">
      {/* Seleção de turma e data */}
      <Surface className="p-4 flex flex-col md:flex-row md:items-end gap-3">
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor="presenca-turma"
            className="text-[11px] font-black uppercase tracking-wider text-muted-foreground"
          >
            Turma
          </label>
          <select
            id="presenca-turma"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.expand?.course ? ` · ${c.expand.course.title}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="presenca-data"
            className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-muted-foreground"
          >
            <CalendarDays className="h-3.5 w-3.5" /> Data da chamada
          </label>
          <input
            id="presenca-data"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-10 rounded-2xl border border-input bg-background px-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div className="flex flex-wrap items-end gap-2 print:hidden">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmMarkAllOpen(true)}
            disabled={loading || students.length === 0}
            className="h-10 rounded-2xl text-xs font-black border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" /> Marcar todos presentes
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handlePrintSheet}
            disabled={loading || students.length === 0}
            className="h-10 rounded-2xl text-xs font-black border-violet-200 text-violet-700 hover:bg-violet-50"
            title="Imprimir lista de presença do dia"
          >
            <Printer className="mr-1.5 h-4 w-4" /> Imprimir Chamada
          </Button>
          <Button
            size="sm"
            onClick={() => void handleSaveAll()}
            disabled={saving || loading || Object.keys(entries).length === 0}
            className="gradient-button h-10 rounded-2xl text-xs font-black"
          >
            {saving ? (
              <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <UserCheck className="mr-1.5 h-4 w-4" />
            )}
            Salvar Chamada
          </Button>
        </div>
      </Surface>

      {/* Resumo de contagens */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Surface className="p-3 text-center border-emerald-200/70">
          <div className="flex items-center justify-center gap-1.5 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            <strong className="text-lg font-black">{summary.present}</strong>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Presentes
          </span>
        </Surface>
        <Surface className="p-3 text-center border-amber-200/70">
          <div className="flex items-center justify-center gap-1.5 text-amber-600">
            <Clock className="h-4 w-4" />
            <strong className="text-lg font-black">{summary.late}</strong>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Atrasados
          </span>
        </Surface>
        <Surface className="p-3 text-center border-rose-200/70">
          <div className="flex items-center justify-center gap-1.5 text-rose-600">
            <XCircle className="h-4 w-4" />
            <strong className="text-lg font-black">{summary.absent}</strong>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Faltas
          </span>
        </Surface>
        <Surface className="p-3 text-center border-violet-200/70">
          <div className="flex items-center justify-center gap-1.5 text-violet-600">
            <Users className="h-4 w-4" />
            <strong className="text-lg font-black">{summary.pending}</strong>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Sem registro
          </span>
        </Surface>
      </div>

      {/* Lista de alunos */}
      <Surface className="p-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-violet-100/80 p-4 dark:border-violet-900/40">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck className="h-4 w-4 text-violet-600 shrink-0" />
            <strong className="text-sm font-black text-foreground truncate">
              {selectedClass?.name || 'Selecione uma turma'} ·{' '}
              {selectedDate.split('-').reverse().join('/')}
            </strong>
          </div>
          <span className="text-[11px] font-bold text-muted-foreground shrink-0">
            {students.length} aluno(s) matriculado(s)
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Carregando chamada…
          </div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Nenhum aluno matriculado nesta turma ainda.
          </div>
        ) : (
          <div className="divide-y divide-violet-100/70 dark:divide-violet-900/30">
            {students.map((s) => {
              const status = entries[s.userId]
              return (
                <div
                  key={s.userId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 hover:bg-violet-50/40 dark:hover:bg-white/5 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                      {s.name
                        .split(' ')
                        .slice(0, 2)
                        .map((p) => p.charAt(0))
                        .join('')
                        .toUpperCase() || '?'}
                    </span>
                    <div className="min-w-0">
                      <strong className="block text-xs font-black text-foreground truncate">
                        {s.name}
                      </strong>
                      {existingIds[s.userId] && (
                        <span className="text-[10px] font-bold text-emerald-600">
                          Registro salvo no sistema
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(
                      [
                        [
                          'present',
                          'Presente',
                          'border-emerald-200 text-emerald-700 hover:bg-emerald-50 data-[on=true]:bg-emerald-500 data-[on=true]:text-white data-[on=true]:border-emerald-500',
                        ],
                        [
                          'late',
                          'Atrasado',
                          'border-amber-200 text-amber-700 hover:bg-amber-50 data-[on=true]:bg-amber-500 data-[on=true]:text-white data-[on=true]:border-amber-500',
                        ],
                        [
                          'absent',
                          'Faltou',
                          'border-rose-200 text-rose-700 hover:bg-rose-50 data-[on=true]:bg-rose-500 data-[on=true]:text-white data-[on=true]:border-rose-500',
                        ],
                      ] as Array<[AttendanceStatus, string, string]>
                    ).map(([value, label, styles]) => (
                      <button
                        key={value}
                        type="button"
                        data-on={status === value}
                        onClick={() => setStudentStatus(s.userId, status === value ? null : value)}
                        className={cn(
                          'rounded-full border px-3 py-1.5 text-[11px] font-black transition',
                          styles,
                          status !== value && 'bg-white/60 dark:bg-card/60',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Surface>

      <p className="text-[11px] text-muted-foreground">
        💜 Registros de falta e atraso disparam notificação in-app e e-mail ao aluno automaticamente
        (mensagens de comunicação). O WhatsApp só é enviado quando o gate global (app_settings) e o
        opt-in do aluno (user_settings) estão ativos.
      </p>

      {/* Confirmação de Marcar Todos Presentes */}
      <AlertDialog open={confirmMarkAllOpen} onOpenChange={setConfirmMarkAllOpen}>
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black">
              Marcar todos os alunos como presentes?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Esta ação definirá o status de todos os {students.length} alunos da turma{' '}
              <strong className="text-foreground">{selectedClass?.name || 'selecionada'}</strong>{' '}
              como <strong>Presente</strong> na data de{' '}
              {selectedDate.split('-').reverse().join('/')}. Em seguida, lembre-se de clicar em
              "Salvar Chamada".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl text-xs font-bold">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkAllPresent}
              className="rounded-2xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Confirmar Todos Presentes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Estilos para impressão limpa da folha de presença */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
            font-size: 12pt !important;
          }
          nav, header, aside, .print\\:hidden, button, [role="tablist"] {
            display: none !important;
          }
          .surface, div, table {
            box-shadow: none !important;
            border-color: #ccc !important;
          }
        }
      `}</style>
    </div>
  )
}
