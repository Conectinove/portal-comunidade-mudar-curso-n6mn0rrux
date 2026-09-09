import React, { useState, useEffect } from 'react'
import {
  FileText,
  AlertTriangle,
  User,
  GraduationCap,
  CreditCard,
  Mail,
  MessageSquare,
  Printer,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Edit2,
  Save,
  Plus,
  Trash2,
  ShieldCheck,
  Send,
  Copy,
  History,
  Lock,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import type { StudentContractRecord, ContractAuditLogEntry } from '@/types/community'
import {
  resendContract,
  updateContractFullAdmin,
  sendContractCredentials,
} from '@/services/community'
import { maskCpf, maskPhone } from '@/lib/masks'
import { cn } from '@/lib/utils'

interface ContratoDetalhesModalProps {
  contract: StudentContractRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onContractUpdated?: (updated: StudentContractRecord) => void
}

interface CustomFieldItem {
  id: string
  key: string
  value: string
}

export function ContratoDetalhesModal({
  contract,
  open,
  onOpenChange,
  onContractUpdated,
}: ContratoDetalhesModalProps) {
  // Modo de edição completa para admin
  const [isEditingFull, setIsEditingFull] = useState(false)
  const [savingFull, setSavingFull] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false)
  const [sendingCredentials, setSendingCredentials] = useState(false)
  const [sendingSignLink, setSendingSignLink] = useState(false)
  const [showAuditModal, setShowAuditModal] = useState(false)

  // Campos do Contrato em Edição
  const [studentName, setStudentName] = useState('')
  const [studentCpf, setStudentCpf] = useState('')
  const [studentRg, setStudentRg] = useState('')
  const [studentBirthdate, setStudentBirthdate] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [studentPhone, setStudentPhone] = useState('')
  const [fullAddress, setFullAddress] = useState('')

  const [courseTitle, setCourseTitle] = useState('')
  const [classNameStr, setClassNameStr] = useState('')
  const [courseType, setCourseType] = useState('Presencial')
  const [selectedDay, setSelectedDay] = useState('')
  const [selectedTime, setSelectedTime] = useState('')

  const [originalAmount, setOriginalAmount] = useState<number>(0)
  const [discountAmount, setDiscountAmount] = useState<number>(0)
  const [totalAmount, setTotalAmount] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState('')
  const [installmentsCount, setInstallmentsCount] = useState<number>(1)

  const [studentLogin, setStudentLogin] = useState('')
  const [studentPassword, setStudentPassword] = useState('')
  const [eadUrl, setEadUrl] = useState('https://portal-comunidade-mudar-curso-93990.goskip.app')

  const [contractHtml, setContractHtml] = useState('')
  const [notes, setNotes] = useState('')
  const [customFields, setCustomFields] = useState<CustomFieldItem[]>([])
  const [confirmInvalidateOpen, setConfirmInvalidateOpen] = useState(false)

  // Sincronizar estado local quando o contrato mudar
  useEffect(() => {
    if (contract) {
      setStudentName(contract.student_name || '')
      setStudentCpf(contract.student_cpf || '')
      setStudentRg(contract.student_rg || '')
      setStudentBirthdate(contract.student_birthdate || '')
      setStudentEmail(contract.student_email || '')
      setStudentPhone(contract.student_phone || '')
      setFullAddress(contract.full_address || '')

      setCourseTitle(contract.course_title || '')
      setClassNameStr(contract.class_name || '')
      setCourseType(contract.course_type || 'Presencial')
      setSelectedDay(contract.selected_day || 'Sábado')
      setSelectedTime(contract.selected_time || '08:00 às 10:00')

      setOriginalAmount(contract.original_amount ?? 249.99)
      setDiscountAmount(contract.discount_amount ?? 50.0)
      setTotalAmount(contract.total_amount ?? 199.99)
      setPaymentMethod(contract.payment_method || '4x boleto')
      setInstallmentsCount(contract.installments_count ?? 1)

      setStudentLogin(contract.student_login || '')
      setStudentPassword(contract.student_password || '')
      setEadUrl(
        contract.ead_url && !contract.ead_url.includes('ead.conectinove.com.br')
          ? contract.ead_url
          : 'https://portal-comunidade-mudar-curso-93990.goskip.app',
      )

      setContractHtml(contract.contract_html || '')
      setNotes(contract.notes || '')

      // Mapear custom_fields objeto para array
      const cfObj = contract.custom_fields || {}
      const cfList: CustomFieldItem[] = Object.entries(cfObj).map(([k, v], idx) => ({
        id: String(idx) + '-' + k,
        key: k,
        value: typeof v === 'string' ? v : JSON.stringify(v),
      }))
      setCustomFields(cfList)
      setIsEditingFull(false)
      setConfirmInvalidateOpen(false)
    }
  }, [contract])

  if (!contract) return null

  const isDefaultPassword = studentPassword === '12345'
  const isSigned =
    contract.status === 'assinado' && Boolean(contract.signed_at || contract.terms_accepted)
  const isProblem =
    contract.status === 'com_problema' || !studentLogin.trim() || !studentPassword.trim()

  const formattedDate = contract.issued_at || contract.created || new Date().toISOString()
  const dateObj = new Date(formattedDate)
  const formattedDateStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : 'Hoje'
  const formattedTimeStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : '12:00'

  const signUrl = `${window.location.origin}/contrato/assinar/${contract.sign_token || ''}`

  // Manipular campos personalizados
  const handleAddCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        key: `Cláusula Extra ${prev.length + 1}`,
        value: '',
      },
    ])
  }

  const handleUpdateCustomField = (id: string, key: string, value: string) => {
    setCustomFields((prev) => prev.map((item) => (item.id === id ? { ...item, key, value } : item)))
  }

  const handleRemoveCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((item) => item.id !== id))
  }

  // Salvar alterações completas
  const executeSaveContract = async (invalidateSignature: boolean) => {
    try {
      setSavingFull(true)

      // Converter lista de volta para objeto
      const customFieldsObj: Record<string, string> = {}
      for (const item of customFields) {
        if (item.key.trim()) {
          customFieldsObj[item.key.trim()] = item.value
        }
      }

      const res = await updateContractFullAdmin({
        contract_id: contract.id,
        student_name: studentName,
        student_cpf: studentCpf,
        student_rg: studentRg,
        student_birthdate: studentBirthdate,
        student_email: studentEmail,
        student_phone: studentPhone,
        full_address: fullAddress,
        course_title: courseTitle,
        class_name: classNameStr,
        course_type: courseType,
        selected_day: selectedDay,
        selected_time: selectedTime,
        original_amount: Number(originalAmount) || 0,
        discount_amount: Number(discountAmount) || 0,
        total_amount: Number(totalAmount) || 0,
        payment_method: paymentMethod,
        installments_count: Number(installmentsCount) || 1,
        student_login: studentLogin,
        student_password: studentPassword,
        ead_url: eadUrl,
        contract_html: contractHtml,
        custom_fields: customFieldsObj,
        notes: notes,
        invalidate_signature: invalidateSignature,
      })

      if (res.updated_contract) {
        onContractUpdated?.(res.updated_contract)
      }
      setIsEditingFull(false)
      setConfirmInvalidateOpen(false)

      if (res.signature_invalidated) {
        toast.warning(
          'Contrato alterado com sucesso! A assinatura anterior foi invalidada e o contrato voltou para pendente de nova assinatura.',
        )
      } else {
        toast.success('Todas as alterações do contrato foram gravadas com sucesso!')
      }
    } catch (err: any) {
      console.error(err)
      const msg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        'Erro ao salvar alterações no contrato.'
      toast.error(msg)
    } finally {
      setSavingFull(false)
    }
  }

  const handleSaveClick = () => {
    if (isSigned) {
      // Se já estava assinado, alertar admin sobre invalidação da assinatura
      setConfirmInvalidateOpen(true)
    } else {
      executeSaveContract(false)
    }
  }

  // Copiar link de assinatura
  const handleCopySignLink = () => {
    if (!contract.sign_token) {
      toast.error('Token de assinatura não gerado.')
      return
    }
    navigator.clipboard.writeText(signUrl)
    toast.success('Link de assinatura copiado para a área de transferência!')
  }

  // Enviar link para assinatura via WhatsApp e E-mail
  const handleSendForSignature = async (channel: 'all' | 'whatsapp' | 'email') => {
    try {
      setSendingSignLink(true)
      const res = await resendContract({
        contract_id: contract.id,
        channel: channel,
        email: studentEmail || contract.student_email,
        phone: studentPhone || contract.student_phone,
        is_signature_request: true,
      })

      if (res.whatsapp_sent || res.email_sent) {
        toast.success(
          `Link de assinatura enviado com sucesso! ${res.whatsapp_sent ? 'WhatsApp ✅ ' : ''}${res.email_sent ? 'E-mail ✅' : ''}`,
        )
        if (res.sign_token && res.sign_token !== contract.sign_token) {
          onContractUpdated?.({ ...contract, sign_token: res.sign_token })
        }
        if (channel === 'all' && res.email_sent && !res.whatsapp_sent && res.whatsapp_error) {
          toast.warning('Aviso WhatsApp: ' + formatFriendlyErrorMessage(res.whatsapp_error))
        }
      } else {
        const rawErr = res.whatsapp_error || res.email_error || 'Erro no canal'
        toast.error('Não foi possível enviar: ' + formatFriendlyErrorMessage(rawErr))
      }
    } catch (err: any) {
      console.error(err)
      const msg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        'Falha ao enviar link de assinatura.'
      toast.error('Não foi possível enviar: ' + formatFriendlyErrorMessage(msg))
    } finally {
      setSendingSignLink(false)
    }
  }

  // Reenviar por E-mail simples
  const handleResendEmail = async () => {
    try {
      setSendingEmail(true)
      const res = await resendContract({
        contract_id: contract.id,
        channel: 'email',
        email: studentEmail || contract.student_email,
      })
      if (res.email_sent) {
        toast.success(`Via do contrato enviada para ${studentEmail || contract.student_email}!`)
      } else {
        toast.error('Falha no envio de e-mail: ' + (res.email_error || 'Erro interno'))
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        'Falha ao reenviar e-mail.'
      toast.error(msg)
    } finally {
      setSendingEmail(false)
    }
  }

  // Formatar mensagem de erro WATI / canais para o usuário de forma amigável
  const formatFriendlyErrorMessage = (rawError?: string | null): string => {
    if (!rawError) return 'Erro na entrega da mensagem.'
    const errLower = rawError.toLowerCase()

    if (
      errLower.includes('401') ||
      errLower.includes('unauthorized') ||
      errLower.includes('invalid access token')
    ) {
      return 'Token da WATI expirado ou inválido. Atualize o token nas configurações da Donna Simpática.'
    }
    if (errLower.includes('403') || errLower.includes('forbidden')) {
      return 'Permissão negada na WATI. Verifique o plano ou perfil do número.'
    }
    if (errLower.includes('404')) {
      return 'Endpoint ou rota da WATI não encontrada. Revise o endereço da API WATI.'
    }
    if (errLower.includes('429')) {
      return 'Limite de requisições excedido na WATI. Aguarde alguns instantes e tente novamente.'
    }
    if (
      errLower.includes('24h') ||
      errLower.includes('session') ||
      errLower.includes('window') ||
      errLower.includes('outside the allowed window')
    ) {
      return 'Janela de 24h do WhatsApp Meta fechada para este aluno. Aguarde contato do aluno ou use template oficial aprovado.'
    }
    if (errLower.includes('configuração') && errLower.includes('não encontrada')) {
      return 'Credenciais da WATI não configuradas. Acesse as configurações da Donna Simpática.'
    }
    return rawError
  }

  // Reenviar por WhatsApp simples
  const handleResendWhatsApp = async () => {
    const phone = studentPhone || contract.student_phone
    if (!phone) {
      toast.error('Aluno não possui telefone cadastrado.')
      return
    }
    try {
      setSendingWhatsApp(true)
      const res = await resendContract({
        contract_id: contract.id,
        channel: 'whatsapp',
        phone: phone,
      })
      if (res.whatsapp_sent) {
        toast.success(`Via do contrato enviada por WhatsApp para ${phone}!`)
      } else {
        const friendlyMsg = formatFriendlyErrorMessage(res.whatsapp_error)
        toast.error('Não foi possível enviar WhatsApp: ' + friendlyMsg)
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        'Falha ao reenviar WhatsApp.'
      toast.error('Não foi possível enviar WhatsApp: ' + formatFriendlyErrorMessage(msg))
    } finally {
      setSendingWhatsApp(false)
    }
  }

  // Disparo manual das credenciais (WhatsApp e E-mail simultâneos)
  const handleSendCredentials = async () => {
    if (!contract?.id) return
    const phone = studentPhone || contract.student_phone
    const email = studentEmail || contract.student_email

    if (!phone && !email) {
      toast.error('Aluno não possui telefone nem e-mail cadastrado para receber credenciais.')
      return
    }

    try {
      setSendingCredentials(true)
      const res = await sendContractCredentials({
        contract_id: contract.id,
        phone: phone,
      })

      if (res.login) setStudentLogin(res.login)
      if (res.password) setStudentPassword(res.password)
      if (res.ead_url) setEadUrl(res.ead_url)

      if (res.success) {
        const parts: string[] = []
        if (res.whatsapp_sent) parts.push('WhatsApp ✅')
        if (res.email_sent) parts.push('E-mail ✅')
        const channelSummary = parts.length > 0 ? ` (${parts.join(', ')})` : ''
        toast.success(`Credenciais entregues com sucesso${channelSummary}!`)

        // Se WhatsApp falhou mas e-mail foi entregue, avisar amigavelmente sobre o WhatsApp
        if (res.email_sent && !res.whatsapp_sent && res.whatsapp_error) {
          toast.warning('Aviso WhatsApp: ' + formatFriendlyErrorMessage(res.whatsapp_error))
        }
      } else {
        const errDetail = res.whatsapp_error || res.error || res.email_error
        const friendly = formatFriendlyErrorMessage(errDetail)
        toast.error('Não foi possível entregar credenciais: ' + friendly)
      }

      onContractUpdated?.({
        ...contract,
        student_login: res.login || studentLogin,
        student_password: res.password || studentPassword,
        ead_url: res.ead_url || eadUrl,
      })
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.data?.message ||
        err?.message ||
        'Falha ao processar credenciais'
      toast.error('Não foi possível enviar credenciais: ' + formatFriendlyErrorMessage(msg))
    } finally {
      setSendingCredentials(false)
    }
  }

  // Impressão / Salvar PDF
  const handlePrint = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Pop-up bloqueado. Permita abas abertas pelo navegador.')
      return
    }

    const printHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Contrato ${contract.contract_number}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1e1b4b; padding: 40px; line-height: 1.6; }
            .header { border-bottom: 2px solid #7c3aed; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
            .title { font-size: 20px; font-weight: bold; color: #6d28d9; }
            .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: bold; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
            .content-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-family: monospace; white-space: pre-wrap; font-size: 13px; }
            .finance-row { display: flex; gap: 12px; margin: 16px 0; }
            .finance-card { flex: 1; border-radius: 10px; padding: 12px; background: #faf5ff; text-align: center; }
            .signature-box { margin-top: 24px; border: 1px solid #7c3aed; background: #f5f3ff; border-radius: 12px; padding: 16px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">Contrato ${contract.contract_number}</div>
              <small>Código de Validação: ${contract.signature_code || contract.contract_number}</small>
            </div>
            <div>Emitido em ${formattedDateStr} às ${formattedTimeStr}</div>
          </div>
          <div class="grid">
            <div class="card">
              <h3>Dados do Aluno</h3>
              <p><strong>Nome:</strong> ${studentName}</p>
              <p><strong>CPF:</strong> ${studentCpf}</p>
              <p><strong>RG:</strong> ${studentRg || 'Não informado'}</p>
              <p><strong>E-mail:</strong> ${studentEmail}</p>
              <p><strong>Telefone:</strong> ${studentPhone || 'Não informado'}</p>
              <p><strong>Endereço:</strong> ${fullAddress || 'Não informado'}</p>
            </div>
            <div class="card">
              <h3>Dados do Curso</h3>
              <p><strong>Curso:</strong> ${courseTitle}</p>
              <p><strong>Tipo:</strong> ${courseType || 'Presencial'}</p>
              <p><strong>Nº Contrato:</strong> ${contract.contract_number}</p>
              <p><strong>Turma / Horário:</strong> ${classNameStr || 'Presencial'} · ${selectedDay} ${selectedTime}</p>
            </div>
          </div>
          <div class="finance-row">
            <div class="finance-card" style="color: #7c3aed;">
              <small>Valor Total</small>
              <div style="font-size: 18px; font-weight: bold;">R$ ${Number(originalAmount).toFixed(2).replace('.', ',')}</div>
            </div>
            <div class="finance-card" style="color: #10b981; background: #f0fdf4;">
              <small>Desconto</small>
              <div style="font-size: 18px; font-weight: bold;">-R$ ${Number(discountAmount).toFixed(2).replace('.', ',')}</div>
            </div>
            <div class="finance-card" style="color: #1e1b4b; background: #f1f5f9;">
              <small>Valor Final</small>
              <div style="font-size: 18px; font-weight: bold;">R$ ${Number(totalAmount).toFixed(2).replace('.', ',')}</div>
            </div>
            <div class="finance-card" style="color: #4b5563; background: #f8fafc;">
              <small>Condição</small>
              <div style="font-size: 18px; font-weight: bold;">${paymentMethod}</div>
            </div>
          </div>
          ${
            isSigned
              ? `<div class="signature-box">
                  <strong>SELOS DE ASSINATURA ELETRÔNICA</strong><br />
                  Signatário: ${contract.signed_signer_name || studentName}<br />
                  Data/Hora: ${contract.signed_at ? new Date(contract.signed_at).toLocaleString('pt-BR') : formattedDateStr}<br />
                  Hash SHA-256: ${contract.signed_content_hash || 'Registrado eletronicamente'}<br />
                  IP de Registro: ${contract.signed_ip || '127.0.0.1'}
                </div>`
              : ''
          }
          <div class="content-box">
${
  contract.contract_html && !contract.contract_html.includes('<div')
    ? contract.contract_html
    : contract.contract_html ||
      `Número do contrato: ${contract.contract_number}\n\nLogin do aluno: ${studentLogin}\nSenha do aluno: ${studentPassword}\n\n${eadUrl}`
}
          </div>          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `
    printWindow.document.write(printHtml)
    printWindow.document.close()
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl rounded-[32px] p-6 sm:p-8 border-violet-100 bg-white dark:border-violet-900/60 dark:bg-card max-h-[92vh] overflow-y-auto">
          {/* Cabeçalho */}
          <DialogHeader className="flex flex-row items-start justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 shadow-xs">
                <FileText className="h-6 w-6" />
              </span>
              <div>
                <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
                  Contrato {contract.contract_number}
                  {isSigned && (
                    <Badge className="bg-emerald-600 text-white font-mono text-[10px] px-2 py-0.5 uppercase gap-1">
                      <ShieldCheck className="h-3 w-3" /> Assinado Eletronicamente
                    </Badge>
                  )}
                </DialogTitle>
                <p className="text-xs text-muted-foreground font-semibold flex items-center gap-2 mt-0.5">
                  <span>Autenticação: {contract.signature_code || 'MDC-AUTENTICADO'}</span>
                  <span>•</span>
                  <span>
                    Emitido em {formattedDateStr} às {formattedTimeStr}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={isEditingFull ? 'destructive' : 'outline'}
                onClick={() => setIsEditingFull(!isEditingFull)}
                className="rounded-xl text-xs font-black gap-1.5"
              >
                <Edit2 className="h-3.5 w-3.5" />
                {isEditingFull ? 'Cancelar Edição' : 'Editar Todos os Campos'}
              </Button>

              {contract.audit_log && contract.audit_log.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowAuditModal(true)}
                  className="rounded-xl text-xs font-bold gap-1 text-muted-foreground hover:text-foreground"
                  title="Ver trilha de auditoria"
                >
                  <History className="h-3.5 w-3.5" />
                  Auditoria ({contract.audit_log.length})
                </Button>
              )}
            </div>
          </DialogHeader>

          {/* Banner de Status */}
          <div
            className={cn(
              'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3.5 rounded-2xl border text-xs font-bold my-4',
              isProblem
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-300'
                : isSigned
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300'
                  : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-300',
            )}
          >
            <div className="flex items-center gap-2">
              {isProblem ? (
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              ) : isSigned ? (
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Clock className="h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span className="font-black text-sm">
                {isProblem
                  ? 'Com Problema (Credenciais Incompletas)'
                  : isSigned
                    ? 'Contrato Assinado Eletronicamente'
                    : 'Aguardando Assinatura do Aluno'}
              </span>
              {isSigned && contract.signed_at && (
                <span className="text-[11px] font-semibold opacity-80">
                  (Assinado em {new Date(contract.signed_at).toLocaleString('pt-BR')})
                </span>
              )}
            </div>

            {/* Ações de Link de Assinatura */}
            <div className="flex items-center gap-1.5 self-end sm:self-auto">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopySignLink}
                className="h-7 text-[11px] rounded-lg font-bold gap-1 bg-white/80 dark:bg-card"
              >
                <Copy className="h-3 w-3" />
                Copiar Link
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => handleSendForSignature('all')}
                disabled={sendingSignLink}
                className="h-7 text-[11px] rounded-lg font-bold gap-1 bg-violet-600 hover:bg-violet-700 text-white"
              >
                <Send className="h-3 w-3" />
                {sendingSignLink ? 'Enviando...' : 'Enviar para Assinatura (Zap/Email)'}
              </Button>
            </div>
          </div>

          {/* Selo de Assinatura Eletrônica (se assinado) */}
          {isSigned && (
            <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-200 dark:bg-violet-950/30 dark:border-violet-900/40 space-y-1.5 text-xs mb-4">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-violet-900 dark:text-violet-200 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-violet-600" />
                  Rastro Jurídico de Assinatura Eletrônica
                </span>
                <a
                  href={`/contrato/validar/${contract.contract_number}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-violet-700 dark:text-violet-300 font-bold hover:underline flex items-center gap-1 text-[11px]"
                >
                  <ExternalLink className="h-3 w-3" /> Validação Pública
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-sans">
                <div>
                  <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                    Signatário
                  </span>
                  <strong className="text-foreground">
                    {contract.signed_signer_name || studentName}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                    Data/Hora
                  </span>
                  <span className="font-mono text-foreground font-semibold">
                    {contract.signed_at
                      ? new Date(contract.signed_at).toLocaleString('pt-BR')
                      : formattedDateStr}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                    IP / Origem
                  </span>
                  <span className="font-mono text-foreground">
                    {contract.signed_ip || '127.0.0.1'}
                  </span>
                </div>
              </div>
              {contract.signed_content_hash && (
                <div className="pt-1">
                  <span className="text-muted-foreground block text-[10px] font-bold uppercase">
                    Hash SHA-256
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground break-all select-all block bg-white/70 dark:bg-background/70 p-1.5 rounded-lg border">
                    {contract.signed_content_hash}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* MODO EDIÇÃO COMPLETA vs MODO VISUALIZAÇÃO */}
          {isEditingFull ? (
            /* ================= PAINEL DE EDIÇÃO ADMIN DE TODOS OS CAMPOS ================= */
            <div className="space-y-5 border border-violet-200 rounded-3xl p-5 bg-violet-50/30 dark:bg-violet-950/20 dark:border-violet-900/50">
              <div className="flex items-center justify-between pb-2 border-b border-violet-200/80">
                <div className="flex items-center gap-2">
                  <Edit2 className="h-4 w-4 text-violet-600" />
                  <h3 className="text-sm font-black text-foreground uppercase tracking-wider">
                    Modo Edição Admin: Todos os Campos Habilitados
                  </h3>
                </div>
                {isSigned && (
                  <Badge variant="destructive" className="text-[10px] font-bold">
                    Aviso: Salvar invalida a assinatura anterior
                  </Badge>
                )}
              </div>

              {/* Seção 1: Dados Pessoais do Aluno */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Dados Pessoais do Aluno
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Nome Completo</span>
                    <Input
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>CPF</span>
                    <Input
                      value={studentCpf}
                      onChange={(e) => setStudentCpf(maskCpf(e.target.value))}
                      className="rounded-xl h-9 text-xs font-mono bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>RG</span>
                    <Input
                      value={studentRg}
                      onChange={(e) => setStudentRg(e.target.value)}
                      placeholder="SSP / Órgão"
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Data de Nascimento</span>
                    <Input
                      value={studentBirthdate}
                      onChange={(e) => setStudentBirthdate(e.target.value)}
                      placeholder="DD/MM/AAAA"
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>E-mail</span>
                    <Input
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Telefone / WhatsApp</span>
                    <Input
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(maskPhone(e.target.value))}
                      className="rounded-xl h-9 text-xs font-mono bg-white dark:bg-card"
                    />
                  </label>
                </div>
                <label className="text-xs font-bold space-y-1 block">
                  <span>Endereço Completo (Rua, Número, Bairro, Cidade-UF, CEP)</span>
                  <Input
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="Ex: Av. Brasil, 1200 - Centro, Vilhena-RO"
                    className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                  />
                </label>
              </div>

              {/* Seção 2: Dados do Curso e Turma */}
              <div className="space-y-3 pt-2 border-t border-violet-200/60">
                <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" /> Curso, Turma e Agendamento
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Título do Curso</span>
                    <Input
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Turma</span>
                    <Input
                      value={classNameStr}
                      onChange={(e) => setClassNameStr(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Modalidade</span>
                    <Input
                      value={courseType}
                      onChange={(e) => setCourseType(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Dia Selecionado</span>
                    <Input
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block sm:col-span-2">
                    <span>Horário</span>
                    <Input
                      value={selectedTime}
                      onChange={(e) => setSelectedTime(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                </div>
              </div>

              {/* Seção 3: Resumo Financeiro */}
              <div className="space-y-3 pt-2 border-t border-violet-200/60">
                <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5" /> Condições Comerciais e Valores
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Valor Total (R$)</span>
                    <Input
                      type="number"
                      step="0.01"
                      value={originalAmount}
                      onChange={(e) => setOriginalAmount(parseFloat(e.target.value) || 0)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Desconto (R$)</span>
                    <Input
                      type="number"
                      step="0.01"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Valor Final (R$)</span>
                    <Input
                      type="number"
                      step="0.01"
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(parseFloat(e.target.value) || 0)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card font-black text-violet-700"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Forma de Pagamento</span>
                    <Input
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                </div>
              </div>

              {/* Seção 4: Credenciais EAD */}
              <div className="space-y-3 pt-2 border-t border-violet-200/60">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" /> Credenciais de Acesso (EAD)
                  </h4>
                  {isDefaultPassword && (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-bold">
                      🔑 Senha Padrão (12345)
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Login do Aluno</span>
                    <Input
                      value={studentLogin}
                      onChange={(e) => setStudentLogin(e.target.value)}
                      placeholder="Ex: janete.henz"
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>Senha do Aluno</span>
                    <Input
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      placeholder="12345"
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                  <label className="text-xs font-bold space-y-1 block">
                    <span>URL do EAD</span>
                    <Input
                      value={eadUrl}
                      onChange={(e) => setEadUrl(e.target.value)}
                      className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                    />
                  </label>
                </div>
              </div>

              {/* Seção 5: Cláusulas Personalizadas e Campos Extras */}
              <div className="space-y-3 pt-2 border-t border-violet-200/60">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> Cláusulas & Campos Personalizados
                  </h4>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddCustomField}
                    className="h-7 text-xs rounded-xl font-bold gap-1 bg-white dark:bg-card"
                  >
                    <Plus className="h-3 w-3" /> Adicionar Cláusula/Campo
                  </Button>
                </div>

                {customFields.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    Nenhuma cláusula personalizada adicionada. Clique no botão acima para
                    acrescentar.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {customFields.map((cf) => (
                      <div
                        key={cf.id}
                        className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-xl border bg-white dark:bg-card"
                      >
                        <Input
                          value={cf.key}
                          onChange={(e) => handleUpdateCustomField(cf.id, e.target.value, cf.value)}
                          placeholder="Nome da Cláusula / Chave"
                          className="sm:w-1/3 rounded-lg h-8 text-xs font-bold"
                        />
                        <Input
                          value={cf.value}
                          onChange={(e) => handleUpdateCustomField(cf.id, cf.key, e.target.value)}
                          placeholder="Texto ou Conteúdo da Cláusula"
                          className="flex-1 rounded-lg h-8 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemoveCustomField(cf.id)}
                          className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50 rounded-lg shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Seção 6: Conteúdo / HTML do Contrato */}
              <div className="space-y-2 pt-2 border-t border-violet-200/60">
                <label className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center justify-between">
                  <span>Conteúdo Completo do Contrato (HTML / Cláusulas)</span>
                  <span className="text-[10px] text-muted-foreground font-semibold">
                    Editável livremente
                  </span>
                </label>
                <Textarea
                  value={contractHtml}
                  onChange={(e) => setContractHtml(e.target.value)}
                  rows={6}
                  className="rounded-2xl text-xs font-mono bg-white dark:bg-card"
                />
              </div>

              {/* Seção 7: Observações Internas */}
              <div className="space-y-1 pt-1">
                <label className="text-xs font-bold text-muted-foreground block">
                  Observações Internas da Matrícula (Admin)
                </label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anotações de secretaria, bolsas, condições especiais..."
                  className="rounded-xl h-9 text-xs bg-white dark:bg-card"
                />
              </div>

              {/* Botões do Rodapé de Edição */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-violet-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditingFull(false)}
                  className="rounded-xl text-xs font-bold"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveClick}
                  disabled={savingFull}
                  className="gradient-button rounded-xl text-xs font-black gap-1.5 px-5 shadow-sm"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingFull ? 'Salvando...' : 'Salvar Todas as Alterações'}
                </Button>
              </div>
            </div>
          ) : (
            /* ================= PAINEL DE VISUALIZAÇÃO PADRÃO (CAPTURA 2) ================= */
            <div className="space-y-4">
              {/* Grid: Dados do Aluno + Dados do Curso */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Card: Dados do Aluno */}
                <div className="rounded-2xl border border-border/80 bg-background/50 p-4 space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-3">
                    <User className="h-3.5 w-3.5 text-violet-600" />
                    Dados do Aluno
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">Nome</span>
                      <strong className="text-foreground text-right">{studentName}</strong>
                    </div>
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">CPF</span>
                      <span className="font-mono text-foreground">{studentCpf}</span>
                    </div>
                    {studentRg && (
                      <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                        <span className="text-muted-foreground font-semibold">RG</span>
                        <span className="font-mono text-foreground">{studentRg}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">E-mail</span>
                      <span
                        className="text-foreground text-right truncate max-w-[200px]"
                        title={studentEmail}
                      >
                        {studentEmail}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">Telefone</span>
                      <span className="font-mono text-foreground">
                        {studentPhone || 'Não informado'}
                      </span>
                    </div>
                    {fullAddress && (
                      <div className="flex justify-between items-baseline py-0.5">
                        <span className="text-muted-foreground font-semibold">Endereço</span>
                        <span
                          className="text-foreground text-right max-w-[220px] truncate"
                          title={fullAddress}
                        >
                          {fullAddress}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card: Dados do Curso */}
                <div className="rounded-2xl border border-border/80 bg-background/50 p-4 space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-3">
                    <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
                    Dados do Curso
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">Curso</span>
                      <strong className="text-foreground text-right max-w-[200px] leading-tight">
                        {courseTitle}
                      </strong>
                    </div>
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">Tipo</span>
                      <Badge variant="outline" className="text-[10px] font-bold py-0">
                        {courseType || 'Presencial'}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                      <span className="text-muted-foreground font-semibold">Nº Contrato</span>
                      <span className="font-mono font-bold text-violet-700 dark:text-violet-300">
                        {contract.contract_number}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline py-0.5">
                      <span className="text-muted-foreground font-semibold">Código Validador</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {contract.signature_code || 'MDC-AUTENTICADO'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Resumo Financeiro (4 Cards da Captura 2) */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-violet-600" />
                  Resumo Financeiro
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Valor Total (Roxo) */}
                  <div className="rounded-2xl bg-purple-50/80 p-3.5 text-center border border-purple-100 dark:bg-purple-950/30 dark:border-purple-900/40">
                    <div className="text-lg font-black text-purple-700 dark:text-purple-300">
                      R$ {Number(originalAmount).toFixed(2).replace('.', ',')}
                    </div>
                    <span className="text-[10px] font-bold text-purple-900/60 uppercase dark:text-purple-300/70">
                      Valor Total
                    </span>
                  </div>

                  {/* Desconto (Verde) */}
                  <div className="rounded-2xl bg-emerald-50/80 p-3.5 text-center border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900/40">
                    <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      -R$ {Number(discountAmount).toFixed(2).replace('.', ',')}
                    </div>
                    <span className="text-[10px] font-bold text-emerald-800/60 uppercase dark:text-emerald-300/70">
                      Desconto
                    </span>
                  </div>

                  {/* Valor Final */}
                  <div className="rounded-2xl bg-violet-100/60 p-3.5 text-center border border-violet-200/80 dark:bg-violet-950/40 dark:border-violet-900/50">
                    <div className="text-lg font-black text-foreground">
                      R$ {Number(totalAmount).toFixed(2).replace('.', ',')}
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Valor Final
                    </span>
                  </div>

                  {/* Condição de Parcelamento */}
                  <div className="rounded-2xl bg-muted/60 p-3.5 text-center border border-border/80">
                    <div className="text-lg font-black text-foreground">{paymentMethod}</div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Parcelamento
                    </span>
                  </div>
                </div>
              </div>

              {/* Cláusulas Personalizadas adicionadas (se houver) */}
              {customFields.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl border border-violet-200/80 bg-violet-50/30 dark:bg-violet-950/20">
                  <span className="text-[11px] font-black uppercase text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3" /> Cláusulas / Campos Personalizados (
                    {customFields.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {customFields.map((cf) => (
                      <div key={cf.id} className="p-2 rounded-xl bg-white dark:bg-card border">
                        <strong className="text-foreground block text-[11px]">{cf.key}</strong>
                        <span className="text-muted-foreground">{cf.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Conteúdo do Contrato (Caixa de texto igual à captura 2) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-violet-600" />
                    Conteúdo do Contrato & Credenciais EAD
                  </h4>
                  {isDefaultPassword && (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-bold gap-1">
                      🔑 Senha Padrão Ativa (12345)
                    </Badge>
                  )}
                </div>

                <div className="rounded-2xl border border-border/80 bg-background/60 p-4 text-xs text-foreground space-y-3 leading-relaxed shadow-xs max-h-96 overflow-y-auto">
                  {/* Se tem contract_html com as cláusulas completas */}
                  {contract.contract_html ? (
                    <div
                      className="font-sans text-xs space-y-2 text-muted-foreground leading-relaxed whitespace-pre-wrap"
                      dangerouslySetInnerHTML={{
                        __html: contract.contract_html.startsWith('<')
                          ? contract.contract_html
                          : `<div class="font-mono text-xs whitespace-pre-wrap">${contract.contract_html}</div>`,
                      }}
                    />
                  ) : (
                    <div className="font-mono text-xs space-y-2 whitespace-pre-wrap">
                      <p>Número do contrato: {contract.contract_number}</p>
                      <p>
                        Login do aluno:{' '}
                        <span className={cn('font-bold', !studentLogin && 'text-rose-500 italic')}>
                          {studentLogin || '(vazio - clique em Editar Todos os Campos)'}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        Senha do aluno:{' '}
                        <span
                          className={cn('font-bold', !studentPassword && 'text-rose-500 italic')}
                        >
                          {studentPassword || '(vazio - clique em Editar Todos os Campos)'}
                        </span>
                        {isDefaultPassword && (
                          <span className="text-[10px] font-sans font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200">
                            padrão
                          </span>
                        )}
                      </p>
                      <p className="pt-2 text-violet-600 dark:text-violet-400 font-bold">
                        {eadUrl}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Botões de Ação na barra inferior: PDF, Reenviar Email, Reenviar WhatsApp */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/80 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handlePrint}
              className="rounded-2xl text-xs font-bold gap-1.5"
            >
              <Printer className="h-3.5 w-3.5 text-violet-600" />
              Imprimir / Salvar PDF
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleResendEmail}
                disabled={sendingEmail}
                className="rounded-2xl text-xs font-bold gap-1.5 hover:bg-violet-50 dark:hover:bg-violet-950/40"
              >
                <Mail className="h-3.5 w-3.5 text-violet-600" />
                Reenviar E-mail
              </Button>

              <Button
                type="button"
                onClick={handleResendWhatsApp}
                disabled={sendingWhatsApp}
                className="rounded-2xl text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Reenviar WhatsApp
              </Button>

              {/* Botão de Envio de Credenciais (Item 1 do Requisito) */}
              <Button
                type="button"
                onClick={handleSendCredentials}
                disabled={sendingCredentials}
                className="rounded-2xl text-xs font-black gap-1.5 bg-violet-600 hover:bg-violet-700 text-white shadow-xs"
                title="Enviar credenciais de acesso ao aluno pelo formato oficial"
              >
                <Lock className="h-3.5 w-3.5" />
                {sendingCredentials ? 'Enviando...' : 'Enviar credenciais'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Invalidação de Assinatura */}
      <Dialog open={confirmInvalidateOpen} onOpenChange={setConfirmInvalidateOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6 border-rose-200 bg-white dark:bg-card">
          <div className="text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <DialogTitle className="text-lg font-black text-foreground">
              Atenção: Invalidação de Assinatura
            </DialogTitle>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Este contrato já foi assinado eletronicamente pelo aluno em{' '}
              <strong>
                {contract.signed_at
                  ? new Date(contract.signed_at).toLocaleString('pt-BR')
                  : formattedDateStr}
              </strong>
              . Alterar os termos agora <strong>invalidará a assinatura anterior</strong> e o
              contrato voltará para status "Pendente", exigindo novo aceite do aluno.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmInvalidateOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => executeSaveContract(true)}
                disabled={savingFull}
                className="rounded-xl text-xs font-black gap-1"
              >
                Confirmar Alteração & Invalidar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Trilha de Auditoria */}
      <Dialog open={showAuditModal} onOpenChange={setShowAuditModal}>
        <DialogContent className="max-w-xl rounded-3xl p-6 max-h-[85vh] overflow-y-auto">
          <DialogHeader className="pb-3 border-b">
            <DialogTitle className="text-base font-black text-foreground flex items-center gap-2">
              <History className="h-4 w-4 text-violet-600" /> Trilha de Auditoria do Contrato
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            {contract.audit_log && contract.audit_log.length > 0 ? (
              contract.audit_log.map((log: ContractAuditLogEntry, idx: number) => (
                <div key={idx} className="p-3.5 rounded-2xl border bg-muted/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-mono text-[10px] font-bold">
                      {log.action}
                    </Badge>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {new Date(log.timestamp).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <p className="text-foreground font-semibold">
                    Executado por: <span className="font-mono">{log.performed_by}</span>
                  </p>
                  {log.details && <p className="text-muted-foreground">{log.details}</p>}
                  {log.signature_invalidated && (
                    <span className="inline-block text-[10px] font-bold text-rose-600">
                      ⚠ Assinatura anterior invalidada devido a alterações.
                    </span>
                  )}
                  {log.changes && log.changes.length > 0 && (
                    <div className="pt-1 border-t text-[11px] space-y-0.5">
                      <span className="font-bold text-muted-foreground">Campos alterados:</span>
                      <ul className="list-disc pl-4 text-muted-foreground">
                        {log.changes.map((ch, i) => (
                          <li key={i}>
                            <strong>{ch.field}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-center py-4">
                Nenhum registro de auditoria.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
