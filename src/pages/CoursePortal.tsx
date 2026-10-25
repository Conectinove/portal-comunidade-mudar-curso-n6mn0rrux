import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  GraduationCap,
  BookOpen,
  Clock,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Share2,
  CheckCircle2,
  Lock,
  Layers,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { CourseShareModal } from '@/components/classroom/CourseShareModal'
import { CourseFeedbackSection } from '@/components/classroom/CourseFeedbackSection'
import {
  listCourseModules,
  listClassroomLessons,
  listUserLessonProgress,
} from '@/services/community'
import type {
  CourseRecord,
  CourseModuleRecord,
  ClassroomLessonRecord,
  LessonProgressRecord,
} from '@/types/community'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { cn } from '@/lib/utils'

// Cores e fontes por trilha do portal MudarCurso (Migração 0081 / Decisão do sistema)
const TRACK_THEMES: Record<string, { accent: string; font: string; name: string }> = {
  marketing: { accent: '#ec4899', font: "'Poppins', sans-serif", name: 'Marketing' },
  informatica: { accent: '#6366f1', font: "'Inter', sans-serif", name: 'Informática' },
  redacao: { accent: '#f59e0b', font: "'Lato', sans-serif", name: 'Redação' },
  concursos: { accent: '#0ea5e9', font: "'Montserrat', sans-serif", name: 'Concursos' },
  default: { accent: '#8b5cf6', font: "'Quicksand', sans-serif", name: 'Geral' },
}

function resolveTrackTheme(trackName?: string, courseColor?: string, courseFont?: string) {
  const norm = (trackName || '').toLowerCase().trim()
  let theme = TRACK_THEMES.default

  if (norm.includes('market') || norm.includes('venda')) theme = TRACK_THEMES.marketing
  else if (
    norm.includes('informát') ||
    norm.includes('computador') ||
    norm.includes('word') ||
    norm.includes('excel') ||
    norm.includes('windows')
  )
    theme = TRACK_THEMES.informatica
  else if (norm.includes('reda') || norm.includes('texto') || norm.includes('enem'))
    theme = TRACK_THEMES.redacao
  else if (norm.includes('concurso') || norm.includes('direito')) theme = TRACK_THEMES.concursos

  return {
    accent: courseColor || theme.accent,
    font: courseFont ? `'${courseFont}', sans-serif` : theme.font,
    trackName: trackName || theme.name,
  }
}

