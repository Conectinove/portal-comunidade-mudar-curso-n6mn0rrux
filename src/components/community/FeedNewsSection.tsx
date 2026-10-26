import { useState, useEffect } from 'react'
import {
  Newspaper,
  Sparkles,
  RefreshCw,
  Flame,
  ArrowUpRight,
  Clock,
  Tag,
  Share2,
  Check,
  ChevronRight,
  LoaderCircle,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  listFeedNews,
  upvoteFeedNews,
  triggerAiNewsRefresh,
  setFeedNewsApproval,
  setFeedNewsVisibility,
  setFeedNewsPinned,
  deleteFeedNews,
  type FeedNewsRecord,
  type FeedNewsCategory,
} from '@/services/feedNewsService'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { Pin, Eye, EyeOff, Trash2, CheckCircle } from 'lucide-react'

const CATEGORIES: Array<'Todas' | FeedNewsCategory> = [
  'Todas',
  'Carreiras',
  'Mercado de Trabalho',
  'Concursos',
  'Emprego & Vagas',
  'Tecnologia & IA',
  'Educação Profissional',
]

export interface FeedNewsSectionProps {
  isAdmin?: boolean
  isGuest?: boolean
  onActionAttempt?: (actionText: string) => void
}

export function FeedNewsSection({
  isAdmin = false,
  isGuest = false,
  onActionAttempt,
}: FeedNewsSectionProps) {
  const [newsList, setNewsList] = useState<FeedNewsRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | FeedNewsCategory>('Todas')
  const [searchQuery, setSearchQuery] = useState('')
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({})
  const [selectedNews, setSelectedNews] = useState<FeedNewsRecord | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [curationFilter, setCurationFilter] = useState<'all' | 'pending' | 'hidden'>('all')

  const { user } = useAuth()
  const isMaster = canAccessAdvancedEdition(user)

  const loadNews = async () => {
    try {
      const res = await listFeedNews({
        category: selectedCategory === 'Todas' ? undefined : selectedCategory,
        search: searchQuery || undefined,
      })
      // Para usuários normais, oculta as marcadas como hidden
      const items = isMaster ? res.items : res.items.filter((it) => !it.hidden)
      setNewsList(items)

      // Se lista estiver vazia pela primeira vez, dispara uma geração por IA automática
      if (res.items.length === 0 && selectedCategory === 'Todas' && !searchQuery) {
        handleGenerateAi(false)
      }
    } catch (err) {
      console.error('Erro ao carregar notícias:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNews()
  }, [selectedCategory, searchQuery])

  const handleGenerateAi = async (showToast = true) => {
    setRefreshing(true)
    try {
      const res = await triggerAiNewsRefresh(3)
      if (showToast) {
        if (res.generated_count > 0) {
          toast.success(
            res.used_ai
              ? `${res.generated_count} novas notícias geradas com IA! ✨`
              : `${res.generated_count} novas notícias adicionadas ao Feed! 📰`,
          )
        } else {
          toast.info(res.message || 'As notícias mais recentes já estão atualizadas.')
        }
      }
      const refreshed = await listFeedNews({
        category: selectedCategory === 'Todas' ? undefined : selectedCategory,
        search: searchQuery || undefined,
      })
      setNewsList(refreshed.items)
    } catch (err: any) {
      console.error('Erro no refresh por IA:', err)
      const msg =
        err?.message || 'Falha ao conectar com o serviço de IA. Tente novamente em instantes.'
      if (showToast) toast.error(msg)
    } finally {
      setRefreshing(false)
    }
  }

  const handleUpvote = async (item: FeedNewsRecord, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (isGuest && onActionAttempt) {
      onActionAttempt('dar upvote na notícia')
      return
    }

    if (upvotedIds[item.id]) {
      toast.info('Você já votou nesta notícia.')
      return
    }

    try {
      setUpvotedIds((prev) => ({ ...prev, [item.id]: true }))
      const nextCount = await upvoteFeedNews(item.id)
      setNewsList((current) =>
        current.map((n) => (n.id === item.id ? { ...n, upvotes_count: nextCount } : n)),
      )
      if (selectedNews && selectedNews.id === item.id) {
        setSelectedNews((prev) => (prev ? { ...prev, upvotes_count: nextCount } : null))
      }
      toast.success('Upvote registrado! 👍')
    } catch (err) {
      toast.error('Não foi possível registrar o upvote.')
    }
  }

  const handleShare = (item: FeedNewsRecord, e?: React.MouseEvent) => {
    e?.stopPropagation()
    const shareUrl = `${window.location.origin}/comunidade/feed?noticia=${item.id}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId(null), 2500)
      toast.success('Link da notícia copiado!')
    }
  }

  const formatRelativeTime = (dateStr?: string) => {
    if (!dateStr) return 'recente'
    const diffMs = Date.now() - new Date(dateStr).getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    if (diffHours < 1) return 'há poucos minutos'
    if (diffHours === 1) return 'há 1 hora'
    if (diffHours < 24) return `há ${diffHours} horas`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays === 1) return 'há 1 dia'
    return `há ${diffDays} dias`
  }

  // Ações de Curadoria Exclusivas Admin Master
  const handleTogglePin = async (item: FeedNewsRecord, e?: React.MouseEvent) => {
    e?.stopPropagation()
    try {
      const nextPinned = !item.pinned
      await setFeedNewsPinned(item.id, nextPinned)
      setNewsList((curr) => curr.map((n) => (n.id === item.id ? { ...n, pinned: nextPinned } : n)))
      toast.success(nextPinned ? 'Notícia fixada no topo!' : 'Notícia desafixada!')
    } catch {
      toast.error('Erro ao atualizar fixação.')
    }
  }

  const handleToggleVisibility = async (item: FeedNewsRecord, e?: React.MouseEvent) => {
    e?.stopPropagation()
    try {
      const nextHidden = !item.hidden
      await setFeedNewsVisibility(item.id, nextHidden)
      setNewsList((curr) => curr.map((n) => (n.id === item.id ? { ...n, hidden: nextHidden } : n)))
      toast.success(nextHidden ? 'Notícia ocultada do Feed!' : 'Notícia agora visível no Feed!')
    } catch {
      toast.error('Erro ao alternar visibilidade.')
    }
  }

  const handleToggleApproval = async (item: FeedNewsRecord, e?: React.MouseEvent) => {
    e?.stopPropagation()
    try {
      const nextApproved = !item.approved
      await setFeedNewsApproval(item.id, nextApproved)
      setNewsList((curr) =>
        curr.map((n) => (n.id === item.id ? { ...n, approved: nextApproved } : n)),
      )
      toast.success(
        nextApproved ? 'Notícia aprovada pela curadoria!' : 'Notícia marcada como pendente!',
      )
    } catch {
      toast.error('Erro ao aprovar notícia.')
    }
  }

  const handleDelete = async (item: FeedNewsRecord, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (!window.confirm(`Excluir a notícia "${item.title}" definitivamente?`)) return
    try {
      await deleteFeedNews(item.id)
      setNewsList((curr) => curr.filter((n) => n.id !== item.id))
      if (selectedNews?.id === item.id) setSelectedNews(null)
      toast.success('Notícia excluída com sucesso!')
    } catch {
      toast.error('Erro ao excluir notícia.')
    }
  }

  return (
    <div className="space-y-4">
      {/* Banner de Apresentação das Notícias de Carreiras & IA */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-r from-[#1E1B4B] via-[#2E1065] to-[#701A75] p-5 text-white shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-pink-300">
              <Sparkles className="h-3 w-3" />
              Notícias MudarCurso · Brasil
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-white leading-snug">
              Carreiras, Trabalho & Mercado de Emprego no Brasil
            </h2>
            <p className="text-xs text-violet-200 leading-relaxed">
              Curadoria jornalística assistida por Inteligência Artificial com as principais
              tendências, concursos, habilidades valorizadas e dicas de recolocação.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={() => handleGenerateAi(true)}
              disabled={refreshing}
              size="sm"
              className="rounded-full bg-white text-violet-950 hover:bg-violet-50 font-black text-xs h-9 px-4 shadow-sm gap-1.5"
            >
              {refreshing ? (
                <>
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#7C3AED]" />
                  <span>Gerando notícias...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
                  <span>Atualizar com IA</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Barra de Filtros: Categorias em Chips + Busca */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 rounded-2xl border border-violet-100/90 bg-card p-2.5 shadow-2xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
        {/* Painel de Curadoria Exclusivo Admin Master (se aplicável) */}
        {isMaster && (
          <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-violet-100/80 dark:border-white/5">
            <span className="text-[11px] font-black uppercase text-violet-600 dark:text-violet-400 flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> Painel de Curadoria Admin Master
            </span>
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setCurationFilter('all')}
                className={cn(
                  'px-2 py-0.5 rounded-full font-bold text-[10px] transition',
                  curationFilter === 'all'
                    ? 'bg-violet-600 text-white'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground',
                )}
              >
                Todas ({newsList.length})
              </button>
              <button
                type="button"
                onClick={() => setCurationFilter('hidden')}
                className={cn(
                  'px-2 py-0.5 rounded-full font-bold text-[10px] transition',
                  curationFilter === 'hidden'
                    ? 'bg-amber-600 text-white'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground',
                )}
              >
                Ocultas ({newsList.filter((n) => n.hidden).length})
              </button>
            </div>
          </div>
        )}

        {/* Chips de Categorias */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs font-bold">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'px-3 py-1.5 rounded-full shrink-0 transition text-xs font-black',
                selectedCategory === cat
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-muted/60 text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Input de Busca */}
        <div className="relative shrink-0 sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar notícias..."
            className="w-full rounded-full border border-violet-100 bg-muted/40 pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-violet-500 focus:bg-background focus:outline-hidden dark:border-white/10"
          />
        </div>
      </div>

      {/* Conteúdo: Lista ou Detalhes da Notícia Selecionada */}
      {selectedNews ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedNews(null)}
            className="inline-flex items-center gap-1.5 text-xs font-black text-[#7C3AED] hover:underline"
          >
            ← Voltar para todas as notícias
          </button>

          <article className="rounded-3xl border border-violet-100/90 bg-card p-6 shadow-sm dark:border-[#2e285d] dark:bg-[#1E1B4B] space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-black text-[#7C3AED] dark:bg-violet-950 dark:text-violet-300">
                {selectedNews.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-black text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                <Sparkles className="h-2.5 w-2.5" />
                {selectedNews.source_label || 'Gerado por IA'}
              </span>
              <span className="text-xs text-muted-foreground">
                • {formatRelativeTime(selectedNews.published_at)}
              </span>
              {selectedNews.reading_time_minutes && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  • <Clock className="h-3 w-3" /> {selectedNews.reading_time_minutes} min de leitura
                </span>
              )}
            </div>

            <h1 className="text-lg sm:text-2xl font-black text-foreground tracking-tight leading-snug">
              {selectedNews.title}
            </h1>

            <p className="text-sm font-semibold text-muted-foreground leading-relaxed border-l-4 border-[#7C3AED] pl-3 py-0.5 bg-violet-50/50 dark:bg-white/5 rounded-r-xl">
              {selectedNews.summary}
            </p>

            {/* Conteúdo HTML formatado da notícia */}
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 space-y-3 leading-relaxed text-xs sm:text-sm"
              dangerouslySetInnerHTML={{
                __html: selectedNews.content || `<p>${selectedNews.summary}</p>`,
              }}
            />

            {/* Tags e Ações */}
            <div className="pt-4 border-t border-violet-100/80 dark:border-white/5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedNews.tags?.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md"
                  >
                    <Tag className="h-2.5 w-2.5" />#{t}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={(e) => handleShare(selectedNews, e)}
                  className="rounded-full text-xs font-bold gap-1.5"
                >
                  {copiedId === selectedNews.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" />
                      Compartilhar
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={(e) => handleUpvote(selectedNews, e)}
                  className={cn(
                    'rounded-full text-xs font-black gap-1.5 shadow-2xs',
                    upvotedIds[selectedNews.id]
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-gradient-to-r from-[#7C3AED] to-[#F472B6] text-white hover:opacity-95',
                  )}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>{selectedNews.upvotes_count || 0} Upvotes</span>
                </Button>
              </div>
            </div>
          </article>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-violet-100 bg-white p-4 dark:border-[#2e285d] dark:bg-[#1E1B4B] animate-pulse space-y-2.5"
            >
              <div className="h-3 w-36 rounded bg-violet-100 dark:bg-white/10" />
              <div className="h-4 w-3/4 rounded bg-violet-100 dark:bg-white/10" />
              <div className="h-3 w-full rounded bg-violet-50 dark:bg-white/5" />
            </div>
          ))}
        </div>
      ) : newsList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-violet-200 bg-violet-50/30 p-10 text-center dark:border-violet-900/40 dark:bg-[#1E1B4B]/30">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
            <Newspaper className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-black text-foreground">
            Nenhuma notícia encontrada nesta categoria
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground leading-relaxed">
            Você pode gerar novas pautas e matérias exclusivas agora mesmo usando a IA do Portal.
          </p>
          <Button
            type="button"
            onClick={() => handleGenerateAi(true)}
            disabled={refreshing}
            className="mt-4 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-5 text-xs font-black text-white shadow-md hover:opacity-95 gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Gerar Notícias com IA
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {newsList.map((item) => {
            const hasUpvoted = upvotedIds[item.id]
            return (
              <div
                key={item.id}
                onClick={() => setSelectedNews(item)}
                className="group relative cursor-pointer overflow-hidden rounded-2xl border border-violet-100/90 bg-card p-4 transition-all hover:border-[#7C3AED] hover:shadow-sm dark:border-[#2e285d] dark:bg-[#1E1B4B]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-black">
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[#7C3AED] dark:bg-violet-950 dark:text-violet-300">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-pink-500 to-violet-600 px-2 py-0.5 text-[9px] font-black text-white shadow-xs">
                        <Sparkles className="h-2.5 w-2.5" />
                        Gerado por IA
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[9px] font-black text-white shadow-xs">
                          <Pin className="h-2.5 w-2.5 fill-current" /> Fixado
                        </span>
                      )}
                      {item.hidden && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/80 px-2 py-0.5 text-[9px] font-black text-white shadow-xs">
                          <EyeOff className="h-2.5 w-2.5" /> Oculta
                        </span>
                      )}
                      <span className="text-muted-foreground font-semibold">
                        {formatRelativeTime(item.published_at)}
                      </span>
                      {item.reading_time_minutes && (
                        <span className="text-muted-foreground font-semibold hidden sm:inline">
                          • {item.reading_time_minutes} min
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-black text-foreground group-hover:text-[#7C3AED] dark:group-hover:text-violet-300 transition-colors leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  {/* Botão Upvote Lateral estilo Reddit */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleUpvote(item, e)}
                      title="Dar upvote"
                      className={cn(
                        'flex flex-col items-center justify-center rounded-xl p-2 transition-all',
                        hasUpvoted
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300 font-black'
                          : 'bg-violet-50/80 text-muted-foreground hover:bg-violet-100 hover:text-[#7C3AED] dark:bg-white/5 dark:hover:bg-white/10',
                      )}
                    >
                      <ArrowUpRight className="h-4 w-4 stroke-[2.5]" />
                      <span className="text-[10px] font-black mt-0.5">
                        {item.upvotes_count || 0}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-violet-100/60 dark:border-white/5 flex items-center justify-between text-[11px]">
                  <span className="text-[#7C3AED] font-black flex items-center gap-1 group-hover:underline">
                    Ler matéria completa <ChevronRight className="h-3 w-3" />
                  </span>

                  {/* Curadoria Admin Master: aprovar, ocultar, fixar, excluir */}
                  {isMaster ? (
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleTogglePin(item, e)}
                        title={item.pinned ? 'Desafixar notícia' : 'Fixar notícia no topo'}
                        className={cn(
                          'p-1.5 rounded-lg border text-xs font-bold transition',
                          item.pinned
                            ? 'bg-amber-100 border-amber-300 text-amber-700 dark:bg-amber-950 dark:border-amber-700'
                            : 'bg-muted/40 border-muted text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleToggleVisibility(item, e)}
                        title={item.hidden ? 'Tornar visível' : 'Ocultar notícia'}
                        className={cn(
                          'p-1.5 rounded-lg border text-xs font-bold transition',
                          item.hidden
                            ? 'bg-rose-100 border-rose-300 text-rose-700 dark:bg-rose-950 dark:border-rose-700'
                            : 'bg-muted/40 border-muted text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {item.hidden ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleToggleApproval(item, e)}
                        title={item.approved ? 'Remover aprovação' : 'Aprovar notícia'}
                        className={cn(
                          'p-1.5 rounded-lg border text-xs font-bold transition',
                          item.approved
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-700'
                            : 'bg-muted/40 border-muted text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(item, e)}
                        title="Excluir notícia"
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40 text-xs font-bold transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => handleShare(item, e)}
                      className="text-muted-foreground hover:text-foreground font-bold flex items-center gap-1 transition"
                    >
                      <Share2 className="h-3 w-3" />
                      <span>Compartilhar</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
