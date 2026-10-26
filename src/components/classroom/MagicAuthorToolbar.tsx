import React from 'react'
import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code2,
  RemoveFormatting,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link2,
  Image as ImageIcon,
  Video,
  Table,
  Plus,
  Download,
  Eye,
  Monitor,
  Tablet,
  Smartphone,
  ChevronDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export interface MagicAuthorToolbarProps {
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  onPreview: () => void
  onInsertClick: () => void
  onExport: () => void
  deviceMode: 'desktop' | 'tablet' | 'mobile'
  onChangeDeviceMode: (mode: 'desktop' | 'tablet' | 'mobile') => void
  onQuickInsert: (type: string, payload?: Record<string, any>) => void
  onApplyFormat?: (format: string) => void
}

export function MagicAuthorToolbar({
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onPreview,
  onInsertClick,
  onExport,
  deviceMode,
  onChangeDeviceMode,
  onQuickInsert,
  onApplyFormat,
}: MagicAuthorToolbarProps) {
  return (
    <div className="w-full border-b border-violet-150 bg-white/95 dark:bg-slate-900/90 dark:border-violet-900/40 px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar shadow-xs text-xs select-none">
      {/* Grupo Esquerda: Pré-visualizar + Histórico + Tipografia + Formatações */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Botão "Pré-visualizar" estilizado no padrão roxo da captura */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onPreview}
          className="h-7 px-2.5 rounded-lg border-violet-400 bg-violet-50/70 hover:bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:border-violet-600 dark:text-violet-200 text-xs font-bold gap-1 shadow-2xs"
          title="Pré-visualizar aula completa em tela cheia"
        >
          <Eye className="h-3 w-3 text-violet-600 dark:text-violet-400" />
          <span>Pré-visualizar</span>
        </Button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* Desfazer / Refazer */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!canUndo}
          onClick={onUndo}
          title="Desfazer (Ctrl+Z)"
          className="h-7 w-7 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-violet-50 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 disabled:opacity-30"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!canRedo}
          onClick={onRedo}
          title="Refazer (Ctrl+Y / Ctrl+Shift+Z)"
          className="h-7 w-7 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-violet-50 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 disabled:opacity-30"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </Button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* Seletor Tipo de Bloco: Texto, H1..H6 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-xs flex items-center gap-1 transition"
            >
              <span>Texto</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40 z-50">
            <DropdownMenuItem onClick={() => onQuickInsert('paragraph')}>
              <span>Parágrafo normal</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onQuickInsert('heading', { level: 1 })}>
              <span className="font-bold">H1 Cabeçalho 1</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onQuickInsert('heading', { level: 2 })}>
              <span className="font-semibold">H2 Cabeçalho 2</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onQuickInsert('heading', { level: 3 })}>
              <span>H3 Cabeçalho 3</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onQuickInsert('quote')}>
              <span>Citação (Quote)</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Seletor de Fonte */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-xs flex items-center gap-1 transition hidden sm:flex"
            >
              <span>Fonte</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36 z-50">
            <DropdownMenuItem onClick={() => onApplyFormat?.('font-sans')}>
              <span className="font-sans">Inter / Padrão</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onApplyFormat?.('font-serif')}>
              <span className="font-serif">Merriweather</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onApplyFormat?.('font-mono')}>
              <span className="font-mono">Fira Code (Mono)</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

        {/* Formatações: B, I, U, S, Código, Limpar */}
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('bold')}
            title="Negrito"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
          >
            <Bold className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('italic')}
            title="Itálico"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
          >
            <Italic className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('underline')}
            title="Sublinhado"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Underline className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('strike')}
            title="Tachado"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('code')}
            title="Bloco de código"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
          >
            <Code2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('clear')}
            title="Limpar formatação"
            className="h-7 w-7 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-violet-50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 hidden md:inline-flex"
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden md:block" />

        {/* Alinhamentos */}
        <div className="items-center gap-0.5 hidden md:flex">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('align-left')}
            title="Alinhar à esquerda"
            className="h-7 w-7 rounded-lg text-slate-600 hover:bg-violet-50 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('align-center')}
            title="Centralizar"
            className="h-7 w-7 rounded-lg text-slate-600 hover:bg-violet-50 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('align-right')}
            title="Alinhar à direita"
            className="h-7 w-7 rounded-lg text-slate-600 hover:bg-violet-50 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <AlignRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onApplyFormat?.('align-justify')}
            title="Justificar"
            className="h-7 w-7 rounded-lg text-slate-600 hover:bg-violet-50 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <AlignJustify className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

        {/* Listas e Estrutura */}
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('list', { listType: 'bullet' })}
            title="Lista com marcadores"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
          >
            <List className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('list', { listType: 'ordered' })}
            title="Lista numerada"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('quote')}
            title="Citação"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Quote className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('divider')}
            title="Separador"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('cta')}
            title="Inserir link / CTA"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Link2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('image')}
            title="Inserir imagem"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800"
          >
            <ImageIcon className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('video')}
            title="Inserir vídeo"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Video className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onQuickInsert('table')}
            title="Inserir tabela"
            className="h-7 w-7 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-violet-50 dark:hover:bg-slate-800 hidden sm:inline-flex"
          >
            <Table className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Botão "+ Inserir" que abre o popover de blocos "/" */}
        <Button
          type="button"
          size="sm"
          onClick={onInsertClick}
          className="h-7 px-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1 shadow-2xs ml-1"
          title="Abrir catálogo completo de blocos (ou tecle / no texto)"
        >
          <Plus className="h-3 w-3 stroke-[3]" />
          <span>Inserir</span>
        </Button>
      </div>

      {/* Grupo Direita: Exportar + Toggles de Visualização (Desktop / Tablet / Celular) */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onExport}
          className="h-7 px-2 rounded-lg text-slate-700 hover:bg-violet-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white text-xs font-semibold gap-1"
          title="Exportar aula em HTML e Markdown"
        >
          <Download className="h-3 w-3" />
          <span className="hidden sm:inline">Exportar</span>
        </Button>

        {/* Três toggles de visualização idênticos às capturas CtLabs */}
        <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => onChangeDeviceMode('desktop')}
            title="Visualização Desktop"
            className={`h-6 w-6 rounded-md flex items-center justify-center transition-all ${
              deviceMode === 'desktop'
                ? 'bg-violet-600 text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeDeviceMode('tablet')}
            title="Visualização Tablet"
            className={`h-6 w-6 rounded-md flex items-center justify-center transition-all ${
              deviceMode === 'tablet'
                ? 'bg-violet-600 text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Tablet className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeDeviceMode('mobile')}
            title="Visualização Celular"
            className={`h-6 w-6 rounded-md flex items-center justify-center transition-all ${
              deviceMode === 'mobile'
                ? 'bg-violet-600 text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
