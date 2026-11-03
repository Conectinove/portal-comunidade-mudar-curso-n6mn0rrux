import { useState, useMemo } from 'react'
import {
  Heart,
  MessageCircle,
  Send,
  Trash2,
  Loader2,
  CornerDownRight,
  ChevronDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { toggleCommentLike, deleteCommentRecord } from '@/services/community'
import { trackPortalEvent } from '@/services/portalAnalyticsService'
import type { CommentRecord, UserRecord } from '@/types/community'

export interface PostCommentsSectionProps {
  postId: string
  comments: CommentRecord[]
  loading: boolean
  onAddComment: (text: string) => Promise<boolean>
  onAddReply: (parentComment: CommentRecord, text: string) => Promise<boolean>
  onCommentDeleted?: (commentId: string) => void
  onCommentLiked?: (commentId: string, liked: boolean, count: number) => void
  onRequireAuth: (action: string) => void
  isAdmin?: boolean
}

// Utilitário de data amigável em pt-BR
function formatRelativeTime(dateString?: string): string {
  if (!dateString) return 'agora'
  const date = new Date(dateString)
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 45) return 'agora'
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60))
    return `há ${mins} ${mins === 1 ? 'min' : 'min'}`
  }
  if (diffSec < 86400) {
    const hours = Math.floor(diffSec / 3600)
    return `há ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  }
  const days = Math.floor(diffSec / 86400)
  if (days < 30) return `há ${days} ${days === 1 ? 'dia' : 'dias'}`
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

function CommentAvatar({ user, name }: { user?: UserRecord; name?: string }) {
  const avatarUrl =
    user?.avatar_url ||
    (user?.avatar && user?.id
      ? `https://pocketbase.prod.mudarcurso.com.br/api/files/_pb_users_auth_/${user.id}/${user.avatar}`
      : null)
  const initial = (name || user?.name || 'A').charAt(0).toUpperCase()

  return (
    <div className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 rounded-full overflow-hidden bg-gradient-to-tr from-violet-600 to-pink-500 text-white flex items-center justify-center font-black text-xs shadow-xs ring-1 ring-violet-200/60 dark:ring-white/10">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || user?.name || 'Autor'}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={(e) => {
            ;(e.target as HTMLElement).style.display = 'none'
          }}
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  )
}

