// src/components/profile/ConnectorsSection.tsx
// Seção "Conectores" na página de perfil (/perfil, aba Perfil Geral): lista de
// apps que o usuário pode conectar à PRÓPRIA conta (Gmail, Google Drive…).
// Usa apenas os helpers injetados (src/lib/skipConnectors): nunca OAuth manual.
// Cada usuário vê e gerencia só as suas próprias conexões.
// 0.0.888: rodada de validação — typecheck/QA sem alteração funcional.
// "share_point" (SharePoint) confirmado no grupo Microsoft & Escritório.

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Blocks, PlugZap } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  ConnectPopupBlockedError,
  connect,
  disconnect,
  listConnectors,
  type ConnectorStatus,
} from '@/lib/skipConnectors'
import { cn } from '@/lib/utils'

interface ConnectorDef {
  toolkit: string
  name: string
  /** cor Tailwind do indicador de status */
  dotClass: string
}

interface ConnectorGroup {
  title: string
  connectors: ConnectorDef[]
}

/** Conectores habilitados no plano, agrupados por categoria. */
export const CONNECTOR_GROUPS: ConnectorGroup[] = [
  {
    title: 'Google',
    connectors: [
      { toolkit: 'gmail', name: 'Gmail', dotClass: 'bg-red-500' },
      { toolkit: 'googledrive', name: 'Google Drive', dotClass: 'bg-amber-500' },
      { toolkit: 'googlecalendar', name: 'Google Agenda', dotClass: 'bg-blue-500' },
      { toolkit: 'googledocs', name: 'Google Docs', dotClass: 'bg-sky-500' },
      { toolkit: 'googlesheets', name: 'Google Sheets', dotClass: 'bg-green-600' },
      { toolkit: 'googleslides', name: 'Google Slides', dotClass: 'bg-yellow-500' },
      { toolkit: 'google_maps', name: 'Google Maps', dotClass: 'bg-emerald-500' },
    ],
  },
  {
    title: 'Microsoft & Escritório',
    connectors: [
      { toolkit: 'outlook', name: 'Outlook', dotClass: 'bg-blue-600' },
      { toolkit: 'excel', name: 'Excel', dotClass: 'bg-green-700' },
      { toolkit: 'microsoft_teams', name: 'Microsoft Teams', dotClass: 'bg-indigo-500' },
      { toolkit: 'share_point', name: 'SharePoint', dotClass: 'bg-teal-600' },
    ],
  },
  {
    title: 'Comunicação',
    connectors: [
      { toolkit: 'whatsapp', name: 'WhatsApp', dotClass: 'bg-green-500' },
      { toolkit: 'telegram', name: 'Telegram', dotClass: 'bg-sky-400' },
      { toolkit: 'slack', name: 'Slack', dotClass: 'bg-fuchsia-600' },
      { toolkit: 'intercom', name: 'Intercom', dotClass: 'bg-blue-400' },
    ],
  },
  {
    title: 'Redes Sociais',
    connectors: [
      { toolkit: 'facebook', name: 'Facebook', dotClass: 'bg-blue-700' },
      { toolkit: 'instagram', name: 'Instagram', dotClass: 'bg-pink-500' },
      { toolkit: 'linkedin', name: 'LinkedIn', dotClass: 'bg-sky-700' },
    ],
  },
  {
    title: 'CRM & Vendas',
    connectors: [
      { toolkit: 'hubspot', name: 'HubSpot', dotClass: 'bg-orange-500' },
      { toolkit: 'pipedrive', name: 'Pipedrive', dotClass: 'bg-green-500' },
      { toolkit: 'zoho', name: 'Zoho', dotClass: 'bg-red-600' },
      { toolkit: 'zoho_desk', name: 'Zoho Desk', dotClass: 'bg-orange-600' },
      { toolkit: 'zendesk', name: 'Zendesk', dotClass: 'bg-zinc-700' },
      { toolkit: 'monday', name: 'Monday', dotClass: 'bg-violet-500' },
      { toolkit: 'stripe', name: 'Stripe', dotClass: 'bg-indigo-600' },
    ],
  },
  {
    title: 'Marketing & Design',
    connectors: [
      { toolkit: 'mailchimp', name: 'Mailchimp', dotClass: 'bg-amber-600' },
      { toolkit: 'resend', name: 'Resend', dotClass: 'bg-neutral-800' },
      { toolkit: 'googleads', name: 'Google Ads', dotClass: 'bg-blue-500' },
      { toolkit: 'google_analytics', name: 'Google Analytics', dotClass: 'bg-orange-400' },
      { toolkit: 'canva', name: 'Canva', dotClass: 'bg-cyan-500' },
      { toolkit: 'figma', name: 'Figma', dotClass: 'bg-purple-500' },
    ],
  },
  {
    title: 'IA & Automação',
    connectors: [
      { toolkit: 'openai', name: 'OpenAI', dotClass: 'bg-emerald-600' },
      { toolkit: 'gemini', name: 'Gemini', dotClass: 'bg-blue-400' },
      { toolkit: 'firecrawl', name: 'Firecrawl', dotClass: 'bg-orange-500' },
      { toolkit: 'elevenlabs', name: 'ElevenLabs', dotClass: 'bg-neutral-500' },
      { toolkit: 'airtable', name: 'Airtable', dotClass: 'bg-yellow-400' },
      { toolkit: 'notion', name: 'Notion', dotClass: 'bg-zinc-500' },
    ],
  },
]

