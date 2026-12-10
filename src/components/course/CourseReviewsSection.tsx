import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, Loader2, LogIn } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { isMasterAdmin } from '@/lib/roles'
import {
  getCourseReviewsSummary,
  submitCourseReview,
  type CourseReviewsSummary,
  type CourseReviewWithReply,
} from '@/services/courseReviewsService'
import { InstructorReplyDisplay, InstructorReplyForm } from '@/components/ratings/ReviewReplyBox'

function Stars({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span className={'inline-flex items-center gap-0.5 ' + className} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={
            'h-4 w-4 ' +
            (s <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40')
          }
        />
      ))}
    </span>
  )
}

/**
 * Bloco de avaliações do curso (estrelas 1–5 + comentário) na página pública /curso/:id.
 * Persistência na coleção course_reviews (já existente no live, leitura pública,
 * escrita restrita ao próprio usuário logado).
 */
export function CourseReviewsSection({
  courseId,
  courseTitle = 'Curso MudarCurso',
}: {
  courseId: string
  courseTitle?: string
}) {
  const { toast } = useToast()
  const userId = pb.authStore.record?.id
  const userName = (pb.authStore.record as any)?.name || 'Aluno MudarCurso'
  // Quem pode responder avaliações: admin_master (qualquer curso) ou
  // professor/instrutor (o hook backend valida a posse real do curso).
  const canReply =
    !!userId &&
    (isMasterAdmin(pb.authStore.record as any) ||
      (pb.authStore.record as any)?.role === 'professor')

  const [summary, setSummary] = useState<CourseReviewsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [myRating, setMyRating] = useState(0)
  const [myComment, setMyComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getCourseReviewsSummary(courseId, userId)
      .then((s) => {
        if (cancelled) return
        setSummary(s)
        if (s.userReview) {
          setMyRating(s.userReview.rating)
          setMyComment(s.userReview.comment || '')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, userId])

  const handleSubmit = async () => {
    if (!userId || myRating < 1) return
    setSubmitting(true)
    try {
      await submitCourseReview({
        courseId,
        courseTitle,
        userId,
        userName,
        rating: myRating,
        comment: myComment,
      })
      const fresh = await getCourseReviewsSummary(courseId, userId)
      setSummary(fresh)
      toast({ title: 'Avaliação salva! Obrigado pelo feedback. ⭐' })
    } catch (err: any) {
      toast({
        title: 'Não foi possível salvar sua avaliação',
        description: err?.message || 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const average = summary?.average || 0
  const total = summary?.total || 0

  return (
    <section className="mt-8" aria-label="Avaliações do curso">
      <h2 className="text-xl font-semibold">Avaliações dos alunos</h2>

      {loading ? (
        <Card className="mt-4">
          <CardContent className="flex items-center gap-2 pt-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando avaliações…
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Média + distribuição */}
          <Card className="mt-4">
            <CardContent className="pt-6">
              {total === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Este curso ainda não tem avaliações. Seja o primeiro a avaliar!
                </p>
              ) : (
                <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                  <div className="text-center sm:text-left">
                    <div className="text-4xl font-bold">{average.toFixed(1).replace('.', ',')}</div>
                    <Stars value={average} className="mt-1" />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {total} {total === 1 ? 'avaliação' : 'avaliações'}
                    </p>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {(summary?.distribution || []).map((d) => (
                      <div key={d.stars} className="flex items-center gap-2 text-xs">
                        <span className="w-8 shrink-0 font-medium">{d.stars}★</span>
                        <Progress value={d.percent} className="h-2 flex-1" />
                        <span className="w-8 shrink-0 text-right text-muted-foreground">
                          {d.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Comentários dos alunos */}
          {(summary?.reviews || []).length > 0 && (
            <div className="mt-4 space-y-3">
              {summary!.reviews.map((r) => {
                const author: any = (r as any).expand?.user
                const name = author?.name || (r as any).user_name || 'Aluno'
                const initials = name
                  .split(' ')
                  .slice(0, 2)
                  .map((p: string) => p[0])
                  .join('')
                  .toUpperCase()
                return (
                  <Card key={r.id}>
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          {author?.avatar && (
                            <AvatarImage
                              src={pb.files.getURL(author, author.avatar)}
                              alt={`Foto de ${name}`}
                            />
                          )}
                          <AvatarFallback className="text-xs font-bold">{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{name}</p>
                          <Stars value={r.rating} />
                        </div>
                        <Badge variant="outline" className="shrink-0 text-[10px]">
                          {new Date(r.created).toLocaleDateString('pt-BR')}
                        </Badge>
                      </div>
                      {r.comment && (
                        <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                          {r.comment}
                        </p>
                      )}
                      {(r as any).instructor_reply && (
                        <InstructorReplyDisplay reply={(r as any).instructor_reply} />
                      )}
                      {canReply && (
                        <InstructorReplyForm
                          reviewId={r.id}
                          currentReply={(r as any).instructor_reply || ''}
                          onSaved={(reply) => {
                            setSummary((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    reviews: prev.reviews.map(
                                      (x): CourseReviewWithReply =>
                                        x.id === r.id ? { ...x, instructor_reply: reply } : x,
                                    ),
                                  }
                                : prev,
                            )
                          }}
                        />
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}

          {/* Formulário do usuário logado */}
          {userId ? (
            <Card className="mt-4">
              <CardContent className="pt-6 space-y-3">
                <p className="text-sm font-semibold">
                  {summary?.userReview ? 'Sua avaliação' : 'Avaliar este curso'}
                </p>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Sua nota">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={myRating === s}
                      aria-label={`${s} ${s === 1 ? 'estrela' : 'estrelas'}`}
                      onClick={() => setMyRating(s)}
                      className="rounded-md p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Star
                        className={
                          'h-6 w-6 transition-colors ' +
                          (s <= myRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-muted-foreground/40 hover:text-amber-300')
                        }
                      />
                    </button>
                  ))}
                </div>
                <Textarea
                  value={myComment}
                  onChange={(ev) => setMyComment(ev.target.value)}
                  placeholder="Conte como foi sua experiência (opcional)"
                  rows={3}
                  maxLength={1000}
                />
                <Button
                  onClick={handleSubmit}
                  disabled={submitting || myRating < 1}
                  className="gap-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {summary?.userReview ? 'Atualizar avaliação' : 'Enviar avaliação'}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="mt-4">
              <CardContent className="pt-6 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Entre na sua conta para avaliar este curso e deixar sua opinião.
                </p>
                <Button asChild>
                  <Link to="/login">
                    <LogIn className="mr-2 h-4 w-4" aria-hidden="true" /> Entrar para avaliar
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </section>
  )
}
