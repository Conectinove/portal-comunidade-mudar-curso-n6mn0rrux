/**
 * Utilitário para interpolação de variáveis em contratos educacionais.
 * Suporta AMBAS as sintaxes:
 *  1. Sintaxe cifrada oficial Conectinove: $variavel$
 *  2. Sintaxe mustache existente do portal: {{variavel}}
 */

export interface ContractTemplateData {
  // Identificação e Credenciais
  numerodocontrato?: string
  numero_contrato?: string
  codigo_assinatura?: string
  login?: string
  login_aluno?: string
  senha?: string
  senha_aluno?: string
  ead_url?: string

  // Dados do Aluno
  nome?: string
  nome_aluno?: string
  nascimento?: string
  data_nascimento?: string
  sexo?: string
  cpf?: string
  cpf_aluno?: string
  rg?: string
  rg_aluno?: string
  rua?: string
  logradouro?: string
  numero?: string
  bairro?: string
  cidade?: string
  estado?: string
  uf?: string
  cep?: string
  email?: string
  email_aluno?: string
  fone?: string
  telefone?: string
  telefone_aluno?: string
  fone2?: string
  telefone_secundario?: string

  // Responsável Legal
  responsavel?: string
  rg_responsavel?: string
  cpf_responsavel?: string

  // Dados do Pacote / Curso / Valores
  nomep?: string
  nome_pacote?: string
  precopacote?: string | number
  quant_parcelas?: string | number
  dataprimeira_parcela?: string
  entrada?: string | number
  valor_parcela_normal?: string | number
  precopromo_pacote?: string | number
  cargapacote?: string | number
  nomecurso?: string
  nome_curso?: string
  turma?: string

  // Parcelas / Financeiro
  todasasparcelas?: string
  valor_total?: string | number
  desconto?: string | number
  valor_final?: string | number
  parcelamento?: string
  forma_pagamento?: string

  // Dados da Empresa / Instituição
  nomeempresa?: string
  cnpj?: string
  datahoje?: string
  data_hoje?: string
}

export const DEFAULT_COMPANY_DATA = {
  nomeempresa: 'Conectinove Escola de Profissões Lucrativas Ltda',
  cnpj: '61.638.611/0001-54',
}

/**
 * Formata um valor numérico para o padrão de moeda brasileiro (R$ 0,00).
 */
export function formatCurrencyPtBr(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'R$ 0,00'
  const num = typeof value === 'number' ? value : parseFloat(String(value).replace(',', '.'))
  if (isNaN(num)) return String(value)
  return `R$ ${num.toFixed(2).replace('.', ',')}`
}

/**
 * Formata a data atual em dd/mm/aaaa.
 */
