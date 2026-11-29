// src/components/typing/editor/board/BoardShareDialog.tsx
// Compartilhamento do quadro profissional: busca de usuários (coleção users,
// filtro name ~ q || email ~ q), criação de board_shares e lista dos acessos dados.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ADVANCED_BOARD_ID,
  createBoardShare,
  deleteBoardShare,
  listBoardSharesByOwner,
  searchUsersToShare,
  type BoardShareRecord,
  type ShareableUser,
} from '@/services/boardShareService'

interface BoardShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  boardId?: string
  boardName?: string
}

export function BoardShareDialog({
  open,
  onOpenChange,
  boardId = ADVANCED_BOARD_ID,
  boardName = 'Quadro profissional',
}: BoardShareDialogProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ShareableUser[]>([])
  const [searching, setSearching] = useState(false)
  const [sharingId, setSharingId] = useState<string | null>(null)
  const [shares, setShares] = useState<BoardShareRecord[]>([])
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const loadShares = useCallback(async () => {
    try {
      setShares(await listBoardSharesByOwner(boardId))
    } catch {
      setShares([])
    }
  }, [boardId])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setResults([])
    setError('')
    loadShares()
    const t = setTimeout(() => inputRef.current?.focus(), 60)
    return () => clearTimeout(t)
  }, [open, loadShares])

  // Busca com debounce: name ~ q || email ~ q
  useEffect(() => {
    const term = query.trim()
    if (!term) {
      setResults([])
      return
    }
    const t = setTimeout(async () => {
      setSearching(true)
      setError('')
      try {
        setResults(await searchUsersToShare(term))
      } catch {
        setResults([])
        setError('Não foi possível buscar usuários agora.')
      } finally {
        setSearching(false)
      }
    }, 350)
    return () => clearTimeout(t)
  }, [query])

  const handleShare = async (userId: string) => {
    setSharingId(userId)
    setError('')
    try {
      await createBoardShare(boardId, userId, 'view')
      await loadShares()
      setQuery('')
      setResults([])
      toast.success('Quadro compartilhado! A pessoa verá o selo "Compartilhado com você".')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao compartilhar o quadro.')
    } finally {
      setSharingId(null)
    }
  }

  const handleRemove = async (shareId: string) => {
    try {
      await deleteBoardShare(shareId)
      await loadShares()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao remover o acesso.')
    }
  }

  const sharedIds = new Set(shares.map((s) => s.shared_with))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-sky-600" aria-hidden />
            Compartilhar quadro
          </DialogTitle>
          <DialogDescription>
            Busque um usuário por nome ou e-mail. Ele verá o quadro com o selo "Compartilhado com
            você" e em modo somente leitura.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
              aria-hidden
            />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome ou e-mail…"
              aria-label="Buscar usuários para compartilhar o quadro"
              className="pl-9"
              autoComplete="off"
            />
            {searching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-neutral-400" />
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}

          {query.trim() && (
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border p-1">
              {results.length === 0 && !searching ? (
                <p className="px-2 py-2 text-xs text-neutral-500">
                  Nenhum usuário encontrado para "{query.trim()}".
                </p>
              ) : (
                results.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 rounded px-2 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/60"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[10px] font-bold">
                          {(u.name || u.email || '?').slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{u.name || 'Sem nome'}</p>
                        <p className="truncate text-xs text-neutral-500">{u.email}</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={sharedIds.has(u.id) || sharingId === u.id}
                      onClick={() => handleShare(u.id)}
                      aria-label={
                        sharedIds.has(u.id)
                          ? `${u.name} já tem acesso ao quadro`
                          : `Compartilhar o quadro com ${u.name}`
                      }
                    >
                      {sharingId === u.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                      ) : (
                        <UserPlus className="h-3.5 w-3.5" aria-hidden />
                      )}
                      <span className="ml-1">
                        {sharedIds.has(u.id) ? 'Já tem acesso' : 'Compartilhar'}
                      </span>
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {shares.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-neutral-400">
                Compartilhado com ({shares.length})
              </p>
              {shares.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {s.expand?.shared_with?.name || 'Usuário'}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {s.expand?.shared_with?.email || s.shared_with}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {s.permission === 'edit' ? 'Pode editar' : 'Só ver'}
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remover acesso de ${s.expand?.shared_with?.name || 'usuário'}`}
                      onClick={() => handleRemove(s.id)}
                    >
                      <Trash2 className="h-4 w-4 text-rose-500" aria-hidden />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
