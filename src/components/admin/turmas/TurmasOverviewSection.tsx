import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Loader2, Pencil, Plus, Search, Users2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { createCourseClass, listAllClassLessons, listEnrollments } from '@/services/community'
import type { CourseClassRecord } from '@/types/community'

type ClassWithExpand = CourseClassRecord & {
  expand?: {
    course?: { id?: string; title?: string }
    teacher?: { id?: string; name?: string }
  }
}

type MinimalUser = { id: string; name: string; email?: string }
type MinimalCourse = { id: string; title: string }

interface TurmasOverviewSectionProps {
  classes: CourseClassRecord[]
  courses: MinimalCourse[]
  teachers: MinimalUser[]
  selectedClassId: string
  onSelectClass: (id: string) => void
  onEditClass: (cls: CourseClassRecord) => void
  onClassCreated: (cls: CourseClassRecord) => void
}

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  ativa: { label: 'Ativa', className: 'bg-emerald-600 text-white' },
  planejada: { label: 'Planejada', className: 'bg-amber-500 text-white' },
  concluida: { label: 'Concluída', className: 'bg-zinc-500 text-white' },
}

export function TurmasOverviewSection({
  classes,
  courses,
  teachers,
  selectedClassId,
  onSelectClass,
  onEditClass,
  onClassCreated,
}: TurmasOverviewSectionProps) {
  const [query, setQuery] = useState('')
  const [courseFilter, setCourseFilter] = useState('todos')
  const [loadingCounts, setLoadingCounts] = useState(true)
  const [allLessons, setAllLessons] = useState<Array<{ class?: string }>>([])
  const [allEnrollments, setAllEnrollments] = useState<Array<{ class?: string }>>([])

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    course: '',
    teacher: '',
    schedule_days: '',
    schedule_start_time: '',
    schedule_end_time: '',
    status: 'planejada' as 'planejada' | 'ativa' | 'concluida',
  })

  useEffect(() => {
    let alive = true
    Promise.all([listAllClassLessons(), listEnrollments()])
      .then(([lessons, enrollments]) => {
        if (!alive) return
        setAllLessons(lessons as Array<{ class?: string }>)
        setAllEnrollments(enrollments as Array<{ class?: string }>)
      })
      .catch((err) => {
        console.warn('TurmasOverviewSection: falha ao carregar contagens:', err)
      })
      .finally(() => {
        if (alive) setLoadingCounts(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const courseOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const cls of classes as ClassWithExpand[]) {
      const expandedTitle = cls.expand?.course?.title
      if (cls.course) {
        map.set(
          cls.course,
          expandedTitle || courses.find((c) => c.id === cls.course)?.title || 'Curso',
        )
      }
    }
    for (const c of courses) {
      if (!map.has(c.id)) map.set(c.id, c.title)
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }))
  }, [classes, courses])

  const filteredClasses = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (classes as ClassWithExpand[]).filter((cls) => {
      if (courseFilter !== 'todos' && cls.course !== courseFilter) return false
      if (!q) return true
      const courseTitle = cls.expand?.course?.title || ''
      return cls.name?.toLowerCase().includes(q) || courseTitle.toLowerCase().includes(q)
    })
  }, [classes, query, courseFilter])

  const countFor = (classId: string, list: Array<{ class?: string }>) =>
    list.filter((item) => item.class === classId).length

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.course) {
      toast.error('Informe ao menos o nome da turma e o curso vinculado.')
      return
    }
    setSaving(true)
    try {
      const created = await createCourseClass({
        name: form.name.trim(),
        course: form.course,
        teacher: form.teacher || undefined,
        schedule_days: form.schedule_days || undefined,
        schedule_start_time: form.schedule_start_time || undefined,
        schedule_end_time: form.schedule_end_time || undefined,
        status: form.status,
      })
      toast.success(`Turma "${created.name}" criada com sucesso!`)
      onClassCreated(created)
      setCreateOpen(false)
      setForm({
        name: '',
        course: '',
        teacher: '',
        schedule_days: '',
        schedule_start_time: '',
        schedule_end_time: '',
        status: 'planejada',
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao criar turma.'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <Users2 className="h-4 w-4 text-violet-500" />
            Visão Geral das Turmas
          </h3>
          <p className="text-xs text-muted-foreground">
            {classes.length} turma{classes.length === 1 ? '' : 's'} cadastrada
            {classes.length === 1 ? '' : 's'} · contagens reais de alunos e aulas.
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="gradient-button rounded-xl font-bold text-xs gap-1.5 h-9 shadow-sm w-full sm:w-auto"
          >
            <Plus className="h-3.5 w-3.5" /> Nova Turma
          </Button>
          <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-black">Nova Turma</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Crie a turma com os dados de agenda; alunos e grade de aulas são adicionados depois.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="mt-2 space-y-3">
              <label className="field-label">
                <span>Nome da Turma *</span>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ex.: SERPRÓ Turma 3"
                  className="h-11 rounded-2xl"
                  autoComplete="off"
                />
              </label>
              <label className="field-label">
                <span>Curso *</span>
                <select
                  value={form.course}
                  onChange={(e) => setForm((f) => ({ ...f, course: e.target.value }))}
                  className="h-11 w-full rounded-2xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Selecione o curso...</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                <span>Professor</span>
                <select
                  value={form.teacher}
                  onChange={(e) => setForm((f) => ({ ...f, teacher: e.target.value }))}
                  className="h-11 w-full rounded-2xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="">Sem professor definido</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {t.email ? ` (${t.email})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="field-label">
                  <span>Dias da Semana</span>
                  <Input
                    value={form.schedule_days}
                    onChange={(e) => setForm((f) => ({ ...f, schedule_days: e.target.value }))}
                    placeholder="Seg/Qua"
                    className="h-11 rounded-2xl"
                    autoComplete="off"
                  />
                </label>
                <label className="field-label">
                  <span>Status</span>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as 'planejada' | 'ativa' | 'concluida',
                      }))
                    }
                    className="h-11 w-full rounded-2xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="planejada">Planejada</option>
                    <option value="ativa">Ativa</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="field-label">
                  <span>Início</span>
                  <Input
                    type="time"
                    value={form.schedule_start_time}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, schedule_start_time: e.target.value }))
                    }
                    className="h-11 rounded-2xl"
                  />
                </label>
                <label className="field-label">
                  <span>Fim</span>
                  <Input
                    type="time"
                    value={form.schedule_end_time}
                    onChange={(e) => setForm((f) => ({ ...f, schedule_end_time: e.target.value }))}
                    className="h-11 rounded-2xl"
                  />
                </label>
              </div>
              <Button type="submit" disabled={saving} className="gradient-button w-full">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Salvando...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" /> Criar Turma
                  </>
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros: busca por nome/curso + filtro por curso */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar turma por nome ou curso..."
            className="h-10 rounded-2xl pl-9 text-sm"
            aria-label="Buscar turma por nome ou curso"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          aria-label="Filtrar turmas por curso"
          className="h-10 rounded-2xl border border-input bg-background px-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          <option value="todos">Todos os cursos</option>
          {courseOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {/* Cards de turmas (grid responsivo, empilhado <640px) */}
      {loadingCounts && classes.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-3xl border border-border p-4 space-y-3">
              <div className="h-4 w-2/3 rounded-full bg-muted animate-pulse" />
              <div className="h-3 w-1/2 rounded-full bg-muted animate-pulse" />
              <div className="h-8 w-full rounded-2xl bg-muted/60 animate-pulse" />
            </div>
          ))}
        </div>
      ) : classes.length === 0 ? (
        <EmptyState
          icon={<Users2 className="h-5 w-5" />}
          title="Nenhuma turma cadastrada"
          description="Crie a primeira turma para começar a montar grade de aulas e matricular alunos."
          action={
            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="gradient-button rounded-xl font-bold text-xs gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> Nova Turma
            </Button>
          }
        />
      ) : filteredClasses.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="Nenhuma turma encontrada"
          description={
            query.trim()
              ? `Nada corresponde a "${query.trim()}" com o filtro atual.`
              : 'Nenhuma turma para o curso selecionado.'
          }
          action={
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl text-xs font-bold"
              onClick={() => {
                setQuery('')
                setCourseFilter('todos')
              }}
            >
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClasses.map((cls) => {
            const status = STATUS_STYLES[cls.status] || {
              label: cls.status || 'Sem status',
              className: 'bg-zinc-500 text-white',
            }
            const students = countFor(cls.id, allEnrollments)
            const lessons = countFor(cls.id, allLessons)
            const isSelected = cls.id === selectedClassId
            return (
              <div
                key={cls.id}
                className={`rounded-3xl border p-4 space-y-3 bg-card transition hover:shadow-md ${
                  isSelected ? 'border-violet-500 ring-2 ring-violet-500/30' : 'border-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-sm truncate" title={cls.name}>
                      {cls.name || 'Turma sem nome'}
                    </h4>
                    <p className="text-xs text-muted-foreground truncate">
                      {cls.expand?.course?.title || 'Curso não vinculado'}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs font-bold text-foreground/80">
                  <span className="inline-flex items-center gap-1">
                    <Users2 className="h-3.5 w-3.5 text-violet-500" />
                    {loadingCounts ? '—' : students} aluno{students === 1 ? '' : 's'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-pink-500" />
                    {loadingCounts ? '—' : lessons} aula{lessons === 1 ? '' : 's'}
                  </span>
                </div>

                {cls.expand?.teacher?.name && (
                  <p className="text-[11px] text-muted-foreground truncate">
                    Professor: {cls.expand.teacher.name}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1 border-t border-border/60">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEditClass(cls)}
                    className="rounded-xl text-xs font-bold gap-1 h-8 flex-1 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                    title="Abrir edição avançada da turma"
                  >
                    <Pencil className="h-3 w-3" /> Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onSelectClass(cls.id)}
                    disabled={isSelected}
                    className="rounded-xl text-xs font-bold h-8 flex-1"
                  >
                    {isSelected ? 'Selecionada' : 'Ver grade'}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
