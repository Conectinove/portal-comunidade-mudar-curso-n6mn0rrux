/**
 * Seção "Ferramentas MCP" (aba Integrações em /comunidade/configuracoes).
 * Cartão de status + lista das 16 tools do MCP do ConectInove + console de consulta.
 * Tools de escrita exigem confirmação; leads criados são gravados em crm_leads pelo backend.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  Plug,
  RefreshCw,
  Server,
  Terminal,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'
import { callMcpTool, listMcpTools, type McpTool } from '@/lib/mcpClient'

/** Entrada do histórico de chamadas MCP da sessão (console do painel). */
type McpCallLogEntry = {
  id: string
  tool: string
  toolTitle: string
  ok: boolean
  at: Date
  resumo: string
}

type McpStatus = {
  state: 'idle' | 'testing' | 'ok' | 'fail'
  message: string
  issuer: string
  ambiente: string
}

const EMPTY_RESULT = 'Escolha uma ferramenta e clique em Executar para ver o resultado JSON.'

export function FerramentasMcpPanel() {
  const [status, setStatus] = useState<McpStatus>({
    state: 'idle',
    message: '',
    issuer: '',
    ambiente: '',
  })
  const [tools, setTools] = useState<McpTool[]>([])
  const [toolsLoaded, setToolsLoaded] = useState(false)
  const [selectedTool, setSelectedTool] = useState<string>('')
  const [paramValues, setParamValues] = useState<Record<string, string>>({})
  const [running, setRunning] = useState(false)
  const [resultJson, setResultJson] = useState<string>(EMPTY_RESULT)
  const [confirmTool, setConfirmTool] = useState<McpTool | null>(null)
  const [showTools, setShowTools] = useState(true)
  const [history, setHistory] = useState<McpCallLogEntry[]>([])

  const loadTools = useCallback(async (announce: boolean) => {
    const res = await listMcpTools()
    setTools(res.tools)
    setToolsLoaded(true)
    setSelectedTool((prev) =>
      prev && res.tools.some((t) => t.name === prev) ? prev : res.tools[0]?.name || '',
    )
    if (announce) {
      if (res.ok) {
        toast.success(`Catálogo MCP carregado: ${res.tools.length} ferramentas do servidor.`)
      } else {
        toast.warning(res.message || 'Servidor MCP não respondeu; exibindo catálogo local.')
      }
    }
    return res
  }, [])

  useEffect(() => {
    void loadTools(true)
  }, [loadTools])

  const pushHistory = useCallback((entry: Omit<McpCallLogEntry, 'id' | 'at'>) => {
    setHistory((prev) =>
      [
        { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: new Date() },
        ...prev,
      ].slice(0, 20),
    )
  }, [])

  const runTool = useCallback(
    async (tool: McpTool, args: Record<string, string>) => {
      setRunning(true)
      try {
        const res = await callMcpTool(tool.name, args)
        const resumo = res.sucesso ? 'OK' : res.mensagem || 'Erro na execução'
        pushHistory({ tool: tool.name, toolTitle: tool.title, ok: res.sucesso, resumo })
        if (res.sucesso) {
          const extra =
            res.lead_gravado && res.lead_gravado.gravado
              ? '\n\n✔ Lead também gravado no CRM do portal (crm_leads, id ' +
                res.lead_gravado.lead_id +
                ').'
              : res.lead_gravado && res.lead_gravado.duplicado
                ? '\n\nℹ Lead já existia no CRM do portal (idempotência por e-mail+telefone).'
                : ''
          setResultJson(JSON.stringify(res.data ?? res, null, 2) + extra)
          toast.success(`Ferramenta "${tool.title}" executada com sucesso.`)
        } else {
          setResultJson(JSON.stringify({ erro: res.mensagem, detalhe: res.data ?? null }, null, 2))
          toast.error(res.mensagem || 'A ferramenta MCP retornou erro.')
        }
      } catch (err: any) {
        pushHistory({
          tool: tool.name,
          toolTitle: tool.title,
          ok: false,
          resumo: err?.message || 'Falha de rede/proxy na chamada MCP',
        })
        setResultJson(
          JSON.stringify({ erro: err?.message || 'Falha inesperada na chamada MCP.' }, null, 2),
        )
        toast.error(err?.message || 'Falha inesperada na chamada MCP.')
      } finally {
        setRunning(false)
      }
    },
    [pushHistory],
  )

  const handleTestConnection = useCallback(async () => {
    setStatus((prev) => ({ ...prev, state: 'testing', message: 'Testando conexão…' }))
    const healthTool =
      tools.find((t) => t.name === 'healthcheck_status') ||
      tools.find((t) => t.name === 'status') ||
      tools.find((t) => t.name.includes('health')) ||
      null

    if (!healthTool) {
      setStatus({
        state: 'fail',
        message: 'Nenhuma ferramenta de healthcheck disponível no servidor MCP.',
        issuer: '',
        ambiente: '',
      })
      return
    }

    try {
      const res = await callMcpTool(healthTool.name, {})
      if (res.sucesso) {
        const payload = (res.data ?? {}) as Record<string, any>
        const inner =
          (typeof payload.text === 'string' ? safeJsonParse(payload.text) : null) ||
          (Array.isArray(payload.content) ? safeJsonParse(payload.content[0]?.text) : null) ||
          payload
        setStatus({
          state: 'ok',
          message: 'Servidor MCP do ConectInove respondendo.',
          issuer: String(
            inner?.issuer || inner?.emissor || payload.issuer || 'ConectInove / Escola Avançada',
          ),
          ambiente: String(inner?.ambiente || inner?.environment || payload.ambiente || 'produção'),
        })
        toast.success('Conexão com o MCP do ConectInove OK!')
      } else {
        setStatus({
          state: 'fail',
          message: res.mensagem || 'O servidor MCP não respondeu ao healthcheck.',
          issuer: '',
          ambiente: '',
        })
        toast.error(res.mensagem || 'Falha na conexão com o servidor MCP.')
      }
    } catch (err: any) {
      setStatus({
        state: 'fail',
        message: err?.message || 'Erro inesperado ao testar a conexão.',
        issuer: '',
        ambiente: '',
      })
    }
  }, [tools])

  const currentTool = tools.find((t) => t.name === selectedTool) || null

  const handleExecuteClick = () => {
    if (!currentTool || running) return
    const missing = currentTool.params.filter((p) => p.required && !paramValues[p.name]?.trim())
    if (missing.length > 0) {
      toast.error(`Preencha os campos obrigatórios: ${missing.map((p) => p.name).join(', ')}.`)
      return
    }
    if (currentTool.writable) {
      setConfirmTool(currentTool)
      return
    }
    void runTool(currentTool, buildArgs(currentTool, paramValues))
  }

  return (
    <div className="space-y-4">
      {/* Cartão de status */}
      <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs dark:border-violet-900/40 dark:bg-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
              <Plug className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Ferramentas MCP — ConectInove</h3>
              <p className="text-xs text-muted-foreground">
                Servidor MCP da Escola Avançada, acessado pelo portal via proxy seguro no backend.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => void handleTestConnection()}
              disabled={status.state === 'testing'}
              className="h-9 rounded-xl bg-sky-600 text-xs font-bold text-white hover:bg-sky-700"
            >
              {status.state === 'testing' ? (
                <LoaderCircle className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Server className="mr-1 h-4 w-4" />
              )}
              Testar conexão
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadTools(true)}
              className="h-9 rounded-xl text-xs font-bold"
            >
              <RefreshCw className="mr-1 h-3.5 w-3.5" />
              Recarregar
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {status.state === 'idle' && (
            <Badge variant="outline" className="rounded-lg text-[11px] font-bold">
              Não testado
            </Badge>
          )}
          {status.state === 'testing' && (
            <Badge className="rounded-lg bg-amber-100 text-[11px] font-bold text-amber-700">
              Testando…
            </Badge>
          )}
          {status.state === 'ok' && (
            <Badge className="rounded-lg bg-emerald-100 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="mr-1 h-3 w-3" /> Online
            </Badge>
          )}
          {status.state === 'fail' && (
            <Badge className="rounded-lg bg-rose-100 text-[11px] font-bold text-rose-700">
              <XCircle className="mr-1 h-3 w-3" /> Offline
            </Badge>
          )}
          {status.issuer && (
            <span className="text-xs text-muted-foreground">
              Emissor: <strong className="text-foreground">{status.issuer}</strong>
            </span>
          )}
          {status.ambiente && (
            <span className="text-xs text-muted-foreground">
              Ambiente: <strong className="text-foreground">{status.ambiente}</strong>
            </span>
          )}
        </div>
        {status.message && (
          <p
            className={cn(
              'mt-2 text-xs',
              status.state === 'fail'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-muted-foreground',
            )}
          >
            {status.message}
          </p>
        )}
      </div>

      {/* Lista das ferramentas */}
      <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs dark:border-violet-900/40 dark:bg-card">
        <button
          type="button"
          onClick={() => setShowTools((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div>
            <h3 className="text-sm font-black text-foreground">
              Ferramentas disponíveis ({tools.length})
            </h3>
            <p className="text-xs text-muted-foreground">
              16 ferramentas do servidor MCP do ConectInove, com badge de permissão.
            </p>
          </div>
          <ChevronDown className={cn('h-4 w-4 transition-transform', showTools && 'rotate-180')} />
        </button>

        {showTools && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {tools.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => {
                  setSelectedTool(t.name)
                  setParamValues({})
                  setResultJson(EMPTY_RESULT)
                }}
                className={cn(
                  'rounded-xl border p-3 text-left transition',
                  selectedTool === t.name
                    ? 'border-sky-400 bg-sky-50/60 dark:border-sky-700 dark:bg-sky-950/20'
                    : 'border-slate-200 hover:border-sky-200 hover:bg-sky-50/30 dark:border-slate-800 dark:hover:border-sky-900',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">{t.title}</span>
                  <Badge
                    className={cn(
                      'shrink-0 rounded-md text-[10px] font-bold',
                      t.writable
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
                    )}
                  >
                    {t.writable ? 'Pode modificar dados' : 'Somente leitura'}
                  </Badge>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                  {t.description}
                </p>
                <span className="mt-1 block font-mono text-[10px] text-sky-600 dark:text-sky-400">
                  {t.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Console de consulta */}
      <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-xs dark:border-violet-900/40 dark:bg-card">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-sky-600" />
          <h3 className="text-sm font-black text-foreground">Console de consulta MCP</h3>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Escolha uma ferramenta, preencha os parâmetros e execute. Ferramentas de escrita pedem
          confirmação; leads criados também são gravados no CRM do portal.
        </p>

        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Ferramenta</label>
            <select
              value={selectedTool}
              onChange={(e) => {
                setSelectedTool(e.target.value)
                setParamValues({})
                setResultJson(EMPTY_RESULT)
              }}
              className="h-10 w-full rounded-xl border border-input bg-transparent px-3 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-sky-500 dark:bg-card"
            >
              {tools.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.title} ({t.writable ? 'escrita' : 'leitura'})
                </option>
              ))}
            </select>
          </div>

          {currentTool && currentTool.params.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {currentTool.params.map((p) => (
                <div key={p.name} className="space-y-1">
                  <label className="text-xs font-bold text-foreground">
                    {p.name}
                    {p.required && <span className="ml-0.5 text-rose-500">*</span>}
                  </label>
                  {p.enumValues && p.enumValues.length > 0 ? (
                    <select
                      value={paramValues[p.name] || ''}
                      onChange={(e) =>
                        setParamValues((prev) => ({ ...prev, [p.name]: e.target.value }))
                      }
                      className="h-10 w-full rounded-xl border border-input bg-transparent px-3 text-xs dark:bg-card"
                    >
                      <option value="">— selecione —</option>
                      {p.enumValues.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      value={paramValues[p.name] || ''}
                      onChange={(e) =>
                        setParamValues((prev) => ({ ...prev, [p.name]: e.target.value }))
                      }
                      placeholder={p.description || p.name}
                      className="rounded-xl text-xs"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {currentTool?.writable && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Esta ferramenta grava dados. Ao executar, o lead também será persistido no CRM do
                portal (idempotente por e-mail + telefone). Uma confirmação será pedida no clique.
              </span>
            </div>
          )}

          <Button
            type="button"
            onClick={handleExecuteClick}
            disabled={running || !currentTool}
            className="h-10 rounded-xl bg-sky-600 text-xs font-bold text-white hover:bg-sky-700"
          >
            {running ? (
              <LoaderCircle className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Terminal className="mr-1 h-4 w-4" />
            )}
            Executar ferramenta
          </Button>

          <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 dark:border-slate-800">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              Resultado JSON
            </p>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-emerald-300">
              {resultJson}
            </pre>
          </div>

          {history.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Histórico da sessão ({history.length})
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setHistory([])}
                  className="h-6 rounded-md px-2 text-[10px] font-bold text-slate-500 hover:text-slate-700"
                >
                  Limpar
                </Button>
              </div>
              <ul className="max-h-56 space-y-1.5 overflow-auto">
                {history.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900/40"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {h.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500 dark:text-rose-400" />
                      )}
                      <span className="truncate font-bold text-foreground">{h.toolTitle}</span>
                      <span className="truncate font-mono text-[10px] text-muted-foreground">
                        {h.tool}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          'max-w-[240px] truncate text-[10px]',
                          h.ok
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-600 dark:text-rose-400',
                        )}
                        title={h.resumo}
                      >
                        {h.resumo}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {h.at.toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Confirmação para ferramentas de escrita */}
      <AlertDialog
        open={Boolean(confirmTool)}
        onOpenChange={(open) => !open && setConfirmTool(null)}
      >
        <AlertDialogContent className="rounded-3xl p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-base font-black text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              Esta ferramenta grava dados
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              A ferramenta <strong className="font-mono">{confirmTool?.name}</strong> modificará
              dados no portal ConectInove e o lead também será gravado no CRM do portal. Deseja
              continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl text-xs font-bold">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!confirmTool) return
                void runTool(confirmTool, buildArgs(confirmTool, paramValues))
                setConfirmTool(null)
              }}
              className="rounded-xl bg-amber-600 text-xs font-bold text-white hover:bg-amber-700"
            >
              Sim, executar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function buildArgs(tool: McpTool, values: Record<string, string>): Record<string, string> {
  const args: Record<string, string> = {}
  for (const p of tool.params) {
    const v = (values[p.name] || '').trim()
    if (v) args[p.name] = v
  }
  return args
}

function safeJsonParse(s: unknown): Record<string, any> | null {
  if (typeof s !== 'string') return null
  try {
    const parsed = JSON.parse(s)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}
