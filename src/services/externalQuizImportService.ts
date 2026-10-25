import pb from '@/lib/pocketbase/client'

export interface ExternalQuizAttemptRow {
  simuladoTitulo: string
  quizId?: string
  date: string
  score: number // acertos
  totalQuestions: number
  percentage: number // 0 a 100
  timeSpentSeconds?: number
}

export interface QuizParseResult {
  valid: ExternalQuizAttemptRow[]
  invalid: { line: number; raw: string; reason: string }[]
  totalLines: number
}

/**
 * Faz parse de texto colado em CSV ou JSON com resultados/tentativas de simulados.
 * Formatos suportados no CSV:
 * - simulado,data,acertos,total_questoes,percentual,tempo_segundos
 * - Separadores: vírgula, ponto-e-vírgula ou tab
 */
export function parseExternalQuizData(rawText: string): QuizParseResult {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { valid: [], invalid: [], totalLines: 0 }
  }

  // Tentar parse como JSON primeiro
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      const valid: ExternalQuizAttemptRow[] = []
      const invalid: QuizParseResult['invalid'] = []

      list.forEach((item, idx) => {
        const title = String(
          item.simulado ||
            item.title ||
            item.titulo ||
            item.nome ||
            item.quiz ||
            'Simulado Externo',
        ).trim()
        const date = item.date || item.data || new Date().toISOString().slice(0, 10)

        const rawScore = item.score ?? item.acertos ?? item.nota ?? item.pontos
        const rawTotal = item.total_questions ?? item.total ?? item.questoes ?? item.totalQuestions
        const rawPerc = item.percentage ?? item.percentual ?? item.aproveitamento

        let score = Number(rawScore)
        let totalQuestions = Number(rawTotal)
        let percentage = Number(rawPerc)

        // Se total de questões não veio mas percentual e score vieram, deduz total
        if (
          (isNaN(totalQuestions) || totalQuestions <= 0) &&
          !isNaN(score) &&
          !isNaN(percentage) &&
          percentage > 0
        ) {
          totalQuestions = Math.round((score / percentage) * 100)
        }

        // Se total de questões padrão for assumido quando ausente
        if (isNaN(totalQuestions) || totalQuestions <= 0) {
          totalQuestions = isNaN(score) ? 10 : Math.max(score, 10)
        }

        // Se o score não foi informado mas veio percentual, calcula score
        if (isNaN(score) && !isNaN(percentage)) {
          score = Math.round((percentage / 100) * totalQuestions)
        }

        // Se o percentual não veio, calcula de score e total
        if (isNaN(percentage)) {
          percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0
        }

        const timeSpentSeconds = Number(
          item.timeSpentSeconds ?? item.tempo ?? item.duracao ?? item.tempo_segundos ?? 600,
        )

        // Validações
        if (isNaN(score) || score < 0) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Nota/Acertos inválidos (deve ser maior ou igual a 0)',
          })
          return
        }

        if (isNaN(percentage) || percentage < 0 || percentage > 100) {
          invalid.push({
            line: idx + 1,
            raw: JSON.stringify(item),
            reason: 'Percentual inválido (deve estar entre 0% e 100%)',
          })
          return
        }

        if (totalQuestions < score) {
          totalQuestions = score
        }

        valid.push({
          simuladoTitulo: title || 'Simulado Externo',
          quizId: item.quizId || item.quiz_id || undefined,
          date: String(date).slice(0, 10),
          score: Math.round(score),
          totalQuestions: Math.max(1, Math.round(totalQuestions)),
          percentage: Math.min(100, Math.max(0, Math.round(percentage))),
          timeSpentSeconds: isNaN(timeSpentSeconds) ? 600 : timeSpentSeconds,
        })
      })

      return { valid, invalid, totalLines: list.length }
    } catch {
      // Falhou JSON, prossegue para CSV
    }
  }

  // Parse CSV / TSV
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const valid: ExternalQuizAttemptRow[] = []
  const invalid: QuizParseResult['invalid'] = []

  lines.forEach((line, index) => {
    const lineTrimmed = line.trim()
    // Ignorar cabeçalho
    if (
      index === 0 &&
      (lineTrimmed.toLowerCase().includes('simulado') ||
        lineTrimmed.toLowerCase().includes('acerto') ||
        lineTrimmed.toLowerCase().includes('nota') ||
        lineTrimmed.toLowerCase().includes('titulo') ||
        lineTrimmed.toLowerCase().includes('percentual'))
    ) {
      return
    }

    const sep = lineTrimmed.includes('\t') ? '\t' : lineTrimmed.includes(';') ? ';' : ','
    const parts = lineTrimmed.split(sep).map((p) => p.trim().replace(/^["']|["']$/g, ''))

    if (parts.length < 2) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason:
          'Formato insuficiente. Informe ao menos Título e Nota/Acertos (ex: Simulado Português, 8, 10)',
      })
      return
    }

    // Heurística de colunas:
    // Formato 1: Simulado, Data, Acertos, Total, Percentual, Tempo
    // Formato 2: Simulado, Acertos, Total, Data
    // Formato 3: Simulado, Acertos
    const col0 = parts[0]
    let title = col0
    let date = new Date().toISOString().slice(0, 10)
    let scoreNum = NaN
    let totalNum = NaN
    let percNum = NaN
    let tempoNum = 600

    // Verifica se col1 é data no formato YYYY-MM-DD ou DD/MM/YYYY
    const isCol1Date =
      /^\d{4}-\d{2}-\d{2}$/.test(parts[1]) || /^\d{2}\/\d{2}\/\d{4}$/.test(parts[1])

    if (isCol1Date) {
      // col0: titulo, col1: data, col2: acertos, col3: total, col4: percentual
      date = parts[1]
      scoreNum = Number(parts[2]?.replace(/[^0-9.]/g, ''))
      totalNum = parts[3] ? Number(parts[3].replace(/[^0-9.]/g, '')) : NaN
      percNum = parts[4] ? Number(parts[4].replace(/[^0-9.]/g, '')) : NaN
      tempoNum = parts[5] ? Number(parts[5].replace(/[^0-9.]/g, '')) : 600
    } else {
      // col0: titulo, col1: acertos, col2: total, col3: data/percentual
      scoreNum = Number(parts[1]?.replace(/[^0-9.]/g, ''))
      totalNum = parts[2] ? Number(parts[2].replace(/[^0-9.]/g, '')) : NaN

      if (parts[3]) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(parts[3]) || /^\d{2}\/\d{2}\/\d{4}$/.test(parts[3])) {
          date = parts[3]
          percNum = parts[4] ? Number(parts[4].replace(/[^0-9.]/g, '')) : NaN
        } else {
          percNum = Number(parts[3].replace(/[^0-9.]/g, ''))
          date = parts[4] || date
        }
      }
    }

    if (isNaN(scoreNum) || scoreNum < 0) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Nota/Acertos inválidos (deve ser número ≥ 0)',
      })
      return
    }

    if (isNaN(totalNum) || totalNum <= 0) {
      totalNum = Math.max(scoreNum, 10)
    }

    if (totalNum < scoreNum) {
      totalNum = scoreNum
    }

    if (isNaN(percNum)) {
      percNum = totalNum > 0 ? Math.round((scoreNum / totalNum) * 100) : 0
    }

    if (percNum < 0 || percNum > 100) {
      invalid.push({
        line: index + 1,
        raw: lineTrimmed,
        reason: 'Percentual inválido (deve estar entre 0% e 100%)',
      })
      return
    }

    valid.push({
      simuladoTitulo: title || `Simulado Importado #${index + 1}`,
      date: String(date).slice(0, 10),
      score: Math.round(scoreNum),
      totalQuestions: Math.round(totalNum),
      percentage: Math.round(percNum),
      timeSpentSeconds: isNaN(tempoNum) ? 600 : tempoNum,
    })
  })

  return { valid, invalid, totalLines: lines.length }
}

