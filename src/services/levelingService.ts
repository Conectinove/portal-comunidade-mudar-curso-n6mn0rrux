import pb from '@/lib/pocketbase/client'

export interface LevelingStep {
  id: string
  title: string
  description: string
  targetWpm: number
  targetAccuracy: number
  sampleText: string
  exerciseText?: string
  order: number
}

export interface LevelingExercisePayload {
  trackId: string
  trackTitle?: string
  stepId: string
  stageTitle?: string
  title: string
  targetWpm: number
  minWpm?: number
  targetAccuracy: number
  minAccuracy?: number
  text: string
}

export interface LevelingTrack {
  id: 'fundamentos' | 'velocidade' | 'precisao'
  title: string
  subtitle: string
  badge: string
  color: string
  level?: string
  description?: string
  recommendedWpm?: number
  recommendedAccuracy?: number
  steps: LevelingStep[]
}

export interface UserLevelingProgressRecord {
  id?: string
  user: string
  track_id: string
  step_id: string
  step_order: number
  status: 'locked' | 'current' | 'completed'
  best_wpm: number
  best_accuracy: number
  attempts_count: number
  completed_at?: string
  last_attempt_at?: string
}

export const LEVELING_TRACKS: LevelingTrack[] = [
  {
    id: 'fundamentos',
    title: 'Fundamentos do Teclado',
    subtitle: 'Domínio da linha guia, postura e teclas básicas sem olhar para as mãos',
    description: 'Domínio da linha guia, postura e teclas básicas sem olhar para as mãos',
    badge: 'Iniciante ao Essencial',
    level: 'Iniciante',
    color: 'emerald',
    recommendedWpm: 30,
    recommendedAccuracy: 94,
    steps: [
      {
        id: 'fund-1',
        title: 'Linha Guia (ASDF JKLÇ)',
        description: 'Fixação dos dedos de repouso e retorno automático às posições de ancoragem.',
        targetWpm: 20,
        targetAccuracy: 95,
        sampleText:
          'asdf jklç asdf jklç fa da la sa ka ja asdf jklç fa da la sa ka ja fadada salada calada falada alada.',
        exerciseText:
          'asdf jklç asdf jklç fa da la sa ka ja asdf jklç fa da la sa ka ja fadada salada calada falada alada.',
        order: 1,
      },
      {
        id: 'fund-2',
        title: 'Teclas Centrais (G, H) e Barra de Espaço',
        description: 'Extensão dos indicadores com ritmo constante do polegar no espaço.',
        targetWpm: 24,
        targetAccuracy: 94,
        sampleText:
          'gaga haha gado gola hoje hora halo folha galho filha gado gola haje gaha gado fadas jogadas folhas.',
        exerciseText:
          'gaga haha gado gola hoje hora halo folha galho filha gado gola haje gaha gado fadas jogadas folhas.',
        order: 2,
      },
      {
        id: 'fund-3',
        title: 'Linha Superior (QWERTYUIOP)',
        description: 'Movimento vertical dos dedos para cima sem deslocar os pulsos da mesa.',
        targetWpm: 28,
        targetAccuracy: 93,
        sampleText:
          'quero quatro queijo quarto porta perto prato preto praia torre terra tempo teoria texto teclado toque.',
        exerciseText:
          'quero quatro queijo quarto porta perto prato preto praia torre terra tempo teoria texto teclado toque.',
        order: 3,
      },
      {
        id: 'fund-4',
        title: 'Linha Inferior (ZXCVBNM)',
        description: 'Descida controlada dos dedos para a linha inferior mantendo a mão relaxada.',
        targetWpm: 30,
        targetAccuracy: 92,
        sampleText:
          'zebra zero zona caixa cada caso vidro vida vale bolo bola bom bem mundo muito modo marca vento voz.',
        exerciseText:
          'zebra zero zona caixa cada caso vidro vida vale bolo bola bom bem mundo muito modo marca vento voz.',
        order: 4,
      },
      {
        id: 'fund-5',
        title: 'Integração de Alfabeto Completo',
        description: 'Frases simples usando todas as letras sem números nem acentos complexos.',
        targetWpm: 32,
        targetAccuracy: 94,
        sampleText:
          'o vento suave soprava sobre o vale verde enquanto os barcos navegavam calmos pelo rio tranquilo.',
        exerciseText:
          'o vento suave soprava sobre o vale verde enquanto os barcos navegavam calmos pelo rio tranquilo.',
        order: 5,
      },
    ],
  },
  {
    id: 'velocidade',
    title: 'Velocidade Intermediária',
    subtitle: 'Aceleração contínua, n-gramas frequentes e ritmo sustentado acima de 40 WPM',
    description: 'Aceleração contínua, n-gramas frequentes e ritmo sustentado acima de 40 WPM',
    badge: 'Intermediário Fluente',
    level: 'Intermediário',
    color: 'violet',
    recommendedWpm: 45,
    recommendedAccuracy: 95,
    steps: [
      {
        id: 'vel-1',
        title: 'Dígrafos Frequentes (qu, ch, lh, nh, ss, rr)',
        description: 'Transição ágil entre pares de teclas comuns no português.',
        targetWpm: 36,
        targetAccuracy: 94,
        sampleText:
          'chuva chave cheiro ninho sonho vinho mulher melhor velho carro terra ferro passo nosso osso aquele.',
        exerciseText:
          'chuva chave cheiro ninho sonho vinho mulher melhor velho carro terra ferro passo nosso osso aquele.',
        order: 1,
      },
      {
        id: 'vel-2',
        title: 'Palavras Curtas de Alta Frequência',
        description: 'Automatização das palavras mais digitadas do idioma para fluência reflexa.',
        targetWpm: 42,
        targetAccuracy: 95,
        sampleText:
          'para com como pelo mais este esta voce onde quando fazer poder dizer saber outro grande novo mesmo.',
        exerciseText:
          'para com como pelo mais este esta voce onde quando fazer poder dizer saber outro grande novo mesmo.',
        order: 2,
      },
      {
        id: 'vel-3',
        title: 'Ritmo Sustentado de 60 Segundos',
        description: 'Manter cadência constante sem oscilações bruscas ou paradas longas.',
        targetWpm: 46,
        targetAccuracy: 94,
        sampleText:
          'a consistencia na pratica diaria transforma pequenos esforcos em resultados extraordinarios no teclado.',
        exerciseText:
          'a consistencia na pratica diaria transforma pequenos esforcos em resultados extraordinarios no teclado.',
        order: 3,
      },
      {
        id: 'vel-4',
        title: 'Transições Alternadas entre Mãos',
        description:
          'Equilíbrio da carga entre mão esquerda e direita para evitar fadiga assimétrica.',
        targetWpm: 50,
        targetAccuracy: 93,
        sampleText:
          'trabalho continuo produz resultados visiveis quando dedicamos foco paciencia e metodo correto.',
        exerciseText:
          'trabalho continuo produz resultados visiveis quando dedicamos foco paciencia e metodo correto.',
        order: 4,
      },
      {
        id: 'vel-5',
        title: 'Pico de Arrancada e Sprint',
        description: 'Teste de alta velocidade para ultrapassar a barreira dos 55 WPM.',
        targetWpm: 55,
        targetAccuracy: 92,
        sampleText:
          'desenvolver velocidade exige soltar a tensao dos ombros e confiar plenamente na memoria motora dos dedos.',
        exerciseText:
          'desenvolver velocidade exige soltar a tensao dos ombros e confiar plenamente na memoria motora dos dedos.',
        order: 5,
      },
    ],
  },
  {
    id: 'precisao',
    title: 'Precisão Avançada',
    subtitle: 'Pontuação complexa, números, acentuação e código com taxa de acerto acima de 97%',
    description: 'Pontuação complexa, números, acentuação e código com taxa de acerto acima de 97%',
    badge: 'Avançado de Elite',
    level: 'Avançado',
    color: 'indigo',
    recommendedWpm: 50,
    recommendedAccuracy: 98,
    steps: [
      {
        id: 'prec-1',
        title: 'Acentuação e Cedilha (á, é, í, ó, ú, ã, õ, ç)',
        description: 'Coordenação precisa de teclas mortas de acento e cedilha sem quebras.',
        targetWpm: 38,
        targetAccuracy: 96,
        sampleText:
          'coração, afeição, maçã, bênção, ação, emoção, história, notícia, família, paciência, dedicação contínua.',
        exerciseText:
          'coração, afeição, maçã, bênção, ação, emoção, história, notícia, família, paciência, dedicação contínua.',
        order: 1,
      },
      {
        id: 'prec-2',
        title: 'Pontuação Expressiva (! ? ; : " " - ( ))',
        description: 'Uso de Shift e pontuações do teclado ABNT2 com precisão cirúrgica.',
        targetWpm: 40,
        targetAccuracy: 96,
        sampleText:
          'Você sabia que o sucesso exige método? Sim, disciplina e consistência (diárias!) fazem toda a diferença.',
        exerciseText:
          'Você sabia que o sucesso exige método? Sim, disciplina e consistência (diárias!) fazem toda a diferença.',
        order: 2,
      },
      {
        id: 'prec-3',
        title: 'Linha Numérica e Símbolos (1234567890 / @ # $ % & *)',
        description: 'Alcance dos dedos superiores sem perder o posicionamento da linha guia.',
        targetWpm: 35,
        targetAccuracy: 97,
        sampleText:
          'Pedido nº 1024/2026: R$ 497,00 com 15% de desconto via PIX! Código: #MC-9872 & suporte@mudarcurso.com.br',
        exerciseText:
          'Pedido nº 1024/2026: R$ 497,00 com 15% de desconto via PIX! Código: #MC-9872 & suporte@mudarcurso.com.br',
        order: 3,
      },
      {
        id: 'prec-4',
        title: 'Sintaxe Técnica e Código (camelCase, { }, [ ], = =>)',
        description: 'Digitação de estruturas técnicas, variáveis e operadores de programação.',
        targetWpm: 38,
        targetAccuracy: 97,
        sampleText:
          'const userScore = calculateWpm({ usefulChars: 1250, timeInSeconds: 60 }); return userScore >= 50;',
        exerciseText:
          'const userScore = calculateWpm({ usefulChars: 1250, timeInSeconds: 60 }); return userScore >= 50;',
        order: 4,
      },
      {
        id: 'prec-5',
        title: 'Mestria Profissional (Zero Erro)',
        description: 'Texto desafiador exigindo foco absoluto e mínimo de 98% de precisão.',
        targetWpm: 45,
        targetAccuracy: 98,
        sampleText:
          'A verdadeira maestria na digitação não se mede apenas pela velocidade bruta, mas pela capacidade de escrever com clareza, ritmo impecável e confiança absoluta em cada toque.',
        exerciseText:
          'A verdadeira maestria na digitação não se mede apenas pela velocidade bruta, mas pela capacidade de escrever com clareza, ritmo impecável e confiança absoluta em cada toque.',
        order: 5,
      },
    ],
  },
]

