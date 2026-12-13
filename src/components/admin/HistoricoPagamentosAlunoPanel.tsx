// Painel de Histórico de Pagamentos por Aluno — Frente 2 (/gestao > Financeiro)
// Lê a rota admin GET /backend/v1/financeiro/student-payment-history (busca do
// servidor por nome/e-mail exato) e lista data/curso/método/status/valor/origem.
// Filtro por período (hoje/7/30/mês atual/personalizado) + exportação CSV das
// parcelas FILTRADAS (mesmo padrão de CSV do RelatorioFinanceiroCursoPanel).
import { useEffect, useMemo, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Loader2, Search, FileDown, UserRound } from 'lucide-react'

interface PaymentItem {
  id: string
  date: string
  course_title: string
  method: string
  status: string
  amount: number
  installments?: number
  coupon_code?: string
  discount_amount?: number
  origin?: string
}

interface HistoryResponse {
  students: { id: string; name: string; email: string }[]
  payments: PaymentItem[]
  total: number
  message?: string
}

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  credit_card: 'Cartão',
  credito: 'Cartão',
  boleto: 'Boleto',
  outros: 'Outros',
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Confirmado',
  paid: 'Pago',
  pending: 'Pendente',
  failed: 'Falhou',
  expired: 'Expirado',
  refunded: 'Reembolsado',
  cancelled: 'Cancelado',
  canceled: 'Cancelado',
}

const STATUS_STYLES: Record<string, string> = {
  confirmed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  expired: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  refunded: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  cancelled: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  canceled: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
}

function fmtBrl(v: number): string {
  return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',')
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR')
  } catch (_) {
    return iso
  }
}

