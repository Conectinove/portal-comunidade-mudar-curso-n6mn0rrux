import { useState, useEffect, useMemo, useCallback } from 'react'
import { Pin, BarChart3 } from 'lucide-react'
import { AdminPinnedPostsReportTab } from '@/components/admin/AdminPinnedPostsReportTab'
import {
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  Edit3,
  Eye,
  Trash2,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquareText,
  ThumbsUp,
  MessageCircle,
  AlertTriangle,
  Layers,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Surface } from '@/components/community/CommunityUI'
import {
  listCentralPosts,
  deleteCentralPost,
  togglePublishCentralPost,
  CentralPost,
} from '@/services/centralNewsletterService'
import { listAllPostsForAdmin, deletePostAdmin, updatePostRecord } from '@/services/community'
import type { PostRecord } from '@/types/community'

export interface UnifiedCommunityPost {
  id: string
  title: string
  origin: 'central' | 'feed'
  originLabel: string
  authorName: string
  authorId?: string
  status: 'publicado' | 'rascunho' | 'pendente'
  likesCount: number
  commentsCount: number
  createdAt: string
  publishedAt?: string
  slug?: string
  feedPostId?: string
  rawCentral?: CentralPost
  rawFeed?: PostRecord
}

export function AdminCommunityContentTab() {
  const navigate = useNavigate()
  const [items, setItems] = useState<UnifiedCommunityPost[]>([])
  const [viewMode, setViewMode] = useState<'conteudo' | 'fixados' | 'analytics'>('conteudo')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [originFilter, setOriginFilter] = useState<'todos' | 'central' | 'feed'>('todos')
  const [statusFilter, setStatusFilter] = useState<'todos' | 'publicado' | 'rascunho' | 'pendente'>(
    'todos',
  )

  // Modais de exclusão e despublicação/publicação
  const [deletingItem, setDeletingItem] = useState<UnifiedCommunityPost | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionItem, setActionItem] = useState<UnifiedCommunityPost | null>(null)
  const [isTogglingPublish, setIsTogglingPublish] = useState(false)

  const loadUnifiedContent = useCallback(async () => {
    setLoading(true)
    try {
      // 1. Carregar posts da Central
      const centralList = await listCentralPosts().catch((err) => {
        console.warn('Erro ao carregar central_posts:', err)
        return [] as CentralPost[]
      })

      // 2. Carregar posts do Feed
      const feedListResult = await listAllPostsForAdmin({
        page: 1,
        perPage: 250,
      }).catch((err) => {
        console.warn('Erro ao carregar posts do feed:', err)
        return { items: [] as PostRecord[] }
      })

      const unified: UnifiedCommunityPost[] = []

      // Mapear Central
      for (const cp of centralList) {
        unified.push({
          id: cp.id,
          title: cp.title || 'Sem título (Central Editorial)',
          origin: 'central',
          originLabel: 'Central Editorial',
          authorName: cp.author_name || 'Equipe Editorial',
          authorId: cp.author,
          status: cp.status === 'publicado' ? 'publicado' : 'rascunho',
          likesCount: cp.recipients_count || 0,
          commentsCount: 0,
          createdAt: cp.created,
          publishedAt: cp.published_at,
          slug: cp.slug,
          feedPostId: cp.feed_post_id,
          rawCentral: cp,
        })
      }

      // Mapear Feed
      for (const fp of feedListResult.items) {
        const isMirror = Boolean(
          (fp.slug && fp.slug.startsWith('central-')) ||
          fp.content?.includes('/comunidade/central/posts/'),
        )

        unified.push({
          id: fp.id,
          title: fp.title || (fp.content ? fp.content.slice(0, 60) + '...' : 'Post sem título'),
          origin: 'feed',
          originLabel: isMirror ? 'Feed (Espelho Central)' : 'Feed da Comunidade',
          authorName: fp.expand?.author?.name || 'Membro do Feed',
          authorId: fp.author,
          status:
            fp.status === 'publicado'
              ? 'publicado'
              : fp.status === 'pendente'
                ? 'pendente'
                : 'rascunho',
          likesCount: fp.likes_count || 0,
          commentsCount: fp.comments_count || 0,
          createdAt: fp.created,
          publishedAt: fp.published_at,
          slug: fp.slug,
          rawFeed: fp,
        })
      }

      // Ordenar decrescente por data de criação
      unified.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      setItems(unified)
    } catch (err) {
      console.error('Erro ao unificar conteúdo da comunidade:', err)
      toast.error('Erro ao carregar conteúdos unificados.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUnifiedContent()
  }, [loadUnifiedContent])

  // Filtragem
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (originFilter !== 'todos' && item.origin !== originFilter) return false
      if (statusFilter !== 'todos' && item.status !== statusFilter) return false
      if (search.trim()) {
        const term = search.toLowerCase()
        const matchesTitle = item.title.toLowerCase().includes(term)
        const matchesAuthor = item.authorName.toLowerCase().includes(term)
        if (!matchesTitle && !matchesAuthor) return false
      }
      return true
    })
  }, [items, originFilter, statusFilter, search])

  // Contadores
  const counts = useMemo(() => {
    const total = items.length
    const central = items.filter((i) => i.origin === 'central').length
    const feed = items.filter((i) => i.origin === 'feed').length
    const publicados = items.filter((i) => i.status === 'publicado').length
    const rascunhos = items.filter((i) => i.status === 'rascunho' || i.status === 'pendente').length
    return { total, central, feed, publicados, rascunhos }
  }, [items])

  // Ação: Alternar publicação
  const handleTogglePublish = async (item: UnifiedCommunityPost) => {
    setIsTogglingPublish(true)
    const nextStatus = item.status === 'publicado' ? 'rascunho' : 'publicado'
    try {
      if (item.origin === 'central') {
        await togglePublishCentralPost(item.id, nextStatus)
      } else {
        await updatePostRecord(item.id, { status: nextStatus })
      }
      toast.success(
        nextStatus === 'publicado'
          ? 'Publicação ativada com sucesso!'
          : 'Publicação despublicada (alterada para rascunho).',
      )
      await loadUnifiedContent()
    } catch (err: any) {
      console.error('Erro ao alternar status:', err)
      toast.error(err?.message || 'Falha ao alterar status da publicação.')
    } finally {
      setIsTogglingPublish(false)
      setActionItem(null)
    }
  }

  // Ação: Exclusão com cascata
  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    setIsDeleting(true)
    try {
      if (deletingItem.origin === 'central') {
        // Excluir original central remove o espelho no feed
        await deleteCentralPost(deletingItem.id)
        toast.success('Post da Central e respectivo espelho no Feed excluídos com sucesso.')
      } else {
        // Excluir espelho feed preserva o original na central
        await deletePostAdmin(deletingItem.id)
        toast.success('Publicação do Feed excluída com sucesso.')
      }
      await loadUnifiedContent()
    } catch (err: any) {
      console.error('Erro ao excluir:', err)
      toast.error(err?.message || 'Falha ao excluir publicação.')
    } finally {
      setIsDeleting(false)
      setDeletingItem(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Alternador: Conteúdo unificado / Relatório de Posts Fixados */}
      <div className="inline-flex w-full sm:w-auto items-center gap-1 rounded-xl border border-violet-100 bg-violet-50/60 p-1 dark:border-white/10 dark:bg-white/[0.03]">
        <button
          type="button"
          onClick={() => setViewMode('conteudo')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-lg px-4 py-1.5 text-xs font-black transition ${
            viewMode === 'conteudo'
              ? 'bg-white text-violet-700 shadow-sm dark:bg-violet-950 dark:text-violet-300'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Conteúdo Unificado
        </button>
        <button
          type="button"
          onClick={() => setViewMode('fixados')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-lg px-4 py-1.5 text-xs font-black transition ${
            viewMode === 'fixados'
              ? 'bg-white text-violet-700 shadow-sm dark:bg-violet-950 dark:text-violet-300'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Pin className="mr-1.5 inline h-3.5 w-3.5" />
          Relatório de Posts Fixados
        </button>
        <button
          type="button"
          onClick={() => setViewMode('analytics')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-lg px-4 py-1.5 text-xs font-black transition ${
            viewMode === 'analytics'
              ? 'bg-white text-violet-700 shadow-sm dark:bg-violet-950 dark:text-violet-300'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <BarChart3 className="mr-1.5 inline h-3.5 w-3.5" />
          Analytics do Conteúdo
        </button>
      </div>

      {viewMode === 'fixados' && <AdminPinnedPostsReportTab />}

      {viewMode === 'conteudo' && (
        <>
          {/* Resumo e Estatísticas */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Surface className="p-3.5 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 border border-violet-100 dark:border-white/10">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">
                Total de Conteúdos
              </span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-black text-foreground">{counts.total}</span>
                <Layers className="h-5 w-5 text-violet-600" />
              </div>
            </Surface>

            <Surface className="p-3.5 bg-gradient-to-br from-pink-500/10 to-purple-500/5 border border-pink-100 dark:border-white/10">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">
                Central Editorial
              </span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-black text-pink-700 dark:text-pink-300">
                  {counts.central}
                </span>
                <Sparkles className="h-5 w-5 text-pink-600" />
              </div>
            </Surface>

            <Surface className="p-3.5 bg-gradient-to-br from-sky-500/10 to-blue-500/5 border border-sky-100 dark:border-white/10">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">
                Feed da Comunidade
              </span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-black text-sky-700 dark:text-sky-300">
                  {counts.feed}
                </span>
                <MessageSquareText className="h-5 w-5 text-sky-600" />
              </div>
            </Surface>

            <Surface className="p-3.5 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 border border-emerald-100 dark:border-white/10">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">
                Publicados Online
              </span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                  {counts.publicados}
                </span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
            </Surface>

            <Surface className="p-3.5 bg-gradient-to-br from-amber-500/10 to-orange-500/5 border border-amber-100 dark:border-white/10">
              <span className="text-[11px] font-bold text-muted-foreground uppercase">
                Rascunhos / Fila
              </span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-black text-amber-700 dark:text-amber-300">
                  {counts.rascunhos}
                </span>
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </Surface>
          </div>

          {/* Barra de Filtros e Busca em Tempo Real */}
          <Surface className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por título ou autor em tempo real..."
                  className="pl-9 h-10 rounded-xl text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select value={originFilter} onValueChange={(v: any) => setOriginFilter(v)}>
                  <SelectTrigger className="w-[170px] h-10 rounded-xl text-xs font-bold">
                    <Filter className="h-3.5 w-3.5 mr-1.5 text-violet-600" />
                    <SelectValue placeholder="Origem" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todas as origens</SelectItem>
                    <SelectItem value="central">Central Editorial</SelectItem>
                    <SelectItem value="feed">Feed Comunidade</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                  <SelectTrigger className="w-[160px] h-10 rounded-xl text-xs font-bold">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os status</SelectItem>
                    <SelectItem value="publicado">Publicados</SelectItem>
                    <SelectItem value="rascunho">Rascunhos</SelectItem>
                    <SelectItem value="pendente">Pendentes</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadUnifiedContent()}
                  disabled={loading}
                  className="h-10 rounded-xl text-xs font-bold gap-1 px-3"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
              </div>
            </div>
          </Surface>

          {/* Tabela Unificada de Conteúdos */}
          <Surface className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-violet-50/70 dark:bg-white/5 border-b border-violet-100 dark:border-white/10 text-muted-foreground font-black uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Título da Publicação</th>
                    <th className="px-3 py-3">Origem</th>
                    <th className="px-3 py-3">Autor</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-center">Engajamento</th>
                    <th className="px-3 py-3">Data</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100/70 dark:divide-white/5">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-xs text-muted-foreground">
                        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-violet-600 mb-2" />
                        Carregando tabela unificada da Central e do Feed...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-xs text-muted-foreground">
                        <FileText className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                        Nenhum conteúdo encontrado para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => {
                      const isCentral = item.origin === 'central'
                      const publicUrl = isCentral
                        ? `/comunidade/central/posts/${item.id}/visualizar`
                        : `/comunidade/feed?post=${item.id}`
                      const editorUrl = isCentral
                        ? `/comunidade/central/posts/${item.id}/editor`
                        : `/comunidade/feed?edit=${item.id}`

                      return (
                        <tr
                          key={`${item.origin}-${item.id}`}
                          className="hover:bg-violet-50/40 dark:hover:bg-white/[0.02] transition"
                        >
                          {/* Título */}
                          <td className="px-4 py-3 font-black text-foreground max-w-[280px]">
                            <div className="flex items-center gap-2">
                              <span className="truncate" title={item.title}>
                                {item.title}
                              </span>
                            </div>
                            {isCentral && item.feedPostId && (
                              <span className="block text-[10px] font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                                ✓ Espelhado no Feed ({item.feedPostId})
                              </span>
                            )}
                          </td>

                          {/* Origem */}
                          <td className="px-3 py-3 whitespace-nowrap">
                            {isCentral ? (
                              <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-extrabold border-0 text-[10px]">
                                Central Editorial
                              </Badge>
                            ) : (
                              <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-extrabold border-0 text-[10px]">
                                Feed da Comunidade
                              </Badge>
                            )}
                          </td>

                          {/* Autor */}
                          <td className="px-3 py-3 font-semibold text-muted-foreground whitespace-nowrap">
                            {item.authorName}
                          </td>

                          {/* Status */}
                          <td className="px-3 py-3 whitespace-nowrap">
                            {item.status === 'publicado' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                                Publicado
                              </span>
                            ) : item.status === 'pendente' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-black text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                                Pendente
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Rascunho
                              </span>
                            )}
                          </td>

                          {/* Engajamento */}
                          <td className="px-3 py-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5 text-[11px] font-bold text-muted-foreground">
                              <span
                                className="inline-flex items-center gap-1"
                                title="Curtidas / Destinatários"
                              >
                                <ThumbsUp className="h-3 w-3 text-pink-500" />
                                {item.likesCount}
                              </span>
                              {!isCentral && (
                                <span
                                  className="inline-flex items-center gap-1"
                                  title="Comentários"
                                >
                                  <MessageCircle className="h-3 w-3 text-violet-500" />
                                  {item.commentsCount}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Data */}
                          <td className="px-3 py-3 text-muted-foreground whitespace-nowrap text-[11px]">
                            {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                          </td>

                          {/* Ações */}
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              {/* Visualizar */}
                              <Button
                                variant="ghost"
                                size="icon"
                                asChild
                                className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                                title="Visualizar publicação pública"
                              >
                                <Link to={publicUrl} target="_blank" rel="noopener noreferrer">
                                  <Eye className="h-3.5 w-3.5" />
                                </Link>
                              </Button>

                              {/* Editar */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => navigate(editorUrl)}
                                className="h-7 w-7 rounded-lg text-violet-600 hover:text-violet-800 hover:bg-violet-50 dark:text-violet-400"
                                title={
                                  isCentral ? 'Abrir no Editor Central' : 'Abrir no Editor do Feed'
                                }
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>

                              {/* Publicar / Despublicar */}
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={isTogglingPublish && actionItem?.id === item.id}
                                onClick={() => void handleTogglePublish(item)}
                                className="h-7 w-7 rounded-lg text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 dark:text-emerald-400"
                                title={
                                  item.status === 'publicado'
                                    ? 'Despublicar (tornar rascunho)'
                                    : 'Publicar agora'
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>

                              {/* Excluir com confirmação */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeletingItem(item)}
                                className="h-7 w-7 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 dark:text-rose-400"
                                title="Excluir com cascata"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Modal de Confirmação de Exclusão */}
          <Dialog
            open={Boolean(deletingItem)}
            onOpenChange={(open) => !open && setDeletingItem(null)}
          >
            <DialogContent className="max-w-md rounded-3xl">
              <DialogHeader>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400 mb-2">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <DialogTitle className="text-center font-black">Confirmar Exclusão</DialogTitle>
                <DialogDescription className="text-center text-xs">
                  {deletingItem?.origin === 'central' ? (
                    <>
                      Você está prestes a excluir o post <strong>"{deletingItem?.title}"</strong> da
                      Central Editorial.
                      <br />
                      <span className="text-rose-600 font-bold block mt-2">
                        ⚠️ Esta ação removerá automaticamente o post original e o espelho
                        sincronizado no Feed.
                      </span>
                    </>
                  ) : (
                    <>
                      Você está prestes a excluir a publicação{' '}
                      <strong>"{deletingItem?.title}"</strong> do Feed da Comunidade.
                      <br />
                      <span className="text-emerald-600 font-bold block mt-2">
                        ℹ️ Se este post for um espelho de um artigo editorial, o post original da
                        Central permanecerá preservado.
                      </span>
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="mt-3 flex sm:justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDeleting}
                  onClick={() => setDeletingItem(null)}
                  className="rounded-xl text-xs font-bold"
                >
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={isDeleting}
                  onClick={() => void handleConfirmDelete()}
                  className="rounded-xl text-xs font-black gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isDeleting ? 'Excluindo…' : 'Sim, excluir definitivamente'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  )
}
export default AdminCommunityContentTab
