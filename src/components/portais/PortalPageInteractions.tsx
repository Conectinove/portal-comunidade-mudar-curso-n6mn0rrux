import { useCallback, useEffect, useMemo, useState } from 'react'
import { Heart, MessageCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  type PageComment,
  addPageComment,
  deletePageComment,
  getPageInteractions,
  listPageComments,
  togglePageLike,
} from '@/services/portalPageInteractionsService'

interface Props {
  pageId: string
  accentColor: string
  isLoggedIn: boolean
  currentUserId?: string
}

const formatDateTime = (iso: string): string => {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

/**
 * Bloco de curtidas + comentários da página pública /minha-pagina/:slug.
 * Contagens reais (coleções page_likes/page_comments, hook recalcula os
 * contadores na página). Sem login: lista, mas os botões pedem login.
 */
export const PortalPageInteractions: React.FC<Props> = ({
  pageId,
  accentColor,
  isLoggedIn,
  currentUserId,
}) => {
  const [likes, setLikes] = useState(0)
  const [liked, setLiked] = useState(false)
  const [comments, setComments] = useState<PageComment[]>([])
  const [commentsTotal, setCommentsTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [likeBusy, setLikeBusy] = useState(false)
  const [body, setBody] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [interactions, list] = await Promise.all([
        getPageInteractions(pageId),
        listPageComments(pageId),
      ])
      setLikes(interactions.likes)
      setLiked(interactions.liked)
      setComments(list)
      setCommentsTotal(interactions.comments)
    } catch {
      // silencioso — estado vazio
    } finally {
      setLoading(false)
    }
  }, [pageId])

  useEffect(() => {
    load()
  }, [load])

  const onToggleLike = useCallback(async () => {
    if (!isLoggedIn) {
      toast({
        title: 'Faça login para curtir',
        description: 'Entre com sua conta para curtir esta página.',
      })
      return
    }
    if (likeBusy) return
    setLikeBusy(true)
    try {
      const res = await togglePageLike(pageId, liked)
      setLiked(res.liked)
      if (res.likes > 0 || !res.liked) setLikes(res.likes)
      else setLikes((v) => Math.max(0, v + 1))
    } catch {
      toast({ title: 'Não foi possível registrar a curtida', variant: 'destructive' })
    } finally {
      setLikeBusy(false)
    }
  }, [isLoggedIn, likeBusy, liked, pageId])

  const onSubmitComment = useCallback(async () => {
    if (!isLoggedIn) {
      toast({
        title: 'Faça login para comentar',
        description: 'Entre com sua conta para participar.',
      })
      return
    }
    const text = body.trim()
    if (!text) return
    setSending(true)
    try {
      await addPageComment(pageId, text)
      setBody('')
      const [interactions, list] = await Promise.all([
        getPageInteractions(pageId),
        listPageComments(pageId),
      ])
      setComments(list)
      setCommentsTotal(interactions.comments)
      toast({ title: 'Comentário publicado!' })
    } catch {
      toast({ title: 'Não foi possível publicar o comentário', variant: 'destructive' })
    } finally {
      setSending(false)
    }
  }, [body, isLoggedIn, pageId])

  const commentsCountLabel = useMemo(
    () => Math.max(commentsTotal, comments.length),
    [commentsTotal, comments.length],
  )

  return (
    <section
      aria-label="Curtidas e comentários"
      className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800"
    >
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={liked}
          aria-label={liked ? 'Remover curtida' : 'Curtir página'}
          disabled={likeBusy}
          onClick={onToggleLike}
          className={cn(
            'gap-2',
            liked &&
              'border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400',
          )}
        >
          {likeBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Heart className={cn('h-4 w-4', liked && 'fill-current')} aria-hidden="true" />
          )}
          {likes > 0 ? likes : 'Curtir'}
        </Button>
        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>
            {commentsCountLabel === 1 ? '1 comentário' : `${commentsCountLabel} comentários`}
          </span>
        </div>
      </div>

      {/* Formulário de comentário */}
      {isLoggedIn ? (
        <form
          className="mt-5 space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmitComment()
          }}
        >
          <label htmlFor="portal-page-comment" className="sr-only">
            Escreva seu comentário
          </label>
          <Textarea
            id="portal-page-comment"
            value={body}
            maxLength={2000}
            rows={3}
            placeholder="Escreva um comentário…"
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={sending || !body.trim()}
              style={{ backgroundColor: accentColor }}
            >
              {sending ? 'Enviando…' : 'Comentar'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          Entre com sua conta para curtir e comentar.
        </p>
      )}

      {/* Lista de comentários */}
      {loading ? (
        <p className="mt-6 text-sm text-zinc-500">Carregando comentários…</p>
      ) : comments.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Nenhum comentário ainda. Seja o primeiro!
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {comments.map((c) => (
            <li key={c.id} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {c.user_name}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatDateTime(c.created)}
                  </p>
                </div>
                {currentUserId && c.user === currentUserId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Excluir comentário de ${c.user_name}`}
                    className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700"
                    onClick={async () => {
                      try {
                        await deletePageComment(c.id)
                        setComments((prev) => prev.filter((x) => x.id !== c.id))
                        setCommentsTotal((v) => Math.max(0, v - 1))
                      } catch {
                        toast({
                          title: 'Não foi possível excluir o comentário',
                          variant: 'destructive',
                        })
                      }
                    }}
                  >
                    Excluir
                  </Button>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default PortalPageInteractions
