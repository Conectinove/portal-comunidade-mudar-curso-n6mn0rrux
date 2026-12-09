import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  ExternalLink,
  FileDown,
  Gift,
  Globe,
  GraduationCap,
  Keyboard,
  LayoutGrid,
  LayoutTemplate,
  Loader2,
  Mail,
  MessageSquare,
  MessageSquareText,
  Rocket,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import { PortalCard as Surface } from '@/components/design/PortalPrimitives'
import { listPortalCustomPages, type PortalCustomPage } from '@/services/portalCustomPagesService'

interface AdminLinksCentralTabProps {
  onNavigateTab: (tab: string) => void
}

interface CentralEntry {
  key: string
  label: string
  description: string
  icon: React.ReactNode
  /** Aba interna do /comunidade/admin (quando gerenciável aqui mesmo). */
  tab?: string
  /** Rota de destino (quando a página tem link próprio no portal). */
  href?: string
  external?: boolean
}

const GROUPS: { title: string; entries: CentralEntry[] }[] = [
  {
    title: 'Páginas & Portais',
    entries: [
      {
        key: 'custom-pages',
        label: 'Páginas Personalizadas',
        description: 'Criar, editar, publicar e excluir páginas em /paginas/{slug}',
        icon: <Globe className="h-4 w-4 text-violet-600" />,
        tab: 'custom-pages',
      },
      {
        key: 'portais',
        label: 'Hub de Portais',
        description: 'Painel de portais, leads e estatísticas agregadas',
        icon: <LayoutGrid className="h-4 w-4 text-violet-600" />,
        href: '/portais',
      },
      {
        key: 'home-page',
        label: 'Home Page',
        description: 'Gerenciador da home oficial MudarCurso',
        icon: <Rocket className="h-4 w-4 text-violet-600" />,
        tab: 'home-page',
      },
      {
        key: 'landing-pages',
        label: 'Páginas que Vendem',
        description: 'Landing pages de captação e conversão',
        icon: <Rocket className="h-4 w-4 text-pink-500" />,
        tab: 'landing-pages',
      },
      {
        key: 'popups-lead-capture',
        label: 'Popups & Captura de Leads',
        description: 'Popups de exit intent e formulários de lead',
        icon: <LayoutTemplate className="h-4 w-4 text-fuchsia-500" />,
        tab: 'popups-lead-capture',
      },
    ],
  },
  {
    title: 'Aprendizagem',
    entries: [
      {
        key: 'typing-lab',
        label: 'Typing Lab',
        description: 'Laboratório de digitação: trilhas, sessões e rankings',
        icon: <Keyboard className="h-4 w-4 text-violet-600" />,
        href: '/typing-lab',
      },
      {
        key: 'sala-de-aula',
        label: 'Sala de Aula · MagicAuthor',
        description: 'Segundo Cérebro: criar aulas, cursos e laboratórios',
        icon: <GraduationCap className="h-4 w-4 text-pink-500" />,
        href: '/comunidade/sala-de-aula',
      },
      {
        key: 'matriculas',
        label: 'Cursos & Matrículas',
        description: 'Matrículas presenciais, turmas e wizard de nova matrícula',
        icon: <BookOpen className="h-4 w-4 text-violet-600" />,
        tab: 'matriculas',
      },
      {
        key: 'materials',
        label: 'Materiais de Apoio',
        description: 'PDFs e downloads disponíveis para os alunos',
        icon: <FileDown className="h-4 w-4 text-violet-600" />,
        tab: 'materials',
      },
      {
        key: 'quizzes',
        label: 'Simulados & Quizzes',
        description: 'Questões, desafios semanais e agendamento automático',
        icon: <Zap className="h-4 w-4 text-amber-500" />,
        tab: 'quizzes',
      },
      {
        key: 'desafios',
        label: 'Desafios da Comunidade',
        description: 'Trilhas de desafios e recompensas de XP',
        icon: <Trophy className="h-4 w-4 text-amber-500" />,
        tab: 'desafios',
      },
    ],
  },
  {
    title: 'Comunidade',
    entries: [
      {
        key: 'posts',
        label: 'Moderar Posts',
        description: 'Aprovar ou reprovar publicações do feed',
        icon: <MessageSquareText className="h-4 w-4 text-violet-600" />,
        tab: 'posts',
      },
      {
        key: 'community-content',
        label: 'Conteúdo da Comunidade',
        description: 'Gerenciar conteúdo fixado, eventos e destaques',
        icon: <MessageSquare className="h-4 w-4 text-violet-600" />,
        tab: 'community-content',
      },
      {
        key: 'members',
        label: 'Gerenciar Membros',
        description: 'Papéis, permissões e ativação de contas',
        icon: <Users className="h-4 w-4 text-violet-600" />,
        tab: 'members',
      },
      {
        key: 'rewards',
        label: 'Recompensas & Resgates',
        description: 'Catálogo de prêmios e resgates pendentes',
        icon: <Gift className="h-4 w-4 text-violet-600" />,
        tab: 'rewards',
      },
    ],
  },
  {
    title: 'Marketing & Vendas',
    entries: [
      {
        key: 'marketing-seo',
        label: 'Marketing & SEO',
        description: 'Painel 360: SEO, keywords, schema e diagnóstico',
        icon: <Rocket className="h-4 w-4 text-violet-600" />,
        tab: 'marketing-seo',
      },
      {
        key: 'email-marketing',
        label: 'E-mail Marketing',
        description: 'Campanhas, templates e disparos reais',
        icon: <Mail className="h-4 w-4 text-violet-600" />,
        tab: 'email-marketing',
      },
      {
        key: 'crm',
        label: 'CRM & Pipeline',
        description: 'Funil de leads, estágios e acompanhamento',
        icon: <Target className="h-4 w-4 text-emerald-600" />,
        tab: 'crm',
      },
      {
        key: 'checkout',
        label: 'Checkout & Landing Page',
        description: 'Produtos, checkout Asaas e páginas de venda',
        icon: <TrendingUp className="h-4 w-4 text-emerald-600" />,
        tab: 'checkout',
      },
      {
        key: 'relatorio-vendas',
        label: 'Relatório de Vendas',
        description: 'Vendas Asaas, Central e cursos em um relatório',
        icon: <TrendingUp className="h-4 w-4 text-emerald-600" />,
        tab: 'relatorio-vendas',
      },
    ],
  },
  {
    title: 'Integrações & Configurações',
    entries: [
      {
        key: 'goodbarber',
        label: 'GoodBarber (App Mobile)',
        description: 'Configuração, prospects, grupos e push do app',
        icon: <Smartphone className="h-4 w-4 text-violet-600" />,
        href: '/gestao?tab=goodbarber',
      },
      {
        key: 'conectores',
        label: 'Apps Conectados (Conectores)',
        description: 'Google Drive, Gmail, Sheets e mais — por usuário',
        icon: <ExternalLink className="h-4 w-4 text-violet-600" />,
        href: '/perfil?aba=conectores',
      },
      {
        key: 'suri',
        label: 'Suri AI (WhatsApp)',
        description: 'Assistente de WhatsApp, webhooks e auditoria',
        icon: <MessageSquare className="h-4 w-4 text-emerald-600" />,
        tab: 'suri',
      },
      {
        key: 'notificacoes',
        label: 'Notificações & Alertas',
        description: 'Alertas de desempenho e notificações multicanal',
        icon: <Bell className="h-4 w-4 text-purple-600" />,
        tab: 'notificacoes',
      },
      {
        key: 'roles',
        label: 'Perfis & Papéis',
        description: 'Quem pode ver o quê no portal',
        icon: <ShieldCheck className="h-4 w-4 text-violet-600" />,
        tab: 'roles',
      },
      {
        key: 'settings',
        label: 'Configurações do Admin',
        description: 'Preferências gerais do painel administrativo',
        icon: <SlidersHorizontal className="h-4 w-4 text-violet-600" />,
        tab: 'settings',
      },
    ],
  },
]

