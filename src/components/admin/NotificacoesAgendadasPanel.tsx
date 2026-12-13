// Painel de Notificações Agendadas — Frente 3 (/gestao)
// Cria/edita/cancela/duplica/exclui agendamentos (sino + e-mail opcional) via
// hook pocketbase/hooks/scheduled_notifications.js:
//   GET/POST/PUT/DELETE /backend/v1/notifications/scheduled
//   POST /backend/v1/notifications/scheduled/cancel?id=X
// A entrega acontece no cron */5 do hook: registro em `notifications` (sino do
// Layout) + e-mail transacional quando email_enabled.
import { useCallback, useEffect, useState } from 'react'
import {
  CalendarClock,
  BellRing,
  Trash2,
  RefreshCw,
  Loader2,
  Send,
  Pencil,
  Copy,
  Ban,
  AlertTriangle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  status: 'scheduled' | 'sent' | 'error' | 'cancelled' | string
  error: string
  audience: 'all' | 'admins' | string
  email_enabled: boolean
  created: string | null
}

interface SchedForm {
  id: string | null // null = criar; string = editar
  title: string
  message: string
  when: string
  audience: 'all' | 'admins'
  emailEnabled: boolean
}

const EMPTY_FORM: SchedForm = {
  id: null,
  title: '',
  message: '',
  when: '',
  audience: 'all',
  emailEnabled: false,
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

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  scheduled: { label: 'Agendada', cls: 'border-violet-300 text-violet-700 dark:text-violet-300' },
  sent: { label: 'Enviada', cls: 'border-emerald-300 text-emerald-700 dark:text-emerald-300' },
  error: { label: 'Erro', cls: 'border-red-300 text-red-700 dark:text-red-300' },
  cancelled: { label: 'Cancelada', cls: 'border-muted text-muted-foreground' },
}

