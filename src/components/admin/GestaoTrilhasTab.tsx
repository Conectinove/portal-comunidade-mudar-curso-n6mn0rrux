import { useEffect, useMemo, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import {
  Route,
  Pencil,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Loader2,
  GraduationCap,
  Users,
  BookOpen,
  Palette,
  Link2,
  Layers,
  Sparkles,
  BarChart3,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Surface } from '@/components/community/CommunityUI'
import type { CourseRecord, CourseClassRecord, EnrollmentRecord } from '@/types/community'

interface GestaoTrilhasTabProps {
  courses: CourseRecord[]
  classes: CourseClassRecord[]
  enrollments: EnrollmentRecord[]
  onOpenCourseReport?: (course: CourseRecord) => void
}

const FONT_OPTIONS = ['Poppins', 'Inter', 'Lato', 'Montserrat', 'Quicksand']

interface ButtonConfig {
  label: string
  url: string
}

interface EditForm {
  title: string
  description: string
  accent_color: string
  font_family: string
  is_published: boolean
  button_label: string
  button_url: string
}

const emptyForm: EditForm = {
  title: '',
  description: '',
  accent_color: '#8b5cf6',
  font_family: 'Quicksand',
  is_published: true,
  button_label: '',
  button_url: '',
}

export function GestaoTrilhasTab({
  courses,
  classes,
  enrollments,
  onOpenCourseReport,
}: GestaoTrilhasTabProps) {
  const [order, setOrder] = useState<string[]>([])
  const [lessonCounts, setLessonCounts] = useState<Record<string, number>>({})
  const [buttonConfigs, setButtonConfigs] = useState<Record<string, ButtonConfig>>({})
  const [editOpen, setEditOpen] = useState(false)
  const [editCourseId, setEditCourseId] = useState<string | null>(null)
  const [form, setForm] = useState<EditForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [savingOrder, setSavingOrder] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Carrega ordem salva, contagem de aulas da grade e configuração de botão por trilha
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      // 1. Ordem salva em app_settings
      try {
        const orderSetting = await pb
          .collection('app_settings')
          .getFirstListItem('key = "trilhas_order"')
        if (!cancelled && orderSetting?.value_text) {
          const parsed = JSON.parse(orderSetting.value_text as string)
          if (Array.isArray(parsed)) setOrder(parsed as string[])
        }
      } catch {
        /* sem ordem salva: usa ordem padrão */
      }

      // 2. Configurações de botão por trilha
      try {
        const btns = await pb.collection('app_settings').getFullList({
          filter: 'key ~ "trilha_botao_"',
        })
        if (!cancelled) {
          const map: Record<string, ButtonConfig> = {}
          for (const b of btns) {
            try {
              const courseId = String(b.key || '').replace('trilha_botao_', '')
              const parsed = JSON.parse(b.value_text as string)
              if (courseId && parsed) map[courseId] = parsed as ButtonConfig
            } catch {
              /* ignora configs inválidas */
            }
          }
          setButtonConfigs(map)
        }
      } catch {
        /* segue sem botões configurados */
      }

      // 3. Aulas da grade (classroom_lessons) por curso
      try {
        const lessons = await pb.collection('classroom_lessons').getFullList({
          fields: 'id,course',
        })
        if (!cancelled) {
          const counts: Record<string, number> = {}
          for (const l of lessons as any[]) {
            const cid = (l as any).course
            if (cid) counts[cid] = (counts[cid] || 0) + 1
          }
          setLessonCounts(counts)
        }
      } catch {
        /* sem contagem de aulas */
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const orderedCourses = useMemo(() => {
    if (order.length === 0) return courses
    const rank = new Map(order.map((id, i) => [id, i]))
    return [...courses].sort((a, b) => {
      const ra = rank.has(a.id) ? (rank.get(a.id) as number) : 9999
      const rb = rank.has(b.id) ? (rank.get(b.id) as number) : 9999
      return ra - rb
    })
  }, [courses, order])

  const statsFor = (courseId: string) => {
    const courseClasses = classes.filter((c) => c.course === courseId)
    const classIds = new Set(courseClasses.map((c) => c.id))
    const courseStudents = enrollments.filter((e) => e.course === courseId || classIds.has(e.class))
    return {
      classesCount: courseClasses.length,
      lessonsCount: lessonCounts[courseId] || 0,
      studentsCount: courseStudents.length,
    }
  }

  const persistOrder = async (nextOrder: string[]) => {
    setOrder(nextOrder)
    setSavingOrder(true)
    try {
      const json = JSON.stringify(nextOrder)
      try {
        const existing = await pb
          .collection('app_settings')
          .getFirstListItem('key = "trilhas_order"')
        await pb.collection('app_settings').update(existing.id, { value_text: json })
      } catch {
        await pb.collection('app_settings').create({
          key: 'trilhas_order',
          value_text: json,
          description: 'Ordem de exibição das trilhas/cursos na aba Trilhas',
        })
      }
      toast.success('Ordem das trilhas atualizada com sucesso!')
    } catch (err: any) {
      console.error('[GestaoTrilhasTab] Erro ao salvar ordem:', err)
      toast.error('Erro ao salvar a ordem das trilhas.')
    } finally {
      setSavingOrder(false)
    }
  }

  const moveCourse = (courseId: string, direction: 'up' | 'down') => {
    const current = orderedCourses.map((c) => c.id)
    const idx = current.indexOf(courseId)
    if (idx === -1) return
    const target = direction === 'up' ? idx - 1 : idx + 1
    if (target < 0 || target >= current.length) return
    const next = [...current]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    persistOrder(next)
  }

  const toggleVisibility = async (course: CourseRecord) => {
    setTogglingId(course.id)
    const nextVisible = !course.is_published
    try {
      await pb.collection('courses').update(course.id, { is_published: nextVisible })
      toast.success(
        nextVisible
          ? `Trilha "${course.title}" agora está visível para os alunos.`
          : `Trilha "${course.title}" ocultada dos alunos.`,
      )
      // Recarrega a lista global de cursos (a página Gestão reflete na próxima carga)
      const refreshed = await pb.collection('courses').getList(1, 200, { sort: '-created' })
      window.dispatchEvent(new CustomEvent('trilhas:courses-updated', { detail: refreshed.items }))
    } catch (err: any) {
      console.error('[GestaoTrilhasTab] Erro ao alternar visibilidade:', err)
      toast.error(err?.message || 'Erro ao atualizar a visibilidade da trilha.')
    } finally {
      setTogglingId(null)
    }
  }

  const openEdit = async (course: CourseRecord) => {
    setEditCourseId(course.id)
    setForm({
      title: course.title || '',
      description: course.description || '',
      accent_color: course.accent_color || '#8b5cf6',
      font_family: course.font_family || 'Quicksand',
      is_published: course.is_published !== false,
      button_label: buttonConfigs[course.id]?.label || '',
      button_url: buttonConfigs[course.id]?.url || '',
    })
    setEditOpen(true)
  }

  const saveEdit = async () => {
    if (!editCourseId) return
    if (!form.title.trim()) {
      toast.error('O título da trilha é obrigatório.')
      return
    }
    setSaving(true)
    try {
      await pb.collection('courses').update(editCourseId, {
        title: form.title.trim(),
        description: form.description.trim(),
        accent_color: form.accent_color,
        font_family: form.font_family,
        is_published: form.is_published,
      })

      // Persiste a configuração do botão em app_settings
      const btnKey = `trilha_botao_${editCourseId}`
      const btnJson = JSON.stringify({ label: form.button_label, url: form.button_url })
      try {
        const existing = await pb.collection('app_settings').getFirstListItem(`key = "${btnKey}"`)
        await pb.collection('app_settings').update(existing.id, { value_text: btnJson })
      } catch {
        await pb.collection('app_settings').create({
          key: btnKey,
          value_text: btnJson,
          description: 'Botão personalizado da trilha (label + URL)',
        })
      }
      setButtonConfigs((prev) => ({
        ...prev,
        [editCourseId]: { label: form.button_label, url: form.button_url },
      }))

      toast.success('Trilha atualizada com sucesso!')
      setEditOpen(false)
      window.dispatchEvent(new CustomEvent('trilhas:courses-updated', { detail: null }))
    } catch (err: any) {
      console.error('[GestaoTrilhasTab] Erro ao salvar trilha:', err)
      toast.error(err?.message || 'Erro ao salvar a trilha.')
    } finally {
      setSaving(false)
    }
  }

  if (courses.length === 0) {
    return (
      <Surface className="p-10 rounded-3xl border border-violet-100 dark:border-violet-900 bg-gradient-to-br from-white via-white to-violet-50/40 dark:from-card dark:to-card/80 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300">
          <Route className="h-6 w-6" />
        </div>
        <h3 className="font-black text-base">Nenhuma trilha cadastrada</h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          Cadastre cursos no catálogo para organizá-los como trilhas de aprendizagem aqui.
        </p>
      </Surface>
    )
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <Surface className="p-5 rounded-3xl border border-violet-100 dark:border-violet-900 bg-gradient-to-br from-white via-white to-violet-50/40 dark:from-card dark:to-card/80 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md">
              <Route className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-foreground">
                Trilhas & Cursos — Identidade Visual por Trilha
              </h3>
              <p className="text-xs text-muted-foreground">
                {courses.length} trilha(s) · edite título, ementa, cor, fonte, ordem e visibilidade
                para os alunos.
              </p>
            </div>
          </div>
          {savingOrder && (
            <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-200 text-[10px] gap-1">
              <Loader2 className="h-3 w-3 animate-spin" /> Salvando ordem...
            </Badge>
          )}
        </div>
      </Surface>

      {/* Cards por trilha */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {orderedCourses.map((course, index) => {
          const stats = statsFor(course.id)
          const color = course.accent_color || '#8b5cf6'
          const font = course.font_family || 'Quicksand'
          const visible = course.is_published !== false
          const btn = buttonConfigs[course.id]

          return (
            <Surface
              key={course.id}
              className="p-0 rounded-3xl border border-violet-100 dark:border-violet-900 bg-card overflow-hidden shadow-xs"
            >
              {/* Faixa de cor da trilha */}
              <div
                className="h-2 w-full"
                style={{ backgroundColor: color }}
                title={`Cor da trilha: ${color}`}
              />
              <div className="p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                      style={{ backgroundColor: color }}
                    >
                      <Route className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h4
                        className="font-black text-sm truncate text-foreground"
                        style={{ fontFamily: font, color }}
                      >
                        {course.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                        {course.description || 'Sem ementa cadastrada para esta trilha.'}
                      </p>
                    </div>
                  </div>
                  <Badge
                    className={
                      visible
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] shrink-0'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-[10px] shrink-0'
                    }
                  >
                    {visible ? 'Visível' : 'Oculta'}
                  </Badge>
                </div>

                {/* Métricas da trilha */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="p-2 rounded-xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-center">
                    <BookOpen className="h-3.5 w-3.5 mx-auto text-violet-600" />
                    <span className="block text-sm font-black text-foreground mt-0.5">
                      {stats.classesCount}
                    </span>
                    <span className="text-[9px] font-bold text-muted-foreground block">Turmas</span>
                  </div>
                  <div className="p-2 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 text-center">
                    <Layers className="h-3.5 w-3.5 mx-auto text-indigo-600" />
                    <span className="block text-sm font-black text-foreground mt-0.5">
                      {stats.lessonsCount}
                    </span>
                    <span className="text-[9px] font-bold text-muted-foreground block">Aulas</span>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-center">
                    <Users className="h-3.5 w-3.5 mx-auto text-emerald-600" />
                    <span className="block text-sm font-black text-foreground mt-0.5">
                      {stats.studentsCount}
                    </span>
                    <span className="text-[9px] font-bold text-muted-foreground block">Alunos</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 text-center">
                    <GraduationCap className="h-3.5 w-3.5 mx-auto text-amber-600" />
                    <span className="block text-sm font-black text-foreground mt-0.5">
                      {course.price ? `R$${course.price}` : '—'}
                    </span>
                    <span className="text-[9px] font-bold text-muted-foreground block">Preço</span>
                  </div>
                </div>

                {/* Fonte + botão personalizado */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Fonte: {font}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-violet-200 text-violet-700"
                  >
                    Cor: {color}
                  </Badge>
                  {btn?.label && (
                    <Badge
                      variant="outline"
                      className="text-[10px] border-indigo-200 text-indigo-700 gap-1"
                    >
                      <Link2 className="h-2.5 w-2.5" /> Botão: {btn.label}
                    </Badge>
                  )}
                </div>

                {/* Ações */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-violet-100 dark:border-violet-900/60">
                  <div className="flex items-center bg-violet-50/80 dark:bg-violet-950/40 p-0.5 rounded-xl border border-violet-200/60 dark:border-violet-800/40">
                    <button
                      type="button"
                      disabled={index === 0 || savingOrder}
                      onClick={() => moveCourse(course.id, 'up')}
                      title={index === 0 ? 'Primeira trilha da lista' : 'Mover para cima'}
                      className="p-1.5 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900 disabled:opacity-30 disabled:cursor-not-allowed transition"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === orderedCourses.length - 1 || savingOrder}
                      onClick={() => moveCourse(course.id, 'down')}
                      title={
                        index === orderedCourses.length - 1
                          ? 'Última trilha da lista'
                          : 'Mover para baixo'
                      }
                      className="p-1.5 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900 disabled:opacity-30 disabled:cursor-not-allowed transition"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={togglingId === course.id}
                      onClick={() => toggleVisibility(course)}
                      className="rounded-xl text-xs font-bold gap-1 h-8 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                    >
                      {togglingId === course.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : visible ? (
                        <EyeOff className="h-3 w-3" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                      {visible ? 'Ocultar' : 'Exibir'}
                    </Button>
                    {onOpenCourseReport && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenCourseReport(course)}
                        className="rounded-xl text-xs font-bold gap-1 h-8 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-100/50 dark:hover:bg-violet-950/50"
                        title="Ver Relatório de Desempenho do Curso"
                      >
                        <BarChart3 className="h-3 w-3 text-violet-600" />
                        Relatório de Curso
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => openEdit(course)}
                      className="gradient-button rounded-xl font-bold text-xs gap-1 h-8 shadow-sm"
                    >
                      <Pencil className="h-3 w-3" /> Editar
                    </Button>
                  </div>
                </div>
              </div>
            </Surface>
          )
        })}
      </div>

      {/* Modal de Edição da Trilha (mesmo padrão Admin Master) */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-xl rounded-3xl border-violet-200 dark:border-violet-900 p-0 overflow-hidden">
          <DialogHeader className="p-5 pb-3 bg-gradient-to-r from-violet-50 to-white dark:from-violet-950/30 dark:to-card space-y-1.5">
            <DialogTitle className="text-base font-black flex items-center gap-2 text-foreground">
              <Palette className="h-4 w-4 text-violet-600" />
              Editar Trilha — {form.title || 'Trilha'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground font-semibold">
              Título, ementa, identidade visual, visibilidade e botão personalizado do curso.
            </DialogDescription>
          </DialogHeader>

          <div className="px-5 pb-5">
            <Tabs defaultValue="identidade" className="space-y-4">
              <TabsList className="grid grid-cols-3 h-9 w-full rounded-xl bg-violet-50 dark:bg-violet-950/40 p-1">
                <TabsTrigger value="identidade" className="text-[11px] font-black rounded-lg">
                  Identidade
                </TabsTrigger>
                <TabsTrigger value="ementa" className="text-[11px] font-black rounded-lg">
                  Ementa & Visão
                </TabsTrigger>
                <TabsTrigger value="botao" className="text-[11px] font-black rounded-lg">
                  Botão
                </TabsTrigger>
              </TabsList>

              <TabsContent value="identidade" className="space-y-3.5 mt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Título da Trilha</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Ex.: Marketing Digital"
                    className="h-10 rounded-xl border-violet-200 dark:border-violet-800 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">Cor da Trilha</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.accent_color}
                        onChange={(e) => setForm((p) => ({ ...p, accent_color: e.target.value }))}
                        className="h-10 w-12 rounded-xl border border-violet-200 dark:border-violet-800 cursor-pointer bg-transparent"
                      />
                      <Input
                        value={form.accent_color}
                        onChange={(e) => setForm((p) => ({ ...p, accent_color: e.target.value }))}
                        className="h-10 rounded-xl border-violet-200 dark:border-violet-800 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">Fonte da Trilha</Label>
                    <select
                      value={form.font_family}
                      onChange={(e) => setForm((p) => ({ ...p, font_family: e.target.value }))}
                      className="w-full h-10 rounded-xl border border-violet-200 dark:border-violet-800 bg-background px-3 text-xs font-bold"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: form.accent_color }}
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <span
                    className="font-black text-sm truncate"
                    style={{
                      color: form.accent_color,
                      fontFamily: form.font_family,
                    }}
                  >
                    {form.title || 'Pré-visualização da trilha'}
                  </span>
                </div>
              </TabsContent>

              <TabsContent value="ementa" className="space-y-3.5 mt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Ementa / Descrição</Label>
                  <Textarea
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Descreva a ementa, objetivos e público da trilha..."
                    rows={5}
                    className="rounded-xl border-violet-200 dark:border-violet-800 text-sm"
                  />
                </div>
                <div className="flex items-center justify-between p-3 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      {form.is_published ? (
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      Visível para os alunos
                    </Label>
                    <p className="text-[10px] text-muted-foreground">
                      Trilhas ocultas não aparecem no catálogo e na sala de aula.
                    </p>
                  </div>
                  <Switch
                    checked={form.is_published}
                    onCheckedChange={(checked) => setForm((p) => ({ ...p, is_published: checked }))}
                  />
                </div>
              </TabsContent>

              <TabsContent value="botao" className="space-y-3.5 mt-1">
                <p className="text-[11px] text-muted-foreground font-semibold">
                  Personalize o botão de ação desta trilha (label e URL exibidos para o aluno).
                </p>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Label do Botão</Label>
                  <Input
                    value={form.button_label}
                    onChange={(e) => setForm((p) => ({ ...p, button_label: e.target.value }))}
                    placeholder="Ex.: Quero começar agora"
                    className="h-10 rounded-xl border-violet-200 dark:border-violet-800 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">URL do Botão</Label>
                  <Input
                    value={form.button_url}
                    onChange={(e) => setForm((p) => ({ ...p, button_url: e.target.value }))}
                    placeholder="https://... ou /catalogo/marketing"
                    className="h-10 rounded-xl border-violet-200 dark:border-violet-800 text-sm"
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex items-center justify-end gap-2 pt-4 mt-1 border-t border-violet-100 dark:border-violet-900/60">
              <Button
                variant="outline"
                onClick={() => setEditOpen(false)}
                disabled={saving}
                className="rounded-xl text-xs font-bold h-9"
              >
                Cancelar
              </Button>
              <Button
                onClick={saveEdit}
                disabled={saving}
                className="gradient-button rounded-xl font-black text-xs gap-1.5 h-9 shadow-sm"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando...
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" /> Salvar Trilha
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
