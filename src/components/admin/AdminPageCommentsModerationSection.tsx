// Frente 2 — Moderação de comentários de páginas importadas (page_comments).
// Lista autor/página/texto/data/status e permite aprovar, ocultar ou excluir.
// Backend: hook portal_comments_moderate.js (POST /backend/v1/page-comments-moderate),
// mesmo padrão do reviews_moderate.js — role admin_master checada no handler;
// chamadas via pb.send() (fetch relativo falha com 405 neste projeto).

import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  EyeOff,
  FileText,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { isMasterAdmin } from '@/lib/roles'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/design/PortalPrimitives'

export interface ModeratedPageComment {
  id: string
  page: string
  page_name: string
  page_slug: string
  user: string
  user_name: string
  user_email: string
  body: string
  status: 'aprovado' | 'oculto' | ''
  created: string
}

export default function AdminPageCommentsModerationSection() {
  const { user } = useAuth()
  const isAdminMaster = !!user && isMasterAdmin(user)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [comments, setComments] = useState<ModeratedPageComment[]>([])
  const [busyId, setBusyId] = useState('')
  const [deleting, setDeleting] = useState<ModeratedPageComment | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await pb.send<{ success: boolean; comments: ModeratedPageComment[] }>(
        '/backend/v1/page-comments-moderate',
        { method: 'POST', body: {} },
      )
      setComments(res?.comments || [])
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar comentários.')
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

  async function setStatus(comment: ModeratedPageComment, action: 'approve' | 'hide') {
    setBusyId(comment.id)
    try {
      const res = await pb.send<{ success: boolean; status?: string }>(
        '/backend/v1/page-comments-moderate',
        { method: 'POST', body: { action, id: comment.id } },
      )
      const newStatus =
        res?.status === 'aprovado'
          ? 'aprovado'
          : res?.status === 'oculto'
            ? 'oculto'
            : action === 'approve'
              ? 'aprovado'
              : 'oculto'
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, status: newStatus } : c)),
      )
      toast.success(action === 'approve' ? 'Comentário aprovado.' : 'Comentário ocultado.')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao atualizar comentário.')
    } finally {
      setBusyId('')
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setRemoving(true)
    try {
      await pb.send<{ success: boolean }>('/backend/v1/page-comments-moderate', {
        method: 'POST',
        body: { action: 'delete', id: deleting.id },
      })
      toast.success('Comentário excluído com sucesso.')
      setComments((prev) => prev.filter((c) => c.id !== deleting.id))
      setDeleting(null)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir comentário.')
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
        title="Comentários de páginas"
        description="Somente administradores master podem acessar esta área."
      />
    )
  }

  return (
    <Card className="border-sky-100 dark:border-sky-900/40">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base font-black">
            <MessageSquare className="h-5 w-5 text-sky-600" aria-hidden="true" />
            Comentários de Páginas
          </CardTitle>
          <CardDescription className="text-xs font-semibold">
            Comentários das páginas personalizadas (page_comments) — aprove, oculte ou exclua.
            Oculto deixa de aparecer na página pública.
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
            Carregando comentários…
          </div>
        ) : errorMsg ? (
          <EmptyState
            icon={<MessageSquare className="h-10 w-10" aria-hidden="true" />}
            title="Não foi possível carregar"
            description={errorMsg}
            action={
              <Button variant="outline" size="sm" onClick={load}>
                Tentar novamente
              </Button>
            }
          />
        ) : comments.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-10 w-10" aria-hidden="true" />}
            title="Nenhum comentário ainda"
            description="Quando visitantes comentarem nas páginas personalizadas, os comentários aparecem aqui para moderação."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs font-black uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-3 py-2">
                    Autor
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Página
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Comentário
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Status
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
                {comments.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-3 py-2">
                      <p>{c.user_name || c.user_email || 'Usuário'}</p>
                      {c.user_email ? (
                        <p className="text-xs font-medium text-muted-foreground">{c.user_email}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1">
                        <FileText
                          className="h-3.5 w-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                        {c.page_name || c.page_slug || c.page}
                      </span>
                    </td>
                    <td className="max-w-[320px] px-3 py-2 text-muted-foreground">{c.body}</td>
                    <td className="px-3 py-2">
                      <Badge
                        className={
                          c.status === 'oculto'
                            ? 'bg-amber-200 text-amber-900 font-black'
                            : 'bg-emerald-200 text-emerald-900 font-black'
                        }
                      >
                        {c.status === 'oculto' ? 'Oculto' : 'Aprovado'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
                      {formatDate(c.created)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        {c.status !== 'aprovado' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:hover:bg-emerald-950/40"
                            disabled={busyId === c.id}
                            aria-label={'Aprovar comentário de ' + (c.user_name || 'usuário')}
                            onClick={() => setStatus(c, 'approve')}
                          >
                            {busyId === c.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-4 w-4" aria-hidden="true" />
                            )}
                            Aprovar
                          </Button>
                        )}
                        {c.status !== 'oculto' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:hover:bg-amber-950/40"
                            disabled={busyId === c.id}
                            aria-label={'Ocultar comentário de ' + (c.user_name || 'usuário')}
                            onClick={() => setStatus(c, 'hide')}
                          >
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                            Ocultar
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                          aria-label={'Excluir comentário de ' + (c.user_name || 'usuário')}
                          onClick={() => setDeleting(c)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Excluir
                        </Button>
                      </div>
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
            <DialogTitle>Excluir comentário?</DialogTitle>
            <DialogDescription>
              Esta ação é permanente: o comentário de{' '}
              <strong>{deleting?.user_name || deleting?.user_email || 'usuário'}</strong> na página{' '}
              <strong>{deleting?.page_name || deleting?.page_slug || 'selecionada'}</strong> será
              removido do portal.
            </DialogDescription>
          </DialogHeader>
          {deleting?.body ? (
            <blockquote className="rounded-lg border bg-muted/40 p-3 text-sm italic text-muted-foreground">
              “{deleting.body}”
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
                  Excluir comentário
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
