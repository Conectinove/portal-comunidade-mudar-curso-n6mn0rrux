/**
 * Aba "MCP" do Portal do Desenvolvedor — estado do proxy MCP do ConectInove
 * (pocketbase/hooks/mcp_conectinove.js): contagem de tools reais (tools/list) e
 * apontador para a página Autorizações onde os tokens MCP são gerados.
 */
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { KeyRound, Network, Server } from 'lucide-react'
import { listMcpTools } from '@/lib/mcpClient'
import type { DevPortalState } from './DeveloperPortalSection'

export function DeveloperMcpTab({ state }: { state: DevPortalState }) {
  const [tools, setTools] = useState<number | null>(null)
  const [online, setOnline] = useState<boolean | null>(null)

  useEffect(() => {
    let alive = true
    void listMcpTools().then((r) => {
      if (!alive) return
      setTools(r.tools.length)
      setOnline(r.ok)
    })
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white">
              <Network className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-black text-foreground">Proxy MCP do ConectInove</p>
              <p className="text-[11px] text-muted-foreground">
                mcp_conectinove.js · rotas /backend/v1/mcp_proxy/*
              </p>
            </div>
          </div>
          {online === null ? (
            <SkeletonCardRows rows={1} />
          ) : (
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] font-bold',
                online
                  ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300'
                  : 'border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-300',
              )}
            >
              <Server className="mr-1 h-3 w-3" aria-hidden="true" />
              {online ? 'Online' : 'Catálogo local (servidor offline)'}
            </Badge>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border bg-muted/40 p-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Tools disponíveis
            </p>
            <p className="mt-1 text-xl font-black text-foreground">{tools ?? '—'}</p>
          </div>
          <div className="rounded-xl border bg-muted/40 p-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Escrita
            </p>
            <p className="mt-1 text-sm font-bold text-foreground">
              {state.mcp_allow_writes ? 'Permitida (com confirmação)' : 'Somente leitura'}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/40 p-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Allowlist
            </p>
            <p className="mt-1 break-words text-[11px] font-bold text-foreground">
              {state.mcp_tool_allowlist || 'Todas as tools'}
            </p>
          </div>
        </div>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
        <KeyRound
          className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400"
          aria-hidden="true"
        />
        <p className="text-[11px] text-muted-foreground">
          Tokens MCP por usuário são gerados na página <strong>Autorizações</strong> (link na
          Integrações). A URL real do servidor MCP fica apenas no backend — o frontend nunca a vê.
        </p>
      </div>
    </div>
  )
}

export default DeveloperMcpTab
