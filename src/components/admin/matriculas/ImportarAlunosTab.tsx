import React, { useState, useRef } from 'react'
import {
  UploadCloud,
  FileText,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Users,
  RefreshCw,
  Sparkles,
  Info,
  Send,
  Eye,
  Trash2,
} from 'lucide-react'
import { Surface, LoadingState, EmptyState } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { validateCpf, maskCpf, maskPhone } from '@/lib/masks'
import {
  renderContractTemplate,
  formatInstallmentsList,
  formatCurrentDatePtBr,
} from '@/lib/contractTemplateEngine'

interface ParsedStudentRow {
  rowNumber: number
  nome: string
  email: string
  cpf: string
  telefone: string
  cidade: string
  turma: string
  forma_pagamento: string
  // Validação
  isValid: boolean
  errors: string[]
}

interface ImportSummaryResult {
  total: number
  importedCount: number
  skippedCount: number
  errorsCount: number
  details: Array<{
    nome: string
    email: string
    status: 'sucesso' | 'ignorado' | 'erro'
    message: string
  }>
}

export function ImportarAlunosTab() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pasteContent, setPasteContent] = useState('')
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([])
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true)
  const [createContract, setCreateContract] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [importResult, setImportResult] = useState<ImportSummaryResult | null>(null)
  const [activeSubTab, setActiveSubTab] = useState<'upload' | 'colar'>('upload')

  // Modelo CSV para download
  const handleDownloadTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [
        'nome;email;cpf;telefone;cidade;turma;forma_pagamento',
        'Carlos Eduardo Silva;carlos.eduardo@exemplo.com;01234567890;11987654321;São Paulo;Turma Presencial Noturno;PIX',
        'Mariana Souza Lima;mariana.souza@exemplo.com;98765432100;21998765432;Rio de Janeiro;Turma Presencial Sábado;CARTAO',
      ].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', 'modelo_importacao_alunos_mudarcurso.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Modelo CSV baixado com sucesso!')
  }

  // Parse de texto CSV
  const parseCsvText = (text: string) => {
    const cleanText = text.replace(/^\uFEFF/, '').trim()
    if (!cleanText) {
      toast.error('O conteúdo fornecido está vazio.')
      return
    }

    const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length <= 1) {
      toast.error('Nenhum dado encontrado além do cabeçalho.')
      return
    }

    // Detectar separador (vírgula ou ponto-e-vírgula ou tab)
    const firstLine = lines[0]
    let sep = ';'
    if (firstLine.includes(';') && !firstLine.includes('\t')) {
      sep = ';'
    } else if (firstLine.includes('\t')) {
      sep = '\t'
    } else if (firstLine.includes(',')) {
      sep = ','
    }

    const headers = firstLine.split(sep).map((h) => h.trim().toLowerCase().replace(/["']/g, ''))
    const nomeIdx = headers.findIndex((h) => h.includes('nome'))
    const emailIdx = headers.findIndex((h) => h.includes('email') || h.includes('e-mail'))
    const cpfIdx = headers.findIndex((h) => h.includes('cpf'))
    const telIdx = headers.findIndex(
      (h) => h.includes('tel') || h.includes('celular') || h.includes('fone'),
    )
    const cidadeIdx = headers.findIndex((h) => h.includes('cidade') || h.includes('polo'))
    const turmaIdx = headers.findIndex((h) => h.includes('turma') || h.includes('curso'))
    const pagIdx = headers.findIndex((h) => h.includes('pag') || h.includes('forma'))

    const parsed: ParsedStudentRow[] = []
    const seenEmails = new Set<string>()
    const seenCpfs = new Set<string>()

    for (let i = 1; i < lines.length; i++) {
      const row = lines[i]
      if (!row.trim()) continue

      const parts = row.split(sep).map((p) => p.trim().replace(/^["']|["']$/g, ''))
      const nome = nomeIdx >= 0 ? parts[nomeIdx] || '' : parts[0] || ''
      const email = (emailIdx >= 0 ? parts[emailIdx] || '' : parts[1] || '').toLowerCase()
      const rawCpf = cpfIdx >= 0 ? parts[cpfIdx] || '' : parts[2] || ''
      const telefone = telIdx >= 0 ? parts[telIdx] || '' : parts[3] || ''
      const cidade = cidadeIdx >= 0 ? parts[cidadeIdx] || '' : parts[4] || ''
      const turma = turmaIdx >= 0 ? parts[turmaIdx] || '' : parts[5] || 'Turma Presencial'
      const forma_pagamento = (pagIdx >= 0 ? parts[pagIdx] || '' : parts[6] || 'PIX').toUpperCase()

      const errors: string[] = []

      // Validação Nome
      if (!nome || nome.length < 3) {
        errors.push('Nome incompleto ou muito curto')
      }

      // Validação E-mail
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!email || !emailRegex.test(email)) {
        errors.push('E-mail em formato inválido')
      } else if (seenEmails.has(email)) {
        errors.push('E-mail duplicado neste arquivo')
      } else {
        seenEmails.add(email)
      }

      // Validação CPF
      const digitsCpf = rawCpf.replace(/\D/g, '')
      if (digitsCpf.length === 11) {
        if (!validateCpf(digitsCpf)) {
          errors.push('CPF com dígito verificador inválido')
        } else if (seenCpfs.has(digitsCpf)) {
          errors.push('CPF duplicado neste arquivo')
        } else {
          seenCpfs.add(digitsCpf)
        }
      } else if (rawCpf) {
        errors.push('CPF deve conter 11 dígitos')
      }

      parsed.push({
        rowNumber: i + 1,
        nome,
        email,
        cpf: digitsCpf ? maskCpf(digitsCpf) : rawCpf,
        telefone: telefone ? maskPhone(telefone) : '',
        cidade: cidade || 'São Paulo',
        turma: turma || 'Presencial MudarCurso',
        forma_pagamento: ['PIX', 'CARTAO', 'BOLETO', 'DINHEIRO'].includes(forma_pagamento)
          ? forma_pagamento
          : 'PIX',
        isValid: errors.length === 0,
        errors,
      })
    }

    setParsedRows(parsed)
    setImportResult(null)
    toast.success(`${parsed.length} linha(s) processada(s) para conferência!`)
  }

  // Manipular arquivo enviado
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = (event.target?.result as string) || ''
      parseCsvText(text)
    }
    reader.readAsText(file, 'utf-8')
  }

  // Executar Importação em Lote
  const handleExecuteImport = async () => {
    if (parsedRows.length === 0) {
      toast.error('Nenhum aluno carregado para importar.')
      return
    }

    const validRows = parsedRows.filter((r) => r.isValid)
    if (validRows.length === 0) {
      toast.error('Nenhuma linha válida para importar. Corrija os erros listados.')
      return
    }

    setIsProcessing(true)
    let imported = 0
    let skipped = 0
    let errors = 0
    const details: ImportSummaryResult['details'] = []

    for (const row of parsedRows) {
      if (!row.isValid) {
        errors++
        details.push({
          nome: row.nome || 'Linha ' + row.rowNumber,
          email: row.email || '-',
          status: 'erro',
          message: row.errors.join(', '),
        })
        continue
      }

      try {
        // 1. Verificar se usuário já existe
        let studentUserId = ''
        try {
          const existingUser = await pb
            .collection('users')
            .getFirstListItem(`email = "${row.email}"`)
          studentUserId = existingUser.id
        } catch {
          // Usuário não existe, vamos criá-lo
          const cleanDigits = row.cpf.replace(/\D/g, '') || Math.random().toString(36).slice(2, 8)
          const tempPassword = `Aluno@${cleanDigits.slice(0, 6) || '2025'}`
          const createdUser = await pb.collection('users').create({
            email: row.email,
            name: row.nome,
            phone: row.telefone,
            role: 'estudante',
            password: tempPassword,
            passwordConfirm: tempPassword,
            enrollment_origin: 'importacao',
            bio: `Importado via lote em ${new Date().toLocaleDateString('pt-BR')}`,
          })
          studentUserId = createdUser.id
        }

        // 2. Criar ou verificar enrollment
        let enrRecord
        try {
          enrRecord = await pb
            .collection('enrollments')
            .getFirstListItem(`student_email = "${row.email}"`)
          // Se já tem enrollment
          skipped++
          details.push({
            nome: row.nome,
            email: row.email,
            status: 'ignorado',
            message: 'Matrícula anterior já existente para este e-mail',
          })
        } catch {
          // Cria nova matrícula
          const nowStr = new Date().toISOString()
          enrRecord = await pb.collection('enrollments').create({
            user: studentUserId,
            student_name: row.nome,
            student_email: row.email,
            student_phone: row.telefone,
            student_cpf: row.cpf,
            product_slug: 'matricula-presencial',
            product_name: `Curso Presencial - ${row.turma}`,
            amount: 197.0,
            billing_type: row.forma_pagamento,
            payment_status: 'paga',
            paid_at: nowStr,
            enrollment_origin: 'importacao',
            full_address: `${row.cidade} - Importação em Lote`,
            is_active: true,
          })

          // 3. Gerar contrato se selecionado usando o modelo padrão configurado
          if (createContract && enrRecord?.id) {
            try {
              let templateContent = ''
              try {
                const cSett = await pb
                  .collection('contract_settings')
                  .getFirstListItem('setting_key = "default_settings"')
                if (cSett?.default_model_id) {
                  const mRec = await pb.collection('contract_models').getOne(cSett.default_model_id)
                  if (mRec?.content) templateContent = mRec.content
                }
                if (!templateContent && cSett?.contract_template) {
                  templateContent = cSett.contract_template
                }
              } catch {
                /* intentionally ignored */
              }

              if (!templateContent) {
                try {
                  const fallbackModel = await pb
                    .collection('contract_models')
                    .getFirstListItem('slug = "conectinove-ead-oficial"')
                  if (fallbackModel?.content) templateContent = fallbackModel.content
                } catch {
                  /* intentionally ignored */
                }
              }

              const yearMonth = new Date().toISOString().slice(0, 7).replace('-', '')
              const randSuffix = Math.random().toString(36).substring(2, 8).toUpperCase()
              const contractNumber = `MDC-${yearMonth}-${randSuffix}`
              const signatureCode = contractNumber

              const rawLoginParts = row.nome
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9\s]/g, '')
                .trim()
                .split(/\s+/)
                .filter(Boolean)
              const studentLogin =
                rawLoginParts.length >= 2
                  ? `${rawLoginParts[0]}.${rawLoginParts[rawLoginParts.length - 1]}`
                  : rawLoginParts[0] || 'aluno'
              const studentPassword = '12345'

              const renderedContract = templateContent
                ? renderContractTemplate(templateContent, {
                    numerodocontrato: contractNumber,
                    numero_contrato: contractNumber,
                    codigo_assinatura: signatureCode,
                    login: studentLogin,
                    senha: studentPassword,
                    nome: row.nome,
                    nome_aluno: row.nome,
                    cpf: row.cpf,
                    cpf_aluno: row.cpf,
                    email: row.email,
                    email_aluno: row.email,
                    fone: row.telefone,
                    telefone_aluno: row.telefone,
                    cidade: row.cidade || 'Rolim de Moura',
                    estado: 'RO',
                    nomecurso: `Curso Presencial - ${row.turma}`,
                    nomep: `Curso Presencial - ${row.turma}`,
                    precopacote: 197.0,
                    precopromo_pacote: 197.0,
                    quant_parcelas: 1,
                    todasasparcelas: `1ª parcela — R$ 197,00 — venc. ${formatCurrentDatePtBr()}`,
                    dataprimeira_parcela: formatCurrentDatePtBr(),
                    forma_pagamento: row.forma_pagamento,
                  })
                : `<div style="font-family:sans-serif;padding:24px;"><h1>Contrato de Prestação de Serviços Educacionais - Comunidade MudarCurso</h1><p>Contrato nº <strong>${contractNumber}</strong></p><p>Aluno: <strong>${row.nome}</strong> | CPF: ${row.cpf}</p><p>Turma: ${row.turma}</p><p>Status da Matrícula: Paga via Importação em Lote.</p></div>`

              await pb.collection('student_contracts').create({
                enrollment: enrRecord.id,
                student_user: studentUserId,
                contract_number: contractNumber,
                signature_code: signatureCode,
                student_name: row.nome,
                student_cpf: row.cpf,
                student_email: row.email,
                student_phone: row.telefone,
                student_login: studentLogin,
                student_password: studentPassword,
                course_title: `Curso Presencial - ${row.turma}`,
                class_name: row.turma,
                total_amount: 197.0,
                status: 'ativo',
                contract_html: renderedContract,
                email_sent: sendWelcomeEmail,
                whatsapp_sent: false,
              })
            } catch (cErr) {
              console.warn('Aviso contrato importacao:', cErr)
            }
          }

          // 4. Lançamento no Fluxo de Caixa automático
          try {
            await pb.collection('cash_flow').create({
              type: 'entrada',
              category: 'matricula',
              description: `Matrícula Importada em Lote - ${row.nome} (${row.turma})`,
              amount: 197.0,
              entry_date: nowStr,
              payment_method: row.forma_pagamento,
              status: 'realizado',
              enrollment: enrRecord.id,
              notes: 'Importação em lote de alunos presenciais',
            })
          } catch (cfErr) {
            console.warn('Aviso cash flow importacao:', cfErr)
          }

          imported++
          details.push({
            nome: row.nome,
            email: row.email,
            status: 'sucesso',
            message: 'Matrícula, usuário e contrato criados com sucesso!',
          })
        }
      } catch (err: any) {
        errors++
        details.push({
          nome: row.nome,
          email: row.email,
          status: 'erro',
          message: err?.message || 'Falha ao processar linha',
        })
      }
    }

    setImportResult({
      total: parsedRows.length,
      importedCount: imported,
      skippedCount: skipped,
      errorsCount: errors,
      details,
    })
    setIsProcessing(false)
    toast.success(
      `Importação concluída! ${imported} importado(s), ${skipped} ignorado(s), ${errors} erro(s).`,
    )
  }

  // Limpar dados
  const handleReset = () => {
    setParsedRows([])
    setPasteContent('')
    setImportResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-3xl border border-violet-100/80 bg-white/70 p-6 shadow-xs backdrop-blur-md dark:border-violet-900/40 dark:bg-card/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-md">
              <UploadCloud className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight text-foreground">
                  Importação de Alunos em Lote (CSV)
                </h2>
                <Badge className="bg-violet-600 text-white font-extrabold text-[10px]">
                  Batch Enroll
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                Cadastre turmas inteiras a partir de planilhas CSV com validação automática de CPF,
                e-mail e criação de contratos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              className="rounded-xl text-xs font-bold gap-1.5 h-10 border-violet-200 dark:border-violet-800"
            >
              <Download className="h-4 w-4" />
              Baixar Modelo CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Painel de Entrada: Arquivo ou Colagem */}
      {!importResult && (
        <Surface className="p-6 space-y-5">
          <div className="flex items-center gap-2 border-b pb-3">
            <button
              type="button"
              onClick={() => setActiveSubTab('upload')}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-black transition-all',
                activeSubTab === 'upload'
                  ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Upload de Arquivo CSV
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('colar')}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-black transition-all',
                activeSubTab === 'colar'
                  ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Colar Dados em Texto
            </button>
          </div>

          {activeSubTab === 'upload' ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-violet-200 dark:border-violet-800/60 rounded-3xl p-8 text-center cursor-pointer hover:border-violet-500 hover:bg-violet-50/30 dark:hover:bg-violet-950/20 transition-all flex flex-col items-center justify-center gap-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv,text/plain"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="h-12 w-12 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-black text-foreground">
                  Clique para selecionar seu arquivo CSV de alunos
                </p>
                <p className="text-xs text-muted-foreground font-medium mt-1">
                  Separador suportado: vírgula, ponto-e-vírgula ou tabulação (UTF-8).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="text-xs font-bold text-foreground">
                Cole o conteúdo da sua planilha aqui (cabeçalho + linhas):
              </label>
              <Textarea
                rows={6}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder="nome;email;cpf;telefone;cidade;turma;forma_pagamento&#10;Maria Santos;maria@exemplo.com;12345678909;11999998888;São Paulo;Presencial Noite;PIX"
                className="font-mono text-xs rounded-2xl"
              />
              <Button
                type="button"
                onClick={() => parseCsvText(pasteContent)}
                className="gradient-button rounded-xl text-xs font-black gap-1.5"
              >
                <Sparkles className="h-4 w-4" />
                Processar e Pré-visualizar
              </Button>
            </div>
          )}

          {/* Opções de Lote */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-muted/30 border">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={sendWelcomeEmail}
                onChange={(e) => setSendWelcomeEmail(e.target.checked)}
                className="rounded border-input text-violet-600 focus:ring-violet-500 h-4 w-4"
              />
              <span>Disparar e-mail de boas-vindas com acesso à plataforma</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={createContract}
                onChange={(e) => setCreateContract(e.target.checked)}
                className="rounded border-input text-violet-600 focus:ring-violet-500 h-4 w-4"
              />
              <span>Gerar contrato escolar automático em student_contracts</span>
            </label>
          </div>
        </Surface>
      )}

      {/* Tabela de Conferência (Preview) */}
      {parsedRows.length > 0 && !importResult && (
        <Surface className="p-0 overflow-hidden space-y-4">
          <div className="p-4 bg-muted/20 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-600" />
                Pré-visualização da Importação ({parsedRows.length} registros identificados)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Revise os alunos antes de confirmar. Linhas com erro serão ignoradas ou bloqueadas.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="rounded-xl text-xs font-bold"
              >
                Limpar
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteImport}
                disabled={isProcessing}
                className="gradient-button rounded-xl text-xs font-black gap-1.5 shadow-sm px-4"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Importando em Lote...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Confirmar e Importar {parsedRows.filter((r) => r.isValid).length} Aluno(s)
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground font-black">
                  <th className="py-2.5 px-3">Linha</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Nome</th>
                  <th className="py-2.5 px-3">E-mail</th>
                  <th className="py-2.5 px-3">CPF</th>
                  <th className="py-2.5 px-3">Telefone</th>
                  <th className="py-2.5 px-3">Turma</th>
                  <th className="py-2.5 px-3">Forma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {parsedRows.map((r) => (
                  <tr
                    key={r.rowNumber}
                    className={cn(
                      'hover:bg-muted/20 transition-colors',
                      !r.isValid && 'bg-rose-50/40 dark:bg-rose-950/20',
                    )}
                  >
                    <td className="py-2.5 px-3 font-mono text-muted-foreground">#{r.rowNumber}</td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {r.isValid ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="h-3 w-3" /> Válido
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-black text-rose-600 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded-full"
                          title={r.errors.join('; ')}
                        >
                          <AlertTriangle className="h-3 w-3" /> Erro ({r.errors.length})
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-bold text-foreground">{r.nome}</td>
                    <td className="py-2.5 px-3 text-muted-foreground font-medium">{r.email}</td>
                    <td className="py-2.5 px-3 font-mono">{r.cpf || '-'}</td>
                    <td className="py-2.5 px-3">{r.telefone || '-'}</td>
                    <td className="py-2.5 px-3 font-semibold text-violet-700 dark:text-violet-300">
                      {r.turma}
                    </td>
                    <td className="py-2.5 px-3 font-bold">{r.forma_pagamento}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      )}

      {/* Relatório Final de Execução */}
      {importResult && (
        <Surface className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-base font-black text-foreground">
                  Resultado da Importação em Lote
                </h3>
                <p className="text-xs text-muted-foreground">
                  Relatório consolidado de usuários criados, contratos emitidos e lançamentos no
                  fluxo de caixa.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="rounded-xl text-xs font-bold"
            >
              Nova Importação
            </Button>
          </div>

          {/* Cards de Resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border bg-muted/20 text-center">
              <span className="text-[10px] font-black uppercase text-muted-foreground block">
                Total Linhas
              </span>
              <strong className="text-xl font-black text-foreground">{importResult.total}</strong>
            </div>

            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/30 text-center">
              <span className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300 block">
                Importados c/ Sucesso
              </span>
              <strong className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {importResult.importedCount}
              </strong>
            </div>

            <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/30 text-center">
              <span className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-300 block">
                Ignorados / Existentes
              </span>
              <strong className="text-xl font-black text-amber-600 dark:text-amber-400">
                {importResult.skippedCount}
              </strong>
            </div>

            <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/50 dark:bg-rose-950/30 text-center">
              <span className="text-[10px] font-black uppercase text-rose-700 dark:text-rose-300 block">
                Erros / Falhas
              </span>
              <strong className="text-xl font-black text-rose-600 dark:text-rose-400">
                {importResult.errorsCount}
              </strong>
            </div>
          </div>

          {/* Lista Detalhada */}
          <div className="border rounded-2xl overflow-hidden">
            <div className="p-3 bg-muted/30 border-b text-xs font-bold text-foreground">
              Detalhamento de Linhas Processadas
            </div>
            <div className="max-h-72 overflow-y-auto divide-y text-xs">
              {importResult.details.map((d, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3">
                  <div>
                    <strong className="font-black text-foreground">{d.nome}</strong>
                    <span className="text-muted-foreground ml-2">({d.email})</span>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{d.message}</p>
                  </div>
                  <div>
                    <Badge
                      className={cn(
                        'text-[10px] font-black',
                        d.status === 'sucesso' && 'bg-emerald-600 text-white',
                        d.status === 'ignorado' && 'bg-amber-500 text-white',
                        d.status === 'erro' && 'bg-rose-600 text-white',
                      )}
                    >
                      {d.status.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Surface>
      )}
    </div>
  )
}
