import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Eye,
  EyeOff,
  FileEdit,
  Heart,
  LayoutGrid,
  LoaderCircle,
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  Search,
  Shield,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EditPostModal } from '@/components/community/EditPostModal'
import { RedditAdminComposerModal } from '@/components/community/RedditAdminComposerModal'
import { MemberAvatar } from '@/components/community/CommunityUI'
import {
  deletePostAdmin,
  fileUrl,
  listAllPostsForAdmin,
  listCommunities,
  pinPost,
  setHiddenPost,
  updatePostRecord,
  getAppSetting,
  setAppSetting,
} from '@/services/community'
import { listThematicSeries } from '@/services/thematicSeries'
import { Switch } from '@/components/ui/switch'
import { Layers } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import type { PostRecord } from '@/types/community'

type StatusFilter = 'todos' | 'publicado' | 'pendente' | 'reprovado' | 'rascunho'

const PER_PAGE = 10

export interface AdminPostsManagerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Chamado após qualquer alteração (edição, fixar, ocultar, excluir) para o feed recarregar. */
  onPostsChanged?: () => void
}

export function AdminPostsManagerModal({
  open,
  onOpenChange,
  onPostsChanged,
}: AdminPostsManagerModalProps) {
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [communities, setCommunities] = useState<Array<{ id: string; label: string }>>([])
  const [seriesList, setSeriesList] = useState<Array<{ id: string; title: string }>>([])
  const [loading, setLoading] = useState(false)
  const [workingId, setWorkingId] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [communityFilter, setCommunityFilter] = useState('todos')
  const [seriesFilter, setSeriesFilter] = useState('todos')
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([])
  const [batchActionLoading, setBatchActionLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)

  const [editingPost, setEditingPost] = useState<PostRecord | null>(null)
  const [deletingPost, setDeletingPost] = useState<PostRecord | null>(null)
  const [confirmLabel, setConfirmLabel] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [showThematicSeries, setShowThematicSeries] = useState(false)
  const [savingSeriesSetting, setSavingSeriesSetting] = useState(false)

  const loadPosts = useCallback(
    async (targetPage = page) => {
      setLoading(true)
      try {
        const result = await listAllPostsForAdmin({
          page: targetPage,
          perPage: PER_PAGE,
          search,
          status: statusFilter,
          communityId: communityFilter === 'todos' ? '' : communityFilter,
        })
        setPosts(result.items)
        setTotalPages(result.totalPages)
        setTotalItems(result.totalItems)
      } catch (err) {
        console.error('Erro ao carregar posts (admin):', err)
        toast.error('Não foi possível carregar os posts do portal.')
      } finally {
        setLoading(false)
      }
    },
    [page, search, statusFilter, communityFilter],
  )

  useEffect(() => {
    if (!open) return
    listCommunities()
      .then((items) =>
        setCommunities(
          items.map((c) => ({
            id: c.id,
            label: c.display_name || c.name || 'r/comunidade',
          })),
        ),
      )
      .catch(() => {})

    listThematicSeries()
      .then((items) =>
        setSeriesList(
          items.map((s) => ({
            id: s.id,
            title: s.title,
          })),
        ),
      )
      .catch(() => {})

    getAppSetting('feed_thematic_series_enabled')
      .then((val) => setShowThematicSeries(val))
      .catch(() => {})
  }, [open])

  const handleToggleFeedSeries = async (checked: boolean) => {
    setShowThematicSeries(checked)
    setSavingSeriesSetting(true)
    try {
      await setAppSetting(
        'feed_thematic_series_enabled',
        checked,
        'Exibir Séries Temáticas no Feed (habilitado pelo Admin Master)',
      )
      toast.success(
        checked
          ? 'Séries Temáticas habilitadas no Feed do Portal! 📚'
          : 'Séries Temáticas ocultadas do Feed do Portal.',
      )
      onPostsChanged?.()
    } catch (err: any) {
      console.error('Erro ao salvar configuração de séries temáticas:', err)
      toast.error('Não foi possível salvar a configuração.')
      setShowThematicSeries(!checked)
    } finally {
      setSavingSeriesSetting(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      loadPosts(1)
      setPage(1)
    }, 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, search, statusFilter, communityFilter])

  const summary = useMemo(() => {
    const hidden = posts.filter((p) => p.hidden).length
    const pinned = posts.filter((p) => p.pin_to_top).length
    const publicados = posts.filter((p) => p.status === 'publicado').length
    const pendentes = posts.filter((p) => p.status === 'pendente').length
    const rascunhos = posts.filter((p) => p.status === 'rascunho').length
    return { hidden, pinned, publicados, pendentes, rascunhos }
  }, [posts])

  // Filtragem local por série temática quando selecionada
  const filteredPosts = useMemo(() => {
    if (seriesFilter === 'todos') return posts
    const targetSeries = seriesList.find((s) => s.id === seriesFilter)
    if (!targetSeries) return posts
    const term = targetSeries.title.toLowerCase()
    return posts.filter(
      (p) =>
        (p.title && p.title.toLowerCase().includes(term)) ||
        (p.content && p.content.toLowerCase().includes(term)) ||
        (p.slug && p.slug.toLowerCase().includes(targetSeries.id.toLowerCase())),
    )
  }, [posts, seriesFilter, seriesList])

  const refreshAfterChange = () => {
    loadPosts()
    onPostsChanged?.()
  }

  const handleTogglePin = async (post: PostRecord) => {
    setWorkingId(post.id)
    try {
      const updated = await pinPost(post.id, !post.pin_to_top)
      setPosts((current) => current.map((p) => (p.id === post.id ? { ...p, ...updated } : p)))
      toast.success(updated.pin_to_top ? 'Post fixado no topo do feed! 📌' : 'Post desafixado.')
      onPostsChanged?.()
    } catch (err) {
      toast.error('Não foi possível atualizar a fixação do post.')
      console.error(err)
    } finally {
      setWorkingId(null)
    }
  }

  const handleToggleHidden = async (post: PostRecord) => {
    setWorkingId(post.id)
    try {
      const updated = await setHiddenPost(post.id, !post.hidden)
      setPosts((current) => current.map((p) => (p.id === post.id ? { ...p, ...updated } : p)))
      toast.success(
        updated.hidden
          ? 'Post ocultado do feed público. Ele continua listado aqui para o Admin Master.'
          : 'Post reexibido no feed público.',
      )
      onPostsChanged?.()
    } catch (err) {
      toast.error('Não foi possível atualizar a visibilidade do post.')
      console.error(err)
    } finally {
      setWorkingId(null)
    }
  }

  // Alternar status de publicação individual
  const handleTogglePublish = async (post: PostRecord) => {
    setWorkingId(post.id)
    const nextStatus = post.status === 'publicado' ? 'rascunho' : 'publicado'
    try {
      const updated = await updatePostRecord(post.id, { status: nextStatus })
      setPosts((current) =>
        current.map((p) => (p.id === post.id ? { ...p, status: updated.status || nextStatus } : p)),
      )
      toast.success(
        nextStatus === 'publicado'
          ? 'Publicação marcada como publicada no feed! ✨'
          : 'Publicação despublicada (alterada para rascunho).',
      )
      onPostsChanged?.()
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível alterar o status da publicação.')
      console.error(err)
    } finally {
      setWorkingId(null)
    }
  }

  // Ações em lote
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedPostIds(filteredPosts.map((p) => p.id))
    } else {
      setSelectedPostIds([])
    }
  }

  const handleToggleSelectPost = (postId: string, checked: boolean) => {
    if (checked) {
      setSelectedPostIds((prev) => [...prev, postId])
    } else {
      setSelectedPostIds((prev) => prev.filter((id) => id !== postId))
    }
  }

  const handleBatchPublish = async (publish: boolean) => {
    if (selectedPostIds.length === 0) return
    setBatchActionLoading(true)
    const targetStatus = publish ? 'publicado' : 'rascunho'
    try {
      await Promise.all(selectedPostIds.map((id) => updatePostRecord(id, { status: targetStatus })))
      setPosts((current) =>
        current.map((p) => (selectedPostIds.includes(p.id) ? { ...p, status: targetStatus } : p)),
      )
      toast.success(
        publish
          ? `${selectedPostIds.length} post(s) publicados com sucesso!`
          : `${selectedPostIds.length} post(s) despublicados (rascunho).`,
      )
      setSelectedPostIds([])
      onPostsChanged?.()
    } catch (err) {
      console.error('Erro na ação em lote de publicação:', err)
      toast.error('Erro ao atualizar os posts em lote.')
    } finally {
      setBatchActionLoading(false)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedPostIds.length === 0) return
    if (
      !window.confirm(
        `Tem certeza que deseja excluir ${selectedPostIds.length} publicações selecionadas definitivamente?`,
      )
    ) {
      return
    }
    setBatchActionLoading(true)
    try {
      await Promise.all(selectedPostIds.map((id) => deletePostAdmin(id)))
      setPosts((current) => current.filter((p) => !selectedPostIds.includes(p.id)))
      setTotalItems((prev) => Math.max(0, prev - selectedPostIds.length))
      toast.success(`${selectedPostIds.length} publicações excluídas definitivamente!`)
      setSelectedPostIds([])
      onPostsChanged?.()
    } catch (err) {
      console.error('Erro na exclusão em lote:', err)
      toast.error('Erro ao excluir posts em lote.')
    } finally {
      setBatchActionLoading(false)
    }
  }

  const requestDelete = (post: PostRecord) => {
    setDeletingPost(post)
    setConfirmLabel('')
  }

  const handleConfirmDelete = async () => {
    if (!deletingPost) return
    if (confirmLabel.trim().toUpperCase() !== 'EXCLUIR') {
      toast.error('Digite EXCLUIR para confirmar a remoção definitiva.')
      return
    }
    setWorkingId(deletingPost.id)
    try {
      await deletePostAdmin(deletingPost.id)
      toast.success('Publicação excluída definitivamente do portal.')
      setDeletingPost(null)
      setConfirmLabel('')
      refreshAfterChange()
    } catch (err) {
      toast.error('Não foi possível excluir a publicação.')
      console.error(err)
    } finally {
      setWorkingId(null)
    }
  }

  const handlePostUpdated = (updated: PostRecord) => {
    setPosts((current) => current.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)))
    onPostsChanged?.()
  }

  const handlePostDeleted = (postId: string) => {
    setPosts((current) => current.filter((p) => p.id !== postId))
    onPostsChanged?.()
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-full max-w-5xl p-0 overflow-hidden rounded-none sm:rounded-3xl border-violet-100 dark:border-[#2e285d] bg-card shadow-2xl flex flex-col h-[100dvh] sm:h-auto sm:max-h-[92vh] inset-0 sm:inset-auto">
          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-3 border-b border-violet-100 bg-muted/30 px-4 sm:px-6 py-4 dark:border-white/10 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-xs">
                <Shield className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  Gerenciar Posts do Portal
                </DialogTitle>
                <DialogDescription className="text-[11px] sm:text-xs text-muted-foreground">
                  Área exclusiva do Admin Master · {totalItems} publicação
                  {totalItems === 1 ? '' : 'ões'} no portal
                </DialogDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="rounded-xl h-8 text-xs font-black bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs hover:from-violet-700 hover:to-indigo-700 gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo post
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => loadPosts()}
                disabled={loading}
                className="rounded-xl h-8 text-xs font-bold gap-1"
              >
                <LoaderCircle className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </div>
          </div>

          {/* Barra de Contadores e Resumo Rápido + Toggle Séries Temáticas */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-violet-100/70 bg-violet-50/40 px-4 sm:px-6 py-2.5 text-xs font-bold dark:border-white/10 dark:bg-black/20 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Filtros rápidos:</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {summary.publicados} publicados
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                {summary.pendentes} pendentes
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                {summary.rascunhos} rascunhos / {summary.hidden} ocultos
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-black text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                📌 {summary.pinned} fixados
              </span>
            </div>

            {/* Controle de Séries Temáticas no Feed (Exclusivo Admin Master) */}
            <div className="flex items-center gap-2 rounded-xl border border-violet-200/80 bg-white/90 px-3 py-1 text-xs shadow-2xs dark:border-white/10 dark:bg-[#1E1B4B]">
              <Layers className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <label
                htmlFor="toggle-feed-series"
                className="font-bold text-foreground cursor-pointer select-none text-[11px]"
              >
                Exibir Séries Temáticas no Feed
              </label>
              <Switch
                id="toggle-feed-series"
                checked={showThematicSeries}
                onCheckedChange={handleToggleFeedSeries}
                disabled={savingSeriesSetting}
              />
            </div>
          </div>

          {/* Filtros: Busca + Status + Comunidade + Série Temática */}
          <div className="grid gap-2 border-b border-violet-100 bg-card px-4 sm:px-6 py-3 dark:border-white/10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 shrink-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por título, texto ou autor..."
                className="h-9 rounded-xl pl-9 text-xs"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="h-9 rounded-xl text-xs font-bold w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="publicado">Publicado</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="rascunho">Rascunho / Despublicado</SelectItem>
                <SelectItem value="reprovado">Reprovado</SelectItem>
              </SelectContent>
            </Select>
            <Select value={communityFilter} onValueChange={setCommunityFilter}>
              <SelectTrigger className="h-9 rounded-xl text-xs font-bold w-full">
                <SelectValue placeholder="Comunidade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas as comunidades</SelectItem>
                {communities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={seriesFilter} onValueChange={setSeriesFilter}>
              <SelectTrigger className="h-9 rounded-xl text-xs font-bold w-full">
                <SelectValue placeholder="Série temática" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas as séries</SelectItem>
                {seriesList.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Barra de Ações em Lote */}
          {filteredPosts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-100 bg-muted/20 px-4 sm:px-6 py-2 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="select-all-posts"
                  checked={
                    selectedPostIds.length > 0 && selectedPostIds.length === filteredPosts.length
                  }
                  onCheckedChange={handleSelectAll}
                />
                <label
                  htmlFor="select-all-posts"
                  className="text-xs font-bold text-foreground cursor-pointer select-none"
                >
                  Selecionar todos ({selectedPostIds.length}/{filteredPosts.length})
                </label>
              </div>

              {selectedPostIds.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    disabled={batchActionLoading}
                    onClick={() => handleBatchPublish(true)}
                    className="h-7 rounded-lg text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                  >
                    <Eye className="h-3 w-3" /> Publicar ({selectedPostIds.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={batchActionLoading}
                    onClick={() => handleBatchPublish(false)}
                    className="h-7 rounded-lg text-[11px] font-black bg-amber-600 hover:bg-amber-700 text-white gap-1"
                  >
                    <EyeOff className="h-3 w-3" /> Despublicar ({selectedPostIds.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={batchActionLoading}
                    onClick={handleBatchDelete}
                    className="h-7 rounded-lg text-[11px] font-black bg-rose-600 hover:bg-rose-700 text-white gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Excluir ({selectedPostIds.length})
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Lista */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
            {loading && filteredPosts.length === 0 ? (
              <div className="grid min-h-40 place-items-center">
                <LoaderCircle className="h-6 w-6 animate-spin text-violet-600" />
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-violet-200 p-10 text-center dark:border-white/10">
                <LayoutGrid className="mx-auto h-8 w-8 text-violet-400" />
                <h4 className="mt-2 text-sm font-black text-foreground">Nenhum post encontrado</h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ajuste a busca ou os filtros de status, comunidade e série temática.
                </p>
              </div>
            ) : (
              filteredPosts.map((post) => {
                const author = post.expand?.author
                const community = post.expand?.community
                const thumb = post.image
                  ? fileUrl(post, post.image)
                  : post.cover_image || post.og_image || ''
                const isWorking = workingId === post.id
                const title = post.title || (post.content || '').slice(0, 70) || '(sem título)'
                const isSelected = selectedPostIds.includes(post.id)
                return (
                  <div
                    key={post.id}
                    className={`rounded-2xl border p-3.5 shadow-2xs transition sm:p-4 ${
                      isSelected
                        ? 'border-violet-500 bg-violet-50/50 dark:border-violet-400 dark:bg-violet-950/20'
                        : post.hidden
                          ? 'border-amber-300/70 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20'
                          : 'border-violet-100 bg-white/70 hover:border-violet-300 dark:border-white/10 dark:bg-black/20'
                    } ${post.pin_to_top ? 'ring-1 ring-violet-300' : ''}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                      {/* Checkbox de seleção */}
                      <div className="pt-1">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(c) => handleToggleSelectPost(post.id, Boolean(c))}
                          aria-label={`Selecionar post ${title}`}
                        />
                      </div>

                      {/* Miniatura */}
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          className="h-16 w-full shrink-0 rounded-xl border border-violet-100 object-cover sm:h-14 sm:w-24 dark:border-white/10"
                        />
                      ) : (
                        <div className="hidden h-14 w-24 shrink-0 place-items-center rounded-xl border border-dashed border-violet-200 text-violet-300 sm:grid dark:border-white/10">
                          <FileEdit className="h-4 w-4" />
                        </div>
                      )}

                      {/* Info principal */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {post.pin_to_top && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                              📌 Fixado
                            </span>
                          )}
                          {post.hidden && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <EyeOff className="h-2.5 w-2.5" /> Oculto
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                              post.status === 'publicado'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : post.status === 'pendente'
                                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {post.status || 'publicado'}
                          </span>
                          {community && (
                            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-black text-violet-600 dark:bg-white/5 dark:text-violet-300">
                              {community.display_name || community.name}
                            </span>
                          )}
                        </div>
                        <h5 className="mt-1.5 text-sm font-black text-foreground line-clamp-1">
                          {title}
                        </h5>
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                          {post.summary || (post.content ? post.content.slice(0, 160) : '')}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <MemberAvatar user={author} size="sm" className="!h-5 !w-5 text-[9px]" />
                          <span className="font-bold text-foreground/80">
                            {author?.name || 'Autor desconhecido'}
                          </span>
                          <span>•</span>
                          <span>{new Date(post.created).toLocaleDateString('pt-BR')}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3 w-3 text-pink-500" />
                            {post.likes_count || 0} curtidas
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3 w-3 text-violet-400" />
                            {post.comments_count || 0} comentários
                          </span>
                        </div>{' '}
                      </div>

                      {/* Ações */}
                      <div className="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-stretch">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => setEditingPost(post)}
                          className="h-8 rounded-xl bg-violet-600 px-3 text-[11px] font-black text-white hover:bg-violet-700 gap-1"
                        >
                          <FileEdit className="h-3.5 w-3.5" /> Editar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => handleTogglePublish(post)}
                          className={`h-8 rounded-xl px-2.5 text-[11px] font-bold gap-1 ${
                            post.status === 'publicado'
                              ? 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                              : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                          }`}
                        >
                          {post.status === 'publicado' ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Despublicar
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Publicar
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => handleTogglePin(post)}
                          className="h-8 rounded-xl px-2.5 text-[11px] font-bold gap-1"
                        >
                          {post.pin_to_top ? (
                            <>
                              <PinOff className="h-3.5 w-3.5" /> Desfixar
                            </>
                          ) : (
                            <>
                              <Pin className="h-3.5 w-3.5" /> Fixar
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => handleToggleHidden(post)}
                          className="h-8 rounded-xl px-2.5 text-[11px] font-bold gap-1"
                        >
                          {post.hidden ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Exibir
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Ocultar
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => requestDelete(post)}
                          className="h-8 rounded-xl px-2.5 text-[11px] font-bold text-red-600 hover:bg-red-50 hover:text-red-700 gap-1 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Excluir
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 border-t border-violet-100 bg-muted/30 px-4 sm:px-6 py-3 dark:border-white/10 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => {
                  const next = page - 1
                  setPage(next)
                  loadPosts(next)
                }}
                className="rounded-xl h-8 text-xs font-bold"
              >
                Anterior
              </Button>
              <span className="text-xs font-bold text-muted-foreground">
                Página {page} de {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages || loading}
                onClick={() => {
                  const next = page + 1
                  setPage(next)
                  loadPosts(next)
                }}
                className="rounded-xl h-8 text-xs font-bold"
              >
                Próxima
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Compositor oficial para Admin criar novo post diretamente */}
      <RedditAdminComposerModal
        open={composerOpen}
        onOpenChange={setComposerOpen}
        communities={communities.map((c) => ({
          id: c.id,
          name: c.label.replace(/^r\//, ''),
          display_name: c.label,
          slug: c.label
            .replace(/^r\//, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-'),
        }))}
        onCreated={(newPost) => {
          setPosts((current) => [newPost, ...current])
          setTotalItems((prev) => prev + 1)
          onPostsChanged?.()
        }}
      />

      {/* Editor completo existente (reaproveitado, funciona para post de qualquer autor) */}
      {editingPost && (
        <EditPostModal
          open={Boolean(editingPost)}
          onOpenChange={(o) => {
            if (!o) setEditingPost(null)
          }}
          post={editingPost}
          onPostUpdated={handlePostUpdated}
          onPostDeleted={handlePostDeleted}
        />
      )}
      {/* Confirmação explícita de exclusão */}
      <Dialog
        open={Boolean(deletingPost)}
        onOpenChange={(o) => {
          if (!o) {
            setDeletingPost(null)
            setConfirmLabel('')
          }
        }}
      >
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-destructive">
              <Trash2 className="h-5 w-5" /> Excluir publicação?
            </DialogTitle>
            <DialogDescription className="mt-2 text-xs text-muted-foreground">
              A publicação
              {deletingPost?.title ? ` “${deletingPost.title}”` : ''} será removida definitivamente,
              junto com curtidas e comentários. Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 pt-3">
            <label className="text-xs font-bold text-foreground" htmlFor="confirm-delete-label">
              Digite <span className="font-black text-destructive">EXCLUIR</span> para confirmar
            </label>
            <Input
              id="confirm-delete-label"
              value={confirmLabel}
              onChange={(e) => setConfirmLabel(e.target.value)}
              placeholder="EXCLUIR"
              className="rounded-xl text-xs font-mono"
            />
          </div>

          <Alert className="mt-3 border-amber-200 bg-amber-50/60 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertDescription className="text-[11px] leading-relaxed">
              Dica: para tirar o post do ar sem apagar, use <strong>Ocultar</strong> — ele some do
              feed público e pode ser reexibido a qualquer momento.
            </AlertDescription>
          </Alert>

          <div className="flex items-center justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDeletingPost(null)
                setConfirmLabel('')
              }}
              className="rounded-full text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={workingId === deletingPost?.id}
              onClick={handleConfirmDelete}
              className="rounded-full text-xs font-black"
            >
              {workingId === deletingPost?.id ? (
                <LoaderCircle className="mr-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="mr-1 h-3.5 w-3.5" />
              )}
              Excluir definitivamente
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default AdminPostsManagerModal
