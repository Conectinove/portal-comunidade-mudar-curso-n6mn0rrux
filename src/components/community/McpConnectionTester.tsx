/**
 * Testador de conexão do Servidor MCP do portal (aba Autorizações).
 * Faz um POST JSON-RPC real (tools/list) contra {pocketbase.baseUrl}/backend/v1/mcp
 * via pb.send (sempre cross-origin correto — nunca fetch relativo, evita 405/CORS).
 * Sem token: espera 401 (prova que o endpoint está vivo e exige autenticação).
 * Com token: espera a lista de ferramentas (prova completa do handshake).
 * Mantém histórico persistido (localStorage) com gráfico por dia.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, LoaderCircle, Play, Server, XCircle } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { MCP_SERVER_URL } from '@/lib/mcpTokensService'

export type McpTestEntry = {
  at: string // ISO
  ok: boolean
  detail: string
  withToken: boolean
}

const STORAGE_KEY = 'mcp-conn-test-history-v2'
const MAX_ENTRIES = 120
const CHART_DAYS = 14

function loadHistory(): McpTestEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : []
  } catch {
    return []
  }
}

function saveHistory(entries: McpTestEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)))
  } catch {
    /* quota — ignora */
  }
}

function dayKey(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(0, 10)
  } catch {
    return ''
  }
}