/**
 * Carrega o progresso de nivelamento do usuário logado
 */
export async function fetchUserLevelingProgress(
  userId?: string,
): Promise<Record<string, UserLevelingProgressRecord>> {
  const effectiveUserId = userId || pb.authStore.record?.id
  if (!effectiveUserId) return {}

  try {
    const list = await pb
      .collection('user_typing_leveling_progress')
      .getFullList<UserLevelingProgressRecord>({
        filter: `user="${effectiveUserId}"`,
        sort: 'track_id,step_order',
      })

    const map: Record<string, UserLevelingProgressRecord> = {}
    list.forEach((item) => {
      const key = `${item.track_id}:${item.step_id}`
      map[key] = item
    })
    return map
  } catch (err) {
    console.warn('[levelingService] Erro ao carregar progresso:', err)
    return {}
  }
}

/**
 * Grava o resultado de uma tentativa em uma etapa de nivelamento.
 * Se bateu as metas de WPM e Precisão, marca como completed e desbloqueia a etapa seguinte!
 */
export async function recordLevelingAttempt(params: {
  userId?: string
  trackId: string
  stepId: string
  wpm: number
  accuracy: number
}): Promise<{
  passed: boolean
  unlockedNext: boolean
  record: UserLevelingProgressRecord | null
}> {
  const effectiveUserId = params.userId || pb.authStore.record?.id
  if (!effectiveUserId) return { passed: false, unlockedNext: false, record: null }

  const track = LEVELING_TRACKS.find((t) => t.id === params.trackId)
  if (!track) return { passed: false, unlockedNext: false, record: null }

  const step = track.steps.find((s) => s.id === params.stepId)
  if (!step) return { passed: false, unlockedNext: false, record: null }

  const passed = params.wpm >= step.targetWpm && params.accuracy >= step.targetAccuracy

  try {
    // Buscar registro existente para este step
    let existingRecord: UserLevelingProgressRecord | null = null
    try {
      existingRecord = await pb
        .collection('user_typing_leveling_progress')
        .getFirstListItem<UserLevelingProgressRecord>(
          `user="${effectiveUserId}" && track_id="${params.trackId}" && step_id="${params.stepId}"`,
        )
    } catch (_) {
      existingRecord = null
    }

    const attemptsCount = (existingRecord?.attempts_count || 0) + 1
    const bestWpm = Math.max(existingRecord?.best_wpm || 0, params.wpm)
    const bestAccuracy = Math.max(existingRecord?.best_accuracy || 0, params.accuracy)
    const status = passed || existingRecord?.status === 'completed' ? 'completed' : 'current'
    const completedAt = passed
      ? existingRecord?.completed_at || new Date().toISOString()
      : existingRecord?.completed_at

    let savedRecord: UserLevelingProgressRecord

    if (existingRecord?.id) {
      savedRecord = await pb
        .collection('user_typing_leveling_progress')
        .update<UserLevelingProgressRecord>(existingRecord.id, {
          status,
          best_wpm: bestWpm,
          best_accuracy: bestAccuracy,
          attempts_count: attemptsCount,
          completed_at: completedAt,
          last_attempt_at: new Date().toISOString(),
        })
    } else {
      savedRecord = await pb
        .collection('user_typing_leveling_progress')
        .create<UserLevelingProgressRecord>({
          user: effectiveUserId,
          track_id: params.trackId,
          step_id: params.stepId,
          step_order: step.order,
          status,
          best_wpm: bestWpm,
          best_accuracy: bestAccuracy,
          attempts_count: attemptsCount,
          completed_at: completedAt,
          last_attempt_at: new Date().toISOString(),
        })
    }

    // Se completou, desbloquear a próxima etapa na trilha se existir
    let unlockedNext = false
    if (passed) {
      const nextStep = track.steps.find((s) => s.order === step.order + 1)
      if (nextStep) {
        try {
          const nextExisting = await pb
            .collection('user_typing_leveling_progress')
            .getFirstListItem<UserLevelingProgressRecord>(
              `user="${effectiveUserId}" && track_id="${params.trackId}" && step_id="${nextStep.id}"`,
            )
          if (nextExisting.status === 'locked') {
            await pb
              .collection('user_typing_leveling_progress')
              .update(nextExisting.id!, { status: 'current' })
            unlockedNext = true
          }
        } catch (e: any) {
          if (e?.status === 404) {
            await pb.collection('user_typing_leveling_progress').create({
              user: effectiveUserId,
              track_id: params.trackId,
              step_id: nextStep.id,
              step_order: nextStep.order,
              status: 'current',
              best_wpm: 0,
              best_accuracy: 0,
              attempts_count: 0,
            })
            unlockedNext = true
          }
        }
      }
    }

    return { passed, unlockedNext, record: savedRecord }
  } catch (err) {
    console.warn('[levelingService] Erro ao registrar tentativa:', err)
    return { passed, unlockedNext: false, record: null }
  }
}

