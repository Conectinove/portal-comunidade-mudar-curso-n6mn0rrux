import React, { useState, useEffect } from 'react'
import {
  SlidersHorizontal,
  X,
  Filter,
  Calendar,
  User,
  ArrowUpDown,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  Bot,
  Brain,
  Tag,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { PostSearchFilters } from '@/types/community'

/** Converte 'YYYY-MM-DD' em 'DD/MM/YYYY' (formato BR) */
function formatDateBr(dateStr: string | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim())
  if (!m) return dateStr || ''
  return `${m[3]}/${m[2]}/${m[1]}`
}

export interface RedditAdvancedFiltersProps {
  filters: PostSearchFilters
  onChange: (next: PostSearchFilters) => void
  onReset: () => void
  availableAuthors?: Array<{ id: string; name: string }>
  availableTags?: string[]
  className?: string
}

export function RedditAdvancedFilters({
  filters,
  onChange,
  onReset,
  availableAuthors = [],
  availableTags = [],
  className = '',
}: RedditAdvancedFiltersProps) {
  const [authorInput, setAuthorInput] = useState(filters.authorId || '')
  const [customOpen, setCustomOpen] = useState(false)
  const isCustomPeriod = filters.period === 'custom'

  useEffect(() => {
    setAuthorInput(filters.authorId || '')
  }, [filters.authorId])

  const hasActiveFilters = Boolean(
    (filters.period && filters.period !== 'all') ||
    filters.customDateStart ||
    filters.customDateEnd ||
    filters.authorId ||
    Boolean(filters.tag && filters.tag.trim()) ||
    (filters.sort && filters.sort !== 'recent') ||
    filters.mediaOnly ||
    (filters.aiFilter && filters.aiFilter !== 'all') ||
    Boolean(filters.aiTopic && filters.aiTopic.trim()) ||
    Boolean(filters.typeChip && filters.typeChip !== 'all'),
  )

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = []

  if (filters.period && filters.period !== 'all') {
    const periodLabels: Record<string, string> = {
      '24h': 'Últimas 24h',
      '7d': 'Últimos 7 dias',
      '30d': 'Últimos 30 dias',
    }
    const periodLabel =
      filters.period === 'custom'
        ? `Personalizado${filters.customDateStart ? `: ${formatDateBr(filters.customDateStart)}${filters.customDateEnd ? ` até ${formatDateBr(filters.customDateEnd)}` : ' em diante'}` : ''}`
        : periodLabels[filters.period] || filters.period
    activeChips.push({
      key: 'period',
      label: `Período: ${periodLabel}`,
      onRemove: () =>
        onChange({
          ...filters,
          period: 'all',
          customDateStart: undefined,
          customDateEnd: undefined,
        }),
    })
  }

  if (filters.authorId) {
    const matched = availableAuthors.find((a) => a.id === filters.authorId)
    const authorName = matched ? matched.name : filters.authorId
    activeChips.push({
      key: 'authorId',
      label: `Autor: ${authorName}`,
      onRemove: () => {
        setAuthorInput('')
        const next = { ...filters }
        delete next.authorId
        onChange(next)
      },
    })
  }

  if (filters.tag && filters.tag.trim()) {
    activeChips.push({
      key: 'tag',
      label: `Tag/Série: ${filters.tag.trim()}`,
      onRemove: () => {
        const next = { ...filters }
        delete next.tag
        onChange(next)
      },
    })
  }

  if (filters.sort && filters.sort !== 'recent') {
    const sortLabels: Record<string, string> = {
      relevant: 'Mais relevantes',
      top_voted: 'Mais votados',
      top_viewed: 'Mais visualizados',
    }
    activeChips.push({
      key: 'sort',
      label: `Ordem: ${sortLabels[filters.sort] || filters.sort}`,
      onRemove: () => onChange({ ...filters, sort: 'recent' }),
    })
  }

  if (filters.mediaOnly) {
    activeChips.push({
      key: 'mediaOnly',
      label: 'Apenas com mídia',
      onRemove: () => onChange({ ...filters, mediaOnly: false }),
    })
  }

  if (filters.aiFilter && filters.aiFilter !== 'all') {
    const aiLabels: Record<string, string> = {
      ai_generated: '✨ Gerado por IA',
      original: '✍️ Conteúdo Original',
      for_you: '🎯 Recomendados para você (IA)',
      ai_highlight: '⭐ Destaques por IA',
    }
    activeChips.push({
      key: 'aiFilter',
      label: aiLabels[filters.aiFilter] || 'Filtro IA',
      onRemove: () => onChange({ ...filters, aiFilter: 'all' }),
    })
  }

  if (filters.aiTopic && filters.aiTopic.trim()) {
    activeChips.push({
      key: 'aiTopic',
      label: `Tema IA: ${filters.aiTopic}`,
      onRemove: () => onChange({ ...filters, aiTopic: undefined }),
    })
  }

  if (filters.typeChip && filters.typeChip !== 'all') {
    const typeChipLabels: Record<string, string> = {
      courses: '🎓 Cursos/Ofertas',
      polls: '📊 Enquetes',
      images: '🖼️ Com imagem',
      pinned: '📌 Fixados',
      unanswered: '💬 Sem resposta',
    }
    activeChips.push({
      key: 'typeChip',
      label: typeChipLabels[filters.typeChip] || filters.typeChip,
      onRemove: () => onChange({ ...filters, typeChip: 'all' }),
    })
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none min-w-0">
          {/* Dropdown Geral de Filtros */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant={hasActiveFilters ? 'default' : 'outline'}
                size="sm"
                className={`h-11 sm:h-8 rounded-full text-xs font-black gap-1.5 transition shrink-0 ${
                  hasActiveFilters
                    ? 'bg-violet-600 hover:bg-violet-700 text-white shadow-xs'
                    : 'border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filtros</span>
                {hasActiveFilters && (
                  <span className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] font-black text-violet-700">
                    {activeChips.length}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 rounded-2xl p-1.5 shadow-xl">
              <DropdownMenuLabel className="text-[11px] font-black uppercase text-muted-foreground px-2 py-1">
                Período
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: 'all',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Qualquer data
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: '24h',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Últimas 24 horas
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: '7d',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Últimos 7 dias
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: '30d',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Últimos 30 dias
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setCustomOpen(true)
                  // Escolher "Personalizado" apenas marca o modo; o filtro vale
                  // quando o usuário preenche ao menos uma das datas
                  onChange({ ...filters, period: 'custom' })
                }}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer flex items-center justify-between"
              >
                <span>Personalizado</span>
                {isCustomPeriod && (
                  <span className="text-[10px] font-black text-violet-600">ATIVO</span>
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuLabel className="text-[11px] font-black uppercase text-muted-foreground px-2 py-1">
                Ordenação
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'recent' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais recentes
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'relevant' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais relevantes
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'top_voted' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais votados (Upvotes)
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'top_viewed' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais visualizados (Views)
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => onChange({ ...filters, mediaOnly: !filters.mediaOnly })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer flex items-center justify-between"
              >
                <span>Apenas com mídia</span>
                {filters.mediaOnly && (
                  <span className="text-[10px] font-black text-violet-600">ATIVO</span>
                )}
              </DropdownMenuItem>

              {hasActiveFilters && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={onReset}
                    className="text-xs font-bold py-1.5 rounded-xl cursor-pointer text-destructive focus:text-destructive"
                  >
                    <RotateCcw className="h-3 w-3 mr-1.5" />
                    Limpar todos os filtros
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Atalho Período */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={`h-11 sm:h-8 rounded-full text-xs font-bold gap-1 px-2.5 shrink-0 ${
                  filters.period && filters.period !== 'all'
                    ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200'
                    : 'text-muted-foreground hover:bg-muted/60'
                }`}
              >
                <Calendar className="h-3 w-3 text-violet-500" />
                <span>
                  {filters.period === 'custom'
                    ? 'Personalizado'
                    : filters.period === '24h'
                      ? '24h'
                      : filters.period === '7d'
                        ? '7 dias'
                        : filters.period === '30d'
                          ? '30 dias'
                          : 'Período'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="rounded-2xl p-1.5 shadow-lg">
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: 'all',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Qualquer data
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: '24h',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Últimas 24h
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: '7d',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Últimos 7 dias
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  onChange({
                    ...filters,
                    period: '30d',
                    customDateStart: undefined,
                    customDateEnd: undefined,
                  })
                }
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Últimos 30 dias
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setCustomOpen(true)
                  onChange({ ...filters, period: 'custom' })
                }}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Personalizado
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Campos de data do período PERSONALIZADO (aparecem quando ativo) */}
          {isCustomPeriod && (
            <Popover open={customOpen} onOpenChange={setCustomOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={`inline-flex items-center gap-1 h-11 sm:h-8 rounded-full px-2.5 text-xs font-bold transition border shrink-0 ${
                    filters.customDateStart || filters.customDateEnd
                      ? 'bg-violet-100 border-violet-300 text-violet-900 dark:bg-violet-950 dark:border-violet-700 dark:text-violet-200'
                      : 'border-violet-300/70 bg-violet-50/70 text-violet-700 dark:border-violet-700 dark:text-violet-200 dark:bg-violet-950/40'
                  }`}
                >
                  <Calendar className="h-3 w-3 text-violet-500" />
                  <span>
                    {filters.customDateStart || filters.customDateEnd
                      ? `${filters.customDateStart ? formatDateBr(filters.customDateStart) : 'Início'} → ${filters.customDateEnd ? formatDateBr(filters.customDateEnd) : 'Hoje'}`
                      : 'Escolher datas'}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72 rounded-2xl p-3 shadow-xl space-y-3">
                <p className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                  Período personalizado
                </p>
                <div className="space-y-2">
                  <label
                    htmlFor="feed-custom-date-start"
                    className="text-xs font-bold text-foreground"
                  >
                    Data inicial
                  </label>
                  <Input
                    id="feed-custom-date-start"
                    type="date"
                    value={filters.customDateStart || ''}
                    onChange={(e) =>
                      onChange({ ...filters, customDateStart: e.target.value || undefined })
                    }
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="feed-custom-date-end"
                    className="text-xs font-bold text-foreground"
                  >
                    Data final
                  </label>
                  <Input
                    id="feed-custom-date-end"
                    type="date"
                    value={filters.customDateEnd || ''}
                    onChange={(e) =>
                      onChange({ ...filters, customDateEnd: e.target.value || undefined })
                    }
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs font-bold text-muted-foreground"
                    onClick={() =>
                      onChange({
                        ...filters,
                        period: 'all',
                        customDateStart: undefined,
                        customDateEnd: undefined,
                      })
                    }
                  >
                    Limpar datas
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs font-bold rounded-full bg-violet-600 hover:bg-violet-700 text-white"
                    onClick={() => setCustomOpen(false)}
                  >
                    Aplicar
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}
          {/* Atalho Ordenação */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={`h-11 sm:h-8 rounded-full text-xs font-bold gap-1 px-2.5 shrink-0 ${
                  filters.sort && filters.sort !== 'recent'
                    ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200'
                    : 'text-muted-foreground hover:bg-muted/60'
                }`}
              >
                <ArrowUpDown className="h-3 w-3 text-violet-500" />
                <span>
                  {filters.sort === 'relevant'
                    ? 'Relevantes'
                    : filters.sort === 'top_voted'
                      ? 'Mais votados'
                      : filters.sort === 'top_viewed'
                        ? 'Mais vistos'
                        : 'Recentes'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="rounded-2xl p-1.5 shadow-lg">
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'recent' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Recentes
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'relevant' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais relevantes
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'top_voted' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais votados
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, sort: 'top_viewed' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Mais visualizados
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Toggle Mídia Rápido */}
          <button
            type="button"
            onClick={() => onChange({ ...filters, mediaOnly: !filters.mediaOnly })}
            className={`inline-flex items-center gap-1 h-11 sm:h-8 rounded-full px-2.5 text-xs font-bold transition border shrink-0 ${
              filters.mediaOnly
                ? 'bg-violet-100 border-violet-300 text-violet-900 dark:bg-violet-950 dark:border-violet-700 dark:text-violet-200'
                : 'border-border/60 text-muted-foreground hover:bg-muted/60'
            }`}
          >
            <ImageIcon className="h-3 w-3 text-violet-500" />
            <span>Com mídia</span>
          </button>

          {/* Dropdown de Filtros de IA */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={`h-11 sm:h-8 rounded-full text-xs font-black gap-1.5 px-2.5 transition border shrink-0 ${
                  (filters.aiFilter && filters.aiFilter !== 'all') || filters.aiTopic
                    ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white border-transparent shadow-xs'
                    : 'border-violet-300/70 text-violet-700 bg-violet-50/70 hover:bg-violet-100 dark:border-violet-700 dark:text-violet-200 dark:bg-violet-950/40'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  {filters.aiFilter === 'ai_generated'
                    ? 'Gerado por IA'
                    : filters.aiFilter === 'original'
                      ? 'Original'
                      : filters.aiFilter === 'for_you'
                        ? 'Para Você (IA)'
                        : filters.aiTopic
                          ? `Tema: ${filters.aiTopic}`
                          : 'Filtros de IA'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64 rounded-2xl p-1.5 shadow-xl">
              <DropdownMenuLabel className="text-[11px] font-black uppercase text-violet-600 dark:text-violet-400 px-2 py-1 flex items-center gap-1.5">
                <Brain className="h-3.5 w-3.5" /> Curadoria & Inteligência Artificial
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, aiFilter: 'all', aiTopic: undefined })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
              >
                Todos os conteúdos (sem filtro IA)
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, aiFilter: 'for_you' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer flex items-center gap-2"
              >
                <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                <div className="flex-1">
                  <div className="font-black text-foreground">Para Você (IA)</div>
                  <div className="text-[10px] text-muted-foreground font-normal">
                    Prioriza temas afins aos seus estudos
                  </div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, aiFilter: 'ai_generated' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer flex items-center gap-2"
              >
                <Bot className="h-3.5 w-3.5 text-violet-600" />
                <div className="flex-1">
                  <div className="font-black text-foreground">Gerados por IA</div>
                  <div className="text-[10px] text-muted-foreground font-normal">
                    Posts assistidos por IA e prompts
                  </div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onChange({ ...filters, aiFilter: 'original' })}
                className="text-xs font-bold py-1.5 rounded-xl cursor-pointer flex items-center gap-2"
              >
                <span className="text-sm">✍️</span>
                <div className="flex-1">
                  <div className="font-black text-foreground">Originais da Comunidade</div>
                  <div className="text-[10px] text-muted-foreground font-normal">
                    Publicações autorais de alunos e profes
                  </div>
                </div>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuLabel className="text-[11px] font-black uppercase text-muted-foreground px-2 py-1 flex items-center gap-1.5">
                <Tag className="h-3 w-3" /> Temas Detectados por IA
              </DropdownMenuLabel>
              {[
                'Carreira & Emprego',
                'Tecnologia & IA',
                'Dicas de Estudos',
                'Redação & Escrita',
                'Concursos Públicos',
                'Marketing Digital',
              ].map((topic) => (
                <DropdownMenuItem
                  key={topic}
                  onClick={() => onChange({ ...filters, aiTopic: topic })}
                  className="text-xs font-bold py-1.5 rounded-xl cursor-pointer flex items-center justify-between"
                >
                  <span>{topic}</span>
                  {filters.aiTopic === topic && (
                    <span className="text-[10px] font-black text-violet-600">SELECIONADO</span>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Filtro por Autor */}
          {availableAuthors.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={`h-11 sm:h-8 rounded-full text-xs font-bold gap-1 px-2.5 shrink-0 ${
                    filters.authorId
                      ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200'
                      : 'text-muted-foreground hover:bg-muted/60'
                  }`}
                >
                  <User className="h-3 w-3 text-violet-500" />
                  <span>
                    {filters.authorId
                      ? availableAuthors.find((a) => a.id === filters.authorId)?.name || 'Autor'
                      : 'Autor'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-60 overflow-y-auto rounded-2xl p-1.5 shadow-lg w-52"
              >
                <DropdownMenuItem
                  onClick={() => {
                    const next = { ...filters }
                    delete next.authorId
                    onChange(next)
                  }}
                  className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
                >
                  Todos os autores
                </DropdownMenuItem>
                {availableAuthors.map((author) => (
                  <DropdownMenuItem
                    key={author.id}
                    onClick={() => onChange({ ...filters, authorId: author.id })}
                    className="text-xs font-bold py-1.5 rounded-xl cursor-pointer truncate"
                  >
                    {author.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Filtro por Tag/Série (keywords dos posts) */}
          {availableTags.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={`h-11 sm:h-8 rounded-full text-xs font-bold gap-1 px-2.5 shrink-0 ${
                    filters.tag
                      ? 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200'
                      : 'text-muted-foreground hover:bg-muted/60'
                  }`}
                >
                  <Tag className="h-3 w-3 text-violet-500" />
                  <span>{filters.tag ? filters.tag : 'Tag/Série'}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="max-h-60 overflow-y-auto rounded-2xl p-1.5 shadow-lg w-52"
              >
                <DropdownMenuItem
                  onClick={() => {
                    const next = { ...filters }
                    delete next.tag
                    onChange(next)
                  }}
                  className="text-xs font-bold py-1.5 rounded-xl cursor-pointer"
                >
                  Todas as tags
                </DropdownMenuItem>
                {availableTags.map((tag) => (
                  <DropdownMenuItem
                    key={tag}
                    onClick={() => onChange({ ...filters, tag })}
                    className="text-xs font-bold py-1.5 rounded-xl cursor-pointer truncate"
                  >
                    {tag}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 shrink-0 h-11 sm:h-auto px-3 sm:px-0 rounded-full sm:rounded-none text-xs font-bold text-muted-foreground hover:text-foreground transition hover:bg-muted/40 sm:hover:bg-transparent"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpar filtros
          </button>
        )}
      </div>

      {/* CHIPS REMOVÍVEIS */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground mr-1">
            Ativos:
          </span>
          {activeChips.map((chip) => (
            <Badge
              key={chip.key}
              variant="secondary"
              className="rounded-full bg-violet-100 text-violet-900 hover:bg-violet-200 dark:bg-violet-950 dark:text-violet-200 px-2.5 py-1 min-h-[32px] sm:min-h-0 text-xs font-bold flex items-center gap-1 shrink-0 transition"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                className="-my-2 inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-violet-300 dark:hover:bg-violet-800 text-violet-700 dark:text-violet-300 transition-colors"
                aria-label={`Remover filtro ${chip.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
