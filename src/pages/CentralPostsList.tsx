import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  FileText,
  Search,
  Eye,
  Calendar,
  Users,
  Mail,
  MousePointerClick,
  Edit2,
  Trash2,
  Sliders,
  Sparkles,
  Share2,
  Copy,
  BarChart3,
  MessageCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { CentralBeehiivLayout } from '@/components/central/CentralBeehiivLayout'
import { CentralPostEngagementModal } from '@/components/central/CentralPostEngagementModal'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import {
  listCentralPosts,
  deleteCentralPost,
  togglePublishCentralPost,
  type CentralPost,
} from '@/services/centralNewsletterService'
import { CentralPostShareModal } from '@/components/central/CentralPostShareModal'
import { PostShareBadges } from '@/components/central/PostShareBadges'
import { calculateEngagementScore } from '@/services/centralAnalyticsService'
import {
  getCommunityPermissions,
  type CommunityPermissionsConfig,
  DEFAULT_COMMUNITY_PERMISSIONS,
} from '@/services/communityPermissionsService'
import { toast } from 'sonner'

export default function CentralPostsList() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const permissions = getUserPermissions(user)
  const [commPerms, setCommPerms] = useState<CommunityPermissionsConfig>(
    DEFAULT_COMMUNITY_PERMISSIONS,
  )

  useEffect(() => {
    getCommunityPermissions().then(setCommPerms)
  }, [])

  const canCreate = permissions.isAdminMaster
    ? true
    : permissions.role === 'professor'
      ? commPerms.central.canCreate.professor
      : permissions.role === 'estudante'
        ? commPerms.central.canCreate.estudante
        : false

  const isAllowed = permissions.isAdminMaster || permissions.isStudent

  const [posts, setPosts] = useState<CentralPost[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | 'publicado' | 'agendado' | 'rascunho'>(
    'todos',
  )
  const [sharingPost, setSharingPost] = useState<CentralPost | null>(null)
  const [engagementModalPost, setEngagementModalPost] = useState<CentralPost | null>(null)

  const loadPosts = async () => {
    try {
      setLoading(true)
      let filter: string | undefined = undefined
      if (!permissions.isAdminMaster && user?.id) {
        filter = `author = "${user.id}"`
      }
      const data = await listCentralPosts(filter)
      setPosts(data)
    } catch (err) {
      console.error('Erro ao listar posts do boletim:', err)
      toast.error('Erro ao buscar posts de boletim.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAllowed) {
      loadPosts()
    }
  }, [permissions.isAdminMaster, user?.id, isAllowed])

  if (!isAllowed) {
    return (
      <AccessDenied
        title="Acesso Restrito — Central de Posts"
        description="Esta central de posts está disponível para alunos e administradores."
        requiredRole="Aluno ou Admin Master"
        allowedRoles={['estudante', 'estudante_premium', 'admin_master']}
        backUrl="/comunidade/central"
        backLabel="Voltar para a Central"
      />
    )
  }

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        'Deseja realmente remover este post? Se houver espelho no Feed, ele também será removido.',
      )
    )
      return
    const ok = await deleteCentralPost(id)
    if (ok) {
      toast.success('Post removido com sucesso!')
      loadPosts()
    } else {
      toast.error('Erro ao excluir post.')
    }
  }

  const handleTogglePublish = async (post: CentralPost) => {
    const isPublicado = post.status === 'publicado'
    const actionLabel = isPublicado ? 'despublicar' : 'publicar'
    try {
      const updated = await togglePublishCentralPost(post.id)
      setPosts((current) =>
        current.map((p) => (p.id === post.id ? { ...p, status: updated.status } : p)),
      )
      toast.success(
        updated.status === 'publicado'
          ? 'Post publicado com sucesso e espelhado no Feed! 🚀'
          : 'Post despublicado (voltou para rascunho) e espelho ocultado no Feed.',
      )
    } catch (err: any) {
      console.error(`Erro ao ${actionLabel} post:`, err)
      toast.error(err?.message || `Não foi possível ${actionLabel} o post.`)
    }
  }

  const publicadosCount = posts.filter((p) => p.status === 'publicado').length
  const agendadosCount = posts.filter((p) => p.status === 'agendado').length
  const rascunhosCount = posts.filter(
    (p) => p.status !== 'publicado' && p.status !== 'agendado',
  ).length

  const filteredPosts = posts.filter((p) => {
    const matchesSearch = (p.title + ' ' + (p.subtitle || ''))
      .toLowerCase()
      .includes(search.toLowerCase())
    const matchesStatus =
      statusFilter === 'todos'
        ? true
        : statusFilter === 'publicado'
          ? p.status === 'publicado'
          : statusFilter === 'agendado'
            ? p.status === 'agendado'
            : p.status !== 'publicado' && p.status !== 'agendado'
    return matchesSearch && matchesStatus
  })

  const formatDate = (isoDate?: string) => {
    if (!isoDate) return 'Não definida'
    try {
      const d = new Date(isoDate)
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return isoDate
    }
  }

  const formatScheduledDate = (isoDate?: string) => {
    if (!isoDate) return ''
    try {
      const d = new Date(isoDate)
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return isoDate
    }
  }

  return (
    <CentralBeehiivLayout activeItem="boletim">
      <div className="p-4 sm:p-8 max-w-[1240px] mx-auto space-y-6 animate-in fade-in duration-300">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                Boletim informativo
              </h1>
              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800 text-[11px] font-black">
                {posts.length} {posts.length === 1 ? 'publicação' : 'publicações'}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Crie, personalize o estilo avançado e publique suas edições de newsletter com o motor
              beehiiv.
            </p>
          </div>

          {canCreate && (
            <Button
              onClick={() => navigate('/comunidade/central/posts/novo/editor')}
              className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20 gap-1.5 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Novo Post (Edição Avançada)</span>
            </Button>
          )}
        </div>

        {/* Filtros e Busca */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Barra de busca */}
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar post por título..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 h-10 rounded-xl bg-card border-border/80 text-xs shadow-2xs font-medium"
            />
          </div>

          {/* Abas de filtro de status real */}
          <div className="inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border text-xs font-bold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('todos')}
              className={cn(
                'px-3 py-1.5 rounded-lg transition-all',
                statusFilter === 'todos'
                  ? 'bg-card text-foreground font-black shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Todos ({posts.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('publicado')}
              className={cn(
                'px-3 py-1.5 rounded-lg transition-all',
                statusFilter === 'publicado'
                  ? 'bg-card text-emerald-600 dark:text-emerald-400 font-black shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Publicados ({publicadosCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('agendado')}
              className={cn(
                'px-3 py-1.5 rounded-lg transition-all',
                statusFilter === 'agendado'
                  ? 'bg-card text-violet-600 dark:text-violet-400 font-black shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Agendados ({agendadosCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('rascunho')}
              className={cn(
                'px-3 py-1.5 rounded-lg transition-all',
                statusFilter === 'rascunho'
                  ? 'bg-card text-amber-600 dark:text-amber-400 font-black shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Rascunhos ({rascunhosCount})
            </button>
          </div>
        </div>

        {/* Lista de Posts */}
        <div className="space-y-3">
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center space-y-3">
              <FileText className="h-10 w-10 text-muted-foreground/40 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground">Nenhum post encontrado</h3>
                <p className="text-xs text-muted-foreground">
                  Crie sua primeira edição com estilo avançado agora mesmo.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => navigate('/comunidade/central/posts/novo/editor')}
                className="rounded-xl text-xs font-black bg-violet-600 text-white shadow-sm"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Criar post de boletim
              </Button>
            </div>
          ) : (
            filteredPosts.map((post) => (
              <div
                key={post.id}
                className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs hover:border-violet-300 dark:hover:border-violet-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Lado Esquerdo: Título, Status, Métricas */}
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-black text-foreground hover:text-violet-600 transition">
                      {post.title}
                    </span>
                    {post.status === 'agendado' ? (
                      <Badge
                        variant="outline"
                        className="bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 text-[10px] font-black"
                      >
                        Agendado para {formatScheduledDate(post.scheduled_at) || 'data futura'} 🕒
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className={
                          post.status === 'publicado'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 text-[10px] font-black'
                            : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 text-[10px] font-black'
                        }
                      >
                        {post.status === 'publicado' ? 'Publicado ●' : 'Rascunho ●'}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground font-medium">
                      {post.words_count || 0} palavras
                    </span>

                    {/* Badge de Comentários */}
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60"
                      title="Total de comentários na comunidade"
                    >
                      <MessageCircle className="h-3 w-3" />
                      {post.comments_count || 0} comentários
                    </span>

                    {/* Badge de Score de Engajamento */}
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                      title="Score de Engajamento do Artigo (0 a 100)"
                    >
                      <Sparkles className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                      Score {calculateEngagementScore(post)}/100
                    </span>
                  </div>

                  {post.subtitle && (
                    <p className="text-xs text-muted-foreground line-clamp-1">{post.subtitle}</p>
                  )}

                  {/* Mini-badges de canais de compartilhamento (Frente 3) */}
                  <PostShareBadges sharesCount={post.shares_count} postId={post.id} />

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground font-semibold pt-1">
                    <span className="flex items-center gap-1" title="Data do post no banco">
                      <Calendar className="h-3.5 w-3.5" />
                      {post.status === 'publicado' && post.published_at
                        ? `Publicado: ${formatDate(post.published_at)}`
                        : `Criado: ${formatDate(post.created)}`}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      Abertura: {post.open_rate ?? 0}%
                    </span>
                    <span className="flex items-center gap-1">
                      <MousePointerClick className="h-3.5 w-3.5" />
                      Cliques: {post.click_rate ?? 0}%
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Destinatários: {post.recipients_count ?? 0}
                    </span>
                    {/* Badge da cor do canvas e do post */}
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted border border-border text-[10px]">
                      <span
                        className="h-2 w-2 rounded-full border border-black/20"
                        style={{ backgroundColor: post.canvas_bg_color || '#6B03ED' }}
                      />
                      Canvas: {post.canvas_bg_color || '#6B03ED'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted border border-border text-[10px]">
                      <span
                        className="h-2 w-2 rounded-full border border-black/20"
                        style={{ backgroundColor: post.post_bg_color || '#F8EAFF' }}
                      />
                      Card: {post.post_bg_color || '#F8EAFF'}
                    </span>
                  </div>
                </div>

                {/* Ações */}
                <div className="flex items-center gap-2 self-start md:self-auto shrink-0 flex-wrap">
                  {/* Botão de Relatório de Engajamento */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEngagementModalPost(post)}
                    className="rounded-xl text-xs font-black gap-1.5 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                    title="Ver Relatório de Engajamento completo (KPIs, Comentários, Canais)"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Relatório</span>
                  </Button>

                  {/* Botão de Visualização Pública */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      window.open(`/comunidade/central/posts/${post.id}/visualizar`, '_blank')
                    }
                    className="rounded-xl text-xs font-bold gap-1 hover:bg-muted"
                    title="Visualizar post público"
                  >
                    <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Visualizar</span>
                  </Button>

                  {/* Se Publicado: Botão de Compartilhar (Zap & Web) e Copiar Link */}
                  {post.status === 'publicado' && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => setSharingPost(post)}
                        className="rounded-xl text-xs font-black gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                        title="Compartilhar no WhatsApp e Web"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Compartilhar</span>
                      </Button>

                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          const fullUrl = `${window.location.origin}/comunidade/central/posts/${post.id}/visualizar`
                          navigator.clipboard.writeText(fullUrl)
                          toast.success('Link público copiado!')
                        }}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                        title="Copiar link público"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}

                  {/* Botão Publicar / Despublicar */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTogglePublish(post)}
                    className={cn(
                      'rounded-xl text-xs font-bold gap-1.5',
                      post.status === 'publicado'
                        ? 'text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40 border-amber-200'
                        : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40 border-emerald-200',
                    )}
                    title={
                      post.status === 'publicado'
                        ? 'Despublicar e ocultar espelho'
                        : 'Publicar e espelhar no Feed'
                    }
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>{post.status === 'publicado' ? 'Despublicar' : 'Publicar'}</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/comunidade/central/posts/${post.id}/editor`)}
                    className="rounded-xl text-xs font-black gap-1.5 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/30"
                  >
                    <Sliders className="h-3.5 w-3.5 text-violet-600" />
                    <span>Editar</span>
                  </Button>

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(post.id)}
                    className="h-8 w-8 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    title="Excluir post"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal de Compartilhamento Web e WhatsApp */}
      {sharingPost && (
        <CentralPostShareModal
          open={Boolean(sharingPost)}
          onOpenChange={(isOpen) => !isOpen && setSharingPost(null)}
          post={{
            id: sharingPost.id,
            title: sharingPost.title,
            subtitle: sharingPost.subtitle,
            slug: sharingPost.slug,
          }}
        />
      )}

      {/* Modal de Relatório de Engajamento */}
      {engagementModalPost && (
        <CentralPostEngagementModal
          open={Boolean(engagementModalPost)}
          onOpenChange={(isOpen) => !isOpen && setEngagementModalPost(null)}
          postId={engagementModalPost.id}
          postTitle={engagementModalPost.title}
        />
      )}
    </CentralBeehiivLayout>
  )
}
