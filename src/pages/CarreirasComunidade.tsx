import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Compass,
  Search,
  Sparkles,
  ArrowRight,
  HelpCircle,
  Briefcase,
  DollarSign,
  TrendingUp,
  X,
  BookOpen,
  Filter,
} from 'lucide-react'
import {
  CAREER_AREAS,
  CAREER_LEVELS,
  CAREER_SALARIES,
  listCareers,
  type CareerRecord,
} from '@/services/careers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

export const CarreirasComunidadePage: React.FC = () => {
  const navigate = useNavigate()
  const [careers, setCareers] = useState<CareerRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedArea, setSelectedArea] = useState<string>('Todas')
  const [selectedLevel, setSelectedLevel] = useState<string>('todos')
  const [selectedSalary, setSelectedSalary] = useState<string>('todos')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadData = async () => {
      setLoading(true)
      try {
        const result = await listCareers({
          area: selectedArea,
          level: selectedLevel,
          salaryRange: selectedSalary,
          search: searchQuery,
          perPage: 200,
        })
        if (isMounted) {
          setCareers(result.items)
        }
      } catch (err) {
        console.error('Falha ao carregar carreiras:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [selectedArea, selectedLevel, selectedSalary, searchQuery])

  const totalCount = careers.length
  const hasActiveFilters =
    selectedArea !== 'Todas' ||
    selectedLevel !== 'todos' ||
    selectedSalary !== 'todos' ||
    searchQuery.trim().length > 0

  const handleClearFilters = () => {
    setSelectedArea('Todas')
    setSelectedLevel('todos')
    setSelectedSalary('todos')
    setSearchQuery('')
  }

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Top Breadcrumb / Meta */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-b border-border/40 pb-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link to="/comunidade/feed" className="hover:text-primary transition-colors">
            Comunidade
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-primary" />
            Carreiras
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="gap-1.5 font-normal py-1 border-primary/20 text-primary bg-primary/5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Indústrias Criativas & Tech
          </Badge>
          <Button
            variant="default"
            size="sm"
            onClick={() => navigate('/quiz-carreira')}
            className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-sm"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Quiz de Carreira</span>
          </Button>
        </div>
      </div>

      {/* Hero Section — Fiel ao mudarcurso.com.br/carreiras */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-card via-card/90 to-primary/5 border border-border/60 p-6 md:p-10 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide uppercase">
            <Briefcase className="w-3.5 h-3.5" />
            Guia de Profissões
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground font-display">
            Encontre sua carreira nas{' '}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-primary bg-clip-text text-transparent">
              Indústrias Criativas
            </span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed">
            Explore funções, salários, habilidades necessárias e trilhas de formação para
            transformar sua paixão em profissão.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              size="default"
              onClick={() => navigate('/quiz-carreira')}
              className="gap-2 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-bold shadow-md shadow-violet-500/20 rounded-xl"
            >
              <Sparkles className="w-4 h-4" />
              <span>Fazer o Quiz de Carreira</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-background/80 border border-border/80 text-xs sm:text-sm font-semibold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Carreiras: 114 Profissões mapeadas</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="space-y-5 bg-card/60 backdrop-blur-xs p-5 md:p-6 rounded-2xl border border-border/60 shadow-2xs">
        {/* Barra superior de dropdowns e pesquisa */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Campo de Busca por Texto */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar profissão, habilidade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9.5 pr-8 bg-background border-border/80 focus-visible:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                aria-label="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Dropdown Área */}
          <Select value={selectedArea} onValueChange={setSelectedArea}>
            <SelectTrigger className="bg-background border-border/80">
              <SelectValue placeholder="Todas as áreas" />
            </SelectTrigger>
            <SelectContent>
              {CAREER_AREAS.map((a) => (
                <SelectItem key={a.name} value={a.name}>
                  <span className="mr-2">{a.emoji}</span>
                  {a.name === 'Todas' ? 'Todas as áreas' : a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Dropdown Nível */}
          <Select value={selectedLevel} onValueChange={setSelectedLevel}>
            <SelectTrigger className="bg-background border-border/80">
              <SelectValue placeholder="Todos os níveis" />
            </SelectTrigger>
            <SelectContent>
              {CAREER_LEVELS.map((lvl) => (
                <SelectItem key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Dropdown Faixa Salarial */}
          <Select value={selectedSalary} onValueChange={setSelectedSalary}>
            <SelectTrigger className="bg-background border-border/80">
              <SelectValue placeholder="Todos os salários" />
            </SelectTrigger>
            <SelectContent>
              {CAREER_SALARIES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Chips de Área com Emoji */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin pt-1">
          {CAREER_AREAS.map((a) => {
            const isSelected = selectedArea === a.name
            return (
              <button
                key={a.name}
                type="button"
                onClick={() => setSelectedArea(a.name)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs ring-2 ring-primary/20 scale-[1.02]'
                    : 'bg-background hover:bg-muted/70 text-muted-foreground hover:text-foreground border border-border/70'
                }`}
              >
                <span>{a.emoji}</span>
                <span>{a.name}</span>
              </button>
            )
          })}
        </div>

        {/* Contador dinâmico e status de filtro */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40 text-sm">
          <div className="text-muted-foreground">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                Carregando carreiras...
              </span>
            ) : (
              <span className="font-semibold text-foreground">
                {totalCount} {totalCount === 1 ? 'carreira encontrada' : 'carreiras encontradas'}
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="text-xs text-muted-foreground hover:text-foreground h-8 gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              Limpar todos os filtros
            </Button>
          )}
        </div>
      </div>

      {/* Grid de Cards de Carreira */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="p-6 rounded-2xl border border-border/60 bg-card space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-10 w-full" />
              <div className="space-y-2 pt-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
              <div className="flex gap-2 pt-2">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : careers.length === 0 ? (
        /* Empty State */
        <div className="text-center py-16 px-4 bg-card/40 rounded-2xl border border-dashed border-border/80 max-w-xl mx-auto space-y-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Compass className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-foreground">Nenhuma carreira encontrada</h3>
          <p className="text-sm text-muted-foreground">
            Não encontramos profissões correspondentes aos filtros aplicados. Tente ajustar os
            termos de busca ou limpar os filtros.
          </p>
          <Button variant="outline" onClick={handleClearFilters} className="mt-2">
            Ver todas as 114 carreiras
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {careers.map((career) => {
            const skillsList = Array.isArray(career.skills) ? career.skills : []
            const visibleSkills = skillsList.slice(0, 3)
            const remainingCount = skillsList.length - 3

            return (
              <div
                key={career.id || career.slug}
                className="group relative flex flex-col justify-between rounded-2xl bg-card border border-border/70 p-6 shadow-2xs hover:shadow-md hover:border-primary/40 transition-all duration-200"
              >
                <div>
                  {/* Topo do Card: Emoji + Área + Badge Destaque */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-muted/80 text-foreground/90 border border-border/50">
                      <span>{career.emoji || '💼'}</span>
                      <span>{career.area}</span>
                    </span>

                    {career.featured && (
                      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 border-amber-500/30 text-xs font-semibold gap-1">
                        <Sparkles className="w-3 h-3" />
                        Destaque
                      </Badge>
                    )}
                  </div>

                  {/* Nome da Carreira */}
                  <h3 className="text-lg sm:text-xl font-bold text-foreground group-hover:text-primary transition-colors mb-2">
                    <Link
                      to={`/comunidade/carreiras/${career.slug}`}
                      className="focus:outline-hidden"
                    >
                      {career.name}
                    </Link>
                  </h3>

                  {/* Descrição curta */}
                  <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                    {career.description}
                  </p>

                  {/* Faixa Salarial e Nível */}
                  <div className="grid grid-cols-2 gap-2 py-3 px-3.5 rounded-xl bg-muted/30 border border-border/40 text-xs mb-4">
                    <div>
                      <span className="text-muted-foreground block text-[11px]">
                        Faixa salarial
                      </span>
                      <span className="font-bold text-foreground flex items-center gap-1 mt-0.5">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">{career.salary_display || 'A combinar'}</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[11px]">Nível</span>
                      <span className="font-medium text-foreground flex items-center gap-1 mt-0.5">
                        <TrendingUp className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{career.level}</span>
                      </span>
                    </div>
                  </div>

                  {/* Skills com +N */}
                  {skillsList.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-5">
                      {visibleSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-0.5 rounded-md bg-background border border-border/70 text-[11px] font-medium text-foreground/80"
                        >
                          {sk}
                        </span>
                      ))}
                      {remainingCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-muted text-[11px] font-semibold text-muted-foreground">
                          +{remainingCount}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Rodapé do Card: Link Ver Detalhes e Profissões Relacionadas */}
                <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Ver {career.related_count || 20} profissões relacionadas
                  </span>
                  <Link
                    to={`/comunidade/carreiras/${career.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-primary group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>Ver detalhes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Banner CTA Final de Quiz de Carreira */}
      <div className="rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-primary text-white p-6 sm:p-10 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl text-center md:text-left">
          <Badge className="bg-white/20 text-white hover:bg-white/30 border-none font-semibold">
            Orientação Personalizada
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Descubra a carreira ideal para o seu perfil
          </h2>
          <p className="text-white/80 text-sm sm:text-base leading-relaxed">
            Responda a perguntas rápidas sobre seus gostos, rotina desejada e habilidades para
            receber um direcionamento sob medida.
          </p>
        </div>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => navigate('/quiz-carreira')}
          className="bg-white text-violet-950 hover:bg-white/90 font-bold px-6 py-6 shadow-sm shrink-0"
        >
          Iniciar Quiz de Carreira
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}
export default CarreirasComunidadePage
