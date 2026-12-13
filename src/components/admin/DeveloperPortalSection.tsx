/**
 * "Configurações do desenvolvedor" — Portal do Desenvolvedor de /comunidade/configuracoes (Integrações).
 * Réplica do MudarCurso OS (capturas do usuário): cabeçalho com Edição avançada + selo de versão,
 * barra de abas API · Webhooks · Agentes · MCP · Configurações, grade 2×3 de cards e rodapé
 * "Permissões atuais preservadas". Sem coleções novas: o estado do painel vive em app_settings
 * (admin-settings/dev_portal) e as listas vêm das fontes reais (crm_integrations, crm_logs).
 */
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Globe,
  KeyRound,
  Network,
  Pencil,
  RefreshCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Webhook,
  Workflow,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { getAdminSection, saveAdminSection } from '@/lib/adminSettingsClient'
import { listMcpTools } from '@/lib/mcpClient'
import pb from '@/lib/pocketbase/client'
import { DeveloperApiExplorer } from './DeveloperApiExplorer'
import { DeveloperWebhooksTab } from './DeveloperWebhooksTab'
import { DeveloperAgentesTab } from './DeveloperAgentesTab'
import { DeveloperMcpTab } from './DeveloperMcpTab'
import { DeveloperConfiguracoesTab } from './DeveloperConfiguracoesTab'
import { DeveloperEntregasTab } from './DeveloperEntregasTab'
import { DeveloperEdicaoAvancadaModal } from './DeveloperEdicaoAvancadaModal'

type DeveloperTab = 'api' | 'webhooks' | 'agentes' | 'mcp' | 'config' | 'entregas'

const TABS: Array<{ id: DeveloperTab; label: string; icon: typeof Terminal }> = [
  { id: 'api', label: 'API', icon: Terminal },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'agentes', label: 'Agentes', icon: Bot },
  { id: 'mcp', label: 'MCP', icon: Network },
  { id: 'config', label: 'Configurações', icon: SlidersHorizontal },
]

type DeliveryLog = {
  id: string
  integration_name: string
  status: string
  created: string
  resumo: string
}

/** Estado persistido em app_settings (admin-settings/dev_portal). */
type DevPortalState = {
  savedAt?: string
  version?: string
  api_rate_limit_min?: string
  webhook_retry_max?: string
  webhook_timeout_s?: string
  agent_max_steps?: string
  agent_model?: string
  mcp_allow_writes?: boolean
  mcp_tool_allowlist?: string
  log_retention_days?: string
}

const DEFAULT_STATE: DevPortalState = { version: 'v1.0.0' }

/** Tipo mínimo do registro crm_integrations (fonte real dos webhooks/conexões). */
type CrmIntegration = {
  id: string
  name: string
  provider: string
  active: boolean
  endpoint_url: string
  events_enabled: string
  last_sync_status: string
  last_sync_at: string
  success_count: number
  error_count: number
}

async function loadCrmIntegrations(): Promise<CrmIntegration[]> {
  const res = await pb.send<{
    page: number
    items: Array<Record<string, unknown>>
  } | null>('/api/collections/crm_integrations/records?perPage=50&sort=-updated', { method: 'GET' })
  return (res?.items || []).map((r) => ({
    id: String(r.id || ''),
    name: String(r.name || 'Integração'),
    provider: String(r.provider || 'webhook'),
    active: r.active === true,
    endpoint_url: String(r.endpoint_url || ''),
    events_enabled: String(r.events_enabled || ''),
    last_sync_status: String(r.last_sync_status || ''),
    last_sync_at: String(r.last_sync_at || ''),
    success_count: Number(r.success_count || 0),
    error_count: Number(r.error_count || 0),
  }))
}

async function loadDeliveryLogs(): Promise<DeliveryLog[]> {
  const res = await pb.send<{ items: Array<Record<string, unknown>> } | null>(
    '/api/collections/crm_logs/records?perPage=25&sort=-created',
    { method: 'GET' },
  )
  return (res?.items || []).map((r) => ({
    id: String(r.id || ''),
    integration_name: String(r.integration_name || '—'),
    status: String(r.status || '—'),
    created: String(r.created || ''),
    resumo: String(r.event_type || r.error_message || r.message || ''),
  }))
}

