import { type ReactNode } from 'react'
import {
  Settings,
  Palette,
  Bell,
  Lock,
  ShieldCheck,
  History,
  Plug,
  LayoutGrid,
  Star,
  Database,
  BarChart3,
  Award,
  BookOpen,
  Menu,
  Smartphone,
  Medal,
  ChevronRight,
  Save,
  Lock as LockIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { PortaisSectionId } from '@/services/portaisSettingsService'

export interface PlatformSectionDef {
  id: PortaisSectionId
  title: string
  subtitle: string
  icon: ReactNode
  badge?: { label: string; tone: 'active' | 'mine' }
  highlighted?: boolean
}

const ICON_CIRCLE =
  'grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300'

export const PLATFORM_SECTIONS: PlatformSectionDef[] = [
  {
    id: 'geral',
    title: 'Geral',
    subtitle: 'Nome, logo, contato',
    icon: <Settings className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'aparencia',
    title: 'Aparência',
    subtitle: 'Cores, tema, branding',
    icon: <Palette className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'notificacoes',
    title: 'Notificações',
    subtitle: 'Email, push, SMS',
    icon: <Bell className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'permissoes',
    title: 'Permissões',
    subtitle: 'Papéis e acessos',
    icon: <Lock className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'seguranca',
    title: 'Segurança',
    subtitle: 'Autenticação e logs',
    icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'auditoria',
    title: 'Auditoria de Configurações',
    subtitle: 'Histórico de alterações (de → para)',
    icon: <History className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'integracoes',
    title: 'Integrações',
    subtitle: 'APIs e webhooks',
    icon: <Plug className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'categorias',
    title: 'Categorias',
    subtitle: 'Gerenciar categorias',
    icon: <LayoutGrid className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'planos',
    title: 'Planos',
    subtitle: 'Preços e benefícios',
    icon: <Star className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'cadastros',
    title: 'Cadastros',
    subtitle: 'Solicitações de cadastro',
    icon: <Database className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'analytics',
    title: 'Analytics Premium',
    subtitle: 'Relatórios avançados',
    icon: <BarChart3 className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'gamificacao',
    title: 'Gamificação',
    subtitle: 'Pontos e rankings',
    icon: <Award className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'conteudo',
    title: 'Conteúdo',
    subtitle: 'Dicas, FAQ, páginas',
    icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'navegacao',
    title: 'Editor de Navegação',
    subtitle: 'Menus, gaveta e abas mobile',
    icon: <Menu className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'app_premium',
    title: 'App Premium',
    subtitle: 'PWA e app da plataforma',
    icon: <Smartphone className="h-5 w-5" aria-hidden="true" />,
    badge: { label: 'Ativo', tone: 'active' },
    highlighted: true,
  },
  {
    id: 'licenciado',
    title: 'Painel Consolidado do Licenciado',
    subtitle: 'Visão única de saúde da praça, domínios, leads de franquia, repasses e metas',
    icon: <Medal className="h-5 w-5" aria-hidden="true" />,
    badge: { label: 'Meu Painel', tone: 'mine' },
    highlighted: true,
  },
]

interface PlatformSettingsGridProps {
  canEditSection: (section: PortaisSectionId) => boolean
  onOpenSection: (section: PortaisSectionId) => void
  onSaveAll: () => void
  saving: boolean
  savingLabel: string
}

export function PlatformSettingsGrid({
  canEditSection,
  onOpenSection,
  onSaveAll,
  saving,
  savingLabel,
}: PlatformSettingsGridProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Cabeçalho */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Configurações da Plataforma
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Personalização completa da plataforma MUDAR
          </p>
        </div>
        <Button
          type="button"
          onClick={onSaveAll}
          disabled={saving}
          className="min-h-[44px] gap-2 rounded-xl bg-violet-600 px-5 font-bold text-white hover:bg-violet-700"
          aria-label="Salvar Alterações"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? savingLabel : 'Salvar Alterações'}
        </Button>
      </header>

      {/* Grade de seções */}
      <div
        role="list"
        aria-label="Seções de configuração"
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {PLATFORM_SECTIONS.map((section) => {
          const allowed = canEditSection(section.id)
          return (
            <button
              key={section.id}
              type="button"
              role="listitem"
              onClick={() => onOpenSection(section.id)}
              aria-label={`${section.title} — ${section.subtitle}${allowed ? '' : ' (sem permissão)'}`}
              className={cn(
                'group flex min-h-[88px] w-full items-center gap-4 rounded-2xl border bg-card px-5 py-4 text-left shadow-xs transition-all',
                'min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2',
                'motion-safe:active:scale-[0.99] motion-safe:transition-transform',
                allowed
                  ? 'cursor-pointer border-border/70 hover:border-violet-300 hover:bg-violet-50/40 dark:hover:border-violet-800 dark:hover:bg-violet-950/20'
                  : 'cursor-not-allowed border-border/40 opacity-70',
                section.highlighted &&
                  allowed &&
                  'border-violet-300 bg-violet-50/60 dark:border-violet-800 dark:bg-violet-950/25',
              )}
            >
              <span className={cn(ICON_CIRCLE, !allowed && 'grayscale opacity-60')}>
                {section.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-bold text-foreground sm:text-base">
                    {section.title}
                  </span>
                  {allowed && section.badge && (
                    <Badge
                      variant="secondary"
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                        section.badge.tone === 'active'
                          ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-200'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
                      )}
                    >
                      {section.badge.label}
                    </Badge>
                  )}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground sm:text-sm">
                  {section.subtitle}
                </span>
              </span>
              {allowed ? (
                <ChevronRight
                  className="h-5 w-5 shrink-0 text-muted-foreground transition-colors group-hover:text-violet-600"
                  aria-hidden="true"
                />
              ) : (
                <span className="flex shrink-0 flex-col items-center gap-0.5" aria-hidden="true">
                  <LockIcon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Sem permissão
                  </span>
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Rodapé */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
        <p className="text-sm text-muted-foreground">
          Deseja configurar diretamente os dados básicos?
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenSection('geral')}
          className="min-h-[44px] rounded-xl border-violet-200 px-4 font-semibold text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/30"
        >
          Abrir configurações gerais
        </Button>
      </footer>
    </div>
  )
}
