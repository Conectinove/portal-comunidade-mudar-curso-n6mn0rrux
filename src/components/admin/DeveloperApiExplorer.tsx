/**
 * API Explorer — aba "API" do Portal do Desenvolvedor (/comunidade/configuracoes → Integrações).
 * Lista as rotas GET REAIS do backend (/backend/v1/*, hooks PocketBase) agrupadas,
 * permite informar uma API Key (enviada no header x-api-key) e executar a chamada
 * de verdade via pb.send (a sessão admin do navegador também vai no Authorization).
 * O item "Documentação OpenAPI (JSON)" é honesto: não existe rota OpenAPI publicada
 * neste portal, então o painel central explica isso em vez de fingir uma chamada.
 */
import { useMemo, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { BookOpen, KeyRound, Lock, Play, Zap } from 'lucide-react'

type ApiEndpoint = {
  method: 'GET'
  path: string
  description: string
  /** true = documentado porém sem rota real publicada (mostra aviso, não executa). */
  unavailable?: boolean
}

type ApiGroup = { group: string; endpoints: ApiEndpoint[] }

/** Rotas reais (list_backend_functions) — somente leitura, sem mutações. */
const ENDPOINT_GROUPS: ApiGroup[] = [
  {
    group: 'DOCS',
    endpoints: [
      {
        method: 'GET',
        path: '/docs/api',
        description: 'Documentação OpenAPI (JSON)',
        unavailable: true,
      },
      {
        method: 'GET',
        path: '/backend/v1/mcp-selftest',
        description: 'Selftest do backend (saúde)',
      },
    ],
  },
  {
    group: 'CURSOS',
    endpoints: [
      { method: 'GET', path: '/backend/v1/courses/kpis', description: 'KPIs dos cursos' },
      {
        method: 'GET',
        path: '/backend/v1/courses/serpro/batch-info',
        description: 'Informações em lote SERPRO',
      },
    ],
  },
  {
    group: 'PAGAMENTOS',
    endpoints: [
      {
        method: 'GET',
        path: '/backend/v1/asaas/status',
        description: 'Status da integração Asaas',
      },
      {
        method: 'GET',
        path: '/backend/v1/financeiro/reminders-status',
        description: 'Status dos lembretes financeiros',
      },
    ],
  },
  {
    group: 'WHATSAPP',
    endpoints: [
      {
        method: 'GET',
        path: '/backend/v1/whatsapp/status',
        description: 'Status do WhatsApp/WABA',
      },
    ],
  },
  {
    group: 'INTEGRAÇÕES',
    endpoints: [
      {
        method: 'GET',
        path: '/backend/v1/integracoes/config',
        description: 'Configuração geral das integrações',
      },
      { method: 'GET', path: '/backend/v1/meta-ads/status', description: 'Status do Meta Ads' },
      { method: 'GET', path: '/backend/v1/suri/settings', description: 'Configurações Suri AI' },
    ],
  },
  {
    group: 'MCP',
    endpoints: [
      {
        method: 'GET',
        path: '/backend/v1/mcp/tokens',
        description: 'Tokens MCP do admin logado',
      },
    ],
  },
]

type RunResult = {
  ok: boolean
  status: number
  body: string
}

export function DeveloperApiExplorer() {
  const [apiKey, setApiKey] = useState('')
  const [selectedPath, setSelectedPath] = useState<string>('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [keysOpen, setKeysOpen] = useState(false)

  const all = useMemo(() => ENDPOINT_GROUPS.flatMap((g) => g.endpoints), [])
  const selected = all.find((ep) => ep.path === selectedPath) || null

  const run = async () => {
    if (!selected || running) return
    setRunning(true)
    setResult(null)
    try {
      const res = await pb.send(selected.path, {
        method: 'GET',
        headers: apiKey.trim() ? { 'x-api-key': apiKey.trim() } : {},
      })
      setResult({
        ok: true,
        status: 200,
        body: JSON.stringify(res, null, 2).slice(0, 4000),
      })
    } catch (err) {
      const e = err as { status?: number; message?: string; response?: { message?: string } }
      setResult({
        ok: false,
        status: e?.status ?? 0,
        body:
          e?.response?.message ||
          e?.message ||
          'A chamada falhou sem resposta do servidor (rede/CORS).',
      })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Título + Chaves e documentação */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <h3 className="text-lg font-black tracking-tight text-foreground">API Explorer</h3>
        <Button
          variant="outline"
          onClick={() => setKeysOpen(true)}
          className={cn(
            'border-violet-300 font-bold text-violet-700 dark:border-violet-700 dark:text-violet-300',
            FOCUS_RING,
          )}
        >
          <KeyRound className="mr-2 h-4 w-4" aria-hidden="true" />
          Chaves e documentação
        </Button>
      </div>

      {/* Card da API Key */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <KeyRound
            className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400"
            aria-hidden="true"
          />
          <Label htmlFor="dv-api-key" className="shrink-0 text-sm font-bold text-foreground">
            API Key:
          </Label>
          <Input
            id="dv-api-key"
            type="password"
            value={apiKey}
            onChange={(ev) => setApiKey(ev.target.value)}
            placeholder="Insira sua API Key para autenticação"
            autoComplete="off"
            className="min-w-0 flex-1"
          />
        </div>
        <Badge className="shrink-0 bg-violet-600 text-[10px] font-bold text-white">
          <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
          Header: x-api-key
        </Badge>
      </div>

      {/* Endpoints + painel central */}
      <div className="grid gap-4 lg:grid-cols-[290px_1fr]">
        {/* Painel lateral */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <h4 className="flex items-center gap-2 text-sm font-black text-foreground">
            <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
            Endpoints
          </h4>
          <div className="mt-3 max-h-[420px] space-y-4 overflow-y-auto pr-1" role="list">
            {ENDPOINT_GROUPS.map((g) => (
              <div key={g.group}>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  {g.group}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {g.endpoints.map((ep) => {
                    const isActive = ep.path === selectedPath
                    return (
                      <li key={ep.path}>
                        <button
                          type="button"
                          role="listitem"
                          aria-current={isActive ? 'true' : undefined}
                          onClick={() => {
                            setSelectedPath(ep.path)
                            setResult(null)
                          }}
                          className={cn(
                            'flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition',
                            FOCUS_RING,
                            isActive
                              ? 'bg-violet-100 font-bold text-violet-800 dark:bg-violet-950/50 dark:text-violet-200'
                              : 'text-foreground/80 hover:bg-muted',
                          )}
                        >
                          <Badge
                            className={cn(
                              'mt-0.5 shrink-0 text-[9px] font-black',
                              ep.unavailable
                                ? 'bg-muted text-muted-foreground'
                                : 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-200',
                            )}
                          >
                            {ep.method}
                          </Badge>
                          <span className="min-w-0 flex-1 break-words">{ep.description}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Painel central */}
        <div className="rounded-2xl border border-border bg-card p-5">
          {!selected ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 text-center">
              <Zap className="h-10 w-10 text-foreground" aria-hidden="true" />
              <p className="text-base font-black text-foreground">Selecione um endpoint</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Escolha um endpoint na lista para testar a API em tempo real.
              </p>
            </div>
          ) : selected.unavailable ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 text-center">
              <BookOpen className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
              <p className="text-base font-black text-foreground">{selected.description}</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Este portal ainda não publica uma rota OpenAPI (Swagger/JSON). A lista ao lado traz
                as rotas <strong>reais</strong> do backend (
                <code className="font-mono">/backend/v1/*</code>) que você já pode testar agora.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-violet-600 text-[10px] font-black text-white">
                  {selected.method}
                </Badge>
                <code className="break-all font-mono text-xs font-bold text-foreground">
                  {selected.path}
                </code>
              </div>
              <p className="text-xs text-muted-foreground">{selected.description}</p>
              <Button onClick={run} disabled={running} className={FOCUS_RING}>
                <Play className="mr-2 h-4 w-4" aria-hidden="true" />
                {running ? 'Executando…' : 'Enviar requisição'}
              </Button>
              {result && (
                <div
                  role="status"
                  className={cn(
                    'rounded-xl border p-3',
                    result.ok
                      ? 'border-emerald-500/30 bg-emerald-500/5'
                      : 'border-destructive/30 bg-destructive/5',
                  )}
                >
                  <p
                    className={cn(
                      'text-xs font-black',
                      result.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-destructive',
                    )}
                  >
                    {result.ok ? 'Sucesso' : 'Falha'} · HTTP {result.status || '—'}
                  </p>
                  <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-muted/50 p-3 font-mono text-[11px] text-foreground">
                    {result.body}
                  </pre>
                  {!result.ok && result.status === 401 && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      401: a rota exige sessão de administrador — verifique se você está logado como
                      admin neste navegador (a sessão vai no header Authorization).
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Dialog: Chaves e documentação */}
      <Dialog open={keysOpen} onOpenChange={setKeysOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Chaves e documentação</DialogTitle>
            <DialogDescription>Como autenticar nas rotas do backend do portal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-muted-foreground">
            <p>
              <strong className="text-foreground">Sessão admin:</strong> ao usar o API Explorer
              logado como administrador, as chamadas já saem autenticadas (header Authorization do
              navegador) — nenhuma chave é necessária para testar.
            </p>
            <p>
              <strong className="text-foreground">API Key (x-api-key):</strong> integrações externas
              podem enviar uma chave no header <code className="font-mono">x-api-key</code>.
              Informe-a acima para que o Explorer a inclua nas chamadas de teste.
            </p>
            <p>
              <strong className="text-foreground">Tokens MCP:</strong> para conectar assistentes de
              IA (Claude, Cursor, ChatGPT…) gere tokens dedicados na página Autorizações.
            </p>
            <div className="rounded-xl border bg-muted/40 p-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                URL base do backend
              </p>
              <code className="mt-1 block break-all font-mono text-[11px] font-bold text-foreground">
                {import.meta.env.VITE_POCKETBASE_URL || 'mesma origem do preview'}
              </code>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default DeveloperApiExplorer
