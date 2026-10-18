import React, { useState, useEffect, useMemo } from 'react'
import { ThematicSeriesRecord, SeriesArticleItem } from '@/types/thematicSeries'
import {
  listThematicSeries,
  getSeriesImageUrl,
  publishSeriesToFeed,
  togglePublishThematicSeries,
  deleteThematicSeries,
  SERIES_CATEGORIES,
  SERIES_LEVELS,
} from '@/services/thematicSeries'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Eye, EyeOff, Trash2 } from 'lucide-react'
import { GeneratorSeriesModal } from './GeneratorSeriesModal'
import { EditSeriesModal } from './EditSeriesModal'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sparkles,
  Plus,
  Cpu,
  Megaphone,
  PenTool,
  Rocket,
  Zap,
  Heart,
  GripVertical,
  ExternalLink,
  Layers,
  BookOpen,
  Share2,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { publishSeriesToFeed } from '@/services/thematicSeries'

// Mapeamento dinâmico de ícones
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Cpu,
  Megaphone,
  PenTool,
  Rocket,
  Zap,
  Heart,
  Sparkles,
}

// Estilos de gradiente fiéis ao print (1)
// Hero: gradiente roxo suave expansivo
// Cards:
// - Marketing na Prática: verde/teal escuro
// - Design sem Fronteiras: roxo/violeta
// - Empreendedor Digital: roxo/índigo
// - IA no Dia a Dia: âmbar/dourado
// - Habilidades Humanas: vermelho/rosa coral
const CARD_GRADIENT_STYLES: Record<number, { bgClass: string; badgeBg: string }> = {
  0: {
    bgClass: 'from-rose-500 via-rose-600 to-pink-600',
    badgeBg: 'bg-rose-900/40 text-rose-100',
  },
  1: {
    bgClass: 'from-purple-500 via-violet-500 to-indigo-500',
    badgeBg: 'bg-purple-900/40 text-purple-100',
  },
  2: {
    bgClass: 'from-violet-600 via-purple-600 to-indigo-600',
    badgeBg: 'bg-violet-900/40 text-violet-100',
  },
  3: {
    bgClass: 'from-emerald-500 via-teal-600 to-cyan-700',
    badgeBg: 'bg-emerald-900/40 text-emerald-100',
  },
  4: {
    bgClass: 'from-amber-400 via-amber-500 to-yellow-600',
    badgeBg: 'bg-amber-900/40 text-amber-100',
  },
}

