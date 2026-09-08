import { useEffect, useState, type FormEvent } from 'react'
import { Heart, ImagePlus, LoaderCircle, MessageCircle, Send, X } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { cn } from '@/lib/utils'
import { addComment, createPost, fileUrl, listComments, togglePostLike } from '@/services/community'
import type { CommentRecord, PostRecord } from '@/types/community'
import { MemberAvatar, Surface } from './CommunityUI'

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
}: {
  onCreated: (post: PostRecord) => void
  autofocus?: boolean
}) {
  const { user } = useAuth()
  const [content, setContent] = useState('')
  const [image, setImage] = useState<File | undefined>()
  const [preview, setPreview] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const chooseImage = (file?: File) => {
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
            <img src={preview} alt="Prévia da imagem" className="max-h-72 w-full object-cover" />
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
        <div className="ml-0 mt-4 flex items-center justify-between sm:ml-[52px]">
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
  isNew = false,
  id,
}: {
  post: PostRecord
  onChange: (post: PostRecord) => void
  isNew?: boolean
  id?: string
}) {
  const author = post.expand?.author
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [comment, setComment] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)
  const [sendingComment, setSendingComment] = useState(false)
  const [liking, setLiking] = useState(false)

  const handleLike = async () => {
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
    if (!comment.trim()) return
    setSendingComment(true)
    try {
      const saved = await addComment(post.id, comment.trim())
      setComments((items) => [...items, saved])
      setComment('')
      onChange({ ...post, comments_count: (post.comments_count || 0) + 1 })
      toast.success('Comentário publicado!')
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
      <header className="flex items-center gap-3">
        <MemberAvatar user={author} />
        <div>
          <strong className="block text-sm font-black">
            {author?.name || 'Membro da comunidade'}
          </strong>
          <span className="text-[11px] font-bold text-muted-foreground">
            {relativeTime(post.created)}
          </span>
        </div>
      </header>
      <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">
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
        </div>
      )}
    </Surface>
  )
}
