import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Heart, Loader2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  listCourseWishlist,
  removeCourseFromWishlist,
  type WishlistItem,
} from '@/services/courseWishlistService'
import { formatBRL } from '@/lib/utils'

/**
 * "Minha lista de desejos" na Sala do Aluno (/aluno): cursos salvos com
 * link para a página do curso e botão de remover.
 */
export function StudentWishlistSection() {
  const [items, setItems] = useState<WishlistItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [removingId, setRemovingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!pb.authStore.isValid) {
      setItems([])
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    listCourseWishlist()
      .then((list) => {
        if (!cancelled) setItems(list)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleRemove = async (courseId: string) => {
    setRemovingId(courseId)
    try {
      await removeCourseFromWishlist(courseId)
      setItems((prev) => prev.filter((i) => i.course !== courseId))
    } finally {
      setRemovingId(null)
    }
  }

  if (!pb.authStore.isValid) return null

  return (
    <section aria-labelledby="minha-lista-desejos-title" className="space-y-4">
      <div className="flex items-center gap-2">
        <Heart className="h-5 w-5 fill-red-500 text-red-500" aria-hidden="true" />
        <h2 id="minha-lista-desejos-title" className="text-lg font-black tracking-tight">
          Minha lista de desejos
        </h2>
        <Badge variant="secondary">{items.length}</Badge>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Carregando…
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Você ainda não salvou cursos. Toque em “Salvar na lista de desejos” na página de um
            curso para guardá-lo aqui.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const course = item.expand?.course
            const cover = course?.course_cover
              ? pb.files.getURL(pb.files.parseFileUrl(course, course.course_cover) as never)
              : null
            return (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="flex gap-3 p-4">
                  {cover ? (
                    <img
                      src={cover}
                      alt=""
                      width={72}
                      height={72}
                      className="h-18 w-18 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex h-18 w-18 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-950/40">
                      <Award className="h-6 w-6" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/curso/${course?.id ?? item.course}`}
                      className="line-clamp-2 text-sm font-black leading-snug hover:underline"
                    >
                      {course?.title ?? 'Curso'}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {course?.instructor_name || 'Comunidade MudarCurso'}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {typeof course?.price === 'number' && course.price > 0
                          ? formatBRL(course.price)
                          : 'Incluso no Premium'}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          asChild
                          size="sm"
                          variant="ghost"
                          className="rounded-full font-bold"
                        >
                          <Link to={`/curso/${course?.id ?? item.course}`}>Ver curso</Link>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="rounded-full text-red-600 hover:text-red-700"
                          onClick={() => void handleRemove(item.course)}
                          disabled={removingId === item.course}
                          aria-label={`Remover ${course?.title ?? 'curso'} da lista de desejos`}
                        >
                          {removingId === item.course ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            'Remover'
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}
