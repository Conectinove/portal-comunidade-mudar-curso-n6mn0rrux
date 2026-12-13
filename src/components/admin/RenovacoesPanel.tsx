// Painel de Renovação de Matrículas (/gestao → aba "Renovações & Lembretes") — Frente 2
// Lista matrículas renováveis (GET /backend/v1/financeiro/renewals-preview) e permite
// renovar (POST /backend/v1/financeiro/renew-enrollment): cria cobrança Asaas marcada
// como renovação (course_payments.origin='renewal') e registra a renovação na matrícula.
import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, CalendarClock, ShieldAlert } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { formatBRL } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'

interface RenewalItem {
  enrollment_id: string
  student_name: string
  course_id: string
  course_title: string
  amount: number
  due_date: string | null
  payment_status: string
  last_renewal_at: string | null
  renewals_count: number
  has_pending_renewal: boolean
}

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paga: 'Paga',
  pendente: 'Pendente',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
  atrasada: 'Atrasada',
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return '—'
    return d.toLocaleDateString('pt-BR')
  } catch (_) {
    return '—'
  }
}

export function RenovacoesPanel() {
  const { toast } = useToast()
  const [items, setItems] = useState<RenewalItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<RenewalItem | null>(null)
  const [months, setMonths] = useState('1')
  const [method, setMethod] = useState('pix')
  const [renewing, setRenewing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await pb.send('/backend/v1/financeiro/renewals-preview', { method: 'GET' })
      setItems(((res as { items?: RenewalItem[] }).items || []) as RenewalItem[])
    } catch (err) {
      console.error('[renovacoes] falha ao carregar:', err)
      setError('Não foi possível carregar as matrículas renováveis.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleRenew() {
    if (!selected) return
    setRenewing(true)
    try {
      const res = await pb.send('/backend/v1/financeiro/renew-enrollment', {
        method: 'POST',
        body: {
          enrollment_id: selected.enrollment_id,
          months: parseInt(months, 10) || 1,
          method: method,
        },
      })
      const r = res as { success?: boolean; message?: string; invoice_url?: string }
      if (r.success) {
        toast({
          title: 'Renovação gerada',
          description:
            (r.message || 'Cobrança criada no Asaas.') +
            (r.invoice_url ? ' Fatura: ' + r.invoice_url : ''),
        })
        setSelected(null)
        await load()
      } else {
        toast({
          title: 'Não foi possível renovar',
          description: r.message || 'Erro inesperado.',
          variant: 'destructive',
        })
      }
    } catch (err) {
      const msg = err as { message?: string; response?: { message?: string } }
      toast({
        title: 'Erro na renovação',
        description:
          msg.response?.message || 'Verifique a conexão e se o Asaas está configurado no servidor.',
        variant: 'destructive',
      })
    } finally {
      setRenewing(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <RefreshCw className="h-4 w-4 animate-spin text-violet-500" />
            Carregando matrículas renováveis…
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="h-12 rounded-lg bg-muted animate-pulse" />
          <div className="h-12 rounded-lg bg-muted animate-pulse" />
          <div className="h-12 rounded-lg bg-muted animate-pulse" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-red-500" />
            Renovação de Matrículas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={load}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <RefreshCw className="h-4 w-4 text-violet-500" />
          Renovação de Matrículas
          <Badge variant="secondary">{items.length}</Badge>
        </CardTitle>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4 mr-1.5" />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhuma matrícula ativa encontrada para renovar.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.enrollment_id}
                className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-lg border p-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{item.student_name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {item.course_title} · {formatBRL(item.amount)} · vence {fmtDate(item.due_date)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.has_pending_renewal ? (
                    <Badge variant="outline" className="text-amber-600 border-amber-300">
                      Renovação pendente
                    </Badge>
                  ) : (
                    <Badge variant="secondary">
                      {PAYMENT_STATUS_LABELS[item.payment_status] || item.payment_status}
                    </Badge>
                  )}
                  {item.renewals_count > 0 && (
                    <Badge variant="outline" title={fmtDate(item.last_renewal_at)}>
                      {item.renewals_count}x renovada
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    disabled={item.has_pending_renewal || item.payment_status === 'cancelada'}
                    onClick={() => setSelected(item)}
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1" />
                    Renovar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renovar matrícula</DialogTitle>
            <DialogDescription>
              {selected?.student_name} · {selected?.course_title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="renew-months">Estender por</Label>
              <Select value={months} onValueChange={setMonths}>
                <SelectTrigger id="renew-months">
                  <SelectValue placeholder="Selecione o período" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 mês</SelectItem>
                  <SelectItem value="3">3 meses</SelectItem>
                  <SelectItem value="6">6 meses</SelectItem>
                  <SelectItem value="12">12 meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="renew-method">Forma de pagamento da cobrança</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger id="renew-method">
                  <SelectValue placeholder="Selecione a forma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pix">Pix</SelectItem>
                  <SelectItem value="boleto">Boleto</SelectItem>
                  <SelectItem value="cartao">Cartão de crédito</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5" />
              Uma cobrança Asaas de {selected ? formatBRL(selected.amount) : '—'} será criada
              (vencimento em 7 dias) e a validade da matrícula será estendida.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)} disabled={renewing}>
              Cancelar
            </Button>
            <Button onClick={handleRenew} disabled={renewing}>
              {renewing ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
                  Gerando…
                </>
              ) : (
                'Gerar renovação'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export default RenovacoesPanel
