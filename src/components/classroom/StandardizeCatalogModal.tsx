import { useState, useMemo } from 'react'
import {
  Sparkles,
  Palette,
  Image as ImageIcon,
  CheckCircle2,
  RefreshCw,
  Search,
  X,
  Layers,
  Wand2,
  AlertCircle,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { CourseRecord } from '@/types/community'
import { generateCourseVisualWithAI } from '@/services/community'
import pb from '@/lib/pocketbase/client'

export interface StandardizeCatalogModalProps {
  open: boolean
  onClose: () => void
  courses: CourseRecord[]
  onCourseUpdated?: (updatedCourse: CourseRecord) => void
}

interface TrackVisualDefinition {
  id: string
  name: string
  accent: string
  accentName: string
  font: string
  coverKeyword: string
  bannerKeyword: string
  matchKeywords: string[]
}

const TRACK_DEFINITIONS: TrackVisualDefinition[] = [
  {
    id: 'marketing',
    name: 'Marketing & Vendas',
    accent: '#ec4899',
    accentName: 'Rosa (#ec4899)',
    font: 'Poppins',
    coverKeyword: 'marketing digital strategy growth',
    bannerKeyword: 'abstract marketing sales vibrant banner',
    matchKeywords: [
      'marketing',
      'vendas',
      'tráfego',
      'trafego',
      'social media',
      'afiliado',
      'closer',
      'sdr',
      'growth',
      'anúncio',
      'anuncio',
      'ads',
      'seo',
      'e-commerce',
      'ecommerce',
      'marketplace',
      'checkout',
      'upsell',
      'live commerce',
      'funil de vendas',
    ],
  },
  {
    id: 'tecnologia',
    name: 'Informática / Tecnologia',
    accent: '#6366f1',
    accentName: 'Índigo (#6366f1)',
    font: 'Inter',
    coverKeyword: 'technology coding software computer modern',
    bannerKeyword: 'abstract technology code network gradient',
    matchKeywords: [
      'informática',
      'informatica',
      'tecnologia',
      'computador',
      'computação',
      'programação',
      'programacao',
      'desenvolvedor',
      'software',
      'dados',
      'dados (bi)',
      'bi',
      'power bi',
      'office',
      'pacote office',
      'word',
      'powerpoint',
      'outlook',
      'excel',
      'planilha',
      'inteligência artificial',
      'ia aplicada',
      'no-code',
      'nocode',
      'zapier',
      'make',
      'automação',
      'automacao',
      'suporte ti',
      'sistemas',
      'front-end',
      'frontend',
      'react',
      'ux/ui',
      'crm',
      'qa tester',
    ],
  },
  {
    id: 'redacao',
    name: 'Redação / Comunicação',
    accent: '#f59e0b',
    accentName: 'Âmbar (#f59e0b)',
    font: 'Lato',
    coverKeyword: 'copywriting creative writing journalism books',
    bannerKeyword: 'abstract communication editorial warm banner',
    matchKeywords: [
      'redação',
      'redacao',
      'copywriter',
      'copywriting',
      'comunicação',
      'comunicacao',
      'jornalismo',
      'roteiro',
      'revisor',
      'escrita',
    ],
  },
  {
    id: 'concursos',
    name: 'Concursos / ENEM',
    accent: '#0ea5e9',
    accentName: 'Azul Celeste (#0ea5e9)',
    font: 'Montserrat',
    coverKeyword: 'study education law exam public career',
    bannerKeyword: 'abstract education exam success blue banner',
    matchKeywords: [
      'concurso',
      'enem',
      'oab',
      'serpró',
      'serpro',
      'edital',
      'tribunal',
      'carreira pública',
      'carreira publica',
      'vestibular',
      'prova pública',
    ],
  },
  {
    id: 'metodologia',
    name: 'Metodologia / Rotina',
    accent: '#8b5cf6',
    accentName: 'Roxo Elétrico (#8b5cf6)',
    font: 'Quicksand',
    coverKeyword: 'planner productivity habit routine workspace',
    bannerKeyword: 'abstract productivity planner purple gradient',
    matchKeywords: [
      'planner',
      'planner 360',
      'rotina',
      'hábitos',
      'habitos',
      'foco',
      'produtividade',
      'metodologia',
      'estudos',
      'organização',
      'organizacao',
    ],
  },
]

export function detectTrackForCourse(course: CourseRecord): TrackVisualDefinition {
  const fullText =
    `${course.title || ''} ${course.slug || ''} ${course.description || ''}`.toLowerCase()

  // 1. Redação / Comunicação
  if (TRACK_DEFINITIONS[2].matchKeywords.some((k) => fullText.includes(k))) {
    return TRACK_DEFINITIONS[2]
  }
  // 2. Concursos / ENEM
  if (TRACK_DEFINITIONS[3].matchKeywords.some((k) => fullText.includes(k))) {
    return TRACK_DEFINITIONS[3]
  }
  // 3. Marketing & Vendas
  if (TRACK_DEFINITIONS[0].matchKeywords.some((k) => fullText.includes(k))) {
    return TRACK_DEFINITIONS[0]
  }
  // 4. Tecnologia / Informática
  if (TRACK_DEFINITIONS[1].matchKeywords.some((k) => fullText.includes(k))) {
    return TRACK_DEFINITIONS[1]
  }
  // 5. Metodologia / Demais
  return TRACK_DEFINITIONS[4]
}

export function StandardizeCatalogModal({
  open,
  onClose,
  courses: initialCourses,
  onCourseUpdated,
}: StandardizeCatalogModalProps) {
  const [courses, setCourses] = useState<CourseRecord[]>(initialCourses)
  const [search, setSearch] = useState('')
  const [filterTrack, setFilterTrack] = useState<string>('todas')
  const [updatingCourseId, setUpdatingCourseId] = useState<string | null>(null)
  const [batchStandardizing, setBatchStandardizing] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)

  // Atualizar quando props mudarem
  useMemo(() => {
    setCourses(initialCourses)
  }, [initialCourses])

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const track = detectTrackForCourse(c)
      if (filterTrack !== 'todas' && track.id !== filterTrack) {
        return false
      }
      if (search.trim()) {
        const q = search.toLowerCase()
        const titleMatch = (c.title || '').toLowerCase().includes(q)
        const slugMatch = (c.slug || '').toLowerCase().includes(q)
        return titleMatch || slugMatch
      }
      return true
    })
  }, [courses, filterTrack, search])

  // Contadores gerais
  const stats = useMemo(() => {
    let withCover = 0
    let withBanner = 0
    let fullyStyled = 0

    for (const c of courses) {
      const track = detectTrackForCourse(c)
      const hasCover = Boolean(c.course_cover && c.course_cover.trim())
      const hasBanner = Boolean(c.module_banner_image && c.module_banner_image.trim())
      const hasAccent = c.accent_color === track.accent
      const hasFont = c.font_family === track.font

      if (hasCover) withCover++
      if (hasBanner) withBanner++
      if (hasCover && hasBanner && hasAccent && hasFont) fullyStyled++
    }

    return {
      total: courses.length,
      withCover,
      withBanner,
      fullyStyled,
    }
  }, [courses])

  // Aplicar identidade + imagens faltantes em um único curso
  const handleStandardizeCourse = async (course: CourseRecord) => {
    try {
      setUpdatingCourseId(course.id)
      setStatusMessage(null)

      const track = detectTrackForCourse(course)
      const patch: Record<string, any> = {
        accent_color: track.accent,
        font_family: track.font,
      }

      // Preservar capas existentes; se faltar, chamar API de geração IA com fallback
      if (!course.course_cover || !course.course_cover.trim()) {
        const coverRes = await generateCourseVisualWithAI({
          type: 'cover',
          course_title: course.title,
          course_slug: course.slug,
          prompt: track.coverKeyword,
        })
        patch.course_cover = coverRes.image_url
      }

      // Preservar banner existente; se faltar, gerar banner panorâmico com IA
      if (!course.module_banner_image || !course.module_banner_image.trim()) {
        const bannerRes = await generateCourseVisualWithAI({
          type: 'module_banner',
          course_title: course.title,
          course_slug: course.slug,
          prompt: track.bannerKeyword,
        })
        patch.module_banner_image = bannerRes.image_url
      }

      // Manter module_title_style como banner para uniformidade
      if (!course.module_title_style) {
        patch.module_title_style = 'banner'
      }

      const updated = await pb.collection('courses').update<CourseRecord>(course.id, patch)

      setCourses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      if (onCourseUpdated) {
        onCourseUpdated(updated)
      }

      setStatusMessage(`Curso "${course.title}" padronizado com sucesso!`)
    } catch (err: any) {
      console.error('Erro ao padronizar curso:', err)
      setStatusMessage(`Falha ao padronizar "${course.title}": ${err?.message || 'erro'}`)
    } finally {
      setUpdatingCourseId(null)
    }
  }

  // Padronizar todos os cursos listados que ainda faltem capa/banner/estilo
  const handleBatchStandardizeAll = async () => {
    if (batchStandardizing) return
    setBatchStandardizing(true)
    setStatusMessage('Iniciando padronização em lote do catálogo...')

    let processed = 0
    for (const c of courses) {
      const track = detectTrackForCourse(c)
      const hasCover = Boolean(c.course_cover && c.course_cover.trim())
      const hasBanner = Boolean(c.module_banner_image && c.module_banner_image.trim())
      const hasIdentity = c.accent_color === track.accent && c.font_family === track.font

      if (!hasCover || !hasBanner || !hasIdentity) {
        try {
          const patch: Record<string, any> = {
            accent_color: track.accent,
            font_family: track.font,
          }
          if (!hasCover) {
            const coverRes = await generateCourseVisualWithAI({
              type: 'cover',
              course_title: c.title,
              course_slug: c.slug,
              prompt: track.coverKeyword,
            })
            patch.course_cover = coverRes.image_url
          }
          if (!hasBanner) {
            const bannerRes = await generateCourseVisualWithAI({
              type: 'module_banner',
              course_title: c.title,
              course_slug: c.slug,
              prompt: track.bannerKeyword,
            })
            patch.module_banner_image = bannerRes.image_url
          }
          if (!c.module_title_style) {
            patch.module_title_style = 'banner'
          }

          const updated = await pb.collection('courses').update<CourseRecord>(c.id, patch)
          setCourses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
          if (onCourseUpdated) onCourseUpdated(updated)
          processed++
        } catch (e) {
          console.warn('Erro ao padronizar curso em lote:', c.title, e)
        }
      }
    }

    setBatchStandardizing(false)
    setStatusMessage(`Padronização em lote finalizada! ${processed} cursos foram alinhados.`)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-violet-900/10 via-pink-900/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-pink-500 to-amber-500 text-white flex items-center justify-center font-bold shadow-md">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  🎨 Padronizar Catálogo de Cursos
                </h2>
                <Badge
                  variant="outline"
                  className="text-xs uppercase font-semibold border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40"
                >
                  Admin / Gestão
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alinhe cores, tipografia por trilha e gere capas 16:9 e banners panorâmicos com IA
                para todos os cursos ativos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumo de Métricas */}
        <div className="px-6 py-3 bg-slate-50/70 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300 shadow-2xs">
              <Layers className="w-3.5 h-3.5 text-violet-500" />
              {stats.total} cursos ativos
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {stats.withCover} com capa
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 font-bold text-indigo-700 dark:text-indigo-300">
              <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
              {stats.withBanner} com banner
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 font-bold text-purple-700 dark:text-purple-300">
              <Sparkles className="w-3.5 h-3.5 text-pink-500" />
              {stats.fullyStyled} totalmente padronizados
            </span>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleBatchStandardizeAll}
            disabled={batchStandardizing}
            className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs shadow-sm h-8"
          >
            {batchStandardizing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Padronizando Catálogo...
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5 mr-1.5" /> Padronizar Todos Faltantes
              </>
            )}
          </Button>
        </div>

        {/* Notificação de Status */}
        {statusMessage && (
          <div className="mx-6 mt-3 p-2.5 rounded-lg bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 text-violet-800 dark:text-violet-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-violet-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button
              onClick={() => setStatusMessage(null)}
              className="text-violet-500 hover:text-violet-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Barra de Filtro e Busca */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por nome do curso..."
              className="h-8 pl-8 text-xs bg-white dark:bg-slate-900"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
            <button
              type="button"
              onClick={() => setFilterTrack('todas')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                filterTrack === 'todas'
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Todas Trilhas
            </button>
            {TRACK_DEFINITIONS.map((td) => (
              <button
                key={td.id}
                type="button"
                onClick={() => setFilterTrack(td.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 whitespace-nowrap ${
                  filterTrack === td.id
                    ? 'text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
                style={filterTrack === td.id ? { backgroundColor: td.accent } : undefined}
              >
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: td.accent }}
                />
                {td.name}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de Cursos */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {filteredCourses.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed rounded-xl">
              Nenhum curso encontrado com os filtros aplicados.
            </div>
          ) : (
            filteredCourses.map((c) => {
              const track = detectTrackForCourse(c)
              const hasCover = Boolean(c.course_cover && c.course_cover.trim())
              const hasBanner = Boolean(c.module_banner_image && c.module_banner_image.trim())
              const hasAccent = c.accent_color === track.accent
              const hasFont = c.font_family === track.font
              const isFullyAligned = hasCover && hasBanner && hasAccent && hasFont
              const isUpdating = updatingCourseId === c.id

              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  {/* Identificação do Curso + Trilha */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {/* Thumbnail preview */}
                    <div
                      onClick={() => (c.course_cover ? setPreviewImage(c.course_cover) : undefined)}
                      className="w-20 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 relative group cursor-pointer"
                    >
                      {c.course_cover ? (
                        <>
                          <img
                            src={c.course_cover}
                            alt={c.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                            <Eye className="w-3.5 h-3.5" />
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 font-semibold">
                          Sem Capa
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {c.title}
                        </h4>
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-bold"
                          style={{
                            backgroundColor: `${track.accent}15`,
                            color: track.accent,
                            borderColor: `${track.accent}30`,
                          }}
                        >
                          {track.name}
                        </Badge>
                        {isFullyAligned && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-emerald-300 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 font-semibold"
                          >
                            ✓ Alinhado
                          </Badge>
                        )}
                      </div>

                      {/* Par visual: Accent + Fonte + Tags de Imagens */}
                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1 font-mono">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block"
                            style={{ backgroundColor: c.accent_color || '#94a3b8' }}
                          />
                          {c.accent_color || 'sem cor'}
                        </span>
                        <span>•</span>
                        <span className="font-semibold">{c.font_family || 'Sem fonte'}</span>
                        <span>•</span>
                        <span
                          className={`font-semibold ${hasCover ? 'text-emerald-600' : 'text-amber-500'}`}
                        >
                          {hasCover ? '✓ Capa 16:9' : '✕ Falta Capa'}
                        </span>
                        <span>•</span>
                        <span
                          className={`font-semibold ${hasBanner ? 'text-indigo-600' : 'text-amber-500'}`}
                        >
                          {hasBanner ? '✓ Banner Panorâmico' : '✕ Falta Banner'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Ação individual de padronização */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleStandardizeCourse(c)}
                      disabled={isUpdating || batchStandardizing}
                      className="rounded-xl text-xs font-bold shadow-xs h-8 text-white hover:opacity-95"
                      style={{ backgroundColor: track.accent }}
                    >
                      {isUpdating ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Aplicando...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                          {isFullyAligned ? 'Reaplicar IA' : 'Padronizar Curso'}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Modal de Pré-visualização de imagem expandida */}
        {previewImage && (
          <div
            onClick={() => setPreviewImage(null)}
            className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4 cursor-pointer"
          >
            <div className="relative max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
              <img
                src={previewImage}
                alt="Visual do Curso"
                className="w-full h-auto object-contain max-h-[85vh]"
              />
              <button
                onClick={() => setPreviewImage(null)}
                className="absolute top-3 right-3 bg-black/60 text-white p-1.5 rounded-full hover:bg-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