/**
 * Salva tentativas externas importadas em quiz_attempts, garantindo:
 * - Associação a um quiz existente (ou simulado padrão correspondente)
 * - Anti-duplicação: não insere se o usuário já tiver tentativa com mesmo quiz + data + score
 */
export async function saveImportedQuizAttempts(
  userId: string,
  rows: ExternalQuizAttemptRow[],
): Promise<{ successCount: number; duplicateCount: number; errors: string[] }> {
  let successCount = 0
  let duplicateCount = 0
  const errors: string[] = []

  // 1. Carregar lista de quizzes existentes para mapeamento
  let existingQuizzes: Array<{ id: string; title: string }> = []
  try {
    existingQuizzes = await pb.collection('quizzes').getFullList({
      fields: 'id,title',
    })
  } catch {
    existingQuizzes = []
  }

  // Quiz fallback caso nenhum corresponda
  const defaultQuizId = existingQuizzes[0]?.id || ''

  // 2. Carregar tentativas já existentes do usuário para evitar duplicatas idênticas
  let userExistingAttempts: Array<{ quiz: string; score: number; created: string }> = []
  try {
    userExistingAttempts = await pb.collection('quiz_attempts').getFullList({
      filter: `user = "${userId}"`,
      fields: 'quiz,score,created',
    })
  } catch {
    userExistingAttempts = []
  }

  for (const row of rows) {
    try {
      // Localiza o quiz por ID explícito ou por título aproximado
      let targetQuizId = row.quizId
      if (!targetQuizId) {
        const found = existingQuizzes.find(
          (q) =>
            q.title.toLowerCase().includes(row.simuladoTitulo.toLowerCase()) ||
            row.simuladoTitulo.toLowerCase().includes(q.title.toLowerCase()),
        )
        targetQuizId = found ? found.id : defaultQuizId
      }

      if (!targetQuizId) {
        errors.push(
          `Nenhum simulado base encontrado no portal para vincular "${row.simuladoTitulo}".`,
        )
        continue
      }

      // Checar duplicação idêntica (mesmo quiz + mesma data criada + mesmo score)
      const isDuplicate = userExistingAttempts.some((att) => {
        const attDate = (att.created || '').slice(0, 10)
        return att.quiz === targetQuizId && att.score === row.score && attDate === row.date
      })

      if (isDuplicate) {
        duplicateCount++
        continue
      }

      const xpEarned = Math.max(5, Math.round(row.score * 5))

      await pb.collection('quiz_attempts').create({
        user: userId,
        quiz: targetQuizId,
        score: row.score,
        total_questions: row.totalQuestions,
        percentage: row.percentage,
        xp_earned: xpEarned,
        is_first_attempt: false,
        answers: {
          importado: 'fonte_externa',
          simulado_origem: row.simuladoTitulo,
          tempo_segundos: row.timeSpentSeconds || 600,
        },
      })

      // Atualiza lista em memória para evitar duplicações internas do próprio lote
      userExistingAttempts.push({
        quiz: targetQuizId,
        score: row.score,
        created: row.date,
      })

      successCount++
    } catch (err: any) {
      errors.push(
        `Erro ao gravar tentativa "${row.simuladoTitulo}": ${err.message || 'Falha de conexão'}`,
      )
    }
  }

  return { successCount, duplicateCount, errors }
}
