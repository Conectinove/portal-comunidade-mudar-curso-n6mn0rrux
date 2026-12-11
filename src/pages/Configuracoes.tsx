import { useEffect, useMemo, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import {
  Palette,
  FileBarChart,
  Blocks,
  ChevronRight,
  MessageCircle,
  GraduationCap,
  Wallet,
  BellRing,
  Search,
  Globe,
  Scale,
  SlidersHorizontal,
  Github,
  Plug,
  KeyRound,
  Lock,
  Settings2,
  ShieldCheck,
  Wand2,
  ArrowLeft,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

import {
  WhatsappAdminPanel,
  WhatsappStudentsPanel,
  WhatsappWithdrawalsPanel,
  PersonalNotificationsPanel,
} from '@/components/admin/ConfiguracoesNotificationsPanels'
import { SeoPanel } from '@/components/admin/ConfiguracoesSeoPanel'
import { ComingSoonPanel } from '@/components/admin/ConfiguracoesShared'
import { AdvancedIntegrationsSection } from '@/components/community/AdvancedIntegrationsSection'
import { IntegracoesSection } from '@/components/admin/IntegracoesSection'
import { FerramentasMcpPanel } from '@/components/community/FerramentasMcpPanel'
import {
  getAdminSection,
  saveAdminSection,
  type AdminSectionState,
} from '@/lib/adminSettingsClient'
import pb from '@/lib/pocketbase/client'
import { EdicaoAvancadaPortalModal } from '@/components/admin/EdicaoAvancadaPortalModal'
import {
  AparenciaPanel,
  BoletimPanel,
  ModulosPanel,
} from '@/components/admin/ConfiguracoesCorePanels'
import {
  PedagogicoPanel,
  CarreirasPanel,
} from '@/components/admin/ConfiguracoesPedagogicoCarreirasPanels'
import {
  CompliancePanel,
  AvancadoPanel,
} from '@/components/admin/ConfiguracoesComplianceAvancadoPanels'

/* ============================== Navegação ============================== */

type SectionId =
  | 'aparencia'
  | 'boletim'
  | 'modulos'
  | 'whatsapp'
  | 'alunos'
  | 'saques'
  | 'pessoais'
  | 'pedagogico'
  | 'carreiras'
  | 'integracoes'
  | 'seo'
  | 'compliance'
  | 'avancado'
  | 'github'

interface SectionDef {
  id: SectionId
  label: string
  icon: typeof Palette
  description: string
}

// 11 seções do menu (Notificações & WhatsApp desdobra em 3 subabas de conteúdo).
const SECTIONS: SectionDef[] = [
  {
    id: 'aparencia',
    label: 'Aparência',
    icon: Palette,
    description: 'Tema visual, cores e identidade do portal.',
  },
  {
    id: 'boletim',
    label: 'Boletim Automático',
    icon: FileBarChart,
    description: 'Boletins e resumos automáticos enviados aos alunos.',
  },
  {
    id: 'modulos',
    label: 'Módulos',
    icon: Blocks,
    description: 'Ativação e organização dos módulos do portal.',
  },
  {
    id: 'whatsapp',
    label: 'Notificações & WhatsApp',
    icon: MessageCircle,
    description: 'Disparos transacionais via WhatsApp para alunos, afiliados e administradores.',
  },
  {
    id: 'alunos',
    label: 'Notificações para Alunos',
    icon: GraduationCap,
    description: 'Eventos que avisam o aluno no WhatsApp durante a jornada do curso.',
  },
  {
    id: 'saques',
    label: 'Notificações de Saque (Afiliados)',
    icon: Wallet,
    description:
      'Eventos da carteira de comissões do afiliado — solicitado, aprovado, pago e falhou.',
  },
  {
    id: 'pessoais',
    label: 'Preferências pessoais',
    icon: BellRing,
    description: 'Canais, categorias, frequência e modo silencioso das suas notificações.',
  },
  {
    id: 'pedagogico',
    label: 'Pedagógico',
    icon: GraduationCap,
    description: 'Preferências pedagógicas: chamada, presença e avaliação.',
  },
  {
    id: 'carreiras',
    label: 'Carreiras & Vagas',
    icon: Wallet,
    description: 'Vagas, carreiras e oportunidades publicadas no portal.',
  },
  {
    id: 'integracoes',
    label: 'Integrações',
    icon: Plug,
    description: 'Conexões do portal: Asaas, Suri AI, CRM e plataformas de anúncios.',
  },
  {
    id: 'seo',
    label: 'SEO',
    icon: Search,
    description: 'Domínio, identidade, indexação e ferramentas de conversão do portal.',
  },
  {
    id: 'compliance',
    label: 'Compliance',
    icon: Scale,
    description: 'Termos, privacidade e conformidade legal do portal.',
  },
  {
    id: 'avancado',
    label: 'Avançado',
    icon: SlidersHorizontal,
    description: 'Opções avançadas e experimentais do portal.',
  },
  {
    id: 'github',
    label: 'GitHub',
    icon: Github,
    description: 'Integração com repositórios e versionamento de conteúdo.',
  },
]

const PLACEHOLDER_IDS: SectionId[] = ['github']

/** IDs do menu cujo conteúdo são os subpainéis de notificação. */
const NOTIF_IDS: SectionId[] = ['whatsapp', 'alunos', 'saques', 'pessoais']

export default function Configuracoes() {
  const location = useLocation()
  const [active, setActive] = useState<SectionId>('whatsapp')
  const [accessOk, setAccessOk] = useState<boolean | null>(null)
  const [isMaster, setIsMaster] = useState(false)
  const [advancedPortalOpen, setAdvancedPortalOpen] = useState(false)

  // deep-link ?section=whatsapp
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const s = params.get('section') as SectionId | null
    if (s && SECTIONS.some((sec) => sec.id === s)) setActive(s)
  }, [location.search])

  // acesso: admin/master (o Layout já restringe a rota; dupla checagem barata)
  useEffect(() => {
    try {
      const rec = pb.authStore.record
      const role = String((rec as Record<string, unknown>)?.role || '')
      setIsMaster(role === 'admin_master')
      setAccessOk(role === 'admin_master' || role === 'admin')
    } catch {
      setAccessOk(false)
    }
  }, [])

  if (accessOk === null) {
    return <SkeletonCardRows rows={3} />
  }

  if (!accessOk) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 pb-16 md:p-6">
        <EmptyState
          icon={<Lock className="h-10 w-10 text-amber-500" />}
          title="Acesso restrito"
          description="Esta central de configurações é exclusiva para administradores do portal. Se você acredita que deveria ter acesso, fale com o Admin Master da sua equipe."
          action={
            <Button asChild variant="outline" className="min-h-[44px]">
              <Link to="/comunidade">
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para a comunidade
              </Link>
            </Button>
          }
          className="min-h-[50vh] justify-center"
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 p-4 pb-16 md:p-6">
      {/* Header da página */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-md">
            <Settings2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Configurações</h1>
            <p className="text-xs text-muted-foreground">
              Central administrativa do portal — aparência, notificações, SEO e integrações.
            </p>
          </div>
        </div>
        {isMaster && (
          <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-[10px] font-extrabold text-white">
            Admin Master
          </Badge>
        )}
      </div>

      {/* Edição Avançada do Portal — Admin Master */}
      {isMaster && (
        <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-600/5 via-purple-600/5 to-pink-600/5 p-5 dark:border-violet-900/50">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-pink-600 text-white shadow-sm">
                <Wand2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="flex items-center gap-2 text-sm font-black text-foreground">
                  Edição Avançada do Portal
                  <Badge className="bg-violet-100 text-[10px] font-extrabold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    Admin Master
                  </Badge>
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Personalização global de aparência, identidade oficial, estúdio de logos,
                  navegação, fórum e materiais impressos.
                </p>
              </div>
            </div>
            <Button
              onClick={() => setAdvancedPortalOpen(true)}
              className="min-h-[44px] shrink-0 bg-gradient-to-r from-violet-600 to-pink-600 text-xs font-extrabold text-white shadow-sm"
            >
              <Wand2 className="mr-2 h-4 w-4" /> Abrir Editor Avançado
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Menu lateral */}
        <aside className="lg:w-64 lg:shrink-0">
          <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-violet-100 bg-card p-2 dark:border-violet-900/50 lg:flex-col lg:overflow-visible">
            {SECTIONS.map((s) => {
              const Icon = s.icon
              const isActive = active === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActive(s.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition',
                    isActive
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm'
                      : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-violet-950/30',
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', isActive ? 'text-white' : 'text-violet-500')}
                  />
                  <span className="whitespace-nowrap lg:whitespace-normal">{s.label}</span>
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Conteúdo */}
        <div className="min-w-0 flex-1">
          {active === 'whatsapp' && <WhatsappAdminPanel />}
          {active === 'alunos' && <WhatsappStudentsPanel />}
          {active === 'saques' && <WhatsappWithdrawalsPanel />}
          {active === 'pessoais' && <PersonalNotificationsPanel />}
          {active === 'integracoes' && (
            <div className="space-y-4">
              {isMaster && <IntegracoesSection />}
              <IntegracoesPanel />
            </div>
          )}
          {active === 'seo' && <SeoPanel />}
          {active === 'aparencia' && <AparenciaPanel />}
          {active === 'boletim' && <BoletimPanel />}
          {active === 'modulos' && <ModulosPanel />}
          {active === 'pedagogico' && <PedagogicoPanel />}
          {active === 'carreiras' && <CarreirasPanel />}
          {active === 'compliance' && <CompliancePanel />}
          {active === 'avancado' && <AvancadoPanel />}
          {PLACEHOLDER_IDS.includes(active) && (
            <ComingSoonPanel
              icon={(() => {
                const Icon = SECTIONS.find((s) => s.id === active)!.icon
                return <Icon className="h-5 w-5" />
              })()}
              title={SECTIONS.find((s) => s.id === active)!.label}
              description={SECTIONS.find((s) => s.id === active)!.description}
            />
          )}
        </div>
      </div>

      {/* Editor Avançado do Portal (Admin Master) */}
      {isMaster && (
        <EdicaoAvancadaPortalModal
          open={advancedPortalOpen}
          onOpenChange={setAdvancedPortalOpen}
          onSaved={() => toast.success('Configurações do portal atualizadas!')}
        />
      )}
    </div>
  )
}

/* ============================== Integrações (reuso) ============================== */

function IntegracoesPanel() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50/60 to-purple-50/40 p-5 dark:border-violet-900/50 dark:from-violet-950/20 dark:to-purple-950/10">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md">
          <Plug className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-black text-foreground">Integrações</h2>
          <p className="text-xs text-muted-foreground">
            Conexões do portal: Asaas, Suri AI, CRM e plataformas de anúncios.
          </p>
        </div>
      </div>
      <AdvancedIntegrationsSection />
      <FerramentasMcpPanel />
      <AutorizacoesShortcutCard />
    </div>
  )
}

/* ============================== Atalho: Autorizações ============================== */

function AutorizacoesShortcutCard() {
  return (
    <Link
      to="/comunidade/autorizacoes"
      className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-card p-5 transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/50 dark:hover:border-violet-700"
    >
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-md">
        <KeyRound className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-black text-foreground">Autorizações — Servidor MCP</h3>
        <p className="text-xs text-muted-foreground">
          Tokens para conectar assistentes de IA (Claude, Cursor, VS Code…) ao portal.
        </p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-violet-400" />
    </Link>
  )
}
