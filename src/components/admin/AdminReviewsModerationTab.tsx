// Frente C — Moderação de avaliações de cursos (course_reviews).
// Lista autor/curso/nota/comentário/data e permite excluir com confirmação.
// O backend é o hook reviews_moderate.js (POST /backend/v1/reviews-moderate):
// checa role admin_master dentro do handler (regras da coleção não garantem
// leitura admin no frontend). Usa pb.send() — fetch relativo falha aqui.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, RefreshCw, ShieldCheck, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { isMasterAdmin } from '@/lib/roles'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { InstructorReplyForm } from '@/components/ratings/ReviewReplyBox'
import AdminPageCommentsModerationSection from '@/components/admin/AdminPageCommentsModerationSection'

export interface ModeratedReview {
  id: string
  course: string
  user: string
  user_name: string
  rating: number
  comment: string
  created: string
  course_title: string
  user_email: string
  instructor_reply?: string
  instructor_reply_at?: string
}

export default function AdminReviewsModerationTab() {
  const { user } = useAuth()
  const isAdminMaster = !!user && isMasterAdmin(user)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [reviews, setReviews] = useState<ModeratedReview[]>([])
  const [deleting, setDeleting] = useState<ModeratedReview | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await pb.send<{ success: boolean; reviews: ModeratedReview[] }>(
        '/backend/v1/reviews-moderate',
        { method: 'POST', body: {} },
      )
      setReviews(res?.reviews || [])
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar avaliações.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isAdminMaster) {
      setLoading(false)
      return
    }
    load()
  }, [isAdminMaster, load])

  async function confirmDelete() {
    if (!deleting) return
    setRemoving(true)
    try {
      await pb.send<{ success: boolean }>('/backend/v1/reviews-moderate', {
        method: 'POST',
        body: { action: 'delete', id: deleting.id },
      })
      toast.success('Avaliação excluída com sucesso.')
      setReviews((prev) => prev.filter((r) => r.id !== deleting.id))
      setDeleting(null)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir avaliação.')
    } finally {
      setRemoving(false)
    }
  }

  function formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    } catch {
      return iso
    }
  }

  if (!user) return null

  if (!isAdminMaster) {
    return (
      <EmptyState
        icon={<ShieldCheck className="h-10 w-10" aria-hidden="true" />}
        title="Moderação de avaliações"
        description="Somente administradores master podem acessar esta área."
      />
    )
  }

  return (
    <div className="space-y-6">
      <AdminPageCommentsModerationSection />
      <Card className="border-violet-100 dark:border-violet-900/40">
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-black">
              <ShieldCheck className="h-5 w-5 text-violet-600" aria-hidden="true" />
              Moderação de Avaliações de Cursos
            </CardTitle>
            <CardDescription className="text-xs font-semibold">
              Todas as avaliações (course_reviews) — exclua comentários impróprios com confirmação.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            Atualizar
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm font-bold text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Carregando avaliações…
            </div>
          ) : errorMsg ? (
            <EmptyState
              icon={<ShieldCheck className="h-10 w-10" aria-hidden="true" />}
              title="Não foi possível carregar"
              description={errorMsg}
              action={
                <Button variant="outline" size="sm" onClick={load}>
                  Tentar novamente
                </Button>
              }
            />
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={<Star className="h-10 w-10" aria-hidden="true" />}
              title="Nenhuma avaliação ainda"
              description="Quando os alunos avaliarem os cursos, as avaliações aparecem aqui para moderação."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-xs font-black uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="px-3 py-2">
                      Aluno
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Curso
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Nota
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Comentário
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Data
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y font-semibold">
                  {reviews.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="px-3 py-2">
                        <p>{r.user_name || r.user_email || 'Aluno'}</p>
                        {r.user_email ? (
                          <p className="text-xs font-medium text-muted-foreground">
                            {r.user_email}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">{r.course_title || r.course || 'Curso'}</td>
                      <td className="px-3 py-2">
                        <Badge className="bg-amber-400 text-purple-950 font-black">
                          <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                          {r.rating}
                        </Badge>
                      </td>
                      <td className="max-w-[320px] px-3 py-2 text-muted-foreground">
                        {r.comment ? r.comment : <span className="italic">Sem comentário</span>}
                        {r.instructor_reply ? (
                          <p className="mt-1 whitespace-pre-line border-l-2 border-violet-400 pl-2 text-xs text-violet-700 dark:text-violet-400">
                            <span className="font-black uppercase">Resposta do instrutor:</span>{' '}
                            {r.instructor_reply}
                          </p>
                        ) : null}
                        <InstructorReplyForm
                          compact
                          reviewId={r.id}
                          currentReply={r.instructor_reply || ''}
                          onSaved={(reply) => {
                            setReviews((prev) =>
                              prev.map((x) =>
                                x.id === r.id ? { ...x, instructor_reply: reply } : x,
                              ),
                            )
                          }}
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
                        {formatDate(r.created)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                          aria-label={
                            'Excluir avaliação de ' + (r.user_name || r.user_email || 'aluno')
                          }
                          onClick={() => setDeleting(r)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Excluir
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>

        <Dialog
          open={!!deleting}
          onOpenChange={(open) => {
            if (!open && !removing) setDeleting(null)
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Excluir avaliação?</DialogTitle>
              <DialogDescription>
                Esta ação é permanente: a avaliação de{' '}
                <strong>{deleting?.user_name || deleting?.user_email || 'aluno'}</strong> no curso{' '}
                <strong>{deleting?.course_title || 'selecionado'}</strong> será removida do portal.
              </DialogDescription>
            </DialogHeader>
            {deleting?.comment ? (
              <blockquote className="rounded-lg border bg-muted/40 p-3 text-sm italic text-muted-foreground">
                “{deleting.comment}”
              </blockquote>
            ) : null}
            <DialogFooter>
              <Button variant="outline" disabled={removing} onClick={() => setDeleting(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" disabled={removing} onClick={confirmDelete}>
                {removing ? (
                  <>
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
                    Excluindo…
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />
                    Excluir avaliação
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>
    </div>
  )
}
