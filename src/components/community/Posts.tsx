import { useEffect, useState, type FormEvent } from 'react'
import {
  Award,
  CheckCircle2,
  Edit3,
  ExternalLink,
  GraduationCap,
  Heart,
  ImagePlus,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { EditPostModal } from '@/components/community/EditPostModal'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { getUserPermissions } from '@/lib/roles'
import { generateImage } from '@/lib/proceduralImageGenerator'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { addComment, createPost, fileUrl, listComments, togglePostLike } from '@/services/community'
import { notifyPostLiked, notifyPostCommented } from '@/services/feedNotificationService'
import type { CommentRecord, PostRecord } from '@/types/community'
import { MemberAvatar, Surface } from './CommunityUI'
import { GuestAuthDialog } from './GuestAuthDialog'

function relativeTime(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime())
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  return `há ${days} d`
}

export function PostComposer({
  onCreated,
  autofocus = false,
  onActionAttempt,
}: {
  onCreated: (post: PostRecord) => void
  autofocus?: boolean
  onActionAttempt?: (actionText: string) => boolean
}) {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isVisitante = perms.role === 'visitante'
  const [content, setContent] = useState('')
  const [image, setImage] = useState<File | undefined>()
  const [preview, setPreview] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [guestModalOpen, setGuestModalOpen] = useState(false)

  // Gera a imagem com IA procedural usando o texto do post como tema.
  const handleGenerateImage = async () => {
    if (isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('gerar imagem com IA')
      } else {
        setGuestModalOpen(true)
      }
      return
    }
    if (generating) return
    setGenerating(true)
    try {
      const theme =
        content.trim().split('\n')[0].slice(0, 80) || 'Novidades da Comunidade MudarCurso'
      const generated = await generateImage({ theme })
      setErrors((current) => ({ ...current, image: '' }))
      if (preview) URL.revokeObjectURL(preview)
      setImage(generated.file)
      setPreview(URL.createObjectURL(generated.file))
      toast.success(`Imagem gerada com IA! (${generated.emoji} tema: ${theme})`)
    } catch {
      toast.error('Não foi possível gerar a imagem agora. Tente novamente.')
    } finally {
      setGenerating(false)
    }
  }
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const chooseImage = (file?: File) => {
    if (isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('adicionar imagem')
      } else {
        setGuestModalOpen(true)
      }
      return
    }
    setErrors((current) => ({ ...current, image: '' }))
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setErrors((current) => ({ ...current, image: 'Use uma imagem JPG ou PNG.' }))
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((current) => ({ ...current, image: 'A imagem deve ter no máximo 2 MB.' }))
      return
    }
    if (preview) URL.revokeObjectURL(preview)
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('publicar no Feed')
      } else {
        setGuestModalOpen(true)
      }
      return
    }
    const nextErrors: Record<string, string> = {}
    if (!content.trim()) nextErrors.content = 'Escreva algo para compartilhar.'
    if (content.length > 2000)
      nextErrors.content = 'A publicação deve ter no máximo 2.000 caracteres.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    setPublishing(true)
    setErrors({})
    try {
      const post = await createPost(content.trim(), image)
      if (post.status === 'pendente') {
        toast.info('Publicação enviada para análise da moderação! ✨', {
          description: 'Ela será exibida no Feed assim que for aprovada.',
        })
      } else {
        onCreated({
          ...post,
          expand: { author: user || undefined },
          liked: false,
          comments_count: 0,
        })
        toast.success('Publicação compartilhada! ✨')

        // Disparo para CRM: novo post publicado pelo membro
        void pb
          .send('/backend/v1/crm/feed-event', {
            method: 'POST',
            body: {
              action_type: 'post_publicado',
              post_id: post.id,
              post_title: post.title || content.trim().slice(0, 60),
              email: user.email || '',
              nome: user.name || 'Membro do Feed',
              user_id: user.id,
              metadata: {
                content_length: content.trim().length,
              },
            },
          })
          .catch(() => {
            /* falha silenciosa */
          })
      }
      setContent('')
      setImage(undefined)
      if (preview) URL.revokeObjectURL(preview)
      setPreview('')
    } catch (error) {
      const fields = extractFieldErrors(error)
      setErrors(fields)
      if (Object.keys(fields).length === 0) toast.error('Não foi possível publicar agora.')
    } finally {
      setPublishing(false)
    }
  }

  if (!user || isVisitante) {
    return (
      <>
        <Surface className="p-4 sm:p-5 border-dashed border-violet-200 dark:border-violet-800/60 bg-gradient-to-r from-violet-50/50 via-white to-pink-50/30 dark:from-white/[.02] dark:to-white/[.01]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-xs">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Quer compartilhar sua jornada ou dúvida?
                </h3>
                <p className="text-xs text-muted-foreground">
                  Crie sua conta gratuita em poucos segundos para publicar no feed e acumular XP.
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => {
                if (onActionAttempt) {
                  onActionAttempt('publicar no Feed')
                } else {
                  setGuestModalOpen(true)
                }
              }}
              className="rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-black text-xs px-4 shadow-sm w-full sm:w-auto shrink-0"
            >
              Publicar no Feed
            </Button>
          </div>
        </Surface>

        {!onActionAttempt && (
          <GuestAuthDialog
            open={guestModalOpen}
            onOpenChange={setGuestModalOpen}
            feature="publicar"
            actionLabel="Compartilhe com a comunidade"
          />
        )}
      </>
    )
  }

  return (
    <Surface className="p-4 sm:p-5">
      <form onSubmit={submit}>
        <div className="flex gap-3">
          <MemberAvatar user={user} />
          <div className="min-w-0 flex-1">
            <Textarea
              autoFocus={autofocus}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Compartilhe algo com a comunidade… Use @nome para mencionar colegas!"
              className="min-h-[96px] resize-none rounded-2xl border-violet-100 bg-violet-50/40 dark:border-violet-900 dark:bg-white/[.025]"
            />
            <div className="mt-1 flex justify-between text-[10px]">
              <span className="field-error">{errors.content}</span>
              <span
                className={cn('text-muted-foreground', content.length > 1900 && 'text-red-500')}
              >
                {content.length}/2000
              </span>
            </div>
          </div>
        </div>
        {preview && (
          <div className="relative ml-0 mt-3 overflow-hidden rounded-2xl sm:ml-[52px]">
            <img
              src={preview}
              alt="Prévia da imagem"
              loading="lazy"
              className="max-h-72 w-full object-cover"
            />
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(preview)
                setPreview('')
                setImage(undefined)
              }}
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {errors.image && <p className="ml-0 mt-2 field-error sm:ml-[52px]">{errors.image}</p>}
        <div className="ml-0 mt-4 flex items-center justify-between gap-2 sm:ml-[52px]">
          <div className="flex flex-wrap items-center gap-1">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs font-extrabold text-violet-600 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-white/5">
              <ImagePlus className="h-4 w-4" />
              Adicionar imagem
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                onChange={(event) => chooseImage(event.target.files?.[0])}
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              disabled={generating}
              onClick={() => void handleGenerateImage()}
              className="h-9 rounded-full px-3 text-xs font-extrabold text-fuchsia-600 hover:bg-fuchsia-50 hover:text-fuchsia-700 dark:text-fuchsia-300 dark:hover:bg-white/5 gap-1.5"
              title="Gerar uma imagem de capa com IA a partir do tema do seu texto"
            >
              {generating ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              Gerar Imagem com IA
            </Button>
          </div>
          <Button type="submit" disabled={publishing} className="gradient-button px-5">
            {publishing ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Publicar
          </Button>
        </div>
      </form>
    </Surface>
  )
}

export function PostCard({
  post,
  onChange,
  onDelete,
  onDuplicate,
  isNew = false,
  id,
  onActionAttempt,
}: {
  post: PostRecord
  onChange: (post: PostRecord) => void
  onDelete?: (postId: string) => void
  onDuplicate?: (duplicated: PostRecord) => void
  isNew?: boolean
  id?: string
  onActionAttempt?: (actionText: string) => boolean
}) {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isVisitante = perms.role === 'visitante'
  const canEdit = Boolean(
    user?.id &&
    (post.author === user.id ||
      perms.isAdminMaster ||
      perms.isProfessor ||
      perms.canManageUsersAndRoles),
  )
  const author = post.expand?.author
  const [editOpen, setEditOpen] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [comment, setComment] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)
  const [sendingComment, setSendingComment] = useState(false)
  const [liking, setLiking] = useState(false)
  const [guestModalOpen, setGuestModalOpen] = useState(false)
  const [guestFeature, setGuestFeature] = useState<'curtir' | 'comentar'>('curtir')

  const handleLike = async () => {
    if (isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('curtir a publicação')
      } else {
        setGuestFeature('curtir')
        setGuestModalOpen(true)
      }
      return
    }
    if (liking) return
    setLiking(true)
    const previous = post
    const optimisticLiked = !post.liked
    onChange({
      ...post,
      liked: optimisticLiked,
      likes_count: Math.max(0, post.likes_count + (optimisticLiked ? 1 : -1)),
    })
    try {
      await togglePostLike(post.id, Boolean(post.liked))
      if (!previous.liked) {
        void notifyPostLiked({
          postId: post.id,
          actorName: user?.name || 'Um membro',
          postTitle: post.title,
          targetAuthorId: post.author,
        })

        // Se usuário interagiu, notifica o CRM via hook de backend (engajamento de memória quente)
        void pb
          .send('/backend/v1/crm/feed-event', {
            method: 'POST',
            body: {
              action_type: 'engajamento_reativacao',
              post_id: post.id,
              post_title: post.title,
              email: user?.email || '',
              nome: user?.name || 'Membro do Feed',
              user_id: user?.id || '',
            },
          })
          .catch(() => {
            /* falha silenciosa */
          })

        // Gatilho: Post viralizado se ultrapassar limiar de engajamento (ex.: >= 25 curtidas)
        const nextLikes = (post.likes_count || 0) + 1
        if (nextLikes >= 25) {
          void pb
            .send('/backend/v1/crm/feed-event', {
              method: 'POST',
              body: {
                action_type: 'post_viral',
                post_id: post.id,
                post_title: post.title,
                email: author?.email || '',
                nome: author?.name || 'Autor do Post',
                user_id: post.author,
                metadata: {
                  likes: nextLikes,
                  threshold: 25,
                },
              },
            })
            .catch(() => {
              /* falha silenciosa */
            })
        }
      }
      if (!previous.liked && post.post_type === 'certificate') {
        toast.success('Parabéns enviados com sucesso!')
        // Se comentários estiverem abertos, recarrega para exibir os parabéns automáticos
        if (commentsOpen) {
          try {
            setComments(await listComments(post.id))
          } catch {
            /* intentionally ignored */
          }
        }
      }
    } catch {
      onChange(previous)
      toast.error('Não foi possível atualizar a curtida.')
    } finally {
      setLiking(false)
    }
  }

  const toggleComments = async () => {
    const next = !commentsOpen
    setCommentsOpen(next)
    if (next && comments.length === 0) {
      setLoadingComments(true)
      try {
        setComments(await listComments(post.id))
      } catch {
        toast.error('Não foi possível carregar os comentários.')
      } finally {
        setLoadingComments(false)
      }
    }
  }

  const submitComment = async (event: FormEvent) => {
    event.preventDefault()
    if (isVisitante) {
      if (onActionAttempt) {
        onActionAttempt('comentar na publicação')
      } else {
        setGuestFeature('comentar')
        setGuestModalOpen(true)
      }
      return
    }
    if (!comment.trim()) return
    setSendingComment(true)
    try {
      const { comment: saved, isPending } = await addComment(post.id, comment.trim())
      if (isPending) {
        toast.success('Comentário enviado para moderação!')
      } else {
        setComments((items) => [...items, saved])
        onChange({ ...post, comments_count: (post.comments_count || 0) + 1 })
        toast.success('Comentário publicado!')
        void notifyPostCommented({
          postId: post.id,
          actorName: user?.name || 'Um membro',
          commentSnippet: comment.trim(),
          postTitle: post.title,
          targetAuthorId: post.author,
        })

        // Se o post tiver contexto de CTA ou conversão, dispara evento de comentário em post de CTA para o CRM
        const postAny = post as unknown as Record<string, unknown>
        const hasCtaContext = Boolean(
          post.lead_capture_enabled ||
          (Array.isArray(postAny.tags) &&
            postAny.tags.some(
              (t: unknown) => typeof t === 'string' && /cta|venda|matricula|curso|oferta/i.test(t),
            )) ||
          /matr[ií]cula|inscri[çc]|desconto|cupom|garanta|clique/i.test(post.content || ''),
        )

        void pb
          .send('/backend/v1/crm/feed-event', {
            method: 'POST',
            body: {
              action_type: hasCtaContext ? 'comentario_cta' : 'engajamento_reativacao',
              post_id: post.id,
              post_title: post.title,
              email: user?.email || '',
              nome: user?.name || 'Membro do Feed',
              user_id: user?.id || '',
              metadata: {
                comment_snippet: comment.trim().slice(0, 100),
                is_cta: hasCtaContext,
              },
            },
          })
          .catch(() => {
            /* falha silenciosa */
          })
      }
      setComment('')
    } catch {
      toast.error('Não foi possível comentar.')
    } finally {
      setSendingComment(false)
    }
  }

  return (
    <Surface
      id={id || `post-${post.id}`}
      as="article"
      className={cn(
        'overflow-hidden p-4 sm:p-5 transition-all scroll-mt-24',
        isNew && 'animate-slide-in',
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MemberAvatar user={author} />
          <div>
            <div className="flex items-center gap-2">
              <strong className="block text-sm font-black">
                {author?.name || 'Membro da comunidade'}
              </strong>
              {post.post_type === 'certificate' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                  <Sparkles className="h-3 w-3" /> Certificado
                </span>
              )}
              {post.post_type === 'duel' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-100 to-pink-100 px-2.5 py-0.5 text-[10px] font-black text-purple-800 dark:bg-purple-950/60 dark:text-pink-300">
                  <Swords className="h-3 w-3 text-pink-600" /> Duelo de XP
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold text-muted-foreground">
              {relativeTime(post.created)}
            </span>
          </div>
        </div>

        {canEdit && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditOpen(true)}
              className="h-8 px-2.5 rounded-full text-xs font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-white/5 gap-1"
              title="Editar publicação (Layout, Conteúdo, Blocos, SEO, Canais)"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Editar Post</span>
            </Button>
          </div>
        )}
      </header>

      {/* Card comemorativo especial para post_type === 'certificate' */}
      {post.post_type === 'certificate' ? (
        <div className="mt-4 space-y-3">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed font-medium">
            {post.content.split(/(@[a-zA-Z0-9À-ÿ_.-]+)/g).map((part, index) => {
              if (part.startsWith('@')) {
                return (
                  <span
                    key={index}
                    className="font-black text-violet-600 hover:underline dark:text-violet-400"
                  >
                    {part}
                  </span>
                )
              }
              return part
            })}
          </p>

          <div className="relative overflow-hidden rounded-3xl border border-pink-200/80 bg-gradient-to-br from-violet-600/15 via-pink-500/10 to-amber-400/10 p-5 shadow-sm dark:border-pink-900/40">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                  <Award className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                      CONQUISTA ACADÊMICA
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.2 text-[9px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Oficial
                    </span>
                  </div>
                  <h4 className="text-base font-black text-foreground mt-0.5">
                    {post.certificate_track
                      ? `Trilha: ${post.certificate_track}`
                      : 'Certificado de Conclusão de Trilha'}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Emitido pela Comunidade MudarCurso · Metodologia Planner 360
                  </p>
                </div>
              </div>

              {post.certificate_code && (
                <div className="w-full sm:w-auto flex flex-col sm:items-end gap-1.5">
                  <span className="text-[10px] font-bold text-muted-foreground">
                    Código de Registro:
                  </span>
                  <Link
                    to={`/verificar-certificado/${post.certificate_code}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-4 py-1.5 text-xs font-black text-white shadow-sm transition hover:opacity-95 hover:shadow-md"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Validar Certificado
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : post.post_type === 'duel' ? (
        <div className="mt-4 space-y-3">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed font-medium">
            {post.content.split(/(@[a-zA-Z0-9À-ÿ_.-]+)/g).map((part, index) => {
              if (part.startsWith('@')) {
                return (
                  <span
                    key={index}
                    className="font-black text-violet-600 hover:underline dark:text-violet-400"
                  >
                    {part}
                  </span>
                )
              }
              return part
            })}
          </p>

          {/* Card Visual Especial de Duelo no Feed */}
          {(() => {
            const friend = post.expand?.duel_friend
            const duelData = post.duel_data
            const userXp = post.duel_user_xp ?? duelData?.user_weekly_xp ?? 0
            const friendXp = post.duel_friend_xp ?? duelData?.friend_weekly_xp ?? 0
            const friendName = friend?.name || duelData?.duel_friend_name || 'Amigo'
            const authorName = author?.name || duelData?.user_name || 'Desafiante'
            const diff = Math.abs(userXp - friendXp)
            const userLeading = userXp > friendXp
            const isTied = userXp === friendXp
            const totalXp = userXp + friendXp
            const userPercent = totalXp > 0 ? Math.round((userXp / totalXp) * 100) : 50
            const friendPercent = totalXp > 0 ? 100 - userPercent : 50

            return (
              <div className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-600/10 via-pink-500/10 to-amber-400/10 p-5 shadow-sm dark:border-violet-900/40">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-violet-100/80 pb-3 dark:border-violet-900/40">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                      <Swords className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                          CONFRONTO DIRETO DE XP
                        </span>
                      </div>
                      <h4 className="text-base font-black text-foreground">
                        ⚔️ Desafiei meu amigo!
                      </h4>
                    </div>
                  </div>

                  <Link
                    to="/comunidade/membros?aba=duelo"
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-3.5 py-1.5 text-xs font-black text-white shadow-xs transition hover:opacity-95"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    Ver Duelo Completo
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                {/* Participantes lado a lado */}
                <div className="grid grid-cols-2 gap-3 pt-3">
                  {/* Autor */}
                  <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-white/70 dark:bg-card/70 border border-violet-100 dark:border-violet-900/40 shadow-2xs">
                    <div className="relative">
                      <MemberAvatar user={author} size="md" />
                      {userLeading && (
                        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-pink-500 text-[10px] text-white shadow">
                          👑
                        </span>
                      )}
                    </div>
                    <strong className="mt-1.5 text-xs font-black text-foreground truncate max-w-[120px]">
                      {authorName}
                    </strong>
                    <span className="text-lg font-black text-violet-600 dark:text-violet-400 mt-1">
                      +{userXp} XP
                    </span>
                    <small className="text-[9px] font-bold text-muted-foreground uppercase">
                      {userLeading ? 'Liderando 🔥' : isTied ? 'Empatado' : 'Perseguindo'}
                    </small>
                  </div>

                  {/* Amigo desafiado */}
                  <div className="flex flex-col items-center text-center p-3 rounded-2xl bg-white/70 dark:bg-card/70 border border-violet-100 dark:border-violet-900/40 shadow-2xs">
                    <div className="relative">
                      <MemberAvatar user={friend} size="md" />
                      {!userLeading && !isTied && (
                        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-pink-500 text-[10px] text-white shadow">
                          👑
                        </span>
                      )}
                    </div>
                    <strong className="mt-1.5 text-xs font-black text-foreground truncate max-w-[120px]">
                      {friendName}
                    </strong>
                    <span className="text-lg font-black text-pink-600 dark:text-pink-400 mt-1">
                      +{friendXp} XP
                    </span>
                    <small className="text-[9px] font-bold text-muted-foreground uppercase">
                      {!userLeading && !isTied
                        ? 'Liderando 🔥'
                        : isTied
                          ? 'Empatado'
                          : 'Perseguindo'}
                    </small>
                  </div>
                </div>

                {/* Barra comparativa de progresso e diferença */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950 p-0.5">
                    <div
                      className="h-full rounded-l-full bg-gradient-to-r from-violet-600 to-purple-500"
                      style={{ width: `${userPercent}%` }}
                    />
                    <div
                      className="h-full rounded-r-full bg-gradient-to-r from-pink-400 to-pink-600"
                      style={{ width: `${friendPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-extrabold text-muted-foreground pt-1">
                    <span>
                      {authorName.split(' ')[0]}: {userPercent}%
                    </span>
                    <span className="text-foreground font-black text-violet-700 dark:text-violet-300">
                      {isTied
                        ? 'Empate exato!'
                        : `Diferença: ${diff} XP (${userLeading ? authorName.split(' ')[0] : friendName.split(' ')[0]} na frente)`}
                    </span>
                    <span>
                      {friendName.split(' ')[0]}: {friendPercent}%
                    </span>
                  </div>
                </div>
              </div>
            )
          })()}
        </div>
      ) : (
        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">
          {' '}
          {post.content.split(/(@[a-zA-Z0-9À-ÿ_.-]+)/g).map((part, index) => {
            if (part.startsWith('@')) {
              return (
                <span
                  key={index}
                  className="font-black text-violet-600 hover:underline dark:text-violet-400"
                >
                  {part}
                </span>
              )
            }
            return part
          })}
        </p>
      )}

      {post.image && (
        <img
          src={fileUrl(post, post.image)}
          alt="Imagem da publicação"
          className="mt-4 max-h-[520px] w-full rounded-2xl object-cover"
        />
      )}
      <div className="mt-4 flex items-center gap-2 border-t border-violet-100 pt-3 dark:border-violet-900">
        <button
          disabled={liking}
          onClick={() => void handleLike()}
          className={cn('post-action', post.liked && 'liked')}
        >
          <Heart className={cn(post.liked && 'fill-current')} />
          {post.likes_count || 0} Curtir
        </button>
        <button onClick={() => void toggleComments()} className="post-action">
          <MessageCircle />
          {post.comments_count || 0} Comentar
        </button>
      </div>
      {commentsOpen && (
        <div className="mt-3 space-y-3 rounded-2xl bg-violet-50/60 p-3 dark:bg-white/[.025]">
          {loadingComments && (
            <p className="text-center text-xs text-muted-foreground">Carregando comentários…</p>
          )}
          {comments.map((item) => (
            <div key={item.id} className="flex gap-2">
              <MemberAvatar user={item.expand?.author} size="sm" />
              <div className="rounded-2xl bg-white px-3 py-2 text-xs shadow-sm dark:bg-white/5">
                <strong className="block font-black">
                  {item.expand?.author?.name || 'Membro'}
                </strong>
                <p className="mt-0.5 leading-relaxed">
                  {item.content.split(/(@[a-zA-Z0-9À-ÿ_.-]+)/g).map((part, pIdx) => {
                    if (part.startsWith('@')) {
                      return (
                        <span
                          key={pIdx}
                          className="font-black text-violet-600 hover:underline dark:text-violet-400"
                        >
                          {part}
                        </span>
                      )
                    }
                    return part
                  })}
                </p>
              </div>
            </div>
          ))}
          {!loadingComments && comments.length === 0 && (
            <p className="py-2 text-center text-xs text-muted-foreground">
              Seja a primeira pessoa a comentar.
            </p>
          )}
          {!isVisitante ? (
            <form onSubmit={submitComment} className="flex gap-2">
              <input
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                maxLength={1000}
                placeholder="Escreva um comentário… use @nome para marcar alguém"
                className="h-10 min-w-0 flex-1 rounded-full border border-violet-100 bg-white px-4 text-xs outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-900 dark:bg-white/5"
              />
              <Button
                type="submit"
                size="icon"
                disabled={sendingComment || !comment.trim()}
                className="h-10 w-10 rounded-full bg-violet-600 hover:bg-violet-700"
              >
                {sendingComment ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-violet-200/70 bg-white/80 p-3 text-xs dark:bg-card/70 dark:border-violet-800/50">
              <span className="text-muted-foreground font-medium">
                Deseja responder a esta conversa?
              </span>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (onActionAttempt) {
                    onActionAttempt('comentar na publicação')
                  } else {
                    setGuestFeature('comentar')
                    setGuestModalOpen(true)
                  }
                }}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-3"
              >
                Entrar para comentar
              </Button>
            </div>
          )}
        </div>
      )}

      <GuestAuthDialog
        open={guestModalOpen}
        onOpenChange={setGuestModalOpen}
        feature={guestFeature}
      />

      {editOpen && (
        <EditPostModal
          open={editOpen}
          onOpenChange={setEditOpen}
          post={post}
          onPostUpdated={(updated) => {
            onChange(updated)
          }}
          onPostDeleted={(postId) => {
            if (onDelete) onDelete(postId)
          }}
          onPostDuplicated={(duplicated) => {
            if (onDuplicate) onDuplicate(duplicated)
          }}
        />
      )}
    </Surface>
  )
}
