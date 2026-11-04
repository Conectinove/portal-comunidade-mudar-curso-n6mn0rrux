import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  BarChart3,
  TrendingUp,
  Layers,
  Award,
  BookOpen,
  PieChart,
  Compass,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface DashboardNavItem {
  id: string
  label: string
  icon: any
  adminOnly?: boolean
  badge?: string
}

interface DashboardSectionNavigatorProps {
  isAdminMaster?: boolean
}

export const DASHBOARD_SECTIONS: DashboardNavItem[] = [
  {
    id: 'resumo',
    label: 'Resumo & Ação',
    icon: Compass,
  },
  {
    id: 'anuncios-admin',
    label: 'Anúncios & Conversão',
    icon: Layers,
    adminOnly: true,
    badge: 'PRO',
  },
  {
    id: 'desempenho',
    label: 'Desempenho & Aulas',
    icon: BarChart3,
  },
  {
    id: 'engajamento',
    label: 'Engajamento & XP',
    icon: TrendingUp,
  },
  {
    id: 'relatorios',
    label: 'Relatórios & Metas',
    icon: PieChart,
  },
]

export const DashboardSectionNavigator: React.FC<DashboardSectionNavigatorProps> = ({
  isAdminMaster = false,
}) => {
  const [activeSection, setActiveSection] = useState<string>('resumo')

  const visibleItems = DASHBOARD_SECTIONS.filter((item) => {
    if (item.adminOnly && !isAdminMaster) return false
    return true
  })

  // Detecta rolagem para destacar aba ativa
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 180
      for (let i = visibleItems.length - 1; i >= 0; i--) {
        const item = visibleItems[i]
        const el = document.getElementById(item.id)
        if (el) {
          const top = el.offsetTop
          if (scrollPos >= top) {
            setActiveSection(item.id)
            break
          }
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [visibleItems])

  const scrollToSection = (id: string) => {
    setActiveSection(id)
    const el = document.getElementById(id)
    if (el) {
      const yOffset = -90 // margem do header fixo
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  return (
    <div className="sticky top-16 z-20 mb-3 rounded-2xl border border-violet-100/90 bg-white/90 p-1.5 backdrop-blur-md shadow-xs dark:border-violet-900/40 dark:bg-card/90">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const isActive = activeSection === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all',
                isActive
                  ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-violet-950/40',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[9px] font-black',
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
