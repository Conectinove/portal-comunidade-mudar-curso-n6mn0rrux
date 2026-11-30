/**
 * Página "Autorizações" — Servidor MCP do portal Mudar Curso.
 * Réplica da página homônima do Carrossel Studio, adaptada (PT-BR).
 * Acesso: apenas administradores (a mesma regra de quem gera tokens).
 */

import { useCallback, useEffect, useState } from 'react'
import {
  KeyRound,
  Copy,
  Check,
  Plus,
  ShieldAlert,
  RefreshCw,
  Bot,
  Plug,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { toast } from 'sonner'

import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { McpConnectionTester } from '@/components/community/McpConnectionTester'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  mcpTokensService,
  MCP_CONNECTOR_EXAMPLE,
  MCP_ENV_EXAMPLE,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_NAME,
  MCP_SERVER_URL,
  MCP_TOOLS,
  MCP_TRANSPORT,
} from '@/lib/mcpTokensService'
import type { McpTokenCreated, McpTokenItem } from '@/lib/mcpTokensService'
import { ConnectorButton } from '@/components/skip/ConnectorButton'

/* ============================== helpers ============================== */

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(label ? `${label} copiado` : 'Copiado')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar.')
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Copiado' : label || 'Copiar'}
    </Button>
  )
}

/* ============================== página ============================== */

