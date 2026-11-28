import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Keyboard,
  GraduationCap,
  Trophy,
  Activity,
  Sliders,
  FileText,
  Users,
  BarChart3,
  Shield,
  BookOpen,
  FolderOpen,
  Palette as PaletteIcon,
  PenLine,
  Sparkles,
  Flame,
  Layers,
  ChevronLeft,
  ChevronRight,
  Menu,
  Clock,
  Compass,
  Type,
} from 'lucide-react'
import { Award } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QUICK_START_LESSONS } from '@/components/typing/labQuickStartContent'
import { listQuickStartProgress } from '@/services/labQuickStartProgress'
import pb from '@/lib/pocketbase/client'
import type { QuickStartLesson } from '@/components/typing/labQuickStartContent'

export interface LabSidebarProps {
  isProfessor: boolean
  isAdminMaster: boolean
  activeTab?: string
  onTabChange?: (tab: string) => void
  onOpenAdvancedEdit?: () => void
  onOpenAiStudio?: () => void
  onOpenProgressReport?: () => void
  onOpenConfig?: () => void
  className?: string
  defaultCollapsed?: boolean
}

interface SidebarItem {
  id: string
  label: string
  icon: React.ElementType
  href?: string
  tabKey?: string
  badge?: string
}

export const LabSidebar: React.FC<LabSidebarProps> = ({
  isProfessor,
  isAdminMaster,
  activeTab = 'praticar',
  onTabChange,
  onOpenAdvancedEdit,
  onOpenAiStudio,
  onOpenProgressReport,
  onOpenConfig,
  className = '',
  defaultCollapsed = false,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('typing_lab_sidebar_collapsed')
      if (saved !== null) return saved === 'true'
    } catch {
      /* ignore */
    }
    return defaultCollapsed
  })

  const location = useLocation()
  const currentPath = location.pathname

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('typing_lab_sidebar_collapsed', String(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  // Rótulos EXATOS pedidos pelo usuário:
  // Grupo 1 — PRATICAR DIGITAÇÃO:
  // Modo Corrida · Praticar Digitação · Curso 30 Dias · Textos & Exercícios · Modo Corrida (60s) · Meu Desempenho · Ranking de WPM · Tutor IA · Config. Teclado.
  // Progresso real do bloco "Início Rápido" (por usuário), para o badge 0/4.
  const [quickStartDone, setQuickStartDone] = useState(0)
  const totalQuickStartLessons = QUICK_START_LESSONS.length

  useEffect(() => {
    let active = true
    const loadProgress = async () => {
      try {
        const records = await listQuickStartProgress(pb.authStore.record?.id)
        if (!active) return
        const done = new Set(records.filter((r) => r.completed).map((r) => r.lesson_id))
        setQuickStartDone(
          QUICK_START_LESSONS.filter((l: QuickStartLesson) => done.has(l.id)).length,
        )
      } catch {
        /* silencioso: sidebar não deve falhar por causa do progresso */
      }
    }
    loadProgress()
    const onVisible = () => {
      if (document.visibilityState === 'visible') loadProgress()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [location.pathname])

  const grupo1Items: SidebarItem[] = [
    {
      id: 'praticar',
      label: 'Praticar Digitação',
      icon: Keyboard,
      tabKey: 'praticar',
      href: '/typing-lab',
    },
    {
      id: 'inicio-rapido',
      label: `Início Rápido`,
      icon: Compass,
      tabKey: 'inicio_rapido',
      href: '/typing-lab/inicio-rapido',
      badge: `${quickStartDone}/${totalQuickStartLessons}`,
    },
    {
      id: 'modo-corrida',
      label: 'Modo Corrida',
      icon: Trophy,
      tabKey: 'corrida',
      href: '/typing-lab',
    },
    {
      id: 'nivelamento',
      label: 'Nivelamento (3 Trilhas)',
      icon: Compass,
      tabKey: 'nivelamento',
      href: '/typing-lab',
      badge: 'Trilhas',
    },
    {
      id: 'curso-30-dias',
      label: 'Curso 30 Dias',
      icon: GraduationCap,
      tabKey: 'curso',
      href: '/typing-lab',
    },
    {
      id: 'textos-exercicios',
      label: 'Textos & Exercícios',
      icon: FileText,
      href: '/typing-lab/textos-exercicios',
    },

    {
      id: 'modo-corrida-60s',
      label: 'Modo Corrida (60s)',
      icon: Clock,
      tabKey: 'corrida',
      href: '/typing-lab',
    },
    {
      id: 'meu-desempenho',
      label: 'Meu Desempenho',
      icon: Activity,
      tabKey: 'progresso',
      href: '/typing-lab',
    },
    {
      id: 'ranking-wpm',
      label: 'Ranking de WPM',
      icon: Trophy,
      href: '/comunidade/ranking',
    },
    {
      id: 'tutor-ia',
      label: 'Tutor IA',
      icon: Sparkles,
      href: '/typing-lab/tutor-ia',
      badge: 'IA',
    },
    {
      id: 'config-teclado',
      label: 'Config. Teclado',
      icon: Sliders,
      tabKey: 'teclado',
      href: '/typing-lab',
    },
  ]

  const gestaoTextosItem: SidebarItem = {
    id: 'gestao-textos',
    label: 'Gestão de Textos',
    icon: Type,
    tabKey: 'gestao_textos',
    href: '/typing-lab',
  }

  // Editor Avançado (rota própria) — mesmo gate de Gestão de Textos: Prof/Admin Master
  const editorAvancadoItem: SidebarItem = {
    id: 'editor-avancado',
    label: 'Editor Avançado',
    icon: PenLine,
    href: '/typing-lab/editor-avancado',
    badge: 'v2.0',
  }

  // Grupo 2 — PEDAGÓGICO:
  // Avaliações & Provas · Turmas & Alunos · Ranking Geral · Dashboard Professor · Correções de Erros · Relatórios Escolares · Editor de Aulas.
  const grupo2Items: SidebarItem[] = [
    {
      id: 'avaliacoes-provas',
      label: 'Avaliações & Provas',
      icon: FileText,
      href: '/typing-lab/avaliacoes-provas',
    },
    {
      id: 'turmas-alunos',
      label: 'Turmas & Alunos',
      icon: Users,
      href: '/typing-lab/turmas-alunos',
    },
    {
      id: 'ranking-geral',
      label: 'Ranking Geral',
      icon: Trophy,
      href: '/typing-lab/ranking-geral',
    },
    {
      id: 'dashboard-professor',
      label: 'Dashboard Professor',
      icon: BarChart3,
      href: '/typing-lab/dashboard-professor',
    },
    {
      id: 'correcoes-erros',
      label: 'Correções de Erros',
      icon: Shield,
      href: '/typing-lab/correcoes-erros',
    },
    {
      id: 'relatorios-escolares',
      label: 'Relatórios Escolares',
      icon: FileText,
      href: '/typing-lab/relatorios-escolares',
    },
    {
      id: 'editor-aulas-pedagogico',
      label: 'Editor de Aulas',
      icon: BookOpen,
      href: '/typing-lab/editor-aulas',
    },
  ]

  // Grupo 3 — ADMIN MASTER:
  // Dashboard Admin · Textos Oficiais · Editor de Aulas · Biblioteca de Arquivos · Atalhos de Teclado · Personalização & Tema · Configurações Globais · Perfil do Coordenador · Manifesto & Movimento · Conteúdos da Escola · Exportação de Dados.
  const grupo3Items: SidebarItem[] = [
    {
      id: 'dashboard-admin',
      label: 'Dashboard Admin',
      icon: BarChart3,
      href: '/typing-lab/dashboard-admin',
    },
    {
      id: 'textos-oficiais',
      label: 'Textos Oficiais',
      icon: BookOpen,
      href: '/typing-lab/textos-oficiais',
    },
    {
      id: 'editor-aulas-admin',
      label: 'Editor de Aulas',
      icon: BookOpen,
      href: '/typing-lab/editor-aulas',
    },
    {
      id: 'canvas-artes',
      label: 'Canva — Artes Avançadas',
      icon: PaletteIcon,
      href: '/typing-lab/canvas-artes',
    },
    {
      id: 'biblioteca-arquivos',
      label: 'Biblioteca de Arquivos',
      icon: FolderOpen,
      href: '/typing-lab/biblioteca-arquivos',
    },
    {
      id: 'atalhos-teclado',
      label: 'Atalhos de Teclado',
      icon: Keyboard,
      href: '/typing-lab/atalhos-teclado',
    },
    {
      id: 'personalizacao-tema',
      label: 'Personalização & Tema',
      icon: Sliders,
      href: '/typing-lab/personalizacao-tema',
    },
    {
      id: 'configuracoes-globais',
      label: 'Configurações Globais',
      icon: Sliders,
      href: '/typing-lab/configuracoes-globais',
    },
    {
      id: 'perfil-coordenador',
      label: 'Perfil do Coordenador',
      icon: Shield,
      href: '/typing-lab/perfil-coordenador',
    },
    {
      id: 'manifesto-movimento',
      label: 'Manifesto & Movimento',
      icon: Flame,
      href: '/typing-lab/manifesto-movimento',
    },
    {
      id: 'conteudos-escola',
      label: 'Conteúdos da Escola',
      icon: Layers,
      href: '/typing-lab/conteudos-escola',
    },
    {
      id: 'exportacao-dados',
      label: 'Exportação de Dados',
      icon: FileText,
      href: '/typing-lab/exportacao-dados',
    },
  ]

  const isPedagogicoVisible = isProfessor || isAdminMaster
  const isAdminMasterVisible = isAdminMaster
  // Item "Gestão de Textos" (aba interna da /typing-lab) só para quem pode gerenciar conteúdo
  const grupo1ItemsFinal: SidebarItem[] = [
    ...grupo1Items,
    ...(isProfessor || isAdminMaster ? [gestaoTextosItem, editorAvancadoItem] : []),
  ]

  const renderItem = (item: SidebarItem) => {
    const Icon = item.icon
    const isTabActive = item.tabKey && currentPath === '/typing-lab' && activeTab === item.tabKey
    const isPathActive = item.href && item.href !== '/typing-lab' && currentPath === item.href
    const isActive = isTabActive || isPathActive

    const handleClick = (e: React.MouseEvent) => {
      if (item.id === 'meu-desempenho' && onOpenProgressReport) {
        e.preventDefault()
        onOpenProgressReport()
        return
      }
      if (item.tabKey && onTabChange && currentPath === '/typing-lab') {
        e.preventDefault()
        onTabChange(item.tabKey)
      }
    }

    const content = (
      <div
        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
          isActive
            ? 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-200'
            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
        } ${collapsed ? 'justify-center px-2' : ''}`}
        title={collapsed ? item.label : undefined}
      >
        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-600' : 'text-neutral-500'}`} />
        {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
        {!collapsed && item.badge && (
          <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-violet-600 text-white">
            {item.badge}
          </span>
        )}
      </div>
    )

    if (item.href) {
      return (
        <Link key={item.id} to={item.href} onClick={handleClick} className="block">
          {content}
        </Link>
      )
    }

    return (
      <button key={item.id} type="button" onClick={handleClick} className="w-full text-left">
        {content}
      </button>
    )
  }

  return (
    <aside
      className={`border-r border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 backdrop-blur-sm flex flex-col shrink-0 transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      } ${className}`}
    >
      {/* Topo da Sidebar: Rótulo "Laboratório CtLabs" + "Toggle Sidebar" */}
      <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center font-black text-xs shadow-2xs shrink-0">
              CT
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-black text-neutral-900 dark:text-white tracking-tight truncate">
                Laboratório CtLabs
              </h3>
              <p className="text-[10px] text-neutral-400 truncate">Portal MudarCurso</p>
            </div>
          </div>
        )}

        {collapsed && (
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center font-black text-xs shadow-2xs mx-auto">
            CT
          </span>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          className="h-8 w-8 p-0 text-neutral-500 hover:text-violet-600 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0"
          title={
            collapsed ? 'Expandir Sidebar (Toggle Sidebar)' : 'Colapsar Sidebar (Toggle Sidebar)'
          }
          aria-label="Toggle Sidebar"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </Button>
      </div>

      {/* Corpo com scroll dos 3 grupos */}
      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {/* GRUPO 1 — PRATICAR DIGITAÇÃO */}
        <div className="space-y-1">
          {!collapsed && (
            <h4 className="text-[10px] font-black uppercase tracking-wider text-neutral-400 px-3 py-1">
              Praticar Digitação
            </h4>
          )}
          {grupo1ItemsFinal.map(renderItem)}
        </div>

        {/* GRUPO 2 — PEDAGÓGICO */}
        {isPedagogicoVisible && (
          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
            {!collapsed && (
              <h4 className="text-[10px] font-black uppercase tracking-wider text-neutral-400 px-3 py-1 flex items-center justify-between">
                <span>PEDAGÓGICO</span>
                <span className="text-[9px] font-bold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 px-1.5 py-0.2 rounded">
                  Prof / Master
                </span>
              </h4>
            )}
            {grupo2Items.map(renderItem)}
          </div>
        )}

        {/* GRUPO 3 — ADMIN MASTER */}
        {isAdminMasterVisible && (
          <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
            {!collapsed && (
              <h4 className="text-[10px] font-black uppercase tracking-wider text-neutral-400 px-3 py-1 flex items-center justify-between">
                <span>ADMIN MASTER</span>
                <span className="text-[9px] font-bold text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/50 px-1.5 py-0.2 rounded">
                  Master
                </span>
              </h4>
            )}

            {/* Acesso rápido ao Studio de IA Avançada (restrito a admin_master) */}
            {isAdminMasterVisible && !collapsed && (
              <button
                type="button"
                onClick={onOpenAiStudio}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-500 shadow-xs hover:opacity-95 transition mb-1"
                title="Abrir Studio de IA Avançada"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                <span>Studio IA Master</span>
              </button>
            )}

            {/* Acesso rápido ao modal de Edição Avançada se fornecido */}
            {onOpenAdvancedEdit && !collapsed && (
              <button
                type="button"
                onClick={onOpenAdvancedEdit}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black text-violet-700 dark:text-violet-300 bg-gradient-to-r from-violet-50 to-pink-50 dark:from-violet-950/40 dark:to-pink-950/40 border border-violet-200 dark:border-violet-900/50 hover:from-violet-100 hover:to-pink-100 transition mb-1"
                title="Abrir Painel Edição Avançada Master"
              >
                <Sliders className="w-3.5 h-3.5 text-violet-600" />
                <span>Edição Avançada Master</span>
              </button>
            )}

            {grupo3Items.map(renderItem)}
          </div>
        )}
      </div>

      {/* Rodapé da Sidebar */}
      {!collapsed && (
        <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/60 text-[10px] text-neutral-400 shrink-0 flex items-center justify-between">
          <span className="font-semibold truncate">CtLabs v0.0.394</span>
          <span className="font-mono text-neutral-500">19 telas</span>
        </div>
      )}
    </aside>
  )
}
