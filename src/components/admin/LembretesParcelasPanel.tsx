// Painel de Lembretes de Parcelas por WhatsApp — Frente 3 (/gestao)
import { useCallback, useEffect, useState } from 'react'
import { Bell, CalendarClock, MessageCircle, Send, AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { formatBRL } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'

interface PendingReminder {
  id: string
  installment_number: number
  installment_amount: number
  installment_due_date: string
  student_name: string
  student_phone: string
  course_title: string
}

export function LembretesParcelasPanel() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<PendingReminder[]>([])
  const [daysWindow, setDaysWindow] = useState(3)
  const [sending, setSending] = useState(false)
  const [whatsappOk, setWhatsappOk] = useState<boolean | null>(null)
  const [whatsappDetail, setWhatsappDetail] = useState<string>('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await pb.send('/backend/v1/financial/reminders', {
        method: 'GET',
        query: { days: String(daysWindow) },
      })
      const data = res as {
        reminders?: PendingReminder[]
        whatsapp_configured?: boolean
        whatsapp_detail?: string
      }
      setItems(data.reminders || [])
      setWhatsappOk(Boolean(data.whatsapp_configured))
      setWhatsappDetail(data.whatsapp_detail || '')
    } catch (err) {
      console.error('Erro ao carregar lembretes', err)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os lembretes pendentes.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [daysWindow, toast])

  useEffect(() => {
    load()
  }, [load])

  async function sendAll() {
    setSending(true)
    try {
      const res = await pb.send('/backend/v1/financial/reminders/send', {
        method: 'POST',
        body: { days: daysWindow },
      })
      const data = res as {
        sent?: number
        skipped?: number
        whatsapp_configured?: boolean
        detail?: string
      }
      if (data.whatsapp_configured === false) {
        setWhatsappOk(false)
        setWhatsappDetail(data.detail || '')
        toast({
          title: 'WhatsApp não configurado',
          description: data.detail || 'Preencha a configuração em Integrações.',
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Lembretes enviados',
          description: `${data.sent || 0} enviados, ${data.skipped || 0} pulados.`,
        })
        load()
      }
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro', description: 'Falha ao disparar lembretes.', variant: 'destructive' })
    } finally {
      setSending(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-amber-500" />
          <CardTitle className="text-base font-black">Lembretes de parcelas por WhatsApp</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Janela de dias antes do vencimento"
            value={daysWindow}
            onChange={(e) => setDaysWindow(Number(e.target.value))}
            className="h-9 rounded-lg border bg-background px-2 text-xs font-bold"
          >
            {[1, 3, 5, 7].map((d) => (
              <option key={d} value={d}>
                {d} dia(s) antes
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <CalendarClock className="mr-1 h-4 w-4" />
            Recarregar
          </Button>
          <Button size="sm" onClick={sendAll} disabled={sending || loading || items.length === 0}>
            {sending ? <RefreshSpin /> : <Send className="mr-1 h-4 w-4" />}
            Enviar lembretes ({items.length})
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {whatsappOk === false && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">WhatsApp não configurado — nada será enviado.</p>
              <p className="mt-0.5">
                {whatsappDetail ||
                  'Preencha owner_number e phone_number_id em Configurações → Integrações.'}
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma parcela vencendo nos próximos {daysWindow} dia(s). Tudo em dia!
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{r.student_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.course_title} · Parcela {r.installment_number} ·{' '}
                    {formatBRL(r.installment_amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="gap-1">
                    <CalendarClock className="h-3 w-3" />
                    vence{' '}
                    {new Date(r.installment_due_date + 'T00:00:00').toLocaleDateString('pt-BR')}
                  </Badge>
                  {r.student_phone ? (
                    <Badge variant="secondary" className="gap-1">
                      <MessageCircle className="h-3 w-3" />
                      {r.student_phone}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      sem telefone
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          O lembrete usa o nome do aluno, curso, valor e data da parcela. Envio real apenas com a
          configuração completa do WhatsApp (owner_number + phone_number_id) em Configurações →
          Integrações.
        </p>
      </CardContent>
    </Card>
  )
}

function RefreshSpin() {
  return (
    <span
      className="mr-1 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden="true"
    />
  )
}
