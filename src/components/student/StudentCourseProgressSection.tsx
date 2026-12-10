import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, Loader2, TrendingUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/contexts/AuthContext'
import { getStudentCourseProgress, type CourseProgressItem } from '@/services/courseProgressService'
import { StudentCertificateAction } from '@/components/student/StudentCertificateAction'

const STATUS_LABEL: Record<CourseProgressItem['status'], string> = {
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  nao_iniciado: 'Não iniciado',
}

const PAYMENT_LABEL: Record<string, string> = {
  paga: 'Pagamento ok',
  pendente: 'Pagamento pendente',
  cancelada: 'Cancelada',
}

/**
 * Progresso por curso na Sala do Aluno (/aluno): para cada matrícula, % de aulas
 * concluídas (lesson_progress) e status de pagamento. Dados via
 * getStudentCourseProgress (enrollments + classroom_lessons + lesson_progress).
 * Regra do projeto: todos os useEffect ficam ANTES de qualquer early-return.
 */
export function StudentCourseProgressSection() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<CourseProgressItem[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!user?.id) {
      setCourses([])
      return
    }
    setIsLoading(true)
    getStudentCourseProgress(user.id)
      .then((report) => {
        if (!cancelled) setCourses(report.courses)
      })
      .catch(() => {
        // silencioso: seção simplesmente não aparece
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  if (!user) return null

  const emAndamento = courses.filter((c) => c.status === 'em_andamento').length
  const concluidos = courses.filter((c) => c.status === 'concluido').length

  return (
    <section aria-labelledby="meu-progresso-cursos-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h2
            id="meu-progresso-cursos-title"
            className="flex items-center gap-2 text-lg font-black tracking-tight text-foreground"
          >
            <TrendingUp className="h-5 w-5 text-violet-500" aria-hidden="true" />
            Meu progresso nos cursos
          </h2>
          <p className="text-xs text-muted-foreground">
            {courses.length > 0
              ? `${emAndamento} em andamento · ${concluidos} concluído${concluidos === 1 ? '' : 's'}`
              : 'Seu avanço em cada matrícula aparece aqui.'}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="rounded-full font-bold">
          <Link to="/planos-e-cursos">
            <BookOpen className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Ver cursos
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Carregando progresso…
          </CardContent>
        </Card>
      ) : courses.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Você ainda não tem matrículas com progresso registrado. Explore os cursos disponíveis
            para começar.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <Card key={course.courseId} className="overflow-hidden">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-black leading-snug text-foreground">
                    {course.courseTitle}
                  </h3>
                  <Badge
                    variant="secondary"
                    className={
                      course.status === 'concluido'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                        : course.status === 'em_andamento'
                          ? 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200'
                          : ''
                    }
                  >
                    {STATUS_LABEL[course.status]}
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>
                      {course.completedLessons}/{course.totalLessons} aulas concluídas
                    </span>
                    <span className="text-foreground">{course.progressPercent}%</span>
                  </div>
                  <Progress
                    value={course.progressPercent}
                    aria-label={`Progresso em ${course.courseTitle}: ${course.progressPercent}%`}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {course.nextLessons[0]?.title
                      ? `Próxima: ${course.nextLessons[0].title}`
                      : course.status === 'concluido'
                        ? 'Todas as aulas concluídas 🎉'
                        : 'Grade de aulas ainda não publicada'}
                  </span>
                  <Button asChild size="sm" variant="ghost" className="rounded-full font-bold">
                    <Link to={`/curso/${course.courseId}`}>
                      {course.status === 'concluido' ? 'Revisar' : 'Continuar'}
                    </Link>
                  </Button>
                </div>

                {course.status === 'concluido' && (
                  <div className="flex justify-end border-t pt-3">
                    <StudentCertificateAction course={course} />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
