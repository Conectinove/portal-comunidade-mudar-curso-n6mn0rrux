import pb from '@/lib/pocketbase/client'
import type { UserRecord } from '@/types/community'

/** Uma linha da planilha de importação de usuários, já normalizada. */
export interface ImportedUserRow {
  line: number
  name: string
  email: string
  password: string
}

/** Situação de cada linha após a validação. */
export type ImportRowStatus = 'ok' | 'invalid' | 'duplicate' | 'exists' | 'error'

export interface ImportValidationIssue {
  line: number
  name: string
  email: string
  status: ImportRowStatus
  message: string
}

export interface ImportSummary {
  created: number
  ignored: number
  errors: number
  issues: ImportValidationIssue[]
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function clean(value: unknown): string {
  return String(value ?? '').trim()
}

/** Busca o cabeçalho aceitando variações (acentos, maiúsculas, espaços, "e-mail"). */
function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

const NAME_HEADERS = new Set(['nome', 'name', 'usuario', 'nomedoaluno', 'aluno', 'pessoa'])
const EMAIL_HEADERS = new Set([
  'email',
  'emailconfirmar',
  'emailconfirm',
  'correioeletronico',
  'correio',
  'e-mail'.replace('-', ''),
  'mail',
])
const PASSWORD_HEADERS = new Set([
  'senha',
  'password',
  'pass',
  'senhaprovisoria',
  'senhainicial',
  'senhapadrapadrao'.replace('padrao', ''),
  'senhapadrao',
])

function findColumnIndex(headers: string[], candidates: Set<string>): number {
  for (let i = 0; i < headers.length; i++) {
    if (candidates.has(normalizeHeader(headers[i]))) return i
  }
  // fallback por contains (ex.: "E-mail do usuário")
  for (let i = 0; i < headers.length; i++) {
    const h = normalizeHeader(headers[i])
    for (const c of candidates) {
      if (h.includes(c)) return i
    }
  }
  return -1
}

/** Faz o parse de texto CSV aceitando vírgula OU ponto-e-vírgula como separador. */
export function parseCsv(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '')
  const firstLine = cleanText.split(/\r?\n/)[0] || ''
  const semicolons = (firstLine.match(/;/g) || []).length
  const commas = (firstLine.match(/,/g) || []).length
  const delimiter = semicolons > commas ? ';' : ','

  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i]
    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else if (ch === '\r') {
      // ignorado, tratado pelo \n
    } else {
      field += ch
    }
  }
  // última linha (sem \n final)
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

/** Interpreta a planilha (linhas de células já em string) e valida linha a linha. */
export function buildRowsFromMatrix(matrix: string[][]): {
  rows: ImportedUserRow[]
  issues: ImportValidationIssue[]
} {
  const rows: ImportedUserRow[] = []
  const issues: ImportValidationIssue[] = []

  if (matrix.length === 0) {
    return { rows, issues }
  }

  // Procura a primeira linha que contenha um cabeçalho de e-mail/nome conhecido
  let headerIdx = 0
  let headers = matrix[0].map(clean)
  let emailIdx = findColumnIndex(headers, EMAIL_HEADERS)
  if (emailIdx === -1) {
    for (let i = 1; i < Math.min(matrix.length, 5); i++) {
      const candidate = matrix[i].map(clean)
      if (findColumnIndex(candidate, EMAIL_HEADERS) !== -1) {
        headerIdx = i
        headers = candidate
        emailIdx = findColumnIndex(headers, EMAIL_HEADERS)
        break
      }
    }
  }

  const nameIdx = findColumnIndex(headers, NAME_HEADERS)
  const passwordIdx = findColumnIndex(headers, PASSWORD_HEADERS)

  if (emailIdx === -1) {
    issues.push({
      line: 0,
      name: '',
      email: '',
      status: 'invalid',
      message: 'Coluna de e-mail não encontrada no cabeçalho da planilha.',
    })
    return { rows, issues }
  }

  const seenEmails = new Set<string>()
  const startLine = headerIdx + 1

  for (let i = startLine; i < matrix.length; i++) {
    const cells = matrix[i]
    const name = nameIdx >= 0 ? clean(cells[nameIdx]) : ''
    const email = emailIdx >= 0 ? clean(cells[emailIdx]).toLowerCase() : ''
    const password = passwordIdx >= 0 ? clean(cells[passwordIdx]) : ''
    const line = i + 1

    if (!name && !email) continue // linha totalmente vazia

    if (!email || !EMAIL_RE.test(email)) {
      issues.push({ line, name, email, status: 'invalid', message: 'E-mail inválido ou ausente.' })
      continue
    }
    if (seenEmails.has(email)) {
      issues.push({
        line,
        name,
        email,
        status: 'duplicate',
        message: 'E-mail duplicado dentro do arquivo.',
      })
      continue
    }
    if (password.length < 8) {
      issues.push({
        line,
        name,
        email,
        status: 'invalid',
        message: 'A senha precisa ter pelo menos 8 caracteres.',
      })
      continue
    }
    if (!name) {
      issues.push({ line, name, email, status: 'invalid', message: 'Nome ausente.' })
      continue
    }

    seenEmails.add(email)
    rows.push({ line, name, email, password })
  }

  return { rows, issues }
}

/**
 * Cria os usuários de verdade no PocketBase (coleção `users`).
 * O hook de backend faz a criação com SuperUser — nunca deixe o navegador
 * criar contas em nome de outra pessoa.
 */
export async function importUsers(rows: ImportedUserRow[]): Promise<ImportSummary> {
  if (rows.length === 0) {
    return { created: 0, ignored: 0, errors: 0, issues: [] }
  }
  const result = await pb.send<ImportSummary & { issues?: ImportValidationIssue[] }>(
    '/backend/v1/mudarcurso/users-import',
    {
      method: 'POST',
      body: JSON.stringify({
        users: rows.map((r) => ({ name: r.name, email: r.email, password: r.password })),
      }),
      headers: { 'Content-Type': 'application/json' },
    },
  )
  return {
    created: result.created ?? 0,
    ignored: result.ignored ?? 0,
    errors: result.errors ?? 0,
    issues: result.issues ?? [],
  }
}

/** Lista e-mails já cadastrados no PocketBase para o preview (best-effort). */
export async function fetchExistingEmails(): Promise<Set<string>> {
  try {
    const users = await pb.collection<UserRecord>('users').getFullList({
      fields: 'email',
      filter: "email != ''",
    })
    return new Set(users.map((u) => (u.email || '').trim().toLowerCase()))
  } catch {
    return new Set()
  }
}
