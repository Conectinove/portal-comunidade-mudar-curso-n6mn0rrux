import pb from '@/lib/pocketbase/client'

export interface ExternalCertificationRow {
  title: string
  issuer: string
  issueDate: string
  workloadHours: number
  score?: string
  credentialUrl?: string
  credentialCode?: string
  source?: string
  skills?: string[]
}

export interface CertificationsParseResult {
  valid: ExternalCertificationRow[]
  invalid: { line: number; raw: string; reason: string }[]
  totalLines: number
}

export interface ExternalCertificationRecord {
  id: string
  title: string
  issuer: string
  issue_date: string
  workload_hours: number
  score?: string
  credential_url?: string
  credential_code?: string
  source?: string
  skills?: string[]
  created?: string
}

const URL_RE = /^https?:\/\/\S+$/i

/** Normaliza várias formas de data (YYYY-MM-DD, DD/MM/YYYY, YYYY/MM/DD) para YYYY-MM-DD */
function normalizeDate(raw: string): string | null {
  const t = raw.trim()
  if (!t) return null
  // ISO ou YYYY/MM/DD
  const isoMatch = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`
  }
  // DD/MM/YYYY (formato BR comum em certificados)
  const brMatch = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  if (brMatch) {
    const d = Number(brMatch[1])
    const m = Number(brMatch[2])
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${brMatch[3]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    }
  }
  return null
}

/**
 * Faz parse de texto colado em CSV ou JSON com certificações externas.
 * Colunas CSV (cabeçalho opcional): certificado, instituicao, data, carga_horaria, nota, url
 */
export function parseExternalCertifications(rawText: string): CertificationsParseResult {
  const trimmed = rawText.trim()
  if (!trimmed) return { valid: [], invalid: [], totalLines: 0 }

  // 1. Tentativa JSON
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      const list: any[] = Array.isArray(parsed) ? parsed : [parsed]
      const valid: ExternalCertificationRow[] = []
      const invalid: CertificationsParseResult['invalid'] = []

      list.forEach((item, idx) => {
        const title = String(
          item.certificado || item.title || item.curso || item.exame || item.nome || '',
        ).trim()
        const issuer = String(
          item.instituicao || item.institution || item.emitente || item.issuer || item.orgao || '',
        ).trim()
        const dateNorm = normalizeDate(String(item.data || item.issue_date || item.date || ''))
        const workload = Number(item.carga_horaria || item.workload || item.horas || 0)
        const score = String(item.nota || item.score || item.resultado || '').trim()
        const url = String(item.url || item.credential_url || item.link || '').trim()
        const code = String(item.codigo || item.credential_code || item.id_credencial || '').trim()
        const skillsRaw = item.skills || item.competencias || item.habilidades
        const skills = Array.isArray(skillsRaw)
          ? skillsRaw.map(String).filter(Boolean)
          : typeof skillsRaw === 'string' && skillsRaw.trim()
            ? skillsRaw
                .split(';')
                .map((s: string) => s.trim())
                .filter(Boolean)
            : undefined

        if (!title) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Falta o nome do certificado/curso',
          })
          return
        }
        if (!issuer) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Falta a instituição emitente',
          })
          return
        }
        if (!dateNorm) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Data de conclusão inválida (use AAAA-MM-DD ou DD/MM/AAAA)',
          })
          return
        }
        if (isNaN(workload) || workload < 0 || workload > 10000) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Carga horária inválida (0 a 10.000h)',
          })
          return
        }
        if (url && !URL_RE.test(url)) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'URL da credencial inválida (deve começar com http:// ou https://)',
          })
          return
        }

        valid.push({
          title,
          issuer,
          issueDate: dateNorm,
          workloadHours: Math.round(workload),
          score: score || undefined,
          credentialUrl: url || undefined,
          credentialCode: code || undefined,
          skills,
        })
      })

      return { valid, invalid, totalLines: list.length }
    } catch {
      // Falhou JSON, cai no CSV
    }
  }

  // 2. Parse CSV / TSV
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const valid: ExternalCertificationRow[] = []
  const invalid: CertificationsParseResult['invalid'] = []

  lines.forEach((line, index) => {
    const lineTrimmed = line.trim()

    // Ignorar cabeçalho com nomes conhecidos de coluna
    if (
      index === 0 &&
      (lineTrimmed.toLowerCase().includes('certificado') ||
        lineTrimmed.toLowerCase().includes('instituic') ||
        lineTrimmed.toLowerCase().includes('certificate') ||
        lineTrimmed.toLowerCase().includes('title'))
    ) {
      return
    }

    const sep = lineTrimmed.includes('\t') ? '\t' : lineTrimmed.includes(';') ? ';' : ','
    const parts = lineTrimmed.split(sep).map((p) => p.trim().replace(/^["']|["']$/g, ''))

    if (parts.length < 3) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason:
          'Formato insuficiente. Use: certificado, instituicao, data (AAAA-MM-DD ou DD/MM/AAAA)',
      })
      return
    }

    const title = parts[0]
    const issuer = parts[1]
    const dateNorm = normalizeDate(parts[2])
    const workload = Number((parts[3] || '0').replace(/[^0-9.]/g, ''))
    const score = (parts[4] || '').trim()
    const url = (parts[5] || '').trim()

    if (!title) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Falta o nome do certificado/curso',
      })
      return
    }
    if (!issuer) {
      invalid.push({ line: index + 1, raw: lineTrimmed, reason: 'Falta a instituição emitente' })
      return
    }
    if (!dateNorm) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Data de conclusão inválida (use AAAA-MM-DD ou DD/MM/AAAA)',
      })
      return
    }
    if (isNaN(workload) || workload < 0 || workload > 10000) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Carga horária inválida (0 a 10.000h)',
      })
      return
    }
    if (url && !URL_RE.test(url)) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'URL da credencial inválida (deve começar com http:// ou https://)',
      })
      return
    }

    valid.push({
      title,
      issuer,
      issueDate: dateNorm,
      workloadHours: Math.round(workload),
      score: score || undefined,
      credentialUrl: url || undefined,
    })
  })

  return { valid, invalid, totalLines: lines.length }
}

/** Mapeia registros do PocketBase para o formato do app */
function mapRecord(r: any): ExternalCertificationRecord {
  return {
    id: r.id,
    title: r.title || 'Certificado',
    issuer: r.issuer || 'Instituição',
    issue_date: r.issue_date || '',
    workload_hours: Number(r.workload_hours || 0),
    score: r.score || undefined,
    credential_url: r.credential_url || undefined,
    credential_code: r.credential_code || undefined,
    source: r.source || undefined,
    skills: Array.isArray(r.skills) ? r.skills : undefined,
    created: r.created,
  }
}

/** Lista todas as certificações externas de um aluno */
export async function listExternalCertifications(
  userId: string,
): Promise<ExternalCertificationRecord[]> {
  if (!userId) return []
  try {
    const res = await pb.collection('external_certifications').getFullList({
      filter: `user = "${userId}"`,
      sort: '-issue_date,-created',
      requestKey: null,
    })
    return res.map(mapRecord)
  } catch (err) {
    console.warn('[externalCertifications] Falha ao listar:', err)
    return []
  }
}

/**
 * Salva as certificações importadas evitando duplicatas:
 * mesmo aluno + mesmo título + mesma data de conclusão.
 */
export async function saveImportedCertifications(
  userId: string,
  rows: ExternalCertificationRow[],
): Promise<{ successCount: number; skippedCount: number; errors: string[] }> {
  let successCount = 0
  let skippedCount = 0
  const errors: string[] = []

  if (!userId) {
    return { successCount: 0, skippedCount: rows.length, errors: ['Usuário não autenticado'] }
  }

  // Carrega as certificações existentes para o dedupe
  const existing = await listExternalCertifications(userId)
  const existingKeys = new Set(
    existing.map(
      (c) => `${c.title.trim().toLowerCase()}|${c.issuer.trim().toLowerCase()}|${c.issue_date}`,
    ),
  )

  for (const row of rows) {
    const key = `${row.title.trim().toLowerCase()}|${row.issuer.trim().toLowerCase()}|${row.issueDate}`
    if (existingKeys.has(key)) {
      skippedCount++
      continue
    }
    try {
      await pb.collection('external_certifications').create({
        user: userId,
        title: row.title,
        issuer: row.issuer,
        issue_date: row.issueDate,
        workload_hours: row.workloadHours,
        score: row.score || '',
        credential_url: row.credentialUrl || '',
        credential_code: row.credentialCode || '',
        source: row.source || 'importacao',
        skills: row.skills || [],
      })
      existingKeys.add(key)
      successCount++
    } catch (err: any) {
      errors.push(`Erro ao gravar "${row.title}": ${err?.message || 'falha no banco'}`)
    }
  }

  return { successCount, skippedCount, errors }
}

/** Exclui uma certificação externa (o próprio dono) */
export async function deleteExternalCertification(id: string): Promise<boolean> {
  try {
    await pb.collection('external_certifications').delete(id)
    return true
  } catch (err) {
    console.warn('[externalCertifications] Falha ao excluir:', err)
    return false
  }
}