const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

/**
 * Mensagem amigável para falhas ao listar conectores: o 502 do gateway
 * (/api/skip/connectors) é intermitente e não é culpa do usuário — em vez do
 * texto cru ("502 Server Error..."), mostramos um aviso claro com ação de retry.
 */
const friendlyListError = (error: unknown): string => {
  const raw = errorText(error)
  if (/\b5\d{2}\b|server error|bad gateway|502|503|504/i.test(raw)) {
    return 'O serviço de conectores está momentaneamente indisponível (instabilidade temporária). Suas conexões salvas continuam seguras.'
  }
  if (/network|failed to fetch|connection/i.test(raw)) {
    return 'Não foi possível falar com o serviço de conectores. Verifique sua conexão com a internet.'
  }
  return raw
}

/** Estado (conectado/não/expirado) de cada toolkit do usuário — 1 chamada só. */
function useConnectorStates() {
  const [statuses, setStatuses] = useState<Record<string, ConnectorStatus>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setError(null)
    try {
      const all = await listConnectors()
      const next: Record<string, ConnectorStatus> = {}
      all.forEach((c) => {
        next[c.toolkit] = c.status
      })
      setStatuses(next)
    } catch (e: unknown) {
      setError(errorText(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    // Voltando da janela/página de consentimento OAuth: atualiza o status.
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  return { statuses, loading, error, refresh }
}

function ConnectorRow({ connector }: { connector: ConnectorDef }) {
  const { statuses, refresh } = useConnectorStatesShared()
  const [busy, setBusy] = useState(false)
  const [rowError, setRowError] = useState<string | null>(null)
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null)

  const status = statuses[connector.toolkit] ?? null
  const connected = status === 'connected'
  const expired = status === 'expired'

  const onClick = async () => {
    setBusy(true)
    setRowError(null)
    setBlockedUrl(null)
    try {
      if (connected) {
        await disconnect(connector.toolkit)
        await refresh()
      } else {
        await connect(connector.toolkit)
      }
    } catch (e: unknown) {
      if (e instanceof ConnectPopupBlockedError) setBlockedUrl(e.url)
      else setRowError(errorText(e))
    }
    // Conexão navega para o consentimento: o focus listener atualiza ao voltar.
    if (connected) setBusy(false)
  }

  const label = busy
    ? connected
      ? 'Desconectando…'
      : 'Conectando…'
    : connected
      ? 'Desconectar'
      : expired
        ? 'Reconectar'
        : 'Conectar'

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-white/70 p-3 dark:border-violet-900/40 dark:bg-white/5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            'h-2.5 w-2.5 shrink-0 rounded-full',
            status === null
              ? 'bg-zinc-300 dark:bg-zinc-600'
              : connected
                ? connector.dotClass
                : 'bg-zinc-300 dark:bg-zinc-600',
          )}
        />
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
            {connector.name}
          </p>
          {rowError ? (
            <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">
              {rowError}
            </p>
          ) : (
            <p className="text-[11px] text-zinc-500">
              {status === null
                ? 'Verificando…'
                : connected
                  ? 'Conectado à sua conta'
                  : expired
                    ? 'Sessão expirada — reconecte'
                    : 'Não conectado'}
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Button
          type="button"
          size="sm"
          variant={connected ? 'outline' : 'default'}
          onClick={() => void onClick()}
          disabled={busy || status === null}
          aria-busy={busy}
          aria-label={`${connected ? 'Desconectar' : 'Conectar'} ${connector.name}`}
          className={cn(
            'rounded-xl text-[11px] font-bold',
            !connected && 'bg-violet-600 hover:bg-violet-700',
          )}
        >
          {label}
        </Button>
        {blockedUrl && (
          <a
            href={blockedUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setBlockedUrl(null)}
            className="text-[11px] underline text-violet-600 dark:text-violet-400"
          >
            Abrir página de conexão
          </a>
        )}
      </div>
    </div>
  )
}

// Contexto simples: o hook é compartilhado entre as linhas via módulo (1 fetch).
// O provider roda o hook INCONDICIONALMENTE (regra de hooks do oxlint) e publica
// o resultado no módulo; as linhas leem o valor já pronto, sem chamar hooks.
let sharedStates: ReturnType<typeof useConnectorStates> | null = null
function useConnectorStatesShared(): ReturnType<typeof useConnectorStates> {
  if (!sharedStates) {
    throw new Error('ConnectorsSection: useConnectorStates não inicializado')
  }
  return sharedStates
}

function ConnectorsStateProvider({ children }: { children: ReactNode }) {
  const states = useConnectorStates()
  sharedStates = states
  return children
}

export function ConnectorsSection() {
  // Provider roda o hook 1× e publica no módulo (as linhas evitam 1 request por app).
  return (
    <ConnectorsStateProvider>
      <ConnectorsSectionInner />
    </ConnectorsStateProvider>
  )
}

function ConnectorsSectionInner() {
  const { statuses, loading, error, refresh } = useConnectorStatesShared()
  const connectedCount = Object.values(statuses).filter((s) => s === 'connected').length

  return (
    <Card className="border-violet-200/70 dark:border-violet-900/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Blocks className="h-4 w-4 text-violet-600" aria-hidden />
          Apps Conectados
          {!loading && (
            <Badge className="bg-violet-100 text-violet-700 hover:bg-violet-100 dark:bg-violet-900/40 dark:text-violet-300">
              {connectedCount} conectado{connectedCount === 1 ? '' : 's'}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Conecte os seus próprios apps (Gmail, Google Drive, Slack e mais). A conexão é pessoal:
          cada usuário conecta a própria conta e pode desconectar quando quiser.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading && <SkeletonCardRows rows={3} />}

        {!loading && error && (
          <ErrorState
            title="Não foi possível carregar os conectores"
            description={friendlyListError(error)}
            onRetry={() => void refresh()}
          />
        )}

        {!loading && !error && (
          <div className="grid gap-5 md:grid-cols-2">
            {CONNECTOR_GROUPS.map((group) => (
              <section
                key={group.title}
                aria-label={`Conectores: ${group.title}`}
                className="rounded-2xl border border-violet-100 p-3 dark:border-violet-900/40"
              >
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-violet-600 dark:text-violet-400">
                  <PlugZap className="h-3 w-3" aria-hidden />
                  {group.title}
                </h3>
                <div className="space-y-2">
                  {group.connectors.map((c) => (
                    <ConnectorRow key={c.toolkit} connector={c} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {!loading && !error && connectedCount === 0 && (
          <EmptyState
            icon={<Blocks className="h-8 w-8 text-violet-400" aria-hidden />}
            title="Nenhum app conectado ainda"
            description="Clique em “Conectar” no app que quiser e autorize o acesso com a sua conta. Você pode desconectar a qualquer momento."
          />
        )}
      </CardContent>
    </Card>
  )
}