function CentralEntryButton({
  entry,
  onNavigateTab,
}: {
  entry: CentralEntry
  onNavigateTab: (tab: string) => void
}) {
  const inner = (
    <div className="flex min-h-[44px] w-full min-w-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors group-hover:bg-violet-50 group-focus-visible:bg-violet-50 dark:group-hover:bg-violet-950/30 dark:group-focus-visible:bg-violet-950/30">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100/70 dark:bg-violet-900/40">
          {entry.icon}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-foreground">{entry.label}</span>
          <span className="block truncate text-xs text-muted-foreground">{entry.description}</span>
        </span>
      </div>
      <span className="flex shrink-0 items-center gap-1.5">
        {entry.tab && (
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
            Aba
          </span>
        )}
        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </div>
  )

  if (entry.tab) {
    return (
      <button
        type="button"
        onClick={() => onNavigateTab(entry.tab!)}
        className="group w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        aria-label={`Abrir gerenciamento: ${entry.label}`}
      >
        {inner}
      </button>
    )
  }

  return (
    <Link
      to={entry.href ?? '/'}
      className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      {inner}
    </Link>
  )
}

export default function AdminLinksCentralTab({ onNavigateTab }: AdminLinksCentralTabProps) {
  const [pages, setPages] = useState<PortalCustomPage[]>([])
  const [loadingPages, setLoadingPages] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoadingPages(true)
    listPortalCustomPages()
      .then((result) => {
        if (!cancelled) setPages(result)
      })
      .catch(() => {
        // falha resiliente: a central funciona sem a lista de páginas
      })
      .finally(() => {
        if (!cancelled) setLoadingPages(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const publishedPages = pages.filter((p) => p.status === 'published')
  const draftPages = pages.filter((p) => p.status !== 'published')

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Surface className="flex flex-col justify-between p-4">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Páginas publicadas
          </span>
          <span className="mt-2 text-2xl font-black text-violet-600 dark:text-violet-400">
            {loadingPages ? <Loader2 className="h-5 w-5 animate-spin" /> : publishedPages.length}
          </span>
          <span className="text-[11px] font-bold text-muted-foreground">
            em /paginas/{'{slug}'}
          </span>
        </Surface>
        <Surface className="flex flex-col justify-between p-4">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Rascunhos
          </span>
          <span className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {loadingPages ? <Loader2 className="h-5 w-5 animate-spin" /> : draftPages.length}
          </span>
          <span className="text-[11px] font-bold text-muted-foreground">aguardando publicação</span>
        </Surface>
        <Surface className="flex flex-col justify-between p-4">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Áreas gerenciáveis
          </span>
          <span className="mt-2 text-2xl font-black">
            {GROUPS.reduce((acc, g) => acc + g.entries.length, 0)}
          </span>
          <span className="text-[11px] font-bold text-muted-foreground">nesta central</span>
        </Surface>
        <Surface className="flex flex-col justify-between p-4">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Categorias
          </span>
          <span className="mt-2 text-2xl font-black">{GROUPS.length}</span>
          <span className="text-[11px] font-bold text-muted-foreground">grupos de gestão</span>
        </Surface>
      </div>

      {pages.length > 0 && (
        <Surface className="p-4">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
            <h3 className="text-sm font-black text-foreground">
              Páginas personalizadas (links diretos)
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('custom-pages')}
              className="min-h-[44px] shrink-0 rounded-full px-3 text-xs font-bold text-violet-700 underline-offset-2 hover:underline dark:text-violet-300"
            >
              Gerenciar todas
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {pages.slice(0, 9).map((page) => (
              <Link
                key={page.id}
                to={`/paginas/${page.slug}`}
                className="group flex min-h-[44px] min-w-0 items-center justify-between gap-2 rounded-xl border border-violet-100 px-3 py-2 transition-colors hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-900 dark:hover:bg-violet-950/30"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-foreground">
                    {page.name || page.slug}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    /paginas/{page.slug}
                  </span>
                </span>
                <span
                  className={
                    page.status === 'published'
                      ? 'shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                      : 'shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black uppercase text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'
                  }
                >
                  {page.status === 'published' ? 'Publicada' : 'Rascunho'}
                </span>
              </Link>
            ))}
            {pages.length > 9 && (
              <button
                type="button"
                onClick={() => onNavigateTab('custom-pages')}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-dashed border-violet-200 px-3 py-2 text-xs font-bold text-violet-700 dark:border-violet-800 dark:text-violet-300"
              >
                + {pages.length - 9} páginas na aba Páginas Personalizadas
              </button>
            )}
          </div>
        </Surface>
      )}

      <div className="space-y-5">
        {GROUPS.map((group) => (
          <Surface key={group.title} className="p-4">
            <h3 className="mb-3 text-xs font-black uppercase tracking-wider text-muted-foreground">
              {group.title}
            </h3>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {group.entries.map((entry) => (
                <CentralEntryButton key={entry.key} entry={entry} onNavigateTab={onNavigateTab} />
              ))}
            </div>
          </Surface>
        ))}
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl bg-violet-50/60 px-4 py-3 dark:bg-violet-950/20">
        <Settings className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
        <p className="min-w-0 text-xs font-bold text-violet-800 dark:text-violet-200">
          Tudo que existe no portal em um lugar só: páginas publicadas levam a /paginas/{'{slug}'};
          Typing Lab, Sala de Aula, Portais e GoodBarber têm rota própria; o restante abre na aba
          correspondente deste painel.
        </p>
      </div>
    </div>
  )
}