export function NotificacoesAgendadasPanel() {
  const { toast } = useToast()
  const [items, setItems] = useState<ScheduledNotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<SchedForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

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

  async function save() {
    if (!form.title.trim() || !form.when) {
      toast({
        title: 'Preencha os campos',
        description: 'Título e data/hora são obrigatórios.',
        variant: 'destructive',
      })
      return
    }
    setSaving(true)
    try {
      // datetime-local vem sem fuso — interpreta no horário local do admin
      const scheduledIso = new Date(form.when).toISOString()
      const body = {
        title: form.title.trim(),
        message: form.message.trim(),
        scheduled_at: scheduledIso,
        audience: form.audience,
        email_enabled: form.emailEnabled,
      }
      const res = form.id
        ? await pb.send('/backend/v1/notifications/scheduled?id=' + encodeURIComponent(form.id), {
            method: 'PUT',
            body,
          })
        : await pb.send('/backend/v1/notifications/scheduled', { method: 'POST', body })
      const data = res as { success?: boolean; message?: string }
      toast({
        title: data.success
          ? form.id
            ? 'Agendamento atualizado'
            : 'Notificação agendada'
          : 'Atenção',
        description: data.message || 'Pronto.',
        variant: data.success ? 'default' : 'destructive',
      })
      if (data.success) setForm(EMPTY_FORM)
      load()
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro',
        description: 'Falha ao salvar o agendamento.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  async function cancelOne(i: ScheduledNotificationItem) {
    setBusyId(i.id)
    try {
      await pb.send('/backend/v1/notifications/scheduled/cancel?id=' + encodeURIComponent(i.id), {
        method: 'POST',
      })
      toast({ title: 'Agendamento cancelado.' })
      load()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro', description: 'Falha ao cancelar.', variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  async function remove(i: ScheduledNotificationItem) {
    setBusyId(i.id)
    try {
      await pb.send('/backend/v1/notifications/scheduled?id=' + encodeURIComponent(i.id), {
        method: 'DELETE',
      })
      toast({ title: 'Agendamento excluído.' })
      load()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro', description: 'Falha ao excluir.', variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  function startEdit(i: ScheduledNotificationItem) {
    setForm({
      id: i.id,
      title: i.title,
      message: i.message,
      when: toDatetimeLocal(i.scheduled_at),
      audience: i.audience === 'admins' ? 'admins' : 'all',
      emailEnabled: i.email_enabled,
    })
    // rola para o formulário
    document.getElementById('sched-notif-title')?.focus()
  }

  function duplicate(i: ScheduledNotificationItem) {
    setForm({
      id: null,
      title: i.title,
      message: i.message,
      when: '',
      audience: i.audience === 'admins' ? 'admins' : 'all',
      emailEnabled: i.email_enabled,
    })
    document.getElementById('sched-notif-title')?.focus()
  }

  const pending = items.filter((i) => i.status === 'scheduled')
  const sent = items.filter((i) => i.status === 'sent')
  const errors = items.filter((i) => i.status === 'error')
  const cancelled = items.filter((i) => i.status === 'cancelled')

  const renderRow = (i: ScheduledNotificationItem) => {
    const st = STATUS_LABEL[i.status] || STATUS_LABEL.scheduled
    const editable = i.status === 'scheduled' || i.status === 'error'
    return (
      <div key={i.id} className="rounded-xl border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-sm font-bold">
              <BellRing className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-hidden="true" />
              {i.title}
            </p>
            {i.message && <p className="truncate text-xs text-muted-foreground">{i.message}</p>}
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Para {i.scheduled_at ? new Date(i.scheduled_at).toLocaleString('pt-BR') : '—'} ·{' '}
              {i.audience === 'admins' ? 'Admins' : 'Todos os membros'} ·{' '}
              {i.email_enabled ? 'com e-mail' : 'sem e-mail'}
              {i.sent && i.sent_at
                ? ' · enviada em ' + new Date(i.sent_at).toLocaleString('pt-BR')
                : ''}
            </p>
            {i.status === 'error' && i.error && (
              <p className="mt-1 flex items-start gap-1 text-[11px] text-red-600 dark:text-red-400">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                {i.error}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className={st.cls}>
              {st.label}
            </Badge>
            {editable && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={'Editar ' + i.title}
                  onClick={() => startEdit(i)}
                  className="h-8 w-8"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={'Cancelar ' + i.title}
                  onClick={() => cancelOne(i)}
                  disabled={busyId === i.id}
                  className="h-8 w-8 text-amber-600 hover:text-amber-700"
                >
                  <Ban className="h-4 w-4" />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={'Duplicar ' + i.title}
              onClick={() => duplicate(i)}
              className="h-8 w-8"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={'Excluir ' + i.title}
              onClick={() => remove(i)}
              disabled={busyId === i.id}
              className="h-8 w-8 text-destructive hover:text-destructive"
            >
              {busyId === i.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarClock className="h-5 w-5 text-violet-500" aria-hidden="true" />
          <CardTitle className="text-base font-black">Notificações agendadas</CardTitle>
          <Badge variant="secondary" className="font-normal">
            {pending.length} agendada(s) · {sent.length} enviada(s)
            {errors.length > 0 ? ' · ' + errors.length + ' com erro' : ''}
            {cancelled.length > 0 ? ' · ' + cancelled.length + ' cancelada(s)' : ''}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {form.id && (
            <Button variant="ghost" size="sm" onClick={() => setForm(EMPTY_FORM)}>
              Cancelar edição
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={'mr-1 h-4 w-4' + (loading ? ' animate-spin' : '')} />
            Recarregar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Formulário (criar/editar) */}
        <div className="grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="sched-notif-title">
              {form.id ? 'Editando agendamento — título' : 'Título'}
            </Label>
            <Input
              id="sched-notif-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              maxLength={120}
              placeholder="Ex.: Aula ao vivo hoje às 20h"
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="sched-notif-message">Mensagem</Label>
            <Textarea
              id="sched-notif-message"
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              rows={2}
              maxLength={500}
              placeholder="Texto que aparece no sino do aluno (e no e-mail, se ativado)."
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sched-notif-when">Data e hora do envio</Label>
            <Input
              id="sched-notif-when"
              type="datetime-local"
              value={form.when}
              onChange={(e) => setForm((f) => ({ ...f, when: e.target.value }))}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sched-notif-audience">Destinatários</Label>
            <Select
              value={form.audience}
              onValueChange={(v) => setForm((f) => ({ ...f, audience: v as 'all' | 'admins' }))}
            >
              <SelectTrigger id="sched-notif-audience">
                <SelectValue placeholder="Quem recebe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os membros</SelectItem>
                <SelectItem value="admins">Somente admins</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 rounded-xl border p-3">
            <Switch
              id="sched-notif-email"
              checked={form.emailEnabled}
              onCheckedChange={(v) => setForm((f) => ({ ...f, emailEnabled: v }))}
            />
            <Label htmlFor="sched-notif-email" className="cursor-pointer text-sm font-normal">
              Enviar também por e-mail
            </Label>
          </div>
          <div className="flex items-end">
            <Button onClick={save} disabled={saving || !form.title.trim() || !form.when}>
              {saving ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-1 h-4 w-4" />
              )}
              {form.id ? 'Salvar alterações' : 'Agendar'}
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
          <div className="space-y-2">{items.map(renderRow)}</div>
        )}
      </CardContent>
    </Card>
  )
}

export default NotificacoesAgendadasPanel
