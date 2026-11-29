// src/components/portais/PortalItemCommentsModal.tsx
// Comentários por registro (card) do hub de portais — coleção portal_comments.
// Padrão dos comentários da Central: author + conteúdo, expandido para exibição.
// Visitantes (não autenticados) veem a lista (se houver) e um CTA de login,
// sem disparar requisições que falhariam (regras da coleção exigem auth).
import React, { useEffect, useState, useCallback } from 'react'
import { Loader2, MessageSquare, Send, Trash2, LogIn } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import {
  type PortalCommentRecord,
  listPortalComments,
  createPortalComment,
  authorDisplayName,
} from '@/services/portalCommentsService'

interface PortalItemCommentsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  portalItemId: string
  portalItemTitle: string
  onCountChange?: (portalItemId: string, count: number) => void
}

export const PortalItemCommentsModal: React.FC<PortalItemCommentsModalProps> = ({
  open,
  onOpenChange,
  portalItemId,
  portalItemTitle,
  onCountChange,
}) => {
  const { user } = useAuth()
  const [comments, setComments] = useState<PortalCommentRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [isSending, setIsSending] = useState(false)

  const load = useCallback(async () => {
    if (!portalItemId || !open) return
    setIsLoading(true)
    try {
      const items = await listPortalComments(portalItemId)
      setComments(items)
      onCountChange?.(portalItemId, items.length)
    } catch (err) {
      console.warn('[PortalItemCommentsModal] Falha ao carregar comentários:', err)
      setComments([])
    } finally {
      setIsLoading(false)
    }
  }, [portalItemId, open, onCountChange])

  useEffect(() => {
    if (open && portalItemId && user) {
      load()
    } else if (open && portalItemId && !user) {
      // Visitante: não consulta a coleção (listRule exige autenticação).
      setComments([])
      setIsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, portalItemId, user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = newComment.trim()
    if (!content || !portalItemId) return
    setIsSending(true)
    try {
      await createPortalComment(portalItemId, content)
      setNewComment('')
      await load()
    } catch (err) {
      console.warn('[PortalItemCommentsModal] Falha ao enviar comentário:', err)
      alert('Não foi possível enviar o comentário. Tente novamente.')
    } finally {
      setIsSending(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await pb.collection('portal_comments').delete(id)
      await load()
    } catch (err) {
      console.warn('[PortalItemCommentsModal] Falha ao excluir comentário:', err)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80dvh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            Comentários · {portalItemTitle}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Comentários ficam vinculados a este registro e visíveis para usuários autenticados.
          </DialogDescription>
        </DialogHeader>

        {user ? (
          <>
            <div className="flex-1 overflow-y-auto -mx-2 px-2 space-y-3 py-2 min-h-[120px]">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-zinc-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Carregando comentários...
                </div>
              ) : comments.length === 0 ? (
                <div className="text-center py-8 space-y-1">
                  <MessageSquare className="w-7 h-7 mx-auto text-zinc-300 dark:text-zinc-600" />
                  <p className="text-sm font-bold text-zinc-600 dark:text-zinc-300">
                    Nenhum comentário ainda.
                  </p>
                  <p className="text-xs text-zinc-400">
                    Seja o primeiro a comentar neste registro.
                  </p>
                </div>
              ) : (
                comments.map((c) => {
                  const isMine = c.author === user.id
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/60 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-zinc-800 dark:text-zinc-100 truncate">
                          {authorDisplayName(c.expand?.author)}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] text-zinc-400">
                            {c.created ? new Date(c.created).toLocaleDateString('pt-BR') : ''}
                          </span>
                          {isMine && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label="Excluir comentário"
                              onClick={() => handleDelete(c.id)}
                              className="h-6 w-6 p-0 text-zinc-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-200 whitespace-pre-wrap break-words">
                        {c.content}
                      </p>
                    </div>
                  )
                })
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="pt-3 border-t border-zinc-200 dark:border-zinc-800"
            >
              <div className="flex items-center gap-2">
                <label htmlFor="portal-comment-input" className="sr-only">
                  Escreva seu comentário
                </label>
                <Input
                  id="portal-comment-input"
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Escreva seu comentário..."
                  maxLength={2000}
                  className="h-10 rounded-2xl text-sm"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!newComment.trim() || isSending}
                  aria-label="Enviar comentário"
                  className="h-10 w-10 p-0 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white shrink-0"
                >
                  {isSending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <p className="mt-2 text-[10px] text-zinc-400">
                {comments.length} comentário(s) neste registro
              </p>
            </form>
          </>
        ) : (
          // Visitante não autenticado: CTA de login.
          <div className="flex-1 flex flex-col items-center justify-center py-10 space-y-3 text-center">
            <span className="p-3 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
              <LogIn className="w-6 h-6" />
            </span>
            <p className="text-sm font-black text-zinc-800 dark:text-zinc-100">
              Entre para ver e escrever comentários
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">
              Os comentários deste registro ficam disponíveis para a comunidade autenticada do
              portal.
            </p>
            <Button asChild className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl">
              <Link to="/login">Fazer login</Link>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default PortalItemCommentsModal
