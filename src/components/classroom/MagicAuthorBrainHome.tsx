import React, { useState, useMemo } from 'react'
import {
  Sparkles,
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
  Sliders,
  CheckCircle,
  FileCode,
  FileSpreadsheet,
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
import type {
  MagicAuthorBrainItem,
  MagicAuthorItemType,
  MagicAuthorContextAttachment,
  ModelIntensity,
} from '@/types/magicAuthorBrain'
import { toast } from 'sonner'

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
}: MagicAuthorBrainHomeProps) {
  // Estado da Barra Central de Comando
  const [commandPrompt, setCommandPrompt] = useState('')
  const [commandIntensity, setCommandIntensity] = useState<ModelIntensity>('Padrão')

  // Filtros da seção Recentes
  const [activeFilter, setActiveFilter] = useState<'todos' | MagicAuthorItemType>('todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewLayout, setViewLayout] = useState<'lista' | 'grade'>('lista')

  // Estado para exclusão com confirmação
  const [deleteCandidate, setDeleteCandidate] = useState<MagicAuthorBrainItem | null>(null)

  // Submissão da barra central
  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = commandPrompt.trim()
    if (!trimmed) {
      toast.info('Descreva a aula que deseja criar para a IA começar.')
      return
    }
    onNewAiLesson(trimmed, commandIntensity)
  }

  // Filtragem dos itens recentes
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (activeFilter !== 'todos' && item.type !== activeFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchTitle = item.title.toLowerCase().includes(q)
        const matchCreator = item.createdBy.toLowerCase().includes(q)
        const matchLoc = item.location.toLowerCase().includes(q)
        if (!matchTitle && !matchCreator && !matchLoc) return false
      }
      return true
    })
  }, [items, activeFilter, searchQuery])

  const confirmDelete = () => {
    if (!deleteCandidate) return
    onDeleteItem(deleteCandidate.id)
    toast.success(`"${deleteCandidate.title}" excluído.`)
    setDeleteCandidate(null)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* 1. BARRA CENTRAL DE COMANDO NO TOPO (Genspark Segundo Cérebro Style) */}
      <div className="relative rounded-3xl bg-card border-2 border-violet-200 dark:border-violet-900/70 p-3 sm:p-4 shadow-xl hover:shadow-2xl transition-all duration-300">
        <form onSubmit={handleCommandSubmit} className="space-y-3">
          <div className="flex items-start gap-2.5">
            <textarea
              value={commandPrompt}
              onChange={(e) => setCommandPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleCommandSubmit(e)
                }
              }}
              placeholder="Descreva a aula que você quer criar — tema, turma, objetivos, público-alvo ou conceitos centrais..."
              rows={2}
              className="w-full text-sm sm:text-base font-medium bg-transparent border-0 focus:outline-hidden focus:ring-0 resize-none text-foreground placeholder:text-muted-foreground/80 leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/60">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Botão Anexar rápido */}
              <button
                type="button"
                onClick={onUploadMaterial}
                className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="Anexar arquivo local"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {/* Seletor de Modo / Intensidade análogo ao "Padrão ˅" da referência */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 rounded-xl text-xs font-bold gap-1 border-border text-foreground hover:bg-muted"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                    <span>{commandIntensity}</span>
                    <ChevronDown className="w-3 h-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuItem onClick={() => setCommandIntensity('Padrão')}>
                    <span className="font-bold">Padrão</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">Equilibrado</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCommandIntensity('Rápido')}>
                    <span className="font-bold">Rápido</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">Esboço ágil</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCommandIntensity('Pro')}>
                    <span className="font-bold">Pro</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">
                      Didática densa
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCommandIntensity('Ultra')}>
                    <span className="font-bold text-violet-600">Ultra</span>
                    <span className="text-[10px] text-violet-500 ml-auto">Máx. detalhe</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Botão Contexto / Conectores */}
              <div className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 text-xs font-semibold border border-violet-200 dark:border-violet-800">
                <Folder className="w-3.5 h-3.5" />
                <span>
                  Contexto {attachedContexts.length > 0 ? `(${attachedContexts.length})` : ''}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={!commandPrompt.trim()}
              className="h-8 px-4 rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 text-white shadow-md gap-1.5"
            >
              <span>Gerar Aula</span>
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </form>
      </div>

      {/* 2. BARRA DE CONECTORES DE CONTEXTO (Gmail, Drive, Docs, Sheets) */}
      <MagicAuthorConnectorsBar
        onAttachContext={onAttachContext}
        attachedContexts={attachedContexts}
        onRemoveContext={onRemoveContext}
      />

      {/* 3. SEÇÃO "COMECE AQUI" COM 3 CARDS DA REFERÊNCIA */}
      <div className="space-y-3">
        <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <span>Comece aqui</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Nova Aula em Branco (Padrão Notion/Notas da captura) */}
          <button
            type="button"
            onClick={onNewBlankLesson}
            className="group relative p-5 rounded-2xl bg-card border border-border hover:border-violet-400 dark:hover:border-violet-600 transition-all text-left flex flex-col justify-between shadow-xs hover:shadow-md space-y-4"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px]">
                  N
                </span>
                <span>Editor Livre</span>
              </span>
              <span className="text-[10px] text-slate-400">Em branco</span>
            </div>

            <div className="flex items-center justify-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-700 dark:text-violet-300 group-hover:scale-105 transition-transform shadow-xs">
                <Plus className="w-7 h-7" />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                Nova aula
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Crie lições do zero com blocos de texto, divisores, mídias e interações.
              </p>
            </div>
          </button>

          {/* Card 2: Documentos de IA · Planilhas · Apresentações */}
          <button
            type="button"
            onClick={() => onNewAiLesson('Criar aula interativa completa')}
            className="group relative p-5 rounded-2xl bg-card border border-border hover:border-violet-400 dark:hover:border-violet-600 transition-all text-left flex flex-col justify-between shadow-xs hover:shadow-md space-y-4"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="p-1 rounded bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-300 font-bold text-[10px]">
                  IA
                </span>
                <span>Geração Guiada</span>
              </span>
              <span className="text-[10px] text-violet-500 font-bold">Recomendado</span>
            </div>

            <div className="flex items-center justify-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-md">
                <Sparkles className="w-7 h-7" />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                Documentos de IA · Planilhas · Apresentações
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Gere roteiro, slides interativos, exercícios e gabarito com auxílio da IA.
              </p>
            </div>
          </button>

          {/* Card 3: Carregar Material Existente */}
          <button
            type="button"
            onClick={onUploadMaterial}
            className="group relative p-5 rounded-2xl bg-card border border-border hover:border-violet-400 dark:hover:border-violet-600 transition-all text-left flex flex-col justify-between shadow-xs hover:shadow-md space-y-4"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="p-1 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                  UP
                </span>
                <span>Upload</span>
              </span>
              <span className="text-[10px] text-slate-400">PDF, DOCX, MD</span>
            </div>

            <div className="flex items-center justify-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-300 group-hover:scale-105 transition-transform shadow-xs">
                <Upload className="w-7 h-7" />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                Carregar
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Importe PDFs de apostilas, slides em PPTX ou notas para converter em aula.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 4. SEÇÃO "RECENTES" COM CHIPS DE FILTRO, BUSCA, TOGGLE LISTA/GRADE E TABELA */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Chips de filtro por tipo */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            <span className="text-sm font-black text-foreground mr-1">Recentes</span>

            <button
              type="button"
              onClick={() => setActiveFilter('todos')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                activeFilter === 'todos'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('aula')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
                activeFilter === 'aula'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span>Aulas</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('quiz')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
                activeFilter === 'quiz'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
              }`}
            >
              <HelpCircle className="w-3 h-3" />
              <span>Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('material')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
                activeFilter === 'material'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>Materiais</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('apresentacao')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
                activeFilter === 'apresentacao'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
              }`}
            >
              <Presentation className="w-3 h-3" />
              <span>Apresentações</span>
            </button>
          </div>

          {/* Campo "Filtrar por nome ou pessoa" + Alternância lista/grade */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Filtrar por nome ou pessoa"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs h-8 rounded-xl bg-card"
              />
            </div>

            <div className="flex items-center rounded-xl border border-border p-0.5 bg-muted/40">
              <button
                type="button"
                onClick={() => setViewLayout('lista')}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewLayout === 'lista'
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Exibir em lista"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('grade')}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewLayout === 'grade'
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Exibir em grade"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Exibição: Tabela Recentes (Modo Lista) ou Grid */}
        {filteredItems.length === 0 ? (
          <div className="p-10 rounded-2xl border border-dashed border-border text-center space-y-2">
            <p className="text-sm font-bold text-foreground">Nenhum item encontrado</p>
            <p className="text-xs text-muted-foreground">
              Ajuste os filtros ou crie uma nova aula com o assistente do MagicAuthor.
            </p>
          </div>
        ) : viewLayout === 'lista' ? (
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground font-bold">
                    <th className="py-3 px-4">Título</th>
                    <th className="py-3 px-4">Localização / Turma</th>
                    <th className="py-3 px-4">Criado por</th>
                    <th className="py-3 px-4">Modificado</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/40 transition-colors group cursor-pointer"
                      onClick={() => onOpenItem(item)}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold text-[10px] shrink-0">
                            {item.title.endsWith('.jsx') ? 'EM' : 'EM'}
                          </span>
                          <span className="font-bold text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors truncate max-w-xs sm:max-w-md">
                            {item.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Folder className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{item.location}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-violet-600/20 text-violet-700 dark:text-violet-300 font-black text-[9px] flex items-center justify-center">
                            {item.createdBy.charAt(0).toUpperCase()}
                          </span>
                          <span>{item.createdBy}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                        {item.modifiedAt}
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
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
                              className="text-red-600 dark:text-red-400 font-semibold"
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
                className="group p-4 rounded-2xl bg-card border border-border hover:border-violet-400 dark:hover:border-violet-600 transition-all cursor-pointer flex flex-col justify-between space-y-3 shadow-2xs hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="p-1 rounded bg-blue-100 dark:bg-blue-950 text-blue-600 font-black text-[9px]">
                      EM
                    </span>
                    <h4 className="text-xs font-bold text-foreground group-hover:text-violet-600 truncate">
                      {item.title}
                    </h4>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <MoreVertical className="w-3 h-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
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

                <div className="text-[11px] text-muted-foreground flex items-center justify-between pt-2 border-t border-border">
                  <span>{item.location}</span>
                  <span>{item.modifiedAt}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Confirmação de Exclusão */}
      {deleteCandidate && (
        <Dialog open={Boolean(deleteCandidate)} onOpenChange={() => setDeleteCandidate(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground">
                Excluir item
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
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
    </div>
  )
}
