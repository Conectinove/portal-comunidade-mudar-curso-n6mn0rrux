import React, { useState, useEffect } from 'react'
import {
  Compass,
  Flame,
  Search,
  Filter,
  Users,
  Check,
  Plus,
  Loader2,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { listCommunities, toggleJoinCommunity, getCommunityAvatarUrl } from '@/services/community'
import type { CommunityRecord } from '@/types/community'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { RedditSearchDropdown } from '@/components/community/RedditSearchDropdown'
import { RedditNavSidebar } from '@/components/community/RedditNavSidebar'
import { CreateCommunityModal } from '@/components/community/CreateCommunityModal'

const CATEGORY_CHIPS = [
  'Todos',
  'Mais visitadas',
  'Tecnologia & IA',
  'Concursos & Redação',
  'Produtividade',
  'Carreiras',
  'Estudos Gerais',
]

export const ExploreCommunitiesPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { toast } = useToast()

  const [activeCategory, setActiveCategory] = useState('Todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [communities, setCommunities] = useState<CommunityRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [joinedMap, setJoinedMap] = useState<Record<string, boolean>>({})
  const [loadingJoinId, setLoadingJoinId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const isGuest = !pb.authStore.isValid
  const currentUser = pb.authStore.record as any

  useEffect(() => {
    loadCommunities()
  }, [])

  const loadCommunities = async () => {
    setLoading(true)
    try {
      const list = await listCommunities()
      setCommunities(list)

      // Se logado, carregar status de membro
      if (pb.authStore.isValid && pb.authStore.record?.id) {
        try {
          const userMembers = await pb.collection('community_members').getFullList({
            filter: `user = "${pb.authStore.record.id}"`,
          })
          const map: Record<string, boolean> = {}
          userMembers.forEach((m: any) => {
            map[m.community] = true
          })
          setJoinedMap(map)
        } catch {
          /* ignore */
        }
      }
    } catch (err) {
      console.error('Erro ao carregar comunidades:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleJoin = async (comm: CommunityRecord) => {
    if (isGuest) {
      toast({
        title: 'Faça login para se unir',
        description: 'Entre ou crie sua conta para participar das comunidades e interagir.',
        variant: 'destructive',
      })
      navigate('/login')
      return
    }

    const currentlyJoined = Boolean(joinedMap[comm.id])
    setLoadingJoinId(comm.id)
    try {
      const res = await toggleJoinCommunity(comm.id, !currentlyJoined)
      setJoinedMap((prev) => ({ ...prev, [comm.id]: res.joined }))
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === comm.id
            ? {
                ...c,
                members_count: Math.max(1, (c.members_count || 1) + (res.joined ? 1 : -1)),
              }
            : c,
        ),
      )
      toast({
        title: res.joined
          ? `Você entrou em ${comm.display_name || comm.name}!`
          : 'Você saiu da comunidade',
        description: res.joined
          ? 'Agora você tem acesso rápido a este grupo no seu feed.'
          : 'Você não é mais membro desta comunidade.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao alterar membro',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoadingJoinId(null)
    }
  }

  // Filtragem por busca e categoria
  const filteredCommunities = communities.filter((comm) => {
    const matchesSearch =
      !searchQuery.trim() ||
      comm.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comm.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comm.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comm.slug?.toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchesSearch) return false

    if (activeCategory === 'Todos') return true
    if (activeCategory === 'Mais visitadas')
      return (comm.members_count || 0) >= 300 || comm.is_official
    if (activeCategory === 'Tecnologia & IA') {
      return (
        comm.category === 'tecnologia' ||
        comm.slug.includes('ia') ||
        comm.slug.includes('tech') ||
        comm.slug.includes('dev')
      )
    }
    if (activeCategory === 'Concursos & Redação') {
      return (
        comm.category === 'redacao' ||
        comm.category === 'concursos' ||
        comm.slug.includes('concursos') ||
        comm.slug.includes('redacao')
      )
    }
    if (activeCategory === 'Produtividade') {
      return (
        comm.category === 'geral' || comm.slug.includes('office') || comm.slug.includes('excel')
      )
    }
    if (activeCategory === 'Carreiras') {
      return comm.category === 'carreira' || comm.slug.includes('carreiras')
    }
    return true
  })

  // Agrupamentos estilizados inspirados na captura do Reddit (Recomendado para você, Tecnologia, Estudos)
  const recommendedList = filteredCommunities.slice(0, 6)
  const otherList = filteredCommunities.slice(6)

  return (
    <div className="min-h-screen bg-background text-foreground pb-16">
      {/* Top Bar com Busca Estilo Reddit */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border px-4 py-2.5 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigate('/comunidade/feed')}
              className="rounded-full gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar ao Feed</span>
            </Button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>/</span>
              <span className="font-bold text-foreground">Explorar comunidades</span>
            </div>
          </div>

          <RedditSearchDropdown
            placeholder="Buscar comunidades e tópicos..."
            onSearchSubmit={(q) => setSearchQuery(q)}
            className="hidden md:block max-w-md"
          />

          <Button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="rounded-full text-xs font-bold gap-1.5 h-8 px-3.5 bg-primary text-primary-foreground shadow-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Criar comunidade</span>
          </Button>
        </div>
      </div>

      {/* Layout com Sidebar e Conteúdo Central */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex gap-6">
        {/* Sidebar Esquerda Estilo Reddit */}
        <div className="hidden lg:block shrink-0">
          <div className="sticky top-20">
            <RedditNavSidebar
              isAdmin={currentUser?.role === 'admin'}
              user={currentUser}
              onOpenCreateCommunity={() => setShowCreateModal(true)}
              isGuest={isGuest}
            />
          </div>
        </div>

        {/* Conteúdo Principal */}
        <main className="flex-1 min-w-0 max-w-4xl space-y-6">
          {/* Título Estilo Captura do Reddit: "Explore comunidades" */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              Explore comunidades
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Conecte-se com grupos de estudo por matéria, concursos, tecnologia, redação e
              carreiras.
            </p>
          </div>

          {/* Chips de Categoria no topo (estilo captura do Reddit: Todos, Mais visitadas, Tecnologia...) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORY_CHIPS.map((cat) => {
              const active = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-foreground text-background shadow-xs'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          {/* Busca mobile inline */}
          <div className="md:hidden">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar por nome ou tema..."
                className="w-full bg-muted/50 border border-border rounded-full pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden"
              />
            </div>
          </div>

          {/* Estado de Carregamento */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="text-xs font-semibold">Carregando comunidades do portal...</span>
            </div>
          ) : filteredCommunities.length === 0 ? (
            <div className="p-8 text-center rounded-3xl border border-dashed border-border bg-card">
              <Compass className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
              <h3 className="text-sm font-bold text-foreground">Nenhuma comunidade encontrada</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Tente ajustar os filtros ou crie a primeira comunidade sobre este assunto!
              </p>
              <Button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="mt-4 rounded-full text-xs font-bold gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar comunidade agora
              </Button>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Seção 1: Recomendado para você (Grid de 2 colunas como na captura) */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-foreground">
                    Recomendado para você
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {recommendedList.map((comm) => {
                    const isJoined = Boolean(joinedMap[comm.id])
                    const weeklyVisitors =
                      (comm.members_count || 1) >= 1000
                        ? `${((comm.members_count || 1) / 1000).toFixed(1).replace('.', ',')} mil`
                        : `${comm.members_count || 1}`

                    return (
                      <div
                        key={comm.id}
                        onClick={() => navigate(`/comunidade/feed?comunidade=${comm.slug}`)}
                        className="group flex flex-col justify-between p-3.5 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all cursor-pointer"
                      >
                        <div>
                          {/* Cabeçalho do Card com Avatar e Botão Unir-se */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {(() => {
                                const avatar = getCommunityAvatarUrl(comm)
                                return (
                                  <div
                                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 shadow-xs ring-1 ring-border overflow-hidden"
                                    style={{ backgroundColor: comm.theme_color || '#8b5cf6' }}
                                  >
                                    {avatar ? (
                                      <img
                                        src={avatar}
                                        alt={comm.display_name || comm.name}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      comm.icon || 'MC'
                                    )}
                                  </div>
                                )
                              })()}
                              <div className="min-w-0">
                                <h3 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                  {comm.display_name || comm.name}
                                </h3>
                                <span className="text-[11px] text-muted-foreground font-semibold block truncate">
                                  r/{comm.slug}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={loadingJoinId === comm.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleJoin(comm)
                              }}
                              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors ${
                                isJoined
                                  ? 'bg-muted text-foreground border border-border hover:bg-destructive/10 hover:text-destructive'
                                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
                              }`}
                            >
                              {loadingJoinId === comm.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : isJoined ? (
                                <span className="inline-flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-500" />
                                  Unido
                                </span>
                              ) : (
                                'Unir-se'
                              )}
                            </button>
                          </div>

                          {/* Estatística: visitantes semanais */}
                          <div className="mt-2 text-[11px] text-muted-foreground font-medium">
                            <span className="font-bold text-foreground">{weeklyVisitors}</span>{' '}
                            visitantes semanais
                          </div>

                          {/* Descrição em 2 linhas */}
                          <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {comm.description ||
                              'Comunidade oficial de alunos e mestres do portal.'}
                          </p>
                        </div>

                        {/* Tag de categoria / oficial */}
                        <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="capitalize">{comm.category || 'Estudos'}</span>
                          <span className="text-primary font-bold group-hover:underline inline-flex items-center gap-0.5">
                            Ver feed <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Seção 2: Todas as Comunidades / Mais Grupos */}
              {otherList.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <h2 className="text-sm font-black uppercase tracking-wider text-foreground">
                      Mais Comunidades do Portal
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    {otherList.map((comm) => {
                      const isJoined = Boolean(joinedMap[comm.id])
                      return (
                        <div
                          key={comm.id}
                          onClick={() => navigate(`/comunidade/feed?comunidade=${comm.slug}`)}
                          className="group flex flex-col justify-between p-3.5 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all cursor-pointer"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {(() => {
                                  const avatar = getCommunityAvatarUrl(comm)
                                  return (
                                    <div
                                      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 shadow-xs ring-1 ring-border overflow-hidden"
                                      style={{ backgroundColor: comm.theme_color || '#8b5cf6' }}
                                    >
                                      {avatar ? (
                                        <img
                                          src={avatar}
                                          alt={comm.display_name || comm.name}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        comm.icon || 'MC'
                                      )}
                                    </div>
                                  )
                                })()}
                                <div className="min-w-0">
                                  <h3 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                    {comm.display_name || comm.name}
                                  </h3>
                                  <span className="text-[11px] text-muted-foreground font-semibold block truncate">
                                    r/{comm.slug}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                disabled={loadingJoinId === comm.id}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleToggleJoin(comm)
                                }}
                                className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors ${
                                  isJoined
                                    ? 'bg-muted text-foreground border border-border hover:bg-destructive/10 hover:text-destructive'
                                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                                }`}
                              >
                                {loadingJoinId === comm.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : isJoined ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Check className="w-3 h-3 text-emerald-500" />
                                    Unido
                                  </span>
                                ) : (
                                  'Unir-se'
                                )}
                              </button>
                            </div>

                            <p className="mt-2 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                              {comm.description ||
                                'Comunidade ativa de troca de experiências e simulados.'}
                            </p>
                          </div>

                          <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{comm.members_count || 1} membros</span>
                            <span className="text-primary font-bold group-hover:underline inline-flex items-center gap-0.5">
                              Acessar <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modal Criar Comunidade */}
      {!isGuest && (
        <CreateCommunityModal
          open={showCreateModal}
          onOpenChange={setShowCreateModal}
          onCreated={(newComm) => {
            setShowCreateModal(false)
            toast({
              title: 'Comunidade criada com sucesso!',
              description: `A comunidade r/${newComm.slug} já está disponível.`,
            })
            loadCommunities()
            navigate(`/comunidade/feed?comunidade=${newComm.slug}`)
          }}
        />
      )}
    </div>
  )
}
export default ExploreCommunitiesPage