export interface LevelingTrackProgressInfo {
  track: LevelingTrack
  steps: Array<
    LevelingStep & {
      status: 'completed' | 'current' | 'locked'
      bestWpm: number
      bestAccuracy: number
      attemptsCount: number
    }
  >
  completedStepsCount: number
  totalStepsCount: number
  percentComplete: number
  isFullyCompleted: boolean
}

export interface LevelingProgressResponse {
  tracks: LevelingTrackProgressInfo[]
  totalCompleted: number
  totalSteps: number
  globalPercent: number
  userRecords: Record<string, UserLevelingProgressRecord>
}

/**
 * Busca o progresso de nivelamento combinando LEVELING_TRACKS com os registros do usuário
 */
export async function fetchLevelingProgress(userId?: string): Promise<LevelingProgressResponse> {
  const userRecords = await fetchUserLevelingProgress(userId)

  let totalCompleted = 0
  let totalSteps = 0

  const tracks: LevelingTrackProgressInfo[] = LEVELING_TRACKS.map((track) => {
    let completedInTrack = 0

    const steps = track.steps.map((step, index) => {
      const key = `${track.id}:${step.id}`
      const record = userRecords[key]

      let status: 'completed' | 'current' | 'locked' = 'locked'
      if (record?.status === 'completed') {
        status = 'completed'
        completedInTrack++
        totalCompleted++
      } else if (record?.status === 'current') {
        status = 'current'
      } else if (index === 0) {
        // Primeira etapa de qualquer trilha sempre inicia desbloqueada/atual por padrão
        status = 'current'
      } else {
        // Se a etapa anterior foi concluída, a atual fica 'current'
        const prevKey = `${track.id}:${track.steps[index - 1].id}`
        const prevRecord = userRecords[prevKey]
        if (prevRecord?.status === 'completed') {
          status = 'current'
        }
      }

      totalSteps++

      return {
        ...step,
        exerciseText: step.exerciseText || step.sampleText,
        status,
        bestWpm: record?.best_wpm || 0,
        bestAccuracy: record?.best_accuracy || 0,
        attemptsCount: record?.attempts_count || 0,
      }
    })

    const completedStepsCount = completedInTrack
    const totalStepsCount = track.steps.length
    const percentComplete =
      totalStepsCount > 0 ? Math.round((completedStepsCount / totalStepsCount) * 100) : 0
    const isFullyCompleted = completedStepsCount === totalStepsCount

    return {
      track,
      steps,
      completedStepsCount,
      totalStepsCount,
      percentComplete,
      isFullyCompleted,
    }
  })

  const globalPercent = totalSteps > 0 ? Math.round((totalCompleted / totalSteps) * 100) : 0

  return {
    tracks,
    totalCompleted,
    totalSteps,
    globalPercent,
    userRecords,
  }
}
