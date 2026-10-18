import { useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  EyeOff,
  ExternalLink,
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
  Sparkles,
  Swords,
  Trash2,
  Trophy,
} from 'lucide-react'
import { Link } from 'react-router-dom'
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
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { cn } from '@/lib/utils'
import {
  addComment,
  deletePostAdmin,
  fileUrl,
  listComments,
  pinPost,
  togglePostLike,
} from '@/services/community'
import type { CommentRecord, PostRecord, PostBlockItem } from '@/types/community'
import { InteractiveBlockRenderer } from '@/components/community/InteractiveBlockRenderer'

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
  onChange: (updated: PostRecord) => void
  onDelete?: (postId: string) => void
  onEdit?: (post: PostRecord) => void
  onActionAttempt?: (
    actionText: string,
    feature?: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral',
  ) => boolean
  isJoined?: boolean
  onToggleJoin?: () => void
}

export function RedditPostCard({
  post,
  compact = false,
  onChange,
  onDelete,
  onEdit,
  onActionAttempt,
  isJoined = false,
  onToggleJoin,
}: RedditPostCardProps) {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isVisitante = !user || perms.role === 'visitante'
  const isAdmin = perms.isAdminMaster
  const author = post.expand?.author

  // Votação vertical
  const [userVote, setUserVote] = useState<'up' | 'down' | null>(post.liked ? 'up' : null)
  const [voteCount, setVoteCount] = useState<number>(post.likes_count || 0)
  const [voting, setVoting] = useState(false)

  // Comentários
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [commentText, setCommentText] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)

  // Compartilhar
  const [copied, setCopied] = useState(false)

  // Modal para visitante
  const [guestModalOpen, setGuestModalOpen] = useState(false)
  const [guestActionText, setGuestActionText] = useState('participar do feed')

  // Ações de Admin Master
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isTogglingPin, setIsTogglingPin] = useState(false)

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

  const toggleComments = async () => {
    const next = !commentsOpen
    setCommentsOpen(next)
    if (next && comments.length === 0) {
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
  }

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
      const saved = await addComment(post.id, commentText.trim())
      setComments((prev) => [...prev, saved])
      setCommentText('')
      onChange({ ...post, comments_count: (post.comments_count || 0) + 1 })
      toast.success('Comentário publicado!')
    } catch {
      toast.error('Não foi possível enviar o comentário.')
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleShare = () => {
    const postUrl = `${window.location.origin}/comunidade/feed?post=${post.id}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(postUrl)
      setCopied(true)
      toast.success('Link do post copiado para a área de transferência! 🔗')
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleTogglePin = async () => {
    if (!isAdmin || isTogglingPin) return
    setIsTogglingPin(true)
    const nextPin = !post.pin_to_top
    try {
      const updated = await pinPost(post.id, nextPin)
      onChange({ ...post, pin_to_top: nextPin })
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

  const displayTitle =
    post.title || (post.content.length > 80 ? post.content.slice(0, 77) + '...' : post.content)
  const displayBody = post.title ? post.content : ''
  const isPinned = Boolean(post.pin_to_top)
  const isHidden = Boolean(post.hidden)

  return (
    <article
      id={`post-${post.id}`}
      className={cn(
        'group relative flex overflow-hidden rounded-2xl border bg-white shadow-xs transition-all duration-200 hover:border-violet-300 dark:bg-[#1E1B4B] dark:hover:border-violet-600/60',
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

      {/* Coluna Lateral de Votação Estilo Reddit (Desktop / Tablet) */}
      <div className="hidden sm:flex w-11 shrink-0 flex-col items-center bg-violet-50/40 py-3 dark:bg-black/20 border-r border-violet-100/60 dark:border-white/5">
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
      <div className="flex-1 p-3.5 sm:p-4 min-w-0">
        {/* Cabeçalho do Post: Avatar + r/comunidade + Autor + Tempo + Botão "Unir-se" */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {/* Ícone da comunidade no post */}
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white font-black text-[11px] shadow-2xs"
              style={{
                backgroundColor: post.expand?.community?.theme_color || '#8b5cf6',
              }}
            >
              {post.expand?.community?.icon || 'MC'}
            </div>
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
              <span className="text-muted-foreground truncate max-w-[140px]">
                u/{author?.name?.toLowerCase().replace(/\s+/g, '_') || 'aluno'}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                {relativeTime(post.created)}
              </span>
              {isHidden && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  <EyeOff className="h-2.5 w-2.5" /> Oculto
                </span>
              )}
              {post.post_type === 'certificate' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                  <Sparkles className="h-2.5 w-2.5" /> Certificado
                </span>
              )}
              {post.post_type === 'duel' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[9px] font-black text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                  <Swords className="h-2.5 w-2.5" /> Duelo
                </span>
              )}
            </div>
          </div>

          {/* Grupo de Ações do Cabeçalho: Menu Admin Master + Botão "Unir-se" */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-violet-50 dark:hover:bg-white/10"
                    title="Ações de Admin Master"
                    aria-label="Ações de administrador"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 rounded-2xl shadow-xl">
                  <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                    <Shield className="h-3 w-3" /> Painel Admin Master
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      if (onEdit) {
                        onEdit(post)
                      }
                    }}
                    className="text-xs font-bold gap-2 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-violet-600" />
                    Editar publicação
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleTogglePin}
                    disabled={isTogglingPin}
                    className="text-xs font-bold gap-2 cursor-pointer"
                  >
                    {isPinned ? (
                      <>
                        <PinOff className="h-3.5 w-3.5 text-amber-500" />
                        Desafixar do topo
                      </>
                    ) : (
                      <>
                        <Pin className="h-3.5 w-3.5 text-violet-600" />
                        Fixar no topo
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 gap-2 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir publicação
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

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

        {/* Título do Post em negrito grande */}
        <h3 className="mt-2 text-base sm:text-lg font-black leading-snug text-foreground">
          {displayTitle}
        </h3>

        {/* Corpo de texto se houver */}
        {displayBody && (
          <p className="mt-1.5 whitespace-pre-wrap text-xs sm:text-sm text-foreground/80 leading-relaxed font-normal">
            {displayBody}
          </p>
        )}

        {/* Blocos Interativos Incorporados no Post (Enquetes, NPS, Cursos, Indicação, Iframes) */}
        {Array.isArray(post.blocks) && post.blocks.length > 0 && (
          <div className="mt-3 space-y-3">
            {post.blocks.map((block: PostBlockItem) => (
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
                  to={`/certificado/${post.certificate_code}`}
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

        {/* Imagem do Post quando houver (Upload de arquivo PB ou URL externa / cover_image) */}
        {(post.image || post.cover_image) && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-violet-100/60 dark:border-white/5 bg-black/5 dark:bg-black/30">
            <img
              src={post.image ? fileUrl(post, post.image) : post.cover_image}
              alt="Imagem do post"
              className="max-h-[500px] w-full object-contain mx-auto"
              loading="lazy"
            />
          </div>
        )}

        {/* Barra de Ações Inferior Estilo Reddit */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-violet-100/80 pt-2.5 dark:border-white/5 text-xs text-muted-foreground">
          {/* Votação compacta no mobile */}
          <div className="flex sm:hidden items-center rounded-full bg-violet-50/80 px-2 py-1 dark:bg-white/5 border border-violet-100/60 dark:border-white/10">
            <button
              type="button"
              onClick={() => handleVote('up')}
              className={cn('p-0.5 rounded', userVote === 'up' && 'text-orange-500')}
            >
              <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
            <span
              className={cn(
                'mx-1.5 font-black text-xs',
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
              className={cn('p-0.5 rounded', userVote === 'down' && 'text-blue-500')}
            >
              <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* Botão de Comentários */}
          <button
            type="button"
            onClick={toggleComments}
            className="flex items-center gap-1.5 rounded-full px-3 py-1 font-bold hover:bg-violet-50 dark:hover:bg-white/5 transition"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{post.comments_count || 0}</span>
            <span className="hidden xs:inline">comentários</span>
          </button>

          {/* Botão de Compartilhar */}
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 rounded-full px-3 py-1 font-bold hover:bg-violet-50 dark:hover:bg-white/5 transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-500" />
                <span className="text-emerald-500">Copiado</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>Compartilhar</span>
              </>
            )}
          </button>

          {/* Atalhos rápidos diretos na barra inferior para Admin Master */}
          {isAdmin && (
            <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (onEdit) onEdit(post)
                }}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-300 dark:hover:bg-violet-900/50 transition"
                title="Editar post"
              >
                <Edit3 className="h-3 w-3" />
                <span className="hidden sm:inline">Editar</span>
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
        {commentsOpen && (
          <div className="mt-3.5 space-y-3 rounded-2xl bg-violet-50/50 p-3 sm:p-4 dark:bg-black/20 border border-violet-100/60 dark:border-white/5">
            {loadingComments && (
              <div className="flex justify-center py-2">
                <LoaderCircle className="h-4 w-4 animate-spin text-[#7C3AED]" />
              </div>
            )}

            {comments.map((item) => (
              <div key={item.id} className="flex gap-2.5">
                <MemberAvatar user={item.expand?.author} size="sm" />
                <div className="flex-1 rounded-2xl bg-white p-2.5 text-xs shadow-2xs dark:bg-[#1E1B4B]">
                  <div className="flex items-center justify-between">
                    <strong className="font-black text-foreground">
                      {item.expand?.author?.name || 'Membro'}
                    </strong>
                    <span className="text-[10px] text-muted-foreground">
                      {relativeTime(item.created)}
                    </span>
                  </div>
                  <p className="mt-1 text-foreground/90 whitespace-pre-wrap">{item.content}</p>
                </div>
              </div>
            ))}

            {!loadingComments && comments.length === 0 && (
              <p className="text-center text-xs text-muted-foreground py-1">
                Seja a primeira pessoa a comentar neste post!
              </p>
            )}

            {/* Input de Novo Comentário */}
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

      <GuestAuthDialog
        open={guestModalOpen}
        onOpenChange={setGuestModalOpen}
        feature="comentar"
        customTitle="Crie sua conta grátis para participar"
        customDescription={`Para ${guestActionText}, votar e participar das conversas da Comunidade MudarCurso, crie sua conta gratuita em poucos segundos.`}
        actionLabel={guestActionText}
      />

      {/* Confirmação de Exclusão (Admin Master) */}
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
    </article>
  )
}
