import React, { useState } from 'react'
import {
  Compass,
  Users,
  BrainCircuit,
  HardDrive,
  FolderOpen,
  FileCode,
  FileText,
  Clock,
  Mail,
  Plus,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Layers,
  Settings,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface MagicAuthorSidebarProps {
  activeView: 'home' | 'turmas' | 'mapa' | 'drive' | 'historico'
  onSelectView: (view: 'home' | 'turmas' | 'mapa' | 'drive' | 'historico') => void
  onNewLessonClick?: () => void
  onOpenConnectorsModal?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}

export function MagicAuthorSidebar({
  activeView,
  onSelectView,
  onNewLessonClick,
  onOpenConnectorsModal,
  collapsed = false,
  onToggleCollapse,
}: MagicAuthorSidebarProps) {
  const [driveExpanded, setDriveExpanded] = useState(true)

  const navItems = [
    { id: 'home', label: 'Início', icon: Compass },
    { id: 'turmas', label: 'Minhas Turmas', icon: Users, badge: 'Sobre Mim' },
    { id: 'mapa', label: 'Mapa de Conteúdos', icon: BrainCircuit, badge: 'Memória' },
  ] as const

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-64'
      } bg-[#0b0717] text-slate-300 border-r border-violet-950/60 flex flex-col justify-between shrink-0 transition-all duration-300 select-none`}
    >
      {/* Topo com Título e Botão Criar */}
      <div className="p-3 space-y-4">
        {/* Brand / Topo estilo Genspark "Segundo Cérebro" */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center font-black text-xs shadow-md shrink-0">
              ⚡
            </div>
            {!collapsed && (
              <span className="font-black text-sm text-white tracking-tight truncate">
                Segundo Cérebro
              </span>
            )}
          </div>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1 text-slate-400 hover:text-white rounded-md hover:bg-white/5 hidden md:block"
              title="Colapsar barra lateral"
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Botão Principal "+ Criar ou enviar" da primeira captura */}
        <Button
          type="button"
          onClick={onNewLessonClick}
          className={`w-full bg-white hover:bg-slate-100 text-slate-900 font-black rounded-xl text-xs py-2 shadow-sm transition-all ${
            collapsed ? 'px-0 justify-center' : 'justify-center gap-1.5'
          }`}
          title="Criar nova aula ou enviar arquivo"
        >
          <Plus className="w-4 h-4" />
          {!collapsed && <span>Criar ou enviar</span>}
        </Button>

        {/* Navegação Principal */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white/10 text-white shadow-2xs'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title={item.label}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-400' : 'text-slate-400'}`}
                />
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
              </button>
            )
          })}
        </nav>

        {/* Seção "Meu Drive" com árvore de arquivos / pastas da captura */}
        <div className="pt-2 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectView('drive')
              if (!collapsed) setDriveExpanded(!driveExpanded)
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
              activeView === 'drive'
                ? 'bg-white/10 text-white'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
            title="Meus Materiais e Drive"
          >
            <div className="flex items-center gap-2.5 truncate">
              <HardDrive className="w-4 h-4 text-violet-400 shrink-0" />
              {!collapsed && <span className="truncate">Meu Drive</span>}
            </div>
            {!collapsed && (
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                  driveExpanded ? '' : '-rotate-90'
                }`}
              />
            )}
          </button>

          {!collapsed && driveExpanded && (
            <div className="pl-6 pr-1 space-y-0.5 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={() => onSelectView('drive')}
                className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-white/5 hover:text-slate-200 truncate flex items-center gap-2"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">Notas particulares</span>
              </button>
              <button
                type="button"
                onClick={onNewLessonClick}
                className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-white/5 hover:text-slate-200 truncate flex items-center gap-2"
              >
                <FileCode className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="truncate">Novo documento...</span>
              </button>
              <button
                type="button"
                onClick={onNewLessonClick}
                className="w-full text-left py-1.5 px-2 rounded-lg hover:bg-white/5 hover:text-slate-200 truncate flex items-center gap-2"
              >
                <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="truncate">Documento de aula...</span>
              </button>
            </div>
          )}
        </div>

        {/* Histórico de Projetos */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSelectView('historico')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
              activeView === 'historico'
                ? 'bg-white/10 text-white'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
            title="Histórico de Projetos"
          >
            <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
            {!collapsed && <span className="truncate">Histórico de Projetos...</span>}
          </button>
        </div>
      </div>

      {/* Rodapé da Sidebar: Gmail Conectado + Conectar mais */}
      <div className="p-3 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={onOpenConnectorsModal}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <Mail className="w-4 h-4 text-red-400 shrink-0" />
          {!collapsed && <span className="truncate">Gmail Integrado</span>}
        </button>

        <button
          type="button"
          onClick={onOpenConnectorsModal}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold text-violet-400 hover:text-violet-300 hover:bg-violet-950/40 transition-all"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>Conectar mais contas</span>}
        </button>
      </div>
    </aside>
  )
}
