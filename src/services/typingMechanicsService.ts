// src/services/typingMechanicsService.ts
/**
 * Motor e serviços dos Mecânicos Avançados de Digitação:
 * - Combo/streak com multiplicador de XP
 * - Modo Desafio com corações/vidas (game over ao zerar)
 * - Modo Palavras Difíceis (acentos, ã/õ/ç, pontuação e números do texto)
 * - Modo Ritmo/Cadência (metrônomo visual bpm alvo)
 * - Modo Pressão (barra de derrota que avança a cada erro)
 * - Calcanhar de Aquiles: persistência de histórico de erros por tecla e geração de treino focado
 */

export interface KeyMistakeStat {
  key: string
  label: string
  mistakes: number
  totalAttempts: number
  errorRatePct: number
}

const STORAGE_ACHILLES_PREFIX = 'typing_achilles_heel_keys'

/**
 * Normaliza tecla para exibição e chave no calcanhar de Aquiles
 */
export function normalizeKeyIdentifier(k: string): { id: string; label: string } {
  if (!k) return { id: '', label: '' }
  if (k === ' ') return { id: 'Space', label: 'Espaço' }
  const lower = k.toLowerCase()
  return { id: lower, label: k }
}

/**
 * Carrega estatísticas históricas de erros por tecla do usuário
 */
