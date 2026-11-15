import { useEffect, useState } from 'react'
import {
  Bookmark,
  ChevronRight,
  Eye,
  FileEdit,
  History as HistoryIcon,
  LoaderCircle,
  Radio,
  Settings,
  Shirt,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { AvatarBuilderModal } from '@/components/community/AvatarBuilderModal'
import {
  listUserDraftPosts,
  listUserPostHistory,
  listUserSavedPosts,
  setUserOnlineStatus,
} from '@/services/community'
import type { PostRecord, UserRecord } from '@/types/community'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: Partial<UserRecord> | null
  onUserUpdated?: (user: UserRecord) => void
  onSelectPost?: (post: PostRecord) => void
}

type AccountSubTab = 'menu' | 'rascunhos' | 'historico' | 'salvo'

export function AccountDrawerModal({
  open,
  onOpenChange,
  user,
  onUserUpdated,
  onSelectPost,
}: Props) {
  const navigate = useNavigate()
  const [tab, setTab] = useState<AccountSubTab>('menu')
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)
  const [isOnline, setIsOnline] = useState<boolean>(Boolean(user?.is_online))
  const [updatingOnline, setUpdatingOnline] = useState(false)

  // Listas de posts
  const [drafts, setDrafts] = useState<PostRecord[]>([])
  const [history, setHistory] = useState<PostRecord[]>([])
  const [savedPosts, setSavedPosts] = useState<PostRecord[]>([])
  const [loadingList, setLoadingList] = useState(false)

  useEffect(() => {
    if (open) {
      setTab('menu')
      setIsOnline(Boolean(user?.is_online))
      void loadCounts()
    }
  }, [open, user])

  const loadCounts = async () => {
    try {
      const [d, h, s] = await Promise.all([
        listUserDraftPosts(),
        listUserPostHistory(),
        listUserSavedPosts(),
      ])
      setDrafts(d)
      setHistory(h)
      setSavedPosts(s)
    } catch {
      /* ignore */
    }
  }

  const handleToggleOnline = async (checked: boolean) => {
    setIsOnline(checked)
    setUpdatingOnline(true)
    try {
      await setUserOnlineStatus(checked)
      if (user && onUserUpdated) {
        onUserUpdated({ ...(user as UserRecord), is_online: checked })
      }
    } catch {
      setIsOnline(!checked)
    } finally {
      setUpdatingOnline(false)
    }
  }

  const openList = async (target: AccountSubTab) => {
    setTab(target)
    setLoadingList(true)
    try {
      if (target === 'rascunhos') {
        const d = await listUserDraftPosts()
        setDrafts(d)
      } else if (target === 'historico') {
        const h = await listUserPostHistory()
        setHistory(h)
      } else if (target === 'salvo') {
        const s = await listUserSavedPosts()
        setSavedPosts(s)
      }
    } finally {
      setLoadingList(false)
    }
  }

  const handlePostClick = (post: PostRecord) => {
    onOpenChange(false)
    if (onSelectPost) {
      onSelectPost(post)
    } else {
      const slug = (post as any)?.community_slug || (post as any)?.community_id || ''
      if (slug) navigate(`/comunidade/post/${slug}/${post.id}`)
      else navigate(`/comunidade/post/${post.id}`)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-hidden rounded-[28px] p-0 sm:max-w-md">
          <div className="flex max-h-[92vh] flex-col">
            <DialogHeader className="border-b border-zinc-100 p-5 dark:border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {tab !== 'menu' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 rounded-full px-2"
                      onClick={() => setTab('menu')}
                    >
                      ← Voltar
                    </Button>
                  )}
                  <DialogTitle className="text-lg font-extrabold">
                    {tab === 'menu' && 'Minha conta'}
                    {tab === 'rascunhos' && 'Rascunhos'}
                    {tab === 'historico' && 'Histórico'}
                    {tab === 'salvo' && 'Salvo'}
                  </DialogTitle>
                </div>
              </div>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto p-5">
              {tab === 'menu' && (
                <div className="space-y-4">
                  {/* Card do Usuário */}
                  <div className="flex items-center justify-between rounded-2xl bg-violet-50/60 p-3.5 dark:bg-violet-950/20">
                    <div className="flex items-center gap-3">
                      <MemberAvatar user={user} size="md" showOnlineStatus />
                      <div>
                        <p className="font-extrabold text-zinc-900 dark:text-zinc-100">
                          {user?.name || 'Meu Perfil'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {user?.email || 'Aluno MudarCurso'}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="rounded-full text-xs font-bold text-violet-700 hover:bg-violet-100 dark:text-violet-300 dark:hover:bg-violet-900/40"
                      onClick={() => {
                        onOpenChange(false)
                        navigate('/comunidade/perfil')
                      }}
                    >
                      Ver perfil
                    </Button>
                  </div>

                  {/* Menu lista estilo Reddit */}
                  <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200/80 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-zinc-900/60">
                    {/* Configurações */}
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false)
                        navigate('/comunidade/configuracoes')
                      }}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-zinc-50 dark:hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <Settings className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                        <span>Configurações</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </button>

                    {/* Curadoria de perfil */}
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false)
                        navigate('/comunidade/perfil')
                      }}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-zinc-50 dark:hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <Eye className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                        <span>Curadoria de perfil</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </button>

                    {/* Rascunhos */}
                    <button
                      type="button"
                      onClick={() => void openList('rascunhos')}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-zinc-50 dark:hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <FileEdit className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                        <span>Rascunhos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-bold text-zinc-700 dark:bg-white/10 dark:text-zinc-300">
                          {drafts.length}
                        </span>
                        <ChevronRight className="h-4 w-4 text-zinc-400" />
                      </div>
                    </button>

                    {/* Histórico */}
                    <button
                      type="button"
                      onClick={() => void openList('historico')}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-zinc-50 dark:hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <HistoryIcon className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                        <span>Histórico</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-bold text-zinc-700 dark:bg-white/10 dark:text-zinc-300">
                          {history.length}
                        </span>
                        <ChevronRight className="h-4 w-4 text-zinc-400" />
                      </div>
                    </button>

                    {/* Salvo */}
                    <button
                      type="button"
                      onClick={() => void openList('salvo')}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold transition-colors hover:bg-zinc-50 dark:hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <Bookmark className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
                        <span>Salvo</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-bold text-zinc-700 dark:bg-white/10 dark:text-zinc-300">
                          {savedPosts.length}
                        </span>
                        <ChevronRight className="h-4 w-4 text-zinc-400" />
                      </div>
                    </button>

                    {/* Status de online */}
                    <div className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold">
                      <div className="flex items-center gap-3">
                        <Radio
                          className={cn('h-5 w-5', isOnline ? 'text-emerald-500' : 'text-zinc-400')}
                        />
                        <div>
                          <span>Status de online</span>
                          <p className="text-xs font-normal text-muted-foreground">
                            {isOnline ? 'Visível para a comunidade' : 'Invisível'}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={isOnline}
                        onCheckedChange={(checked) => void handleToggleOnline(checked)}
                        disabled={updatingOnline}
                      />
                    </div>

                    {/* Personalizar avatar */}
                    <button
                      type="button"
                      onClick={() => setAvatarModalOpen(true)}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-50/60 dark:text-violet-300 dark:hover:bg-violet-950/30"
                    >
                      <div className="flex items-center gap-3">
                        <Shirt className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                        <span>Personalizar avatar</span>
                      </div>
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-extrabold text-violet-700 dark:bg-violet-900/60 dark:text-violet-200">
                        Novo
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {tab !== 'menu' && (
                <div className="space-y-3">
                  {loadingList ? (
                    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 text-muted-foreground">
                      <LoaderCircle className="h-6 w-6 animate-spin text-violet-600" />
                      <p className="text-xs">Carregando itens…</p>
                    </div>
                  ) : (
                    <>
                      {tab === 'rascunhos' && drafts.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-zinc-200 p-8 text-center text-sm text-muted-foreground dark:border-white/10">
                          Nenhum post em rascunho.
                        </div>
                      )}
                      {tab === 'historico' && history.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-zinc-200 p-8 text-center text-sm text-muted-foreground dark:border-white/10">
                          Seu histórico de posts visitados está vazio.
                        </div>
                      )}
                      {tab === 'salvo' && savedPosts.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-zinc-200 p-8 text-center text-sm text-muted-foreground dark:border-white/10">
                          Nenhum post salvo ainda. Toque no ícone de Salvar no post do feed.
                        </div>
                      )}

                      {tab === 'rascunhos' &&
                        drafts.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => handlePostClick(post)}
                            className="w-full rounded-2xl border border-zinc-200 bg-white p-3.5 text-left transition hover:border-violet-300 dark:border-white/10 dark:bg-zinc-900"
                          >
                            <p className="font-extrabold text-zinc-900 line-clamp-1 dark:text-zinc-100">
                              {post.title || 'Rascunho sem título'}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {post.content || 'Sem conteúdo.'}
                            </p>
                          </button>
                        ))}

                      {tab === 'historico' &&
                        history.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => handlePostClick(post)}
                            className="w-full rounded-2xl border border-zinc-200 bg-white p-3.5 text-left transition hover:border-violet-300 dark:border-white/10 dark:bg-zinc-900"
                          >
                            <p className="font-extrabold text-zinc-900 line-clamp-1 dark:text-zinc-100">
                              {post.title || 'Post'}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {post.content}
                            </p>
                          </button>
                        ))}

                      {tab === 'salvo' &&
                        savedPosts.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => handlePostClick(post)}
                            className="w-full rounded-2xl border border-zinc-200 bg-white p-3.5 text-left transition hover:border-violet-300 dark:border-white/10 dark:bg-zinc-900"
                          >
                            <p className="font-extrabold text-zinc-900 line-clamp-1 dark:text-zinc-100">
                              {post.title || 'Post salvo'}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {post.content}
                            </p>
                          </button>
                        ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AvatarBuilderModal
        open={avatarModalOpen}
        onOpenChange={setAvatarModalOpen}
        user={user}
        onSaved={(updated) => {
          onUserUpdated?.(updated)
        }}
      />
    </>
  )
}