export function formatCurrentDatePtBr(): string {
  const d = new Date()
  const day = d.getDate().toString().padStart(2, '0')
  const month = (d.getMonth() + 1).toString().padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

/**
 * Monta a lista formatada de todas as parcelas:
 * "1ª parcela — R$ 40,85 — venc. 10/09/2026" (uma por linha)
 */
export function formatInstallmentsList(
  installments?: Array<{
    installment_number?: number
    value?: number
    due_date?: string
    status?: string
  }> | null,
  fallbackCount?: number,
  fallbackValue?: number,
  fallbackFirstDate?: string,
): string {
  if (Array.isArray(installments) && installments.length > 0) {
    return installments
      .map((item, idx) => {
        const num = item.installment_number || idx + 1
        const valStr = formatCurrencyPtBr(item.value)
        let dueStr = 'a definir'
        if (item.due_date) {
          const raw = item.due_date.split('T')[0]
          const parts = raw.split('-')
          if (parts.length === 3) {
            dueStr = `${parts[2]}/${parts[1]}/${parts[0]}`
          } else {
            dueStr = item.due_date
          }
        }
        return `${num}ª parcela — ${valStr} — venc. ${dueStr}`
      })
      .join('\n')
  }

  // Se não tem lista detalhada mas tem contagem
  const count = fallbackCount || 0
  if (count > 0 && fallbackValue && fallbackValue > 0) {
    const lines: string[] = []
    const valStr = formatCurrencyPtBr(fallbackValue)
    for (let i = 1; i <= count; i++) {
      lines.push(
        `${i}ª parcela — ${valStr}${i === 1 && fallbackFirstDate ? ` — venc. ${fallbackFirstDate}` : ''}`,
      )
    }
    return lines.join('\n')
  }

  return '—'
}

/**
 * Constrói o mapa consolidado de variáveis a partir dos dados do contrato/matrícula.
 */
export function buildContractVariablesMap(data: ContractTemplateData): Record<string, string> {
  const contractNumber = data.numerodocontrato || data.numero_contrato || 'MDC-CTR-000000'
  const signatureCode = data.codigo_assinatura || contractNumber
  const studentName = (data.nome || data.nome_aluno || '').trim() || '—'
  const studentCpf = data.cpf || data.cpf_aluno || '—'
  const studentRg = data.rg || data.rg_aluno || '—'
  const birthdate = data.nascimento || data.data_nascimento || '—'
  const gender = data.sexo || 'solteiro(a)'
  const addressStreet = data.rua || data.logradouro || '—'
  const addressNumber = data.numero || 'S/N'
  const addressNeigh = data.bairro || '—'
  const addressCity = data.cidade || 'Rolim de Moura'
  const addressState = data.estado || data.uf || 'RO'
  const addressCep = data.cep || '76940-000'
  const studentEmail = data.email || data.email_aluno || '—'
  const studentPhone = data.fone || data.telefone || data.telefone_aluno || '—'
  const studentPhone2 = data.fone2 || data.telefone_secundario || '—'

  const respName = data.responsavel ? data.responsavel.trim() : '—'
  const respRg = data.rg_responsavel ? data.rg_responsavel.trim() : '—'
  const respCpf = data.cpf_responsavel ? data.cpf_responsavel.trim() : '—'

  const courseTitle =
    data.nomecurso || data.nome_curso || data.nomep || data.nome_pacote || 'Curso Conectinove'
  const packageName = data.nomep || data.nome_pacote || courseTitle
  const courseClass = data.turma || 'Turma Oficial'

  const packPriceFormatted =
    typeof data.precopacote === 'string' && data.precopacote.startsWith('R$')
      ? data.precopacote
      : formatCurrencyPtBr(data.precopacote || data.valor_total)

  const promoPriceFormatted =
    typeof data.precopromo_pacote === 'string' && data.precopromo_pacote.startsWith('R$')
      ? data.precopromo_pacote
      : formatCurrencyPtBr(
          data.precopromo_pacote || data.valor_final || data.precopacote || data.valor_total,
        )

  const normalInstallmentFormatted =
    typeof data.valor_parcela_normal === 'string' && data.valor_parcela_normal.startsWith('R$')
      ? data.valor_parcela_normal
      : formatCurrencyPtBr(data.valor_parcela_normal)

  const entryFormatted =
    typeof data.entrada === 'string' && data.entrada.startsWith('R$')
      ? data.entrada
      : formatCurrencyPtBr(data.entrada || 0)

  const installmentsCount = String(data.quant_parcelas ?? (data.todasasparcelas ? '1' : '1'))
  const firstDueDate = data.dataprimeira_parcela || 'No ato da matrícula'
  const courseWorkload = data.cargapacote ? `${data.cargapacote}h` : '120h'

  const allInstallments = (data.todasasparcelas || '—').trim() || '—'

  const companyName = data.nomeempresa || DEFAULT_COMPANY_DATA.nomeempresa
  const companyCnpj = data.cnpj || DEFAULT_COMPANY_DATA.cnpj
  const dateToday = data.datahoje || data.data_hoje || formatCurrentDatePtBr()

  const studentLogin = data.login || data.login_aluno || 'aluno'
  const studentPassword = data.senha || data.senha_aluno || '12345'
  const eadUrl =
    data.ead_url && !data.ead_url.includes('ead.conectinove.com.br')
      ? data.ead_url
      : 'https://portal-comunidade-mudar-curso-93990.goskip.app'

  const discountFormatted =
    typeof data.desconto === 'string' && data.desconto.startsWith('R$')
      ? data.desconto
      : formatCurrencyPtBr(data.desconto || 0)

  const conditionPayment = data.forma_pagamento || data.parcelamento || `${installmentsCount}x`

  // Mapeamento normalizado para ambas as sintaxes
  return {
    // Novas variáveis $variavel$
    numerodocontrato: contractNumber,
    login: studentLogin,
    senha: studentPassword,
    nome: studentName,
    nascimento: birthdate,
    sexo: gender,
    cpf: studentCpf,
    rg: studentRg,
    rua: addressStreet,
    numero: addressNumber,
    bairro: addressNeigh,
    cidade: addressCity,
    estado: addressState,
    cep: addressCep,
    email: studentEmail,
    fone: studentPhone,
    fone2: studentPhone2,
    responsavel: respName,
    rg_responsavel: respRg,
    cpf_responsavel: respCpf,
    nomep: packageName,
    precopacote: packPriceFormatted,
    quant_parcelas: installmentsCount,
    dataprimeira_parcela: firstDueDate,
    entrada: entryFormatted,
    valor_parcela_normal: normalInstallmentFormatted,
    precopromo_pacote: promoPriceFormatted,
    cargapacote: courseWorkload,
    nomecurso: courseTitle,
    todasasparcelas: allInstallments,
    datahoje: dateToday,
    nomeempresa: companyName,
    cnpj: companyCnpj,

    // Variáveis legadas {{variavel}}
    numero_contrato: contractNumber,
    codigo_assinatura: signatureCode,
    login_aluno: studentLogin,
    senha_aluno: studentPassword,
    nome_aluno: studentName,
    cpf_aluno: studentCpf,
    rg_aluno: studentRg,
    email_aluno: studentEmail,
    telefone_aluno: studentPhone,
    nome_curso: courseTitle,
    turma: courseClass,
    valor_total: packPriceFormatted,
    desconto: discountFormatted,
    valor_final: promoPriceFormatted,
    parcelamento: conditionPayment,
    forma_pagamento: conditionPayment,
    ead_url: eadUrl,
    data_hoje: dateToday,
  }
}

/**
 * Renderiza um template substituindo tanto $variavel$ quanto {{variavel}}.
 */
export function renderContractTemplate(template: string, data: ContractTemplateData): string {
  if (!template) return ''
  const vars = buildContractVariablesMap(data)

  let rendered = template

  // 1. Substituir sintaxe $variavel$ (case-insensitive)
  // Ex: $numerodocontrato$, $login$, $senha$, $nome$, etc.
  rendered = rendered.replace(/\$([a-zA-Z0-9_]+)\$/g, (match, key) => {
    const lowerKey = key.toLowerCase()
    if (lowerKey in vars) {
      return vars[lowerKey]
    }
    return match
  })

  // 2. Substituir sintaxe {{variavel}} (case-insensitive, tolerante a espaços)
  // Ex: {{nome_aluno}}, {{cpf_aluno}}, {{nome}}, etc.
  rendered = rendered.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    const lowerKey = key.toLowerCase()
    if (lowerKey in vars) {
      return vars[lowerKey]
    }
    return match
  })

  return rendered
}

/**
 * Converte um texto de contrato renderizado (plain text com parágrafos) em HTML seguro para visualização/impressão.
 */
export function contractTextToHtml(content: string): string {
  if (!content) return ''
  // Se já contém tags HTML como <h2> ou <p> ou <div
  if (/<(h[1-6]|p|div|table|ul|ol)[^>]*>/i.test(content)) {
    return content
  }

  // Converter quebras de linha em parágrafos e preservar formatação
  const paragraphs = content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)

  return paragraphs
    .map((para) => {
      // Se for título de cláusula (ex: CLÁUSULA PRIMEIRA ou CONTRATO PARTICULAR)
      if (
        /^(CONTRATO|CLÁUSULA|CONTRATADA:|ALUNO CONTRATANTE:|NOME DO PACOTE:|NOME DO CURSO:|TODAS AS PARCELAS)/i.test(
          para,
        )
      ) {
        return `<p style="font-weight: 700; margin: 14px 0 6px 0; color: #1e1b4b;">${para.replace(/\n/g, '<br/>')}</p>`
      }
      return `<p style="margin: 8px 0; line-height: 1.6; text-align: justify; color: #334155;">${para.replace(/\n/g, '<br/>')}</p>`
    })
    .join('\n')
}
