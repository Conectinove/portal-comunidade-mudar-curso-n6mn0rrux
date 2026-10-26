import React, { useState } from 'react'
import {
  Brain,
  Plus,
  Home,
  User,
  GitFork,
  HardDrive,
  Folder,
  FolderOpen,
  FolderPlus,
  FileText,
  Upload,
  UploadCloud,
  FileCode,
  FileSpreadsheet,
  Presentation,
  File,
  Mail,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  Sparkles,
  Settings,
  CircleUser,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'

export interface MagicAuthorSidebarProps {
  activeView: 'home' | 'sobre_mim' | 'mapa_memoria' | 'drive' | 'historico' | string
  onSelectView: (view: 'home' | 'sobre_mim' | 'mapa_memoria' | 'drive' | 'historico') => void
  onNewBlankNote?: () => void
  onNewFolder?: () => void
  onUploadFiles?: () => void
  onUploadFolder?: () => void
  onAiDocs?: () => void
  onAiSheets?: () => void
  onAiSlides?: () => void
  onAiPdf?: () => void
  onAiMarkdown?: () => void
  onOpenGmail?: () => void
  onConnectMore?: () => void
  onOpenProfile?: () => void
  onOpenSettings?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}

export function MagicAuthorSidebar({
  activeView,
  onSelectView,
  onNewBlankNote,
  onNewFolder,
  onUploadFiles,
  onUploadFolder,
  onAiDocs,
  onAiSheets,
  onAiSlides,
  onAiPdf,
  onAiMarkdown,
  onOpenGmail,
  onConnectMore,
  onOpenProfile,
  onOpenSettings,
  collapsed = false,
  onToggleCollapse,
}: MagicAuthorSidebarProps) {
  const [driveExpanded, setDriveExpanded] = useState(true)
  const [notesExpanded, setNotesExpanded] = useState(true)

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-64'
      } bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border-r border-zinc-200 dark:border-zinc-800 flex flex-col justify-between shrink-0 transition-all duration-200 select-none h-full`}
    >
      {/* Topo: Logo + Botão de colapsar + Botão "+ Criar ou enviar" */}
      <div className="p-3 space-y-3">
        {/* Header com Logo e Botão Colapsar */}
        <div className="flex items-center justify-between px-1 h-9">
          <div className="flex items-center gap-2 truncate">
            <div className="w-6 h-6 rounded-md flex items-center justify-center text-zinc-900 dark:text-zinc-100 shrink-0">
              <Brain className="w-5 h-5 stroke-[2.2]" />
            </div>
            {!collapsed && (
              <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 tracking-tight truncate">
                Segundo Cérebro
              </span>
            )}
          </div>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title={collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            >
              {collapsed ? (
                <PanelLeft className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Botão Preto "+ Criar ou enviar" com Dropdown Exato da Referência */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              className={`w-full bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-950 text-white font-semibold rounded-xl text-xs h-9 shadow-xs transition-all ${
                collapsed ? 'px-0 justify-center' : 'justify-center gap-1.5'
              }`}
              title="+ Criar ou enviar"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              {!collapsed && <span>Criar ou enviar</span>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side={collapsed ? 'right' : 'bottom'}
            sideOffset={6}
            className="w-56 p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-xl bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200"
          >
            {/* 1. Nova nota (.md) */}
            <DropdownMenuItem
              onClick={onNewBlankNote}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-zinc-500" />
                <span className="font-medium text-zinc-800 dark:text-zinc-200">Nova nota</span>
              </div>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">.md</span>
            </DropdownMenuItem>

            {/* 2. Nova pasta */}
            <DropdownMenuItem
              onClick={onNewFolder}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <FolderPlus className="w-4 h-4 text-zinc-500" />
                <span className="font-medium text-zinc-800 dark:text-zinc-200">Nova pasta</span>
              </div>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1 bg-zinc-100 dark:bg-zinc-800" />

            {/* 3. Upload de arquivos */}
            <DropdownMenuItem
              onClick={onUploadFiles}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <Upload className="w-4 h-4 text-zinc-500" />
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  Upload de arquivos
                </span>
              </div>
            </DropdownMenuItem>

            {/* 4. Upload de Pasta */}
            <DropdownMenuItem
              onClick={onUploadFolder}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <UploadCloud className="w-4 h-4 text-zinc-500" />
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  Upload de Pasta
                </span>
              </div>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1 bg-zinc-100 dark:bg-zinc-800" />

            {/* 5. AI Docs (.docx) - Badge azul com W */}
            <DropdownMenuItem
              onClick={onAiDocs}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded bg-[#2b579a] text-white flex items-center justify-center font-black text-[9px] shadow-2xs">
                  W
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">AI Docs</span>
              </div>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">.docx</span>
            </DropdownMenuItem>

            {/* 6. AI Sheets (.xlsx) - Badge verde com X */}
            <DropdownMenuItem
              onClick={onAiSheets}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded bg-[#217346] text-white flex items-center justify-center font-black text-[9px] shadow-2xs">
                  X
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">AI Sheets</span>
              </div>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">.xlsx</span>
            </DropdownMenuItem>

            {/* 7. AI Slides (.pptx) - Badge laranja com P */}
            <DropdownMenuItem
              onClick={onAiSlides}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded bg-[#d24726] text-white flex items-center justify-center font-black text-[9px] shadow-2xs">
                  P
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">AI Slides</span>
              </div>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">.pptx</span>
            </DropdownMenuItem>

            {/* 8. AI PDF (.pdf) - Badge vermelho com PDF */}
            <DropdownMenuItem
              onClick={onAiPdf}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded bg-[#ea4335] text-white flex items-center justify-center font-black text-[8px] shadow-2xs">
                  PDF
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">AI PDF</span>
              </div>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">.pdf</span>
            </DropdownMenuItem>

            {/* 9. AI Markdown (.md) - Badge roxo com MD */}
            <DropdownMenuItem
              onClick={onAiMarkdown}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-4 rounded bg-[#7c3aed] text-white flex items-center justify-center font-black text-[8px] shadow-2xs">
                  MD
                </span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">AI Markdown</span>
              </div>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">.md</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1 bg-zinc-100 dark:bg-zinc-800" />

            {/* 10. Gmail */}
            <DropdownMenuItem
              onClick={onOpenGmail}
              className="flex items-center justify-between text-xs py-2 px-2.5 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-red-500" />
                <span className="font-medium text-zinc-800 dark:text-zinc-200">Gmail</span>
              </div>
            </DropdownMenuItem>

            {/* 11. + Conectar mais */}
            <DropdownMenuItem
              onClick={onConnectMore}
              className="flex items-center gap-2 text-xs py-2 px-2.5 rounded-lg cursor-pointer text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="font-medium">Conectar mais</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Navegação Topo: Início, Sobre Mim, Mapa de Memória */}
        <nav className="space-y-0.5 pt-1">
          {/* Início */}
          <button
            type="button"
            onClick={() => onSelectView('home')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'home'
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Início"
          >
            <Home className="w-4 h-4 shrink-0 text-zinc-500" />
            {!collapsed && <span>Início</span>}
          </button>

          {/* Sobre Mim */}
          <button
            type="button"
            onClick={() => onSelectView('sobre_mim')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'sobre_mim'
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Sobre Mim"
          >
            <User className="w-4 h-4 shrink-0 text-zinc-500" />
            {!collapsed && <span>Sobre Mim</span>}
          </button>

          {/* Mapa de Memória */}
          <button
            type="button"
            onClick={() => onSelectView('mapa_memoria')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'mapa_memoria'
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Mapa de Memória"
          >
            <GitFork className="w-4 h-4 shrink-0 text-zinc-500 rotate-180" />
            {!collapsed && <span>Mapa de Memória</span>}
          </button>
        </nav>

        {/* Seção "Meu Drive" com ícone de nuvem/drive */}
        <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectView('drive')
              if (!collapsed) setDriveExpanded(!driveExpanded)
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'drive'
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Meu Drive"
          >
            <div className="flex items-center gap-2.5 truncate">
              {/* Ícone triangular característico do Google Drive */}
              <HardDrive className="w-4 h-4 text-zinc-500 shrink-0" />
              {!collapsed && <span className="truncate">Meu Drive</span>}
            </div>
            {!collapsed && (
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                  driveExpanded ? '' : '-rotate-90'
                }`}
              />
            )}
          </button>
        </div>

        {/* Seção "Notas particulares" com árvore de itens como na captura */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              if (!collapsed) setNotesExpanded(!notesExpanded)
            }}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            title="Notas particulares"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Folder className="w-4 h-4 text-zinc-500 shrink-0" />
              {!collapsed && <span className="truncate">Notas particulares</span>}
            </div>
            {!collapsed && (
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                  notesExpanded ? '' : '-rotate-90'
                }`}
              />
            )}
          </button>

          {!collapsed && notesExpanded && (
            <div className="pl-6 space-y-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              <button
                type="button"
                onClick={onNewBlankNote}
                className="w-full text-left py-1.5 px-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 truncate flex items-center gap-2"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">Novo document...</span>
              </button>
              <button
                type="button"
                onClick={onNewBlankNote}
                className="w-full text-left py-1.5 px-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 truncate flex items-center gap-2"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">Novo document...</span>
              </button>
              <button
                type="button"
                onClick={onNewBlankNote}
                className="w-full text-left py-1.5 px-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 truncate flex items-center gap-2"
              >
                <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">Documento de a...</span>
              </button>
            </div>
          )}
        </div>

        {/* Histórico de Projetos... */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => onSelectView('historico')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'historico'
                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Histórico de Projetos..."
          >
            {/* Ícone de livros/pastas como na captura */}
            <span className="w-4 h-4 flex items-center justify-center text-zinc-500 font-bold text-xs">
              📚
            </span>
            {!collapsed && <span className="truncate">Histórico de Projeto...</span>}
          </button>
        </div>

        {/* Gmail */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={onOpenGmail}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            title="Gmail"
          >
            <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
            {!collapsed && <span className="truncate">Gmail</span>}
          </button>
        </div>

        {/* + Conectar mais */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={onConnectMore}
            className="w-full flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100/50 dark:hover:bg-zinc-800/50 transition-colors"
            title="+ Conectar mais"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Conectar mais</span>}
          </button>
        </div>
      </div>

      {/* Rodapé da sidebar: 2 ícones pequenos (Perfil/Avatar + Sparkles/Config) como na captura */}
      <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors"
            title="Perfil do Usuário"
          >
            <CircleUser className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-7 h-7 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors"
            title="Preferências de IA e Cérebro"
          >
            <Sparkles className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
          </button>
        </div>

        {!collapsed && (
          <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium">v2.4</span>
        )}
      </div>
    </aside>
  )
}
