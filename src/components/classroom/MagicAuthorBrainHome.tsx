import React, { useState, useMemo, useEffect } from 'react'
import {
  Search,
  Plus,
  FileText,
  Upload,
  MoreVertical,
  Paperclip,
  ChevronDown,
  LayoutGrid,
  List,
  Folder,
  Copy,
  Trash2,
  ExternalLink,
  BookOpen,
  HelpCircle,
  Presentation,
  Send,
  Lightbulb,
  Maximize2,
  Minimize2,
  X,
  CheckCircle2,
  HardDrive,
  Sparkles,
  ArrowRight,
  Mail,
  FileSpreadsheet,
  FileType2,
  Filter,
  Star,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { MagicAuthorConnectorsBar } from './MagicAuthorConnectorsBar'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import {
  listSavedSearches,
  saveSearch,
  deleteSavedSearch,
  type BrainSavedSearch,
} from '@/services/magicAuthorBrainSavedSearches'
import type {
  MagicAuthorBrainItem,
  MagicAuthorItemType,
  MagicAuthorContextAttachment,
  ModelIntensity,
} from '@/types/magicAuthorBrain'
import { toast } from 'sonner'
import {
  searchBrainItems,
  parseQueryTerms,
  type BrainSearchMatch,
  type BrainSearchPeriod,
  type BrainSearchSort,
} from '@/services/magicAuthorBrainSearch'
import { listConnectors } from '@/lib/skipConnectors'
import { logBrainSearchUsage } from '@/services/magicAuthorBrainUsage'
import { dispatchBrainSavedSearchToCrm } from '@/services/brainSavedSearchCrmDispatch'

// Fontes oferecidas no menu "Fonte" da busca (mesmas chaves dos chips)
const SOURCE_OPTIONS: { key: string; label: string }[] = [
  { key: 'drive', label: 'Drive' },
  { key: 'notas', label: 'Notas particulares' },
  { key: 'projeto', label: 'Projeto Genspark' },
  { key: 'gmail', label: 'Gmail' },
  { key: 'docs', label: 'Documentos (Docs)' },
  { key: 'sheets', label: 'Planilhas' },
  { key: 'notion', label: 'Notion' },
  { key: 'slides', label: 'Slides' },
  { key: 'onedrive-excel', label: 'Excel (OneDrive)' },
]

// Chave de fonte de um item: usa item.source quando existe e deduz pela
// localização nos itens antigos (padrão dos chips Drive/Notas/Projeto).
const sourceKeyOfItem = (item: MagicAuthorBrainItem): string => {
  if (item.source) return item.source
  const loc = item.location.toLowerCase()
  if (loc.includes('notas')) return 'notas'
  if (loc.includes('projeto')) return 'projeto'
  if (loc.includes('drive')) return 'drive'
  return 'outros'
}

export interface MagicAuthorBrainHomeProps {
  items: MagicAuthorBrainItem[]
  onOpenItem: (item: MagicAuthorBrainItem) => void
  onNewBlankLesson: () => void
  onNewAiLesson: (initialPrompt?: string, modelIntensity?: ModelIntensity) => void
  onUploadMaterial: () => void
  onDuplicateItem: (itemId: string) => void
  onDeleteItem: (itemId: string) => void
  onAttachContext?: (att: MagicAuthorContextAttachment) => void
  attachedContexts?: MagicAuthorContextAttachment[]
  onRemoveContext?: (id: string) => void
  onOpenConnectorsModal?: () => void
  onReloadItems?: () => void
}

export function MagicAuthorBrainHome({
  items,
  onOpenItem,
  onNewBlankLesson,
  onNewAiLesson,
  onUploadMaterial,
  onDuplicateItem,
  onDeleteItem,
  onAttachContext = () => {},
  attachedContexts = [],
  onRemoveContext = () => {},
  onOpenConnectorsModal,
  onReloadItems,
}: MagicAuthorBrainHomeProps) {
  // Estado da Barra Central de Comando
  const [commandPrompt, setCommandPrompt] = useState('')
  const [commandIntensity, setCommandIntensity] = useState<ModelIntensity>('Padrão')
  const [isFullScreenInput, setIsFullScreenInput] = useState(false)
  const [connectorsBarOpen, setConnectorsBarOpen] = useState(true)

  // Filtros da seção Recentes com os chips da captura
  // Chips da captura: Todos, Drive, Notas particulares, Projeto Genspark (no portal adaptados para: Todos, Drive, Notas particulares, Projeto Genspark, Aulas, Quiz, Materiais, Apresentações)
  const [activeChipFilter, setActiveChipFilter] = useState<string>('todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [viewLayout, setViewLayout] = useState<'lista' | 'grade'>('lista')

  // Período e ordenação da busca inteligente (aplicados no serviço)
  const [searchPeriod, setSearchPeriod] = useState<BrainSearchPeriod>('all')
  const [searchSort, setSearchSort] = useState<BrainSearchSort>('relevancia')

  // Estado honesto das fontes remotas: chips desabilitados sem conector conectado
  const [connectedToolkits, setConnectedToolkits] = useState<string[]>([])

  const refreshConnectedToolkits = () => {
    listConnectors()
      .then((list) => {
        setConnectedToolkits(list.filter((c) => c.status === 'connected').map((c) => c.toolkit))
      })
      .catch(() => {
        // Falha silenciosa: chips de fontes remotas ficam desabilitados
      })
  }

  useEffect(() => {
    refreshConnectedToolkits()
  }, [])

  // Voltando da janela de consentimento (ex.: Google Drive): atualiza o status
  // dos conectores e recarrega os itens do Segundo Cérebro.
  useEffect(() => {
    const onWindowFocus = () => {
      refreshConnectedToolkits()
      onReloadItems?.()
    }
    window.addEventListener('focus', onWindowFocus)
    return () => window.removeEventListener('focus', onWindowFocus)
  }, [onReloadItems])

  const isSourceConnected = (toolkits: string[]) =>
    toolkits.some((t) => connectedToolkits.includes(t))

  // Debounce de 300ms na busca inteligente
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300)
    return () => clearTimeout(t)
  }, [searchQuery])

  // Telemetria de uso da busca (fire-and-forget): registra quando o debounce
  // conclui com termo não vazio. Nunca quebra a busca.
  useEffect(() => {
    if (!debouncedQuery) return
    void logBrainSearchUsage({
      term: debouncedQuery,
      sources: activeChipFilter === 'todos' ? [] : [activeChipFilter],
      period: searchPeriod,
      sort: searchSort,
      resultsCount: searchMatches.length,
    }).catch(() => {
      // fire-and-forget: falha de telemetria não pode quebrar a busca
    })
    // searchMatches fica fora de propósito: logar 1x por termo/filtro concluído
  }, [debouncedQuery, activeChipFilter, searchPeriod, searchSort])

  // Toast / feedback de conexão no canto inferior direito estilo Genspark
  // Aparece somente quando uma conta Gmail está de fato conectada
  const [gmailToastVisible, setGmailToastVisible] = useState(false)

  // Estado para exclusão com confirmação
  const [deleteCandidate, setDeleteCandidate] = useState<MagicAuthorBrainItem | null>(null)

  // Buscas favoritas (salvas por usuário na coleção brain_saved_searches)
  const [savedSearches, setSavedSearches] = useState<BrainSavedSearch[]>([])
  const [savedLoading, setSavedLoading] = useState(true)
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [savedName, setSavedName] = useState('')
  const [savingSearch, setSavingSearch] = useState(false)

  const reloadSavedSearches = () => {
    setSavedLoading(true)
    listSavedSearches()
      .then((list) => setSavedSearches(list))
      .catch(() => setSavedSearches([]))
      .finally(() => setSavedLoading(false))
  }

  useEffect(() => {
    reloadSavedSearches()
  }, [])

  // Submissão da barra central
  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = commandPrompt.trim()
    if (!trimmed) {
      toast.info('Pergunte qualquer coisa ou descreva a aula que deseja criar.')
      return
    }
    onNewAiLesson(trimmed, commandIntensity)
  }

  // Busca inteligente: ranking por relevância (título + conteúdo + fonte)
  // via magicAuthorBrainSearch.ts — lexical, sem IA/embeddings simulados.
  const searchMatches: BrainSearchMatch[] = useMemo(() => {
    if (!debouncedQuery) return []
    return searchBrainItems(
      items,
      debouncedQuery,
      activeChipFilter === 'todos' ? null : activeChipFilter,
      { period: searchPeriod, sort: searchSort },
    )
  }, [items, debouncedQuery, activeChipFilter, searchPeriod, searchSort])

  // Trecho de cada item encontrado (para o destaque <mark> na listagem)
  const snippetByItemId = useMemo(() => {
    const map: Record<string, string> = {}
    searchMatches.forEach((mt) => {
      map[mt.item.id] = mt.snippet
    })
    return map
  }, [searchMatches])

  // Termos da busca para destacar em <mark>
  const searchTerms = useMemo(() => parseQueryTerms(debouncedQuery), [debouncedQuery])

  // Contagem de itens por fonte (para o menu "Fonte" e o badge do controle)
  const sourceCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    items.forEach((it) => {
      const key = sourceKeyOfItem(it)
      counts[key] = (counts[key] || 0) + 1
    })
    return counts
  }, [items])

  const activeSourceOption = SOURCE_OPTIONS.find((o) => o.key === activeChipFilter) || null

  const hasSearchState =
    Boolean(debouncedQuery) ||
    activeChipFilter !== 'todos' ||
    searchPeriod !== 'all' ||
    searchSort !== 'relevancia'

  const handleApplySavedSearch = (saved: BrainSavedSearch) => {
    setSearchQuery(saved.query || '')
    setActiveChipFilter(saved.source || 'todos')
    setSearchPeriod(saved.period || 'all')
    setSearchSort(saved.sort || 'relevancia')
    toast.success(`Busca favorita "${saved.name}" aplicada.`)
  }

  const handleSaveCurrentSearch = async () => {
    setSavingSearch(true)
    try {
      const result = await saveSearch(savedName, {
        query: searchQuery.trim(),
        source: activeChipFilter === 'todos' ? null : activeChipFilter,
        period: searchPeriod,
        sort: searchSort,
      })
      if (!result.ok) {
        toast.error(result.reason || 'Não foi possível salvar a busca.')
        return
      }
      toast.success(`Busca "${savedName.trim()}" salva nos favoritos!`)
      setSaveDialogOpen(false)
      // Evento CRM (fire-and-forget): o salvamento nunca deve falhar por causa do CRM
      void dispatchBrainSavedSearchToCrm({
        name: savedName.trim(),
        query: searchQuery.trim(),
        source: activeChipFilter === 'todos' ? null : activeChipFilter,
        period: searchPeriod,
        sort: searchSort,
      }).catch(() => {
        // silencioso: sem URL de CRM real o dispatcher registra aguardando_crm
      })
      setSavedName('')
      reloadSavedSearches()
    } finally {
      setSavingSearch(false)
    }
  }

  const handleDeleteSavedSearch = async (id: string) => {
    const ok = await deleteSavedSearch(id)
    if (ok) {
      setSavedSearches((prev) => prev.filter((s) => s.id !== id))
      toast.success('Busca favorita removida.')
    } else {
      toast.error('Não foi possível excluir a busca favorita.')
    }
  }

  const filteredItems = useMemo(() => {
    if (debouncedQuery) return searchMatches.map((m) => m.item)
    return items.filter((item) => {
      // Filtragem por chip
      if (
        activeChipFilter === 'drive' &&
        !item.location.toLowerCase().includes('drive') &&
        item.source !== 'drive'
      ) {
        return false
      }
      if (
        activeChipFilter === 'notas' &&
        !item.location.toLowerCase().includes('notas') &&
        item.source !== 'notas'
      ) {
        return false
      }
      if (
        activeChipFilter === 'projeto' &&
        !item.location.toLowerCase().includes('projeto') &&
        item.source !== 'projeto'
      ) {
        return false
      }
      if (activeChipFilter === 'gmail' && item.source !== 'gmail') return false
      if (activeChipFilter === 'docs' && item.source !== 'docs') return false
      if (activeChipFilter === 'sheets' && item.source !== 'sheets') return false
      if (activeChipFilter === 'notion' && item.source !== 'notion') return false
      if (activeChipFilter === 'slides' && item.source !== 'slides') return false
      if (activeChipFilter === 'onedrive-excel' && item.source !== 'onedrive-excel') return false
      if (activeChipFilter === 'aula' && item.type !== 'aula') return false
      if (activeChipFilter === 'quiz' && item.type !== 'quiz') return false
      if (activeChipFilter === 'material' && item.type !== 'material') return false
      if (activeChipFilter === 'apresentacao' && item.type !== 'apresentacao') return false
      return true
    })
  }, [items, activeChipFilter, debouncedQuery, searchMatches])

  // Destaca os termos da busca no snippet com <mark> (lexical, sem IA)
  const renderHighlighted = (text: string) => {
    const value = String(text || '')
    if (searchTerms.length === 0) return value
    const pattern = searchTerms
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .sort((a, b) => b.length - a.length)
      .join('|')
    if (!pattern) return value
    let key = 0
    return value.split(new RegExp(`(${pattern})`, 'gi')).map((part, i) => {
      const isMatch = searchTerms.some(
        (t) =>
          part
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') === t,
      )
      return isMatch ? (
        <mark
          key={`hl-${i}-${key++}`}
          className="bg-yellow-200 dark:bg-yellow-500/40 rounded px-0.5"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={`txt-${i}-${key++}`}>{part}</React.Fragment>
      )
    })
  }

  const confirmDelete = () => {
    if (!deleteCandidate) return
    onDeleteItem(deleteCandidate.id)
    toast.success(`"${deleteCandidate.title}" excluído.`)
    setDeleteCandidate(null)
  }

  // Renderizador de ícone por extensão de arquivo estilo Genspark
  const renderFileIcon = (item: MagicAuthorBrainItem) => {
    const titleLower = item.title.toLowerCase()
    if (titleLower.endsWith('.docx') || item.type === 'docx') {
      return (
        <span className="w-5 h-5 rounded bg-[#2b579a] text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-2xs">
          W
        </span>
      )
    }
    if (titleLower.endsWith('.pptx') || item.type === 'pptx') {
      return (
        <span className="w-5 h-5 rounded bg-[#d24726] text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-2xs">
          P
        </span>
      )
    }
    if (titleLower.endsWith('.xlsx') || item.type === 'xlsx') {
      return (
        <span className="w-5 h-5 rounded bg-[#217346] text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-2xs">
          X
        </span>
      )
    }
    if (titleLower.endsWith('.pdf') || item.type === 'pdf') {
      return (
        <span className="w-5 h-5 rounded bg-[#ea4335] text-white flex items-center justify-center font-black text-[9px] shrink-0 shadow-2xs">
          PDF
        </span>
      )
    }
    if (titleLower.endsWith('.md') || item.type === 'md') {
      return (
        <span className="w-5 h-5 rounded bg-[#7c3aed] text-white flex items-center justify-center font-black text-[9px] shrink-0 shadow-2xs">
          MD
        </span>
      )
    }
    // Padrão JSX / Aulas com badge azul EM
    return (
      <span className="w-5 h-5 rounded bg-[#2563eb] text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-2xs">
        EM
      </span>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7 relative">
      {/* Título Principal da Página como na captura */}
      <div className="pt-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
          O Segundo Cérebro lembra de tudo. E pensa com você.
        </h1>
      </div>

      {/* 1. BARRA CENTRAL DE COMANDO IDÊNTICA À REFERÊNCIA */}
      <div
        className={`relative rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-all duration-200 ${
          isFullScreenInput
            ? 'fixed inset-4 z-50 p-6 flex flex-col justify-between'
            : 'p-3 sm:p-3.5'
        }`}
      >
        <form onSubmit={handleCommandSubmit} className="space-y-3">
          <div className="flex items-start gap-2">
            <textarea
              value={commandPrompt}
              onChange={(e) => setCommandPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleCommandSubmit(e)
                }
              }}
              placeholder="Pergunte qualquer coisa — notas, e-mails, reuniões, ideias, próximos passos..."
              rows={isFullScreenInput ? 10 : 2}
              className="w-full text-xs sm:text-sm font-normal bg-transparent border-0 focus:outline-hidden focus:ring-0 resize-none text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 leading-relaxed"
            />
          </div>

          {/* Fileira inferior da barra: clipe, lâmpada 'Padrão ˅', divisor, '📁 Contexto', expandir à direita e botão circular enviar */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Ícone de clipe / anexo */}
              <button
                type="button"
                onClick={onUploadMaterial}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                title="Anexar arquivo"
              >
                <Paperclip className="w-4 h-4 rotate-45" />
              </button>

              {/* Seletor com ícone de lâmpada "Padrão ˅" */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors border border-transparent hover:border-zinc-200"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{commandIntensity}</span>
                    <ChevronDown className="w-3 h-3 text-zinc-400 ml-0.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44 text-xs">
                  <DropdownMenuItem onClick={() => setCommandIntensity('Padrão')}>
                    <span className="font-semibold">Padrão</span>
                    <span className="text-[10px] text-zinc-400 ml-auto">Equilibrado</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCommandIntensity('Rápido')}>
                    <span className="font-semibold">Rápido</span>
                    <span className="text-[10px] text-zinc-400 ml-auto">Ágil</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCommandIntensity('Pro')}>
                    <span className="font-semibold">Pro</span>
                    <span className="text-[10px] text-zinc-400 ml-auto">Profundo</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCommandIntensity('Ultra')}>
                    <span className="font-semibold text-violet-600">Ultra</span>
                    <span className="text-[10px] text-violet-500 ml-auto">Máx. detalhe</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Divisor vertical */}
              <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

              {/* Botão "📁 Contexto" da referência */}
              <button
                type="button"
                onClick={() => setConnectorsBarOpen(!connectorsBarOpen)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                title="Abrir fontes de contexto"
              >
                <Folder className="w-3.5 h-3.5 text-zinc-500" />
                <span>Contexto</span>
                {attachedContexts.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-zinc-100 text-[10px] font-bold">
                    {attachedContexts.length}
                  </span>
                )}
              </button>
            </div>

            {/* Lado direito: expandir tela cheia e botão circular de enviar com seta */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setIsFullScreenInput(!isFullScreenInput)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                title={isFullScreenInput ? 'Reduzir' : 'Expandir tela cheia'}
              >
                {isFullScreenInput ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Botão circular cinza/preto com ícone de enviar em curva como na captura */}
              <button
                type="submit"
                disabled={!commandPrompt.trim()}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  commandPrompt.trim()
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 hover:opacity-90 shadow-2xs'
                    : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                }`}
                title="Enviar pergunta ou comando"
              >
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Faixa Conectores abaixo da barra de comando */}
      <MagicAuthorConnectorsBar
        visible={connectorsBarOpen}
        onAttachContext={onAttachContext}
        attachedContexts={attachedContexts}
        onRemoveContext={onRemoveContext}
        onCloseBar={() => setConnectorsBarOpen(false)}
        onGmailConnected={() => setGmailToastVisible(true)}
      />

      {/* 2. SEÇÃO "COMECE AQUI" COM 3 CARDS GRANDES NO ESTILO DA CAPTURA */}
      <div className="space-y-3 pt-2">
        <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Comece aqui</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Card 1: Notion -> Notas privadas | Nova página */}
          <button
            type="button"
            onClick={onNewBlankLesson}
            className="group relative p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all text-left flex flex-col justify-between shadow-2xs hover:shadow-xs min-h-[140px]"
          >
            {/* Topo com "origem -> destino" */}
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 font-medium">
              <span className="w-3.5 h-3.5 rounded bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-[9px] font-bold text-zinc-700 dark:text-zinc-300">
                N
              </span>
              <span>Notion</span>
              <span className="text-zinc-300">→</span>
              <span className="text-zinc-600 dark:text-zinc-300 font-semibold">Notas privadas</span>
            </div>

            {/* Ilustração central: documento estilizado com ícone + */}
            <div className="flex items-center justify-center py-2">
              <div className="relative">
                <div className="w-10 h-13 rounded-md bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex flex-col p-1.5 space-y-1 shadow-2xs">
                  <div className="w-5 h-1 bg-zinc-200 dark:bg-zinc-600 rounded-full" />
                  <div className="w-7 h-1 bg-zinc-200 dark:bg-zinc-600 rounded-full" />
                  <div className="w-4 h-1 bg-zinc-200 dark:bg-zinc-600 rounded-full" />
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center text-[10px] font-bold shadow-xs">
                  +
                </div>
              </div>
            </div>

            {/* Rótulo na base */}
            <div className="pt-1">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-violet-600 transition-colors">
                Nova página
              </span>
            </div>
          </button>

          {/* Card 2: Google Docs -> AI Docs | Documentos de IA · Planilhas · Apresentações */}
          <button
            type="button"
            onClick={() => onNewAiLesson('Criar documento e apresentação didática')}
            className="group relative p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all text-left flex flex-col justify-between shadow-2xs hover:shadow-xs min-h-[140px]"
          >
            {/* Topo com "origem -> destino" */}
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 font-medium">
              <span className="w-3.5 h-3.5 rounded bg-blue-500 text-white flex items-center justify-center text-[8px] font-bold">
                📄
              </span>
              <span>Google Docs</span>
              <span className="text-zinc-300">→</span>
              <span className="text-zinc-600 dark:text-zinc-300 font-semibold">AI Docs</span>
            </div>

            {/* Ilustração central: leque de documentos/slides estilizados */}
            <div className="flex items-center justify-center py-2">
              <div className="flex items-center -space-x-2">
                <div className="w-8 h-10 rounded-sm bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rotate-[-8deg] shadow-2xs" />
                <div className="w-8 h-10 rounded-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shadow-2xs z-10" />
                <div className="w-8 h-10 rounded-sm bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 rotate-[8deg] shadow-2xs" />
              </div>
            </div>

            {/* Rótulo na base */}
            <div className="pt-1">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-violet-600 transition-colors">
                Documentos de IA · Planilhas · Apresentações
              </span>
            </div>
          </button>

          {/* Card 3: Google Drive -> Drive | Upload */}
          <button
            type="button"
            onClick={onUploadMaterial}
            className="group relative p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all text-left flex flex-col justify-between shadow-2xs hover:shadow-xs min-h-[140px]"
          >
            {/* Topo com "origem -> destino" */}
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 font-medium">
              <span className="w-3.5 h-3.5 rounded bg-amber-500 text-white flex items-center justify-center text-[8px] font-bold">
                ▲
              </span>
              <span>Google Drive</span>
              <span className="text-zinc-300">→</span>
              <span className="text-zinc-600 dark:text-zinc-300 font-semibold">Drive</span>
            </div>

            {/* Ilustração central: pasta com seta de upload */}
            <div className="flex items-center justify-center py-2">
              <div className="relative">
                <div className="w-11 h-9 rounded-md bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shadow-2xs">
                  <Upload className="w-4 h-4 text-zinc-400" />
                </div>
              </div>
            </div>

            {/* Rótulo na base */}
            <div className="pt-1">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-violet-600 transition-colors">
                Upload
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* 3. SEÇÃO "RECENTES" COM CHIPS DE FILTRO, BUSCA E TABELA EXATA */}
      <div className="space-y-3.5 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Chips de filtro no estilo da captura: Recentes, Drive (azul claro), Notas particulares (verde claro), Projeto Genspark (roxo claro) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mr-1.5">
              Recentes
            </span>

            {/* Chip: Drive */}
            <button
              type="button"
              onClick={() => setActiveChipFilter(activeChipFilter === 'drive' ? 'todos' : 'drive')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'drive'
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900 hover:bg-blue-100/60'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Drive</span>
            </button>

            {/* Chip: Notas particulares */}
            <button
              type="button"
              onClick={() => setActiveChipFilter(activeChipFilter === 'notas' ? 'todos' : 'notas')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'notas'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900 hover:bg-emerald-100/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Notas particulares</span>
            </button>

            {/* Chip: Projeto Genspark */}
            <button
              type="button"
              onClick={() =>
                setActiveChipFilter(activeChipFilter === 'projeto' ? 'todos' : 'projeto')
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'projeto'
                  ? 'bg-violet-600 text-white'
                  : 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-900 hover:bg-violet-100/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Projeto Genspark</span>
            </button>

            {/* Chip: Gmail */}
            <button
              type="button"
              onClick={() => setActiveChipFilter(activeChipFilter === 'gmail' ? 'todos' : 'gmail')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'gmail'
                  ? 'bg-red-600 text-white'
                  : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200/60 dark:border-red-900 hover:bg-red-100/60'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Gmail</span>
            </button>

            {/* Chip: Docs */}
            <button
              type="button"
              onClick={() => setActiveChipFilter(activeChipFilter === 'docs' ? 'todos' : 'docs')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'docs'
                  ? 'bg-sky-600 text-white'
                  : 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-900 hover:bg-sky-100/60'
              }`}
            >
              <FileType2 className="w-3.5 h-3.5" />
              <span>Docs</span>
            </button>

            {/* Chip: Planilhas (Sheets) */}
            <button
              type="button"
              onClick={() =>
                setActiveChipFilter(activeChipFilter === 'sheets' ? 'todos' : 'sheets')
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'sheets'
                  ? 'bg-green-600 text-white'
                  : 'bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border border-green-200/60 dark:border-green-900 hover:bg-green-100/60'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Planilhas</span>
            </button>

            {/* Chip: Notion — só ativo com o conector conectado (estado honesto) */}
            <button
              type="button"
              disabled={!isSourceConnected(['notion'])}
              onClick={() =>
                setActiveChipFilter(activeChipFilter === 'notion' ? 'todos' : 'notion')
              }
              title={
                isSourceConnected(['notion'])
                  ? 'Filtrar por itens do Notion'
                  : 'Conecte sua conta Notion na barra de conectores para buscar nesta fonte'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'notion'
                  ? 'bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-50 dark:bg-zinc-950/40 text-zinc-700 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-800 hover:bg-zinc-100/60'
              } ${!isSourceConnected(['notion']) ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              <span className="w-3.5 h-3.5 rounded bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center text-[8px] font-black">
                N
              </span>
              <span>Notion</span>
            </button>

            {/* Chip: Slides — só ativo com o conector conectado */}
            <button
              type="button"
              disabled={!isSourceConnected(['googleslides', 'slides'])}
              onClick={() =>
                setActiveChipFilter(activeChipFilter === 'slides' ? 'todos' : 'slides')
              }
              title={
                isSourceConnected(['googleslides', 'slides'])
                  ? 'Filtrar por apresentações (Slides)'
                  : 'Conecte sua conta Google Slides para buscar nesta fonte'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'slides'
                  ? 'bg-orange-600 text-white'
                  : 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/60 dark:border-orange-900 hover:bg-orange-100/60'
              } ${!isSourceConnected(['googleslides', 'slides']) ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Slides</span>
            </button>

            {/* Chip: Excel (OneDrive) — só ativo com o conector conectado */}
            <button
              type="button"
              disabled={!isSourceConnected(['onedrive', 'excel'])}
              onClick={() =>
                setActiveChipFilter(
                  activeChipFilter === 'onedrive-excel' ? 'todos' : 'onedrive-excel',
                )
              }
              title={
                isSourceConnected(['onedrive', 'excel'])
                  ? 'Filtrar por planilhas do Excel (OneDrive)'
                  : 'Conecte sua conta OneDrive/Excel para buscar nesta fonte'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                activeChipFilter === 'onedrive-excel'
                  ? 'bg-[#217346] text-white'
                  : 'bg-[#217346]/5 dark:bg-[#217346]/20 text-[#217346] dark:text-emerald-300 border border-[#217346]/20 dark:border-emerald-900 hover:bg-[#217346]/10'
              } ${!isSourceConnected(['onedrive', 'excel']) ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          </div>

          {/* Conectar Google Drive dentro da busca: visível quando a conta do
              usuário ainda não está conectada. Após conectar, o listener de
              focus recarrega os conectores e os itens do Segundo Cérebro. */}
          {!isSourceConnected(['googledrive', 'drive']) && (
            <div className="flex items-center gap-2">
              <ConnectorButton
                toolkit="googledrive"
                name="Google Drive"
                className="[&_button]:inline-flex [&_button]:items-center [&_button]:gap-1.5 [&_button]:px-3 [&_button]:min-h-[44px] [&_button]:rounded-full [&_button]:text-xs [&_button]:font-medium [&_button]:bg-blue-50 [&_button]:dark:bg-blue-950/40 [&_button]:text-blue-700 [&_button]:dark:text-blue-300 [&_button]:border [&_button]:border-blue-200/60 [&_button]:dark:border-blue-900 [&_button]:hover:bg-blue-100/60 [&_button]:transition-all"
              />
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Conecte sua conta para buscar arquivos do Drive no Segundo Cérebro.
              </span>
            </div>
          )}

          {/* Chips de período e ordenação da busca inteligente */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Período
            </span>
            {(
              [
                { key: 'all', label: 'Todos' },
                { key: '7d', label: '7 dias' },
                { key: '30d', label: '30 dias' },
              ] as { key: BrainSearchPeriod; label: string }[]
            ).map((p) => (
              <button
                key={`period-${p.key}`}
                type="button"
                onClick={() => setSearchPeriod(p.key)}
                title={`Filtrar resultados do período: ${p.label.toLowerCase()}`}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-all ${
                  searchPeriod === p.key
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-2xs'
                    : 'bg-zinc-100 dark:bg-zinc-800/60 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
              >
                {p.label}
              </button>
            ))}

            <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />

            <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              Ordenar
            </span>
            {(
              [
                { key: 'relevancia', label: 'Relevância' },
                { key: 'recentes', label: 'Mais recentes' },
              ] as { key: BrainSearchSort; label: string }[]
            ).map((s) => (
              <button
                key={`sort-${s.key}`}
                type="button"
                onClick={() => setSearchSort(s.key)}
                title={`Ordenar resultados por ${s.label.toLowerCase()}`}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-all ${
                  searchSort === s.key
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-2xs'
                    : 'bg-zinc-100 dark:bg-zinc-800/60 text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Menu "Fonte": seleção única com contagem por fonte e badge quando ativa */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-xs font-medium border transition-all ${
                  activeChipFilter !== 'todos'
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-zinc-300'
                }`}
                title="Filtrar por uma única fonte"
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{activeSourceOption ? activeSourceOption.label : 'Fonte'}</span>
                {activeChipFilter !== 'todos' && (
                  <span
                    className={`ml-0.5 inline-flex items-center justify-center px-1.5 min-w-[18px] h-[18px] rounded-full text-[10px] font-bold ${
                      activeChipFilter !== 'todos'
                        ? 'bg-white/20 text-white dark:bg-zinc-900/20 dark:text-zinc-900'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {sourceCounts[activeChipFilter] || 0}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 max-h-72 overflow-y-auto text-xs">
              <DropdownMenuItem
                onClick={() => setActiveChipFilter('todos')}
                className={activeChipFilter === 'todos' ? 'bg-zinc-100 dark:bg-zinc-800' : ''}
              >
                <span className="flex-1">Todas as fontes</span>
                <span className="text-zinc-400 tabular-nums">{items.length}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {SOURCE_OPTIONS.map((opt) => (
                <DropdownMenuItem
                  key={opt.key}
                  onClick={() => setActiveChipFilter(opt.key)}
                  className={activeChipFilter === opt.key ? 'bg-zinc-100 dark:bg-zinc-800' : ''}
                >
                  <span className="flex-1">{opt.label}</span>
                  <span className="text-zinc-400 tabular-nums">{sourceCounts[opt.key] || 0}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Lado direito: campo "Filtrar por nome ou pessoa" + alternador Lista/Grade */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                type="text"
                placeholder="Buscar por título, conteúdo ou fonte…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs h-9 rounded-lg bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 min-h-[44px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                  title="Limpar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-50 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setViewLayout('lista')}
                className={`p-1 rounded-md text-xs transition-colors ${
                  viewLayout === 'lista'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
                title="Exibir em lista"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('grade')}
                className={`p-1 rounded-md text-xs transition-colors ${
                  viewLayout === 'grade'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs'
                    : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
                title="Exibir em grade"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Chips de buscas favoritas (acima dos resultados): aplicar tudo ao clicar, excluir no próprio chip */}
        {!savedLoading && savedSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              <Star className="w-3 h-3 inline -mt-0.5 mr-1 text-amber-500" />
              Favoritas
            </span>
            {savedSearches.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900 text-xs font-medium text-amber-800 dark:text-amber-200"
              >
                <button
                  type="button"
                  onClick={() => handleApplySavedSearch(s)}
                  className="inline-flex items-center gap-1 min-h-[28px] hover:underline"
                  title="Aplicar esta busca favorita"
                >
                  {s.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSavedSearch(s.id)}
                  className="p-1 rounded-full hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                  title="Excluir busca favorita"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Botão "Salvar busca" — guarda o estado atual (termo + fonte + período + ordenação) */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setSaveDialogOpen(true)}
            disabled={!hasSearchState}
            title={
              hasSearchState
                ? 'Salvar esta combinação de termo, fonte, período e ordenação'
                : 'Digite um termo ou aplique um filtro para salvar a busca'
            }
            className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-xs font-medium border transition-all ${
              hasSearchState
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-300 dark:text-zinc-600 cursor-not-allowed'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Salvar busca</span>
          </button>
        </div>

        {/* Tabela Recentes com colunas EXATAS da referência: Título | Localização | Criado por | Modificado | ... */}
        {filteredItems.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-1.5 bg-white dark:bg-zinc-900">
            {debouncedQuery ? (
              <>
                <Search className="w-6 h-6 mx-auto text-zinc-300 dark:text-zinc-600" />
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Nada encontrado para "{debouncedQuery}"
                </p>
                <p className="text-[11px] text-zinc-400">
                  Tente outros termos ou conecte mais fontes (Drive, Gmail, Docs, Planilhas).
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Nenhum documento encontrado
                </p>
                <p className="text-[11px] text-zinc-400">
                  Altere o filtro de chip ou crie uma nova aula com o Segundo Cérebro.
                </p>
              </>
            )}
          </div>
        ) : viewLayout === 'lista' ? (
          <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 font-medium">
                    <th className="py-2.5 px-4 font-medium">Título</th>
                    <th className="py-2.5 px-4 font-medium">Localização</th>
                    <th className="py-2.5 px-4 font-medium">Criado por</th>
                    <th className="py-2.5 px-4 font-medium">Modificado</th>
                    <th className="py-2.5 px-4 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors group cursor-pointer"
                      onClick={() => onOpenItem(item)}
                    >
                      {/* Coluna 1: Título com ícone específico W/P/EM */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5 min-w-[200px]">
                          {renderFileIcon(item)}
                          <span className="flex flex-col gap-0.5 min-w-0">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate max-w-xs sm:max-w-md">
                              {debouncedQuery ? renderHighlighted(item.title) : item.title}
                            </span>
                            {debouncedQuery && snippetByItemId[item.id] && (
                              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                {renderHighlighted(snippetByItemId[item.id])}
                              </span>
                            )}
                          </span>
                        </div>
                      </td>

                      {/* Coluna 2: Localização com ícone de nuvem/drive */}
                      <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <HardDrive className="w-3.5 h-3.5 text-zinc-400" />
                          <span>{item.location}</span>
                        </div>
                      </td>

                      {/* Coluna 3: Criado por com avatar circular e nome */}
                      <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {item.createdBy && item.createdBy !== '—' ? (
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-[#52433d] text-white font-bold text-[9px] flex items-center justify-center shrink-0">
                              {item.createdBy.charAt(0).toUpperCase()}
                            </span>
                            <span className="truncate max-w-[140px]">{item.createdBy}</span>
                          </div>
                        ) : (
                          <span className="text-zinc-400 pl-2">—</span>
                        )}
                      </td>

                      {/* Coluna 4: Modificado */}
                      <td className="py-2.5 px-4 text-zinc-500 dark:text-zinc-400 whitespace-nowrap text-[11px]">
                        {item.modifiedAt}
                      </td>

                      {/* Coluna 5: Menu "..." */}
                      <td
                        className="py-2.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 text-xs">
                            <DropdownMenuItem onClick={() => onOpenItem(item)}>
                              <ExternalLink className="w-3.5 h-3.5 mr-2" />
                              <span>Abrir no Editor</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onDuplicateItem(item.id)}>
                              <Copy className="w-3.5 h-3.5 mr-2" />
                              <span>Duplicar</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteCandidate(item)}
                              className="text-red-600 font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-2" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Modo Grade */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onOpenItem(item)}
                className="group p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all cursor-pointer flex flex-col justify-between space-y-2.5 shadow-2xs hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    {renderFileIcon(item)}
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 truncate">
                        {debouncedQuery ? renderHighlighted(item.title) : item.title}
                      </h4>
                      {debouncedQuery && snippetByItemId[item.id] && (
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-0.5">
                          {renderHighlighted(snippetByItemId[item.id])}
                        </p>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <MoreVertical className="w-3 h-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="text-xs">
                      <DropdownMenuItem onClick={() => onOpenItem(item)}>Abrir</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDuplicateItem(item.id)}>
                        Duplicar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleteCandidate(item)}
                        className="text-red-600"
                      >
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="text-[11px] text-zinc-400 flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="truncate">{item.location}</span>
                  <span>{item.modifiedAt}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. TOAST / FEEDBACK DE CONEXÃO NO CANTO INFERIOR DIREITO NO ESTILO DA CAPTURA */}
      {gmailToastVisible && (
        <aside
          aria-label="Notificação do Gmail"
          className="fixed bottom-4 right-4 z-40 w-80 sm:w-88 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl p-3.5 space-y-2.5 animate-in slide-in-from-bottom-5 duration-300 select-none"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Gmail adicionado ao seu cérebro
                </h4>
                <p className="text-[11px] text-zinc-500">
                  Conta conectada · pergunte sobre seus e-mails
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGmailToastVisible(false)}
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
              title="Fechar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <Button
            type="button"
            onClick={() => {
              setCommandPrompt(
                'Resuma os principais e-mails recentes sobre feedback de alunos e novas matrículas',
              )
              toast.info('Pergunta sobre e-mails adicionada à barra de comando!')
            }}
            variant="outline"
            className="w-full h-8 text-xs font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
            <span>Pergunte sobre sua caixa de entrada</span>
          </Button>
        </aside>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {deleteCandidate && (
        <Dialog open={Boolean(deleteCandidate)} onOpenChange={() => setDeleteCandidate(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Excluir item
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-500">
                Tem certeza que deseja excluir <strong>&quot;{deleteCandidate.title}&quot;</strong>?
                Esta ação removerá o item do histórico recente.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteCandidate(null)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={confirmDelete}
                className="text-xs font-bold"
              >
                Excluir
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog "Salvar busca": nomeia o estado atual da busca (termo + fonte + período + ordenação) */}
      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Salvar busca nos favoritos
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Guarda termo, fonte, período e ordenação atuais para reaplicar com um clique.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={savedName}
            onChange={(e) => setSavedName(e.target.value)}
            placeholder="Ex.: Redações da semana no Drive"
            className="text-xs h-10 min-h-[44px]"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && savedName.trim()) {
                e.preventDefault()
                handleSaveCurrentSearch()
              }
            }}
          />
          <div className="text-[11px] text-zinc-400">
            Estado atual: {debouncedQuery ? `termo "${debouncedQuery}"` : 'sem termo'} ·{' '}
            {activeSourceOption ? activeSourceOption.label : 'todas as fontes'} ·{' '}
            {searchPeriod === 'all' ? 'todo período' : searchPeriod === '7d' ? '7 dias' : '30 dias'}{' '}
            · {searchSort === 'relevancia' ? 'relevância' : 'mais recentes'}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSaveCurrentSearch}
              disabled={!savedName.trim() || savingSearch}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {savingSearch ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Star className="w-4 h-4" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