/** Executa o teste JSON-RPC contra o servidor MCP atual. */
async function runMcpTest(token: string): Promise<{ ok: boolean; detail: string }> {
  const body = { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }
  try {
    const res = await pb.send<Record<string, any>>('/backend/v1/mcp', {
      method: 'POST',
      body: body as unknown as Record<string, unknown>,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (res && res.error) {
      return { ok: false, detail: `Erro JSON-RPC: ${res.error.message || res.error.code}` }
    }
    const tools = res?.result?.tools
    if (Array.isArray(tools)) {
      return { ok: true, detail: `Handshake completo — ${tools.length} ferramentas listadas.` }
    }
    return { ok: true, detail: 'Servidor respondeu ao JSON-RPC.' }
  } catch (err: any) {
    const status = Number(err?.status) || 0
    if (status === 401) {
      if (token) {
        return {
          ok: false,
          detail: 'Servidor acessível, mas o token é inválido ou revogado (401).',
        }
      }
      return {
        ok: true,
        detail:
          'Servidor MCP acessível e exigindo autenticação (401 sem token — comportamento esperado).',
      }
    }
    if (status === 0) {
      return {
        ok: false,
        detail: 'Bloqueio de CORS ou rede: a requisição não alcançou o servidor.',
      }
    }
    return {
      ok: false,
      detail: err?.response?.message || err?.message || `Falha HTTP ${status || 'desconhecida'}.`,
    }
  }
}

export function McpConnectionTester({ createdToken }: { createdToken?: string | null }) {
  const [token, setToken] = useState('')
  const [testing, setTesting] = useState(false)
  const [last, setLast] = useState<McpTestEntry | null>(null)
  const [history, setHistory] = useState<McpTestEntry[]>([])

  useEffect(() => {
    setHistory(loadHistory())
  }, [])

  // Pré-preenche com o token recém-criado (aparece 1×) para permitir o teste completo.
  useEffect(() => {
    if (createdToken) setToken(createdToken)
  }, [createdToken])

  const pushEntry = useCallback((entry: McpTestEntry) => {
    setLast(entry)
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, MAX_ENTRIES)
      saveHistory(next)
      return next
    })
  }, [])

  const handleTest = useCallback(async () => {
    setTesting(true)
    try {
      const { ok, detail } = await runMcpTest(token.trim())
      pushEntry({ at: new Date().toISOString(), ok, detail, withToken: Boolean(token.trim()) })
      if (ok) toast.success('Conexão com o servidor MCP OK!')
      else toast.error(detail)
    } finally {
      setTesting(false)
    }
  }, [token, pushEntry])

  // Gráfico por dia: últimos 14 dias
  const days = useMemo(() => {
    const byDay = new Map<string, { ok: number; fail: number }>()
    for (const e of history) {
      const k = dayKey(e.at)
      if (!k) continue
      const cur = byDay.get(k) || { ok: 0, fail: 0 }
      if (e.ok) cur.ok += 1
      else cur.fail += 1
      byDay.set(k, cur)
    }
    const out: { key: string; label: string; ok: number; fail: number; total: number }[] = []
    const now = new Date()
    for (let i = CHART_DAYS - 1; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const k = d.toISOString().slice(0, 10)
      const c = byDay.get(k) || { ok: 0, fail: 0 }
      out.push({
        key: k,
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        ok: c.ok,
        fail: c.fail,
        total: c.ok + c.fail,
      })
    }
    return out
  }, [history])

  const maxTotal = Math.max(1, ...days.map((d) => d.total))
  const historyHasData = history.length > 0

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="mcp-test-token" className="text-xs font-bold text-foreground">
            Token (opcional — para o handshake completo)
          </Label>
          <Input
            id="mcp-test-token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="mcp_… (deixe vazio para testar só o alcance do servidor)"
            className="font-mono text-xs"
            autoComplete="off"
          />
        </div>
        <Button
          type="button"
          onClick={() => void handleTest()}
          disabled={testing}
          className="h-9 shrink-0 bg-violet-600 text-xs font-bold text-white hover:bg-violet-700"
        >
          {testing ? (
            <LoaderCircle className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Play className="mr-1 h-4 w-4" />
          )}
          Testar conexão
        </Button>
      </div>

      {last && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-xl border p-3 text-xs',
            last.ok
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300',
          )}
          role="status"
        >
          {last.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="font-bold">{last.ok ? 'Conexão OK' : 'Falha na conexão'}</p>
            <p className="mt-0.5 break-words">{last.detail}</p>
            <p className="mt-1 text-[10px] opacity-70">
              {new Date(last.at).toLocaleString('pt-BR')} · destino {MCP_SERVER_URL}
              {last.withToken ? ' · com token' : ' · sem token (401 esperado)'}
            </p>
          </div>
        </div>
      )}

      {/* Histórico: gráfico por dia + lista */}
      <div className="rounded-xl border border-violet-100 bg-violet-50/40 p-3 dark:border-violet-900/40 dark:bg-violet-950/20">
        <div className="flex items-center gap-2">
          <Server className="h-3.5 w-3.5 text-violet-500" />
          <h4 className="text-xs font-black text-foreground">Histórico de testes</h4>
          {historyHasData && (
            <Badge variant="outline" className="text-[10px] font-bold">
              {history.length} teste{history.length === 1 ? '' : 's'}
            </Badge>
          )}
        </div>

        {/* Gráfico por dia (últimos 14 dias) */}
        <div className="mt-3 flex h-16 items-end gap-1" aria-hidden="true">
          {days.map((d) => {
            const h = d.total === 0 ? 3 : Math.max(6, Math.round((d.total / maxTotal) * 60))
            const allOk = d.total > 0 && d.fail === 0
            return (
              <div key={d.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div
                  className={cn(
                    'w-full rounded-t-sm',
                    d.total === 0
                      ? 'bg-violet-100 dark:bg-violet-900/30'
                      : allOk
                        ? 'bg-emerald-500'
                        : 'bg-rose-500',
                  )}
                  style={{ height: `${h}px` }}
                  title={`${d.label}: ${d.ok} ok, ${d.fail} falha(s)`}
                />
                <span className="text-[9px] leading-none text-muted-foreground">{d.label}</span>
              </div>
            )
          })}
        </div>

        {/* Lista dos últimos testes */}
        {historyHasData ? (
          <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto">
            {history.slice(0, 12).map((e, i) => (
              <li
                key={`${e.at}-${i}`}
                className="flex items-start gap-2 text-[11px] text-muted-foreground"
              >
                {e.ok ? (
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                ) : (
                  <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-rose-500" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="font-bold text-foreground">
                    {new Date(e.at).toLocaleDateString('pt-BR')}{' '}
                    {new Date(e.at).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>{' '}
                  — {e.detail}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Nenhum teste ainda — clique em “Testar conexão”.
          </p>
        )}
      </div>
    </div>
  )
}