export function PostCommentsSection({
  postId,
  comments,
  loading,
  onAddComment,
  onAddReply,
  onCommentDeleted,
  onCommentLiked,
  onRequireAuth,
  isAdmin = false,
}: PostCommentsSectionProps) {
  const { user } = useAuth()
  const [commentText, setCommentText] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)

  // Resposta inline
  const [replyingTo, setReplyingTo] = useState<CommentRecord | null>(null)
  const [replyText, setReplyText] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)

  // Curtidas de comentário locais e otimistas
  const [commentLikesState, setCommentLikesState] = useState<
    Record<string, { liked: boolean; count: number }>
  >({})
  const [likingCommentId, setLikingCommentId] = useState<string | null>(null)

  // Paginação visual ("Ver mais comentários")
  const INITIAL_VISIBLE = 5
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE)

  // Separar raiz e respostas
  const rootComments = useMemo(() => {
    return comments.filter((c) => !c.parent)
  }, [comments])

  const visibleRoots = useMemo(() => {
    return rootComments.slice(0, visibleCount)
  }, [rootComments, visibleCount])

  const hasMore = rootComments.length > visibleCount

  const handleToggleLikeComment = async (comment: CommentRecord) => {
    if (!user) {
      onRequireAuth('curtir este comentário')
      return
    }

    const currentState = commentLikesState[comment.id] || {
      liked: Boolean(comment.liked),
      count: comment.likes_count || 0,
    }

    const nextLiked = !currentState.liked
    const delta = nextLiked ? 1 : -1
    const nextCount = Math.max(0, currentState.count + delta)

    // Otimista
    setCommentLikesState((prev) => ({
      ...prev,
      [comment.id]: { liked: nextLiked, count: nextCount },
    }))
    onCommentLiked?.(comment.id, nextLiked, nextCount)

    // Telemetria
    try {
      trackPortalEvent('social_comment_like', {
        post_id: postId,
        comment_id: comment.id,
        liked: nextLiked,
      })
    } catch {
      /* no-op */
    }

    setLikingCommentId(comment.id)
    try {
      await toggleCommentLike(comment.id, currentState.liked, currentState.count)
    } catch (err) {
      // Rollback se falhar
      setCommentLikesState((prev) => ({
        ...prev,
        [comment.id]: currentState,
      }))
      onCommentLiked?.(comment.id, currentState.liked, currentState.count)
      toast.error('Não foi possível curtir o comentário. Tente novamente.')
    } finally {
      setLikingCommentId(null)
    }
  }

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      onRequireAuth('comentar nesta publicação')
      return
    }

    const trimmed = commentText.trim()
    if (!trimmed) return

    setSubmittingComment(true)
    try {
      const ok = await onAddComment(trimmed)
      if (ok) {
        setCommentText('')
        // Telemetria
        try {
          trackPortalEvent('social_comment_create', {
            post_id: postId,
            has_parent: false,
          })
        } catch {
          /* no-op */
        }
      }
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleSubmitReply = async (parent: CommentRecord) => {
    if (!user) {
      onRequireAuth('responder a este comentário')
      return
    }

    const trimmed = replyText.trim()
    if (!trimmed) return

    setSubmittingReply(true)
    try {
      const ok = await onAddReply(parent, trimmed)
      if (ok) {
        setReplyText('')
        setReplyingTo(null)
        // Notificar autor do comentário pai
        try {
          const { notifyCommentReplied } = await import('@/services/feedNotificationService')
          void notifyCommentReplied({
            parentCommentId: parent.id,
            actorName: user?.name || 'Um membro',
            replySnippet: trimmed,
          })
        } catch {
          /* no-op */
        }
        // Telemetria
        try {
          trackPortalEvent('social_comment_create', {
            post_id: postId,
            has_parent: true,
            parent_id: parent.id,
          })
        } catch {
          /* no-op */
        }
      }
    } finally {
      setSubmittingReply(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    if (!confirm('Excluir este comentário permanentemente?')) return
    try {
      const ok = await deleteCommentRecord(commentId)
      if (ok) {
        toast.success('Comentário excluído.')
        onCommentDeleted?.(commentId)
      } else {
        toast.error('Não foi possível excluir o comentário.')
      }
    } catch {
      toast.error('Erro ao excluir comentário.')
    }
  }

  return (
    <div className="mt-3.5 space-y-3.5 rounded-2xl bg-gradient-to-b from-violet-50/70 to-purple-50/40 p-3 sm:p-4.5 dark:from-white/[0.04] dark:to-white/[0.02] border border-violet-100/80 dark:border-white/10 transition-all">
      {/* Cabeçalho da Seção */}
      <div className="flex items-center justify-between pb-1 border-b border-violet-100/60 dark:border-white/5">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <h4 className="text-xs font-black uppercase tracking-wider text-violet-900 dark:text-violet-200">
            Comentários ({comments.length})
          </h4>
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">
          Participe da conversa com respeito
        </span>
      </div>

      {/* Caixa de Entrada de Novo Comentário Raiz */}
      <form onSubmit={handleSubmitComment} className="relative">
        <div className="flex items-center gap-2 rounded-2xl bg-white dark:bg-card border border-violet-200/70 dark:border-white/10 p-1.5 pl-3 shadow-xs focus-within:ring-2 focus-within:ring-violet-500/50 focus-within:border-violet-500 transition-all">
          <CommentAvatar user={user as any} name={user?.name} />
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onFocus={() => {
              if (!user) onRequireAuth('comentar nesta publicação')
            }}
            placeholder={
              user
                ? 'Deixe sua opinião, dúvida ou elogio...'
                : 'Faça login para participar da conversa...'
            }
            maxLength={1000}
            className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden py-1.5"
          />
          <Button
            type="submit"
            size="sm"
            disabled={submittingComment || (Boolean(user) && !commentText.trim())}
            className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs px-3 shadow-xs shrink-0 gap-1"
          >
            {submittingComment ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : user ? (
              <>
                <span>Enviar</span>
                <Send className="h-3 w-3" />
              </>
            ) : (
              'Entrar'
            )}
          </Button>
        </div>
      </form>

      {/* Indicador de carregamento */}
      {loading && (
        <div className="flex items-center justify-center py-4 text-violet-600 gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-xs font-medium">Carregando comentários...</span>
        </div>
      )}

      {/* Lista de Comentários */}
      {!loading && rootComments.length === 0 && (
        <div className="text-center py-6 px-3 rounded-xl bg-white/40 dark:bg-black/20 border border-dashed border-violet-200/60 dark:border-white/5 space-y-1">
          <p className="text-xs font-bold text-foreground">Nenhum comentário por aqui ainda</p>
          <p className="text-[11px] text-muted-foreground">
            Seja a primeira pessoa da comunidade a interagir com este post!
          </p>
        </div>
      )}

      <div className="space-y-3">
        {visibleRoots.map((comment) => {
          const replies = comments.filter((c) => c.parent === comment.id)
          const isAuthor = Boolean(user?.id && comment.author === user.id)
          const canDelete = isAdmin || isAuthor
          const authorUser = comment.expand?.author
          const authorName = authorUser?.name || 'Membro'

          const likeInfo = commentLikesState[comment.id] || {
            liked: Boolean(comment.liked),
            count: comment.likes_count || 0,
          }

          return (
            <div key={comment.id} className="space-y-2 group/comment">
              {/* Comentário Raiz */}
              <div className="flex items-start gap-2.5">
                <CommentAvatar user={authorUser} name={authorName} />

                <div className="flex-1 min-w-0 rounded-2xl bg-white dark:bg-card/90 p-3 text-xs shadow-xs border border-violet-100/70 dark:border-white/10 space-y-1.5 transition-all hover:border-violet-300 dark:hover:border-violet-900/60">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <strong className="font-black text-foreground">{authorName}</strong>
                      {comment.status === 'pendente' && (
                        <span className="rounded-full bg-amber-100 dark:bg-amber-950/80 px-2 py-0.2 text-[9px] font-bold text-amber-800 dark:text-amber-300">
                          Em moderação
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {formatRelativeTime(comment.created)}
                    </span>
                  </div>

                  <p className="text-foreground/90 whitespace-pre-wrap leading-relaxed break-words font-normal">
                    {comment.content}
                  </p>

                  {/* Barra de Ações do Comentário: Coração / Responder / Excluir */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-violet-50 dark:border-white/5 text-[11px]">
                    <div className="flex items-center gap-3">
                      {/* Botão Curtir Comentário com Coração Social */}
                      <button
                        type="button"
                        onClick={() => void handleToggleLikeComment(comment)}
                        disabled={likingCommentId === comment.id}
                        className={cn(
                          'inline-flex items-center gap-1 font-bold transition-all transform active:scale-90',
                          likeInfo.liked
                            ? 'text-pink-600 dark:text-pink-400 font-black'
                            : 'text-muted-foreground hover:text-pink-600',
                        )}
                        title={likeInfo.liked ? 'Descurtir comentário' : 'Curtir comentário'}
                      >
                        <Heart
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-200',
                            likeInfo.liked
                              ? 'fill-current text-pink-600 scale-110'
                              : 'hover:scale-110',
                          )}
                        />
                        <span>{likeInfo.count > 0 ? likeInfo.count : 'Curtir'}</span>
                      </button>

                      {/* Botão Responder */}
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            onRequireAuth('responder a este comentário')
                            return
                          }
                          setReplyingTo(replyingTo?.id === comment.id ? null : comment)
                          setReplyText('')
                        }}
                        className="inline-flex items-center gap-1 font-bold text-violet-600 dark:text-violet-400 hover:underline"
                      >
                        <CornerDownRight className="h-3 w-3" />
                        <span>{replyingTo?.id === comment.id ? 'Cancelar' : 'Responder'}</span>
                      </button>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(comment.id)}
                        className="opacity-0 group-hover/comment:opacity-100 text-muted-foreground hover:text-red-500 p-1 rounded transition-opacity"
                        title="Excluir este comentário"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Caixa de Entrada para Resposta Aninhada */}
              {replyingTo?.id === comment.id && (
                <div className="ml-8 sm:ml-10 flex items-center gap-2 pt-1 animate-in fade-in slide-in-from-top-1">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Respondendo para ${authorName}...`}
                    maxLength={800}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        void handleSubmitReply(comment)
                      }
                    }}
                    className="flex-1 rounded-xl border border-violet-300 dark:border-white/10 bg-white dark:bg-card px-3 py-1.5 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-violet-500 shadow-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={submittingReply || !replyText.trim()}
                    onClick={() => void handleSubmitReply(comment)}
                    className="h-7 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs px-3 shadow-xs shrink-0"
                  >
                    {submittingReply ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Responder'}
                  </Button>
                </div>
              )}

              {/* Respostas Aninhadas (Recuo Visual com Linha Guia) */}
              {replies.length > 0 && (
                <div className="ml-8 sm:ml-10 space-y-2 border-l-2 border-violet-200 dark:border-violet-900/60 pl-3 pt-1">
                  {replies.map((reply) => {
                    const isReplyAuthor = Boolean(user?.id && reply.author === user.id)
                    const canDeleteReply = isAdmin || isReplyAuthor
                    const replyAuthorUser = reply.expand?.author
                    const replyAuthorName = replyAuthorUser?.name || 'Membro'

                    const replyLikeInfo = commentLikesState[reply.id] || {
                      liked: Boolean(reply.liked),
                      count: reply.likes_count || 0,
                    }

                    return (
                      <div key={reply.id} className="flex items-start gap-2 group/reply">
                        <CommentAvatar user={replyAuthorUser} name={replyAuthorName} />

                        <div className="flex-1 min-w-0 rounded-2xl bg-white/90 dark:bg-card/70 p-2.5 text-xs shadow-2xs border border-violet-100/60 dark:border-white/5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <strong className="font-black text-foreground">
                                {replyAuthorName}
                              </strong>
                              {reply.status === 'pendente' && (
                                <span className="rounded-full bg-amber-100 dark:bg-amber-950 px-1.5 py-0.2 text-[9px] font-bold text-amber-800 dark:text-amber-300">
                                  Pendente
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {formatRelativeTime(reply.created)}
                            </span>
                          </div>

                          <p className="text-foreground/90 whitespace-pre-wrap leading-relaxed break-words font-normal">
                            {reply.content}
                          </p>

                          <div className="flex items-center justify-between pt-1 border-t border-violet-50 dark:border-white/5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => void handleToggleLikeComment(reply)}
                              disabled={likingCommentId === reply.id}
                              className={cn(
                                'inline-flex items-center gap-1 font-bold transition-all active:scale-90',
                                replyLikeInfo.liked
                                  ? 'text-pink-600 dark:text-pink-400 font-black'
                                  : 'text-muted-foreground hover:text-pink-600',
                              )}
                              title={replyLikeInfo.liked ? 'Descurtir resposta' : 'Curtir resposta'}
                            >
                              <Heart
                                className={cn(
                                  'h-3 w-3',
                                  replyLikeInfo.liked && 'fill-current text-pink-600',
                                )}
                              />
                              <span>
                                {replyLikeInfo.count > 0 ? replyLikeInfo.count : 'Curtir'}
                              </span>
                            </button>

                            {canDeleteReply && (
                              <button
                                type="button"
                                onClick={() => void handleDelete(reply.id)}
                                className="opacity-0 group-reply/reply:opacity-100 text-muted-foreground hover:text-red-500 p-0.5 rounded transition-opacity"
                                title="Excluir resposta"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Botão "Ver mais comentários" */}
      {hasMore && (
        <div className="text-center pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setVisibleCount((prev) => prev + 5)}
            className="text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100/60 dark:hover:bg-white/5 rounded-full gap-1"
          >
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Ver mais {rootComments.length - visibleCount} comentários</span>
          </Button>
        </div>
      )}
    </div>
  )
}
