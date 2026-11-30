import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Compass,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Megaphone,
  MessageSquare,
  Video,
  BookOpen,
  DollarSign,
  Search,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Users,
  Award,
  Layers,
  Globe,
  Sliders,
  Plus,
  Wand2,
  Lock,
  Edit3,
  Trash2,
  Eye,
  RefreshCw,
} from 'lucide-react'
import { EmptyState, ErrorState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { toast } from '@/hooks/use-toast'
import {
  type PortaisHubConfig,
  type PortalEmbedCard,
  DEFAULT_PORTAIS_HUB_CONFIG,
  getPortaisHubConfig,
  savePortaisHubConfig,
  deletePortalEmbedCard,
} from '@/services/portaisHubService'
import { PortalEmbedViewerModal } from '@/components/portais/PortalEmbedViewerModal'
import { EdicaoAvancadaPortaisModal } from '@/components/portais/EdicaoAvancadaPortaisModal'
import { PortalEmbedCardModal } from '@/components/portais/PortalEmbedCardModal'
import { IaMasterAssistantModal } from '@/components/common/IaMasterAssistantModal'
import { PortaisStatsDashboard } from '@/components/portais/PortaisStatsDashboard'
import { PortalItemCommentsModal } from '@/components/portais/PortalItemCommentsModal'
import { countPortalCommentsByItem } from '@/services/portalCommentsService'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'

interface PortalCardItem {
  id: string
  title: string
  subtitle: string
  description: string
  path: string
  isExternal?: boolean
  embedUrl?: string
  icon: React.ComponentType<{ className?: string }>
  badge: string
  badgeVariant?: 'default' | 'secondary' | 'outline'
  tag: string
  accentColor: string
  glowColor: string
  stats: string
  courseSlug?: string
  hasSalesPage?: boolean
  category: 'vendas' | 'catalogo' | 'embed'
}

// Cards nativos fixos do ecossistema
const NATIVE_PORTAIS: PortalCardItem[] = [
  {
    id: 'venda-cursos',
    title: 'Portal de Vendas de Cursos',
    subtitle: 'Venda Cursos · Formações Completas',
    description:
      'Página oficial de vendas das principais carreiras do portal: SERPRÓ, Informática Essencial e Redação 1000 com checkout integrado.',
    path: '/venda-cursos',
    icon: ShoppingBag,
    badge: 'Vendas Ativas',
    tag: 'Carreiras Oficiais',
    accentColor: 'from-amber-500 to-orange-600',
    glowColor: 'rgba(245, 158, 11, 0.25)',
    stats: '3 Carreiras Principais',
    courseSlug: 'serpro',
    hasSalesPage: true,
    category: 'vendas',
  },
  {
    id: 'marketplace-digital',
    title: 'Marketplace Digital',
    subtitle: 'Formação em Vendas & Escala',
    description:
      'Portal temático de aceleração para criar, posicionar e escalar infoprodutos e serviços digitais em múltiplos canais de venda.',
    path: '/marketplace-digital',
    icon: DollarSign,
    badge: 'Página de Vendas',
    tag: 'Empreendedorismo',
    accentColor: 'from-violet-500 to-purple-600',
    glowColor: 'rgba(139, 92, 246, 0.25)',
    stats: '60h Certificadas',
    courseSlug: 'marketplace-digital',
    hasSalesPage: true,
    category: 'vendas',
  },
  {
    id: 'afiliados-pro',
    title: 'Portal de Afiliados Pro',
    subtitle: 'Comissões & Tráfego Direto',
    description:
      'Página dedicada à formação profissional de afiliados: estratégias de tráfego pago, esteira de produtos e escala com alta comissão.',
    path: '/afiliados',
    icon: Megaphone,
    badge: 'Página de Vendas',
    tag: 'Tráfego & Performance',
    accentColor: 'from-pink-500 to-rose-600',
    glowColor: 'rgba(236, 72, 153, 0.25)',
    stats: '40h de Conteúdo',
    courseSlug: 'afiliados-pro',
    hasSalesPage: true,
    category: 'vendas',
  },
  {
    id: 'lancamento-digital',
    title: 'Portal Lançamento Digital',
    subtitle: 'Método de Lançamento 6 em 7',
    description:
      'Portal temático voltado a experts, coprodutores e estrategistas que realizam lançamentos digitais de alto impacto.',
    path: '/lancamento',
    icon: Sparkles,
    badge: 'Página de Vendas',
    tag: 'Estratégia Digital',
    accentColor: 'from-blue-500 to-cyan-600',
    glowColor: 'rgba(14, 165, 233, 0.25)',
    stats: '80h Intensivas',
    courseSlug: 'lancamento-digital',
    hasSalesPage: true,
    category: 'vendas',
  },
  {
    id: 'webinar-alta-conversao',
    title: 'Portal Webinários de Conversão',
    subtitle: 'Vendas ao Vivo & Apresentações',
    description:
      'Página temática sobre estruturação de webinários ao vivo, pitch de vendas irresistível e quebra de objeções em tempo real.',
    path: '/webinar',
    icon: Video,
    badge: 'Página de Vendas',
    tag: 'Pitch & Conversão',
    accentColor: 'from-emerald-500 to-teal-600',
    glowColor: 'rgba(16, 185, 129, 0.25)',
    stats: '30h Práticas',
    courseSlug: 'webinar-alta-conversao',
    hasSalesPage: true,
    category: 'vendas',
  },
  {
    id: 'catalogo-geral',
    title: 'Catálogo Geral de Cursos',
    subtitle: 'Todas as Formações Mudar Curso',
    description:
      'Acesse a lista completa com todas as formações, trilhas de aprendizagem, materiais complementares e sala de aula interativa.',
    path: '/catalogo',
    icon: BookOpen,
    badge: 'Catálogo Geral',
    tag: 'Biblioteca Completa',
    accentColor: 'from-indigo-500 to-violet-600',
    glowColor: 'rgba(99, 102, 241, 0.25)',
    stats: '35+ Cursos Disponíveis',
    hasSalesPage: false,
    category: 'catalogo',
  },
]

export const Portais: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const isAdminMaster = canAccessAdvancedEdition(user)

  // Configurações persistidas
  const [hubConfig, setHubConfig] = useState<PortaisHubConfig>(DEFAULT_PORTAIS_HUB_CONFIG)
  const [isLoadingConfig, setIsLoadingConfig] = useState(true)
  const [configError, setConfigError] = useState(false)

  // Contagens de comentários por registro (agrupadas, sem N+1)
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({})

  // Modo de Edição Avançada (exclusivo para admin_master)
  const [isAdvancedEditMode, setIsAdvancedEditMode] = useState(false)
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false)
  const [isNewEmbedModalOpen, setIsNewEmbedModalOpen] = useState(false)
  const [editingEmbedCard, setEditingEmbedCard] = useState<PortalEmbedCard | null>(null)

  // IA Master Assistant Modal
  const [isIaAssistantOpen, setIsIaAssistantOpen] = useState(false)

  // Visualizador de Embed (Iframe com modal)
  const [activeEmbedViewer, setActiveEmbedViewer] = useState<{
    open: boolean
    title: string
    url: string
    badge?: string
    description?: string
  }>({
    open: false,
    title: '',
    url: '',
  })

  // Filtro de busca e categoria
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<
    'todos' | 'vendas' | 'catalogo' | 'embed'
  >('todos')

  // Carrega configurações iniciais
  useEffect(() => {
    let isMounted = true
    async function loadData() {
      try {
        const cfg = await getPortaisHubConfig()
        if (isMounted) {
          setHubConfig(cfg)
          setConfigError(false)
        }
      } catch (err) {
        console.warn('Erro ao carregar portais_hub_config:', err)
        // O serviço já cai no DEFAULT com localStorage; marca erro para o
        // visitante poder tentar novamente se até o fallback falhar.
        if (isMounted) setConfigError(true)
      } finally {
        if (isMounted) {
          setIsLoadingConfig(false)
        }
      }
    }
    loadData()
    return () => {
      isMounted = false
    }
  }, [])

  // Converte cards de embed configurados em PortalCardItem
  const embedPortalCards = useMemo<PortalCardItem[]>(() => {
    if (!hubConfig?.embedCards) return []
    return hubConfig.embedCards
      .filter((card) => card.active !== false)
      .map((card) => ({
        id: card.id,
        title: card.title,
        subtitle: card.tag || 'Página Externa Incorporada',
        description: card.description || 'Ambiente externo integrado via iframe no portal.',
        path: card.url,
        isExternal: true,
        embedUrl: card.url,
        icon: Globe,
        badge: card.badge || 'Embed',
        tag: card.tag || 'Página Incorporada',
        accentColor: 'from-violet-600 to-fuchsia-600',
        glowColor: card.accentColor || 'rgba(139, 92, 246, 0.3)',
        stats: 'Visualização Integrada',
        hasSalesPage: false,
        category: 'embed',
      }))
  }, [hubConfig.embedCards])

  // Todos os cards combinados
  const allCards = useMemo(() => {
    return [...NATIVE_PORTAIS, ...embedPortalCards]
  }, [embedPortalCards])

  // Filtragem por busca e categoria
  const filteredCards = useMemo(() => {
    return allCards.filter((card) => {
      const matchesCategory = selectedCategory === 'todos' || card.category === selectedCategory
      const query = searchQuery.toLowerCase().trim()
      const matchesQuery =
        !query ||
        card.title.toLowerCase().includes(query) ||
        card.subtitle.toLowerCase().includes(query) ||
        card.description.toLowerCase().includes(query) ||
        card.tag.toLowerCase().includes(query)
      return matchesCategory && matchesQuery
    })
  }, [allCards, selectedCategory, searchQuery])

  // Seções organizadas
  const vendasCards = useMemo(
    () => filteredCards.filter((c) => c.category === 'vendas'),
    [filteredCards],
  )
  const catalogoCards = useMemo(
    () => filteredCards.filter((c) => c.category === 'catalogo'),
    [filteredCards],
  )
  const embedsCards = useMemo(
    () => filteredCards.filter((c) => c.category === 'embed'),
    [filteredCards],
  )

  // Contagem de comentários de TODOS os registros em uma única chamada
  // (uma listagem paginada, agrupada no cliente — sem N+1 por card).
  const handleCommentCountsLoad = (map: Record<string, number>) => {
    setCommentCounts((prev) => ({ ...prev, ...map }))
  }

  useEffect(() => {
    let isMounted = true
    countPortalCommentsByItem(allCards.map((c) => c.id)).then((map) => {
      if (isMounted) handleCommentCountsLoad(map)
    })
    return () => {
      isMounted = false
    }
  }, [allCards, handleCommentCountsLoad])

  // Abertura de embed
  const handleOpenEmbed = (card: PortalCardItem) => {
    if (card.embedUrl) {
      setActiveEmbedViewer({
        open: true,
        title: card.title,
        url: card.embedUrl,
        badge: card.badge,
        description: card.description,
      })
    }
  }

  // Ação ao salvar nova configuração
  const handleSaveConfig = async (newConfig: PortaisHubConfig) => {
    await savePortaisHubConfig(newConfig)
    setHubConfig(newConfig)
  }

  // Salvar novo card ou edição de embed
  const handleSaveEmbedCard = async (savedCard: PortalEmbedCard) => {
    const existingIndex = hubConfig.embedCards.findIndex((c) => c.id === savedCard.id)
    let updatedCards: PortalEmbedCard[]
    if (existingIndex >= 0) {
      updatedCards = hubConfig.embedCards.map((c, i) => (i === existingIndex ? savedCard : c))
    } else {
      updatedCards = [...hubConfig.embedCards, savedCard]
    }

    const updatedConfig: PortaisHubConfig = {
      ...hubConfig,
      embedCards: updatedCards,
    }

    await savePortaisHubConfig(updatedConfig)
    setHubConfig(updatedConfig)
    toast({
      title: 'Página incorporada com sucesso!',
      description: 'O card já está visível na grade do hub de portais.',
    })
  }

  // Deletar card de embed
  const handleDeleteEmbedCard = async (cardId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta página incorporada?')) {
      return
    }
    try {
      const updatedConfig = await deletePortalEmbedCard(cardId)
      setHubConfig(updatedConfig)
      toast({
        title: 'Card removido com sucesso!',
        description: 'A página incorporada foi removida da grade.',
      })
    } catch {
      toast({
        title: 'Erro ao remover',
        description: 'Não foi possível excluir o card.',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 via-white to-zinc-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 text-zinc-900 dark:text-zinc-100 pb-20">
      {/* BARRA FLUTUANTE DE EDIÇÃO AVANÇADA (EXCLUSIVA PARA ADMIN_MASTER) */}
      {isAdminMaster && (
        <aside
          aria-label="Controles de Edição Avançada do Hub de Portais"
          className="sticky top-0 z-40 bg-zinc-950/95 text-white border-b border-violet-500/30 backdrop-blur-md px-4 py-2.5 shadow-xl transition-all"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <Badge className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-black text-[10px] uppercase tracking-wider px-2 py-0.5">
                Admin Master
              </Badge>
              <span className="font-bold text-zinc-200 hidden sm:inline">
                Edição Avançada do Hub de Portais
              </span>
              <span className="text-zinc-400 text-[11px] hidden md:inline">
                · Incorporar páginas externas por embed & assistência IA
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setEditingEmbedCard({
                    id: `embed-${Date.now()}`,
                    title: '',
                    description: '',
                    category: 'externo',
                    url: 'https://',
                    iconName: 'Globe',
                    badge: 'Embed',
                    tag: 'Página Externa',
                    accentColor: '#8b5cf6',
                    active: true,
                    order: hubConfig.embedCards.length + 1,
                  })
                  setIsNewEmbedModalOpen(true)
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-8 px-3 rounded-xl shadow-xs gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Incorporar Página (Embed)</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => setIsIaAssistantOpen(true)}
                className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:opacity-95 text-white font-bold text-xs h-8 px-3 rounded-xl shadow-xs gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>IA Master</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => setIsConfigModalOpen(true)}
                className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs h-8 px-3 rounded-xl border border-zinc-700 gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-violet-400" />
                <span>Painel de Edição</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsAdvancedEditMode(!isAdvancedEditMode)}
                className={`h-8 px-2.5 text-xs font-bold rounded-xl ${
                  isAdvancedEditMode
                    ? 'bg-violet-950 text-violet-300 border border-violet-500/40'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5 mr-1" />
                {isAdvancedEditMode ? 'Ocultar Controles Inline' : 'Controles Inline'}
              </Button>
            </div>
          </div>
        </aside>
      )}

      {/* HERO REFINADO DO HUB */}
      <section className="relative overflow-hidden pt-10 sm:pt-14 pb-12 sm:pb-16 border-b border-zinc-200/80 dark:border-zinc-800/80">
        {/* Glows de fundo sutis */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-500/10 dark:bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-10 right-1/4 w-96 h-96 bg-fuchsia-500/10 dark:bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100/80 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-bold tracking-wide shadow-xs">
              <Compass className="w-3.5 h-3.5" />
              <span>{hubConfig.hero.badge || 'Hub Oficial de Acesso Rápido'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-900 dark:text-white leading-[1.15]">
              {hubConfig.hero.title || 'Portais & Ecossistema Mudar Curso'}
            </h1>

            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 max-w-2xl mx-auto leading-relaxed">
              {hubConfig.hero.subtitle ||
                'Acesse nossos portais oficiais de vendas, áreas temáticas integradas, catálogo completo e páginas externas incorporadas em um único ambiente.'}
            </p>

            {/* BARRA DE PESQUISA & FILTRO RÁPIDO */}
            <div className="pt-4 max-w-xl mx-auto space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    hubConfig.hero.searchPlaceholder ||
                    'Buscar portal por nome, objetivo ou categoria...'
                  }
                  className="pl-10 pr-4 h-11 rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm text-sm focus-visible:ring-violet-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 font-bold"
                  >
                    Limpar
                  </button>
                )}
              </div>

              {/* Botões de Categoria */}
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <Button
                  type="button"
                  variant={selectedCategory === 'todos' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('todos')}
                  className={`h-8 text-xs font-bold rounded-xl ${
                    selectedCategory === 'todos'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white'
                      : 'text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  Todos ({allCards.length})
                </Button>
                <Button
                  type="button"
                  variant={selectedCategory === 'vendas' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('vendas')}
                  className={`h-8 text-xs font-bold rounded-xl ${
                    selectedCategory === 'vendas'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white'
                      : 'text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <ShoppingBag className="w-3 h-3 mr-1" />
                  Portais de Vendas ({NATIVE_PORTAIS.filter((c) => c.category === 'vendas').length})
                </Button>
                <Button
                  type="button"
                  variant={selectedCategory === 'catalogo' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('catalogo')}
                  className={`h-8 text-xs font-bold rounded-xl ${
                    selectedCategory === 'catalogo'
                      ? 'bg-violet-600 hover:bg-violet-700 text-white'
                      : 'text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <BookOpen className="w-3 h-3 mr-1" />
                  Catálogo
                </Button>
                {embedPortalCards.length > 0 && (
                  <Button
                    type="button"
                    variant={selectedCategory === 'embed' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory('embed')}
                    className={`h-8 text-xs font-bold rounded-xl ${
                      selectedCategory === 'embed'
                        ? 'bg-violet-600 hover:bg-violet-700 text-white'
                        : 'text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    <Globe className="w-3 h-3 mr-1" />
                    Páginas Incorporadas ({embedPortalCards.length})
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTEÚDO PRINCIPAL DO HUB ORGANIZADO EM SEÇÕES */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12 space-y-14">
        {/* SKELETON ENQUANTO A CONFIGURAÇÃO DO HUB CARREGA */}
        {isLoadingConfig && (
          <section aria-label="Carregando configuração do hub de portais" className="space-y-4">
            <SkeletonCardRows rows={6} />
          </section>
        )}

        {/* ERRO AO CARREGAR CONFIGURAÇÃO DO HUB */}
        {!isLoadingConfig && configError && (
          <section aria-label="Erro ao carregar o hub de portais">
            <ErrorState
              title="Não foi possível carregar o hub de portais"
              description="Verifique sua conexão e tente novamente. Se persistir, contate o administrador do portal."
              onRetry={() => {
                setConfigError(false)
                setIsLoadingConfig(true)
                getPortaisHubConfig()
                  .then((cfg) => {
                    setHubConfig(cfg)
                  })
                  .catch(() => setConfigError(true))
                  .finally(() => setIsLoadingConfig(false))
              }}
            />
          </section>
        )}

        {/* SEÇÃO 0: DASHBOARD DE ESTATÍSTICAS (ADMIN MASTER) */}
        {!isLoadingConfig && isAdminMaster && (
          <section className="space-y-4" aria-label="Estatísticas dos portais">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400">
                <Layers className="w-4 h-4" />
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                Estatísticas dos Portais
              </h2>
            </div>
            <PortaisStatsDashboard hubConfig={hubConfig} />
          </section>
        )}

        {/* SEÇÃO 1: PORTAIS DE VENDAS & CAMPANHAS ATIVAS */}
        {!isLoadingConfig &&
          (selectedCategory === 'todos' || selectedCategory === 'vendas') &&
          vendasCards.length > 0 && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200/70 dark:border-zinc-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      <ShoppingBag className="w-4 h-4" />
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                      {hubConfig.sections.vendasTitle || 'Portais de Vendas & Campanhas Ativas'}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    {hubConfig.sections.vendasSubtitle ||
                      'Landing pages de alta conversão para programas de aceleração e carreiras'}
                  </p>
                </div>

                <Badge className="self-start sm:self-auto bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold">
                  Checkouts Oficiais Asaas
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {vendasCards.map((card) => (
                  <PortalCard
                    key={card.id}
                    card={card}
                    onOpenEmbed={handleOpenEmbed}
                    commentsCount={commentCounts[card.id] ?? 0}
                    onCommentsCountChange={handleCommentCountsLoad}
                    isAdvancedMode={isAdvancedEditMode && isAdminMaster}
                    onEditEmbed={(id) => {
                      const found = hubConfig.embedCards.find((c) => c.id === id)
                      if (found) {
                        setEditingEmbedCard(found)
                        setIsNewEmbedModalOpen(true)
                      }
                    }}
                    onDeleteEmbed={handleDeleteEmbedCard}
                  />
                ))}
              </div>
            </section>
          )}

        {/* SEÇÃO 2: PÁGINAS INCORPORADAS (EMBED) */}
        {!isLoadingConfig &&
          (selectedCategory === 'todos' || selectedCategory === 'embed') &&
          (embedsCards.length > 0 || (isAdminMaster && isAdvancedEditMode)) && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200/70 dark:border-zinc-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                      <Globe className="w-4 h-4" />
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                      {hubConfig.sections.embedsTitle || 'Páginas & Portais Incorporados (Embed)'}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    {hubConfig.sections.embedsSubtitle ||
                      'Ambientes externos e ferramentas incorporadas com navegação em tela cheia'}
                  </p>
                </div>

                {isAdminMaster && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setEditingEmbedCard({
                        id: `embed-${Date.now()}`,
                        title: '',
                        description: '',
                        category: 'externo',
                        url: 'https://',
                        iconName: 'Globe',
                        badge: 'Embed',
                        tag: 'Página Externa',
                        accentColor: '#8b5cf6',
                        active: true,
                        order: hubConfig.embedCards.length + 1,
                      })
                      setIsNewEmbedModalOpen(true)
                    }}
                    className="self-start sm:self-auto bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-3 rounded-xl gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Embed</span>
                  </Button>
                )}
              </div>

              {embedsCards.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30">
                  <Globe className="w-8 h-8 mx-auto text-zinc-400 mb-2" />
                  <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                    Nenhuma página incorporada adicionada ainda.
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Adicione links de portais externos pelo modo de Edição Avançada.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {embedsCards.map((card) => (
                    <PortalCard
                      key={card.id}
                      card={card}
                      onOpenEmbed={handleOpenEmbed}
                      commentsCount={commentCounts[card.id] ?? 0}
                      onCommentsCountChange={handleCommentCountsLoad}
                      isAdvancedMode={isAdvancedEditMode && isAdminMaster}
                      onEditEmbed={(id) => {
                        const found = hubConfig.embedCards.find((c) => c.id === id)
                        if (found) {
                          setEditingEmbedCard(found)
                          setIsNewEmbedModalOpen(true)
                        }
                      }}
                      onDeleteEmbed={handleDeleteEmbedCard}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

        {/* SEÇÃO 3: EXPLORAR CATÁLOGO & COMUNIDADE */}
        {!isLoadingConfig &&
          (selectedCategory === 'todos' || selectedCategory === 'catalogo') &&
          catalogoCards.length > 0 && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200/70 dark:border-zinc-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
                      {hubConfig.sections.catalogoTitle || 'Explorar Catálogo & Comunidade'}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    {hubConfig.sections.catalogoSubtitle ||
                      'Catálogo de formações com certificação e sala de aula'}
                  </p>
                </div>

                <Badge className="self-start sm:self-auto bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 text-xs font-bold">
                  Acesso de Alunos & Comunidade
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {catalogoCards.map((card) => (
                  <PortalCard
                    key={card.id}
                    card={card}
                    onOpenEmbed={handleOpenEmbed}
                    commentsCount={commentCounts[card.id] ?? 0}
                    onCommentsCountChange={handleCommentCountsLoad}
                    isAdvancedMode={isAdvancedEditMode && isAdminMaster}
                    onEditEmbed={(id) => {
                      const found = hubConfig.embedCards.find((c) => c.id === id)
                      if (found) {
                        setEditingEmbedCard(found)
                        setIsNewEmbedModalOpen(true)
                      }
                    }}
                    onDeleteEmbed={handleDeleteEmbedCard}
                  />
                ))}
              </div>
            </section>
          )}

        {/* NENHUM RESULTADO NA BUSCA */}
        {!isLoadingConfig && !configError && filteredCards.length === 0 && (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title={`Nenhum portal encontrado para "${searchQuery}"`}
            description='Tente pesquisar com outro termo ou selecione a categoria "Todos" para exibir a lista completa.'
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCategory('todos')
                }}
                className="text-xs font-bold rounded-xl"
              >
                Restaurar Lista Completa
              </Button>
            }
          />
        )}
      </main>

      {/* MODAL 1: VISUALIZADOR DE PÁGINA INCORPORADA (EMBED VIEWER) */}
      <PortalEmbedViewerModal
        open={activeEmbedViewer.open}
        onOpenChange={(open) => setActiveEmbedViewer((prev) => ({ ...prev, open }))}
        title={activeEmbedViewer.title}
        url={activeEmbedViewer.url}
        badge={activeEmbedViewer.badge}
        description={activeEmbedViewer.description}
      />

      {/* MODAL 2: PAINEL DE EDIÇÃO AVANÇADA COMPLETO (ADMIN MASTER) */}
      <EdicaoAvancadaPortaisModal open={isConfigModalOpen} onOpenChange={setIsConfigModalOpen} />

      {/* MODAL 3: INCORPORAR NOVO CARD DE EMBED RÁPIDO (ADMIN MASTER) */}
      <PortalEmbedCardModal
        open={isNewEmbedModalOpen}
        onOpenChange={setIsNewEmbedModalOpen}
        initialCard={editingEmbedCard}
        onSaveCard={handleSaveEmbedCard}
        onOpenIaHelper={() => {
          setIsNewEmbedModalOpen(false)
          setIsIaAssistantOpen(true)
        }}
      />

      {/* MODAL 4: IA MASTER ASSISTENTE (REAPROVEITADO) */}
      <IaMasterAssistantModal
        open={isIaAssistantOpen}
        onOpenChange={setIsIaAssistantOpen}
        title="IA Master · Otimizar Conteúdo do Hub de Portais"
        description="Gere títulos persuasivos, slogans modernos e descrições claras para enriquecer o hub de portais. Edite antes de aplicar."
        contextType="landing_copy"
        initialContext={hubConfig.hero.title}
        currentContent={`${hubConfig.hero.title}\n\n${hubConfig.hero.subtitle}`}
        quickPrompts={[
          'Criar chamada executiva convidando alunos e afiliados a explorar os portais de vendas',
          'Sugerir slogan moderno para o ecossistema integrado Mudar Curso',
          'Gerar descrição clara para páginas externas e ferramentas incorporadas no hub',
        ]}
        onApply={(refinedContent) => {
          const lines = refinedContent.split('\n').filter((l) => l.trim().length > 0)
          const newTitle = lines[0] ? lines[0].replace(/^#+\s*/, '') : hubConfig.hero.title
          const newSub = lines.slice(1).join(' ') || hubConfig.hero.subtitle

          const updatedConfig: PortaisHubConfig = {
            ...hubConfig,
            hero: {
              ...hubConfig.hero,
              title: newTitle.substring(0, 90),
              subtitle: newSub.substring(0, 240),
            },
          }
          handleSaveConfig(updatedConfig)
          toast({
            title: 'Hero atualizado pela IA Master!',
            description: 'As alterações foram salvas automaticamente.',
          })
        }}
      />
    </div>
  )
}

/**
 * Componente de Card Individual do Hub de Portais
 */
interface PortalCardProps {
  card: PortalCardItem
  onOpenEmbed: (card: PortalCardItem) => void
  commentsCount: number
  onCommentsCountChange: (map: Record<string, number>) => void
  isAdvancedMode?: boolean
  onEditEmbed?: (id: string) => void
  onDeleteEmbed?: (id: string) => void
}

const PortalCard: React.FC<PortalCardProps> = ({
  card,
  onOpenEmbed,
  commentsCount,
  onCommentsCountChange,
  isAdvancedMode,
  onEditEmbed,
  onDeleteEmbed,
}) => {
  const IconComponent = card.icon
  const [isCommentsOpen, setIsCommentsOpen] = useState(false)

  return (
    <div className="group relative rounded-3xl p-6 bg-white dark:bg-zinc-900/80 border border-zinc-200/90 dark:border-zinc-800/90 hover:border-violet-300 dark:hover:border-violet-700 transition-all duration-300 hover:shadow-xl dark:hover:shadow-2xl dark:hover:shadow-violet-950/20 flex flex-col justify-between overflow-hidden">
      {/* Glow de fundo no hover */}
      <div
        className="absolute -right-12 -top-12 w-36 h-36 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl pointer-events-none"
        style={{ backgroundColor: card.glowColor }}
      />

      {/* Ações inline em modo de Edição Avançada para embeds */}
      {isAdvancedMode && card.isExternal && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-zinc-950/90 border border-zinc-700/80 rounded-xl p-1 shadow-lg backdrop-blur-xs">
          {onEditEmbed && (
            <button
              type="button"
              onClick={() => onEditEmbed(card.id)}
              className="p-1.5 text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition"
              title="Editar Embed"
            >
              <Edit3 className="w-3.5 h-3.5 text-violet-400" />
            </button>
          )}
          {onDeleteEmbed && (
            <button
              type="button"
              onClick={() => onDeleteEmbed(card.id)}
              className="p-1.5 text-zinc-300 hover:text-rose-400 hover:bg-zinc-800 rounded-lg transition"
              title="Excluir Embed"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            </button>
          )}
        </div>
      )}

      <div>
        {/* Topo: Ícone + Badges */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div
            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.accentColor} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-300 shrink-0`}
          >
            <IconComponent className="w-6 h-6" />
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <Badge className="bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/80 text-[10px] font-black uppercase tracking-wider">
              {card.badge}
            </Badge>
            <span className="text-[10px] text-zinc-400 font-semibold">{card.tag}</span>
          </div>
        </div>

        {/* Título e Subtítulo */}
        <div className="space-y-1 mb-2.5">
          <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
            {card.title}
          </h3>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{card.subtitle}</p>
        </div>

        {/* Descrição */}
        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed mb-4 line-clamp-3">
          {card.description}
        </p>
      </div>

      {/* Rodapé: Estatística + Botões de Ação */}
      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">{card.stats}</span>
          <button
            type="button"
            onClick={() => setIsCommentsOpen(true)}
            aria-label={`Ver comentários de ${card.title}`}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors focus-visible:outline-2 focus-visible:outline-violet-500 rounded"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {commentsCount > 0 ? commentsCount : 'Comentar'}
          </button>
          <span className="text-[11px] font-mono text-zinc-400">Acesso Imediato</span>
        </div>

        <div className="flex items-center gap-2">
          {card.isExternal ? (
            <Button
              type="button"
              onClick={() => onOpenEmbed(card)}
              className="flex-1 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white font-bold text-xs h-9 rounded-xl shadow-xs gap-1.5"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Abrir Página (Embed)</span>
            </Button>
          ) : (
            <Button
              asChild
              className="flex-1 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-bold text-xs h-9 rounded-xl shadow-xs group/btn"
            >
              <Link to={card.path} className="flex items-center justify-center gap-1.5">
                <span>Acessar Portal</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
              </Link>
            </Button>
          )}

          {card.courseSlug && (
            <Button
              asChild
              variant="outline"
              className="border-violet-200 dark:border-violet-800 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-violet-700 dark:text-violet-300 font-bold text-xs h-9 px-3 rounded-xl shrink-0"
              title="Matrícula direta na formação"
            >
              <Link to={`/matricula/serpro?curso=${card.courseSlug}`}>Matrícula</Link>
            </Button>
          )}

          {card.isExternal && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => window.open(card.path, '_blank', 'noopener,noreferrer')}
              className="h-9 w-9 p-0 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-xl shrink-0"
              title="Abrir diretamente em nova aba"
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      <PortalItemCommentsModal
        open={isCommentsOpen}
        onOpenChange={setIsCommentsOpen}
        portalItemId={card.id}
        portalItemTitle={card.title}
        onCountChange={(itemId, count) => onCommentsCountChange({ [itemId]: count })}
      />
    </div>
  )
}

export default Portais
