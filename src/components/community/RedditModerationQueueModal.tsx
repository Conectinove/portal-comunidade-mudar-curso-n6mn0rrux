import { useState, useEffect } from 'react'
import {
  CheckCircle2,
  Clock,
  LoaderCircle,
  MessageCircle,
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
import {
  deleteCommentRecord,
  deletePostRecord,
  listPendingComments,
  listPendingPosts,
  moderateComment,
  moderatePost,
} from '@/services/community'
import type { CommentRecord, PostRecord } from '@/types/community'

export interface RedditModerationQueueModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPostStatusChanged?: () => void
  initialTab?: 'posts' | 'comentarios'
}

export function RedditModerationQueueModal({
  open,
  onOpenChange,
  onPostStatusChanged,
  initialTab = 'posts',
}: RedditModerationQueueModalProps) {
  const [activeTab, setActiveTab] = useState<'posts' | 'comentarios'>(initialTab)
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [actioningId, setActioningId] = useState<string | null>(null)

  const loadQueue = async () => {
    setLoading(true)
    try {
      const [pendingPosts, pendingComments] = await Promise.all([
        listPendingPosts(),
        listPendingComments(),
      ])
      setPosts(pendingPosts)
      setComments(pendingComments)
    } catch (err) {
      console.error('Erro ao carregar fila de moderação:', err)
      toast.error('Não foi possível carregar a fila de moderação.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab)
      loadQueue()
    }
  }, [open, initialTab])

  // Moderação de Posts
  const handleApprovePost = async (postId: string) => {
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

  const handleRejectPost = async (postId: string) => {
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

  const handleDeletePost = async (postId: string) => {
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

  // Moderação de Comentários
  const handleApproveComment = async (commentId: string) => {
    setActioningId(commentId)
    try {
      await moderateComment(commentId, 'aprovado')
      setComments((current) => current.filter((c) => c.id !== commentId))
      toast.success('Comentário aprovado com sucesso!')
      onPostStatusChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao aprovar comentário.')
    } finally {
      setActioningId(null)
    }
  }

  const handleRejectComment = async (commentId: string) => {
    setActioningId(commentId)
    try {
      await moderateComment(commentId, 'rejeitado')
      setComments((current) => current.filter((c) => c.id !== commentId))
      toast.info('Comentário rejeitado.')
      onPostStatusChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao rejeitar comentário.')
    } finally {
      setActioningId(null)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Deseja excluir permanentemente este comentário?')) return
    setActioningId(commentId)
    try {
      await deleteCommentRecord(commentId)
      setComments((current) => current.filter((c) => c.id !== commentId))
      toast.success('Comentário removido com sucesso.')
      onPostStatusChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir comentário.')
    } finally {
      setActioningId(null)
    }
  }

  const totalPending = posts.length + comments.length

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
                  Fila de Moderação (Admin Master)
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    {totalPending} pendente{totalPending === 1 ? '' : 's'}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Aprove, rejeite ou remova posts e comentários enviados para análise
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

          {/* Abas: Publicações x Comentários */}
          <div className="flex items-center gap-2 pt-3">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className={`rounded-full px-3.5 py-1 text-xs font-black transition flex items-center gap-1.5 ${
                activeTab === 'posts'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-violet-50 text-muted-foreground hover:text-foreground dark:bg-white/5'
              }`}
            >
              <span>Publicações</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px]">
                {posts.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('comentarios')}
              className={`rounded-full px-3.5 py-1 text-xs font-black transition flex items-center gap-1.5 ${
                activeTab === 'comentarios'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-violet-50 text-muted-foreground hover:text-foreground dark:bg-white/5'
              }`}
            >
              <MessageCircle className="h-3 w-3" />
              <span>Comentários</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px]">
                {comments.length}
              </span>
            </button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1">
          {loading ? (
            <div className="grid min-h-40 place-items-center">
              <LoaderCircle className="animate-spin text-[#7C3AED] h-6 w-6" />
            </div>
          ) : activeTab === 'posts' ? (
            posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-violet-200 p-8 text-center dark:border-white/10">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                <h4 className="mt-2 text-sm font-black text-foreground">
                  Nenhum post pendente de moderação! 🎉
                </h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  Todas as publicações do feed estão revisadas ou publicadas.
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
                        onClick={() => handleDeletePost(post.id)}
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
                        onClick={() => handleRejectPost(post.id)}
                        disabled={isWorking}
                        className="rounded-xl h-8 px-2.5 text-xs font-bold text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reprovar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleApprovePost(post.id)}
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
            )
          ) : comments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-200 p-8 text-center dark:border-white/10">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <h4 className="mt-2 text-sm font-black text-foreground">
                Nenhum comentário pendente de moderação! 🎉
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Todos os comentários submetidos estão aprovados ou moderados.
              </p>
            </div>
          ) : (
            comments.map((comm) => {
              const author = comm.expand?.author
              const postParent = comm.expand?.post
              const isWorking = actioningId === comm.id

              return (
                <div
                  key={comm.id}
                  className="rounded-2xl border border-violet-100 bg-white/70 p-4 shadow-2xs transition hover:border-violet-300 dark:border-white/10 dark:bg-black/20 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-violet-50 pb-2 dark:border-white/5">
                    <div className="flex items-center gap-2">
                      <MemberAvatar user={author} size="sm" />
                      <div>
                        <strong className="block text-xs font-black text-foreground">
                          {author?.name || 'Membro'}
                        </strong>
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(comm.created).toLocaleString('pt-BR')}
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      Pendente
                    </span>
                  </div>

                  {postParent?.title && (
                    <div className="text-[11px] text-muted-foreground">
                      No post: <strong className="text-foreground">“{postParent.title}”</strong>
                    </div>
                  )}

                  <p className="whitespace-pre-wrap text-xs text-foreground/90 bg-violet-50/50 p-2.5 rounded-xl dark:bg-black/30 border border-violet-100/50 dark:border-white/5">
                    {comm.content}
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-50 dark:border-white/5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteComment(comm.id)}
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
                      onClick={() => handleRejectComment(comm.id)}
                      disabled={isWorking}
                      className="rounded-xl h-8 px-2.5 text-xs font-bold text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Rejeitar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleApproveComment(comm.id)}
                      disabled={isWorking}
                      className="rounded-xl h-8 px-3 text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Aprovar Comentário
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