export default function Autorizacoes() {
  const [tokens, setTokens] = useState<McpTokenItem[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [created, setCreated] = useState<McpTokenCreated | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)

  const { user } = useAuth()
  const permissions = getUserPermissions(user)
  const isAdmin = permissions.isAdminMaster

  const load = useCallback(async () => {
    try {
      const items = await mcpTokensService.list()
      setTokens(items)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao carregar tokens')
      setTokens([])
    }
  }, [])

  useEffect(() => {
    if (isAdmin) load()
  }, [load, isAdmin])

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast.error('Informe um nome para o token.')
      return
    }
    setCreating(true)
    try {
      const tok = await mcpTokensService.create(newName.trim())
      setCreated(tok)
      setNewName('')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao criar token')
    } finally {
      setCreating(false)
    }
  }

  const handleRevoke = async (id: string) => {
    setRevokingId(id)
    try {
      await mcpTokensService.revoke(id)
      toast.success('Token revogado. Assistentes conectados perdem o acesso imediatamente.')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao revogar token')
    } finally {
      setRevokingId(null)
    }
  }

  // Não-admin não acessa a página (mesma regra de quem gera tokens).
  if (!isAdmin) {
    return (
      <AccessDenied
        title="Acesso Restrito — Autorizações"
        description="Esta página é exclusiva para o Administrador Master do portal. Somente administradores podem gerar, listar e revogar tokens do Servidor MCP."
        requiredRole="Admin Master"
        allowedRoles={['admin_master']}
        backUrl="/comunidade"
        backLabel="Voltar para a Comunidade"
      />
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 pb-16 md:p-6">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-black text-foreground">Autorizações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Conecte assistentes de IA (Claude, Cursor, VS Code…) aos seus dados. Um token age como
          você: lê e edita apenas o que é seu.
        </p>
      </div>

      {/* Conecte um assistente de IA a este app */}
      <section className="rounded-2xl border border-violet-100 bg-card p-5 dark:border-violet-900/50">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-foreground">
              Conecte um assistente de IA a este app
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Cole o endereço abaixo dentro do ChatGPT ou do Claude e o assistente poderá agir
              dentro desta plataforma em seu nome — igual a um plugin oficial.
            </p>
          </div>
        </div>

        {/* Endereço do servidor MCP */}
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="mcp-server-url" className="text-xs font-bold text-foreground">
            Endereço do servidor MCP
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              id="mcp-server-url"
              readOnly
              value={MCP_SERVER_URL}
              className="min-w-0 flex-1 overflow-x-auto font-mono text-xs font-bold"
              aria-describedby="mcp-server-url-help"
            />
            <CopyButton text={MCP_SERVER_URL} label="Copiar" />
          </div>
          <p id="mcp-server-url-help" className="text-[11px] text-muted-foreground">
            {MCP_SERVER_NAME} · transporte {MCP_TRANSPORT} · protocolo MCP {MCP_PROTOCOL_VERSION}
          </p>
        </div>

        <McpConnectionTester createdToken={created?.token ?? null} />

        {/* Passo a passo */}
        <Tabs defaultValue="chatgpt" className="mt-5">
          <TabsList className="flex-wrap">
            <TabsTrigger value="chatgpt" className="gap-1.5">
              <Terminal className="h-3.5 w-3.5" /> ChatGPT
            </TabsTrigger>
            <TabsTrigger value="claude" className="gap-1.5">
              <Bot className="h-3.5 w-3.5" /> Claude
            </TabsTrigger>
            <TabsTrigger value="json" className="gap-1.5">
              <Plug className="h-3.5 w-3.5" /> Configuração JSON
            </TabsTrigger>
            <TabsTrigger value="env" className="gap-1.5">
              <KeyRound className="h-3.5 w-3.5" /> Variáveis de ambiente
            </TabsTrigger>
          </TabsList>
          <TabsContent value="chatgpt" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p className="font-bold text-foreground">Passo a passo no ChatGPT:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Ative o modo Desenvolvedor: Configurações → Aplicativos e Conectores → Avançado →
                Modo de desenvolvedor.
              </li>
              <li>
                Volte em Aplicativos e Conectores, clique em <strong>+ sources</strong> e depois em{' '}
                <strong>Connect more</strong>.
              </li>
              <li>
                Nomeie o conector (ex.: <code className="font-mono">Mudar Curso</code>), cole o
                endereço acima e autorize.
              </li>
            </ol>
            <p>
              Depois de autorizar, o ChatGPT consegue usar as ferramentas listadas na seção “O que
              um assistente pode fazer”.
            </p>
          </TabsContent>
          <TabsContent value="claude" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p className="font-bold text-foreground">Passo a passo no Claude:</p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Ative o modo Desenvolvedor: Configurações → Desenvolvedor → Modo de desenvolvedor.
              </li>
              <li>
                Em Conectores, clique em <strong>+ sources</strong> e depois em{' '}
                <strong>Connect more</strong>.
              </li>
              <li>
                Nomeie o conector (ex.: <code className="font-mono">Mudar Curso</code>), escolha o
                transporte HTTP, cole o endereço acima e autorize.
              </li>
            </ol>
            <p>Claude pede um token: gere um aqui mesmo, na seção Tokens abaixo.</p>
          </TabsContent>
          <TabsContent value="json" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>Configuração equivalente do conector (por exemplo, no Claude Desktop):</p>
            <pre className="overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
              {JSON.stringify(MCP_CONNECTOR_EXAMPLE, null, 2)}
            </pre>
          </TabsContent>
          <TabsContent value="env" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>Variáveis de ambiente para ferramentas de linha de comando e CI:</p>
            <pre className="overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
              {MCP_ENV_EXAMPLE}
            </pre>
          </TabsContent>
        </Tabs>

        {/* Solução de problemas */}
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
          <h3 className="text-xs font-black text-foreground">Solução de problemas</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[11px] text-muted-foreground">
            <li>
              <strong className="text-foreground">CORS ao testar do navegador:</strong> é esperado —
              o browser bloqueia o handshake direto; o ChatGPT e o Claude não passam por CORS.
            </li>
            <li>
              <strong className="text-foreground">401 sem token:</strong> servidor no ar e pedindo
              autenticação — gere um token na seção Tokens desta página.
            </li>
            <li>
              <strong className="text-foreground">Token inválido após revogar:</strong> recrie o
              token e reconecte o conector no assistente.
            </li>
          </ul>
        </div>
      </section>

      {/* Conectar conta própria — ChatGPT (OpenAI), mesmo mecanismo dos demais conectores */}
      <section className="rounded-2xl border border-emerald-100 bg-card p-5 dark:border-emerald-900/50">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-foreground">ChatGPT</h2>
              <p className="text-xs text-muted-foreground">
                Conecte a sua própria conta OpenAI (ChatGPT) para usar os recursos do portal com IA.
                A conexão é pessoal: cada usuário conecta a própria conta, como nos demais
                conectores.
              </p>
            </div>
          </div>
          <div className="min-h-[44px] shrink-0">
            <ConnectorButton toolkit="openai" name="ChatGPT" />
          </div>
        </div>
      </section>

      {/* Tokens */}
      <section className="rounded-2xl border border-violet-100 bg-card p-5 dark:border-violet-900/50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-foreground">Tokens</h2>
            <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
              O token completo aparece uma única vez, na criação. Guarde como uma senha: quem o
              tiver age como você. Se vazar, revogue aqui.
            </p>
          </div>
          <Button onClick={() => setCreating(true)} disabled={creating}>
            <Plus className="h-4 w-4" />
            Novo token
          </Button>
        </div>

        {tokens === null ? (
          <div className="mt-4">
            <SkeletonCardRows rows={3} />
          </div>
        ) : tokens.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="h-6 w-6" />}
            title="Nenhum token ainda"
            description="Nenhum token ainda. Crie o primeiro para conectar um assistente."
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" />
                Criar token
              </Button>
            }
            className="mt-4"
          />
        ) : (
          <ul className="mt-4 divide-y divide-violet-100 dark:divide-violet-900/40">
            {tokens.map((t) => (
              <li
                key={t.id}
                className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-black text-foreground">{t.name}</span>
                    {t.revoked && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold text-red-600 border-red-300"
                      >
                        revogado
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                    {t.token_prefix}…
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                  <span>criado em {formatDate(t.created)}</span>
                  <span>último uso {formatDate(t.last_used_at)}</span>
                </div>
                {!t.revoked && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => handleRevoke(t.id)}
                    disabled={revokingId === t.id}
                  >
                    {revokingId === t.id ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      'Revogar'
                    )}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* O que um assistente pode fazer */}
      <section className="rounded-2xl border border-violet-100 bg-card p-5 dark:border-violet-900/50">
        <h2 className="text-base font-black text-foreground">O que um assistente pode fazer</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Ferramentas expostas pelo servidor MCP do portal. Itens marcados como “admin” só respondem
          para tokens de administradores.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {MCP_TOOLS.map((tool) => (
            <li
              key={tool.name}
              className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50/40 p-3 dark:border-violet-900/40 dark:bg-violet-950/20"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <code className="text-xs font-black text-violet-700 dark:text-violet-300">
                    {tool.name}
                  </code>
                  {tool.readOnly && (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold text-emerald-700 border-emerald-300"
                    >
                      leitura
                    </Badge>
                  )}
                  {tool.adminOnly && (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold text-violet-700 border-violet-300"
                    >
                      admin
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{tool.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Como conectar */}
      <section className="rounded-2xl border border-violet-100 bg-card p-5 dark:border-violet-900/50">
        <h2 className="text-base font-black text-foreground">Como conectar</h2>
        <Tabs defaultValue="maestro" className="mt-3">
          <TabsList className="flex-wrap">
            <TabsTrigger value="maestro">Maestro</TabsTrigger>
            <TabsTrigger value="claude-code">Claude Code</TabsTrigger>
            <TabsTrigger value="cursor">Cursor</TabsTrigger>
            <TabsTrigger value="vscode">VS Code</TabsTrigger>
            <TabsTrigger value="claude-desktop">Claude Desktop</TabsTrigger>
          </TabsList>
          <TabsContent value="maestro" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>
              No Maestro (painel de IA do portal), ative a integração MCP e cole o endereço do
              Servidor MCP acima junto com um token gerado aqui.
            </p>
          </TabsContent>
          <TabsContent value="claude-code" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>
              Adicione ao arquivo <code className="font-mono">.mcp.json</code> na raiz do projeto:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
              {`{
  "mcpServers": {
    "mudar-curso": {
      "url": "${MCP_SERVER_URL}",
      "headers": {
        "Authorization": "Bearer SEU_TOKEN"
      }
    }
  }
}`}
            </pre>
          </TabsContent>
          <TabsContent value="cursor" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>
              Em Configurações → MCP, clique em “Add MCP server”, nomeie, escolha o tipo
              <code className="mx-1 font-mono">HTTP</code> e cole a URL + header de autorização.
            </p>
            <pre className="overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
              {`URL: ${MCP_SERVER_URL}
Header: Authorization: Bearer SEU_TOKEN`}
            </pre>
          </TabsContent>
          <TabsContent value="vscode" className="mt-3 space-y-2 text-xs text-muted-foreground">
            <p>
              Adicione ao arquivo <code className="font-mono">.vscode/mcp.json</code> na raiz do
              projeto:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
              {`{
  "servers": {
    "mudar-curso": {
      "type": "http",
      "url": "${MCP_SERVER_URL}",
      "headers": { "Authorization": "Bearer SEU_TOKEN" }
    }
  }
}`}
            </pre>
          </TabsContent>
          <TabsContent
            value="claude-desktop"
            className="mt-3 space-y-2 text-xs text-muted-foreground"
          >
            <p>
              Em Configurações → Developer → Edit Config, edite
              <code className="mx-1 font-mono">claude_desktop_config.json</code>:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
              {`{
   "mcpServers": {
    "mudar-curso": {
      "url": "${MCP_SERVER_URL}",
      "headers": {
        "Authorization": "Bearer SEU_TOKEN"
      }
    }
  }
}`}
            </pre>
          </TabsContent>
        </Tabs>
      </section>

      {/* Testar com cURL */}
      <section className="rounded-2xl border border-violet-100 bg-card p-5 dark:border-violet-900/50">
        <h2 className="text-base font-black text-foreground">Testar com cURL</h2>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-violet-50/60 p-3 font-mono text-[11px] text-foreground dark:bg-violet-950/30">
          {`curl -X POST ${MCP_SERVER_URL} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer SEU_TOKEN" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`}
        </pre>
        <p className="mt-2 text-xs text-muted-foreground">Sem token, responde 401.</p>
      </section>

      {/* Dialog: novo token */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo token</DialogTitle>
            <DialogDescription>
              Dê um nome para identificar o assistente que vai usar este token.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex.: Claude Code do meu notebook"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreating(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={!newName.trim() || creating}>
              {creating ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Criando…
                </>
              ) : (
                'Criar token'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: token completo (1×) */}
      <Dialog open={!!created} onOpenChange={(o) => !o && setCreated(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-500" />
              Token criado
            </DialogTitle>
            <DialogDescription>
              O token completo aparece uma única vez, na criação. Guarde como uma senha: quem o
              tiver age como você. Se vazar, revogue aqui.
            </DialogDescription>
          </DialogHeader>
          {created && (
            <div className="space-y-3">
              <code className="block break-all rounded-xl border border-amber-200 bg-amber-50/70 p-3 font-mono text-xs font-bold text-foreground dark:border-amber-900/50 dark:bg-amber-950/20">
                {created.token}
              </code>
              <CopyButton text={created.token} label="Copiar token" />
              <p className="text-[11px] text-muted-foreground">
                Depois de fechar este diálogo, só o prefixo{' '}
                <code className="font-mono">{created.token_prefix}…</code> fica visível.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