export default function HistoricoPagamentosAlunoPanel() {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [searched, setSearched] = useState(false)

  async function buscar(term: string) {
    const t = term.trim()
    if (t.length < 2) {
      setError('Informe pelo menos 2 caracteres (nome ou e-mail do aluno).')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await pb.send<HistoryResponse>('/backend/v1/financeiro/student-payment-history', {
        method: 'GET',
        query: { q: t },
      })
      setData(res)
      setSearched(true)
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Falha ao buscar pagamentos.'
      setError(msg)
      setData(null)
      setSearched(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    return () => {
      setData(null)
      setQuery('')
      setSearched(false)
      setError(null)
    }
  }, [])

  const student = data && data.students.length > 0 ? data.students[0] : null

  // ---- Filtro por período (hoje/7/30 dias/mês atual/personalizado) ----
  type PeriodoKey = 'todos' | 'hoje' | '7d' | '30d' | 'mes' | 'custom'
  const [periodo, setPeriodo] = useState<PeriodoKey>('todos')
  const [customDe, setCustomDe] = useState('')
  const [customAte, setCustomAte] = useState('')

  function periodoRange(): [number, number] | null {
    const now = new Date()
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    switch (periodo) {
      case 'hoje':
        return [startOfDay(now), startOfDay(now) + 86_400_000 - 1]
      case '7d':
        return [startOfDay(now) - 6 * 86_400_000, now.getTime()]
      case '30d':
        return [startOfDay(now) - 29 * 86_400_000, now.getTime()]
      case 'mes':
        return [startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)), now.getTime()]
      case 'custom': {
        if (!customDe || !customAte) return null
        const de = new Date(customDe + 'T00:00:00').getTime()
        const ate = new Date(customAte + 'T23:59:59.999').getTime()
        if (Number.isNaN(de) || Number.isNaN(ate) || de > ate) return null
        return [de, ate]
      }
      default:
        return null
    }
  }

  const range = periodoRange()

  const filteredPayments = useMemo(() => {
    const list = data?.payments || []
    if (!range) return list
    const [from, to] = range
    return list.filter((p) => {
      const t = new Date(p.date).getTime()
      return !Number.isNaN(t) && t >= from && t <= to
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, periodo, customDe, customAte])

  // Totais pago/pendente da LISTA FILTRADA
  const totals = useMemo(() => {
    const paid = filteredPayments.filter((p) =>
      ['confirmed', 'paid'].includes(String(p.status).toLowerCase()),
    )
    const pending = filteredPayments.filter((p) =>
      ['pending'].includes(String(p.status).toLowerCase()),
    )
    const sum = (list: PaymentItem[]) => list.reduce((acc, p) => acc + (Number(p.amount) || 0), 0)
    return {
      paidCount: paid.length,
      paidTotal: sum(paid),
      pendingCount: pending.length,
      pendingTotal: sum(pending),
    }
  }, [filteredPayments])

  // ---- Exportação CSV das parcelas FILTRADAS (mesmo padrão do relatório por curso:
  //      BOM UTF-8 + separador ';' + vírgula decimal + aspas com escape) ----
  const PERIODO_LABELS: { key: PeriodoKey; label: string }[] = [
    { key: 'todos', label: 'Todos' },
    { key: 'hoje', label: 'Hoje' },
    { key: '7d', label: '7 dias' },
    { key: '30d', label: '30 dias' },
    { key: 'mes', label: 'Mês atual' },
    { key: 'custom', label: 'Personalizado' },
  ]

  function exportCsv() {
    if (filteredPayments.length === 0) return
    const periodLabel = PERIODO_LABELS.find((p) => p.key === periodo)?.label || 'Todos'
    const customPart =
      periodo === 'custom' && customDe && customAte ? ` (${customDe} a ${customAte})` : ''
    const header = 'Data;Curso;Método;Status;Valor (R$);Origem;Aluno'
    const aluno = ((student?.name || student?.email || '') + '').replace(/"/g, "'")
    const lines = filteredPayments.map((p) =>
      [
        '"' + fmtDate(p.date).replace(/"/g, "'") + '"',
        '"' + (p.course_title || '').replace(/"/g, "'") + '"',
        '"' + (METHOD_LABELS[p.method] || p.method || '').replace(/"/g, "'") + '"',
        '"' + (STATUS_LABELS[p.status] || p.status || '').replace(/"/g, "'") + '"',
        (Number(p.amount) || 0).toFixed(2).replace('.', ','),
        '"' + (p.origin || 'normal').replace(/"/g, "'") + '"',
        '"' + aluno + '"',
      ].join(';'),
    )
    const csv = '\uFEFF' + header + '\n' + lines.join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download =
      'pagamentos-' + (aluno ? aluno.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'aluno') + '.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <UserRound className="h-4 w-4" aria-hidden="true" />
          Histórico de pagamentos por aluno
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(ev) => {
            ev.preventDefault()
            void buscar(query)
          }}
        >
          <div className="flex-1">
            <label htmlFor="historico-aluno-busca" className="sr-only">
              Nome ou e-mail do aluno
            </label>
            <Input
              id="historico-aluno-busca"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nome ou e-mail do aluno"
              autoComplete="off"
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            Buscar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={exportCsv}
            disabled={filteredPayments.length === 0}
            aria-label="Exportar CSV das parcelas listadas"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            CSV
          </Button>
        </form>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        {!searched && !error && (
          <p className="text-sm text-muted-foreground">
            Busque pelo nome ou e-mail do aluno para ver o histórico de pagamentos dele.
          </p>
        )}

        {data && (
          <>
            {student && (
              <p className="text-sm text-muted-foreground">
                Aluno: <strong>{student.name || student.email}</strong>
                {student.email ? ' (' + student.email + ')' : ''} · {data.total} pagamento(s).
              </p>
            )}
            {!student && data.message && (
              <p className="text-sm text-muted-foreground">{data.message}</p>
            )}
            {data.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum pagamento encontrado.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-lg border bg-emerald-50 dark:bg-emerald-900/20 p-3">
                  <p className="text-xs text-muted-foreground">
                    Total pago ({totals.paidCount} pagamento(s))
                  </p>
                  <p className="text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                    {fmtBrl(totals.paidTotal)}
                  </p>
                </div>
                <div className="rounded-lg border bg-amber-50 dark:bg-amber-900/20 p-3">
                  <p className="text-xs text-muted-foreground">
                    Total pendente ({totals.pendingCount} pagamento(s))
                  </p>
                  <p className="text-lg font-semibold text-amber-700 dark:text-amber-300">
                    {fmtBrl(totals.pendingTotal)}
                  </p>
                </div>
              </div>
            )}
            {/* ---- Seletor de período + datas personalizadas ---- */}
            <div className="space-y-2">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filtrar por período"
              >
                {PERIODO_LABELS.map((p) => (
                  <Button
                    key={p.key}
                    type="button"
                    size="sm"
                    variant={periodo === p.key ? 'default' : 'outline'}
                    onClick={() => setPeriodo(p.key)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
              {periodo === 'custom' && (
                <div className="flex flex-wrap items-end gap-2">
                  <div>
                    <label htmlFor="historico-custom-de" className="mb-1 block text-xs font-medium">
                      De
                    </label>
                    <Input
                      id="historico-custom-de"
                      type="date"
                      value={customDe}
                      onChange={(e) => setCustomDe(e.target.value)}
                      className="h-8 w-40 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="historico-custom-ate"
                      className="mb-1 block text-xs font-medium"
                    >
                      Até
                    </label>
                    <Input
                      id="historico-custom-ate"
                      type="date"
                      value={customAte}
                      onChange={(e) => setCustomAte(e.target.value)}
                      className="h-8 w-40 text-xs"
                    />
                  </div>
                  {!range && (customDe || customAte) && (
                    <p className="text-xs text-amber-600" role="status">
                      Preencha as duas datas (de ≤ até) para filtrar.
                    </p>
                  )}
                </div>
              )}
            </div>
            {filteredPayments.length === 0 && data.payments.length > 0 && (
              <p className="text-sm text-muted-foreground" role="status">
                Nenhum pagamento no período selecionado.
              </p>
            )}
            {filteredPayments.length > 0 && (
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <caption className="sr-only">Pagamentos do aluno</caption>
                  <thead>
                    <tr className="border-b bg-muted/50 text-left">
                      <th scope="col" className="p-2 font-medium">
                        Data
                      </th>
                      <th scope="col" className="p-2 font-medium">
                        Curso
                      </th>
                      <th scope="col" className="p-2 font-medium">
                        Método
                      </th>
                      <th scope="col" className="p-2 font-medium">
                        Status
                      </th>
                      <th scope="col" className="p-2 font-medium">
                        Origem
                      </th>
                      <th scope="col" className="p-2 text-right font-medium">
                        Valor
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((it) => (
                      <tr key={it.id} className="border-b last:border-0">
                        <td className="whitespace-nowrap p-2">{fmtDate(it.date)}</td>
                        <td className="p-2">{it.course_title}</td>
                        <td className="p-2">{METHOD_LABELS[it.method] || it.method}</td>
                        <td className="p-2">
                          <Badge variant="outline" className={STATUS_STYLES[it.status] || ''}>
                            {STATUS_LABELS[it.status] || it.status}
                          </Badge>
                        </td>
                        <td className="p-2 text-xs text-muted-foreground">
                          {it.origin || 'normal'}
                        </td>
                        <td className="p-2 text-right font-medium">{fmtBrl(it.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
