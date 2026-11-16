import { useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'

interface EnrollmentRecord {
  course: string
  expand?: { course?: { id: string; title: string } }
}

interface LessonRecord {
  id: string
  title: string
  track: string
  order: number
  course_id: string
  duration_minutes: number
}

interface DisciplineGroup {
  discipline: string
  total: number
  done: number
  next: LessonRecord[]
}

const NEXT_PER_DISCIPLINE = 3

/** Recomendações: próximas aulas não concluídas, agrupadas pela disciplina (classroom_lessons.track). */
export function StudentDisciplineRecommendations() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<DisciplineGroup[] | null>(null)
  const [courseTitles, setCourseTitles] = useState<string[]>([])

  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    ;(async () => {
      try {
        const enrollments = await pb.collection('enrollments').getFullList<EnrollmentRecord>({
          filter: `student='${user.id}' && payment_status!='cancelada'`,
          expand: 'course',
          fields: 'course,expand.course.id,expand.course.title',
          requestKey: null,
        })
        const courseIds = [...new Set(enrollments.map((e) => e.course).filter(Boolean))]
        const titles = enrollments
          .map((e) => e.expand?.course?.title)
          .filter((t): t is string => !!t)
        if (courseIds.length === 0) {
          if (!cancelled) {
            setCourseTitles([])
            setGroups([])
          }
          return
        }

        const lessonFilter = courseIds.map((id) => `course_id='${id}'`).join(' || ')
        const lessons = await pb.collection('classroom_lessons').getFullList<LessonRecord>({
          filter: `published=true && (${lessonFilter})`,
          sort: 'order',
          fields: 'id,title,track,order,course_id,duration_minutes',
          requestKey: null,
        })
        const progress = await pb.collection('lesson_progress').getFullList<{ lesson: string }>({
          filter: `user='${user.id}' && status='concluida'`,
          fields: 'lesson',
          requestKey: null,
        })
        const doneIds = new Set(progress.map((p) => p.lesson))

        const byTrack = new Map<string, DisciplineGroup>()
        for (const lesson of lessons) {
          const discipline = lesson.track || 'Geral'
          const group = byTrack.get(discipline) ?? { discipline, total: 0, done: 0, next: [] }
          group.total += 1
          if (doneIds.has(lesson.id)) {
            group.done += 1
          } else if (group.next.length < NEXT_PER_DISCIPLINE) {
            group.next.push(lesson)
          }
          byTrack.set(discipline, group)
        }

        if (!cancelled) {
          setCourseTitles(titles)
          setGroups(
            [...byTrack.values()].sort((a, b) => a.discipline.localeCompare(b.discipline, 'pt-BR')),
          )
        }
      } catch (err) {
        console.warn('Erro ao carregar recomendações por disciplina:', err)
        if (!cancelled) setGroups([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user?.id])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" /> Recomendações por disciplina
        </CardTitle>
        <CardDescription>
          {courseTitles.length > 0
            ? `Próximas aulas para fazer nos seus cursos: ${[...new Set(courseTitles)].join(', ')}.`
            : 'Próximas aulas para fazer, organizadas por disciplina.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {groups === null ? (
          <Skeleton className="h-32 w-full" />
        ) : groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma aula publicada encontrada nos seus cursos ainda.
          </p>
        ) : (
          groups.map((group) => {
            const percent = group.total > 0 ? Math.round((group.done / group.total) * 100) : 0
            return (
              <div key={group.discipline} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{group.discipline}</span>
                  <span className="text-muted-foreground">
                    {group.done} de {group.total} aulas concluídas
                  </span>
                </div>
                <Progress value={percent} />
                {group.next.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Você concluiu todas as aulas desta disciplina.
                  </p>
                ) : (
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {group.next.map((lesson) => (
                      <li key={lesson.id}>
                        {lesson.title}
                        {lesson.duration_minutes ? (
                          <span className="text-muted-foreground">
                            {' '}
                            · {lesson.duration_minutes} min
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
