import { Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Pencil,
  Palette,
  ExternalLink,
  GraduationCap,
  School,
  Wand2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { toast } from 'sonner'

import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import type { CourseRecord, ClassroomLessonRecord } from '@/types/community'

// Editor Avançado de Aula — MESMO motor da Sala de Aula (nada de segundo editor)
const LessonAdvancedEditorModal = lazyWithRetry(() =>
  import('@/components/classroom/LessonAdvancedEditorModal').then((m) => ({
    default: m.LessonAdvancedEditorModal,
  })),
)

const FONT_OPTIONS = [
  'Inter',
  'Montserrat',
  'Poppins',
  'Roboto',
  'Open Sans',
  'Lora',
  'Merriweather',
  'Playfair Display',
]

/**
 * Painel Admin Master em /planos-e-cursos (FRENTE 1):
 * criar novas aulas, editar aulas existentes no Editor Avançado, personalizar a
 * identidade visual do curso (cor/fonte/capa) e conectar conteúdos/landings.
 * Renderizado apenas para admin master — a visão do aluno não muda.
 */
export function PlanosECursosAdminPanel() {
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [isLoadingLessons, setIsLoadingLessons] = useState(false)
  const [isCreatingLesson, setIsCreatingLesson] = useState(false)

  // Editor avançado de aula
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorLesson, setEditorLesson] = useState<ClassroomLessonRecord | null>(null)

  // Personalização do curso
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [customAccent, setCustomAccent] = useState('#6366f1')
  const [customFont, setCustomFont] = useState('Inter')
  const [customCover, setCustomCover] = useState('')
  const [isSavingCustom, setIsSavingCustom] = useState(false)

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || null

  useEffect(() => {
    let cancelled = false
    pb.collection('courses')
      .getFullList<CourseRecord>({
        sort: '-created',
        fields: 'id,title,slug,accent_color,font_family,course_cover,is_published,price',
        requestKey: null,
      })
      .then((records) => {
        if (cancelled) return
        setCourses(records)
        if (records.length > 0) setSelectedCourseId((prev) => prev || records[0].id)
      })
      .catch(() => toast.error('Não foi possível carregar a lista de cursos.'))
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedCourseId) return
    let cancelled = false
    setIsLoadingLessons(true)
    pb.collection('classroom_lessons')
      .getFullList<ClassroomLessonRecord>({
        filter: `course_id = "${selectedCourseId}"`,
        sort: 'posicao,order,created',
        requestKey: null,
      })
      .then((records) => {
        if (!cancelled) setLessons(records)
      })
      .catch(() => {
        if (!cancelled) setLessons([])
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLessons(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedCourseId])

  const openCustomize = (course: CourseRecord) => {
    setCustomAccent(course.accent_color || '#6366f1')
    setCustomFont(course.font_family || 'Inter')
    setCustomCover(course.course_cover || '')
    setCustomizeOpen(true)
  }

  const handleSaveCustomize = async () => {
    if (!selectedCourse) return
    setIsSavingCustom(true)
    try {
      const updated = await pb.collection('courses').update<CourseRecord>(
        selectedCourse.id,
        {
          accent_color: customAccent.trim(),
          font_family: customFont,
          course_cover: customCover.trim(),
        },
        { requestKey: null },
      )
      setCourses((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)))
      setCustomizeOpen(false)
      toast.success(`Identidade visual de "${updated.title}" salva no banco.`)
    } catch (err: any) {
      console.error('Erro ao salvar identidade visual do curso:', err)
      toast.error(err?.message || 'Erro ao salvar a identidade visual do curso.')
    } finally {
      setIsSavingCustom(false)
    }
  }

  const handleCreateLesson = async () => {
    if (!selectedCourse) return
    setIsCreatingLesson(true)
    try {
      const nextOrder = lessons.reduce((max, l) => Math.max(max, l.order || 0), 0) + 1
      const created = await pb.collection('classroom_lessons').create<ClassroomLessonRecord>(
        {
          course_id: selectedCourse.id,
          title: 'Nova aula',
          description: '',
          duration_minutes: 15,
          track: 'Informática',
          order: nextOrder,
          published: false,
          video_url: '',
          material_url: '',
          content: '',
        },
        { requestKey: null },
      )
      setLessons((prev) => [...prev, created])
      setEditorLesson(created)
      setEditorOpen(true)
      toast.success(`Aula criada em "${selectedCourse.title}". Ela já aparece no cronograma.`)
    } catch (err: any) {
      console.error('Erro ao criar aula:', err)
      toast.error(err?.message || 'Erro ao criar a aula.')
    } finally {
      setIsCreatingLesson(false)
    }
  }

  const handleEditorSaved = (updated: ClassroomLessonRecord) => {
    setLessons((prev) => prev.map((l) => (l.id === updated.id ? { ...l, ...updated } : l)))
  }

  return (
    <section
      aria-labelledby="pec-admin-panel-title"
      className="rounded-3xl border-2 border-violet-300/70 bg-gradient-to-br from-violet-50/80 via-white to-fuchsia-50/60 p-5 shadow-md dark:border-violet-800/50 dark:bg-card/90"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex items-center gap-2 text-left"
          aria-expanded={isExpanded}
        >
          {isExpanded ? (
            <ChevronDown className="h-5 w-5 text-violet-600" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-5 w-5 text-violet-600" aria-hidden="true" />
          )}
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
            <Wand2 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span>
            <h2 id="pec-admin-panel-title" className="text-base font-black text-foreground">
              Modo Admin Master — criação e edição
            </h2>
            <p className="text-xs font-semibold text-muted-foreground">
              Criar/editar aulas, personalizar o curso e conectar conteúdos direto daqui.
            </p>
          </span>
        </button>
        <Button asChild variant="outline" size="sm" className="rounded-full font-bold">
          <Link to="/instrutor/novo-curso">
            <Plus className="mr-1 h-3.5 w-3.5" /> Novo curso (wizard)
          </Link>
        </Button>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Seleção do curso */}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="pec-admin-curso" className="text-xs font-bold">
                Curso a editar
              </Label>
              <select
                id="pec-admin-curso"
                value={selectedCourseId}
                onChange={(ev) => setSelectedCourseId(ev.target.value)}
                className="w-full rounded-full border border-input bg-background px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                    {c.is_published === false ? ' (rascunho)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="rounded-full font-black"
                onClick={() => void handleCreateLesson()}
                disabled={isCreatingLesson || !selectedCourse}
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Nova aula
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-full font-bold"
                onClick={() => selectedCourse && openCustomize(selectedCourse)}
                disabled={!selectedCourse}
              >
                <Palette className="mr-1 h-3.5 w-3.5" /> Personalizar curso
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-full font-bold">
                <Link to="/comunidade/sala-de-aula">
                  <School className="mr-1 h-3.5 w-3.5" /> Sala de Aula
                </Link>
              </Button>
              {selectedCourse?.slug && (
                <Button asChild size="sm" variant="outline" className="rounded-full font-bold">
                  <Link to={`/lp/${selectedCourse.slug}`}>
                    <ExternalLink className="mr-1 h-3.5 w-3.5" /> Landing
                  </Link>
                </Button>
              )}
            </div>
          </div>

          {/* Lista de aulas do curso selecionado */}
          <div className="rounded-2xl border bg-card/80 p-3 shadow-xs">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Aulas do curso ({lessons.length}) — editar no Editor Avançado
            </p>
            {isLoading ? (
              <p className="text-xs text-muted-foreground">Carregando…</p>
            ) : isLoadingLessons ? (
              <p className="text-xs text-muted-foreground">Carregando aulas…</p>
            ) : lessons.length === 0 ? (
              <EmptyState
                icon={<GraduationCap className="h-5 w-5" />}
                title="Nenhuma aula neste curso ainda"
                description="Crie a primeira aula com o botão Nova aula — ela entra no cronograma da Sala de Aula."
                className="border-dashed"
              />
            ) : (
              <ul className="divide-y">
                {lessons.map((lesson) => (
                  <li key={lesson.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {lesson.posicao || lesson.order ? `${lesson.posicao || lesson.order}. ` : ''}
                      {lesson.title || 'Sem título'}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {lesson.published === false && (
                        <Badge variant="secondary" className="text-[10px]">
                          rascunho
                        </Badge>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="rounded-full font-bold text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                        onClick={() => {
                          setEditorLesson(lesson)
                          setEditorOpen(true)
                        }}
                        aria-label={`Editar aula ${lesson.title || 'sem título'} no editor avançado`}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" /> Editar
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Editor Avançado de Aula (o mesmo da Sala de Aula) */}
      {editorOpen && (
        <Suspense fallback={null}>
          <LessonAdvancedEditorModal
            open={editorOpen}
            lesson={editorLesson}
            allLessons={lessons}
            initialTab="basico"
            onClose={() => setEditorOpen(false)}
            onSaved={handleEditorSaved}
          />
        </Suspense>
      )}

      {/* Personalizar identidade visual do curso */}
      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Personalizar curso</DialogTitle>
            <DialogDescription>
              Cor de destaque, fonte e capa de{' '}
              {selectedCourse?.title ? `"${selectedCourse.title}"` : 'do curso'} — os mesmos campos
              do wizard de criação.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="pec-cor" className="text-xs font-bold">
                Cor de destaque
              </Label>
              <div className="flex items-center gap-2">
                <input
                  id="pec-cor-picker"
                  type="color"
                  value={customAccent}
                  onChange={(ev) => setCustomAccent(ev.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-md border bg-background p-1"
                  aria-label="Escolher cor de destaque do curso"
                />
                <Input
                  id="pec-cor"
                  value={customAccent}
                  onChange={(ev) => setCustomAccent(ev.target.value)}
                  className="rounded-full font-mono text-xs"
                  aria-label="Código da cor de destaque"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pec-fonte" className="text-xs font-bold">
                Fonte do curso
              </Label>
              <select
                id="pec-fonte"
                value={customFont}
                onChange={(ev) => setCustomFont(ev.target.value)}
                className="w-full rounded-full border border-input bg-background px-3 py-2 text-sm"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pec-capa" className="text-xs font-bold">
                URL da capa
              </Label>
              <Input
                id="pec-capa"
                type="url"
                value={customCover}
                onChange={(ev) => setCustomCover(ev.target.value)}
                placeholder="https://…"
                className="rounded-full"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              className="rounded-full font-bold"
              onClick={() => setCustomizeOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              className="rounded-full font-black"
              onClick={() => void handleSaveCustomize()}
              disabled={isSavingCustom}
            >
              {isSavingCustom ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

export default PlanosECursosAdminPanel
