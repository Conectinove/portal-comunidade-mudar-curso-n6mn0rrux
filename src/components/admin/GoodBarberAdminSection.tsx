import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SkeletonCardRows, EmptyState } from '@/components/design/PortalPrimitives'
import {
  GbAdvancedSettingsTab,
  GbBuilderKeyField,
} from '@/components/admin/GoodBarberAdvancedSettingsTab'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import type { UserRecord } from '@/lib/roles'

const GB_BASE = '/backend/v1/goodbarber'

interface GbError {
  error: string
  error_code?: number
}

async function gbCall<T>(path: string, init?: { method?: string; body?: any }): Promise<T> {
  try {
    const res = await pb.send<T>(`${GB_BASE}${path}`, {
      method: init?.method || 'GET',
      body: init?.body,
    })
    return res
  } catch (err: any) {
    const code = err?.response?.error_code ?? err?.data?.error_code
    const msg = err?.response?.error ?? err?.data?.error ?? err?.message
    throw {
      error: msg || 'Erro inesperado ao chamar a API GoodBarber.',
      error_code: code,
    } as GbError
  }
}

function gbErrorMessage(err: GbError): string {
  switch (err.error_code) {
    case 1999:
      return 'Falha de autenticação: o token do GoodBarber é inválido ou expirou. Gere um novo no back office do GoodBarber e salve na aba Configuração.'
    case 1998:
      return 'Permissão negada: o token não tem permissão para esta operação. Verifique os escopos concedidos no back office do GoodBarber.'
    default:
      return err.error || 'Erro inesperado ao chamar a API do GoodBarber.'
  }
}

interface Prospect {
  id: string
  name?: string
  email?: string
  created_at?: string
  note?: string
}

interface GbGroup {
  id: string
  name: string
  members_count?: number
}

interface GbStats {
  downloads: { total: number; history: { date: string; count: number }[] }
  page_views: { total: number; by_weekday: { weekday: string; count: number }[] }
  sessions: { total: number; avg_session_time: number }
}

type TabKey = 'configuracao' | 'config_avancada' | 'prospects' | 'grupos' | 'push' | 'estatisticas'

export function GoodBarberAdminSection({
  user,
  webzineId,
}: {
  user: UserRecord
  webzineId: string
}) {
  const [tab, setTab] = useState<TabKey>('configuracao')

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)} className="w-full">
      <TabsList className="flex flex-wrap h-auto gap-1">
        <TabsTrigger value="configuracao">Configuração</TabsTrigger>
        <TabsTrigger value="config_avancada">Configurações avançadas</TabsTrigger>
        <TabsTrigger value="prospects">Prospects</TabsTrigger>
        <TabsTrigger value="grupos">Grupos</TabsTrigger>
        <TabsTrigger value="push">Push</TabsTrigger>
        <TabsTrigger value="estatisticas">Estatísticas</TabsTrigger>
      </TabsList>

      <TabsContent value="configuracao" className="mt-4">
        <ConfigTab webzineId={webzineId} />
      </TabsContent>
      <TabsContent value="config_avancada" className="mt-4">
        <GbAdvancedSettingsTab />
      </TabsContent>
      <TabsContent value="prospects" className="mt-4">
        <ProspectsTab webzineId={webzineId} />
      </TabsContent>
      <TabsContent value="grupos" className="mt-4">
        <GroupsTab webzineId={webzineId} />
      </TabsContent>
      <TabsContent value="push" className="mt-4">
        <PushTab user={user} webzineId={webzineId} />
      </TabsContent>
      <TabsContent value="estatisticas" className="mt-4">
        <StatsTab webzineId={webzineId} />
      </TabsContent>
    </Tabs>
  )
}

/* ---------- Aba Configuração ---------- */

function ConfigTab({ webzineId }: { webzineId: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Integração ativa</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 p-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold text-emerald-800 dark:text-emerald-200">
              Integração GoodBarber configurada
            </p>
            <p className="text-emerald-700 dark:text-emerald-300 mt-0.5">
              Webzine <span className="font-mono font-bold">{webzineId}</span>. O token é guardado
              no servidor e usado apenas pelos hooks de backend. Use “Testar conexão” no topo desta
              página para validar a autenticação.
            </p>
          </div>
        </div>
        <div className="rounded-lg border p-4 space-y-3">
          <GbBuilderKeyField />
        </div>
        <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
          <li>Prospects: captura de leads do app GoodBarber (lista paginada e nota interna).</li>
          <li>Grupos: comunidades criadas no app.</li>
          <li>Push: envio de notificação para todos os usuários ou por grupos.</li>
          <li>Estatísticas: downloads, page views e sessões dos últimos 30 dias.</li>
          <li>
            Configurações avançadas: aparência, layout e navegação do app (gbsettings) via Builder
            API "My App" — aba ao lado.
          </li>
        </ul>
      </CardContent>
    </Card>
  )
}

/* ---------- Aba Prospects ---------- */

