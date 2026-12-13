import { memo, useEffect, useState, type FormEvent } from 'react'
import { FeedShareModal } from '@/components/community/FeedShareModal'

import { recordPostVisitHistory } from '@/services/community'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Bell,
  BellOff,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  Flag,
  Gift,
  GraduationCap,
  Heart,
  LoaderCircle,
  MessageCircle,
  MoreHorizontal,
  Pin,
  PinOff,
  Repeat2,
  Send,
  Share2,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { CentralProductCheckoutModal } from '@/components/central/CentralProductCheckoutModal'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { getUserPermissions } from '@/lib/roles'
import { cn } from '@/lib/utils'
import {
  addComment,
  deleteCommentRecord,
  deletePostAdmin,
  fileUrl,
  getCommunityAvatarUrl,
  listComments,
  moderateComment,
  pinPost,
  savePost,
  setHiddenPost,
  togglePostLike,
  toggleUserPostState,
  unsavePost,
  updatePostRecord,
} from '@/services/community'
import {
  notifyPostLiked,
  notifyPostCommented,
  notifyCommentReplied,
} from '@/services/feedNotificationService'
import type { RecordModel } from 'pocketbase'
import type { CommentRecord, PostRecord, PostBlockItem } from '@/types/community'
import { InteractiveBlockRenderer } from '@/components/community/InteractiveBlockRenderer'

function HighlightedText({ text, terms }: { text: string; terms?: string[] }) {
  const cleaned = (terms || []).map((t) => t.trim()).filter((t) => t.length >= 2)
  if (cleaned.length === 0 || !text) return <>{text}</>
  const escaped = cleaned.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const lowerSet = new Set(cleaned.map((t) => t.toLowerCase()))
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, i) =>
        part && lowerSet.has(part.toLowerCase()) ? (
          <mark
            key={i}
            className="rounded-sm bg-yellow-200 px-0.5 text-inherit dark:bg-yellow-500/40 dark:text-yellow-50"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

function relativeTime(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime())
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return `há ${days} dias`
  const months = Math.floor(days / 30)
  return `há ${months} ${months === 1 ? 'mês' : 'meses'}`
}

export interface RedditPostCardProps {
  post: PostRecord
  compact?: boolean
  isSaved?: boolean
  isHiddenByUser?: boolean
  isFollowing?: boolean
  /** Termos da busca ativa para destaque (highlight amarelo) em título e corpo */
  highlightTerms?: string[]
  onChange: (updated: PostRecord) => void
  onDelete?: (postId: string) => void
  onEdit?: (post: PostRecord) => void
  onHideStateChange?: (postId: string, hidden: boolean) => void
  onSaveStateChange?: (postId: string, saved: boolean) => void
  onSaveToggle?: (saved: boolean) => void
  onActionAttempt?: (
    actionText: string,
    feature?: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral',
  ) => boolean
  isJoined?: boolean
  onToggleJoin?: () => void
}