export function getStoredKeyMistakes(
  userId?: string,
): Record<string, { mistakes: number; attempts: number }> {
  try {
    const key = `${STORAGE_ACHILLES_PREFIX}_${userId || 'guest'}`
    const raw = localStorage.getItem(key)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch {
    /* ignore */
  }
  return {}
}

/**
 * Registra erros e tentativas de teclas em uma sessão
 */
export function recordKeyMistakes(
  mistakesMap: Record<string, number>,
  attemptsMap: Record<string, number>,
  userId?: string,
): KeyMistakeStat[] {
  const current = getStoredKeyMistakes(userId)

  Object.entries(attemptsMap).forEach(([k, count]) => {
    if (!current[k]) {
      current[k] = { mistakes: 0, attempts: 0 }
    }
    current[k].attempts += count
  })

  Object.entries(mistakesMap).forEach(([k, count]) => {
    if (!current[k]) {
      current[k] = { mistakes: 0, attempts: 0 }
    }
    current[k].mistakes += count
  })

  try {
    const key = `${STORAGE_ACHILLES_PREFIX}_${userId || 'guest'}`
    localStorage.setItem(key, JSON.stringify(current))
  } catch {
    /* ignore */
  }

  return getTopAchillesHeelKeys(userId)
}

/**
 * Retorna as teclas "calcanhar de Aquiles" com maior taxa e volume de erro
 */
export function getTopAchillesHeelKeys(userId?: string, limit = 5): KeyMistakeStat[] {
  const data = getStoredKeyMistakes(userId)
  const list: KeyMistakeStat[] = []

  Object.entries(data).forEach(([key, stat]) => {
    if (stat.attempts > 0 && stat.mistakes > 0) {
      const errorRatePct = Math.min(100, Math.round((stat.mistakes / stat.attempts) * 100))
      const { label } = normalizeKeyIdentifier(key)
      list.push({
        key,
        label,
        mistakes: stat.mistakes,
        totalAttempts: stat.attempts,
        errorRatePct,
      })
    }
  })

  // Ordena prioritariamente por taxa de erro e depois por contagem de erros
  list.sort((a, b) => {
    if (b.errorRatePct !== a.errorRatePct) {
      return b.errorRatePct - a.errorRatePct
    }
    return b.mistakes - a.mistakes
  })

  return list.slice(0, limit)
}

/**
 * Gera um texto de treino focado para as teclas calcanhares de Aquiles
 */
export function generateFocusedDrillForKeys(keys: string[]): { title: string; content: string } {
  if (!keys || keys.length === 0) {
    keys = ['ç', 'ã', 'é', 'õ', 'á']
  }

  const cleanKeys = keys.map((k) => (k === 'Space' ? ' ' : k.trim()))

  const wordBank: Record<string, string[]> = {
    ç: [
      'coração',
      'ação',
      'preço',
      'força',
      'maçã',
      'atenção',
      'solução',
      'peça',
      'dança',
      'esforço',
    ],
    ã: [
      'irmão',
      'amanhã',
      'sabão',
      'melão',
      'razão',
      'visão',
      'órgão',
      'padrão',
      'botão',
      'cidadão',
    ],
    õ: [
      'ações',
      'razões',
      'nações',
      'canções',
      'limões',
      'corações',
      'portões',
      'condições',
      'lições',
    ],
    á: ['fácil', 'rápido', 'árvore', 'água', 'páginas', 'lágrima', 'fábrica', 'câmara', 'mágico'],
    é: ['café', 'médio', 'série', 'elétrico', 'mérito', 'século', 'crédito', 'matéria', 'técnico'],
    í: ['difícil', 'líder', 'título', 'saída', 'início', 'mínimo', 'política', 'países', 'ruído'],
    ó: [
      'próximo',
      'lógica',
      'história',
      'negócio',
      'memória',
      'símbolo',
      'vitória',
      'órbita',
      'código',
    ],
    ú: ['saúde', 'açúcar', 'música', 'último', 'único', 'número', 'público', 'baú', 'úmido'],
    ê: ['você', 'três', 'português', 'bebê', 'freguês', 'chinês', 'inglês', 'interesse', 'lêvedo'],
    ô: ['metrô', 'avô', 'robô', 'estômago', 'quilômetro', 'fenômeno', 'pôde'],
    ',': ['isto é,', 'além disso,', 'porém,', 'contudo,', 'portanto,', 'assim,', 'com efeito,'],
    '.': ['ponto final.', 'concluiu.', 'iniciou.', 'prática contínua.', 'foco total.'],
    ';': ['item um;', 'item dois;', 'fase inicial;', 'conclusão parcial;'],
    ':': ['atenção:', 'requisito:', 'exemplo:', 'resultado:'],
    '?': ['como praticar?', 'qual a meta?', 'wpm ideal?', 'pronto para acelerar?'],
    '!': ['excelente!', 'parabéns!', 'foco e ritmo!', 'novo recorde!'],
  }

  const selectedWords: string[] = []

  cleanKeys.forEach((k) => {
    const list = wordBank[k.toLowerCase()]
    if (list && list.length > 0) {
      selectedWords.push(...list.slice(0, 3))
    } else {
      // Repetições padrão para a tecla
      selectedWords.push(`${k}${k}${k}`, `${k}a${k}`, `${k}o${k}`)
    }
  })

  // Se poucas palavras foram encontradas, adiciona um treino estruturado
  if (selectedWords.length < 6) {
    selectedWords.push('foco', 'precisão', 'maestria', 'ritmo', 'superação', 'treinamento')
  }

  const unique = Array.from(new Set(selectedWords))
  const drillText = unique.join(' ') + '.'

  return {
    title: `Treino Focado: Teclas [${keys.join(', ')}]`,
    content: drillText,
  }
}

/**
 * Extrai trecho focado em "Palavras Difíceis" a partir do texto atual:
 * palavras com acentos (á, é, í, ó, ú, â, ê, ô), til (ã, õ), cedilha (ç),
 * pontuação forte (?, !, ;, :, ", ') e números.
 */
export function extractHardWordsExcerpt(text: string): string {
  if (!text || text.trim().length === 0) {
    return 'Atenção, ação, emoção! Prática, ritmo, precisão e coração: 100% de dedicação.'
  }

  const words = text.split(/\s+/)
  const hardRegex = /[áàâãéêíóôõúüçÁÀÂÃÉÊÍÓÔÕÚÜÇ0-9;:?!,"'()[\]\\/]/

  const hardWords = words.filter((w) => hardRegex.test(w))

  if (hardWords.length >= 8) {
    // Retorna até 25 palavras difíceis reunidas com pontuação equilibrada
    return hardWords.slice(0, 25).join(' ')
  }

  // Se o texto original tiver poucas palavras difíceis, complementa
  const baseWords = hardWords.length > 0 ? hardWords : words.slice(0, 6)
  const complement = [
    'ação',
    'coração',
    'atenção',
    'prática',
    'ritmo:',
    'precisão;',
    '100%',
    'mudar-curso',
    'dedicação!',
  ]

  const combined = Array.from(new Set([...baseWords, ...complement]))
  return combined.join(' ')
}

/**
 * Calcula multiplicador de XP baseado no streak/combo de acertos consecutivos
 * 0-9 acertos: 1.0x
 * 10-24 acertos: 1.25x
 * 25-49 acertos: 1.5x
 * 50-99 acertos: 2.0x
 * 100+ acertos: 3.0x (Modo Fúria / Maestria)
 */
export function calculateComboMultiplier(combo: number): {
  multiplier: number
  label: string
  badgeColor: string
  isFrenzy: boolean
} {
  if (combo >= 100) {
    return {
      multiplier: 3.0,
      label: '3.0x FÚRIA',
      badgeColor: 'bg-rose-600 text-white animate-pulse',
      isFrenzy: true,
    }
  }
  if (combo >= 50) {
    return {
      multiplier: 2.0,
      label: '2.0x SUPREMO',
      badgeColor: 'bg-amber-500 text-white',
      isFrenzy: false,
    }
  }
  if (combo >= 25) {
    return {
      multiplier: 1.5,
      label: '1.5x TURBO',
      badgeColor: 'bg-violet-600 text-white',
      isFrenzy: false,
    }
  }
  if (combo >= 10) {
    return {
      multiplier: 1.25,
      label: '1.25x COMBO',
      badgeColor: 'bg-emerald-600 text-white',
      isFrenzy: false,
    }
  }
  return {
    multiplier: 1.0,
    label: '1.0x',
    badgeColor: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300',
    isFrenzy: false,
  }
}