export default function CoursePortal() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdmin = perms.isAdminMaster || perms.isProfessor

  const [course, setCourse] = useState<CourseRecord | null>(null)
  const [modules, setModules] = useState<CourseModuleRecord[]>([])
  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [progress, setProgress] = useState<LessonProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})

  useEffect(() => {
    let isMounted = true

    async function loadCoursePortalData() {
      if (!id) return
      setLoading(true)
      try {
        // 1. Busca curso por ID ou slug
        let foundCourse: CourseRecord | null = null
        try {
          foundCourse = await pb
            .collection('courses')
            .getOne<CourseRecord>(id, { requestKey: null })
        } catch {
          const list = await pb.collection('courses').getList<CourseRecord>(1, 1, {
            filter: `slug = "${id}"`,
            requestKey: null,
          })
          if (list.items.length > 0) foundCourse = list.items[0]
        }

        if (!foundCourse) {
          // Fallback seguro: primeiro curso disponível
          const fallbacks = await pb
            .collection('courses')
            .getList<CourseRecord>(1, 1, { requestKey: null })
          foundCourse = fallbacks.items[0] || null
        }

        if (!isMounted || !foundCourse) {
          setLoading(false)
          return
        }

        setCourse(foundCourse)

        // 2. Módulos do curso
        const allMods = await listCourseModules()
        const courseMods = allMods
          .filter((m) => m.course === foundCourse?.id || (m as any).course_id === foundCourse?.id)
          .sort((a, b) => (a.order || 0) - (b.order || 0))

        setModules(courseMods)

        // Abre o primeiro módulo por padrão
        if (courseMods.length > 0) {
          setExpandedModules({ [courseMods[0].id]: true })
        }

        // 3. Aulas
        const allLessons = await listClassroomLessons(isAdmin)
        const courseLessons = allLessons
          .filter((l) => l.course_id === foundCourse?.id || (l as any).course === foundCourse?.id)
          .sort((a, b) => (a.order || 0) - (b.order || 0))

        setLessons(courseLessons)

        // 4. Progresso do aluno
        if (user?.id) {
          const userProg = await listUserLessonProgress()
          setProgress(userProg)
        }
      } catch (err) {
        console.error('Erro ao carregar portal do curso:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadCoursePortalData()
    return () => {
      isMounted = false
    }
  }, [id, isAdmin, user?.id])

  const theme = useMemo(() => {
    const courseTrack = (course as any)?.track || (course as any)?.category || ''
    return resolveTrackTheme(courseTrack, course?.accent_color, course?.font_family)
  }, [course?.accent_color, course?.font_family, (course as any)?.track, (course as any)?.category])

  const progressMap = useMemo(() => {
    const map = new Map<string, LessonProgressRecord>()
    for (const p of progress) {
      map.set(p.lesson, p)
    }
    return map
  }, [progress])

  const totalLessons = lessons.length
  const completedLessons = lessons.filter(
    (l) => progressMap.get(l.id)?.status === 'concluida',
  ).length
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  const toggleModuleAccordion = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-2xl animate-spin border-4 border-violet-600 border-t-transparent" />
          <p className="text-sm font-bold text-muted-foreground">Abrindo o portal do curso...</p>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-black text-foreground">Curso não localizado</h2>
        <p className="text-sm text-muted-foreground mt-2 max-w-sm">
          Não conseguimos carregar as informações deste curso.
        </p>
        <Button asChild className="mt-6 rounded-xl font-bold">
          <Link to="/comunidade/sala-de-aula">Voltar à Sala de Aula</Link>
        </Button>
      </div>
    )
  }

  const isCoursePrivate = course.is_published === false

  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col"
      style={{ fontFamily: theme.font }}
    >
      {/* Banner de status Privado quando aplicável */}
      {isCoursePrivate && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 py-3 px-4 text-center text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center justify-center gap-2">
          <Lock className="h-4 w-4" />
          <span>
            {isAdmin
              ? 'Status: Curso Privado (Apenas Administradores e Professores têm acesso liberado).'
              : 'Este curso é Privado no momento. Compartilhamentos externos estão desabilitados.'}
          </span>
        </div>
      )}

      {/* Barra Superior Dedicada do Portal do Curso */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/comunidade/sala-de-aula')}
            className="rounded-xl text-muted-foreground hover:text-foreground text-xs font-bold gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Sala de Aula</span>
          </Button>

          <div className="h-5 w-px bg-border hidden sm:block" />

          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: theme.accent }}
            />
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground truncate">
              {theme.trackName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShareModalOpen(true)}
            className="rounded-xl border-border hover:bg-muted text-xs font-bold gap-1.5 shadow-2xs"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Compartilhar</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => navigate(`/comunidade/sala-de-aula?curso=${course.id}`)}
            className="rounded-xl text-white text-xs font-black gap-1.5 shadow-md hover:opacity-95"
            style={{ backgroundColor: theme.accent }}
          >
            <GraduationCap className="h-4 w-4" />
            <span>Entrar na Sala de Aula</span>
          </Button>
        </div>
      </header>

      {/* Hero Banner do Curso com Identidade Visual da Trilha */}
      <section className="relative overflow-hidden py-10 sm:py-14 px-4 sm:px-8 border-b border-border/60">
        {/* Glow dinâmico de fundo com cor da trilha */}
        <div
          className="absolute -top-20 left-1/2 -translate-x-1/2 w-[700px] h-[350px] rounded-full blur-[140px] opacity-20 pointer-events-none"
          style={{ backgroundColor: theme.accent }}
        />

        <div className="max-w-5xl mx-auto relative z-10 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              className="text-white border-none font-bold text-xs px-3 py-1 rounded-full shadow-xs"
              style={{ backgroundColor: theme.accent }}
            >
              {theme.trackName}
            </Badge>

            {course.is_published ? (
              <Badge
                variant="outline"
                className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold gap-1"
              >
                <CheckCircle2 className="h-3 w-3" /> Publicado
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs font-bold gap-1"
              >
                <Lock className="h-3 w-3" /> Privado
              </Badge>
            )}

            <Badge variant="secondary" className="text-xs font-bold gap-1">
              <Layers className="h-3 w-3" /> {modules.length}{' '}
              {modules.length === 1 ? 'Módulo' : 'Módulos'}
            </Badge>

            <Badge variant="secondary" className="text-xs font-bold gap-1">
              <BookOpen className="h-3 w-3" /> {totalLessons}{' '}
              {totalLessons === 1 ? 'Aula' : 'Aulas'}
            </Badge>

            {course.duration_hours && (
              <Badge variant="secondary" className="text-xs font-bold gap-1">
                <Clock className="h-3 w-3" /> {course.duration_hours}h de duração
              </Badge>
            )}
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-black text-foreground tracking-tight leading-tight">
              {course.title}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
              {course.description ||
                'Domine competências práticas, acelere sua carreira e conquiste sua certificação oficial na Comunidade MudarCurso.'}
            </p>
          </div>

          {/* Card de Progresso do Aluno no Curso */}
          <div className="p-4 sm:p-5 rounded-3xl bg-card border border-border/80 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="h-10 w-10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Seu Progresso de Aprendizagem
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {completedLessons} de {totalLessons} aulas concluídas
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xl font-black" style={{ color: theme.accent }}>
                  {progressPercent}%
                </span>
              </div>
            </div>

            <Progress value={progressPercent} className="h-2.5 rounded-full" />
          </div>
        </div>
      </section>

      {/* Conteúdo Principal: Grade de Módulos e Aulas */}
      <main className="max-w-5xl mx-auto w-full px-4 sm:px-8 py-10 flex-1 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
              Módulos do Curso
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Acesse as aulas em ordem pedagógica ou continue de onde parou.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => navigate(`/comunidade/sala-de-aula?curso=${course.id}`)}
            className="rounded-xl text-white text-xs font-bold gap-1 shadow-sm"
            style={{ backgroundColor: theme.accent }}
          >
            <span>Iniciar Estudos</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {modules.length === 0 ? (
          <div className="p-8 rounded-3xl bg-muted/30 border border-border/80 text-center space-y-3">
            <p className="text-sm font-bold text-muted-foreground">
              Nenhum módulo cadastrado ainda para este curso.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/comunidade/sala-de-aula')}
              className="rounded-xl font-bold text-xs"
            >
              Abrir Sala de Aula Planner
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {modules.map((mod, idx) => {
              const modLessons = lessons.filter(
                (l) => l.module_id === mod.id || (l as any).module === mod.id,
              )
              const modCompleted = modLessons.filter(
                (l) => progressMap.get(l.id)?.status === 'concluida',
              ).length
              const isExpanded = Boolean(expandedModules[mod.id])

              return (
                <div
                  key={mod.id}
                  className="rounded-3xl border border-border/80 bg-card overflow-hidden shadow-xs transition-all hover:border-border"
                >
                  <button
                    type="button"
                    onClick={() => toggleModuleAccordion(mod.id)}
                    className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition hover:bg-muted/30 cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl flex items-center justify-center text-lg sm:text-xl shrink-0 font-bold shadow-2xs"
                        style={{
                          backgroundColor: `${theme.accent}18`,
                          color: theme.accent,
                        }}
                      >
                        {mod.icon || `${idx + 1}`}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                            Módulo #{idx + 1}
                          </span>
                          {mod.badge_label && (
                            <Badge
                              variant="outline"
                              className="text-[10px] py-0 px-1.5 h-4 font-bold"
                            >
                              {mod.badge_label}
                            </Badge>
                          )}
                          {modLessons.length > 0 && modCompleted === modLessons.length && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" /> 100% Concluído
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm sm:text-base font-black text-foreground truncate mt-0.5">
                          {mod.title}
                        </h3>

                        {mod.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {mod.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-bold text-muted-foreground hidden sm:inline">
                        {modCompleted}/{modLessons.length} aulas
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {/* Lista de Aulas do Módulo Expandido */}
                  {isExpanded && (
                    <div className="border-t border-border/60 bg-muted/10 p-3 sm:p-4 space-y-2">
                      {modLessons.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-2 text-center">
                          Aulas deste módulo em preparação.
                        </p>
                      ) : (
                        modLessons.map((les, lIdx) => {
                          const isDone = progressMap.get(les.id)?.status === 'concluida'
                          return (
                            <div
                              key={les.id}
                              className="p-3 rounded-2xl bg-card border border-border/70 hover:border-border transition-all flex items-center justify-between gap-3 group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={cn(
                                    'h-7 w-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0',
                                    isDone
                                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-muted text-muted-foreground',
                                  )}
                                >
                                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : `${lIdx + 1}`}
                                </span>

                                <div className="min-w-0">
                                  <h4 className="text-xs sm:text-sm font-bold text-foreground truncate">
                                    {les.title}
                                  </h4>
                                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                                    {les.duration_minutes && (
                                      <span>{les.duration_minutes} min</span>
                                    )}
                                    {les.has_lab && <span>· Prática Lab</span>}
                                    {les.quiz_config && <span>· Quiz</span>}
                                  </div>
                                </div>
                              </div>

                              <Button
                                type="button"
                                size="sm"
                                variant={isDone ? 'outline' : 'default'}
                                onClick={() =>
                                  navigate(
                                    `/comunidade/sala-de-aula?curso=${course.id}&aula=${les.id}`,
                                  )
                                }
                                className={cn(
                                  'rounded-xl text-xs font-bold h-8 px-3 shrink-0',
                                  !isDone && 'text-white',
                                )}
                                style={!isDone ? { backgroundColor: theme.accent } : undefined}
                              >
                                {isDone ? 'Rever' : 'Assistir'}
                              </Button>
                            </div>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Seção Real de Avaliações dos Alunos */}
        <CourseFeedbackSection courseId={course.id} courseTitle={course.title} className="mt-10" />
      </main>

      {/* Modal Completo de Compartilhamento Integrado */}
      <CourseShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        courseId={course.id}
        courseTitle={course.title}
        courseSlug={course.slug || course.id}
        isPublished={course.is_published !== false}
        onTogglePublished={(newVal) => {
          setCourse((prev) => (prev ? { ...prev, is_published: newVal } : prev))
        }}
      />
    </div>
  )
}