export function DeveloperPortalSection() {
  const [tab, setTab] = useState<DeveloperTab>('api')
  const [state, setState] = useState<DevPortalState>(DEFAULT_STATE)
  const [loading, setLoading] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [integrations, setIntegrations] = useState<CrmIntegration[] | null>(null)
  const [logs, setLogs] = useState<DeliveryLog[] | null>(null)
  const [mcpToolCount, setMcpToolCount] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    void (async () => {
      const saved = await getAdminSection('dev_portal')
      if (alive) setState({ ...DEFAULT_STATE, ...(saved || {}) })
      if (alive) setLoading(false)
    })()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    void loadCrmIntegrations()
      .then((r) => alive && setIntegrations(r))
      .catch(() => alive && setIntegrations([]))
    void loadDeliveryLogs()
      .then((r) => alive && setLogs(r))
      .catch(() => alive && setLogs([]))
    void listMcpTools()
      .then((r) => alive && setMcpToolCount(r.tools.length))
      .catch(() => alive && setMcpToolCount(null))
    return () => {
      alive = false
    }
  }, [])

  const handleSave = async (next: DevPortalState) => {
    const ok = await saveAdminSection('dev_portal', next)
    if (ok) {
      setState(next)
      toast.success('Configurações do desenvolvedor salvas.')
      setEditOpen(false)
    } else {
      toast.error('Não foi possível salvar — verifique seu perfil de acesso.')
    }
    return ok
  }

  const activeCount = useMemo(
    () => (integrations || []).filter((i) => i.active).length,
    [integrations],
  )

  const cards: Array<{
    id: string
    label: string
    icon: typeof KeyRound
    meta: string
    loading?: boolean
    onClick: () => void
  }> = [
    {
      id: 'keys',
      label: 'Chaves e permissões da API',
      icon: KeyRound,
      meta: 'x-api-key · sessão admin',
      onClick: () => {
        setTab('api')
        toast.info('API Explorer: informe a chave no campo "API Key" para autenticar.')
      },
    },
    {
      id: 'webhooks',
      label: 'Configurações de webhooks',
      icon: Webhook,
      meta: loading ? '…' : `${activeCount} conexão(ões) ativa(s)`,
      loading: !integrations,
      onClick: () => setTab('webhooks'),
    },
    {
      id: 'agentes',
      label: 'Configurações de agentes',
      icon: Bot,
      meta: loading
        ? '…'
        : `${state.agent_max_steps || '12'} passos · ${state.agent_model || 'fast'}`,
      onClick: () => setTab('agentes'),
    },
    {
      id: 'mcp',
      label: 'Configurações MCP',
      icon: Network,
      meta: mcpToolCount === null ? '16 tools' : `${mcpToolCount} tools`,
      onClick: () => setTab('mcp'),
    },
    {
      id: 'conexoes',
      label: 'Conexões do portal',
      icon: Globe,
      meta: loading ? '…' : `${(integrations || []).length} integração(ões)`,
      loading: !integrations,
      onClick: () => setTab('webhooks'),
    },
    {
      id: 'entregas',
      label: 'Registros de entrega',
      icon: RefreshCw,
      meta: logs === null ? '…' : `${logs.length} registro(s) recentes`,
      loading: !logs,
      onClick: () => setTab('entregas'),
    },
  ]

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-600 text-white shadow-sm">
            <Terminal className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-xl font-black tracking-tight text-foreground">
              <span className="text-violet-600 dark:text-violet-400">&lt;/&gt;</span> Portal do
              Desenvolvedor
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              API, webhooks, agentes e conexões do MudarCurso.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setEditOpen(true)}
            className={cn(
              'border-violet-300 font-bold text-violet-700 dark:border-violet-700 dark:text-violet-300',
              FOCUS_RING,
            )}
          >
            <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
            Edição avançada
          </Button>
          <Badge
            variant="outline"
            className="border-violet-300 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:border-violet-700 dark:text-violet-300"
          >
            <Globe className="mr-1 h-3 w-3" aria-hidden="true" />
            {state.version || 'v1.0.0'}
          </Badge>
        </div>
      </div>

      {/* Barra de abas */}
      <div
        role="tablist"
        aria-label="Portal do Desenvolvedor"
        className="flex flex-wrap gap-1 rounded-xl bg-violet-100/70 p-1 dark:bg-violet-950/40"
      >
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold transition',
                FOCUS_RING,
                active
                  ? 'bg-white text-violet-700 shadow-sm dark:bg-violet-900 dark:text-violet-200'
                  : 'text-foreground/80 hover:bg-white/60 dark:hover:bg-violet-900/40',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Conteúdo da aba */}
      {loading ? (
        <SkeletonCardRows rows={4} />
      ) : tab === 'api' ? (
        <DeveloperApiExplorer />
      ) : tab === 'webhooks' ? (
        <DeveloperWebhooksTab integrations={integrations} />
      ) : tab === 'agentes' ? (
        <DeveloperAgentesTab state={state} />
      ) : tab === 'mcp' ? (
        <DeveloperMcpTab state={state} />
      ) : tab === 'config' ? (
        <DeveloperConfiguracoesTab state={state} />
      ) : tab === 'entregas' ? (
        <DeveloperEntregasTab logs={logs} />
      ) : null}

      {/* Configurações do desenvolvedor — grade 2×3 */}
      <div className="border-t border-border pt-4">
        <div className="mb-3 flex items-center gap-2">
          <SlidersHorizontal
            className="h-5 w-5 text-violet-600 dark:text-violet-400"
            aria-hidden="true"
          />
          <h3 className="text-lg font-black tracking-tight text-foreground">
            Configurações do desenvolvedor
          </h3>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">
          Credenciais, conexões e acompanhamento das integrações.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {cards.map((c) => {
            const Icon = c.icon
            return (
              <button
                key={c.id}
                type="button"
                onClick={c.onClick}
                className={cn(
                  'group flex items-center justify-between gap-3 rounded-xl border border-violet-300 bg-card px-4 py-4 text-left transition hover:bg-violet-50 dark:border-violet-800 dark:hover:bg-violet-950/30',
                  FOCUS_RING,
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-violet-700 dark:text-violet-300">
                      {c.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {c.loading ? 'Carregando…' : c.meta}
                    </span>
                  </span>
                </span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-violet-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            )
          })}
        </div>
      </div>

      {/* Rodapé */}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
        <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <ShieldCheck
            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          Permissões atuais preservadas
        </span>
        <Badge variant="outline" className="text-[10px] font-bold">
          Sem ativação automática
        </Badge>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Server className="h-3.5 w-3.5" aria-hidden="true" />
          Rotas servidas por Skip Cloud (PocketBase)
        </span>
      </div>

      {/* Modal de Edição avançada */}
      <DeveloperEdicaoAvancadaModal
        open={editOpen}
        onOpenChange={setEditOpen}
        state={state}
        onSave={handleSave}
      />
    </div>
  )
}

export default DeveloperPortalSection
