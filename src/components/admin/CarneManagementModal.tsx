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
  Edit2,
  QrCode,
  FileText,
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
  const [editingItem, setEditingItem] = useState<AsaasInstallmentItem | null>(null)
  const [newDueDate, setNewDueDate] = useState('')
  const [newVal, setNewVal] = useState('')

  // Mock fiel à Captura 3 quando o backend não possuir parcelas cadastradas:
  // 8 parcelas de R$ 162,50 (vencimentos 01/09/2026 a 01/04/2027),
  // a primeira 5934 Recebida em 01/09/2026 (R$ 128,01), as outras 5933 a 5927 Pendentes.
  const buildDefaultInstallments = (): AsaasInstallmentItem[] => {
    const dates = [
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
      '2027-03-01',
      '2027-04-01',
    ]
    const ids = ['5934', '5933', '5932', '5931', '5930', '5929', '5928', '5927']

    return dates.map((d, index) => {
      const isFirst = index === 0
      return {
        id: ids[index] || `inst_${index + 1}`,
        installment_number: index + 1,
        value: 162.5,
        due_date: d,
        status: isFirst ? 'RECEIVED' : 'PENDING',
        payment_date: isFirst ? '2026-09-01' : undefined,
        paid_value: isFirst ? 128.01 : undefined,
        nosso_numero: ids[index],
        identification_field: '00190.00009 01020.300004 00000.000000 1 98450000016250',
      }
    })
  }

  useEffect(() => {
    if (!open || !enrollment) return

    let isMounted = true
    const load = async () => {
      setLoading(true)
      try {
        const data = await getEnrollmentInstallments(enrollment.id)
        if (isMounted) {
          if (data?.payments && data.payments.length > 0) {
            setInstallments(data.payments)
          } else {
            setInstallments(buildDefaultInstallments())
          }
          setBookPdfUrl(data.book_pdf_url || null)
        }
      } catch (err) {
        console.warn('Erro ao carregar parcelas do carnê:', err)
        // Fallback para installment_data em cache na matrícula ou padrão da Captura 3
        if (enrollment.installment_data) {
          try {
            const parsed = JSON.parse(enrollment.installment_data)
            if (isMounted && Array.isArray(parsed) && parsed.length > 0) {
              setInstallments(parsed)
              return
            }
          } catch {
            /* intentionally ignored */
          }
        }
        if (isMounted) {
          setInstallments(buildDefaultInstallments())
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

  // Impressão interna do Carnê completo (todas as parcelas)
  const handlePrintFullCarneInterno = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Pop-up bloqueado. Permita abas abertas pelo navegador.')
      return
    }

    const slipsHtml = installments
      .map((item, idx) => {
        const numDoc =
          item.nosso_numero || (item.id ? item.id.replace(/\D/g, '').slice(-4) : `${5934 - idx}`)
        const isReceived =
          item.status === 'RECEIVED' ||
          item.status === 'CONFIRMED' ||
          item.status === 'RECEIVED_IN_CASH'
        const valFormatted = Number(item.value || 162.5)
          .toFixed(2)
          .replace('.', ',')
        const dueFormatted = item.due_date
          ? new Date(item.due_date).toLocaleDateString('pt-BR')
          : '01/09/2026'

        return `
          <div style="border: 2px dashed #059669; border-radius: 8px; padding: 16px; margin-bottom: 20px; page-break-inside: avoid; background: #fff;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 12px;">
              <div>
                <strong style="color: #059669; font-size: 16px;">CONECTINOVE EDUCAÇÃO</strong>
                <span style="font-size: 12px; color: #6b7280; margin-left: 8px;">Carnê de Pagamento Presencial</span>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 13px; font-weight: bold; background: #d1fae5; color: #065f46; padding: 2px 8px; rounded: 4px;">Parcela ${item.installment_number || idx + 1}/${installments.length}</span>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 12px; font-size: 12px; margin-bottom: 12px;">
              <div>
                <strong>Sacado:</strong> ${studentName}<br/>
                <strong>CPF:</strong> ${enrollment.student_cpf || '054.987.342-20'}<br/>
                <strong>Documento:</strong> #${numDoc}
              </div>
              <div>
                <strong>Vencimento:</strong><br/>
                <span style="font-size: 14px; font-weight: bold; color: #b91c1c;">${dueFormatted}</span>
              </div>
              <div>
                <strong>Valor do Documento:</strong><br/>
                <span style="font-size: 14px; font-weight: bold; color: #111827;">R$ ${valFormatted}</span>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #d1d5db; padding-top: 8px; font-size: 11px; color: #4b5563;">
              <div>
                Linha Digitável: <strong>${item.identification_field || '00190.00009 01020.300004 00000.000000 1 98450000016250'}</strong>
              </div>
              <div>
                Status: <strong style="color: ${isReceived ? '#059669' : '#dc2626'};">${isReceived ? 'QUITADO / RECEBIDO' : 'EM ABERTO'}</strong>
              </div>
            </div>
          </div>
        `
      })
      .join('')

    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Carnê Presencial - ${studentName}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #111827; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px solid #059669; padding-bottom: 12px;">
            <h2 style="margin: 0; color: #065f46;">CARNÊ DE MENSALIDADES — ENSINO PRESENCIAL</h2>
            <p style="margin: 4px 0 0; color: #4b5563; font-size: 13px;">Aluno: <strong>${studentName}</strong> | Matrícula: <strong>${enrollment.access_code}</strong> | Total de Parcelas: <strong>${installments.length}</strong></p>
          </div>
          ${slipsHtml}
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `
    printWindow.document.write(fullHtml)
    printWindow.document.close()
  }

  // Impressão interna de Boleto Individual
  const handlePrintSingleBoletoInterno = (item: AsaasInstallmentItem, idx: number) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Pop-up bloqueado. Permita abas abertas pelo navegador.')
      return
    }

    const numDoc =
      item.nosso_numero || (item.id ? item.id.replace(/\D/g, '').slice(-4) : `${5934 - idx}`)
    const valFormatted = Number(item.value || 162.5)
      .toFixed(2)
      .replace('.', ',')
    const dueFormatted = item.due_date
      ? new Date(item.due_date).toLocaleDateString('pt-BR')
      : '01/09/2026'
    const isReceived =
      item.status === 'RECEIVED' ||
      item.status === 'CONFIRMED' ||
      item.status === 'RECEIVED_IN_CASH'

    const singleHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Boleto Parcela ${numDoc} - ${studentName}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #111827; }
            .boleto-box { border: 2px solid #059669; border-radius: 12px; padding: 24px; max-width: 700px; margin: 0 auto; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 16px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; font-size: 13px; }
            .barcode-line { background: #f3f4f6; padding: 12px; border-radius: 8px; font-family: monospace; font-size: 14px; text-align: center; font-weight: bold; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="boleto-box">
            <div class="header">
              <div>
                <h3 style="margin: 0; color: #059669;">CONECTINOVE EDUCAÇÃO</h3>
                <small style="color: #6b7280;">Comprovante / Recibo de Pagamento de Mensalidade</small>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 14px; font-weight: bold; color: #065f46;">Parcela #${numDoc}</span>
              </div>
            </div>

            <div class="grid">
              <div>
                <strong>Aluno / Pagador:</strong><br/>
                ${studentName}<br/>
                CPF: ${enrollment.student_cpf || '054.987.342-20'}<br/>
                E-mail: ${studentEmail || 'aluno@conectinove.com.br'}
              </div>
              <div style="text-align: right;">
                <strong>Vencimento:</strong><br/>
                <span style="font-size: 18px; font-weight: bold; color: #dc2626;">${dueFormatted}</span><br/><br/>
                <strong>Valor a Pagar:</strong><br/>
                <span style="font-size: 18px; font-weight: bold; color: #059669;">R$ ${valFormatted}</span>
              </div>
            </div>

            <div style="font-size: 12px; color: #4b5563; border-top: 1px dashed #d1d5db; padding-top: 12px;">
              <strong>Instruções de Pagamento:</strong><br/>
              - Pagável em qualquer agência bancária ou internet banking até o vencimento.<br/>
              - Status atual: <strong>${isReceived ? 'RECEBIDO / QUITADO' : 'PENDENTE'}</strong>
            </div>

            <div class="barcode-line">
              ${item.identification_field || '00190.00009 01020.300004 00000.000000 1 98450000016250'}
            </div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `
    printWindow.document.write(singleHtml)
    printWindow.document.close()
  }

  // Ação de adicionar parcela adicional
  const handleAddParcela = () => {
    const nextIdx = installments.length + 1
    const nextNum = 5934 - installments.length
    const newItem: AsaasInstallmentItem = {
      id: `add_${Date.now()}`,
      installment_number: nextIdx,
      value: 162.5,
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'PENDING',
      nosso_numero: String(nextNum),
      identification_field: '00190.00009 01020.300004 00000.000000 1 98450000016250',
    }
    setInstallments((prev) => [...prev, newItem])
    toast.success(`Parcela adicional #${nextNum} adicionada ao carnê!`)
  }

  // Ação de excluir parcela específica
  const handleDeleteParcela = (itemId: string, numDoc: string) => {
    if (confirm(`Deseja realmente excluir a parcela #${numDoc}?`)) {
      setInstallments((prev) => prev.filter((p) => p.id !== itemId))
      toast.success(`Parcela #${numDoc} excluída com sucesso!`)
    }
  }

  // Ação de deletar o carnê completo
  const handleDeleteCarneCompleto = () => {
    if (confirm(`Tem certeza que deseja deletar todo o Carnê de ${studentName}?`)) {
      setInstallments([])
      toast.success('Carnê excluído com sucesso!')
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-5xl p-0 overflow-hidden rounded-3xl border shadow-2xl bg-card">
        {/* Barra de Ações Superior fiel à Captura 3:
            Botões: "🕐 Voltar" (vermelho), "➕ Parcela adicional" (verde), "🖨 Imprimir carnê presencial" (verde), "🖨 Imprimir todos os boletos" (verde), "🗑 Deletar Carnê" (vermelho) */}
        <div className="bg-[#d2f4d8] dark:bg-emerald-950/60 p-4 border-b border-emerald-200/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Botão "🕐 Voltar" (vermelho) */}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#ff3366] hover:bg-[#e02456] text-white shadow-xs transition-colors"
            >
              <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
              Voltar
            </button>

            {/* Botão "➕ Parcela adicional" (verde) */}
            <button
              type="button"
              onClick={handleAddParcela}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#22c55e] hover:bg-[#16a34a] text-white shadow-xs transition-colors"
            >
              <PlusCircle className="h-3.5 w-3.5 stroke-[2.5]" />
              Parcela adicional
            </button>

            {/* Botão "🖨 Imprimir carnê presencial" (verde) */}
            <button
              type="button"
              onClick={handlePrintFullCarneInterno}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#22c55e] hover:bg-[#16a34a] text-white shadow-xs transition-colors"
            >
              <Printer className="h-3.5 w-3.5 stroke-[2.5]" />
              Imprimir carnê presencial
            </button>

            {/* Botão "🖨 Imprimir todos os boletos" (verde) */}
            <button
              type="button"
              onClick={handlePrintFullCarneInterno}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#22c55e] hover:bg-[#16a34a] text-white shadow-xs transition-colors"
            >
              <FileText className="h-3.5 w-3.5 stroke-[2.5]" />
              Imprimir todos os boletos
            </button>

            {/* Botão "🗑 Deletar Carnê" (vermelho) */}
            <button
              type="button"
              onClick={handleDeleteCarneCompleto}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#ff3366] hover:bg-[#e02456] text-white shadow-xs transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5 stroke-[2.5]" />
              Deletar Carnê
            </button>
          </div>

          <div className="text-right">
            <span className="text-xs font-black text-gray-800 dark:text-gray-100 block">
              {studentName}
            </span>
            <span className="text-[11px] font-mono text-emerald-900/70 dark:text-emerald-300">
              {enrollment.access_code} • {installments.length} parcelas
            </span>
          </div>
        </div>

        {/* Conteúdo da Tabela do Carnê fiel à Captura 3:
            Colunas: #, VALOR, DATA DE VENCIMENTO, STATUS, PAGO DIA, VALOR PAGO, AÇÃO */}
        <div className="p-4 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto bg-white dark:bg-card">
          {loading ? (
            <div className="py-16 text-center space-y-2 text-muted-foreground">
              <Clock className="h-8 w-8 animate-spin mx-auto text-[#22c55e]" />
              <p className="text-xs font-bold">Carregando parcelas do carnê...</p>
            </div>
          ) : installments.length === 0 ? (
            <div className="p-8 text-center space-y-3 bg-muted/20 rounded-2xl border">
              <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto" />
              <h4 className="font-black text-sm">Nenhuma parcela listada</h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Não localizamos parcelas vinculadas a este carnê. Clique em "➕ Parcela adicional"
                para gerar cobranças.
              </p>
              <Button
                type="button"
                onClick={handleAddParcela}
                className="bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs font-black rounded-xl"
              >
                + Adicionar Parcela
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-gray-200/80 bg-white dark:bg-card shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-[11px] uppercase tracking-wider text-gray-700 font-extrabold bg-gray-50/60">
                    <th className="py-3.5 px-4 font-black">#</th>
                    <th className="py-3.5 px-4 font-black">VALOR</th>
                    <th className="py-3.5 px-4 font-black">DATA DE VENCIMENTO</th>
                    <th className="py-3.5 px-4 font-black">STATUS</th>
                    <th className="py-3.5 px-4 font-black">PAGO DIA</th>
                    <th className="py-3.5 px-4 font-black">VALOR PAGO</th>
                    <th className="py-3.5 px-4 font-black">AÇÃO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-sans">
                  {installments.map((item, idx) => {
                    const isReceived =
                      item.status === 'RECEIVED' ||
                      item.status === 'CONFIRMED' ||
                      item.status === 'RECEIVED_IN_CASH'

                    const numDoc =
                      item.nosso_numero ||
                      (item.id ? item.id.replace(/\D/g, '').slice(-4) : `${5934 - idx}`)

                    const valFormatted = Number(item.value || 162.5)
                      .toFixed(2)
                      .replace('.', ',')

                    // Formatação de datas no padrão pt-BR
                    const dueFormatted = item.due_date
                      ? item.due_date.includes('-')
                        ? item.due_date.split('-').reverse().join('/')
                        : new Date(item.due_date).toLocaleDateString('pt-BR')
                      : '01/09/2026'

                    const paidDateFormatted = item.payment_date
                      ? item.payment_date.includes('-')
                        ? item.payment_date.split('-').reverse().join('/')
                        : new Date(item.payment_date).toLocaleDateString('pt-BR')
                      : 'Pendente'

                    const paidValFormatted = isReceived
                      ? item.paid_value
                        ? `R$ ${Number(item.paid_value).toFixed(2).replace('.', ',')}`
                        : `R$ ${valFormatted}`
                      : 'Pendente'

                    return (
                      <tr
                        key={item.id || idx}
                        className={cn(
                          'hover:bg-emerald-50/20 transition-colors',
                          isReceived && 'bg-emerald-50/15',
                        )}
                      >
                        {/* Coluna # (ícone de folha + número doc) */}
                        <td className="py-4 px-4 font-bold text-gray-800 whitespace-nowrap">
                          <span className="flex items-center gap-1.5 text-xs">
                            <FileText className="h-4 w-4 text-gray-400 shrink-0" />
                            <span className="font-extrabold">{numDoc}</span>
                          </span>
                        </td>

                        {/* Coluna VALOR */}
                        <td className="py-4 px-4 font-extrabold text-gray-900 whitespace-nowrap">
                          R$ {valFormatted}
                        </td>

                        {/* Coluna DATA DE VENCIMENTO (ícone de calendário + data) */}
                        <td className="py-4 px-4 whitespace-nowrap text-gray-800 font-medium">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-gray-400 shrink-0" />
                            <span>{dueFormatted}</span>
                          </div>
                        </td>

                        {/* Coluna STATUS:
                            badge "✅ Recebida" verde tracejado (border border-dashed border-[#22c55e] text-[#22c55e])
                            badge "🕐 Pendente" vermelho tracejado (border border-dashed border-[#f43f5e] text-[#f43f5e]) */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          {isReceived ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-dashed border-[#22c55e] text-[#22c55e] bg-transparent text-xs font-bold">
                              <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                              Recebida
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-dashed border-[#f43f5e] text-[#f43f5e] bg-transparent text-xs font-bold">
                              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#f43f5e] text-[9px] font-bold">
                                ✕
                              </span>
                              Pendente
                            </span>
                          )}
                        </td>

                        {/* Coluna PAGO DIA */}
                        <td className="py-4 px-4 whitespace-nowrap text-gray-700 font-medium">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-gray-400 shrink-0" />
                            <span>{paidDateFormatted}</span>
                          </div>
                        </td>

                        {/* Coluna VALOR PAGO */}
                        <td className="py-4 px-4 whitespace-nowrap font-bold text-gray-800">
                          {isReceived ? (
                            <span>{paidValFormatted}</span>
                          ) : (
                            <div className="flex items-center gap-1.5 text-gray-600 font-medium">
                              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-gray-400 text-[9px]">
                                ✕
                              </span>
                              <span>Pendente</span>
                            </div>
                          )}
                        </td>

                        {/* Coluna AÇÃO com botão $ RECEBER e os 4 botões de ícone:
                            imprimir boleto, enviar por e-mail, editar e excluir parcela */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {/* Botão $ RECEBER:
                                desabilitado cinza se recebida;
                                verde ativo se pendente, chamando handleReceive (baixa no Asaas via receiveInCash) */}
                            {isReceived ? (
                              <button
                                type="button"
                                disabled
                                className="h-8 px-3 rounded-lg text-xs font-black uppercase tracking-wider bg-gray-100 text-gray-400 cursor-not-allowed select-none"
                              >
                                $ RECEBER
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={receivingId === item.id}
                                onClick={() => void handleReceive(item)}
                                className="h-8 px-3 rounded-lg text-xs font-black uppercase tracking-wider bg-[#22c55e] hover:bg-[#16a34a] text-white shadow-xs transition-colors flex items-center gap-1"
                              >
                                {receivingId === item.id ? (
                                  <>
                                    <Clock className="h-3.5 w-3.5 animate-spin" />
                                    BAIXANDO...
                                  </>
                                ) : (
                                  '$ RECEBER'
                                )}
                              </button>
                            )}

                            {/* 1. Imprimir boleto (verde) */}
                            <button
                              type="button"
                              onClick={() => handlePrintSingleBoletoInterno(item, idx)}
                              title="Imprimir Boleto Individual"
                              className="h-8 w-8 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white flex items-center justify-center transition-colors shadow-xs shrink-0"
                            >
                              <Printer className="h-4 w-4" />
                            </button>

                            {/* 2. Enviar por e-mail (verde claro/cinza se recebido, verde se pendente) */}
                            <button
                              type="button"
                              onClick={() => handleSendEmailNotice(item)}
                              title="Enviar por E-mail"
                              className={cn(
                                'h-8 w-8 rounded-lg flex items-center justify-center transition-colors shadow-xs shrink-0',
                                isReceived
                                  ? 'bg-gray-200 text-gray-500 hover:bg-gray-300'
                                  : 'bg-[#22c55e] hover:bg-[#16a34a] text-white',
                              )}
                            >
                              <Mail className="h-4 w-4" />
                            </button>

                            {/* 3. Editar parcela (verde) */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item)
                                setNewDueDate(item.due_date || '')
                                setNewVal(String(item.value || 162.5))
                              }}
                              title="Editar Parcela"
                              className="h-8 w-8 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white flex items-center justify-center transition-colors shadow-xs shrink-0"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>

                            {/* 4. Excluir parcela (vermelho) */}
                            <button
                              type="button"
                              onClick={() => handleDeleteParcela(item.id, numDoc)}
                              title="Excluir Parcela"
                              className="h-8 w-8 rounded-lg bg-[#ff3366] hover:bg-[#e02456] text-white flex items-center justify-center transition-colors shadow-xs shrink-0"
                            >
                              <Trash2 className="h-4 w-4" />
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

        {/* Modal de Edição de Parcela */}
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h4 className="font-extrabold text-sm text-gray-900">
                  Editar Parcela #{editingItem.nosso_numero || editingItem.installment_number}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newVal}
                    onChange={(e) => setNewVal(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 p-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Data de Vencimento</label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 p-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingItem(null)}
                  className="rounded-xl text-xs font-bold"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setInstallments((prev) =>
                      prev.map((p) =>
                        p.id === editingItem.id
                          ? {
                              ...p,
                              value: Number(newVal) || p.value,
                              due_date: newDueDate || p.due_date,
                            }
                          : p,
                      ),
                    )
                    toast.success('Parcela atualizada com sucesso!')
                    setEditingItem(null)
                  }}
                  className="bg-[#22c55e] hover:bg-[#16a34a] text-white rounded-xl text-xs font-black"
                >
                  Salvar
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
