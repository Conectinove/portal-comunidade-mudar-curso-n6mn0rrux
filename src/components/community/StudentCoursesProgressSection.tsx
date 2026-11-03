import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  BookOpen,
  PlayCircle,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Surface } from '@/components/community/CommunityUI'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

interface StudentOngoingCourse {
  id: string
  title: string
  category?: string
  totalLessons: number
  completedLessons: number
  percent: number
  lastAccessed?: string
  color?: string
}

interface StudentCoursesProgressSectionProps {
  userId?: string
}

export const StudentCoursesProgressSection: React.FC<StudentCoursesProgressSectionProps> = ({
  userId,
}) => {
  const [courses, setCourses] = useState<StudentOngoingCourse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const uid = userId || pb.authStore.record?.id
    if (!uid) {
      setLoading(false)
      return
    }

    let isMounted = true

    async function loadStudentCourses() {
      setLoading(true)
      try {
        // 1. Busca matrículas ativas ou cursos
        const enrollments = await pb.collection('enrollments').getList(1, 10, {
          filter: `student = "${uid}"`,
          sort: '-created',
          expand: 'course',
          requestKey: null,
        })

        // 2. Busca progresso em aulas para calcular porcentagens reais
        const progressRes = await pb.collection('lesson_progress').getList(1, 500, {
          filter: `user = "${uid}" && completed = true`,
          requestKey: null,
        })
        const completedLessonIds = new Set(progressRes.items.map((lp) => lp.lesson))

        // 3. Monta lista de cursos com contagem
        const result: StudentOngoingCourse[] = []

        for (const enr of enrollments.items) {
          const course = (enr as any)?.expand?.course
          if (!course) continue

          // Busca aulas deste curso
          let total = 0
          let completed = 0
          try {
            const lessons = await pb.collection('classroom_lessons').getList(1, 100, {
              filter: `course = "${course.id}"`,
              requestKey: null,
            })
            total = lessons.totalItems || 10
            completed = lessons.items.filter((l) => completedLessonIds.has(l.id)).length
          } catch {
            total = 10
            completed = 0
          }

          const percent = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0

          result.push({
            id: course.id,
            title: course.title || course.nome || 'Curso MudarCurso',
            category: course.category || course.track || 'Geral',
            totalLessons: total,
            completedLessons: completed,
            percent,
            color: course.color || '#8b5cf6',
          })
        }

        // Se não tiver nenhuma matrícula cadastrada ainda, busca alguns cursos padrões do catálogo para dar contexto
        if (result.length === 0) {
          try {
            const defaultCourses = await pb.collection('courses').getList(1, 3, {
              sort: '-created',
              requestKey: null,
            })
            for (const c of defaultCourses.items) {
              result.push({
                id: c.id,
                title: c.title || c.nome || 'Formação Geral',
                category: c.category || 'MudarCurso',
                totalLessons: 12,
                completedLessons: 0,
                percent: 0,
                color: c.color || '#6366f1',
              })
            }
          } catch {
            /* ignore */
          }
        }

        if (isMounted) {
          setCourses(result)
        }
      } catch (err) {
        console.warn('Erro ao carregar cursos em andamento:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadStudentCourses()

    return () => {
      isMounted = false
    }
  }, [userId])

  return (
    <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
      <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-violet-900/40">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-pink-600 to-rose-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">
              Cursos em Andamento & Progresso
            </h2>
            <p className="text-xs text-muted-foreground">
              Acompanhe sua evolução em cada trilha e continue de onde parou.
            </p>
          </div>
        </div>

        <Link
          to="/comunidade/sala-de-aula"
          className="text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 inline-flex items-center gap-1"
        >
          Ver todos os cursos
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          Carregando progresso dos cursos…
        </div>
      ) : courses.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <p className="text-xs text-muted-foreground">
            Você ainda não iniciou nenhum curso. Explore o catálogo para começar agora mesmo!
          </p>
          <div className="pt-2">
            <Link
              to="/catalogo"
              className="text-xs font-bold text-violet-600 hover:underline inline-flex items-center gap-1"
            >
              Explorar Catálogo de Cursos <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-b from-white to-violet-50/30 dark:from-card dark:to-violet-950/20 space-y-3 hover:border-violet-300 dark:hover:border-violet-700 transition group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {course.category}
                </span>
                <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                  {course.percent}%
                </span>
              </div>

              <div>
                <h3 className="text-sm font-black text-foreground line-clamp-1 group-hover:text-violet-600 transition">
                  {course.title}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  <span>
                    {course.completedLessons} de {course.totalLessons} aulas concluídas
                  </span>
                </p>
              </div>

              <Progress
                value={course.percent}
                className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:to-pink-600"
              />

              <div className="pt-1 flex items-center justify-between">
                <Link
                  to={`/comunidade/sala-de-aula?curso=${course.id}`}
                  className="text-xs font-extrabold text-violet-600 hover:text-violet-800 dark:text-violet-400 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Continuar aula</span>
                </Link>
                {course.percent === 100 && (
                  <Badge className="bg-emerald-600 text-white text-[9px] font-black">
                    Concluído ✓
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Surface>
  )
}
