import React, { useState } from 'react'
import {
  FileText,
  X,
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
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import type { StudentContractRecord } from '@/types/community'
import { updateStudentContract, resendContract } from '@/services/community'
import { cn } from '@/lib/utils'

interface ContratoDetalhesModalProps {
  contract: StudentContractRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onContractUpdated?: (updated: StudentContractRecord) => void
}

export function ContratoDetalhesModal({
  contract,
  open,
  onOpenChange,
  onContractUpdated,
}: ContratoDetalhesModalProps) {
  const [studentLogin, setStudentLogin] = useState(contract?.student_login || '')
  const [studentPassword, setStudentPassword] = useState(contract?.student_password || '')
  const [eadUrl, setEadUrl] = useState(contract?.ead_url || 'http://ead.conectinove.com.br')
  const [isEditingCredentials, setIsEditingCredentials] = useState(false)
  const [savingCredentials, setSavingCredentials] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false)

  // Sincronizar quando contract mudar
  React.useEffect(() => {
    if (contract) {
      setStudentLogin(contract.student_login || '')
      setStudentPassword(contract.student_password || '')
      setEadUrl(contract.ead_url || 'http://ead.conectinove.com.br')
    }
  }, [contract])

  if (!contract) return null

  // Status "Com Problema" existe quando faltam login ou senha
  const hasProblem =
    contract.status === 'com_problema' ||
    (!contract.student_login?.trim() && !studentLogin.trim()) ||
    (!contract.student_password?.trim() && !studentPassword.trim())

  const formattedDate = contract.issued_at || contract.created || new Date().toISOString()
  const dateObj = new Date(formattedDate)
  const formattedDateStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '14/08/2026'
  const formattedTimeStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : '15:16'

  // Formatação de Valores
  const originalAmount = contract.original_amount ?? 249.99
  const discountAmount = contract.discount_amount ?? 50.0
  const finalAmount = contract.total_amount ?? 199.99
  const paymentMethodStr = contract.payment_method || '4x boleto'

  // Salvar credenciais de login/senha e atualizar status
  const handleSaveCredentials = async () => {
    try {
      setSavingCredentials(true)
      const nextStatus = studentLogin.trim() && studentPassword.trim() ? 'assinado' : 'com_problema'

      const contentBox = `Número do contrato: ${contract.contract_number}\n\nLogin do aluno: ${studentLogin.trim()}\n\nSenha do aluno: ${studentPassword.trim()}\n\n${eadUrl.trim()}`

      const updated = await updateStudentContract(contract.id, {
        student_login: studentLogin.trim(),
        student_password: studentPassword.trim(),
        ead_url: eadUrl.trim(),
        status: nextStatus,
        contract_html: `<pre style="font-family: inherit; white-space: pre-wrap;">${contentBox}</pre>`,
      })

      setIsEditingCredentials(false)
      onContractUpdated?.(updated)
      toast.success(
        nextStatus === 'assinado'
          ? 'Credenciais salvas com sucesso! Status atualizado para Assinado.'
          : 'Credenciais salvas. Preencha login e senha para resolver o problema.',
      )
    } catch (err) {
      console.error(err)
      toast.error('Erro ao atualizar credenciais do contrato.')
    } finally {
      setSavingCredentials(false)
    }
  }

  // Ação de Impressão / PDF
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
              <p><strong>Nome:</strong> ${contract.student_name}</p>
              <p><strong>CPF:</strong> ${contract.student_cpf}</p>
              <p><strong>E-mail:</strong> ${contract.student_email}</p>
              <p><strong>Telefone:</strong> ${contract.student_phone || 'Não informado'}</p>
            </div>
            <div class="card">
              <h3>Dados do Curso</h3>
              <p><strong>Curso:</strong> ${contract.course_title}</p>
              <p><strong>Tipo:</strong> ${contract.course_type || 'Presencial'}</p>
              <p><strong>Nº Contrato:</strong> ${contract.contract_number}</p>
              <p><strong>Turma / Horário:</strong> ${contract.class_name || 'Presencial'} · ${contract.selected_day || ''} ${contract.selected_time || ''}</p>
            </div>
          </div>
          <div class="finance-row">
            <div class="finance-card" style="color: #7c3aed;">
              <small>Valor Total</small>
              <div style="font-size: 18px; font-weight: bold;">R$ ${originalAmount.toFixed(2).replace('.', ',')}</div>
            </div>
            <div class="finance-card" style="color: #10b981; background: #f0fdf4;">
              <small>Desconto</small>
              <div style="font-size: 18px; font-weight: bold;">-R$ ${discountAmount.toFixed(2).replace('.', ',')}</div>
            </div>
            <div class="finance-card" style="color: #1e1b4b; background: #f1f5f9;">
              <small>Valor Final</small>
              <div style="font-size: 18px; font-weight: bold;">R$ ${finalAmount.toFixed(2).replace('.', ',')}</div>
            </div>
            <div class="finance-card" style="color: #4b5563; background: #f8fafc;">
              <small>Condição</small>
              <div style="font-size: 18px; font-weight: bold;">${paymentMethodStr}</div>
            </div>
          </div>
          <div class="content-box">
Número do contrato: ${contract.contract_number}

Login do aluno: ${studentLogin}
Senha do aluno: ${studentPassword}

${eadUrl}
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `
    printWindow.document.write(printHtml)
    printWindow.document.close()
  }

  // Reenviar por E-mail
  const handleResendEmail = async () => {
    try {
      setSendingEmail(true)
      const res = await resendContract({
        contract_id: contract.id,
        channel: 'email',
        email: contract.student_email,
      })
      if (res.email_sent) {
        toast.success(`Contrato enviado com sucesso para ${contract.student_email}!`)
      } else {
        toast.error('Não foi possível enviar o e-mail: ' + (res.email_error || 'Erro interno'))
      }
    } catch {
      toast.error('Falha ao reenviar e-mail.')
    } finally {
      setSendingEmail(false)
    }
  }

  // Reenviar por WhatsApp
  const handleResendWhatsApp = async () => {
    if (!contract.student_phone) {
      toast.error('Aluno não possui telefone cadastrado.')
      return
    }
    try {
      setSendingWhatsApp(true)
      const res = await resendContract({
        contract_id: contract.id,
        channel: 'whatsapp',
        phone: contract.student_phone,
      })
      if (res.whatsapp_sent) {
        toast.success(`Contrato enviado via WhatsApp para ${contract.student_phone}!`)
      } else {
        toast.error(
          'Não foi possível enviar o WhatsApp: ' + (res.whatsapp_error || 'Erro no envio'),
        )
      }
    } catch {
      toast.error('Falha ao reenviar WhatsApp.')
    } finally {
      setSendingWhatsApp(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl rounded-[32px] p-6 sm:p-8 border-violet-100 bg-white dark:border-violet-900/60 dark:bg-card max-h-[92vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-start justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
                Contrato {contract.contract_number}
              </DialogTitle>
              <p className="text-xs text-muted-foreground font-semibold">
                Detalhes completos do contrato
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Banner de Status igual à Captura 2 */}
        <div
          className={cn(
            'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3.5 rounded-2xl border text-xs font-bold my-4',
            hasProblem
              ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300',
          )}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className={cn('h-4 w-4 shrink-0', !hasProblem && 'hidden')} />
            <CheckCircle2 className={cn('h-4 w-4 shrink-0', hasProblem && 'hidden')} />
            <span className="font-black text-sm">
              {hasProblem ? 'Com Problema' : 'Contrato Assinado e Regular'}
            </span>
            {hasProblem && (
              <span className="text-[11px] font-semibold text-rose-600/80">
                (Falta preencher Login e Senha de acesso ao EAD)
              </span>
            )}
          </div>
          <div className="text-muted-foreground text-[11px] font-medium">
            Emitido em {formattedDateStr} às {formattedTimeStr}
          </div>
        </div>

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
                <strong className="text-foreground text-right">{contract.student_name}</strong>
              </div>
              <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                <span className="text-muted-foreground font-semibold">CPF</span>
                <span className="font-mono text-foreground">{contract.student_cpf}</span>
              </div>
              <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                <span className="text-muted-foreground font-semibold">E-mail</span>
                <span
                  className="text-foreground text-right truncate max-w-[200px]"
                  title={contract.student_email}
                >
                  {contract.student_email}
                </span>
              </div>
              <div className="flex justify-between items-baseline py-0.5">
                <span className="text-muted-foreground font-semibold">Telefone</span>
                <span className="font-mono text-foreground">
                  {contract.student_phone || 'Não informado'}
                </span>
              </div>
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
                  {contract.course_title}
                </strong>
              </div>
              <div className="flex justify-between items-baseline py-0.5 border-b border-border/40">
                <span className="text-muted-foreground font-semibold">Tipo</span>
                <Badge variant="outline" className="text-[10px] font-bold py-0">
                  {contract.course_type || 'Presencial'}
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
        <div className="mt-4 space-y-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5 text-violet-600" />
            Resumo Financeiro
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Valor Total (Roxo) */}
            <div className="rounded-2xl bg-purple-50/80 p-3.5 text-center border border-purple-100 dark:bg-purple-950/30 dark:border-purple-900/40">
              <div className="text-lg font-black text-purple-700 dark:text-purple-300">
                R$ {originalAmount.toFixed(2).replace('.', ',')}
              </div>
              <span className="text-[10px] font-bold text-purple-900/60 uppercase dark:text-purple-300/70">
                Valor Total
              </span>
            </div>

            {/* Desconto (Verde) */}
            <div className="rounded-2xl bg-emerald-50/80 p-3.5 text-center border border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900/40">
              <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                -R$ {discountAmount.toFixed(2).replace('.', ',')}
              </div>
              <span className="text-[10px] font-bold text-emerald-800/60 uppercase dark:text-emerald-300/70">
                Desconto
              </span>
            </div>

            {/* Valor Final */}
            <div className="rounded-2xl bg-violet-100/60 p-3.5 text-center border border-violet-200/80 dark:bg-violet-950/40 dark:border-violet-900/50">
              <div className="text-lg font-black text-foreground">
                R$ {finalAmount.toFixed(2).replace('.', ',')}
              </div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Valor Final
              </span>
            </div>

            {/* Condição de Parcelamento */}
            <div className="rounded-2xl bg-muted/60 p-3.5 text-center border border-border/80">
              <div className="text-lg font-black text-foreground">{paymentMethodStr}</div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Parcelamento
              </span>
            </div>
          </div>
        </div>

        {/* Conteúdo do Contrato (Caixa de texto igual à captura 2) */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-violet-600" />
              Conteúdo do Contrato
            </h4>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setIsEditingCredentials(!isEditingCredentials)}
              className="text-xs font-bold text-violet-700 dark:text-violet-300 gap-1 h-7 rounded-xl"
            >
              <Edit2 className="h-3 w-3" />
              {isEditingCredentials ? 'Fechar Edição' : 'Preencher Login & Senha'}
            </Button>
          </div>

          {/* Modo Edição das Credenciais */}
          {isEditingCredentials ? (
            <div className="p-4 rounded-2xl border border-violet-200 bg-violet-50/40 dark:border-violet-900/50 dark:bg-violet-950/20 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-bold space-y-1 block">
                  <span className="text-foreground">Login do Aluno (EAD)</span>
                  <Input
                    value={studentLogin}
                    onChange={(e) => setStudentLogin(e.target.value)}
                    placeholder="Ex: janete.muller ou CPF"
                    className="rounded-xl bg-white dark:bg-card"
                  />
                </label>
                <label className="text-xs font-bold space-y-1 block">
                  <span className="text-foreground">Senha Provisória do Aluno</span>
                  <Input
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    placeholder="Ex: Mudar@2026"
                    className="rounded-xl bg-white dark:bg-card"
                  />
                </label>
              </div>
              <label className="text-xs font-bold space-y-1 block">
                <span className="text-foreground">URL do Ambiente Virtual (EAD)</span>
                <Input
                  value={eadUrl}
                  onChange={(e) => setEadUrl(e.target.value)}
                  placeholder="http://ead.conectinove.com.br"
                  className="rounded-xl bg-white dark:bg-card"
                />
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsEditingCredentials(false)}
                  className="rounded-xl text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveCredentials}
                  disabled={savingCredentials}
                  className="gradient-button rounded-xl text-xs font-bold gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar e Atualizar Contrato
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/80 bg-background/60 p-4 font-mono text-xs text-foreground space-y-2 whitespace-pre-wrap leading-relaxed shadow-xs">
              <p>Número do contrato: {contract.contract_number}</p>
              <p>
                Login do aluno:{' '}
                <span className={cn('font-bold', !studentLogin && 'text-rose-500 italic')}>
                  {studentLogin || '(vazio - clique em Preencher Login & Senha)'}
                </span>
              </p>
              <p>
                Senha do aluno:{' '}
                <span className={cn('font-bold', !studentPassword && 'text-rose-500 italic')}>
                  {studentPassword || '(vazio - clique em Preencher Login & Senha)'}
                </span>
              </p>
              <p className="pt-2 text-violet-600 dark:text-violet-400 font-bold">{eadUrl}</p>
            </div>
          )}
        </div>

        {/* Botões de Ação na barra inferior: PDF, Reenviar Email, Reenviar WhatsApp */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/80">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrint}
            className="rounded-2xl text-xs font-bold gap-1.5"
          >
            <Printer className="h-3.5 w-3.5 text-violet-600" />
            Imprimir / Salvar PDF
          </Button>

          <div className="flex items-center gap-2">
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