function ProspectsTab({ webzineId }: { webzineId: string }) {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Prospect | null>(null)
  const [editNote, setEditNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)

  const load = useCallback(
    async (p: number) => {
      setLoading(true)
      setError(null)
      try {
        const res = await gbCall<{ items: Prospect[]; page: number; total_pages: number }>(
          `/prospects?webzine_id=${encodeURIComponent(webzineId)}&page=${p}`,
        )
        setProspects(res.items || [])
        setTotalPages(res.total_pages || 1)
      } catch (err: any) {
        setError(gbErrorMessage(err))
        setProspects([])
      } finally {
        setLoading(false)
      }
    },
    [webzineId],
  )

  useEffect(() => {
    load(page)
  }, [load, page])

  const handleSaveNote = async () => {
    if (!editing) return
    setSavingNote(true)
    try {
      await gbCall(`/prospect/${editing.id}`, {
        method: 'PATCH',
        body: { note: editNote },
      })
      toast.success('Nota interna atualizada com sucesso!')
      setEditing(null)
      await load(page)
    } catch (err: any) {
      toast.error(gbErrorMessage(err))
    } finally {
      setSavingNote(false)
    }
  }

  if (loading) {
    return <SkeletonCardRows rows={5} />
  }

  if (error) {
    return (
      <EmptyState
        icon={<AlertTriangle className="h-10 w-10 text-amber-500" />}
        title="Não foi possível carregar os prospects"
        description={error}
        action={
          <Button variant="outline" onClick={() => load(page)} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Tentar novamente
          </Button>
        }
      />
    )
  }

  if (prospects.length === 0) {
    return (
      <EmptyState
        icon={<Users className="h-10 w-10 text-violet-500" />}
        title="Nenhum prospect encontrado"
        description="Quando alguém demonstrar interesse no app GoodBarber, o lead aparecerá aqui."
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/60">
            <tr>
              <th className="text-left font-bold px-4 py-2.5">Nome</th>
              <th className="text-left font-bold px-4 py-2.5">E-mail</th>
              <th className="text-left font-bold px-4 py-2.5">Data</th>
              <th className="text-left font-bold px-4 py-2.5">Nota interna</th>
              <th className="text-right font-bold px-4 py-2.5">Ações</th>
            </tr>
          </thead>
          <tbody>
            {prospects.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="px-4 py-2.5 font-medium">{p.name || '—'}</td>
                <td className="px-4 py-2.5">{p.email || '—'}</td>
                <td className="px-4 py-2.5 text-muted-foreground">
                  {p.created_at ? new Date(p.created_at).toLocaleDateString('pt-BR') : '—'}
                </td>
                <td className="px-4 py-2.5 max-w-[220px] truncate">{p.note || '—'}</td>
                <td className="px-4 py-2.5 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(p)
                      setEditNote(p.note || '')
                    }}
                  >
                    Editar nota
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Página {page} de {totalPages}
        </p>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </Button>
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar nota interna</DialogTitle>
            <DialogDescription>
              {editing?.name} ({editing?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="gb-note">Nota interna</Label>
            <Textarea
              id="gb-note"
              rows={4}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Ex.: lead quente — entrou em contato pelo WhatsApp em 12/03"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveNote} disabled={savingNote} className="gap-1.5">
              {savingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Salvar nota
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ---------- Aba Grupos ---------- */

function GroupsTab({ webzineId }: { webzineId: string }) {
  const [groups, setGroups] = useState<GbGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await gbCall<{ items: GbGroup[] }>(
        `/groups?webzine_id=${encodeURIComponent(webzineId)}`,
      )
      setGroups(res.items || [])
    } catch (err: any) {
      setError(gbErrorMessage(err))
      setGroups([])
    } finally {
      setLoading(false)
    }
  }, [webzineId])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <SkeletonCardRows rows={4} />

  if (error) {
    return (
      <EmptyState
        icon={<AlertTriangle className="h-10 w-10 text-amber-500" />}
        title="Não foi possível carregar os grupos"
        description={error}
        action={
          <Button variant="outline" onClick={load} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Tentar novamente
          </Button>
        }
      />
    )
  }

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Users className="h-10 w-10 text-violet-500" />}
        title="Nenhum grupo encontrado"
        description="Crie grupos no app GoodBarber e eles aparecerão aqui."
      />
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((g) => (
        <Card key={g.id}>
          <CardContent className="pt-5">
            <p className="font-bold">{g.name}</p>
            {typeof g.members_count === 'number' && (
              <p className="text-xs text-muted-foreground mt-1">
                {g.members_count} {g.members_count === 1 ? 'membro' : 'membros'}
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/* ---------- Aba Push ---------- */

function PushTab({ user, webzineId }: { user: UserRecord; webzineId: string }) {
  const [groups, setGroups] = useState<GbGroup[]>([])
  const [selectedGroups, setSelectedGroups] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingGroups, setLoadingGroups] = useState(true)

  useEffect(() => {
    const loadGroups = async () => {
      setLoadingGroups(true)
      try {
        const res = await gbCall<{ items: GbGroup[] }>(
          `/groups?webzine_id=${encodeURIComponent(webzineId)}`,
        )
        setGroups(res.items || [])
      } catch {
        // Sem grupos, o push fica apenas para "todos"
        setGroups([])
      } finally {
        setLoadingGroups(false)
      }
    }
    loadGroups()
  }, [webzineId])

  const handleSend = async (target: 'all' | 'groups') => {
    if (!title.trim() || !message.trim()) {
      toast.error('Preencha o título e a mensagem da notificação.')
      return
    }
    if (target === 'groups' && selectedGroups.length === 0) {
      toast.error('Selecione pelo menos um grupo.')
      return
    }
    setSending(true)
    try {
      if (target === 'all') {
        await gbCall('/push/all', {
          method: 'POST',
          body: { webzine_id: webzineId, title, message, platform: 'all' },
        })
      } else {
        await gbCall('/push/groups', {
          method: 'POST',
          body: {
            webzine_id: webzineId,
            title,
            message,
            platform: 'all',
            group_ids: selectedGroups,
          },
        })
      }
      toast.success('Notificação criada com sucesso! Ela será entregue em instantes.')
      setTitle('')
      setMessage('')
      setSelectedGroups([])
    } catch (err: any) {
      toast.error(gbErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Enviar para todos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="gb-push-title-all">Título</Label>
            <Input
              id="gb-push-title-all"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Nova aula disponível!"
              maxLength={140}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gb-push-msg-all">Mensagem</Label>
            <Textarea
              id="gb-push-msg-all"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ex.: A aula de Excel Avançado acaba de ser publicada. Confira!"
              maxLength={500}
            />
          </div>
          <Button
            onClick={() => handleSend('all')}
            disabled={sending}
            className="gap-1.5 w-full sm:w-auto"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Enviar para todos
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Enviar por grupos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingGroups ? (
            <SkeletonCardRows rows={2} />
          ) : groups.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum grupo disponível. Crie grupos no GoodBarber para enviar notificações
              segmentadas.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const selected = selectedGroups.includes(g.id)
                return (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() =>
                      setSelectedGroups((prev) =>
                        selected ? prev.filter((id) => id !== g.id) : [...prev, g.id],
                      )
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                      selected
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-border bg-background text-foreground hover:bg-muted'
                    }`}
                  >
                    {g.name}
                  </button>
                )
              })}
            </div>
          )}
          <Button
            onClick={() => handleSend('groups')}
            disabled={sending || loadingGroups || groups.length === 0}
            className="gap-1.5"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Enviar para grupos selecionados
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Aba Estatísticas ---------- */

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

function StatsTab({ webzineId }: { webzineId: string }) {
  const [stats, setStats] = useState<GbStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await gbCall<GbStats>(
        `/stats?webzine_id=${encodeURIComponent(webzineId)}&days=30`,
      )
      setStats(res)
    } catch (err: any) {
      setError(gbErrorMessage(err))
      setStats(null)
    } finally {
      setLoading(false)
    }
  }, [webzineId])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <SkeletonCardRows rows={5} />

  if (error) {
    return (
      <EmptyState
        icon={<AlertTriangle className="h-10 w-10 text-amber-500" />}
        title="Não foi possível carregar as estatísticas"
        description={error}
        action={
          <Button variant="outline" onClick={load} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Tentar novamente
          </Button>
        }
      />
    )
  }

  if (!stats) return null

  const maxDownloads = Math.max(1, ...stats.downloads.history.map((d) => d.count))
  const maxViews = Math.max(1, ...stats.page_views.by_weekday.map((d) => d.count))

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Downloads (30 dias)
            </p>
            <p className="text-3xl font-black mt-1">{stats.downloads.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Page views (30 dias)
            </p>
            <p className="text-3xl font-black mt-1">{stats.page_views.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Sessões (30 dias)
            </p>
            <p className="text-3xl font-black mt-1">{stats.sessions.total}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tempo médio: {stats.sessions.avg_session_time}s
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" /> Downloads por dia (últimos 30 dias)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.downloads.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem dados de downloads no período.</p>
          ) : (
            <div className="flex items-end gap-1 h-32">
              {stats.downloads.history.map((d) => (
                <div
                  key={d.date}
                  className="flex-1 flex flex-col items-center gap-1"
                  title={`${d.date}: ${d.count}`}
                >
                  <div
                    className="w-full rounded-t bg-violet-500/80"
                    style={{ height: `${Math.max(4, (d.count / maxDownloads) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Page views por dia da semana</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {stats.page_views.by_weekday.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem dados de page views no período.</p>
          ) : (
            stats.page_views.by_weekday.map((d) => (
              <div key={d.weekday} className="flex items-center gap-3">
                <span className="w-20 text-xs font-bold text-muted-foreground">{d.weekday}</span>
                <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-violet-500"
                    style={{ width: `${(d.count / maxViews) * 100}%` }}
                  />
                </div>
                <span className="w-14 text-right text-xs font-bold">{d.count}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
