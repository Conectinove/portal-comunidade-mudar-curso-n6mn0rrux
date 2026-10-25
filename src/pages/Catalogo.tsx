import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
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
import pb from '@/lib/pocketbase/client'
import type { CourseRecord, ClassroomLessonRecord } from '@/types/community'
import { cn } from '@/lib/utils'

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

export default function Catalogo() {
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [lessonsCountMap, setLessonsCountMap] = useState<Record<string, number>>({})
  const [courseLandingsMap, setCourseLandingsMap] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(true)

  // Filtros
  const [search, setSearch] = useState('')
  const [activeTrack, setActiveTrack] = useState<string>('todas')
  const [modalityFilter, setModalityFilter] = useState<'todas' | 'com_preco' | 'gratuitos'>('todas')

  // Carregar dados de cursos do PocketBase
  const loadCourses = useCallback(async () => {
    setIsLoading(true)
    try {
      const records = await pb.collection('courses').getFullList<CourseRecord>({
        filter: 'active = true',
        sort: 'title',
        requestKey: null,
      })
      setCourses(records)

      // Carregar contagem de aulas por curso e landing pages vinculadas
      try {
        const [lessons, landings] = await Promise.all([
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
      } catch {
        /* fallback silencioso */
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

  // Filtragem de cursos
  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const track = detectTrackForCourse(course)

      // Filtro por trilha
      if (activeTrack !== 'todas' && track.id !== activeTrack) {
        return false
      }

      // Filtro por busca de texto (título, descrição, slug)
      if (search.trim()) {
        const q = search.toLowerCase().trim()
        const titleMatch = (course.title || '').toLowerCase().includes(q)
        const descMatch = (course.description || '').toLowerCase().includes(q)
        const slugMatch = (course.slug || '').toLowerCase().includes(q)
        if (!titleMatch && !descMatch && !slugMatch) return false
      }

      // Filtro por modalidade de preço
      if (modalityFilter === 'com_preco' && (!course.price || course.price <= 0)) {
        return false
      }
      if (modalityFilter === 'gratuitos' && course.price && course.price > 0) {
        return false
      }

      return true
    })
  }, [courses, activeTrack, search, modalityFilter])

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
    setModalityFilter('todas')
  }

  const hasActiveFilters =
    search.trim() !== '' || activeTrack !== 'todas' || modalityFilter !== 'todas'

  const activeTrackMeta = TRACK_TABS.find((t) => t.id === activeTrack) || TRACK_TABS[0]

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

        {/* 4. Vitrine de Cursos com Filtros por Trilha e Busca */}
        <section id="cursos" className="py-12 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            {/* Faixa Única de Controle e Estatísticas */}
            <Surface className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent p-4 sm:p-5 shadow-xs dark:border-violet-900/60 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground truncate">
                        Grade Oficial de Cursos
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800">
                        <Sparkles className="h-2.5 w-2.5" /> {filteredCourses.length} disponíveis
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {activeTrackMeta.description}
                    </p>
                  </div>
                </div>

                {/* Badges de Contagem Viva */}
                <div className="flex items-center gap-2 self-start sm:self-center shrink-0 flex-wrap">
                  <span className="inline-flex items-center gap-1 rounded-xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200/80 dark:border-violet-800 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    <Layers className="h-3 w-3" /> {courses.length} cursos cadastrados
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-pink-50 dark:bg-pink-950/60 border border-pink-200/80 dark:border-pink-800 px-2.5 py-1 text-[11px] font-bold text-pink-700 dark:text-pink-300">
                    <Target className="h-3 w-3" /> 5 trilhas profissionais
                  </span>
                </div>
              </div>

              {/* Linha 1 de Filtros: Barra de Busca + Filtro de Modalidade */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-violet-100 dark:border-violet-900/50">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar curso por título, nicho ou palavra-chave..."
                    className="h-9 pl-9 pr-8 rounded-xl border-violet-200 bg-background text-xs focus-visible:ring-violet-400 dark:border-violet-800"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Filtro de Modalidade (Todos / Com Preço / Comunidade) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setModalityFilter('todas')}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap shadow-2xs',
                      modalityFilter === 'todas'
                        ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs'
                        : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                    )}
                  >
                    Todos ({courses.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalityFilter('com_preco')}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap shadow-2xs',
                      modalityFilter === 'com_preco'
                        ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs'
                        : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                    )}
                  >
                    Formações com Certificação
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalityFilter('gratuitos')}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap shadow-2xs',
                      modalityFilter === 'gratuitos'
                        ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs'
                        : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                    )}
                  >
                    Inclusos na Comunidade
                  </button>

                  {hasActiveFilters && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={clearFilters}
                      className="h-8 rounded-xl text-xs font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 px-2.5 gap-1 shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Limpar
                    </Button>
                  )}
                </div>
              </div>

              {/* Linha 2 de Filtros: Pílulas de Trilhas Oficiais */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
                {TRACK_TABS.map((track) => {
                  const isActive = activeTrack === track.id
                  const count = track.id === 'todas' ? courses.length : stats.byTrack[track.id] || 0

                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => setActiveTrack(track.id)}
                      className={cn(
                        'px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 border shadow-2xs',
                        isActive
                          ? 'text-white border-transparent shadow-xs'
                          : 'bg-card border-violet-200 dark:border-violet-800/80 text-foreground/80 hover:border-violet-400 hover:text-foreground',
                      )}
                      style={{
                        backgroundColor: isActive ? track.color : undefined,
                        borderColor: isActive ? track.color : undefined,
                      }}
                    >
                      <span>{track.emoji}</span>
                      <span>{track.name}</span>
                      <span
                        className={cn(
                          'text-[10px] px-1.5 py-0.2 rounded-md font-bold',
                          isActive ? 'bg-black/20 text-white' : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Surface>

            {/* Grid de Cursos Padronizados */}
            {isLoading ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-10 h-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-muted-foreground font-bold">
                  Carregando catálogo de cursos...
                </p>
              </div>
            ) : filteredCourses.length === 0 ? (
              <Surface className="p-8 sm:p-12 rounded-3xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-3">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
                  <Search className="h-6 w-6" />
                </div>
                <h3 className="text-base font-black text-foreground">
                  Nenhum curso encontrado para os filtros selecionados
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                  Tente alterar o termo de busca ou selecionar outra trilha para ver os cursos
                  disponíveis.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    onClick={clearFilters}
                    className="gradient-button h-9 px-4 rounded-xl text-xs font-black gap-1.5"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Limpar Todos os Filtros
                  </Button>
                </div>
              </Surface>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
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

                  // Imagem de capa com fallback robusto
                  const coverImage =
                    course.course_cover ||
                    course.module_banner_image ||
                    `https://img.usecurling.com/p/800/450?q=${encodeURIComponent(track.coverKeyword)}`

                  return (
                    <div
                      key={course.id}
                      className="group relative flex flex-col justify-between rounded-3xl border bg-card overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                      style={{
                        borderColor: `${accentColor}35`,
                        fontFamily,
                      }}
                    >
                      {/* Topo: Capa 16:9 com badge de trilha */}
                      <div>
                        <div className="relative aspect-video w-full overflow-hidden bg-muted">
                          <img
                            src={coverImage}
                            alt={course.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                          {/* Badge de Trilha no Canto Superior */}
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span
                              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-md backdrop-blur-md"
                              style={{ backgroundColor: accentColor }}
                            >
                              {track.name}
                            </span>
                            {isSpecialSerpro && (
                              <Badge className="bg-pink-600 hover:bg-pink-600 text-white text-[9px] font-black uppercase">
                                Em Destaque
                              </Badge>
                            )}
                          </div>

                          {/* Preço / Modalidade no Canto Inferior da Imagem */}
                          <div className="absolute bottom-2.5 right-3">
                            {course.price && course.price > 0 ? (
                              <span className="px-2.5 py-1 rounded-xl bg-black/80 text-white font-black text-xs backdrop-blur-md border border-white/20">
                                R${' '}
                                {Number(course.price).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                })}
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-xl bg-emerald-600/90 text-white font-black text-[11px] backdrop-blur-md border border-emerald-400/40">
                                Incluso na Comunidade
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Conteúdo do Card */}
                        <div className="p-4 sm:p-5 space-y-3">
                          <div className="space-y-1.5">
                            <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-snug group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                              {course.title}
                            </h3>
                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                              {course.description ||
                                'Formação prática passo a passo pelo Método MUDAR com exercícios, mentoria e certificação oficial.'}
                            </p>
                          </div>

                          {/* Metadados: Aulas, Fonte, Método */}
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                            {lessonsCount > 0 ? (
                              <span className="inline-flex items-center gap-1 font-bold text-foreground">
                                <PlayCircle className="h-3 w-3 text-violet-500" />
                                {lessonsCount} aulas gravadas
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold text-foreground">
                                <GraduationCap className="h-3 w-3 text-violet-500" />
                                Formação Guiada
                              </span>
                            )}
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Award className="h-3 w-3 text-pink-500" />
                              Certificado Digital
                            </span>
                            <span>·</span>
                            <span className="text-[10px] font-bold text-muted-foreground">
                              Fonte: {fontFamily}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Rodapé do Card: Ações de Acesso & Checkout */}
                      <div className="p-4 sm:p-5 pt-0 space-y-2">
                        <Link
                          to={`/checkout/${course.slug || course.id}`}
                          className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-black text-white transition-all shadow-md hover:opacity-95 gradient-button"
                        >
                          <span>Comprar por R$ 497</span>
                          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link
                          to={targetLandingUrl}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                        >
                          <span>
                            {linkedLandingUrl
                              ? 'Ver Página de Vendas'
                              : isSpecialSerpro
                                ? 'Conhecer SERPRÓ 360'
                                : 'Ver Detalhes'}
                          </span>
                        </Link>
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
    </div>
  )
}
