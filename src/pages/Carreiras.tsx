import React, { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase,
  Search,
  Sparkles,
  GraduationCap,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  Bookmark,
  Send,
  Eye,
  SlidersHorizontal,
  X,
  ExternalLink,
  Target,
  DollarSign,
  Layers,
  Award,
} from 'lucide-react'
import { Surface, PageHeader } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PROFISSOES_DATA, CATEGORIAS_PROFISSOES, type ProfissaoItem } from '@/data/profissoesData'
import { useAuth } from '@/contexts/AuthContext'
import {
  listUserCareerApplications,
  toggleCareerApplication,
  listCourses,
  listLearningTracks,
  type CareerApplicationData,
} from '@/services/community'
import type { CourseRecord, LearningTrackRecord } from '@/types/community'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

type TipoFiltro = 'todos' | 'remoto' | 'freelancer' | 'clt_pj'
type NivelFiltro = 'todos' | 'iniciante' | 'intermediario' | 'avancado'

export default function Carreiras() {
  const { user } = useAuth()
  const [busca, setBusca] = useState('')
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>('Todas')
  const [tipoFiltro, setTipoFiltro] = useState<TipoFiltro>('todos')
  const [nivelFiltro, setNivelFiltro] = useState<NivelFiltro>('todos')
  const [apenasCandidaturas, setApenasCandidaturas] = useState(false)
  const [selectedProfissao, setSelectedProfissao] = useState<ProfissaoItem | null>(null)

  // Dados reais do banco
  const [candidaturas, setCandidaturas] = useState<CareerApplicationData[]>([])
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [learningTracks, setLearningTracks] = useState<LearningTrackRecord[]>([])
  const [isApplying, setIsApplying] = useState<number | null>(null)

  const categorias = ['Todas', ...CATEGORIAS_PROFISSOES]

  // Carregamento discreto e seguro dos dados do banco
  useEffect(() => {
    let mounted = true

    // Carrega cursos do catálogo
    listCourses()
      .then((data) => {
        if (mounted) setCourses(data || [])
      })
      .catch((err) => {
        console.warn('Carregamento silencioso de cursos:', err)
      })

    // Carrega trilhas de aprendizagem
    listLearningTracks()
      .then((tracks) => {
        if (mounted) setLearningTracks(tracks || [])
      })
      .catch((err) => {
        console.warn('Carregamento silencioso de trilhas:', err)
      })

    // Se usuário autenticado, carrega candidaturas
    if (user?.id) {
      listUserCareerApplications(user.id)
        .then((records) => {
          if (mounted) {
            const dataList = records
              .map((r) => r.data)
              .filter((d): d is CareerApplicationData => Boolean(d?.professionId))
            setCandidaturas(dataList)
          }
        })
        .catch((err) => {
          console.warn('Carregamento silencioso de candidaturas:', err)
        })
    }

    return () => {
      mounted = false
    }
  }, [user?.id])

  // Mapas de vínculo com catálogo da Sala de Aula
  const courseBySlug = useMemo(() => {
    const map = new Map<string, CourseRecord>()
    courses.forEach((c) => {
      if (c.slug) map.set(c.slug.toLowerCase(), c)
    })
    return map
  }, [courses])

  const appliedIdsSet = useMemo(() => {
    return new Set(candidaturas.map((c) => c.professionId))
  }, [candidaturas])

  // Ações de candidatura/interesse em vaga
  const handleToggleApplication = async (e: React.MouseEvent, item: ProfissaoItem) => {
    e.stopPropagation()
    if (!user) {
      toast.info('Conecte-se para registrar sua candidatura ou salvar esta carreira!')
      return
    }

    setIsApplying(item.id)
    try {
      const res = await toggleCareerApplication({
        id: item.id,
        slug: item.slug,
        nome: item.nome,
      })

      if (res.applied) {
        setCandidaturas((prev) => [
          ...prev,
          {
            professionId: item.id,
            professionSlug: item.slug,
            professionName: item.nome,
            appliedAt: new Date().toISOString(),
            status: 'em_analise',
          },
        ])
        toast.success(`Candidatura registrada para ${item.nome}!`)
      } else {
        setCandidaturas((prev) => prev.filter((c) => c.professionId !== item.id))
        toast.info(`Candidatura removida para ${item.nome}.`)
      }
    } catch {
      toast.error('Não foi possível atualizar sua candidatura. Tente novamente.')
    } finally {
      setIsApplying(null)
    }
  }

  // Filtragem dinâmica
  const profissoesFiltradas = useMemo(() => {
    return PROFISSOES_DATA.filter((item) => {
      const matchCategoria = categoriaAtiva === 'Todas' || item.categoria === categoriaAtiva
      const matchCandidatura = !apenasCandidaturas || appliedIdsSet.has(item.id)

      // Tipo simulado com base nos dados do item (remoto/freelancer/pj)
      let matchTipo = true
      if (tipoFiltro === 'remoto') {
        matchTipo =
          item.descricao.toLowerCase().includes('remoto') ||
          item.nicho.toLowerCase().includes('online') ||
          item.categoria === 'Tecnologia & Dados' ||
          item.categoria === 'Marketing & Vendas' ||
          item.ticket >= 350
      } else if (tipoFiltro === 'freelancer') {
        matchTipo =
          item.descricao.toLowerCase().includes('freelancer') ||
          item.ticket < 700 ||
          item.categoria === 'Digital & E-commerce' ||
          item.categoria === 'Economia Criativa & Arte'
      } else if (tipoFiltro === 'clt_pj') {
        matchTipo = item.ticket >= 700 || item.categoria === 'Administração & Finanças'
      }

      // Nível simulado com base no ticket médio
      let matchNivel = true
      if (nivelFiltro === 'iniciante') {
        matchNivel = item.ticket <= 200
      } else if (nivelFiltro === 'intermediario') {
        matchNivel = item.ticket > 200 && item.ticket <= 650
      } else if (nivelFiltro === 'avancado') {
        matchNivel = item.ticket > 650
      }

      const query = busca.trim().toLowerCase()
      const matchBusca =
        !query ||
        item.nome.toLowerCase().includes(query) ||
        item.descricao.toLowerCase().includes(query) ||
        item.ferramentas.toLowerCase().includes(query) ||
        item.nicho.toLowerCase().includes(query) ||
        item.categoria.toLowerCase().includes(query) ||
        item.trilhaSugerida.toLowerCase().includes(query)

      return matchCategoria && matchCandidatura && matchTipo && matchNivel && matchBusca
    })
  }, [busca, categoriaAtiva, tipoFiltro, nivelFiltro, apenasCandidaturas, appliedIdsSet])

  // Limpar filtros
  const clearFilters = () => {
    setBusca('')
    setCategoriaAtiva('Todas')
    setTipoFiltro('todos')
    setNivelFiltro('todos')
    setApenasCandidaturas(false)
  }

  const hasActiveFilters =
    Boolean(busca.trim()) ||
    categoriaAtiva !== 'Todas' ||
    tipoFiltro !== 'todos' ||
    nivelFiltro !== 'todos' ||
    apenasCandidaturas

  // Métricas vivas
  const totalProfissoes = PROFISSOES_DATA.length
  const totalCandidaturasAluno = candidaturas.length
  const totalTrilhasDisponiveis = learningTracks.length || 6
  const totalCursosCatalogo = courses.length || 210
  const taxaCandidaturaPct = Math.min(
    100,
    Math.round((totalCandidaturasAluno / Math.max(1, totalProfissoes)) * 100),
  )

  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        eyebrow="101 PROFISSÕES & CARREIRAS DO FUTURO"
        title="Oportunidades & Carreiras do Aluno"
        description="Explore as 101 profissões lucrativas em 11 categorias de mercado pelo Método Conectinove, com vínculo direto aos cursos da Sala de Aula e registro de candidaturas."
      />

      {/* =========================================================
          1. CABEÇALHO EM FAIXA ÚNICA COM MÉTRICAS VIVAS DO BANCO
          Estilo Sala de Aula (v0.0.98): título, contadores reais e mini barra/indicador compacto
          ========================================================= */}
      <Surface className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent p-3.5 shadow-xs dark:border-violet-900/60 sm:p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Título e estatísticas vivas */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  Hub de Oportunidades & Carreiras
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 shrink-0">
                  <Sparkles className="h-2.5 w-2.5" /> 101 Profissões
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                💼 {totalProfissoes} carreiras mapeadas · 🎓 {totalTrilhasDisponiveis} trilhas
                disponíveis ·{' '}
                <strong className="text-foreground">
                  {totalCandidaturasAluno} candidaturas ativas
                </strong>
              </p>
            </div>
          </div>

          {/* Quick Stats Vivos na Mesma Linha + Botão Quiz */}
          <div className="flex items-center gap-1.5 self-start sm:self-center shrink-0 flex-wrap">
            <Link to="/quiz-carreira">
              <Button
                size="sm"
                className="h-8 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-bold text-xs shadow-xs gap-1.5"
              >
                <Sparkles className="h-3 w-3" />
                <span>Quiz Vocacional</span>
              </Button>
            </Link>
            <span className="inline-flex items-center gap-1 rounded-xl bg-violet-50/90 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 shadow-2xs">
              <Briefcase className="h-3 w-3" /> {totalProfissoes} carreiras
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs">
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              {totalCandidaturasAluno} candidaturas
            </span>
          </div>
        </div>

        {/* Mini barra de indicador compacto */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            <span>Seu Engajamento em Carreiras</span>
            <span className="text-violet-600 dark:text-violet-400">
              {totalCandidaturasAluno} de {totalProfissoes} exploradas · {taxaCandidaturaPct}%
            </span>
          </div>
          <Progress
            value={Math.max(4, taxaCandidaturaPct)}
            className="h-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 [&>div]:bg-gradient-to-r [&>div]:from-[#b332dc] [&>div]:via-[#9436ea] [&>div]:to-[#d63384]"
          />
        </div>

        {/* Pílulas de Filtros e Busca em Tempo Real */}
        <div className="flex flex-col gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/50">
          {/* Linha 1: Busca em Tempo Real + Filtro de Candidaturas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por profissão, ferramenta, nicho ou trilha..."
                className="h-8 pl-8 pr-7 rounded-xl border-violet-200 bg-background text-xs focus-visible:ring-violet-400 dark:border-violet-800"
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Pílulas de Tipo (Remoto / Freelancer / CLT-PJ) + Candidaturas */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              <button
                type="button"
                onClick={() => setTipoFiltro('todos')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  tipoFiltro === 'todos'
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                Todas as Vagas
              </button>

              <button
                type="button"
                onClick={() => setTipoFiltro('remoto')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  tipoFiltro === 'remoto'
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                🌐 100% Remoto
              </button>

              <button
                type="button"
                onClick={() => setTipoFiltro('freelancer')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  tipoFiltro === 'freelancer'
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                ⚡ Freelance
              </button>

              <button
                type="button"
                onClick={() => setTipoFiltro('clt_pj')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  tipoFiltro === 'clt_pj'
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                💼 PJ / CLT
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => setApenasCandidaturas(!apenasCandidaturas)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                    apenasCandidaturas
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-emerald-50/70 border border-emerald-300 dark:border-emerald-800 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100',
                  )}
                >
                  <Bookmark className="h-3 w-3" />
                  Minhas Candidaturas ({totalCandidaturasAluno})
                </button>
              )}
            </div>
          </div>

          {/* Linha 2: Categorias em Pílulas Compactas + Nível + Limpar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-1">
            {/* Pílulas de Categorias (Scroll Horizontal) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {categorias.map((cat) => {
                const isActive = categoriaAtiva === cat
                const count =
                  cat === 'Todas'
                    ? PROFISSOES_DATA.length
                    : PROFISSOES_DATA.filter((p) => p.categoria === cat).length
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoriaAtiva(cat)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shrink-0 flex items-center gap-1',
                      isActive
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span>{cat}</span>
                    <span className="opacity-70 text-[10px]">({count})</span>
                  </button>
                )
              })}
            </div>

            {/* Pílulas de Nível e Limpar */}
            <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
              <div className="flex items-center gap-1 bg-violet-50/80 dark:bg-violet-950/40 p-0.5 rounded-lg border border-violet-200/60 dark:border-violet-900">
                <SlidersHorizontal className="ml-1.5 h-3 w-3 text-violet-500" />
                <button
                  type="button"
                  onClick={() => setNivelFiltro('todos')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    nivelFiltro === 'todos'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Nível: Todos
                </button>
                <button
                  type="button"
                  onClick={() => setNivelFiltro('iniciante')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    nivelFiltro === 'iniciante'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Iniciante
                </button>
                <button
                  type="button"
                  onClick={() => setNivelFiltro('intermediario')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    nivelFiltro === 'intermediario'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Interm.
                </button>
                <button
                  type="button"
                  onClick={() => setNivelFiltro('avancado')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    nivelFiltro === 'avancado'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Avançado
                </button>
              </div>

              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-7 rounded-lg text-[11px] font-bold text-violet-600 hover:bg-violet-50 dark:text-violet-400 px-2"
                >
                  <RotateCcw className="mr-1 h-3 w-3" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </div>
      </Surface>

      {/* =========================================================
          2. ESTADO VAZIO ELEGANTE COM CALL-TO-ACTION
          ========================================================= */}
      {profissoesFiltradas.length === 0 ? (
        <Surface className="p-6 sm:p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-2.5">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
            <Briefcase className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-black text-foreground">Nenhuma oportunidade encontrada</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Não encontramos vagas ou carreiras correspondentes aos filtros combinados. Experimente
            limpar a busca ou alternar a categoria.
          </p>
          <div className="pt-1 flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={clearFilters}
              className="h-8 rounded-xl border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold gap-1.5"
            >
              <RotateCcw className="h-3 w-3" />
              Limpar Filtros
            </Button>
            <Link to="/comunidade/sala-de-aula">
              <Button
                type="button"
                className="h-8 rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white text-xs font-black shadow-xs gap-1.5"
              >
                <GraduationCap className="h-3 w-3" />
                Explorar Cursos da Sala de Aula
              </Button>
            </Link>
          </div>
        </Surface>
      ) : (
        /* =========================================================
            3. CARDS DENSOS EM GRID 2-3 COLUNAS
            Título em 1 linha, metadados compactos, descrição truncada em 1 linha,
            ações como ícones discretos no hover (sempre visíveis no mobile)
            ========================================================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {profissoesFiltradas.map((item) => {
            const hasApplied = appliedIdsSet.has(item.id)
            const matchedCourse = courseBySlug.get(item.slug.toLowerCase())
            const busy = isApplying === item.id

            // Nível calculado pelo ticket
            const levelLabel =
              item.ticket > 650 ? 'Avançado' : item.ticket > 200 ? 'Intermediário' : 'Iniciante'
            const modalityLabel =
              item.categoria === 'Tecnologia & Dados' ||
              item.categoria === 'Marketing & Vendas' ||
              item.ticket >= 350
                ? 'Remoto'
                : 'Híbrido'

            return (
              <Surface
                key={item.id}
                onClick={() => setSelectedProfissao(item)}
                className={cn(
                  'group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 bg-card hover:border-violet-400 shadow-xs cursor-pointer',
                  hasApplied
                    ? 'border-emerald-300/80 bg-emerald-50/15 dark:border-emerald-800/80 dark:bg-emerald-950/10'
                    : 'border-violet-200/80 dark:border-violet-900/60',
                )}
              >
                <div className="space-y-2">
                  {/* Cabeçalho do Card: Categoria + Título 1 linha + Ticket + Ações Hover */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-2xs">
                        {item.categoria === 'Tecnologia & Dados'
                          ? '💻'
                          : item.categoria === 'Marketing & Vendas'
                            ? '🚀'
                            : item.categoria === 'Beleza & Estética'
                              ? '✨'
                              : item.categoria === 'Educação & Treinamentos'
                                ? '📚'
                                : '💼'}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="rounded-md bg-violet-100 dark:bg-violet-950/80 px-1.5 py-0.2 text-[9px] font-black text-violet-700 dark:text-violet-300 truncate max-w-[130px]">
                            {item.categoria}
                          </span>
                          {hasApplied && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.2 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Candidatado
                            </span>
                          )}
                        </div>
                        {/* Título em 1 linha */}
                        <h3
                          className="mt-0.5 text-xs sm:text-sm font-black tracking-tight text-foreground truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors"
                          title={item.nome}
                        >
                          {item.nome}
                        </h3>
                      </div>
                    </div>

                    {/* Ações como ícones discretos no hover (sempre visíveis no mobile) */}
                    <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={(e) => handleToggleApplication(e, item)}
                        className={cn(
                          'h-7 w-7 p-0 rounded-lg transition-colors',
                          hasApplied
                            ? 'text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                            : 'text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/50',
                        )}
                        title={
                          hasApplied ? 'Remover candidatura' : 'Candidatar-se / Registrar interesse'
                        }
                      >
                        {hasApplied ? (
                          <Bookmark className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedProfissao(item)
                        }}
                        className="h-7 w-7 p-0 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/50"
                        title="Ver detalhes da profissão"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Metadados compactos: Tipo, Nível, Local/Remoto, Ticket */}
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-muted-foreground font-bold">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted/70">
                      🌐 {modalityLabel}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted/70">
                      📈 {levelLabel}
                    </span>
                    <span>·</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-extrabold bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-md">
                      R$ {item.ticket} /serviço
                    </span>
                  </div>

                  {/* Descrição truncada em 1 linha */}
                  <p className="text-[11px] text-muted-foreground truncate" title={item.descricao}>
                    {item.descricao}
                  </p>
                </div>

                {/* Rodapé do Card: Vínculo com Curso / Trilha da Sala de Aula */}
                <div className="pt-2.5 mt-2 border-t border-violet-100/80 dark:border-violet-900/40 flex items-center justify-between gap-2">
                  {/* Pílula compacta clicável que leva ao curso na Sala de Aula */}
                  <Link
                    to="/comunidade/sala-de-aula"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[10px] font-black text-violet-700 hover:text-violet-800 dark:text-violet-300 bg-violet-100/70 dark:bg-violet-950/80 px-2 py-0.5 rounded-lg border border-violet-200/60 dark:border-violet-800 truncate max-w-[200px]"
                    title={`Estudar trilha recomendada: ${item.trilhaSugerida} no catálogo da Sala de Aula`}
                  >
                    <GraduationCap className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {matchedCourse ? matchedCourse.title : `Trilha: ${item.trilhaSugerida}`}
                    </span>
                  </Link>

                  <span className="text-[10px] font-bold text-muted-foreground group-hover:text-foreground shrink-0 flex items-center">
                    Ver mais
                    <ChevronRight className="h-3 w-3 ml-0.5" />
                  </span>
                </div>
              </Surface>
            )
          })}
        </div>
      )}

      {/* =========================================================
          4. MODAL DETALHADO DA PROFISSÃO COM CALL-TO-ACTION
          ========================================================= */}
      {selectedProfissao && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSelectedProfissao(null)}
        >
          <Surface
            className="w-full sm:max-w-lg p-4 sm:p-5 rounded-t-3xl sm:rounded-3xl border border-violet-200 dark:border-violet-800 bg-card shadow-2xl space-y-3.5 max-h-[85vh] sm:max-h-[90vh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            {' '}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 text-[10px] font-extrabold uppercase">
                  {selectedProfissao.categoria}
                </Badge>
                <h3 className="text-base sm:text-lg font-black text-foreground">
                  {selectedProfissao.nome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfissao(null)}
                className="h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-900/60 flex items-center justify-center text-violet-700 dark:text-violet-300 font-bold hover:opacity-80 transition"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {selectedProfissao.descricao}
            </p>
            <div className="p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/50 space-y-2 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-violet-200/50 dark:border-violet-900/50">
                <span className="font-bold text-foreground">Ticket Médio Estimado:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm">
                  R$ {selectedProfissao.ticket},00 /serviço
                </span>
              </div>
              <div>
                <span className="font-bold text-foreground block">🛠 Ferramentas Essenciais:</span>
                <span className="text-muted-foreground">{selectedProfissao.ferramentas}</span>
              </div>
              <div>
                <span className="font-bold text-foreground block">🎯 Público & Nicho:</span>
                <span className="text-muted-foreground">{selectedProfissao.nicho}</span>
              </div>
              <div>
                <span className="font-bold text-foreground block">
                  📚 Trilha Sugerida na Sala de Aula:
                </span>
                <span className="text-violet-700 dark:text-violet-300 font-bold">
                  {selectedProfissao.trilhaSugerida} (Método Conectinove)
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <Button
                type="button"
                variant="outline"
                onClick={(e) => handleToggleApplication(e, selectedProfissao)}
                disabled={isApplying === selectedProfissao.id}
                className={cn(
                  'w-full sm:w-auto rounded-xl text-xs font-black gap-1.5 h-8',
                  appliedIdsSet.has(selectedProfissao.id)
                    ? 'border-emerald-400 text-emerald-700 dark:text-emerald-300'
                    : 'border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300',
                )}
              >
                {appliedIdsSet.has(selectedProfissao.id) ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Candidatura Registrada
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Candidatar-se / Salvar Interesse
                  </>
                )}
              </Button>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedProfissao(null)}
                  className="rounded-xl text-xs font-bold h-8"
                >
                  Fechar
                </Button>
                <Link to="/comunidade/sala-de-aula" className="w-full sm:w-auto">
                  <Button
                    type="button"
                    className="w-full sm:w-auto h-8 bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white rounded-xl text-xs font-black gap-1.5 shadow-xs"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Ir para Sala de Aula
                  </Button>
                </Link>
              </div>
            </div>
          </Surface>
        </div>
      )}
    </div>
  )
}
