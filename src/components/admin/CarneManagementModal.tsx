import { useState, useEffect } from 'react'
import {
  X,
  Printer,
  Mail,
  ExternalLink,
  DollarSign,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  ArrowLeft,
  Trash2,
  PlusCircle,
  Copy,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  getEnrollmentInstallments,
  receiveAsaasPaymentInCash,
  backendUrl,
} from '@/services/community'
import type { EnrollmentRecord, AsaasInstallmentItem } from '@/types/community'

interface CarneManagementModalProps {
  enrollment: EnrollmentRecord | null
  open: boolean
  onClose: () => void
  onUpdated?: () => void
}

export function CarneManagementModal({
  enrollment,
  open,
  onClose,
  onUpdated,
}: CarneManagementModalProps) {
  const [loading, setLoading] = useState(false)
  const [receivingId, setReceivingId] = useState<string | null>(null)
  const [installments, setInstallments] = useState<AsaasInstallmentItem[]>([])
  const [bookPdfUrl, setBookPdfUrl] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !enrollment) return

    let isMounted = true
    const load = async () => {
      setLoading(true)
      try {
        const data = await getEnrollmentInstallments(enrollment.id)
        if (isMounted) {
          setInstallments(data.payments || [])
          setBookPdfUrl(data.book_pdf_url || null)
        }
      } catch (err) {
        console.warn('Erro ao carregar parcelas do carnê:', err)
        // Fallback para installment_data em cache na matrícula
        if (enrollment.installment_data) {
          try {
            const parsed = JSON.parse(enrollment.installment_data)
            if (isMounted && Array.isArray(parsed)) {
              setInstallments(parsed)
            }
          } catch {
            /* intentionally ignored */
          }
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void load()
    return () => {
      isMounted = false
    }
  }, [open, enrollment])

  if (!enrollment) return null

  const installmentCount = enrollment.installment_count || installments.length || 1
  const studentName = enrollment.student_name || enrollment.expand?.student?.name || 'Aluno'
  const studentEmail = enrollment.student_email || enrollment.expand?.student?.email || ''
  const asaasInstallmentId = enrollment.asaas_installment_id

  const handleReceive = async (item: AsaasInstallmentItem) => {
    if (!item.id) return
    const confirmReceive = window.confirm(
      `Confirmar recebimento da parcela ${item.installment_number || ''} no valor de R$ ${Number(item.value || 0).toFixed(2)}? Esta ação dará baixa no Asaas.`,
    )
    if (!confirmReceive) return

    setReceivingId(item.id)
    try {
      await receiveAsaasPaymentInCash({
        payment_id: item.id,
        enrollment_id: enrollment.id,
        value: item.value,
        payment_date: new Date().toISOString().slice(0, 10),
      })
      toast.success(`Parcela ${item.installment_number || ''} recebida com sucesso!`)

      // Atualiza localmente o status da parcela
      setInstallments((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? {
                ...p,
                status: 'RECEIVED',
                payment_date: new Date().toISOString().slice(0, 10),
                paid_value: item.value,
              }
            : p,
        ),
      )
      if (onUpdated) onUpdated()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao confirmar recebimento no Asaas.')
    } finally {
      setReceivingId(null)
    }
  }

  const handleCopyLine = (line: string, id: string) => {
    navigator.clipboard.writeText(line)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2500)
    toast.success('Linha digitável copiada!')
  }

  const handleSendEmailNotice = (item: AsaasInstallmentItem) => {
    if (!studentEmail) {
      toast.error('Aluno não possui e-mail cadastrado.')
      return
    }
    const mailtoSubject = encodeURIComponent(
      `Boleto Parcela ${item.installment_number || ''} — MudarCurso`,
    )
    const mailtoBody = encodeURIComponent(
      `Olá ${studentName},\n\nSegue o link para visualização da sua parcela nº ${item.installment_number || ''} no valor de R$ ${Number(item.value || 0).toFixed(2)} (vencimento: ${item.due_date ? new Date(item.due_date).toLocaleDateString('pt-BR') : 'A definir'}):\n\n${item.invoice_url || item.bank_slip_url || ''}\n\nLinha digitável:\n${item.identification_field || ''}\n\nAtenciosamente,\nEquipe MudarCurso`,
    )
    window.open(`mailto:${studentEmail}?subject=${mailtoSubject}&body=${mailtoBody}`, '_blank')
  }

  const carnePdfDownloadUrl = asaasInstallmentId
    ? backendUrl(`/backend/v1/asaas/installments/${asaasInstallmentId}/payment-book`)
    : bookPdfUrl

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-5xl p-0 overflow-hidden rounded-3xl border shadow-2xl bg-card">
        {/* Barra Superior estilo Screenshot */}
        <div className="bg-emerald-100/70 dark:bg-emerald-950/40 p-4 border-b flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onClose}
              className="rounded-xl text-xs font-bold gap-1.5 h-8 bg-rose-500 hover:bg-rose-600 text-white shadow-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </Button>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                toast.info(
                  'Adicionar nova parcela: configure diretamente no painel Asaas caso necessário.',
                )
              }
              className="rounded-xl text-xs font-bold gap-1.5 h-8 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Parcela adicional
            </Button>

            {carnePdfDownloadUrl ? (
              <a
                href={carnePdfDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir carnê presencial
              </a>
            ) : null}

            {carnePdfDownloadUrl ? (
              <a
                href={carnePdfDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                Imprimir todos os boletos
              </a>
            ) : null}

            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() =>
                toast.info(
                  'Para estornar ou cancelar o carnê completo, utilize a exclusão da cobrança no Asaas ou marque o enrollment como cancelado.',
                )
              }
              className="rounded-xl text-xs font-bold gap-1.5 h-8 bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Deletar Carnê
            </Button>
          </div>

          <div className="text-right">
            <span className="text-xs font-black text-foreground block">{studentName}</span>
            <span className="text-[11px] font-mono text-muted-foreground">
              {enrollment.access_code} • {installmentCount}x parcelas
            </span>
          </div>
        </div>

        {/* Conteúdo da Tabela do Carnê */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {loading ? (
            <div className="py-16 text-center space-y-2 text-muted-foreground">
              <Clock className="h-8 w-8 animate-spin mx-auto text-emerald-600" />
              <p className="text-xs font-bold">Carregando parcelas do carnê no Asaas...</p>
            </div>
          ) : installments.length === 0 ? (
            <div className="p-8 text-center space-y-3 bg-muted/20 rounded-2xl border">
              <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto" />
              <h4 className="font-black text-sm">Nenhuma parcela listada</h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Não localizamos parcelas vinculadas a este carnê no Asaas. Caso seja um boleto
                avulso, utilize o link de fatura direta.
              </p>
              {enrollment.asaas_invoice_url && (
                <a
                  href={enrollment.asaas_invoice_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 text-white hover:bg-violet-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Abrir Boleto / Fatura Asaas
                </a>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border bg-card">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b text-[11px] uppercase tracking-wider text-muted-foreground font-black bg-muted/40">
                    <th className="py-3 px-3">#</th>
                    <th className="py-3 px-3">VALOR</th>
                    <th className="py-3 px-3">DATA DE VENCIMENTO</th>
                    <th className="py-3 px-3">STATUS</th>
                    <th className="py-3 px-3">PAGO DIA</th>
                    <th className="py-3 px-3">VALOR PAGO</th>
                    <th className="py-3 px-3 text-right">AÇÃO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {installments.map((item, idx) => {
                    const isReceived =
                      item.status === 'RECEIVED' ||
                      item.status === 'CONFIRMED' ||
                      item.status === 'RECEIVED_IN_CASH'
                    const isPending = !isReceived
                    const valFormatted = Number(item.value || 0)
                      .toFixed(2)
                      .replace('.', ',')
                    const dueFormatted = item.due_date
                      ? new Date(item.due_date).toLocaleDateString('pt-BR')
                      : '01/01/2026'
                    const paidDateFormatted = item.payment_date
                      ? new Date(item.payment_date).toLocaleDateString('pt-BR')
                      : 'Pendente'
                    const paidValFormatted = isReceived
                      ? item.paid_value
                        ? `R$ ${Number(item.paid_value).toFixed(2).replace('.', ',')}`
                        : `R$ ${valFormatted}`
                      : 'Pendente'
                    const numDoc =
                      item.nosso_numero ||
                      (item.id ? item.id.replace(/\D/g, '').slice(-4) : `${idx + 1}`)

                    const invoiceUrl =
                      item.invoice_url || item.bank_slip_url || enrollment.asaas_invoice_url

                    return (
                      <tr
                        key={item.id || idx}
                        className={cn(
                          'hover:bg-muted/30 transition-colors',
                          isReceived && 'bg-emerald-50/30 dark:bg-emerald-950/10',
                        )}
                      >
                        {/* # e Nº documento */}
                        <td className="py-3 px-3 font-mono font-bold text-muted-foreground whitespace-nowrap">
                          <span className="flex items-center gap-1.5">
                            <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-foreground font-bold">
                              {item.installment_number || idx + 1}
                            </span>
                            <span>{numDoc}</span>
                          </span>
                        </td>

                        {/* Valor */}
                        <td className="py-3 px-3 font-black text-foreground whitespace-nowrap">
                          R$ {valFormatted}
                        </td>

                        {/* Vencimento */}
                        <td className="py-3 px-3 whitespace-nowrap text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{dueFormatted}</span>
                          </div>
                        </td>

                        {/* Status (estilo tags com borda tracejada como screenshot) */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          {isReceived ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-dashed border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 text-[11px] font-bold">
                              <CheckCircle2 className="h-3 w-3" /> Recebida
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-dashed border-rose-400 bg-rose-50 text-rose-600 dark:bg-rose-950/40 text-[11px] font-bold">
                              <Clock className="h-3 w-3" /> Pendente
                            </span>
                          )}
                        </td>

                        {/* Pago Dia */}
                        <td className="py-3 px-3 whitespace-nowrap text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{paidDateFormatted}</span>
                          </div>
                        </td>

                        {/* Valor Pago */}
                        <td className="py-3 px-3 whitespace-nowrap font-bold text-foreground">
                          {paidValFormatted}
                        </td>

                        {/* Ação (Botoes $ RECEBER, Imprimir, Email, Editar, Excluir) */}
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {/* Botão $ RECEBER */}
                            <Button
                              type="button"
                              size="sm"
                              disabled={isReceived || receivingId === item.id}
                              onClick={() => void handleReceive(item)}
                              className={cn(
                                'h-8 px-2.5 rounded-lg text-xs font-black uppercase tracking-wider gap-1 transition-all',
                                isReceived
                                  ? 'bg-muted text-muted-foreground border-transparent cursor-not-allowed opacity-60'
                                  : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-xs',
                              )}
                            >
                              <DollarSign className="h-3.5 w-3.5" />
                              {receivingId === item.id ? 'Baixando...' : 'RECEBER'}
                            </Button>

                            {/* Botão Imprimir boleto individual (PDF) */}
                            {invoiceUrl && (
                              <a
                                href={invoiceUrl}
                                target="_blank"
                                rel="noreferrer"
                                title="Imprimir Boleto Individual"
                                className="h-8 w-8 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition-colors shadow-xs"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </a>
                            )}

                            {/* Botão Enviar Boleto por E-mail */}
                            <button
                              type="button"
                              title="Enviar por E-mail"
                              onClick={() => handleSendEmailNotice(item)}
                              className="h-8 w-8 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition-colors shadow-xs"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>

                            {/* Copiar linha digitável se houver */}
                            {item.identification_field && (
                              <button
                                type="button"
                                title="Copiar Linha Digitável"
                                onClick={() =>
                                  handleCopyLine(item.identification_field || '', item.id)
                                }
                                className="h-8 w-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors shadow-xs"
                              >
                                {copiedId === item.id ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}

                            {/* Botão Excluir / Deletar parcela */}
                            <button
                              type="button"
                              title="Excluir Parcela"
                              onClick={() =>
                                toast.info(
                                  'Para excluir parcelas específicas, acesse o painel Asaas da conta.',
                                )
                              }
                              className="h-8 w-8 rounded-lg bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-xs"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
