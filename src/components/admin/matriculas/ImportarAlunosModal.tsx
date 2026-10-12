import React, { useState, useRef } from 'react'
import {
  Upload,
  Link2,
  FileCode,
  FileText,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
  Mail,
  Users,
  Eye,
  Trash2,
  ExternalLink,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { validateCpf, maskCpf, maskPhone } from '@/lib/masks'

export interface ParsedStudentItem {
  id?: string
  rowNumber: number
  nome: string
  email: string
  cpf: string
  telefone: string
  cidade: string
  turma: string
  forma_pagamento: string
  isValid: boolean
  errors: string[]
}

export interface ImportResultReport {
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

interface ImportarAlunosModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function ImportarAlunosModal({ open, onClose, onSuccess }: ImportarAlunosModalProps) {
  const [activeTab, setActiveTab] = useState<'csv' | 'link' | 'json'>('csv')
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true)

  // CSV State
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [csvText, setCsvText] = useState('')
  const [colMapping, setColMapping] = useState({
    nome: 'nome',
    email: 'email',
    cpf: 'cpf',
    telefone: 'telefone',
    turma: 'turma',
  })

  // JSON State
  const jsonFileInputRef = useRef<HTMLInputElement>(null)
  const [jsonText, setJsonText] = useState('')

  // Link State
  const [linkUrl, setLinkUrl] = useState('')
  const [fetchingLink, setFetchingLink] = useState(false)

  // Common Processing State
  const [parsedList, setParsedList] = useState<ParsedStudentItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [report, setReport] = useState<ImportResultReport | null>(null)

  // Baixar Template CSV
  const handleDownloadTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [
        'nome;email;cpf;telefone;cidade;turma;forma_pagamento',
        'Ana Paula Ferreira;ana.paula@exemplo.com;12345678909;11988887777;São Paulo;Design Web 360;PIX',
        'Marcos Vinicius Lima;marcos.lima@exemplo.com;98765432100;21977776666;Rio de Janeiro;Gestão Comercial;CARTAO',
      ].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', 'modelo_alunos_mudarcurso.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Modelo de importação baixado!')
  }

  // Baixar Exemplo JSON
  const handleDownloadJsonExample = () => {
    const exampleData = [
      {
        nome: 'Juliana Costa e Silva',
        email: 'juliana.costa@exemplo.com',
        cpf: '12345678909',
        telefone: '11988889999',
        cidade: 'São Paulo',
        turma: 'Curso Web Design',
        forma_pagamento: 'PIX',
      },
      {
        nome: 'Rodrigo Santoro Mendes',
        email: 'rodrigo.mendes@exemplo.com',
        cpf: '98765432100',
        telefone: '21977778888',
        cidade: 'Niterói',
        turma: 'Formação SERPRÓ',
        forma_pagamento: 'CARTAO',
      },
    ]

    const blob = new Blob([JSON.stringify(exampleData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'modelo_alunos_mudarcurso.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success('Modelo JSON baixado!')
  }

  // Parse CSV
  const parseCsv = (text: string) => {
    const clean = text.replace(/^\uFEFF/, '').trim()
    if (!clean) {
      toast.error('Conteúdo CSV vazio.')
      return
    }

    const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length <= 1) {
      toast.error('Nenhuma linha de dados encontrada após o cabeçalho.')
      return
    }

    const first = lines[0]
    let sep = ';'
    if (first.includes(';') && !first.includes('\t')) sep = ';'
    else if (first.includes('\t')) sep = '\t'
    else if (first.includes(',')) sep = ','

    const headers = first.split(sep).map((h) => h.trim().toLowerCase().replace(/["']/g, ''))

    const findIndex = (key: string, aliases: string[]) => {
      const idx = headers.findIndex((h) => aliases.some((a) => h.includes(a)))
      return idx >= 0 ? idx : -1
    }

    const nomeIdx = findIndex('nome', ['nome', 'name', 'aluno', 'estudante'])
    const emailIdx = findIndex('email', ['email', 'e-mail', 'mail'])
    const cpfIdx = findIndex('cpf', ['cpf', 'doc', 'documento'])
    const telIdx = findIndex('telefone', ['tel', 'fone', 'celular', 'phone', 'whatsapp'])
    const cidadeIdx = findIndex('cidade', ['cidade', 'polo', 'municipio', 'city'])
    const turmaIdx = findIndex('turma', ['turma', 'curso', 'pacote', 'class'])
    const pagIdx = findIndex('forma_pagamento', ['pagamento', 'forma', 'pag', 'metodo'])

    const results: ParsedStudentItem[] = []
    const seenEmails = new Set<string>()

    for (let i = 1; i < lines.length; i++) {
      const raw = lines[i]
      if (!raw.trim()) continue

      const parts = raw.split(sep).map((p) => p.trim().replace(/^["']|["']$/g, ''))
      const nome = nomeIdx >= 0 ? parts[nomeIdx] || '' : parts[0] || ''
      const email = (emailIdx >= 0 ? parts[emailIdx] || '' : parts[1] || '').toLowerCase()
      const rawCpf = cpfIdx >= 0 ? parts[cpfIdx] || '' : parts[2] || ''
      const tel = telIdx >= 0 ? parts[telIdx] || '' : parts[3] || ''
      const cidade = cidadeIdx >= 0 ? parts[cidadeIdx] || '' : parts[4] || 'São Paulo'
      const turma = turmaIdx >= 0 ? parts[turmaIdx] || '' : parts[5] || 'Geral'
      const pag = (pagIdx >= 0 ? parts[pagIdx] || '' : parts[6] || 'PIX').toUpperCase()

      const errors: string[] = []

      if (!nome || nome.trim().length < 3) {
        errors.push('Nome muito curto ou vazio')
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!email || !emailRegex.test(email)) {
        errors.push('E-mail inválido')
      } else if (seenEmails.has(email)) {
        errors.push('E-mail duplicado no lote')
      } else {
        seenEmails.add(email)
      }

      const cleanCpf = rawCpf.replace(/\D/g, '')
      if (cleanCpf.length === 11) {
        if (!validateCpf(cleanCpf)) {
          errors.push('Dígito do CPF inválido')
        }
      } else if (rawCpf) {
        errors.push('CPF incompleto (11 dígitos)')
      }

      results.push({
        rowNumber: i + 1,
        nome,
        email,
        cpf: cleanCpf ? maskCpf(cleanCpf) : rawCpf,
        telefone: tel ? maskPhone(tel) : '',
        cidade,
        turma,
        forma_pagamento: ['PIX', 'CARTAO', 'BOLETO', 'DINHEIRO'].includes(pag) ? pag : 'PIX',
        isValid: errors.length === 0,
        errors,
      })
    }

    setParsedList(results)
    setReport(null)
    toast.success(`${results.length} linha(s) processada(s) do CSV.`)
  }

  // Parse JSON
  const parseJson = (text: string) => {
    try {
      const data = JSON.parse(text)
      if (!Array.isArray(data)) {
        toast.error('O JSON deve ser uma lista (array) de alunos.')
        return
      }

      const results: ParsedStudentItem[] = []
      const seenEmails = new Set<string>()

      data.forEach((item: any, idx: number) => {
        const nome = String(item.nome || item.name || item.aluno || '').trim()
        const email = String(item.email || item.mail || '')
          .trim()
          .toLowerCase()
        const rawCpf = String(item.cpf || item.documento || '').trim()
        const tel = String(item.telefone || item.celular || item.whatsapp || '').trim()
        const cidade = String(item.cidade || item.polo || 'São Paulo').trim()
        const turma = String(item.turma || item.curso || 'Geral').trim()
        const pag = String(item.forma_pagamento || item.pagamento || 'PIX').toUpperCase()

        const errors: string[] = []

        if (!nome || nome.length < 3) {
          errors.push('Nome muito curto ou vazio')
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!email || !emailRegex.test(email)) {
          errors.push('E-mail inválido')
        } else if (seenEmails.has(email)) {
          errors.push('E-mail duplicado no lote')
        } else {
          seenEmails.add(email)
        }

        const cleanCpf = rawCpf.replace(/\D/g, '')
        if (cleanCpf.length === 11) {
          if (!validateCpf(cleanCpf)) {
            errors.push('Dígito do CPF inválido')
          }
        }

        results.push({
          rowNumber: idx + 1,
          nome,
          email,
          cpf: cleanCpf ? maskCpf(cleanCpf) : rawCpf,
          telefone: tel ? maskPhone(tel) : '',
          cidade,
          turma,
          forma_pagamento: ['PIX', 'CARTAO', 'BOLETO', 'DINHEIRO'].includes(pag) ? pag : 'PIX',
          isValid: errors.length === 0,
          errors,
        })
      })

      setParsedList(results)
      setReport(null)
      toast.success(`${results.length} aluno(s) extraído(s) do JSON.`)
    } catch {
      toast.error('JSON inválido. Verifique a sintaxe (chaves, aspas e vírgulas).')
    }
  }

  // Baixar via Link Público
  const handleFetchFromLink = async () => {
    if (!linkUrl.trim()) {
      toast.error('Insira a URL pública do CSV ou JSON.')
      return
    }

    try {
      setFetchingLink(true)
      const res = await fetch(linkUrl)
      if (!res.ok) throw new Error(`Falha ao baixar URL: HTTP ${res.status}`)

      const contentType = res.headers.get('content-type') || ''
      const text = await res.text()

      if (
        contentType.includes('json') ||
        linkUrl.endsWith('.json') ||
        text.trim().startsWith('[')
      ) {
        parseJson(text)
      } else {
        parseCsv(text)
      }
      toast.success('Arquivo baixado e processado com sucesso!')
    } catch (err: any) {
      toast.error(`Erro ao carregar link: ${err?.message || 'Falha de rede'}`)
    } finally {
      setFetchingLink(false)
    }
  }

  // Manipular upload de arquivo CSV
  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const text = (event.target?.result as string) || ''
      setCsvText(text)
      parseCsv(text)
    }
    reader.readAsText(file, 'utf-8')
  }

  // Manipular upload de arquivo JSON
  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const text = (event.target?.result as string) || ''
      setJsonText(text)
      parseJson(text)
    }
    reader.readAsText(file, 'utf-8')
  }

  // Executar Importação Real no PocketBase
  const handleExecuteImport = async () => {
    if (parsedList.length === 0) {
      toast.error('Nenhum dado carregado para importar.')
      return
    }

    const validRows = parsedList.filter((r) => r.isValid)
    if (validRows.length === 0) {
      toast.error('Todas as linhas contêm erros de validação.')
      return
    }

    setIsProcessing(true)
    let importedCount = 0
    let skippedCount = 0
    let errorsCount = 0
    const details: ImportResultReport['details'] = []

    for (const item of parsedList) {
      if (!item.isValid) {
        errorsCount++
        details.push({
          nome: item.nome || `Linha ${item.rowNumber}`,
          email: item.email || '-',
          status: 'erro',
          message: item.errors.join('; '),
        })
        continue
      }

      try {
        // 1. Verificar se usuário já existe
        let studentUserId = ''
        let isExistingUser = false
        try {
          const existingUser = await pb
            .collection('users')
            .getFirstListItem(`email = "${item.email}"`)
          studentUserId = existingUser.id
          isExistingUser = true
        } catch {
          // Criar usuário novo
          const cleanDigits = item.cpf.replace(/\D/g, '') || Math.random().toString(36).slice(2, 8)
          const tempPassword = `Aluno@${cleanDigits.slice(0, 6) || '2026'}`
          const createdUser = await pb.collection('users').create({
            email: item.email,
            name: item.nome,
            phone: item.telefone,
            role: 'estudante',
            password: tempPassword,
            passwordConfirm: tempPassword,
            enrollment_origin: 'importacao',
            bio: `Importado em ${new Date().toLocaleDateString('pt-BR')} (${activeTab.toUpperCase()})`,
          })
          studentUserId = createdUser.id
        }

        // 2. Verificar se já possui matrícula ativa
        try {
          await pb.collection('enrollments').getFirstListItem(`student_email = "${item.email}"`)
          // Já existe enrollment
          skippedCount++
          details.push({
            nome: item.nome,
            email: item.email,
            status: 'ignorado',
            message: 'Já possui matrícula registrada no sistema.',
          })
        } catch {
          // Criar nova matrícula
          const nowStr = new Date().toISOString()
          const enr = await pb.collection('enrollments').create({
            student: studentUserId,
            student_name: item.nome,
            student_email: item.email,
            student_phone: item.telefone,
            student_cpf: item.cpf,
            product_slug: 'importacao-lote',
            amount: 497.0,
            billing_type: item.forma_pagamento,
            payment_status: 'paga',
            paid_at: nowStr,
            enrollment_origin: `importacao_${activeTab}`,
            full_address: `${item.cidade} - Importação em Lote`,
            status_aluno: 'ativo',
          })

          // 3. Registrar no fluxo de caixa
          try {
            await pb.collection('cash_flow').create({
              type: 'entrada',
              category: 'matricula',
              description: `Matrícula importada: ${item.nome} (${item.turma})`,
              amount: 497.0,
              entry_date: nowStr.slice(0, 10),
              payment_method: item.forma_pagamento,
              status: 'realizado',
              enrollment: enr.id,
              notes: `Origem: Importação em lote (${activeTab.toUpperCase()})`,
            })
          } catch {
            /* ignore */
          }

          importedCount++
          details.push({
            nome: item.nome,
            email: item.email,
            status: 'sucesso',
            message: `Matrícula ativada com sucesso (${isExistingUser ? 'usuário existente' : 'novo usuário criado'}).`,
          })
        }
      } catch (err: any) {
        errorsCount++
        details.push({
          nome: item.nome,
          email: item.email,
          status: 'erro',
          message: err?.message || 'Falha ao persistir no PocketBase.',
        })
      }
    }

    setIsProcessing(false)
    const reportData: ImportResultReport = {
      total: parsedList.length,
      importedCount,
      skippedCount,
      errorsCount,
      details,
    }
    setReport(reportData)

    if (importedCount > 0) {
      toast.success(`Importação finalizada! ${importedCount} aluno(s) matriculado(s) com sucesso.`)
      onSuccess?.()
    } else if (skippedCount > 0) {
      toast.info('Nenhuma nova matrícula adicionada (alunos já existiam).')
    } else {
      toast.error('Erro na importação de alunos.')
    }
  }

  const handleReset = () => {
    setParsedList([])
    setReport(null)
    setCsvText('')
    setJsonText('')
    setLinkUrl('')
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border-violet-100 dark:border-violet-900/40 p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-md">
              <Upload className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-foreground">
                Importar Alunos
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Cadastre alunos em lote via arquivo CSV, Link público (Google Sheets) ou JSON com
                validação instantânea.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {!report ? (
          <div className="space-y-5 mt-2">
            {/* Abas de Entrada */}
            <Tabs
              value={activeTab}
              onValueChange={(v: any) => {
                setActiveTab(v)
                handleReset()
              }}
            >
              <TabsList className="grid grid-cols-3 bg-muted/60 p-1 rounded-2xl">
                <TabsTrigger
                  value="csv"
                  className="rounded-xl text-xs font-bold gap-2 data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  <FileText className="h-3.5 w-3.5" /> Arquivo CSV
                </TabsTrigger>
                <TabsTrigger
                  value="link"
                  className="rounded-xl text-xs font-bold gap-2 data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  <Link2 className="h-3.5 w-3.5" /> Link Público
                </TabsTrigger>
                <TabsTrigger
                  value="json"
                  className="rounded-xl text-xs font-bold gap-2 data-[state=active]:bg-violet-600 data-[state=active]:text-white"
                >
                  <FileCode className="h-3.5 w-3.5" /> JSON Array
                </TabsTrigger>
              </TabsList>

              {/* ABA CSV */}
              <TabsContent value="csv" className="space-y-4 pt-2">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                  <div>
                    <h4 className="text-xs font-black text-foreground">Modelo padrão de colunas</h4>
                    <p className="text-[11px] text-muted-foreground">
                      nome, email, cpf, telefone, cidade, turma, forma_pagamento
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadTemplate}
                    className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300"
                  >
                    <Download className="h-3.5 w-3.5 mr-1.5" /> Baixar Modelo .CSV
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-violet-200 dark:border-violet-800 rounded-2xl p-6 text-center cursor-pointer hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-all flex flex-col items-center justify-center min-h-[160px]"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv,text/plain"
                      onChange={handleCsvFileUpload}
                      className="hidden"
                    />
                    <Upload className="h-8 w-8 text-violet-600 mb-2" />
                    <span className="text-xs font-black text-foreground">
                      Clique para subir arquivo .CSV
                    </span>
                    <span className="text-[11px] text-muted-foreground mt-1">
                      Suporta separador vírgula ou ponto-e-vírgula
                    </span>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-muted-foreground">
                      Ou cole o conteúdo CSV aqui:
                    </label>
                    <Textarea
                      value={csvText}
                      onChange={(e) => {
                        setCsvText(e.target.value)
                        parseCsv(e.target.value)
                      }}
                      placeholder={`nome;email;cpf;telefone;turma\nMaria Silva;maria@exemplo.com;11122233344;11999998888;Web Design`}
                      className="h-[120px] rounded-2xl font-mono text-[11px]"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* ABA LINK */}
              <TabsContent value="link" className="space-y-4 pt-2">
                <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 space-y-2">
                  <h4 className="text-xs font-black text-foreground">
                    URL Pública de Planilha ou Endpoint
                  </h4>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Você pode usar o link de publicação do Google Sheets (Arquivo &gt; Compartilhar
                    &gt; Publicar na Web &gt; Formato CSV) ou uma URL pública com JSON.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Input
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv"
                    className="rounded-2xl text-xs h-11"
                  />
                  <Button
                    type="button"
                    onClick={handleFetchFromLink}
                    disabled={fetchingLink || !linkUrl.trim()}
                    className="gradient-button rounded-2xl text-xs font-bold shrink-0 px-5"
                  >
                    {fetchingLink ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-1.5" />
                    ) : (
                      <Link2 className="h-4 w-4 mr-1.5" />
                    )}
                    Baixar & Processar
                  </Button>
                </div>
              </TabsContent>

              {/* ABA JSON */}
              <TabsContent value="json" className="space-y-4 pt-2">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                  <div>
                    <h4 className="text-xs font-black text-foreground">Array de Objetos JSON</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Cole seu array JSON ou faça upload do arquivo .json
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => jsonFileInputRef.current?.click()}
                      className="rounded-xl text-xs font-bold"
                    >
                      <input
                        ref={jsonFileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleJsonFileUpload}
                        className="hidden"
                      />
                      <Upload className="h-3.5 w-3.5 mr-1.5" /> Subir .JSON
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadJsonExample}
                      className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300"
                    >
                      <Download className="h-3.5 w-3.5 mr-1.5" /> Exemplo
                    </Button>
                  </div>
                </div>

                <Textarea
                  value={jsonText}
                  onChange={(e) => {
                    setJsonText(e.target.value)
                    parseJson(e.target.value)
                  }}
                  placeholder={`[\n  {\n    "nome": "Carla Dias",\n    "email": "carla@exemplo.com",\n    "cpf": "12345678900",\n    "turma": "Web Design"\n  }\n]`}
                  className="h-[140px] rounded-2xl font-mono text-[11px]"
                />
              </TabsContent>
            </Tabs>

            {/* Configurações Adicionais */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/40 border text-xs">
              <label className="flex items-center gap-2.5 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendWelcomeEmail}
                  onChange={(e) => setSendWelcomeEmail(e.target.checked)}
                  className="rounded text-violet-600 focus:ring-violet-500"
                />
                <Mail className="h-4 w-4 text-violet-600" />
                <span>Enviar e-mail automático de boas-vindas e acesso</span>
              </label>
              <Badge variant="outline" className="text-[10px] font-bold">
                PocketBase Users & Enrollments
              </Badge>
            </div>

            {/* Pré-visualização das Linhas */}
            {parsedList.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-violet-600" />
                    <span className="text-xs font-black text-foreground">
                      Pré-visualização ({parsedList.length} aluno(s) identificado(s))
                    </span>
                    <Badge className="bg-emerald-600 text-white text-[10px]">
                      {parsedList.filter((p) => p.isValid).length} válidos
                    </Badge>
                    {parsedList.some((p) => !p.isValid) && (
                      <Badge className="bg-rose-600 text-white text-[10px]">
                        {parsedList.filter((p) => !p.isValid).length} com avisos
                      </Badge>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleReset}
                    className="text-muted-foreground hover:text-rose-600 text-xs h-7"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> Limpar
                  </Button>
                </div>

                <div className="border rounded-2xl overflow-hidden max-h-[220px] overflow-y-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-muted/70 font-black text-muted-foreground border-b uppercase text-[9px] sticky top-0">
                      <tr>
                        <th className="p-2.5">#</th>
                        <th className="p-2.5">Nome</th>
                        <th className="p-2.5">E-mail</th>
                        <th className="p-2.5">CPF</th>
                        <th className="p-2.5">Turma/Curso</th>
                        <th className="p-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-medium">
                      {parsedList.map((row, idx) => (
                        <tr
                          key={idx}
                          className={cn(
                            row.isValid ? 'hover:bg-muted/30' : 'bg-rose-50/50 dark:bg-rose-950/20',
                          )}
                        >
                          <td className="p-2.5 text-muted-foreground">{row.rowNumber}</td>
                          <td className="p-2.5 font-bold text-foreground">{row.nome || '—'}</td>
                          <td className="p-2.5 font-mono">{row.email || '—'}</td>
                          <td className="p-2.5 font-mono">{row.cpf || '—'}</td>
                          <td className="p-2.5">{row.turma}</td>
                          <td className="p-2.5">
                            {row.isValid ? (
                              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold">
                                Válido
                              </Badge>
                            ) : (
                              <span
                                className="text-rose-600 dark:text-rose-400 font-bold text-[10px] line-clamp-1"
                                title={row.errors.join(', ')}
                              >
                                {row.errors[0]}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Ações Inferiores */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="rounded-2xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleExecuteImport}
                disabled={isProcessing || parsedList.length === 0}
                className="gradient-button rounded-2xl text-xs font-black shadow-md px-6 h-11"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    Importando para o Banco...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Confirmar Importação ({parsedList.filter((p) => p.isValid).length})
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          /* RELATÓRIO PÓS-IMPORTAÇÃO */
          <div className="space-y-5 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl border bg-muted/20 text-center">
                <span className="text-[10px] font-black uppercase text-muted-foreground block">
                  Total Processados
                </span>
                <strong className="text-xl font-black text-foreground">{report.total}</strong>
              </div>

              <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/30 text-center">
                <span className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300 block">
                  Importados c/ Sucesso
                </span>
                <strong className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {report.importedCount}
                </strong>
              </div>

              <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/30 text-center">
                <span className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-300 block">
                  Já Existentes / Pulados
                </span>
                <strong className="text-xl font-black text-amber-600 dark:text-amber-400">
                  {report.skippedCount}
                </strong>
              </div>

              <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/50 dark:bg-rose-950/30 text-center">
                <span className="text-[10px] font-black uppercase text-rose-700 dark:text-rose-300 block">
                  Erros / Falhas
                </span>
                <strong className="text-xl font-black text-rose-600 dark:text-rose-400">
                  {report.errorsCount}
                </strong>
              </div>
            </div>

            <div className="border rounded-2xl overflow-hidden">
              <div className="p-3 bg-muted/40 border-b text-xs font-bold text-foreground">
                Detalhamento dos Alunos
              </div>
              <div className="max-h-[260px] overflow-y-auto divide-y text-xs">
                {report.details.map((d, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <strong className="font-black text-foreground">{d.nome}</strong>
                      <span className="text-muted-foreground ml-2">({d.email})</span>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{d.message}</p>
                    </div>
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
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="rounded-2xl text-xs font-bold"
              >
                Nova Importação
              </Button>
              <Button
                type="button"
                onClick={onClose}
                className="gradient-button rounded-2xl text-xs font-black px-6"
              >
                Concluir & Fechar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
