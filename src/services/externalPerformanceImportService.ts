import { pb } from '@/lib/pocketbase/client'

export interface ExternalPerformanceRow {
  wpm: number
  accuracy: number
  date?: string
  licao?: string
  errors?: number
  durationSeconds?: number
}

export interface ParseResult {
  valid: ExternalPerformanceRow[]
  invalid: { line: number; raw: string; reason: string }[]
  totalLines: number
}

/**
 * Faz parse de texto colado em CSV ou JSON com dados de desempenho.
 * Formatos suportados no CSV:
 * - wpm,accuracy,licao,data
 * - Separadores: vírgula, ponto-e-vírgula ou tab
 */
export function parseExternalPerformanceData(rawText: string): ParseResult {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { valid: [], invalid: [], totalLines: 0 }
  }

  // Tentar parse como JSON primeiro
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      const valid: ExternalPerformanceRow[] = []
      const invalid: ParseResult['invalid'] = []

      list.forEach((item, idx) => {
        const wpm = Number(item.wpm ?? item.velocidade ?? item.words_per_minute)
        const accuracy = Number(item.accuracy ?? item.precisao ?? item.acuracia ?? 100)
        const licao = String(item.licao || item.exercise || item.titulo || 'Exercício Importado')
        const date = item.date || item.data || new Date().toISOString()
        const errors = Number(item.errors ?? item.erros ?? 0)
        const durationSeconds = Number(item.durationSeconds ?? item.duracao ?? 60)

        if (isNaN(wpm) || wpm <= 0 || wpm > 350) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'WPM inválido ou fora do limite (1-350)',
          })
          return
        }

        if (isNaN(accuracy) || accuracy < 0 || accuracy > 100) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Precisão inválida (deve estar entre 0 e 100%)',
          })
          return
        }

        valid.push({
          wpm: Math.round(wpm),
          accuracy: Math.round(accuracy),
          licao,
          date: String(date).slice(0, 10),
          errors: isNaN(errors) ? 0 : errors,
          durationSeconds: isNaN(durationSeconds) ? 60 : durationSeconds,
        })
      })

      return { valid, invalid, totalLines: list.length }
    } catch {
      // Falhou JSON, prossegue para CSV
    }
  }

  // Parse CSV / TSV
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const valid: ExternalPerformanceRow[] = []
  const invalid: ParseResult['invalid'] = []

  lines.forEach((line, index) => {
    const lineTrimmed = line.trim()
    // Ignorar linha de cabeçalho
    if (
      index === 0 &&
      (lineTrimmed.toLowerCase().includes('wpm') ||
        lineTrimmed.toLowerCase().includes('precis') ||
        lineTrimmed.toLowerCase().includes('velocidade'))
    ) {
      return
    }

    const sep = lineTrimmed.includes('\t') ? '\t' : lineTrimmed.includes(';') ? ';' : ','
    const parts = lineTrimmed.split(sep).map((p) => p.trim().replace(/^["']|["']$/g, ''))

    if (parts.length < 2) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Formato insuficiente. Informe ao menos WPM e Precisão (ex: 65, 98%)',
      })
      return
    }

    const wpmNum = Number(parts[0].replace(/[^0-9.]/g, ''))
    const accNum = Number(parts[1].replace(/[^0-9.]/g, ''))
    const licao = parts[2] || `Exercício Externo #${index + 1}`
    const date = parts[3] || new Date().toISOString().slice(0, 10)

    if (isNaN(wpmNum) || wpmNum <= 0 || wpmNum > 350) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'WPM inválido ou fora dos limites (1 a 350)',
      })
      return
    }

    if (isNaN(accNum) || accNum < 0 || accNum > 100) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Precisão inválida (deve estar entre 0 e 100)',
      })
      return
    }

    valid.push({
      wpm: Math.round(wpmNum),
      accuracy: Math.round(accNum),
      licao,
      date,
      errors: Math.max(0, Math.round(((100 - accNum) / 100) * 30)),
      durationSeconds: 60,
    })
  })

  return { valid, invalid, totalLines: lines.length }
}

/**
 * Salva a lista de sessões de desempenho importadas na coleção typing_sessions
 */
export async function saveImportedPerformanceSessions(
  userId: string,
  rows: ExternalPerformanceRow[],
): Promise<{ successCount: number; errors: string[] }> {
  let successCount = 0
  const errors: string[] = []

  for (const row of rows) {
    try {
      await pb.collection('typing_sessions').create({
        user: userId,
        wpm: row.wpm,
        wpm_peak: row.wpm + 5,
        accuracy: row.accuracy,
        errors: row.errors ?? 0,
        correct_chars: Math.round(row.wpm * 5),
        total_chars: Math.round(row.wpm * 5 + (row.errors ?? 0)),
        duration_seconds: row.durationSeconds ?? 60,
        completed: true,
        licao: row.licao || 'Importação Externa',
        modulo: 'Importação Externa',
        programa: 'Dados Externos',
        xp_earned: Math.max(15, Math.round(row.wpm * 0.5)),
        is_personal_best: false,
      })
      successCount++
    } catch (err: any) {
      errors.push(`Erro ao gravar linha (${row.licao}): ${err.message || 'Falha no banco'}`)
    }
  }

  return { successCount, errors }
}