function RedditPostCardComponent({
  post,
  compact = false,
  isSaved: initialSaved = false,
  isHiddenByUser: initialHidden = false,
  isFollowing: initialFollowing = false,
  highlightTerms,
  onChange,
  onDelete,
  onEdit,
  onHideStateChange,
  onSaveStateChange,
  onSaveToggle,
  onActionAttempt,
  isJoined = false,
  onToggleJoin,
}: RedditPostCardProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isVisitante = !user || perms.role === 'visitante'
  const isAdmin = perms.isAdminMaster
  const isAdminMaster = perms.isAdminMaster
  const isProfessor = perms.role === 'professor'
  const author = post.expand?.author
  const [commPerms, setCommPerms] = useState<any>(null)

  useEffect(() => {
    import('@/services/communityPermissionsService').then((m) => {
      m.getCommunityPermissions().then(setCommPerms)
    })
  }, [])

  // Estados de interação Reddit salvos / ocultos / seguindo
  const [isSaved, setIsSaved] = useState(initialSaved)
  const [isHiddenByUser, setIsHiddenByUser] = useState(initialHidden)
  const [isFollowing, setIsFollowing] = useState(initialFollowing)

  useEffect(() => {
    setIsSaved(initialSaved)
  }, [initialSaved])

  useEffect(() => {
    setIsHiddenByUser(initialHidden)
  }, [initialHidden])

  useEffect(() => {
    setIsFollowing(initialFollowing)
  }, [initialFollowing])
  const [savingState, setSavingState] = useState(false)
  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')

  // Votação vertical
  const [userVote, setUserVote] = useState<'up' | 'down' | null>(post.liked ? 'up' : null)
  const [voteCount, setVoteCount] = useState<number>(post.likes_count || 0)
  const [voting, setVoting] = useState(false)

  // Comentários
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [replyingTo, setReplyingTo] = useState<CommentRecord | null>(null)
  const [replyText, setReplyText] = useState('')
  const [commentText, setCommentText] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [submittingReply, setSubmittingReply] = useState(false)
  const [modifyingCommentId, setModifyingCommentId] = useState<string | null>(null)

  // Compartilhar
  const [copied, setCopied] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)

  // Expansão do corpo do texto ("ver mais" / "ver menos") no mobile
  const [bodyExpanded, setBodyExpanded] = useState(false)

  // Modal para visitante
  const [guestModalOpen, setGuestModalOpen] = useState(false)
  const [guestActionText, setGuestActionText] = useState('participar do feed')

  // Ações de Admin Master
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [commentToDelete, setCommentToDelete] = useState<{ id: string; text?: string } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDeletingComment, setIsDeletingComment] = useState(false)
  const [isTogglingPublish, setIsTogglingPublish] = useState(false)
  const [isTogglingPin, setIsTogglingPin] = useState(false)

  // Checkout do curso divulgado (Asaas via hook central)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const handleVote = async (direction: 'up' | 'down') => {
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt(
          direction === 'up' ? 'votar nesta publicação' : 'avaliar esta publicação',
          'curtir',
        )
      } else {
        setGuestActionText(direction === 'up' ? 'dar upvote' : 'votar')
        setGuestModalOpen(true)
      }
      return
    }

    if (voting) return
    setVoting(true)

    // Upvote mapeia para togglePostLike no backend
    const wasUpvoted = userVote === 'up'
    const wasDownvoted = userVote === 'down'

    let nextVote: 'up' | 'down' | null = null
    let delta = 0

    if (direction === 'up') {
      if (wasUpvoted) {
        nextVote = null
        delta = -1
      } else if (wasDownvoted) {
        nextVote = 'up'
        delta = 2
      } else {
        nextVote = 'up'
        delta = 1
      }
    } else {
      if (wasDownvoted) {
        nextVote = null
        delta = 1
      } else if (wasUpvoted) {
        nextVote = 'down'
        delta = -2
      } else {
        nextVote = 'down'
        delta = -1
      }
    }

    const previousVote = userVote
    const previousCount = voteCount
    const newCount = Math.max(0, voteCount + delta)

    setUserVote(nextVote)
    setVoteCount(newCount)
    onChange({
      ...post,
      liked: nextVote === 'up',
      likes_count: newCount,
    })

    try {
      // Sincroniza com a coleção post_likes via togglePostLike
      if (direction === 'up') {
        await togglePostLike(post.id, wasUpvoted)
        if (!wasUpvoted) {
          void notifyPostLiked({
            postId: post.id,
            actorName: user?.name || 'Um membro',
            postTitle: post.title,
            targetAuthorId: post.author,
          })
        }
      }
    } catch (err) {
      console.error('Erro ao votar:', err)
      setUserVote(previousVote)
      setVoteCount(previousCount)
      toast.error('Não foi possível registrar seu voto.')
    } finally {
      setVoting(false)
    }
  }

  const allowComments = post.allow_comments !== false

  const loadPostComments = async () => {
    setLoadingComments(true)
    try {
      const loaded = await listComments(post.id)
      setComments(loaded)
    } catch (err) {
      toast.error('Não foi possível carregar comentários.')
    } finally {
      setLoadingComments(false)
    }
  }

  const toggleComments = async () => {
    if (!allowComments) return
    const next = !commentsOpen
    setCommentsOpen(next)
    if (next && comments.length === 0) {
      await loadPostComments()
    }
  }

  // Fecha a folha (sheet) de comentários no mobile
  const closeMobileSheet = () => setCommentsOpen(false)

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('comentar nesta publicação', 'comentar')
      } else {
        setGuestActionText('comentar na publicação')
        setGuestModalOpen(true)
      }
      return
    }

    if (!commentText.trim()) return
    setSubmittingComment(true)
    try {
      const { comment: saved, isPending } = await addComment(post.id, commentText.trim())
      if (isPending) {
        toast.success(
          'Comentário enviado para moderação! Ficará visível assim que aprovado pela equipe.',
        )
      } else {
        setComments((prev) => [...prev, saved])
        onChange({ ...post, comments_count: (post.comments_count || 0) + 1 })
        toast.success('Comentário publicado!')
        void notifyPostCommented({
          postId: post.id,
          actorName: user?.name || 'Um membro',
          commentSnippet: commentText.trim(),
          postTitle: post.title,
          targetAuthorId: post.author,
        })
      }
      setCommentText('')
    } catch {
      toast.error('Não foi possível enviar o comentário.')
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleAddReply = async (parentComment: CommentRecord) => {
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('responder ao comentário', 'comentar')
      } else {
        setGuestActionText('responder ao comentário')
        setGuestModalOpen(true)
      }
      return
    }

    if (!replyText.trim()) return
    setSubmittingReply(true)
    try {
      const { comment: saved, isPending } = await addComment(
        post.id,
        replyText.trim(),
        parentComment.id,
      )
      if (isPending) {
        toast.success(
          'Resposta enviada para moderação! Ficará visível assim que aprovada pela equipe.',
        )
      } else {
        setComments((prev) => [...prev, saved])
        onChange({ ...post, comments_count: (post.comments_count || 0) + 1 })
        toast.success('Resposta publicada!')
        void notifyCommentReplied({
          parentCommentId: parentComment.id,
          actorName: user?.name || 'Um membro',
          replySnippet: replyText.trim(),
        })
      }
      setReplyText('')
      setReplyingTo(null)
    } catch {
      toast.error('Não foi possível enviar a resposta.')
    } finally {
      setSubmittingReply(false)
    }
  }

  const requestDeleteComment = (commentId: string, textSnippet?: string) => {
    setCommentToDelete({ id: commentId, text: textSnippet })
  }

  const handleConfirmDeleteComment = async () => {
    if (!commentToDelete) return
    const commentId = commentToDelete.id
    setIsDeletingComment(true)
    setModifyingCommentId(commentId)
    try {
      const ok = await deleteCommentRecord(commentId)
      if (ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent !== commentId))
        onChange({ ...post, comments_count: Math.max(0, (post.comments_count || 1) - 1) })
        toast.success('Comentário excluído com sucesso.')
        setCommentToDelete(null)
      } else {
        toast.error('Não foi possível excluir o comentário.')
      }
    } catch (err: any) {
      console.error('Erro ao excluir comentário:', err)
      toast.error(err?.message || 'Erro ao excluir comentário.')
    } finally {
      setIsDeletingComment(false)
      setModifyingCommentId(null)
    }
  }

  const handleModerateCommentAction = async (
    commentId: string,
    action: 'aprovado' | 'rejeitado',
  ) => {
    setModifyingCommentId(commentId)
    try {
      await moderateComment(commentId, action)
      if (action === 'aprovado') {
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, status: 'aprovado' } : c)),
        )
        toast.success('Comentário aprovado com sucesso!')
      } else {
        setComments((prev) => prev.filter((c) => c.id !== commentId))
        toast.success('Comentário rejeitado.')
      }
    } catch {
      toast.error('Não foi possível atualizar o comentário.')
    } finally {
      setModifyingCommentId(null)
    }
  }

  const handleShare = () => {
    // Também copia o link para a área de transferência no clique do botão principal e abre o menu de redes
    handleCopyLinkDirect()
    setShareModalOpen(true)

    // Gatilho CRM: indicação / convite / compartilhamento originado no feed
    void pb
      .send('/backend/v1/crm/feed-event', {
        method: 'POST',
        body: {
          action_type: 'convite_compartilhado',
          post_id: post.id,
          post_title: post.title,
          email: user?.email || '',
          nome: user?.name || 'Membro do Feed',
          user_id: user?.id || '',
          metadata: {
            shared_to: 'clipboard_or_modal',
          },
        },
      })
      .catch(() => {
        /* falha silenciosa */
      })
  }

  const handleCopyLinkDirect = () => {
    const postUrl = `${window.location.origin}/comunidade/feed?post=${post.id}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(postUrl)
      setCopied(true)
      toast.success('Link copiado para a área de transferência! 🔗')
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Ações de usuário estilo Reddit: Seguir post / Salvar / Ocultar / Denunciar
  const handleToggleFollow = async () => {
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('seguir as atualizações deste post', 'comunidade')
      } else {
        setGuestActionText('seguir este post')
        setGuestModalOpen(true)
      }
      return
    }
    const nextVal = !isFollowing
    setIsFollowing(nextVal)
    try {
      await toggleUserPostState(post.id, 'following', nextVal)
      toast.success(
        nextVal
          ? 'Você receberá notificações sobre novas interações neste post! 🔔'
          : 'Você deixou de seguir este post.',
      )
    } catch {
      setIsFollowing(!nextVal)
      toast.error('Não foi possível atualizar o seguimento do post.')
    }
  }

  const handleToggleSave = async () => {
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('salvar esta publicação', 'comunidade')
      } else {
        setGuestActionText('salvar este post')
        setGuestModalOpen(true)
      }
      return
    }
    const nextVal = !isSaved
    setIsSaved(nextVal)
    onSaveStateChange?.(post.id, nextVal)
    onSaveToggle?.(nextVal)
    try {
      if (nextVal) {
        await savePost(post.id)
      } else {
        await unsavePost(post.id)
      }
      toast.success(
        nextVal ? 'Post salvo na sua lista de favoritos! 🔖' : 'Post removido dos seus salvos.',
      )
    } catch {
      setIsSaved(!nextVal)
      onSaveStateChange?.(post.id, !nextVal)
      onSaveToggle?.(!nextVal)
      toast.error('Não foi possível salvar o post.')
    }
  }

  const handleToggleHide = async () => {
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('ocultar este post da sua linha do tempo', 'comunidade')
      } else {
        setGuestActionText('ocultar este post')
        setGuestModalOpen(true)
      }
      return
    }
    const nextVal = !isHiddenByUser
    setIsHiddenByUser(nextVal)
    onHideStateChange?.(post.id, nextVal)
    try {
      await toggleUserPostState(post.id, 'hidden', nextVal)
      toast.success(
        nextVal ? 'Post ocultado do seu feed com sucesso.' : 'Post restaurado no seu feed.',
      )
    } catch {
      setIsHiddenByUser(!nextVal)
      onHideStateChange?.(post.id, !nextVal)
      toast.error('Não foi possível ocultar o post.')
    }
  }

  const handleReportPost = () => {
    if (!user || isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('denunciar esta publicação à moderação', 'comunidade')
      } else {
        setGuestActionText('denunciar este post')
        setGuestModalOpen(true)
      }
      return
    }
    setReportModalOpen(true)
  }

  const handleConfirmReport = () => {
    setReportModalOpen(false)
    setReportReason('')
    toast.success('Denúncia encaminhada à equipe de moderação. Obrigado por colaborar!')
  }

  const handleTogglePin = async () => {
    if (!isAdmin || isTogglingPin) return
    setIsTogglingPin(true)
    const nextPin = !post.pin_to_top
    try {
      const pinResult = await pinPost(post.id, nextPin)
      const rawPinOrder =
        pinResult && typeof pinResult === 'object'
          ? (pinResult as Record<string, unknown>).pin_order
          : undefined
      const pinOrder =
        rawPinOrder !== undefined && rawPinOrder !== null && !isNaN(Number(rawPinOrder))
          ? Number(rawPinOrder)
          : undefined
      onChange({
        ...post,
        pin_to_top: nextPin,
        ...(pinOrder !== undefined ? { pin_order: pinOrder } : {}),
      })
      toast.success(
        nextPin ? 'Publicação fixada no topo do Feed! 📌' : 'Publicação desafixada do topo.',
      )
    } catch (err) {
      console.error('Erro ao alternar fixação do post:', err)
      toast.error('Não foi possível alterar a fixação do post.')
    } finally {
      setIsTogglingPin(false)
    }
  }

  // Alternar status de publicação (Publicar / Despublicar post) - exclusivo admin_master
  const handleTogglePublishPost = async () => {
    if (!isAdminMaster || isTogglingPublish) return
    setIsTogglingPublish(true)
    const nextStatus = post.status === 'publicado' ? 'rascunho' : 'publicado'
    try {
      const updated = await updatePostRecord(post.id, { status: nextStatus })
      onChange({ ...post, status: updated.status || nextStatus })
      toast.success(
        nextStatus === 'publicado'
          ? 'Publicação marcada como publicada no Feed! ✨'
          : 'Publicação despublicada (alterada para rascunho).',
      )
    } catch (err: any) {
      console.error('Erro ao alternar status do post:', err)
      toast.error(err?.message || 'Não foi possível alterar o status da publicação.')
    } finally {
      setIsTogglingPublish(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!isAdmin || isDeleting) return
    setIsDeleting(true)
    try {
      await deletePostAdmin(post.id)
      toast.success('Publicação excluída com sucesso.')
      setDeleteConfirmOpen(false)
      if (onDelete) {
        onDelete(post.id)
      }
    } catch (err) {
      console.error('Erro ao excluir post:', err)
      toast.error('Não foi possível excluir a publicação.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Detectar se é post espelhado da Central de Notícias / Newsletter
  const isCentralMirror = Boolean(
    (post.slug && post.slug.startsWith('central-')) ||
    post.content?.includes('/comunidade/central/posts/'),
  )
  const promotedCourse = post.expand?.promoted_course
  const promotedCoursePrice =
    typeof promotedCourse?.price === 'number' && promotedCourse.price > 0
      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
          promotedCourse.price,
        )
      : 'Sob consulta'
  const centralMatch = post.content?.match(
    /\/comunidade\/central\/posts\/([a-zA-Z0-9_-]+)\/visualizar/,
  )
  const centralPostId = centralMatch
    ? centralMatch[1]
    : post.slug?.startsWith('central-')
      ? post.slug.replace('central-', '')
      : null
  const centralViewUrl = centralMatch
    ? centralMatch[0]
    : centralPostId
      ? `/comunidade/central/posts/${centralPostId}/visualizar`
      : null
  const centralEditorUrl = centralPostId
    ? `/comunidade/central/posts/${centralPostId}/editor`
    : null

  // Métricas agregadas de visualização do post (central_posts ou posts.views_count)
  const [localViews, setLocalViews] = useState<number>(post.views_count || 0)
  const [centralViews, setCentralViews] = useState<number | null>(null)

  // Incrementar visualizações ao renderizar/observar o post (com deduplicação em sessão)
  useEffect(() => {
    if (!post?.id) return
    import('@/services/community').then((mod) => {
      mod.incrementPostViews(post.id).then((updatedViews) => {
        if (typeof updatedViews === 'number') {
          setLocalViews(updatedViews)
        }
      })
    })
  }, [post?.id])

  useEffect(() => {
    if (typeof post.views_count === 'number' && post.views_count > localViews) {
      setLocalViews(post.views_count)
    }
  }, [post.views_count])

  useEffect(() => {
    if (isCentralMirror && centralPostId) {
      import('@/lib/pocketbase/client').then((mod) => {
        const client = mod.default
        client
          .collection('central_posts')
          .getOne(centralPostId, { requestKey: null })
          .then((rec) => {
            if (rec && typeof rec.views_count === 'number') {
              setCentralViews(rec.views_count)
            }
          })
          .catch(() => {})
      })
    }
  }, [isCentralMirror, centralPostId])

  const displayTitle =
    post.title || (post.content.length > 80 ? post.content.slice(0, 77) + '...' : post.content)
  const displayBody = post.title ? post.content : ''
  const isPinned = Boolean(post.pin_to_top)
  const isHidden = Boolean(post.hidden)
  const isAuthor = Boolean(user?.id && post.author === user.id)
  const canEditPost = isAdminMaster || isProfessor || isAuthor

  const handleTriggerEdit = () => {
    if (isCentralMirror && centralEditorUrl) {
      navigate(centralEditorUrl)
      return
    }
    if (onEdit) {
      onEdit(post)
    }
  }

  const handlePostClickHistory = (e: React.MouseEvent) => {
    if (user?.id && post.id) {
      void recordPostVisitHistory(post.id)
    }
    // Clique no card espelho direciona para a página pública do post da Central (com metatags)
    if (isCentralMirror && centralViewUrl) {
      const target = e.target as HTMLElement
      // Se clicou em botão, link, input ou dropdown, não intercepta
      if (target.closest('button, a, input, [role="menuitem"], [role="button"], textarea')) {
        return
      }
      navigate(centralViewUrl)
    }
  }

  return (
    <article
      id={`post-${post.id}`}
      onClick={handlePostClickHistory}
      className={cn(
        'group relative flex overflow-hidden rounded-2xl border bg-white shadow-xs transition-all duration-200 hover:border-violet-300 dark:bg-[#1E1B4B] dark:hover:border-violet-600/60',
        isCentralMirror ? 'cursor-pointer hover:shadow-md' : '',
        isPinned
          ? 'border-violet-300 ring-1 ring-violet-200 dark:border-violet-500/60 dark:ring-violet-900/60'
          : 'border-violet-100/90 dark:border-[#2e285d]',
      )}
    >
      {/* Selo de post fixado (Admin Master) */}
      {isPinned && (
        <span className="absolute right-0 top-0 z-10 inline-flex items-center gap-1 rounded-bl-2xl bg-violet-600 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-white shadow-sm">
          📌 Fixado
        </span>
      )}

      {/* Coluna Lateral de Votação Estilo Reddit (Desktop / Tablet >= 640px) */}
      <div className="hidden sm:flex w-9 shrink-0 flex-col items-center bg-violet-50/40 py-2.5 dark:bg-black/20 border-r border-violet-100/60 dark:border-white/5">
        <button
          type="button"
          onClick={() => handleVote('up')}
          disabled={voting}
          aria-label="Votar positivo"
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
            userVote === 'up'
              ? 'text-orange-500 bg-orange-50 dark:bg-orange-950/40'
              : 'text-muted-foreground hover:bg-violet-100/80 hover:text-orange-500 dark:hover:bg-white/5',
          )}
        >
          <ArrowUp className="h-4 w-4 stroke-[2.5]" />
        </button>
        <span
          className={cn(
            'my-1 text-xs font-black select-none',
            userVote === 'up' && 'text-orange-500',
            userVote === 'down' && 'text-blue-500',
            !userVote && 'text-foreground',
          )}
        >
          {voteCount}
        </span>
        <button
          type="button"
          onClick={() => handleVote('down')}
          disabled={voting}
          aria-label="Votar negativo"
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
            userVote === 'down'
              ? 'text-blue-500 bg-blue-50 dark:bg-blue-950/40'
              : 'text-muted-foreground hover:bg-violet-100/80 hover:text-blue-500 dark:hover:bg-white/5',
          )}
        >
          <ArrowDown className="h-4 w-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Conteúdo Principal do Card */}
      <div className="flex-1 px-3 py-2.5 sm:px-4 sm:py-3 min-w-0">
        {/* Cabeçalho do Post: Avatar + r/comunidade + Autor + Tempo + Botão "Unir-se" */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {/* Ícone da comunidade no post */}
            {author?.id ? (
              <Link
                to={`/membro/${author.id}`}
                aria-label={`Perfil de ${author.name || 'membro'}`}
                className="h-7 w-7 shrink-0 rounded-full [&>span]:h-7 [&>span]:w-7 [&_img]:h-7 [&_img]:w-7"
              >
                <MemberAvatar user={author} size="sm" />
              </Link>
            ) : (
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white font-black text-[11px] shadow-2xs"
                style={{
                  backgroundColor: post.expand?.community?.theme_color || '#8b5cf6',
                }}
              >
                {post.expand?.community?.icon || 'MC'}
              </div>
            )}
            <div className="min-w-0 flex items-center gap-1.5 text-xs flex-wrap">
              <Link
                to={
                  post.expand?.community?.slug
                    ? `/comunidade/feed?comunidade=${post.expand.community.slug}`
                    : '/comunidade/feed'
                }
                className="font-black text-foreground hover:underline cursor-pointer"
              >
                {post.expand?.community?.display_name || 'r/mudarcurso'}
              </Link>
              <span className="text-muted-foreground">•</span>
              {author?.id ? (
                <Link
                  to={`/membro/${author.id}`}
                  className="text-muted-foreground truncate max-w-[140px] hover:underline hover:text-foreground"
                >
                  u/{author?.name?.toLowerCase().replace(/\s+/g, '_') || 'aluno'}
                </Link>
              ) : (
                <span className="text-muted-foreground truncate max-w-[140px]">
                  u/{author?.name?.toLowerCase().replace(/\s+/g, '_') || 'aluno'}
                </span>
              )}
              <span className="text-muted-foreground">•</span>
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                {relativeTime(post.created)}
              </span>
              {post.status === 'agendado' && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300 border border-pink-200 dark:border-pink-900">
                  <Calendar className="h-2.5 w-2.5" />
                  {post.scheduled_at
                    ? `Agendado para ${new Date(post.scheduled_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${new Date(post.scheduled_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                    : 'Agendado'}
                </span>
              )}
              {isHidden && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  <EyeOff className="h-2.5 w-2.5" /> Oculto
                </span>
              )}
              {post.post_type === 'certificate' && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                  <Sparkles className="h-2.5 w-2.5" /> Certificado
                </span>
              )}
              {post.post_type === 'duel' && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[9px] font-black text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                  <Swords className="h-2.5 w-2.5" /> Duelo
                </span>
              )}
              {post.post_type === 'playbook' && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  <Sparkles className="h-2.5 w-2.5" /> Playbook
                </span>
              )}
              {isCentralMirror && (
                <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-2 py-0.5 text-[9px] font-black text-white shadow-2xs">
                  <Sparkles className="h-2.5 w-2.5" /> Central Editorial
                </span>
              )}
            </div>
          </div>

          {/* Grupo de Ações do Cabeçalho: Menu de Contexto (...) Estilo Reddit + Botão "Unir-se" */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Menu de Contexto (...) estilo Reddit */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-violet-50 dark:hover:bg-white/10"
                  title="Opções do post"
                  aria-label="Opções do post"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl shadow-xl p-1.5">
                {/* Ações Gerais de Usuário Estilo Reddit */}
                <DropdownMenuItem
                  onClick={handleToggleFollow}
                  className="text-xs font-bold gap-2.5 cursor-pointer py-2 rounded-xl"
                >
                  {isFollowing ? (
                    <>
                      <BellOff className="h-4 w-4 text-violet-600" />
                      <span>Deixar de seguir post</span>
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4 text-muted-foreground" />
                      <span>Seguir post</span>
                    </>
                  )}
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleToggleSave}
                  className="text-xs font-bold gap-2.5 cursor-pointer py-2 rounded-xl"
                >
                  <Bookmark
                    className={cn(
                      'h-4 w-4',
                      isSaved ? 'text-violet-600 fill-violet-600' : 'text-muted-foreground',
                    )}
                  />
                  <span>{isSaved ? 'Salvo' : 'Salvar'}</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleToggleHide}
                  className="text-xs font-bold gap-2.5 cursor-pointer py-2 rounded-xl"
                >
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                  <span>{isHiddenByUser ? 'Desfazer ocultar' : 'Ocultar'}</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleCopyLinkDirect}
                  className="text-xs font-bold gap-2.5 cursor-pointer py-2 rounded-xl"
                >
                  <Copy className="h-4 w-4 text-muted-foreground" />
                  <span>Copiar link</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleShare}
                  className="text-xs font-bold gap-2.5 cursor-pointer py-2 rounded-xl"
                >
                  <Share2 className="h-4 w-4 text-muted-foreground" />
                  <span>Compartilhar</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={handleReportPost}
                  className="text-xs font-bold gap-2.5 cursor-pointer py-2 rounded-xl text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                >
                  <Flag className="h-4 w-4" />
                  <span>Denunciar</span>
                </DropdownMenuItem>

                {/* Opções de Edição para Professor / Autor não-admin */}
                {canEditPost && !isAdmin && (
                  <>
                    <DropdownMenuSeparator className="my-1" />
                    <DropdownMenuItem
                      onClick={handleTriggerEdit}
                      className="text-xs font-bold gap-2.5 cursor-pointer py-1.5 rounded-xl"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-violet-600" />
                      <span>{isCentralMirror ? 'Editar na Central' : 'Editar post'}</span>
                    </DropdownMenuItem>
                    {isAuthor && (
                      <DropdownMenuItem
                        onClick={() => setDeleteConfirmOpen(true)}
                        className="text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 gap-2.5 cursor-pointer py-1.5 rounded-xl"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Excluir post</span>
                      </DropdownMenuItem>
                    )}
                  </>
                )}

                {/* Bloco Exclusivo de Admin Master */}
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator className="my-1" />
                    <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                      <Shield className="h-3 w-3" /> Moderação Master
                    </div>

                    <DropdownMenuItem
                      onClick={handleTriggerEdit}
                      className="text-xs font-bold gap-2.5 cursor-pointer py-1.5 rounded-xl"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-violet-600" />
                      <span>{isCentralMirror ? 'Editar na Central' : 'Editar post'}</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={handleTogglePin}
                      disabled={isTogglingPin}
                      className="text-xs font-bold gap-2.5 cursor-pointer py-1.5 rounded-xl"
                    >
                      {isPinned ? (
                        <>
                          <PinOff className="h-3.5 w-3.5 text-amber-500" />
                          <span>Desfixar do topo</span>
                        </>
                      ) : (
                        <>
                          <Pin className="h-3.5 w-3.5 text-violet-600" />
                          <span>Fixar no topo</span>
                        </>
                      )}
                    </DropdownMenuItem>

                    {isAdminMaster && (
                      <DropdownMenuItem
                        onClick={handleTogglePublishPost}
                        disabled={isTogglingPublish}
                        className="text-xs font-bold gap-2.5 cursor-pointer py-1.5 rounded-xl"
                      >
                        {post.status === 'publicado' ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                            <span>Despublicar (rascunho)</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Publicar no Feed</span>
                          </>
                        )}
                      </DropdownMenuItem>
                    )}

                    <DropdownMenuSeparator className="my-1" />
                    <DropdownMenuItem
                      onClick={() => setDeleteConfirmOpen(true)}
                      className="text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 gap-2.5 cursor-pointer py-1.5 rounded-xl"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Excluir</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Botão Pill Escuro "Unir-se" estilo Reddit */}
            <button
              type="button"
              onClick={() => {
                if (isVisitante) {
                  if (onActionAttempt) {
                    onActionAttempt('entrar como membro nesta comunidade', 'comunidade')
                  } else {
                    setGuestActionText('entrar como membro nesta comunidade')
                    setGuestModalOpen(true)
                  }
                  return
                }
                if (onToggleJoin) onToggleJoin()
              }}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-black transition-all shadow-xs shrink-0',
                isJoined && !isVisitante
                  ? 'bg-violet-100 text-[#7C3AED] hover:bg-violet-200 dark:bg-white/10 dark:text-white'
                  : 'bg-black text-white hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90',
              )}
            >
              {isJoined && !isVisitante ? 'Membro' : 'Unir-se'}
            </button>
          </div>
        </div>

        {/* Título do Post em negrito grande (com link se for central mirror) */}
        {isCentralMirror && centralViewUrl ? (
          <Link to={centralViewUrl} className="group/title block mt-2">
            <h3 className="text-[15px] sm:text-lg font-black leading-snug text-foreground group-hover/title:text-violet-600 dark:group-hover/title:text-violet-400 transition-colors flex items-center gap-1.5">
              <HighlightedText text={displayTitle} terms={highlightTerms} />
              <ExternalLink className="h-3.5 w-3.5 opacity-60 inline" />
            </h3>
          </Link>
        ) : (
          <h3
            className={cn(
              'mt-2 text-[15px] font-black leading-snug text-foreground',
              compact ? 'text-[15px]' : 'sm:text-lg',
            )}
          >
            <HighlightedText text={displayTitle} terms={highlightTerms} />
          </h3>
        )}

        {/* Corpo de texto se houver (truncável com "ver mais" no mobile; sempre completo no desktop) */}
        {displayBody && (
          <div className="mt-1">
            <p
              className={cn(
                'whitespace-pre-wrap text-[13px] sm:text-sm text-foreground/80 leading-relaxed font-normal',
                compact ? 'sm:leading-snug' : 'sm:leading-relaxed',
                !bodyExpanded &&
                  (compact ? 'line-clamp-4 sm:line-clamp-3' : 'line-clamp-6 sm:line-clamp-none'),
              )}
            >
              <HighlightedText text={displayBody} terms={highlightTerms} />
            </p>
            {displayBody.length > 220 && (
              <button
                type="button"
                onClick={() => setBodyExpanded((v) => !v)}
                className="mt-1 inline-flex min-h-[44px] items-center text-xs font-black text-[#7C3AED] hover:underline"
              >
                {bodyExpanded ? 'ver menos' : 'ver mais'}
              </button>
            )}
          </div>
        )}

        {/* Card Especial de Acesso ao Post da Central */}
        {isCentralMirror && centralViewUrl && (
          <div className="mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-pink-500/10 border border-violet-200/80 dark:border-violet-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white font-bold text-sm shadow-xs">
                📰
              </span>
              <div>
                <strong className="text-xs font-black text-foreground block">
                  Artigo Oficial da Central de Notícias
                </strong>
                <p className="text-[11px] text-muted-foreground">
                  Leia a matéria completa diagramada com fontes, estilo e mídias ricas.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {canEditPost && centralEditorUrl && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleTriggerEdit}
                  className="rounded-xl text-xs font-black gap-1 border-violet-300 hover:bg-violet-50 text-violet-700 dark:text-violet-300 dark:border-violet-700"
                  title="Abrir no Editor da Central para atualizar o conteúdo e o espelho"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Editar Original</span>
                </Button>
              )}
              <Link
                to={centralViewUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-3.5 py-1.5 text-xs font-black shadow-xs transition"
              >
                <span>Abrir Publicação</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}

        {/* Bloco de Oferta do Curso Divulgado (promoted_course) */}
        {promotedCourse && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/10 dark:border-violet-900/50">
            {promotedCourse.course_cover && (
              <img
                src={fileUrl(promotedCourse as unknown as RecordModel, promotedCourse.course_cover)}
                alt={promotedCourse.title}
                className="h-32 sm:h-40 w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    Curso divulgado
                  </span>
                  <strong className="block text-sm font-black text-foreground truncate mt-0.5">
                    {promotedCourse.title}
                  </strong>
                  <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                    {promotedCoursePrice}
                  </span>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => setCheckoutOpen(true)}
                className="min-h-[44px] rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black gap-1.5 shrink-0 px-4"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Comprar
              </Button>
            </div>
          </div>
        )}

        {/* Blocos Interativos Incorporados no Post (Enquetes, NPS, Cursos, Indicação, Iframes ou content_blocks) */}
        {((Array.isArray(post.content_blocks) && post.content_blocks.length > 0) ||
          (Array.isArray(post.blocks) && post.blocks.length > 0)) && (
          <div className="mt-3 space-y-3">
            {(
              (post.content_blocks && post.content_blocks.length > 0
                ? post.content_blocks
                : post.blocks) as PostBlockItem[]
            ).map((block: PostBlockItem) => (
              <InteractiveBlockRenderer
                key={block.id}
                block={block}
                onRequireAuth={() => {
                  if (onActionAttempt) {
                    onActionAttempt('interagir com este bloco', 'comunidade')
                  } else {
                    setGuestActionText('interagir com este bloco')
                    setGuestModalOpen(true)
                  }
                }}
                isGuest={isVisitante}
              />
            ))}
          </div>
        )}

        {/* Card Especial de Certificado */}
        {post.post_type === 'certificate' && (
          <div className="mt-3 rounded-2xl border border-pink-200 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/10 p-4 dark:border-pink-900/40">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white shadow-sm">
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <h4 className="text-xs font-black text-foreground">
                    Certificado Oficial Concluído
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Trilha: {post.certificate_track || 'Geral'} · Código:{' '}
                    {post.certificate_code || 'Verificado'}
                  </p>
                </div>
              </div>
              {post.certificate_code && (
                <Link
                  to={`/verificar-certificado/${post.certificate_code}`}
                  className="rounded-full bg-gradient-to-r from-[#7C3AED] to-[#F472B6] px-3.5 py-1 text-xs font-black text-white shadow-xs"
                >
                  Ver Certificado →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Card Especial de Duelo de XP */}
        {post.post_type === 'duel' && (
          <div className="mt-3 rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-500/10 to-pink-500/10 p-3.5 dark:border-purple-900/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Swords className="h-5 w-5 text-[#F472B6]" />
                <span className="text-xs font-black text-foreground">
                  Duelo de XP na Comunidade
                </span>
              </div>
              <Link
                to="/comunidade/membros?aba=duelo"
                className="text-xs font-bold text-[#7C3AED] hover:underline"
              >
                Ver Duelo →
              </Link>
            </div>
          </div>
        )}

        {/* Card Especial de Playbook */}
        {post.post_type === 'playbook' && (
          <div className="mt-3 rounded-2xl border-2 border-violet-300 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-pink-500/10 p-4 dark:border-violet-800">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-md text-xl">
                  📖
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-foreground">
                      Playbook · Método MUDAR
                    </span>
                    {post.playbook_summary?.area && (
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        {post.playbook_summary.area}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-muted-foreground mt-0.5">
                    {post.playbook_summary?.course_name || 'Plano de Estudos & Ação Prática'}
                  </p>
                  {(post.playbook_summary?.completed_modules !== undefined ||
                    post.playbook_summary?.completed_lessons !== undefined) && (
                    <div className="flex items-center gap-2 text-[11px] text-violet-700 dark:text-violet-400 font-bold mt-1">
                      {post.playbook_summary?.completed_modules !== undefined && (
                        <span>
                          ✓ {post.playbook_summary.completed_modules}/
                          {post.playbook_summary.total_modules || 4} módulos
                        </span>
                      )}
                      {post.playbook_summary?.completed_lessons !== undefined && (
                        <span>
                          · {post.playbook_summary.completed_lessons}/
                          {post.playbook_summary.total_lessons || 0} aulas anotadas
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <Link
                to="/aluno/playbook"
                className="rounded-full bg-violet-600 hover:bg-violet-700 px-4 py-1.5 text-xs font-black text-white shadow-xs transition shrink-0"
              >
                Abrir Playbook →
              </Link>
            </div>
          </div>
        )}

        {/* Imagem do Post quando houver (Upload de arquivo PB ou URL externa / cover_image) */}
        {(post.image || post.cover_image) && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-violet-100/60 dark:border-white/5 bg-black/5 dark:bg-black/30">
            <img
              src={post.image ? fileUrl(post, post.image) : post.cover_image}
              alt="Imagem do post"
              className="max-h-[420px] sm:max-h-[500px] w-full object-cover sm:object-contain mx-auto"
              loading="lazy"
              decoding="async"
            />
          </div>
        )}
        {/* Barra de Ações Inferior Estilo Reddit */}
        <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-violet-100/80 pt-2.5 dark:border-white/5 text-xs text-muted-foreground">
          {/* Votação compacta no mobile (áreas de toque >= 44px) */}
          <div className="flex sm:hidden items-center rounded-full bg-violet-50/80 px-1.5 py-1 dark:bg-white/5 border border-violet-100/60 dark:border-white/10">
            <button
              type="button"
              onClick={() => handleVote('up')}
              aria-label="Votar positivo"
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-full',
                userVote === 'up' && 'text-orange-500',
              )}
            >
              <ArrowUp className="h-4 w-4 stroke-[2.5]" />
            </button>
            <span
              className={cn(
                'mx-0.5 font-black text-xs',
                userVote === 'up' && 'text-orange-500',
                userVote === 'down' && 'text-blue-500',
                !userVote && 'text-foreground',
              )}
            >
              {voteCount}
            </span>
            <button
              type="button"
              onClick={() => handleVote('down')}
              aria-label="Votar negativo"
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-full',
                userVote === 'down' && 'text-blue-500',
              )}
            >
              <ArrowDown className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>

          {/* Visualizações do post (Central Mirror ou Feed regular) formatadas em pt-BR */}
          {(isCentralMirror ? centralViews !== null : localViews >= 0) && (
            <div
              className="flex items-center gap-1 rounded-full px-2 py-1 text-muted-foreground font-semibold text-xs hover:text-foreground transition-colors"
              title={
                isCentralMirror
                  ? 'Visualizações da publicação oficial'
                  : `${localViews.toLocaleString('pt-BR')} visualizações neste post`
              }
            >
              <Eye className="h-3.5 w-3.5 text-muted-foreground/80" />
              <span>
                {(() => {
                  const count = isCentralMirror && centralViews !== null ? centralViews : localViews
                  if (count >= 1_000_000) {
                    return `${(count / 1_000_000).toFixed(1).replace('.', ',')} mi`
                  }
                  if (count >= 1_000) {
                    return `${(count / 1_000).toFixed(1).replace('.', ',')} mil`
                  }
                  return count.toLocaleString('pt-BR')
                })()}
              </span>
              <span className="hidden xs:inline">views</span>
            </div>
          )}

          {/* Botão de Comentários (respeita allow_comments do post) */}
          {allowComments && (
            <button
              type="button"
              onClick={toggleComments}
              aria-label="Ver comentários"
              className="flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-1 font-bold hover:bg-violet-50 dark:hover:bg-white/5 transition"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{post.comments_count || 0}</span>
              <span className="hidden xs:inline">comentários</span>
            </button>
          )}

          {/* Botão de Compartilhar com contador */}
          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-[44px] items-center gap-1.5 rounded-full px-2.5 py-1 font-bold hover:bg-violet-50 dark:hover:bg-white/5 transition"
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden xs:inline">Compartilhar</span>
            {Boolean(post.shares_count && post.shares_count > 0) && (
              <span className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[10px] font-extrabold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                {post.shares_count}
              </span>
            )}
          </button>

          {/* Botão Salvar direto na barra estilo Reddit */}
          <button
            type="button"
            onClick={handleToggleSave}
            className={cn(
              'flex min-h-[44px] items-center gap-1.5 rounded-full px-2.5 py-1 font-bold transition',
              isSaved
                ? 'text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-300'
                : 'hover:bg-violet-50 dark:hover:bg-white/5',
            )}
            title={isSaved ? 'Remover dos salvos' : 'Salvar post'}
          >
            <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
            <span className="hidden xs:inline">{isSaved ? 'Salvo' : 'Salvar'}</span>
          </button>

          {/* Atalhos rápidos diretos na barra inferior para Admin Master e autor */}
          {(isAdmin || (canEditPost && isCentralMirror)) && (
            <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={handleTriggerEdit}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-300 dark:hover:bg-violet-900/50 transition"
                title={isCentralMirror ? 'Editar na Central' : 'Editar post'}
              >
                <Edit3 className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {isCentralMirror ? 'Editar na Central' : 'Editar'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleTogglePin}
                disabled={isTogglingPin}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                  isPinned
                    ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'text-muted-foreground hover:bg-violet-50 dark:hover:bg-white/5',
                )}
                title={isPinned ? 'Desafixar do topo' : 'Fixar no topo'}
              >
                <Pin className="h-3 w-3" />
                <span className="hidden sm:inline">{isPinned ? 'Fixado' : 'Fixar'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(true)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-red-600 bg-red-50/70 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/40 transition"
                title="Excluir post"
              >
                <Trash2 className="h-3 w-3" />
                <span className="hidden sm:inline">Excluir</span>
              </button>
            </div>
          )}
        </div>

        {/* Sessão de Comentários Aberta */}
        {allowComments && commentsOpen && (
          <div className="mt-3.5 hidden sm:block space-y-3 rounded-2xl bg-violet-50/50 p-3 sm:p-4 dark:bg-black/20 border border-violet-100/60 dark:border-white/5">
            {loadingComments && (
              <div className="flex justify-center py-2">
                <LoaderCircle className="h-4 w-4 animate-spin text-[#7C3AED]" />
              </div>
            )}

            {/* Lista hierárquica (comentários raiz e respostas em 1 nível) */}
            {comments
              .filter((c) => !c.parent)
              .map((item) => {
                const replies = comments.filter((c) => c.parent === item.id)
                const isAuthor = user?.id && item.author === user.id
                const canModerateThis = isAdmin || isAuthor
                const isPending = item.status === 'pendente'

                return (
                  <div key={item.id} className="space-y-2">
                    <div className="flex gap-2.5">
                      {item.expand?.author?.id ? (
                        <Link
                          to={`/membro/${item.expand.author.id}`}
                          aria-label={`Perfil de ${item.expand.author.name || 'membro'}`}
                        >
                          <MemberAvatar user={item.expand.author} size="sm" />
                        </Link>
                      ) : (
                        <MemberAvatar user={item.expand?.author} size="sm" />
                      )}
                      <div className="flex-1 rounded-2xl bg-white p-3 text-xs shadow-2xs dark:bg-[#1E1B4B] border border-violet-100/50 dark:border-white/5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.expand?.author?.id ? (
                              <Link
                                to={`/membro/${item.expand.author.id}`}
                                className="font-black text-foreground hover:underline"
                              >
                                {item.expand?.author?.name || 'Membro'}
                              </Link>
                            ) : (
                              <strong className="font-black text-foreground">
                                {item.expand?.author?.name || 'Membro'}
                              </strong>
                            )}
                            {isPending && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Pendente
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {relativeTime(item.created)}
                          </span>
                        </div>
                        <p className="mt-1 text-foreground/90 whitespace-pre-wrap leading-relaxed">
                          {item.content}
                        </p>

                        {/* Ações do Comentário: Responder + Moderação Admin/Autor */}
                        <div className="mt-2 flex items-center justify-between pt-1 border-t border-violet-50 dark:border-white/5">
                          <button
                            type="button"
                            onClick={() => {
                              if (isVisitante) {
                                if (onActionAttempt) {
                                  onActionAttempt('responder ao comentário', 'comentar')
                                } else {
                                  setGuestActionText('responder ao comentário')
                                  setGuestModalOpen(true)
                                }
                                return
                              }
                              setReplyingTo(replyingTo?.id === item.id ? null : item)
                              setReplyText('')
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C3AED] hover:underline"
                          >
                            <MessageCircle className="h-3 w-3" />
                            {replyingTo?.id === item.id ? 'Cancelar resposta' : 'Responder'}
                          </button>

                          {canModerateThis && (
                            <div className="flex items-center gap-1">
                              {isAdmin && isPending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleModerateCommentAction(item.id, 'aprovado')}
                                    disabled={modifyingCommentId === item.id}
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 transition"
                                  >
                                    Aprovar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleModerateCommentAction(item.id, 'rejeitado')
                                    }
                                    disabled={modifyingCommentId === item.id}
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300 transition"
                                  >
                                    Rejeitar
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => requestDeleteComment(item.id, item.content)}
                                disabled={modifyingCommentId === item.id}
                                className="p-1 text-muted-foreground hover:text-red-600 rounded transition"
                                title="Excluir comentário (com confirmação)"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>{' '}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Formulário de Resposta (1 nível) */}
                    {replyingTo?.id === item.id && (
                      <div className="ml-8 sm:ml-10 flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`Respondendo a ${item.expand?.author?.name || 'membro'}...`}
                          maxLength={600}
                          autoFocus
                          className="flex-1 rounded-full border border-violet-200 bg-white px-3.5 py-1.5 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] dark:border-white/10 dark:bg-card"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleAddReply(item)
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={submittingReply || !replyText.trim()}
                          onClick={() => handleAddReply(item)}
                          className="rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white px-3 h-7 font-bold text-xs"
                        >
                          {submittingReply ? (
                            <LoaderCircle className="h-3 w-3 animate-spin" />
                          ) : (
                            'Enviar'
                          )}
                        </Button>
                      </div>
                    )}

                    {/* Respostas em 1 nível */}
                    {replies.length > 0 && (
                      <div className="ml-8 sm:ml-10 space-y-2 border-l-2 border-violet-200 dark:border-violet-900/60 pl-3 pt-1">
                        {replies.map((reply) => {
                          const isReplyAuthor = user?.id && reply.author === user.id
                          const canModerateReply = isAdmin || isReplyAuthor
                          const isReplyPending = reply.status === 'pendente'

                          return (
                            <div key={reply.id} className="flex gap-2">
                              {reply.expand?.author?.id ? (
                                <Link
                                  to={`/membro/${reply.expand.author.id}`}
                                  aria-label={`Perfil de ${reply.expand.author.name || 'membro'}`}
                                >
                                  <MemberAvatar user={reply.expand.author} size="sm" />
                                </Link>
                              ) : (
                                <MemberAvatar user={reply.expand?.author} size="sm" />
                              )}
                              <div className="flex-1 rounded-2xl bg-white/90 p-2.5 text-xs shadow-2xs dark:bg-[#1E1B4B]/80 border border-violet-100/40 dark:border-white/5">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    {reply.expand?.author?.id ? (
                                      <Link
                                        to={`/membro/${reply.expand.author.id}`}
                                        className="font-black text-foreground hover:underline"
                                      >
                                        {reply.expand?.author?.name || 'Membro'}
                                      </Link>
                                    ) : (
                                      <strong className="font-black text-foreground">
                                        {reply.expand?.author?.name || 'Membro'}
                                      </strong>
                                    )}
                                    {isReplyPending && (
                                      <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                        Pendente
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-muted-foreground">
                                    {relativeTime(reply.created)}
                                  </span>
                                </div>
                                <p className="mt-1 text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                  {reply.content}
                                </p>

                                {canModerateReply && (
                                  <div className="mt-1.5 flex items-center justify-end gap-1 pt-1 border-t border-violet-50 dark:border-white/5">
                                    {isAdmin && isReplyPending && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleModerateCommentAction(reply.id, 'aprovado')
                                          }
                                          disabled={modifyingCommentId === reply.id}
                                          className="rounded-full px-2 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 transition"
                                        >
                                          Aprovar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleModerateCommentAction(reply.id, 'rejeitado')
                                          }
                                          disabled={modifyingCommentId === reply.id}
                                          className="rounded-full px-2 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300 transition"
                                        >
                                          Rejeitar
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => requestDeleteComment(reply.id, reply.content)}
                                      disabled={modifyingCommentId === reply.id}
                                      className="p-0.5 text-muted-foreground hover:text-red-600 rounded transition"
                                      title="Excluir resposta (com confirmação)"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}

            {!loadingComments && comments.length === 0 && (
              <p className="text-center text-xs text-muted-foreground py-1">
                Seja a primeira pessoa a comentar neste post!
              </p>
            )}

            {/* Input de Novo Comentário Raiz */}
            <form onSubmit={handleAddComment} className="flex gap-2 pt-1">
              <input
                type="text"
                value={commentText}
                onChange={(e) => {
                  if (isVisitante) {
                    if (onActionAttempt) {
                      onActionAttempt('comentar nesta publicação', 'comentar')
                    } else {
                      setGuestModalOpen(true)
                    }
                    return
                  }
                  setCommentText(e.target.value)
                }}
                onFocus={() => {
                  if (isVisitante) {
                    if (onActionAttempt) {
                      onActionAttempt('comentar nesta publicação', 'comentar')
                    } else {
                      setGuestModalOpen(true)
                    }
                  }
                }}
                placeholder={
                  isVisitante
                    ? 'Crie sua conta grátis para comentar...'
                    : 'Adicionar um comentário amigável...'
                }
                maxLength={800}
                className="flex-1 rounded-full border border-violet-100 bg-white px-3.5 py-2 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] dark:border-white/10 dark:bg-card"
              />
              <Button
                type="submit"
                size="sm"
                disabled={submittingComment || (!isVisitante && !commentText.trim())}
                className="rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white px-3.5 h-8 font-bold text-xs"
              >
                {submittingComment ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : isVisitante ? (
                  'Entrar'
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Folha de comentários em overlay (mobile < 640px) — desktop mantém a sessão inline */}
      {allowComments && commentsOpen && (
        <div
          className="fixed inset-0 z-50 sm:hidden bg-black/50 backdrop-blur-[2px]"
          onClick={closeMobileSheet}
        >
          <div
            className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-background shadow-2xl dark:bg-[#1E1B4B]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-violet-100/80 px-4 py-3 dark:border-white/10">
              <span className="text-sm font-black text-foreground">Comentários</span>
              <button
                type="button"
                onClick={closeMobileSheet}
                aria-label="Fechar comentários"
                className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-violet-50 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
              {loadingComments && (
                <div className="flex justify-center py-2">
                  <LoaderCircle className="h-5 w-5 animate-spin text-[#7C3AED]" />
                </div>
              )}

              {!loadingComments && comments.length === 0 && (
                <p className="py-2 text-center text-xs text-muted-foreground">
                  Seja a primeira pessoa a comentar neste post!
                </p>
              )}

              {comments
                .filter((c) => !c.parent)
                .map((item) => {
                  const replies = comments.filter((c) => c.parent === item.id)
                  const isCommentAuthor = user?.id && item.author === user.id
                  const canModerateThis = isAdmin || isCommentAuthor
                  const isPending = item.status === 'pendente'

                  return (
                    <div key={item.id} className="space-y-2">
                      <div className="flex gap-2.5">
                        {item.expand?.author?.id ? (
                          <Link
                            to={`/membro/${item.expand.author.id}`}
                            aria-label={`Perfil de ${item.expand.author.name || 'membro'}`}
                          >
                            <MemberAvatar user={item.expand.author} size="sm" />
                          </Link>
                        ) : (
                          <MemberAvatar user={item.expand?.author} size="sm" />
                        )}
                        <div className="flex-1 rounded-2xl bg-white p-3 text-xs shadow-2xs dark:bg-[#1E1B4B] border border-violet-100/50 dark:border-white/5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item.expand?.author?.id ? (
                                <Link
                                  to={`/membro/${item.expand.author.id}`}
                                  className="font-black text-foreground hover:underline"
                                >
                                  {item.expand?.author?.name || 'Membro'}
                                </Link>
                              ) : (
                                <strong className="font-black text-foreground">
                                  {item.expand?.author?.name || 'Membro'}
                                </strong>
                              )}
                              {isPending && (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                  Pendente
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {relativeTime(item.created)}
                            </span>
                          </div>
                          <p className="mt-1 text-foreground/90 whitespace-pre-wrap leading-relaxed">
                            {item.content}
                          </p>

                          <div className="mt-1 flex items-center justify-between border-t border-violet-50 pt-1 dark:border-white/5">
                            <button
                              type="button"
                              onClick={() => {
                                if (isVisitante) {
                                  if (onActionAttempt) {
                                    onActionAttempt('responder ao comentário', 'comentar')
                                  } else {
                                    setGuestActionText('responder ao comentário')
                                    setGuestModalOpen(true)
                                  }
                                  return
                                }
                                setReplyingTo(replyingTo?.id === item.id ? null : item)
                                setReplyText('')
                              }}
                              className="inline-flex min-h-[44px] items-center gap-1 text-[11px] font-bold text-[#7C3AED] hover:underline"
                            >
                              <MessageCircle className="h-3 w-3" />
                              {replyingTo?.id === item.id ? 'Cancelar resposta' : 'Responder'}
                            </button>

                            {canModerateThis && (
                              <div className="flex items-center gap-1">
                                {isAdmin && isPending && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleModerateCommentAction(item.id, 'aprovado')
                                      }
                                      disabled={modifyingCommentId === item.id}
                                      className="rounded-full px-2 py-1 text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 transition"
                                    >
                                      Aprovar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleModerateCommentAction(item.id, 'rejeitado')
                                      }
                                      disabled={modifyingCommentId === item.id}
                                      className="rounded-full px-2 py-1 text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 transition"
                                    >
                                      Rejeitar
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => requestDeleteComment(item.id, item.content)}
                                  disabled={modifyingCommentId === item.id}
                                  className="flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-red-600 rounded transition"
                                  title="Excluir comentário (com confirmação)"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {replyingTo?.id === item.id && (
                        <div className="ml-8 flex gap-2 pt-1">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Respondendo a ${item.expand?.author?.name || 'membro'}...`}
                            maxLength={600}
                            autoFocus
                            className="flex-1 rounded-full border border-violet-200 bg-white px-3.5 py-1.5 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] dark:border-white/10 dark:bg-card"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={submittingReply || !replyText.trim()}
                            onClick={() => handleAddReply(item)}
                            className="h-11 rounded-full bg-[#7C3AED] px-4 text-xs font-bold text-white hover:bg-[#6D28D9]"
                          >
                            {submittingReply ? (
                              <LoaderCircle className="h-3 w-3 animate-spin" />
                            ) : (
                              'Enviar'
                            )}
                          </Button>
                        </div>
                      )}

                      {replies.length > 0 && (
                        <div className="ml-8 space-y-2 border-l-2 border-violet-200 pl-3 pt-1 dark:border-violet-900/60">
                          {replies.map((reply) => (
                            <div key={reply.id} className="flex gap-2">
                              {reply.expand?.author?.id ? (
                                <Link
                                  to={`/membro/${reply.expand.author.id}`}
                                  aria-label={`Perfil de ${reply.expand.author.name || 'membro'}`}
                                >
                                  <MemberAvatar user={reply.expand.author} size="sm" />
                                </Link>
                              ) : (
                                <MemberAvatar user={reply.expand?.author} size="sm" />
                              )}
                              <div className="flex-1 rounded-2xl bg-white/90 p-2.5 text-xs shadow-2xs dark:bg-[#1E1B4B]/80 border border-violet-100/40 dark:border-white/5">
                                <div className="flex items-center justify-between gap-2">
                                  {reply.expand?.author?.id ? (
                                    <Link
                                      to={`/membro/${reply.expand.author.id}`}
                                      className="font-black text-foreground hover:underline"
                                    >
                                      {reply.expand?.author?.name || 'Membro'}
                                    </Link>
                                  ) : (
                                    <strong className="font-black text-foreground">
                                      {reply.expand?.author?.name || 'Membro'}
                                    </strong>
                                  )}
                                  <span className="text-[10px] text-muted-foreground">
                                    {relativeTime(reply.created)}
                                  </span>
                                </div>
                                <p className="mt-1 text-foreground/90 whitespace-pre-wrap leading-relaxed">
                                  {reply.content}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}

              {/* Input de novo comentário (raiz) */}
              <form onSubmit={handleAddComment} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => {
                    if (isVisitante) {
                      if (onActionAttempt) {
                        onActionAttempt('comentar nesta publicação', 'comentar')
                      } else {
                        setGuestModalOpen(true)
                      }
                      return
                    }
                    setCommentText(e.target.value)
                  }}
                  onFocus={() => {
                    if (isVisitante) {
                      if (onActionAttempt) {
                        onActionAttempt('comentar nesta publicação', 'comentar')
                      } else {
                        setGuestModalOpen(true)
                      }
                    }
                  }}
                  placeholder={
                    isVisitante
                      ? 'Crie sua conta grátis para comentar...'
                      : 'Adicionar um comentário amigável...'
                  }
                  maxLength={800}
                  className="flex-1 rounded-full border border-violet-100 bg-white px-3.5 py-2 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#7C3AED] dark:border-white/10 dark:bg-card"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingComment || (!isVisitante && !commentText.trim())}
                  className="h-11 rounded-full bg-[#7C3AED] px-4 text-xs font-bold text-white hover:bg-[#6D28D9]"
                >
                  {submittingComment ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : isVisitante ? (
                    'Entrar'
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}

      <GuestAuthDialog
        open={guestModalOpen}
        onOpenChange={setGuestModalOpen}
        feature="comentar"
        customTitle="Crie sua conta grátis para participar"
        customDescription={`Para ${guestActionText}, votar e participar das conversas da Comunidade MudarCurso, crie sua conta gratuita em poucos segundos.`}
        actionLabel={guestActionText}
      />

      {/* Confirmação de Exclusão de Comentário (Admin Master / Autor) */}
      <AlertDialog
        open={Boolean(commentToDelete)}
        onOpenChange={(open) => !open && setCommentToDelete(null)}
      >
        <AlertDialogContent className="rounded-3xl max-w-md p-6">
          <AlertDialogHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400 mb-2">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <AlertDialogTitle className="text-lg font-black text-foreground">
              Excluir comentário?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Tem certeza que deseja excluir permanentemente este comentário? Ele será removido do
              banco de dados e do feed. Não será possível desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2 sm:gap-2">
            <AlertDialogCancel
              disabled={isDeletingComment}
              className="rounded-full text-xs font-bold"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleConfirmDeleteComment()
              }}
              disabled={isDeletingComment}
              className="rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-black"
            >
              {isDeletingComment ? (
                <>
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Excluindo...
                </>
              ) : (
                'Sim, excluir comentário'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de Denúncia de Post estilo Reddit */}
      <AlertDialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-white/10 max-w-md">
          <AlertDialogHeader>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <Flag className="h-4 w-4" />
              </span>
              <div>
                <AlertDialogTitle className="text-base font-black">
                  Denunciar publicação
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs">
                  Sua denúncia é anônima e ajuda a manter a comunidade segura.
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <div className="space-y-2 py-2">
            <p className="text-xs font-bold text-foreground">Motivo da denúncia:</p>
            <div className="space-y-1.5">
              {[
                'Spam ou conteúdo comercial enganoso',
                'Conteúdo ofensivo, assédio ou ódio',
                'Desinformação ou plágio',
                'Outro motivo relevante',
              ].map((reason) => (
                <label
                  key={reason}
                  className="flex items-center gap-2 rounded-xl p-2 text-xs hover:bg-violet-50 dark:hover:bg-white/5 cursor-pointer font-medium text-foreground"
                >
                  <input
                    type="radio"
                    name="report-reason"
                    checked={reportReason === reason}
                    onChange={() => setReportReason(reason)}
                    className="accent-violet-600"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl text-xs font-bold">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmReport}
              disabled={!reportReason}
              className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
            >
              Enviar denúncia
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de Exclusão (Admin Master ou Autor) */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="rounded-3xl max-w-md p-6">
          <AlertDialogHeader>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400 mb-2">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <AlertDialogTitle className="text-lg font-black text-foreground">
              Excluir publicação?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Tem certeza que deseja excluir esta publicação? O post
              {post.title ? ` “${post.title}”` : ''} será apagado do banco de dados com todos os
              seus comentários e curtidas. Não dá para desfazer esta ação.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2 sm:gap-2">
            <AlertDialogCancel disabled={isDeleting} className="rounded-full text-xs font-bold">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleDeleteConfirm()
              }}
              disabled={isDeleting}
              className="rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-black"
            >
              {isDeleting ? (
                <>
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Excluindo...
                </>
              ) : (
                'Sim, excluir post'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Checkout do Curso Divulgado (Asaas — estado honesto quando não configurado) */}
      <CentralProductCheckoutModal
        open={checkoutOpen && !!promotedCourse}
        onOpenChange={setCheckoutOpen}
        postId={post.id}
        product={
          promotedCourse
            ? {
                title: promotedCourse.title,
                description: promotedCourse.description,
                price: promotedCourse.price ?? 0,
                imageUrl: promotedCourse.course_cover
                  ? fileUrl(promotedCourse as unknown as RecordModel, promotedCourse.course_cover)
                  : undefined,
                courseSlug: promotedCourse.slug,
                postId: post.id,
              }
            : null
        }
      />

      {/* Modal de Compartilhamento no Feed */}
      <FeedShareModal
        open={shareModalOpen}
        onOpenChange={setShareModalOpen}
        post={post}
        onShared={(postId, newCount) => {
          onChange({ ...post, shares_count: newCount })
        }}
      />
    </article>
  )
}

export const RedditPostCard = memo(RedditPostCardComponent)
