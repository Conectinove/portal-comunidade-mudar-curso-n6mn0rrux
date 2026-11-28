import { useEffect, useState } from 'react'
import { MessageCircle, LogIn, Send } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { addComment, listComments } from '@/services/community'
import type { CommentRecord } from '@/types/community'

/**
 * Comentários de posts da Central no Feed — via serviços canônicos
 * listComments/addComment (coleção post_comments com fallback para a legada
 * comments, campo author, moderação, XP e badges). Thread simples por post:
 * lista + input, novo comentário aparece sem recarregar.
 * Gate: só autenticados comentam; visitante vê CTA para logar.
 */

function authorName(c: CommentRecord): string {
  const u = c.expand?.author
  if (u) return u.name || (u as unknown as { username?: string }).username || 'Membro'
  return 'Membro'
}

function formatCommentDate(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(d)
}

export function CentralPostComments({ postId }: { postId: string }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [count, setCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  // Carrega a contagem de comentários de cada card (leve: 1 por página)
  useEffect(() => {
    let cancelled = false
    listComments(postId)
      .then((list) => {
        if (!cancelled) setCount(list.length)
      })
      .catch(() => {
        if (!cancelled) setCount(0)
      })
    return () => {
      cancelled = true
    }
  }, [postId])

  async function loadComments() {
    setLoading(true)
    try {
      const list = await listComments(postId)
      setComments(list)
      setCount(list.length)
    } catch {
      setComments([])
      setCount(0)
    } finally {
      setLoading(false)
    }
  }

  async function toggleOpen() {
    const next = !open
    setOpen(next)
    if (next && comments.length === 0) {
      await loadComments()
    }
  }

  async function submit() {
    const content = draft.trim()
    if (!content || !user) return
    setSending(true)
    try {
      const { comment } = await addComment(postId, content)
      // Aparece na hora, sem recarregar
      setComments((prev) => [...prev, comment])
      setCount((prev) => (prev ?? 0) + 1)
      setDraft('')
      toast({ title: 'Comentário publicado' })
    } catch (err) {
      console.warn('Erro ao comentar no post da Central:', err)
      toast({
        title: 'Não foi possível comentar',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="border-t pt-2.5">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        className="inline-flex min-h-[44px] w-full items-center gap-1.5 rounded-full px-2 text-xs font-bold text-muted-foreground transition hover:text-violet-600 dark:hover:text-violet-300 sm:w-auto sm:min-h-0 sm:py-1"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        {count ? `${count} ${count === 1 ? 'comentário' : 'comentários'}` : 'Comentar'}
      </button>

      {open && (
        <div className="mt-2 space-y-3">
          {loading ? (
            <p className="text-xs text-muted-foreground">Carregando comentários…</p>
          ) : comments.length > 0 ? (
            <ul className="space-y-2.5" aria-label={`Comentários do post ${postId}`}>
              {comments.map((c) => (
                <li key={c.id} className="rounded-2xl bg-muted/40 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-black">{authorName(c)}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {formatCommentDate(c.created)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed">{c.content}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">
              Nenhum comentário ainda. Seja a primeira pessoa a comentar!
            </p>
          )}

          {user ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
            >
              <label htmlFor={`comment-input-${postId}`} className="sr-only">
                Escreva seu comentário
              </label>
              <Textarea
                id={`comment-input-${postId}`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Escreva seu comentário…"
                rows={2}
                maxLength={2000}
                className="min-h-[44px] text-xs"
              />
              <Button
                type="submit"
                size="sm"
                disabled={sending || !draft.trim()}
                className="min-h-[44px] w-full rounded-full px-4 text-xs font-bold sm:w-auto"
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                {sending ? 'Enviando…' : 'Publicar comentário'}
              </Button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-violet-200/80 bg-violet-500/5 p-3 dark:border-violet-900/60">
              <p className="text-xs text-muted-foreground">
                Entre na sua conta para comentar neste post.
              </p>
              <Button
                asChild
                size="sm"
                className="min-h-[44px] shrink-0 rounded-full px-4 text-xs font-bold"
              >
                <a href="/login">
                  <LogIn className="mr-1.5 h-3.5 w-3.5" />
                  Entrar
                </a>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CentralPostComments
