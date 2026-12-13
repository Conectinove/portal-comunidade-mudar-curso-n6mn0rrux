// Painel de Notificações Agendadas — Frente 4 (/gestao)
// Cria/lista/exclui agendamentos do sino via hook pocketbase/hooks/scheduled_notifications.js:
//   GET    /backend/v1/notifications/scheduled
//   POST   /backend/v1/notifications/scheduled  { title, message, scheduled_at }
//   DELETE /backend/v1/notifications/scheduled?id=X
// A entrega acontece no cron */5 do hook, criando registros em `notifications`
// (sino do Layout + push do push_notify.js).
import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, BellRing, Trash2, RefreshCw, Loader2, Send } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'

interface ScheduledNotificationItem {
  id: string
  title: string
  message: string
  scheduled_at: string | null
  sent: boolean
  sent_at: string | null
  created: string | null
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    'T' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  )
}

export function NotificacoesAgendadasPanel() {
  const { toast } = useToast()
  const [items, setItems] = useState<ScheduledNotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [when, setWhen] = useState('')
  const [creating, setCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await pb.send('/backend/v1/notifications/scheduled', { method: 'GET' })
      const data = res as { items?: ScheduledNotificationItem[] }
      setItems(data.items || [])
    } catch (err) {
      console.error('[notificacoes-agendadas] erro ao listar:', err)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar as notificações agendadas.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load])

  async function create() {
    if (!title.trim() || !when) {
      toast({
        title: 'Preencha os campos',
        description: 'Título e data/hora são obrigatórios.',
        variant: 'destructive',
      })
      return
    }
    setCreating(true)
    try {
      // datetime-local vem sem fuso — interpreta no horário local do admin
      const scheduledIso = new Date(when).toISOString()
      const res = await pb.send('/backend/v1/notifications/scheduled', {
        method: 'POST',
        body: { title: title.trim(), message: message.trim(), scheduled_at: scheduledIso },
      })
      const data = res as { success?: boolean; message?: string }
      toast({
        title: data.success ? 'Notificação agendada' : 'Atenção',
        description: data.message || 'Agendamento criado.',
        variant: data.success ? 'default' : 'destructive',
      })
      if (data.success) {
        setTitle('')
        setMessage('')
        setWhen('')
      }
      load()
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro',
        description: 'Falha ao criar o agendamento.',
        variant: 'destructive',
      })
    } finally {
      setCreating(false)
    }
  }

  async function remove(id: string) {
    setDeletingId(id)
    try {
      await pb.send('/backend/v1/notifications/scheduled?id=' + encodeURIComponent(id), {
        method: 'DELETE',
      })
      toast({ title: 'Agendamento excluído.' })
      load()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro', description: 'Falha ao excluir.', variant: 'destructive' })
    } finally {
      setDeletingId(null)
    }
  }

  const pending = items.filter((i) => !i.sent)
  const sent = items.filter((i) => i.sent)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-violet-500" />
          <CardTitle className="text-base font-black">Notificações agendadas (sino)</CardTitle>
          <Badge variant="secondary" className="font-normal">
            {pending.length} pendente(s) · {sent.length} enviada(s)
          </Badge>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={'mr-1 h-4 w-4' + (loading ? ' animate-spin' : '')} />
          Recarregar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Formulário de agendamento */}
        <div className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="sched-notif-title">Título</Label>
            <Input
              id="sched-notif-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Ex.: Aula ao vivo hoje às 20h"
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="sched-notif-message">Mensagem</Label>
            <Textarea
              id="sched-notif-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Texto que aparece no sino do aluno."
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sched-notif-when">Data e hora do envio</Label>
            <Input
              id="sched-notif-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={create} disabled={creating || !title.trim() || !when}>
              {creating ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1 h-4 w-4" />
              )}
              Agendar
            </Button>
          </div>
        </div>

        {/* Lista */}
        {loading && items.length === 0 ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma notificação agendada ainda. Crie a primeira acima — ela chega no sino do aluno
            na hora marcada (entrega a cada 5 minutos).
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((i) => (
              <div
                key={i.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-bold">
                    <BellRing className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-hidden="true" />
                    {i.title}
                  </p>
                  {i.message && (
                    <p className="truncate text-xs text-muted-foreground">{i.message}</p>
                  )}
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Agendada para{' '}
                    {i.scheduled_at ? new Date(i.scheduled_at).toLocaleString('pt-BR') : '—'}
                    {i.sent && i.sent_at
                      ? ' · enviada em ' + new Date(i.sent_at).toLocaleString('pt-BR')
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {i.sent ? (
                    <Badge variant="secondary" className="gap-1">
                      Enviada
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1">
                      Pendente
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={'Excluir agendamento ' + i.title}
                    onClick={() => remove(i.id)}
                    disabled={deletingId === i.id}
                    className="h-8 w-8 text-destructive hover:text-destructive"
                  >
                    {deletingId === i.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default NotificacoesAgendadasPanel
