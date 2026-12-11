import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Search,
  BookOpen,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
  Award,
  Filter,
  X,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  Target,
  Zap,
  PlayCircle,
  Users,
  Compass,
  ArrowUpDown,
  ShoppingBag,
  Flame,
  Check,
  Eye,
  SlidersHorizontal,
  Star,
  UserCheck,
  Blocks,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'
import { MetodoMudarSection } from '@/components/classroom/MetodoMudarSection'
import { detectTrackForCourse } from '@/components/classroom/StandardizeCatalogModal'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import type { CourseRecord, ClassroomLessonRecord } from '@/types/community'
import { cn } from '@/lib/utils'
import { MudarCatalogImporterModal } from '@/components/classroom/MudarCatalogImporterModal'
import { Database } from 'lucide-react'

// Trilhas oficiais com identidade visual e tipográfica
export interface TrackTabConfig {
  id: string
  name: string
  shortName: string
  color: string
  fontFamily: string
  emoji: string
  description: string
  pillClass: string
}

export const TRACK_TABS: TrackTabConfig[] = [
  {
    id: 'todas',
    name: 'Todas as Trilhas',
    shortName: 'Todas',
    color: '#8b5cf6',
    fontFamily: 'Inter',
    emoji: '🌐',
    description: 'Explore todo o ecossistema prático de cursos e formações do MudarCurso.',
    pillClass: 'from-violet-600 via-purple-600 to-pink-500',
  },
  {
    id: 'marketing',
    name: 'Marketing & Vendas',
    shortName: 'Marketing',
    color: '#ec4899',
    fontFamily: 'Poppins',
    emoji: '🚀',
    description:
      'Tráfego, redes sociais, funis de atendimento e estratégias de geração de receita.',
    pillClass: 'from-pink-500 to-rose-500',
  },
  {
    id: 'tecnologia',
    name: 'Informática / Tecnologia',
    shortName: 'Informática',
    color: '#6366f1',
    fontFamily: 'Inter',
    emoji: '💻',
    description:
      'Sistemas, dados, automações, pacote de trabalho e ferramentas digitais essenciais.',
    pillClass: 'from-indigo-600 to-blue-600',
  },
  {
    id: 'redacao',
    name: 'Redação / Comunicação',
    shortName: 'Redação',
    color: '#f59e0b',
    fontFamily: 'Lato',
    emoji: '✍️',
    description: 'Copywriting, argumentação de impacto, revisão e comunicação profissional.',
    pillClass: 'from-amber-500 to-orange-500',
  },
  {
    id: 'concursos',
    name: 'Concursos / ENEM',
    shortName: 'Concursos',
    color: '#0ea5e9',
    fontFamily: 'Montserrat',
    emoji: '🎯',
    description:
      'Carreira pública, provas oficiais, simulados de alto nível e método de aprovação.',
    pillClass: 'from-sky-500 to-cyan-600',
  },
  {
    id: 'metodologia',
    name: 'Metodologia / Rotina',
    shortName: 'Metodologia',
    color: '#8b5cf6',
    fontFamily: 'Quicksand',
    emoji: '🧠',
    description: 'Planejamento 360, consistência de estudos, produtividade e disciplina aplicada.',
    pillClass: 'from-purple-600 to-violet-600',
  },
]

export type CourseLevelKey = 'todos' | 'iniciante' | 'intermediario' | 'avancado'

export function detectCourseLevel(
  course: CourseRecord,
): 'iniciante' | 'intermediario' | 'avancado' {
  const raw = (course.course_level || '').toLowerCase().trim()
  if (raw.includes('avan') || raw.includes('expert') || raw.includes('pro')) {
    return 'avancado'
  }
  if (raw.includes('intermed') || raw.includes('médio') || raw.includes('medio')) {
    return 'intermediario'
  }
  if (
    raw.includes('inic') ||
    raw.includes('básico') ||
    raw.includes('basico') ||
    raw.includes('zero')
  ) {
    return 'iniciante'
  }

  // Heurística pelo título e descrição caso course_level esteja vazio
  const text =
    `${course.title || ''} ${course.description || ''} ${course.slug || ''}`.toLowerCase()
  if (
    text.includes('avançado') ||
    text.includes('avancado') ||
    text.includes('expert') ||
    text.includes('profissional') ||
    text.includes('masterclass') ||
    text.includes('concurso') ||
    text.includes('serpro')
  ) {
    return 'avancado'
  }
  if (
    text.includes('intermediário') ||
    text.includes('intermediario') ||
    text.includes('produtividade') ||
    text.includes('redação') ||
    text.includes('redacao') ||
    text.includes('marketing') ||
    text.includes('vendas')
  ) {
    return 'intermediario'
  }
  return 'iniciante'
}

export function formatCourseLevelLabel(level: 'iniciante' | 'intermediario' | 'avancado'): string {
  switch (level) {
    case 'iniciante':
      return 'Iniciante'
    case 'intermediario':
      return 'Intermediário'
    case 'avancado':
      return 'Avançado'
  }
}

