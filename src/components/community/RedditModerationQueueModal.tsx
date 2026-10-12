import { useState, useEffect } from 'react'
import {
  CheckCircle2,
  Clock,
  Eye,
  LoaderCircle,
  RefreshCw,
  Shield,
  Trash2,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { listPendingPosts, moderatePost, deletePostRecord } from '@/services/community'
import type { PostRecord } from '@/types/community'

export interface RedditModerationQueueModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPostStatusChanged?: () => void
}

export function RedditModerationQueueModal({
  open,
  onOpenChange,
  onPostStatusChanged,
}: RedditModerationQueueModalProps) {
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [actioningId, setActioningId] = useState<string | null>(null)

  const loadQueue = async () => {
    setLoading(true)
    try {
      const items = await listPendingPosts()
      setPosts(items)
    } catch (err) {
      console.error('Erro ao carregar fila de moderação:', err)
      toast.error('Não foi possível carregar as publicações pendentes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      loadQueue()
    }
  }, [open])

  const handleApprove = async (postId: string) => {
    setActioningId(postId)
    try {
      await moderatePost(postId, 'publicado')
      setPosts((current) => current.filter((p) => p.id !== postId))
      toast.success('Publicação aprovada e visível no feed!')
      onPostStatusChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao aprovar publicação.')
    } finally {
      setActioningId(null)
    }
  }

  const handleReject = async (postId: string) => {
    setActioningId(postId)
    try {
      await moderatePost(postId, 'reprovado')
      setPosts((current) => current.filter((p) => p.id !== postId))
      toast.info('Publicação reprovada.')
      onPostStatusChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao reprovar publicação.')
    } finally {
      setActioningId(null)
    }
  }

  const handleDelete = async (postId: string) => {
    if (!confirm('Deseja excluir permanentemente este post?')) return
    setActioningId(postId)
    try {
      await deletePostRecord(postId)
      setPosts((current) => current.filter((p) => p.id !== postId))
      toast.success('Publicação removida com sucesso.')
      onPostStatusChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir publicação.')
    } finally {
      setActioningId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col rounded-3xl border border-violet-100 bg-card p-6 shadow-2xl dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        <DialogHeader className="border-b border-violet-100 pb-4 dark:border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#7C3AED] to-blue-600 text-white shadow-xs">
                <Shield className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
                  Fila de Moderação r/mudarcurso
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    {posts.length} pendente{posts.length === 1 ? '' : 's'}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Aprove, reprove ou remova publicações enviadas para análise
                </DialogDescription>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadQueue}
              disabled={loading}
              className="rounded-xl h-8 text-xs font-bold gap-1"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1">
          {loading ? (
            <div className="grid min-h-40 place-items-center">
              <LoaderCircle className="animate-spin text-[#7C3AED] h-6 w-6" />
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-200 p-8 text-center dark:border-white/10">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <h4 className="mt-2 text-sm font-black text-foreground">
                Tudo limpo na fila de moderação! 🎉
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Não há publicações pendentes de aprovação no momento.
              </p>
            </div>
          ) : (
            posts.map((post) => {
              const author = post.expand?.author
              const isWorking = actioningId === post.id
              return (
                <div
                  key={post.id}
                  className="rounded-2xl border border-violet-100 bg-white/70 p-4 shadow-2xs transition hover:border-violet-300 dark:border-white/10 dark:bg-black/20"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-violet-50 pb-2.5 dark:border-white/5">
                    <div className="flex items-center gap-2">
                      <MemberAvatar user={author} size="sm" />
                      <div>
                        <strong className="block text-xs font-black text-foreground">
                          {author?.name || 'Autor'}
                        </strong>
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(post.created).toLocaleString('pt-BR')}
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      Pendente
                    </span>
                  </div>

                  {post.title && (
                    <h5 className="mt-2.5 text-sm font-black text-foreground">{post.title}</h5>
                  )}

                  <p className="mt-1.5 whitespace-pre-wrap text-xs text-foreground/90 line-clamp-3">
                    {post.content}
                  </p>

                  <div className="mt-3 flex items-center justify-end gap-2 pt-2 border-t border-violet-50 dark:border-white/5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(post.id)}
                      disabled={isWorking}
                      className="rounded-xl h-8 px-2.5 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleReject(post.id)}
                      disabled={isWorking}
                      className="rounded-xl h-8 px-2.5 text-xs font-bold text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reprovar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleApprove(post.id)}
                      disabled={isWorking}
                      className="rounded-xl h-8 px-3 text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Aprovar Post
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