export function ThematicSeriesSection({ isPublicView = false }: { isPublicView?: boolean }) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'admin_master'
  const isAdminMaster = user?.role === 'admin_master'

  const [seriesList, setSeriesList] = useState<ThematicSeriesRecord[]>([])
  const [seriesToDelete, setSeriesToDelete] = useState<ThematicSeriesRecord | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('todos')
  const [levelFilter, setLevelFilter] = useState('todos')

  // Modais
  const [generatorModalOpen, setGeneratorModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingSeries, setEditingSeries] = useState<ThematicSeriesRecord | null>(null)

  // Carregar séries
  const loadSeries = async () => {
    try {
      setLoading(true)
      const data = await listThematicSeries({
        category: categoryFilter,
        level: levelFilter,
        onlyPublished: isPublicView,
      })
      setSeriesList(data)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar séries temáticas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSeries()
  }, [categoryFilter, levelFilter, isPublicView])

  // Separar hero (featured) dos cards normais
  const featuredSeries = useMemo(() => {
    return seriesList.find((s) => s.featured) || seriesList[0] || null
  }, [seriesList])

  const standardSeriesList = useMemo(() => {
    if (!featuredSeries) return seriesList
    return seriesList.filter((s) => s.id !== featuredSeries.id)
  }, [seriesList, featuredSeries])

  // Abrir modal de edição para uma nova série
  const handleOpenNewSeries = () => {
    setEditingSeries(null)
    setEditModalOpen(true)
  }

  // Abrir modal de edição para uma série existente
  const handleOpenEdit = (series: ThematicSeriesRecord) => {
    setEditingSeries(series)
    setEditModalOpen(true)
  }

  // Adicionar artigo rápido a uma série
  const handleQuickAddArticle = (series: ThematicSeriesRecord) => {
    setEditingSeries(series)
    setEditModalOpen(true)
  }

  // Publicar série no feed
  const handlePublishFeed = async (series: ThematicSeriesRecord) => {
    try {
      await publishSeriesToFeed({ series })
      toast.success(`Série "${series.title}" publicada no feed com capa procedural de IA!`)
    } catch {
      toast.error('Erro ao publicar série no feed.')
    }
  }

  // Alternar publicação (Publicar / Despublicar) - exclusivo admin_master
  const handleTogglePublish = async (series: ThematicSeriesRecord) => {
    const nextPublished = !series.published
    setTogglingId(series.id)
    try {
      await togglePublishThematicSeries(series.id, nextPublished)
      setSeriesList((current) =>
        current.map((item) =>
          item.id === series.id ? { ...item, published: nextPublished } : item,
        ),
      )
      toast.success(
        nextPublished
          ? `Série "${series.title}" publicada com sucesso!`
          : `Série "${series.title}" despublicada (em rascunho).`,
      )
    } catch (err: any) {
      console.error('Erro ao alternar publicação da série:', err)
      toast.error(err?.message || 'Não foi possível alterar o status de publicação da série.')
    } finally {
      setTogglingId(null)
    }
  }

  // Confirmar exclusão da série - exclusivo admin_master
  const handleConfirmDelete = async () => {
    if (!seriesToDelete) return
    setIsDeleting(true)
    try {
      await deleteThematicSeries(seriesToDelete.id)
      setSeriesList((current) => current.filter((item) => item.id !== seriesToDelete.id))
      toast.success(`Série "${seriesToDelete.title}" excluída com sucesso!`)
      setSeriesToDelete(null)
    } catch (err: any) {
      console.error('Erro ao excluir série temática:', err)
      toast.error(err?.message || 'Não foi possível excluir a série temática.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6 w-full">
      {/* ─── HEADER EXATO CONFORME CAPTURA (1) ────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-purple-600 dark:text-purple-400">
              <Layers className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
              Séries Temáticas
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Coleções curadas de artigos organizados por tema e nível
          </p>
        </div>

        {/* Lado direito: Filtros, contador "8 de 8", botões */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Select Todos os temas */}
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="rounded-full border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold h-9 px-4 w-38">
              <SelectValue placeholder="Todos os temas" />
            </SelectTrigger>
            <SelectContent>
              {SERIES_CATEGORIES.map((cat) => (
                <SelectItem key={cat.id} value={cat.id} className="text-xs">
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Select Todos os níveis */}
          <Select value={levelFilter} onValueChange={setLevelFilter}>
            <SelectTrigger className="rounded-full border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold h-9 px-4 w-36">
              <SelectValue placeholder="Todos os níveis" />
            </SelectTrigger>
            <SelectContent>
              {SERIES_LEVELS.map((lvl) => (
                <SelectItem key={lvl.id} value={lvl.id} className="text-xs">
                  {lvl.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Contador "8 de 8" */}
          <div className="rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-600 dark:text-slate-400 px-3.5 py-1.5 h-9 flex items-center">
            {seriesList.length} de {seriesList.length}
          </div>

          {/* Botão outline "✨ Gerar com IA" */}
          <Button
            type="button"
            variant="outline"
            onClick={() => setGeneratorModalOpen(true)}
            className="rounded-full border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-xs font-bold h-9 px-4 gap-1.5 shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Gerar com IA</span>
          </Button>

          {/* Botão roxo sólido "+ Nova série" */}
          <Button
            type="button"
            onClick={handleOpenNewSeries}
            className="rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold h-9 px-4 gap-1 shadow-sm shadow-purple-500/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova série</span>
          </Button>
        </div>
      </div>

      {loading && seriesList.length === 0 ? (
        <div className="p-12 text-center text-slate-400 text-sm">
          Carregando coleções curadas de artigos...
        </div>
      ) : (
        <div className="space-y-6">
          {/* ─── CARD HERO GRANDE EM GRADIENTE ROXO (CONFORME PRINT 1) ──────── */}
          {featuredSeries && (
            <div
              className="relative rounded-3xl p-6 sm:p-9 text-white shadow-xl overflow-hidden transition-all duration-300 group"
              style={{
                backgroundImage: getSeriesImageUrl(featuredSeries)
                  ? `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url(${getSeriesImageUrl(featuredSeries)})`
                  : 'linear-gradient(135deg, #7c3aed 0%, #9333ea 40%, #c084fc 100%)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Chip no canto superior direito: "✏️ Edição avançada" + Controles Admin Master */}
              <div className="absolute top-5 right-5 sm:top-6 sm:right-6 flex items-center gap-2">
                {/* Moderação Avançada Admin Master */}
                {isAdminMaster && (
                  <>
                    <button
                      type="button"
                      disabled={togglingId === featuredSeries.id}
                      onClick={() => handleTogglePublish(featuredSeries)}
                      title={featuredSeries.published ? 'Despublicar série' : 'Publicar série'}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black transition-colors shadow-xs backdrop-blur-md ${
                        featuredSeries.published
                          ? 'bg-emerald-500/80 hover:bg-emerald-600 text-white'
                          : 'bg-amber-500/80 hover:bg-amber-600 text-white'
                      }`}
                    >
                      {featuredSeries.published ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span className="hidden sm:inline">Publicada</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span className="hidden sm:inline">Despublicada</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSeriesToDelete(featuredSeries)}
                      title="Excluir série (Admin Master)"
                      className="flex items-center gap-1 bg-rose-600/80 hover:bg-rose-700 backdrop-blur-md rounded-full px-2.5 py-1 text-[11px] font-black text-white transition-colors shadow-xs"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span className="hidden sm:inline">Excluir</span>
                    </button>
                  </>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handlePublishFeed(featuredSeries)}
                    title="Publicar série no feed"
                    className="flex items-center gap-1 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full px-3 py-1 text-[11px] font-bold text-white transition-colors"
                  >
                    <Share2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Feed</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenEdit(featuredSeries)}
                  className="flex items-center gap-1.5 bg-white/25 hover:bg-white/35 backdrop-blur-md border border-white/20 rounded-full px-3.5 py-1 text-xs font-bold text-white transition-colors shadow-xs"
                >
                  <span>✏️</span>
                  <span>Edição avançada</span>
                </button>
              </div>

              {/* Conteúdo Hero */}
              <div className="max-w-2xl space-y-4">
                {/* Badge e Ícone */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0 shadow-inner">
                    {(() => {
                      const IconComp = ICON_MAP[featuredSeries.icon] || Cpu
                      return <IconComp className="w-6 h-6 text-white" />
                    })()}
                  </div>
                  {featuredSeries.badge && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black tracking-wide bg-white/20 backdrop-blur-sm border border-white/25 text-white uppercase shadow-2xs">
                      {featuredSeries.badge}
                    </span>
                  )}
                </div>

                {/* Título & Subtítulo */}
                <div className="space-y-1.5 pt-1">
                  <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                    {featuredSeries.title}
                  </h2>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed font-medium">
                    {featuredSeries.subtitle}
                  </p>
                </div>

                {/* Botões outline "+ Artigo" e "Editar CTA" */}
                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleQuickAddArticle(featuredSeries)}
                    className="rounded-full bg-white/10 hover:bg-white/25 border-white/30 text-white font-bold text-xs h-9 px-4 gap-1.5 backdrop-blur-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Artigo</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenEdit(featuredSeries)}
                    className="rounded-full bg-white/10 hover:bg-white/25 border-white/30 text-white font-bold text-xs h-9 px-4 gap-1.5 backdrop-blur-xs"
                  >
                    <span>Editar CTA</span>
                  </Button>

                  {featuredSeries.cta?.link && (
                    <Link
                      to={featuredSeries.cta.link}
                      className="inline-flex items-center gap-1 text-xs font-black text-white hover:underline ml-2"
                    >
                      <span>{featuredSeries.cta.text || 'Acessar'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  {featuredSeries.course_id && (
                    <Link
                      to={`/cursos/${featuredSeries.course_id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-purple-100 hover:text-white bg-white/10 px-3 py-1.5 rounded-full"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Ver curso vinculado</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── GRID DE CARDS MENORES COM FAIXA SUPERIOR COLORIDA (PRINT 1) ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {standardSeriesList.map((item) => {
              const gradConfig = CARD_GRADIENT_STYLES[item.gradient ?? 2] || CARD_GRADIENT_STYLES[2]
              const IconComp = ICON_MAP[item.icon] || Sparkles
              const customImgUrl = getSeriesImageUrl(item)

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group relative"
                >
                  {/* Faixa superior colorida em gradiente (ou imagem) */}
                  <div
                    className={`h-28 p-3.5 text-white relative flex flex-col justify-between overflow-hidden bg-gradient-to-r ${gradConfig.bgClass}`}
                    style={
                      customImgUrl
                        ? {
                            backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.5)), url(${customImgUrl})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                          }
                        : undefined
                    }
                  >
                    {/* Linha superior: Badge e handle de arrasto (⠿) no canto */}
                    <div className="flex items-center justify-between gap-1 z-10">
                      {item.badge ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${gradConfig.badgeBg} backdrop-blur-xs border border-white/20`}
                        >
                          {item.badge}
                        </span>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-1">
                        {/* Ações de Moderação Admin Master no Card */}
                        {isAdminMaster && (
                          <>
                            <button
                              type="button"
                              disabled={togglingId === item.id}
                              onClick={() => handleTogglePublish(item)}
                              title={item.published ? 'Despublicar série' : 'Publicar série'}
                              className={`p-1 rounded-md text-[10px] text-white transition ${
                                item.published
                                  ? 'bg-emerald-600/80 hover:bg-emerald-700'
                                  : 'bg-amber-600/80 hover:bg-amber-700 ring-1 ring-white/50'
                              }`}
                            >
                              {item.published ? (
                                <Eye className="w-3 h-3" />
                              ) : (
                                <EyeOff className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSeriesToDelete(item)}
                              className="p-1 rounded-md bg-rose-600/80 hover:bg-rose-700 text-white text-[10px] transition"
                              title="Excluir série"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md bg-white/20 hover:bg-white/30 text-white text-[10px]"
                          title="Editar série"
                        >
                          ✏️
                        </button>
                        <span
                          className="text-white/80 hover:text-white cursor-grab p-1"
                          title="Reordenar"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                      </div>
                    </div>

                    {/* Linha inferior da faixa: Ícone branco + Título */}
                    <div className="flex items-center gap-2 z-10 pt-1">
                      <div className="w-7 h-7 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/30">
                        <IconComp className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="text-sm font-black text-white leading-tight truncate">
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  {/* Corpo do card: Descrição + Botão outline "+ Artigo" */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {item.subtitle}
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleQuickAddArticle(item)}
                        className="rounded-full border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-[11px] font-bold h-7 px-3 gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Artigo</span>
                      </Button>

                      <div className="flex items-center gap-1.5">
                        {item.cta?.link && (
                          <Link
                            to={item.cta.link}
                            className="text-[11px] font-bold text-slate-500 hover:text-purple-600 flex items-center gap-0.5"
                          >
                            <span>Ver</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* MODAL 1: GERADOR DE SÉRIES COM IA */}
      <GeneratorSeriesModal
        open={generatorModalOpen}
        onOpenChange={setGeneratorModalOpen}
        onGenerated={(created) => {
          loadSeries()
          // Abrir imediatamente a Edição Avançada da série recém-gerada
          setEditingSeries(created)
          setEditModalOpen(true)
        }}
      />

      {/* MODAL 2: EDIÇÃO AVANÇADA DA SÉRIE */}
      <EditSeriesModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        series={editingSeries}
        onSaved={() => {
          loadSeries()
        }}
      />

      {/* CONFIRMAÇÃO DE EXCLUSÃO DE SÉRIE TEMÁTICA (EXCLUSIVO ADMIN MASTER) */}
      <AlertDialog
        open={Boolean(seriesToDelete)}
        onOpenChange={(open) => !open && setSeriesToDelete(null)}
      >
        <AlertDialogContent className="rounded-2xl border-rose-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-rose-600 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              Excluir Série Temática?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              Você está prestes a excluir permanentemente a série temática{' '}
              <strong className="text-foreground">"{seriesToDelete?.title}"</strong>. Essa ação
              removerá a série e seus artigos associados da visualização e do banco de dados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="rounded-xl">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              {isDeleting ? 'Excluindo…' : 'Sim, excluir série'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default ThematicSeriesSection