export default function Catalogo() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isAdminMaster = Boolean(
    user?.role === 'admin_master' || (pb.authStore?.record as any)?.role === 'admin_master',
  )
  const [isImporterOpen, setIsImporterOpen] = useState(false)
  const isLogged = Boolean(user || pb.authStore?.record)
  const openConectores = () => navigate('/comunidade/perfil?aba=conectores')

  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [lessonsCountMap, setLessonsCountMap] = useState<Record<string, number>>({})
  const [courseLandingsMap, setCourseLandingsMap] = useState<Record<string, string>>({})
  const [reviewsMap, setReviewsMap] = useState<Record<string, { average: number; count: number }>>(
    {},
  )
  const [isLoading, setIsLoading] = useState(true)

  // Filtros e ordenação estilo vitrine / e-commerce
  const [search, setSearch] = useState('')
  const [activeTrack, setActiveTrack] = useState<string>('todas')
  const [selectedFeaturedTrackId, setSelectedFeaturedTrackId] = useState<string | null>(null)
  const [featuredTracksList, setFeaturedTracksList] = useState<
    Array<{
      id: string
      title: string
      category?: string
      level?: string
      courseIds?: string[]
      count: number
    }>
  >([])
  const [levelFilter, setLevelFilter] = useState<CourseLevelKey>('todos')
  const [sortBy, setSortBy] = useState<
    'relevancia' | 'mais_avaliados' | 'mais_buscados' | 'recentes' | 'menor_preco' | 'maior_preco'
  >('relevancia')
  const [modalityFilter, setModalityFilter] = useState<'todas' | 'com_preco' | 'gratuitos'>('todas')
  const [priceRangeFilter, setPriceRangeFilter] = useState<
    'todos' | 'ate300' | '300a500' | 'acima500'
  >('todos')

  // Novos filtros validados pelo schema real de courses
  const [ratingFilter, setRatingFilter] = useState<'todos' | '4plus' | '4.5plus'>('todos')
  const [onlyNewFilter, setOnlyNewFilter] = useState<boolean>(false)
  const [certificateFilter, setCertificateFilter] = useState<
    'todos' | 'com_certificado' | 'sem_certificado'
  >('todos')
  const [instructorFilter, setInstructorFilter] = useState<string>('todos')

  // Carregar TODOS os cursos da coleção real via getFullList (sem limite de página que esconda itens), ordenados por título
  const loadCourses = useCallback(async () => {
    setIsLoading(true)
    try {
      const records = await pb.collection('courses').getFullList<CourseRecord>({
        sort: 'title',
        requestKey: null,
      })
      setCourses(records)

      // Carregar contagem de aulas por curso, landing pages vinculadas e avaliações reais
      try {
        const [lessons, landings, reviews] = await Promise.all([
          pb.collection('classroom_lessons').getFullList<ClassroomLessonRecord>({
            fields: 'id,course_id',
            requestKey: null,
          }),
          pb
            .collection('landing_pages')
            .getFullList<{
              id: string
              slug: string
              curso_id?: string
              status: string
            }>({
              filter: "status = 'publicada' && curso_id != ''",
              fields: 'id,slug,curso_id,status',
              requestKey: null,
            })
            .catch(() => []),
          pb
            .collection('course_reviews')
            .getFullList<{ id: string; course: string; rating: number }>({
              fields: 'id,course,rating',
              requestKey: null,
            })
            .catch(() => []),
        ])

        const map: Record<string, number> = {}
        for (const l of lessons) {
          if (l.course_id) {
            map[l.course_id] = (map[l.course_id] || 0) + 1
          }
        }
        setLessonsCountMap(map)

        const lMap: Record<string, string> = {}
        for (const lp of landings) {
          if (lp.curso_id && lp.slug) {
            lMap[lp.curso_id] = `/lp/${lp.slug}`
          }
        }
        setCourseLandingsMap(lMap)

        const rMap: Record<string, { sum: number; count: number }> = {}
        for (const r of reviews) {
          if (r.course && typeof r.rating === 'number' && r.rating > 0) {
            if (!rMap[r.course]) {
              rMap[r.course] = { sum: 0, count: 0 }
            }
            rMap[r.course].sum += r.rating
            rMap[r.course].count += 1
          }
        }
        const finalRMap: Record<string, { average: number; count: number }> = {}
        for (const cId of Object.keys(rMap)) {
          const item = rMap[cId]
          finalRMap[cId] = {
            average: Math.round((item.sum / item.count) * 10) / 10,
            count: item.count,
          }
        }
        setReviewsMap(finalRMap)
      } catch {
        /* fallback silencioso */
      }

      // Carregar trilhas de aprendizado existentes para exibição em destaque
      try {
        const tracks = await pb.collection('learning_tracks').getFullList<any>({
          sort: '-created',
        })
        if (tracks && tracks.length > 0) {
          const formatted = tracks.map((t) => {
            let courseIds: string[] = []
            if (Array.isArray(t.course_ids)) {
              courseIds = t.course_ids
            } else if (typeof t.course_ids === 'string') {
              try {
                courseIds = JSON.parse(t.course_ids)
              } catch {
                courseIds = []
              }
            }
            return {
              id: t.id,
              title: t.title || 'Trilha de Aprendizado',
              category: t.category,
              level: t.level,
              courseIds,
              count: courseIds.length,
            }
          })
          setFeaturedTracksList(formatted)
        }
      } catch {
        /* fallback silencioso caso a coleção não tenha registros */
      }
    } catch (err) {
      console.warn('Aviso: falha ao carregar cursos do catálogo:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCourses()
  }, [loadCourses])

  // Lista única de instrutores reais cadastrados nos cursos
  const availableInstructors = useMemo(() => {
    const set = new Set<string>()
    for (const c of courses) {
      const inst = (c.instructor_name || '').trim()
      if (inst) set.add(inst)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [courses])

  // Filtragem e ordenação inteligente estilo Vitrine / E-commerce
  const filteredCourses = useMemo(() => {
    const now = Date.now()
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000

    const list = courses.filter((course) => {
      const track = detectTrackForCourse(course)

      // Filtro por Trilha em Destaque selecionada
      if (selectedFeaturedTrackId) {
        const selectedTrackObj = featuredTracksList.find((t) => t.id === selectedFeaturedTrackId)
        if (selectedTrackObj) {
          if (selectedTrackObj.courseIds && selectedTrackObj.courseIds.length > 0) {
            if (!selectedTrackObj.courseIds.includes(course.id)) {
              return false
            }
          } else if (selectedTrackObj.category) {
            // Se não houver IDs fixos, filtra pela categoria da trilha
            if (
              track.id !== selectedTrackObj.category &&
              (course.category || '').toLowerCase() !== selectedTrackObj.category.toLowerCase()
            ) {
              return false
            }
          }
        }
      }

      // Filtro por trilha
      if (activeTrack !== 'todas' && track.id !== activeTrack) {
        return false
      }

      // Filtro por busca de texto (título, descrição, slug, instrutor e categoria)
      if (search.trim()) {
        const q = search.toLowerCase().trim()
        const titleMatch = (course.title || '').toLowerCase().includes(q)
        const descMatch = (course.description || '').toLowerCase().includes(q)
        const slugMatch = (course.slug || '').toLowerCase().includes(q)
        const instructorMatch = (course.instructor_name || '').toLowerCase().includes(q)
        const trackMatch =
          track.name.toLowerCase().includes(q) || track.id.toLowerCase().includes(q)
        const levelMatch = (course.course_level || '').toLowerCase().includes(q)

        if (
          !titleMatch &&
          !descMatch &&
          !slugMatch &&
          !instructorMatch &&
          !trackMatch &&
          !levelMatch
        ) {
          return false
        }
      }

      // Filtro por modalidade de preço
      if (modalityFilter === 'com_preco' && (!course.price || course.price <= 0)) {
        return false
      }
      if (modalityFilter === 'gratuitos' && course.price && course.price > 0) {
        return false
      }

      // Filtro por faixa de preço
      if (priceRangeFilter !== 'todos') {
        const p = course.price || 0
        if (priceRangeFilter === 'ate300' && (p <= 0 || p > 300)) {
          return false
        }
        if (priceRangeFilter === '300a500' && (p <= 300 || p > 500)) {
          return false
        }
        if (priceRangeFilter === 'acima500' && p <= 500) {
          return false
        }
      }

      // Filtro combinável por nível (Iniciante, Intermediário, Avançado)
      if (levelFilter !== 'todos') {
        const detected = detectCourseLevel(course)
        if (detected !== levelFilter) {
          return false
        }
      }

      // Novo: Filtro por Avaliação mínima (4+ ou 4.5+ estrelas)
      if (ratingFilter !== 'todos') {
        const rating =
          reviewsMap[course.id]?.average ??
          (typeof course.rating === 'number' && course.rating > 0 ? course.rating : 4.8) // fallback padrão 4.8
        if (ratingFilter === '4plus' && rating < 4.0) {
          return false
        }
        if (ratingFilter === '4.5plus' && rating < 4.5) {
          return false
        }
      }

      // Novo: Filtro "Novos" (cursos criados ou atualizados nos últimos 30 dias)
      if (onlyNewFilter) {
        const courseDate = new Date(course.created || course.updated || 0).getTime()
        if (now - courseDate > thirtyDaysMs) {
          return false
        }
      }

      // Novo: Filtro por Certificado (campo addons_settings ou certificate_template_id ou certificado padrão)
      if (certificateFilter !== 'todos') {
        const rawCourse = course as unknown as Record<string, unknown>
        const rawAddons = rawCourse.addons_settings
        const hasCert =
          Boolean(rawCourse.certificate_template_id) ||
          (typeof rawAddons === 'string' && rawAddons.includes('"enable_certificate":true')) ||
          (typeof rawAddons === 'object' &&
            rawAddons !== null &&
            Boolean((rawAddons as Record<string, unknown>).enable_certificate))

        if (certificateFilter === 'com_certificado' && !hasCert) {
          return false
        }
        if (certificateFilter === 'sem_certificado' && hasCert) {
          return false
        }
      }

      // Novo: Filtro por Professor / Instrutor
      if (instructorFilter !== 'todos') {
        const inst = (course.instructor_name || '').trim().toLowerCase()
        if (inst !== instructorFilter.toLowerCase()) {
          return false
        }
      }

      return true
    })

    // Ordenação dinâmica
    return list.sort((a, b) => {
      const aIsSerpro = a.slug?.includes('serpro') ? 1 : 0
      const bIsSerpro = b.slug?.includes('serpro') ? 1 : 0

      if (sortBy === 'mais_avaliados') {
        const aRating =
          reviewsMap[a.id]?.average ?? (typeof a.rating === 'number' && a.rating > 0 ? a.rating : 0)
        const bRating =
          reviewsMap[b.id]?.average ?? (typeof b.rating === 'number' && b.rating > 0 ? b.rating : 0)
        if (bRating !== aRating) return bRating - aRating
        const aCount = reviewsMap[a.id]?.count ?? 0
        const bCount = reviewsMap[b.id]?.count ?? 0
        if (bCount !== aCount) return bCount - aCount
        return (a.title || '').localeCompare(b.title || '')
      }

      if (sortBy === 'relevancia') {
        // Cursos em destaque / SERPRÓ primeiro, depois ordem alfabética
        if (bIsSerpro !== aIsSerpro) return bIsSerpro - aIsSerpro
        const aLessons = lessonsCountMap[a.id] || 0
        const bLessons = lessonsCountMap[b.id] || 0
        if (bLessons !== aLessons) return bLessons - aLessons
        return (a.title || '').localeCompare(b.title || '')
      }

      if (sortBy === 'mais_buscados') {
        const aLessons = lessonsCountMap[a.id] || 0
        const bLessons = lessonsCountMap[b.id] || 0
        return bLessons - aLessons
      }

      if (sortBy === 'recentes') {
        const aDate = new Date(a.created || a.updated || 0).getTime()
        const bDate = new Date(b.created || b.updated || 0).getTime()
        return bDate - aDate
      }

      if (sortBy === 'menor_preco') {
        const aPrice = a.price || 0
        const bPrice = b.price || 0
        return aPrice - bPrice
      }

      if (sortBy === 'maior_preco') {
        const aPrice = a.price || 0
        const bPrice = b.price || 0
        return bPrice - aPrice
      }

      return 0
    })
  }, [
    courses,
    activeTrack,
    selectedFeaturedTrackId,
    featuredTracksList,
    search,
    modalityFilter,
    priceRangeFilter,
    levelFilter,
    ratingFilter,
    onlyNewFilter,
    certificateFilter,
    instructorFilter,
    sortBy,
    lessonsCountMap,
    reviewsMap,
  ])

  // Estatísticas calculadas
  const stats = useMemo(() => {
    const total = courses.length
    const byTrack: Record<string, number> = {
      marketing: 0,
      tecnologia: 0,
      redacao: 0,
      concursos: 0,
      metodologia: 0,
    }

    for (const c of courses) {
      const t = detectTrackForCourse(c)
      if (byTrack[t.id] !== undefined) {
        byTrack[t.id]++
      } else {
        byTrack.metodologia++
      }
    }

    return { total, byTrack }
  }, [courses])

  const clearFilters = () => {
    setSearch('')
    setActiveTrack('todas')
    setSelectedFeaturedTrackId(null)
    setLevelFilter('todos')
    setSortBy('relevancia')
    setModalityFilter('todas')
    setPriceRangeFilter('todos')
    setRatingFilter('todos')
    setOnlyNewFilter(false)
    setCertificateFilter('todos')
    setInstructorFilter('todos')
  }

  const hasActiveFilters =
    activeTrack !== 'todas' ||
    Boolean(selectedFeaturedTrackId) ||
    Boolean(search) ||
    modalityFilter !== 'todas' ||
    priceRangeFilter !== 'todos' ||
    levelFilter !== 'todos' ||
    ratingFilter !== 'todos' ||
    onlyNewFilter ||
    certificateFilter !== 'todos' ||
    instructorFilter !== 'todos' ||
    sortBy !== 'relevancia'
  const activeTrackMeta = TRACK_TABS.find((t) => t.id === activeTrack) || TRACK_TABS[0]

  // Metadados dinâmicos e dados estruturados JSON-LD do Catálogo
  usePageMeta({
    title: 'Catálogo de Cursos — MudarCurso · Formações Práticas',
    description:
      'Explore o catálogo completo da Comunidade MudarCurso com 35+ cursos práticos em Marketing, Informática, Redação e Concursos com certificado oficial.',
    canonicalUrl: '/catalogo',
    ogImage: '/og-image.png',
    keywords: 'cursos online, informática para concursos, redação nota 1000, serpro, certificados',
    breadcrumbs: [
      { name: 'Início', path: '/home' },
      { name: 'Catálogo de Cursos', path: '/catalogo' },
    ],
    jsonLdExtra: {
      '@type': 'ItemList',
      name: 'Catálogo de Cursos Oficiais MudarCurso',
      description: 'Formações práticas com certificado e acompanhamento',
      numberOfItems: courses.length,
      itemListElement: courses.slice(0, 10).map((c, idx) => ({
        '@type': 'Course',
        position: idx + 1,
        name: c.title || 'Curso MudarCurso',
        description: c.description || 'Curso prático com certificado oficial',
        provider: {
          '@type': 'Organization',
          name: 'Comunidade MudarCurso',
          sameAs: 'https://www.mudarcurso.com.br',
        },
      })),
    },
  })

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-violet-500 selection:text-white">
      {/* 1. Header Público com Branding Oficial e Acesso */}
      <header className="sticky top-0 z-40 bg-card/85 backdrop-blur-md border-b border-border/80 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/catalogo" className="flex items-center gap-2.5 sm:gap-3 group">
            <BrandLogo variant="responsive" size="sm" />
            <div className="hidden sm:block border-l pl-3 border-border/80">
              <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-300 block tracking-wider">
                Catálogo de Cursos
              </span>
              <span className="text-[10px] text-muted-foreground block -mt-0.5 font-bold">
                Método MUDAR · Formações Práticas
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="#metodo-mudar"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5"
            >
              <Target className="h-3.5 w-3.5 text-violet-500" />
              <span>Método MUDAR</span>
            </a>
            <a
              href="#cursos"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1.5"
            >
              <BookOpen className="h-3.5 w-3.5 text-pink-500" />
              <span>Ver Cursos ({courses.length || '35+'})</span>
            </a>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition"
            >
              Área de Membros
            </Link>
            <Link
              to="/curso/serpro"
              className="gradient-button inline-flex items-center gap-1.5 text-xs font-black py-2 px-3.5 rounded-xl shadow-md"
            >
              <span>SERPRÓ 360</span>
              <ArrowRight className="h-3 w-3" />
            </Link>

            {isLogged && (
              <button
                type="button"
                onClick={openConectores}
                aria-label="Abrir Apps Conectados no perfil"
                title="Apps Conectados (Gmail, Google Drive, Slack e mais) — no seu perfil"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition cursor-pointer"
              >
                <Blocks className="h-3.5 w-3.5 text-violet-500" />
                <span className="hidden sm:inline">Apps Conectados</span>
              </button>
            )}

            {isAdminMaster && (
              <Button
                size="sm"
                onClick={() => setIsImporterOpen(true)}
                className="bg-gradient-to-r from-violet-600 via-pink-600 to-indigo-600 hover:opacity-95 text-white font-extrabold text-xs h-9 px-3.5 rounded-xl shadow-md gap-1.5 cursor-pointer"
                title="Importador de Catálogo MUDAR (Acesso exclusivo Admin Master)"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Importador MUDAR</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero Section com Identidade do Portal MudarCurso */}
        <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-20 border-b">
          {/* Luzes neon de fundo */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(139,92,246,0.14),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(236,72,153,0.12),transparent_45%)] pointer-events-none" />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-black uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-spin" />
              Catálogo Oficial · {courses.length || '35+'} Cursos Práticos com Entrega Real
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.12] text-foreground max-w-4xl mx-auto">
              Conhecimento que se transforma em{' '}
              <span className="bg-gradient-to-r from-violet-600 via-pink-500 to-indigo-600 bg-clip-text text-transparent">
                oportunidade e renda
              </span>
            </h1>

            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Explore o catálogo completo da Comunidade MudarCurso. Aprenda com didática passo a
              passo, exercícios aplicados e o <strong>Método MUDAR</strong> — focado em transformar
              sua prática em evidência real para o mercado.
            </p>

            {/* Quick Badges das Trilhas */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-pink-50 text-pink-700 border border-pink-200 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-800">
                <span>🚀</span> Marketing (#ec4899)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800">
                <span>💻</span> Informática (#6366f1)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                <span>✍️</span> Redação (#f59e0b)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800">
                <span>🎯</span> Concursos (#0ea5e9)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800">
                <span>🧠</span> Metodologia (#8b5cf6)
              </span>
            </div>

            {/* CTAs do Hero */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#cursos"
                className="gradient-button text-sm sm:text-base font-black py-3.5 px-8 rounded-2xl shadow-xl flex items-center gap-2 hover:scale-[1.02] transition-transform w-full sm:w-auto justify-center"
              >
                <span>Explorar Cursos Agora</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#metodo-mudar"
                className="inline-flex items-center justify-center gap-2 text-sm sm:text-base font-bold py-3.5 px-6 rounded-2xl border border-violet-200 dark:border-violet-800 bg-card hover:bg-violet-50 dark:hover:bg-violet-950/40 text-foreground transition-all w-full sm:w-auto"
              >
                <Compass className="h-4 w-4 text-violet-500" />
                <span>Conhecer o Método MUDAR</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground pt-4">
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Acesso Público ao Catálogo
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <Award className="h-4 w-4 text-emerald-500" /> Certificado com Validação Digital
              </span>
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Projetos Práticos e Portfólio
              </span>
            </div>
          </div>
        </section>

        {/* 3. Seção Método MUDAR (Texto literal + 5 etapas + subseções) */}
        <MetodoMudarSection />

        {/* 4. Vitrine / Loja Dinâmica de Cursos Oficiais (Estilo E-commerce Moderno) */}
        <section id="cursos" className="py-12 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            {/* Seção Nova: Trilhas em Destaque no Topo do Catálogo */}
            {featuredTracksList.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-lg bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
                      <GraduationCap className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-sm font-black text-foreground tracking-tight">
                      Trilhas de Aprendizado em Destaque
                    </h3>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-extrabold border-violet-200"
                    >
                      Jornadas Prontas
                    </Badge>
                  </div>
                  {selectedFeaturedTrackId && (
                    <button
                      type="button"
                      onClick={() => setSelectedFeaturedTrackId(null)}
                      className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      Ver todas as trilhas
                    </button>
                  )}
                </div>

                {/* Cards horizontais das Trilhas com Cursos Vinculados */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {featuredTracksList.slice(0, 6).map((track) => {
                    const isSelected = selectedFeaturedTrackId === track.id
                    return (
                      <div
                        key={track.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setSelectedFeaturedTrackId((prev) =>
                            prev === track.id ? null : track.id,
                          )
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedFeaturedTrackId((prev) =>
                              prev === track.id ? null : track.id,
                            )
                          }
                        }}
                        className={cn(
                          'p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden group',
                          isSelected
                            ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/40 shadow-sm ring-2 ring-violet-500/20'
                            : 'border-border/80 bg-card hover:border-violet-300 hover:shadow-xs',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-black uppercase tracking-wider mb-1"
                            >
                              {track.category || 'Formação'}
                            </Badge>
                            <h4 className="text-sm font-black text-foreground group-hover:text-violet-600 transition-colors line-clamp-1">
                              {track.title}
                            </h4>
                          </div>
                          <span
                            className={cn(
                              'text-[10px] font-black px-2 py-0.5 rounded-full shrink-0',
                              isSelected
                                ? 'bg-violet-600 text-white'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {track.count > 0 ? `${track.count} cursos` : 'Trilha'}
                          </span>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="text-[11px] font-medium">
                            {isSelected ? '✓ Filtrando catálogo' : 'Clique para ver cursos'}
                          </span>
                          <span className="text-[11px] font-bold text-violet-600 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                            {isSelected ? 'Limpar filtro' : 'Filtrar →'}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Header da Vitrine / Loja Dinâmica */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/80 pb-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950/70 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-[11px] font-black uppercase tracking-wider">
                  <ShoppingBag className="h-3.5 w-3.5 text-pink-500" />
                  Vitrine Oficial de Cursos
                </div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-foreground">
                  Loja Dinâmica & Formações
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
                  Escolha seu curso com base na sua trilha de interesse, garanta acesso imediato com
                  garantia incondicional e receba certificação com validação digital.
                </p>
              </div>

              {/* Badges de Destaque da Loja */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-card border border-violet-200 dark:border-violet-800/80 px-3.5 py-2 text-xs font-bold text-foreground shadow-xs">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span>{courses.length} formações oficiais</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/80 px-3.5 py-2 text-xs font-bold text-violet-700 dark:text-violet-300 shadow-xs">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  <span>Método MUDAR incluso</span>
                </span>
              </div>
            </div>

            {/* Painel de Filtros Avançados: Busca + Ordenação + Modalidade + Trilhas */}
            <Surface className="rounded-3xl border border-violet-200/80 bg-card/70 p-4 sm:p-5 shadow-xs dark:border-violet-900/60 space-y-4 backdrop-blur-sm">
              {/* Linha Superior: Busca + Dropdown de Ordenação + Limpar Filtros */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-lg">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar curso, ferramenta (ex: Excel, Linux, Copywriting) ou nicho..."
                    className="h-10 pl-10 pr-9 rounded-2xl border-violet-200 bg-background text-xs sm:text-sm focus-visible:ring-violet-400 dark:border-violet-800"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Controles de Ordenação e Filtro Rápido */}
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Dropdown de Ordenação */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-border bg-background text-xs font-bold text-foreground">
                    <ArrowUpDown className="h-3.5 w-3.5 text-violet-500" />
                    <span className="text-muted-foreground text-[11px]">Ordenar:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      aria-label="Ordenar cursos por"
                      className="bg-transparent font-black text-xs text-foreground focus:outline-hidden cursor-pointer"
                    >
                      <option value="relevancia">Relevância / Destaques</option>
                      <option value="mais_avaliados">★ Mais Bem Avaliados</option>
                      <option value="recentes">Mais Novos (Recentes)</option>
                      <option value="menor_preco">Menor Preço</option>
                      <option value="maior_preco">Maior Preço</option>
                      <option value="mais_buscados">Mais Conteúdo (Aulas)</option>
                    </select>
                  </div>

                  {/* Filtro por Faixa de Preço */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-border bg-background text-xs font-bold text-foreground">
                    <Filter className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-muted-foreground text-[11px]">Faixa de Preço:</span>
                    <select
                      value={priceRangeFilter}
                      onChange={(e) => setPriceRangeFilter(e.target.value as any)}
                      aria-label="Filtrar por faixa de preço"
                      className="bg-transparent font-black text-xs text-foreground focus:outline-hidden cursor-pointer"
                    >
                      <option value="todos">Qualquer Valor</option>
                      <option value="ate300">Até R$ 300</option>
                      <option value="300a500">R$ 301 a R$ 500</option>
                      <option value="acima500">Acima de R$ 500</option>
                    </select>
                  </div>

                  {/* Filtro Combinável de Nível */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-border bg-background text-xs font-bold text-foreground">
                    <GraduationCap className="h-3.5 w-3.5 text-pink-500" />
                    <span className="text-muted-foreground text-[11px]">Nível:</span>
                    <select
                      value={levelFilter}
                      onChange={(e) => setLevelFilter(e.target.value as CourseLevelKey)}
                      aria-label="Filtrar por nível do curso"
                      className="bg-transparent font-black text-xs text-foreground focus:outline-hidden cursor-pointer"
                    >
                      <option value="todos">Todos os Níveis</option>
                      <option value="iniciante">Iniciante</option>
                      <option value="intermediario">Intermediário</option>
                      <option value="avancado">Avançado</option>
                    </select>
                  </div>

                  {/* Filtro de Modalidade (Todos / Com Preço / Comunidade) */}
                  <div className="inline-flex p-1 rounded-2xl bg-muted/60 border border-border/80 text-xs">
                    <button
                      type="button"
                      onClick={() => setModalityFilter('todas')}
                      className={cn(
                        'px-2.5 py-1 rounded-xl font-bold transition-all',
                        modalityFilter === 'todas'
                          ? 'bg-card text-foreground shadow-xs font-black'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalityFilter('com_preco')}
                      className={cn(
                        'px-2.5 py-1 rounded-xl font-bold transition-all',
                        modalityFilter === 'com_preco'
                          ? 'bg-card text-foreground shadow-xs font-black'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Certificação
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalityFilter('gratuitos')}
                      className={cn(
                        'px-2.5 py-1 rounded-xl font-bold transition-all',
                        modalityFilter === 'gratuitos'
                          ? 'bg-card text-foreground shadow-xs font-black'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Comunidade
                    </button>
                  </div>

                  {/* NOVO: Filtro por Avaliação Mínima (Estrelas) */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-border bg-background text-xs font-bold text-foreground">
                    <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                    <span className="text-muted-foreground text-[11px]">Avaliação:</span>
                    <select
                      value={ratingFilter}
                      onChange={(e) => setRatingFilter(e.target.value as any)}
                      aria-label="Filtrar por avaliação mínima"
                      className="bg-transparent font-black text-xs text-foreground focus:outline-hidden cursor-pointer"
                    >
                      <option value="todos">Qualquer Nota</option>
                      <option value="4plus">★ 4.0+ estrelas</option>
                      <option value="4.5plus">★ 4.5+ estrelas</option>
                    </select>
                  </div>

                  {/* NOVO: Filtro por Certificado Oficial */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-border bg-background text-xs font-bold text-foreground">
                    <Award className="h-3.5 w-3.5 text-fuchsia-500" />
                    <span className="text-muted-foreground text-[11px]">Certificado:</span>
                    <select
                      value={certificateFilter}
                      onChange={(e) => setCertificateFilter(e.target.value as any)}
                      aria-label="Filtrar por emissão de certificado"
                      className="bg-transparent font-black text-xs text-foreground focus:outline-hidden cursor-pointer"
                    >
                      <option value="todos">Todos</option>
                      <option value="com_certificado">Com Certificado</option>
                      <option value="sem_certificado">Sem Certificado</option>
                    </select>
                  </div>

                  {/* NOVO: Filtro por Professor / Instrutor */}
                  {availableInstructors.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border border-border bg-background text-xs font-bold text-foreground">
                      <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                      <span className="text-muted-foreground text-[11px]">Professor:</span>
                      <select
                        value={instructorFilter}
                        onChange={(e) => setInstructorFilter(e.target.value)}
                        aria-label="Filtrar por professor"
                        className="bg-transparent font-black text-xs text-foreground focus:outline-hidden cursor-pointer max-w-[130px] truncate"
                      >
                        <option value="todos">Todos</option>
                        {availableInstructors.map((inst) => (
                          <option key={inst} value={inst}>
                            {inst}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* NOVO: Botão/Chip Rápido "Novos (30 dias)" */}
                  <button
                    type="button"
                    onClick={() => setOnlyNewFilter((prev) => !prev)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border text-xs font-black transition-all cursor-pointer',
                      onlyNewFilter
                        ? 'border-violet-500 bg-violet-600 text-white shadow-xs'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                    <span>Novos (30 dias)</span>
                  </button>

                  {hasActiveFilters && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={clearFilters}
                      className="h-9 rounded-2xl text-xs font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 px-3 gap-1.5 shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Limpar Filtros
                    </Button>
                  )}
                </div>
              </div>

              {/* Barra de Filtros Ativos (Chips com remoção individual) */}
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/40 text-xs">
                  <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1 mr-1">
                    <SlidersHorizontal className="h-3 w-3 text-violet-500" />
                    Filtros ativos:
                  </span>

                  {selectedFeaturedTrackId && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-800 text-[11px] font-bold">
                      Trilha em Destaque:{' '}
                      {featuredTracksList.find((t) => t.id === selectedFeaturedTrackId)?.title ||
                        'Trilha Selecionada'}
                      <button
                        type="button"
                        onClick={() => setSelectedFeaturedTrackId(null)}
                        aria-label="Remover filtro de trilha em destaque"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {search.trim() && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200 border border-violet-200 dark:border-violet-800 text-[11px] font-bold">
                      Busca: &ldquo;{search}&rdquo;
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label="Remover busca"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {activeTrack !== 'todas' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-200 border border-pink-200 dark:border-pink-800 text-[11px] font-bold">
                      Trilha: {activeTrackMeta.shortName}
                      <button
                        type="button"
                        onClick={() => setActiveTrack('todas')}
                        aria-label="Remover trilha"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {levelFilter !== 'todos' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold">
                      Nível: {formatCourseLevelLabel(levelFilter as any)}
                      <button
                        type="button"
                        onClick={() => setLevelFilter('todos')}
                        aria-label="Remover filtro de nível"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {priceRangeFilter !== 'todos' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
                      Preço:{' '}
                      {priceRangeFilter === 'ate300'
                        ? 'Até R$ 300'
                        : priceRangeFilter === '300a500'
                          ? 'R$ 301 a R$ 500'
                          : 'Acima de R$ 500'}
                      <button
                        type="button"
                        onClick={() => setPriceRangeFilter('todos')}
                        aria-label="Remover filtro de preço"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {modalityFilter !== 'todas' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-[11px] font-bold">
                      {modalityFilter === 'com_preco' ? 'Certificação' : 'Comunidade'}
                      <button
                        type="button"
                        onClick={() => setModalityFilter('todas')}
                        aria-label="Remover modalidade"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {sortBy !== 'relevancia' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-muted text-foreground border border-border text-[11px] font-bold">
                      Ordem:{' '}
                      {sortBy === 'mais_avaliados'
                        ? 'Mais Avaliados'
                        : sortBy === 'recentes'
                          ? 'Recentes'
                          : sortBy === 'menor_preco'
                            ? 'Menor Preço'
                            : sortBy === 'maior_preco'
                              ? 'Maior Preço'
                              : 'Mais Conteúdo'}
                      <button
                        type="button"
                        onClick={() => setSortBy('relevancia')}
                        aria-label="Resetar ordenação"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {ratingFilter !== 'todos' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-800 text-[11px] font-bold">
                      ★ {ratingFilter === '4plus' ? '4.0+ estrelas' : '4.5+ estrelas'}
                      <button
                        type="button"
                        onClick={() => setRatingFilter('todos')}
                        aria-label="Remover filtro de avaliação"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {onlyNewFilter && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-200 border border-violet-300 dark:border-violet-800 text-[11px] font-bold">
                      ✨ Novos (últimos 30 dias)
                      <button
                        type="button"
                        onClick={() => setOnlyNewFilter(false)}
                        aria-label="Remover filtro de novos"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {certificateFilter !== 'todos' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-950/60 dark:text-fuchsia-200 border border-fuchsia-300 dark:border-fuchsia-800 text-[11px] font-bold">
                      {certificateFilter === 'com_certificado'
                        ? 'Com Certificado'
                        : 'Sem Certificado'}
                      <button
                        type="button"
                        onClick={() => setCertificateFilter('todos')}
                        aria-label="Remover filtro de certificado"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  {instructorFilter !== 'todos' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-100 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-800 text-[11px] font-bold">
                      Prof: {instructorFilter}
                      <button
                        type="button"
                        onClick={() => setInstructorFilter('todos')}
                        aria-label="Remover filtro de professor"
                        className="hover:text-red-500 transition-colors ml-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[11px] font-extrabold text-violet-600 dark:text-violet-400 hover:underline ml-1 cursor-pointer"
                  >
                    Resetar tudo
                  </button>
                </div>
              )}

              {/* Linha Inferior: Pílulas das Trilhas Oficiais com Contagem Viva e Estilos Dinâmicos */}
              <div className="pt-2 border-t border-border/60">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {TRACK_TABS.map((track) => {
                    const isActive = activeTrack === track.id
                    const count =
                      track.id === 'todas' ? courses.length : stats.byTrack[track.id] || 0

                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => setActiveTrack(track.id)}
                        className={cn(
                          'px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap shrink-0 border cursor-pointer',
                          isActive
                            ? 'text-white shadow-md scale-[1.02]'
                            : 'bg-background border-border/80 text-foreground/80 hover:border-violet-400 hover:text-foreground',
                        )}
                        style={{
                          backgroundColor: isActive ? track.color : undefined,
                          borderColor: isActive ? track.color : undefined,
                        }}
                      >
                        <span className="text-sm">{track.emoji}</span>
                        <span>{track.name}</span>
                        <span
                          className={cn(
                            'text-[10px] px-1.5 py-0.5 rounded-full font-bold',
                            isActive ? 'bg-black/25 text-white' : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {count}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </Surface>

            {/* Informações da Trilha Ativa */}
            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: activeTrackMeta.color }}
                />
                <span className="font-bold text-foreground">{activeTrackMeta.name}:</span>
                <span className="hidden sm:inline">{activeTrackMeta.description}</span>
              </div>
              <span className="font-bold shrink-0">
                Mostrando <strong className="text-foreground">{filteredCourses.length}</strong> de{' '}
                {courses.length}
              </span>
            </div>

            {/* Estado de Carregamento com Skeletons Estilo Loja */}
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="rounded-3xl border border-border/70 bg-card overflow-hidden shadow-xs space-y-4 animate-pulse"
                  >
                    <div className="aspect-video w-full bg-muted/80" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 bg-muted rounded-full w-3/4" />
                      <div className="h-3 bg-muted rounded-full w-full" />
                      <div className="h-3 bg-muted rounded-full w-2/3" />
                      <div className="pt-3 border-t border-border/50 flex justify-between items-center">
                        <div className="h-5 bg-muted rounded-md w-20" />
                        <div className="h-8 bg-muted rounded-xl w-28" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCourses.length === 0 ? (
              <Surface className="p-8 sm:p-14 rounded-3xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-5 bg-card/60 backdrop-blur-sm">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-violet-100 to-pink-100 text-violet-600 dark:from-violet-950/60 dark:to-pink-950/40 dark:text-violet-300 shadow-sm border border-violet-200/60 dark:border-violet-800/60">
                  <Search className="h-8 w-8" />
                </div>
                <div className="space-y-1.5 max-w-lg mx-auto">
                  <h3 className="text-xl font-black text-foreground tracking-tight">
                    Nenhum curso encontrado com esses filtros
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Não encontramos cursos que correspondam à combinação ativa de busca, trilha,
                    nível ou faixa de preço. Experimente relaxar um dos filtros ou restaurar o
                    catálogo completo.
                  </p>
                </div>

                {/* Sugestões de Trilhas Rápidas no Estado Vazio */}
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[11px] text-muted-foreground font-bold mr-1">
                    Sugestões populares:
                  </span>
                  {TRACK_TABS.filter((t) => t.id !== 'todas')
                    .slice(0, 4)
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          clearFilters()
                          setActiveTrack(t.id)
                        }}
                        className="px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold transition-all text-foreground flex items-center gap-1.5 shadow-2xs"
                      >
                        <span>{t.emoji}</span>
                        <span>{t.shortName}</span>
                      </button>
                    ))}
                </div>

                <div className="pt-3 flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    type="button"
                    onClick={clearFilters}
                    className="gradient-button h-10 px-5 rounded-2xl text-xs font-black gap-2 shadow-md"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Limpar Todos os Filtros
                  </Button>
                  <Link
                    to="/curso/serpro"
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-2xl border border-violet-200 dark:border-violet-800 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 transition"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                    <span>Conhecer SERPRÓ 360</span>
                  </Link>
                </div>
              </Surface>
            ) : (
              /* Grade Estilo Vitrine E-Commerce dos Cursos Oficiais */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {filteredCourses.map((course) => {
                  const track = detectTrackForCourse(course)
                  const accentColor = course.accent_color || track.accent
                  const fontFamily = course.font_family || track.font
                  const lessonsCount = lessonsCountMap[course.id] || 0
                  const isSpecialSerpro =
                    course.slug === 'serpro-capacitacao' || course.slug?.includes('serpro')
                  const linkedLandingUrl = courseLandingsMap[course.id]
                  const targetLandingUrl =
                    linkedLandingUrl ||
                    (isSpecialSerpro ? '/curso/serpro' : `/cursos/${course.slug}`)

                  // Imagem de capa padronizada com fallback seguro
                  const coverImage =
                    course.course_cover ||
                    course.module_banner_image ||
                    `https://img.usecurling.com/p/800/450?q=${encodeURIComponent(track.coverKeyword)}`

                  const displayPrice = course.price && course.price > 0 ? course.price : 497
                  const originalPrice =
                    typeof course.original_price === 'number' && course.original_price > 0
                      ? course.original_price
                      : 997
                  const hasDiscount = originalPrice > displayPrice
                  const discountPercent = hasDiscount
                    ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
                    : 0

                  return (
                    <div
                      key={course.id}
                      className="group relative flex flex-col justify-between rounded-3xl border bg-card overflow-hidden shadow-xs hover:shadow-2xl transition-all duration-300 hover:-translate-y-1.5"
                      style={{
                        borderColor: `${accentColor}60`,
                        boxShadow: `0 4px 20px -2px ${accentColor}18`,
                        fontFamily,
                      }}
                    >
                      {/* Brilho / iluminação de destaque sutil na cor da trilha no topo */}
                      <div
                        className="absolute -top-12 -right-12 w-32 h-32 rounded-full pointer-events-none blur-2xl opacity-40 group-hover:opacity-80 transition-opacity"
                        style={{ backgroundColor: accentColor }}
                      />

                      {/* Topo da Vitrine: Capa 16:9 com overlay gradiente + badges */}
                      <div>
                        <div className="relative aspect-video w-full overflow-hidden bg-muted">
                          <img
                            src={coverImage}
                            alt={course.title}
                            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                          {/* Faixa Superior: Badge da Trilha + Selo Especial */}
                          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                            <span
                              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-md backdrop-blur-md border border-white/20"
                              style={{
                                backgroundColor: accentColor,
                                boxShadow: `0 2px 10px ${accentColor}60`,
                              }}
                            >
                              {track.name}
                            </span>

                            <div className="flex items-center gap-1 flex-wrap justify-end">
                              {course.is_destaque_home && (
                                <Badge className="bg-amber-500 hover:bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider shadow-md">
                                  ★ Destaque
                                </Badge>
                              )}
                              {course.is_promocao_semana && (
                                <Badge className="bg-pink-600 hover:bg-pink-600 text-white text-[9px] font-black uppercase tracking-wider shadow-md animate-pulse">
                                  🔥 Promoção da Semana
                                </Badge>
                              )}
                              {isSpecialSerpro ? (
                                <Badge className="bg-pink-600 hover:bg-pink-600 text-white text-[9px] font-black uppercase tracking-wider shadow-md">
                                  ★ SERPRÓ
                                </Badge>
                              ) : !course.is_destaque_home && !course.is_promocao_semana ? (
                                <span className="px-2 py-0.5 rounded-full bg-black/60 text-white/90 text-[10px] font-bold backdrop-blur-md border border-white/10">
                                  Oficial MUDAR
                                </span>
                              ) : null}
                            </div>
                          </div>

                          {/* Faixa Inferior da Capa: Preço e Modalidade de Compra */}
                          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-white/80 block uppercase font-bold tracking-wider">
                                  Valor da Inscrição
                                </span>
                                {hasDiscount && (
                                  <span className="text-[10px] text-white/60 line-through font-semibold">
                                    R${' '}
                                    {Number(originalPrice).toLocaleString('pt-BR', {
                                      minimumFractionDigits: 0,
                                      maximumFractionDigits: 0,
                                    })}
                                  </span>
                                )}
                              </div>
                              <div className="inline-flex items-baseline gap-1 text-white">
                                <span className="text-xs font-bold text-white/90">R$</span>
                                <span className="text-xl sm:text-2xl font-black tracking-tight leading-none">
                                  {Number(displayPrice).toLocaleString('pt-BR', {
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 0,
                                  })}
                                </span>
                                <span className="text-[10px] text-white/70">à vista ou PIX</span>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1">
                              {hasDiscount && (
                                <Badge className="bg-emerald-500 text-white font-black text-[10px] py-0 px-2 shadow-md">
                                  {discountPercent}% OFF
                                </Badge>
                              )}
                              <span className="px-2.5 py-1 rounded-xl bg-white/90 text-slate-900 font-black text-[11px] shadow-sm backdrop-blur-md">
                                {course.price && course.price > 0
                                  ? 'Certificado Incluso'
                                  : 'Acesso Livre'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Corpo do Card da Vitrine */}
                        <div className="p-4 sm:p-5 space-y-3">
                          <div className="space-y-1.5">
                            {/* Linha de Metadados: Trilha, Nível e Avaliação Real */}
                            <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="w-2 h-2 rounded-full inline-block"
                                  style={{ backgroundColor: accentColor }}
                                />
                                <span>{track.name}</span>
                                <span className="text-border">•</span>
                                <span className="text-violet-600 dark:text-violet-400 font-black">
                                  {formatCourseLevelLabel(detectCourseLevel(course))}
                                </span>
                              </div>

                              {/* Média Real da Coleção course_reviews com fallback no rating agregado do curso */}
                              {(() => {
                                const realRev = reviewsMap[course.id]
                                const effectiveRating =
                                  realRev?.average ??
                                  (typeof course.rating === 'number' && course.rating > 0
                                    ? course.rating
                                    : null)
                                const count = realRev?.count ?? 0

                                return (
                                  <div className="flex items-center gap-1 text-amber-500 font-black">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    <span>
                                      {effectiveRating
                                        ? Number(effectiveRating).toFixed(1)
                                        : 'Novo'}
                                    </span>
                                    {count > 0 && (
                                      <span className="text-[9px] text-muted-foreground font-semibold">
                                        ({count})
                                      </span>
                                    )}
                                  </div>
                                )
                              })()}
                            </div>

                            <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-snug group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                              {course.title}
                            </h3>

                            {/* Instrutor */}
                            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-semibold">
                              <span>Instrutor:</span>
                              <strong className="text-foreground font-bold">
                                {course.instructor_name?.trim() || 'Equipe MudarCurso'}
                              </strong>
                            </div>

                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                              {course.description ||
                                'Formação prática passo a passo pelo Método MUDAR com exercícios, mentoria e certificação oficial com validação por QR Code.'}
                            </p>
                          </div>

                          {/* Recursos Inclusos na Formação */}
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-[11px]">
                            <div className="flex items-center gap-1.5 text-foreground/90 font-bold">
                              <PlayCircle className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                              <span className="truncate">
                                {lessonsCount > 0
                                  ? `${lessonsCount} aulas gravadas`
                                  : 'Formação guiada'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 text-foreground/90 font-bold">
                              <Award className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                              <span className="truncate">Certificado com QR</span>
                            </div>

                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                              <span className="truncate">Garantia 7 dias</span>
                            </div>

                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                              <span className="truncate">Acesso imediato</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Rodapé da Vitrine: Botão de Checkout E-Commerce + Ver Detalhes */}
                      <div className="p-4 sm:p-5 pt-0 space-y-2">
                        <Link
                          to={`/matricula/serpro?curso=${encodeURIComponent(course.slug || course.id)}`}
                          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-black text-white transition-all shadow-md hover:shadow-lg hover:opacity-95 gradient-button"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          <span>
                            Garantir Vaga por R${' '}
                            {Number(displayPrice).toLocaleString('pt-BR', {
                              minimumFractionDigits: 0,
                            })}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                        </Link>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <Link
                            to={targetLandingUrl}
                            className="flex-1 text-center py-1.5 px-3 rounded-xl text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                          >
                            <span>
                              {linkedLandingUrl
                                ? 'Página de Vendas'
                                : isSpecialSerpro
                                  ? 'Conhecer SERPRÓ 360'
                                  : 'Mais Detalhes do Curso'}
                            </span>
                          </Link>

                          <Link
                            to="/comunidade/sala-de-aula"
                            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline px-2 py-1"
                          >
                            Sala de Aula
                          </Link>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* 5. Banner de Conversão / SERPRÓ em Destaque */}
        <section className="py-12 border-t bg-gradient-to-b from-card to-background">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="rounded-3xl border-2 border-violet-200 dark:border-violet-800 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/10 p-6 sm:p-10 text-center space-y-4 shadow-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-xs font-black uppercase tracking-wider border border-violet-300 dark:border-violet-700">
                <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                Destaque Especial para Carreiras Públicas
              </span>

              <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-foreground tracking-tight">
                Preparação SERPRÓ — Tecnologia, Métodos & Carreira Pública
              </h3>

              <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Acesse o curso oficial de TI pública com metodologia Planner 360, aulas ao vivo,
                banco de simulados e acompanhamento da inteligência Donna Simpática.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  to="/curso/serpro"
                  className="gradient-button text-xs sm:text-sm font-black py-3 px-6 rounded-2xl shadow-lg flex items-center gap-2"
                >
                  <span>Acessar Formação SERPRÓ por R$ 297</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/comunidade/sala-de-aula"
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold py-3 px-5 rounded-2xl border border-violet-200 dark:border-violet-800 bg-card hover:bg-violet-50 dark:hover:bg-violet-950/40 text-foreground transition"
                >
                  <GraduationCap className="h-4 w-4 text-violet-500" />
                  <span>Acessar a Sala de Aula</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Faixa de Newsletter e Popup de Saída (Renderizados nas rotas configuradas) */}
      <NewsletterBand />
      <ExitIntentPopup />

      {/* 6. Footer Oficial do Catálogo */}
      <footer className="border-t bg-card py-10 text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo variant="responsive" size="xs" />
            <p className="text-[11px]">
              © {new Date().getFullYear()} {BRAND_INFO.legalEntity}. Todos os direitos reservados.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
            <Link to="/catalogo" className="text-violet-600 dark:text-violet-400 hover:underline">
              Catálogo de Cursos
            </Link>
            <span>·</span>
            <Link
              to="/curso/serpro"
              className="hover:text-violet-600 dark:hover:text-violet-400 hover:underline"
            >
              Formação SERPRÓ
            </Link>
            <span>·</span>
            <Link
              to="/validar"
              className="hover:text-violet-600 dark:hover:text-violet-400 hover:underline"
            >
              Validar Certificado
            </Link>
            <span>·</span>
            <Link
              to="/login"
              className="hover:text-violet-600 dark:hover:text-violet-400 hover:underline"
            >
              Entrar
            </Link>
          </div>
        </div>
      </footer>

      {isAdminMaster && (
        <MudarCatalogImporterModal
          open={isImporterOpen}
          onClose={() => setIsImporterOpen(false)}
          onSuccess={() => {
            loadCourses()
          }}
        />
      )}
    </div>
  )
}
