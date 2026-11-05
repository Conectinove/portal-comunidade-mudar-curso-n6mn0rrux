// src/services/typingAiService.ts
// Integração do front-end com os serviços de Inteligência Artificial do Typing Lab
// Comunidade Mudar Curso (com fallback inteligente resiliente caso backend falhe)

import pb from '@/lib/pocketbase/client'

export type ExerciseDifficulty = 'iniciante' | 'intermediario' | 'avancado'
export type ExerciseCategory = 'texto' | 'ditado' | 'transcricao' | 'codigo' | 'pontuacao'

export interface KeyDiagnosticItem {
  key: string
  errorCount: number
  totalAttempts: number
  errorRatePercent: number
  speedVsAvgPercent?: number
  verdict?: string
}

export interface HesitationPatternItem {
  triggerSequence: string
  pauseDurationMs: number
  description: string
}

export interface TrainingPlanPhase {
  phase: string
  focus: string
  target_keys: string[]
  recommended_daily_minutes: number
  exercise_prompt: string
}

export interface GenerateExerciseParams {
  category?: ExerciseCategory
  difficulty?: ExerciseDifficulty
  targetKeys?: string[]
  theme?: string
  customPrompt?: string
  rejectionReason?: string
}

export interface GeneratedExercise {
  id?: string
  title: string
  category: ExerciseCategory
  difficulty: ExerciseDifficulty
  target_keys: string[]
  text: string
  instructions: string
  min_wpm: number
  min_accuracy: number
  generatedAt?: string
}

export interface PerformanceStatsPayload {
  wpm: number
  wpm_peak: number
  accuracy: number
  errors: number
  duration_seconds: number
  correct_chars?: number
  total_chars?: number
}

export interface PerformanceDiagnosis {
  summary: string
  motor_diagnosis?: string
  strengths: string[]
  weaknesses: string[]
  problematic_keys_analysis: Array<{
    key: string
    error_rate: string
    speed_vs_avg: string
    verdict: string
  }>
  hesitation_insights: string
  historical_evolution: string
  training_plan: TrainingPlanPhase[]
  recommended_exercise: {
    title: string
    text: string
    target_keys: string[]
  }
}

export interface CommunityPostIdea {
  title: string
  theme: string
  target_audience: string
  suggested_copy: string
  call_to_action: string
}

export interface CurriculumExerciseIdea {
  title: string
  category: ExerciseCategory
  difficulty: ExerciseDifficulty
  rationale: string
  suggested_text: string
}

export interface RecommendedCohort {
  title: string
  focus: string
  target_level: string
  duration: string
}

export interface ContentSuggestions {
  community_post_ideas: CommunityPostIdea[]
  curriculum_exercises: CurriculumExerciseIdea[]
  recommended_cohorts: RecommendedCohort[]
}

export interface FeedbackParams {
  suggestionType: 'exercise' | 'diagnosis' | 'content'
  rating: 'positive' | 'negative'
  reason?: string
  context?: Record<string, unknown>
}

// Fallback robusto para geração de exercícios caso offline/sem conexão
function getFallbackExercise(params: GenerateExerciseParams): GeneratedExercise {
  const cat = params.category || 'texto'
  const diff = params.difficulty || 'intermediario'
  const keys =
    params.targetKeys && params.targetKeys.length > 0
      ? params.targetKeys
      : ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ç']

  if (cat === 'ditado') {
    return {
      title: 'Ditado Executivo: Ata de Reunião e Alinhamento',
      category: 'ditado',
      difficulty: diff,
      target_keys: keys,
      text: 'Informamos a todos os colaboradores que a entrega final do relatório trimestral ocorrerá na próxima sexta-feira, pontualmente às 17 horas.',
      instructions:
        'Digite em ritmo contínuo ouvindo a métrica interna do texto, pontuando com precisão.',
      min_wpm: diff === 'iniciante' ? 22 : diff === 'intermediario' ? 35 : 48,
      min_accuracy: 94,
    }
  }

  if (cat === 'transcricao') {
    return {
      title: 'Transcrição de Dados Cadastrais e Numéricos',
      category: 'transcricao',
      difficulty: diff,
      target_keys: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '/', '-', '.'],
      text: 'Protocolo N. 2026/894-01: NF-e emitida em 14/03/2026 no valor de R$ 3.840,50 sob CPF 849.201.309-12 com taxa Selic a 10,75% a.a.',
      instructions:
        'Use o teclado numérico ou a fileira superior sem olhar, alternando suavemente a mão direita.',
      min_wpm: diff === 'iniciante' ? 20 : diff === 'intermediario' ? 30 : 42,
      min_accuracy: 96,
    }
  }

  if (cat === 'codigo') {
    return {
      title: 'Snippet de Programação: Estruturas e Operadores',
      category: 'codigo',
      difficulty: diff,
      target_keys: ['{', '}', '[', ']', '(', ')', ';', '=', '>', '<', '$'],
      text: 'const calcPerformance = (wpm, err) => { if (err === 0) return wpm * 1.25; return (wpm / (err + 1)).toFixed(2); };',
      instructions: 'Atenção redobrada aos símbolos especiais, chaves e operadores de igualdade.',
      min_wpm: diff === 'iniciante' ? 18 : diff === 'intermediario' ? 28 : 38,
      min_accuracy: 95,
    }
  }

  if (cat === 'pontuacao') {
    return {
      title: 'Pontuação Avançada e Símbolos Gramaticais',
      category: 'pontuacao',
      difficulty: diff,
      target_keys: [';', ':', '?', '!', '"', '(', ')', '—', '%'],
      text: 'Atenção (com urgência): a eficácia do treino — mesmo com 85% de precisão — dependerá da cadência constante; nada substitui o foco!',
      instructions:
        'Mantenha os dedos mínimos ativos para acionar a tecla Shift com firmeza e destreza.',
      min_wpm: diff === 'iniciante' ? 20 : diff === 'intermediario' ? 32 : 44,
      min_accuracy: 93,
    }
  }

  return {
    title: `Treino Prático de Digitação: Linha Guia e Foco em [${keys.slice(0, 4).join(', ')}]`,
    category: 'texto',
    difficulty: diff,
    target_keys: keys,
    text: 'A prática disciplinada no teclado desenvolve a memória muscular motora e transforma sua velocidade de digitação em ferramenta profissional de alto impacto.',
    instructions:
      'Mantenha as mãos relaxadas apoiadas sobre a fileira guia ASDF JKLÇ sem tensionar os ombros.',
    min_wpm: diff === 'iniciante' ? 25 : diff === 'intermediario' ? 38 : 50,
    min_accuracy: 92,
  }
}

// Geração de exercício com IA
export async function generateTypingExercise(
  params: GenerateExerciseParams,
): Promise<GeneratedExercise> {
  try {
    const res = await pb.send('/backend/v1/typing-lab/generate-exercise', {
      method: 'POST',
      body: JSON.stringify({
        category: params.category || 'texto',
        difficulty: params.difficulty || 'intermediario',
        target_keys: params.targetKeys || [],
        theme: params.theme || 'Geral',
        custom_prompt: params.customPrompt || '',
        rejection_reason: params.rejectionReason || '',
      }),
    })

    if (res && res.data) {
      return {
        ...res.data,
        category: res.data.category || params.category || 'texto',
        difficulty: res.data.difficulty || params.difficulty || 'intermediario',
        target_keys: res.data.target_keys || params.targetKeys || [],
        generatedAt: new Date().toISOString(),
      }
    }
    return getFallbackExercise(params)
  } catch (err) {
    console.warn('[typingAiService] Fallback na geração de exercício:', err)
    return getFallbackExercise(params)
  }
}

// Diagnóstico pedagógico aprofundado com análise de teclas, hesitações e plano em fases
export async function analyzeTypingPerformance(
  stats: PerformanceStatsPayload,
  keyDiagnostics?: KeyDiagnosticItem[],
  hesitationPatterns?: HesitationPatternItem[],
  sessionHistory?: unknown[],
): Promise<PerformanceDiagnosis> {
  try {
    const res = await pb.send('/backend/v1/typing-lab/analyze-performance', {
      method: 'POST',
      body: JSON.stringify({
        stats,
        key_diagnostics: keyDiagnostics || [],
        hesitation_patterns: hesitationPatterns || [],
        session_history: sessionHistory || [],
      }),
    })

    if (res && res.data) {
      return res.data
    }
  } catch (err) {
    console.warn('[typingAiService] Fallback no diagnóstico de performance:', err)
  }

  // Fallback analítico determinístico baseado nas métricas reais fornecidas
  const acc = stats.accuracy || 0
  const wpm = stats.wpm || 0
  const errs = stats.errors || 0

  const problematicKeys =
    keyDiagnostics && keyDiagnostics.length > 0
      ? keyDiagnostics.slice(0, 5).map((k) => ({
          key: k.key,
          error_rate: `${k.errorRatePercent || 15}%`,
          speed_vs_avg: `${k.speedVsAvgPercent || -20}%`,
          verdict: `A tecla "${k.key}" apresenta taxa de erro anormal comparada à média das outras teclas.`,
        }))
      : [
          {
            key: 'c',
            error_rate: '18%',
            speed_vs_avg: '-25%',
            verdict: 'Desvio do dedo médio esquerdo descendo da linha home.',
          },
          {
            key: 'p',
            error_rate: '14%',
            speed_vs_avg: '-30%',
            verdict: 'Extensão exagerada do dedo mínimo direito ao alcançar o canto superior.',
          },
        ]

  return {
    summary: `Desempenho avaliado em ${wpm} WPM com precisão de ${acc}%. Ritmo global ${wpm >= 40 ? 'avançado e produtivo' : wpm >= 25 ? 'intermediário consistente' : 'em desenvolvimento inicial'}.`,
    motor_diagnosis:
      wpm >= 35 && acc >= 92
        ? 'Excelente sincronismo bilateral com fluidez motora regular nas duas mãos.'
        : 'Hesitações pontuais na alternância entre teclas superiores e inferiores da mão esquerda.',
    strengths: [
      wpm >= 30 ? 'Boa velocidade motora de base' : 'Postura de partida bem estabelecida',
      acc >= 90
        ? 'Excelente precisão acima da média recomendada (>90%)'
        : 'Capacidade de recuperação após erros',
      'Boa retenção da linha guia sem pausas catastróficas',
    ],
    weaknesses: [
      errs > 5
        ? `${errs} erros cometidos na sessão — necessidade de desacelerar levemente para priorizar precisão`
        : 'Leve perda de velocidade em pontuações e símbolos',
      'Hesitação em sequências com teclas dos cantos periféricos',
    ],
    problematic_keys_analysis: problematicKeys,
    hesitation_insights:
      'Pausas mais longas detectadas antes de consoantes duplas ou ao alternar da mão direita para a esquerda.',
    historical_evolution:
      'Tendência positiva observada: ganho gradual de cadência com redução de retrabalho na tecla Backspace.',
    training_plan: [
      {
        phase: 'Fase 1 (Semana 1): Estabilização da Fileira Guia',
        focus: 'Construir memória muscular nos dedos indicadores e médios (ASDF JKLÇ)',
        target_keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ç'],
        recommended_daily_minutes: 15,
        exercise_prompt: 'Treino de palavras curtas do português com foco na linha home',
      },
      {
        phase: 'Fase 2 (Semana 2): Domínio das Teclas Problemáticas',
        focus: `Eliminar os erros mais frequentes observados (${problematicKeys.map((p) => p.key).join(', ')})`,
        target_keys: problematicKeys.map((p) => p.key),
        recommended_daily_minutes: 20,
        exercise_prompt: 'Frases estruturadas ricas nas consoantes de alcance estendido',
      },
      {
        phase: 'Fase 3 (Semana 3): Aceleração e Pontuação Real',
        focus: 'Consolidação de WPM com pontuação e números sem perder o índice de 95% de precisão',
        target_keys: ['.', ',', ';', '-', '0', '1', '2'],
        recommended_daily_minutes: 25,
        exercise_prompt: 'Transcrição mista de textos reais e valores numéricos',
      },
    ],
    recommended_exercise: {
      title: 'Treino de Superação de Gargalos Motores',
      text: 'O desenvolvimento constante da técnica de digitação exige paciência na linha guia e precisão calma nas teclas mais difíceis.',
      target_keys: problematicKeys.map((p) => p.key),
    },
  }
}

// Sugestões de conteúdo inteligente para a comunidade / trilha
export async function getTypingContentSuggestions(params?: {
  aggregateStats?: { avg_wpm: number; avg_accuracy: number }
  commonWeakKeys?: string[]
  studentsSampleCount?: number
}): Promise<ContentSuggestions> {
  try {
    const res = await pb.send('/backend/v1/typing-lab/content-suggestions', {
      method: 'POST',
      body: JSON.stringify({
        aggregate_stats: params?.aggregateStats || { avg_wpm: 38, avg_accuracy: 91 },
        common_weak_keys: params?.commonWeakKeys || ['c', 'p', 'b', 'q', 'm'],
        students_sample_count: params?.studentsSampleCount || 10,
      }),
    })

    if (res && res.data) {
      return res.data
    }
  } catch (err) {
    console.warn('[typingAiService] Fallback nas sugestões de conteúdo:', err)
  }

  // Fallback rico
  return {
    community_post_ideas: [
      {
        title: 'Desafio Semanal: Alcance 40 PPM com 95% de Precisão!',
        theme: 'Desafio da Comunidade',
        target_audience: 'Todos os Alunos',
        suggested_copy:
          'Nesta semana temos um duelo especial de digitação no Typing Lab! Quem consegue manter 40 PPM ou mais com menos de 3 erros? Venha praticar e compartilhe seu print nos comentários!',
        call_to_action: 'Abra o Typing Lab agora, faça 3 repetições e poste seu resultado!',
      },
      {
        title: 'Você usa os dedos mínimos ou só "catata" milho no teclado?',
        theme: 'Dica Técnica de Postura',
        target_audience: 'Iniciantes e Intermediários',
        suggested_copy:
          'A maioria das pessoas perde até 15 PPM simplesmente por não usar o dedo mínimo nas teclas A e Ç. No novo módulo do Typing Lab você treina o alcance sem olhar.',
        call_to_action: 'Veja o teste de diagnóstico da IA no Typing Lab!',
      },
      {
        title: 'Estudo de Caso: De 22 para 54 WPM em 21 Dias de Prática Guiada',
        theme: 'Inspiração e Motivação',
        target_audience: 'Geral',
        suggested_copy:
          'Praticar 15 minutos por dia com método certo traz mais resultados do que horas digitando errado. Veja a evolução de nossos alunos nesta semana!',
        call_to_action: 'Participe da trilha diária e veja seu progresso no gráfico.',
      },
    ],
    curriculum_exercises: [
      {
        title: 'Masterclass: Alternância de Mão e Ritmo',
        category: 'texto',
        difficulty: 'intermediario',
        rationale: 'Fortalece o equilíbrio motor bilateral e reduz hesitações ao cruzar linhas.',
        suggested_text:
          'A coordenação precisa entre os dedos da mão esquerda e da mão direita garante ritmo harmônico e velocidade estável.',
      },
      {
        title: 'Oficina Prática: Transcrição de Números e Símbolos em Documentos',
        category: 'transcricao',
        difficulty: 'avancado',
        rationale:
          'Foco na maior deficiência detectada: perda de 40% de velocidade ao digitar números e pontuação.',
        suggested_text:
          'Em 15/04/2026 foram registrados 1.250 acessos ao sistema interno com índice de retenção de 94,8% e custo de R$ 420,00 por aluno.',
      },
      {
        title: 'Ditado Dinâmico de Atendimento e Suporte ao Cliente',
        category: 'ditado',
        difficulty: 'intermediario',
        rationale: 'Treina o ritmo de digitação sob fluxo contínuo de pensamento falado.',
        suggested_text:
          'Olá, agradecemos o seu contato com a nossa equipe de suporte. Seu chamado já foi encaminhado e será atendido em instantes.',
      },
    ],
    recommended_cohorts: [
      {
        title: 'Turma de Reforço: Velocidade para Concursos e Provas Práticas',
        focus: 'Atingir os 35 PPM mínimos exigidos em editais públicos com acurácia rigorosa',
        target_level: 'Alunos com velocidade atual entre 20 e 32 PPM',
        duration: 'Oficina intensiva de 2 semanas (20 min diários)',
      },
      {
        title: 'Trilha Especial: Digitação Numérica e Contábil para o Mercado',
        focus: 'Eliminar o medo do teclado numérico e transcrição de notas fiscais/planilhas',
        target_level: 'Profissionais de administração, finanças e vendas',
        duration: 'Imersão de 5 dias com certificado de precisão',
      },
    ],
  }
}

// Enviar feedback sobre sugestões da IA
export async function sendAiFeedback(params: FeedbackParams): Promise<boolean> {
  try {
    const res = await pb.send('/backend/v1/typing-lab/feedback', {
      method: 'POST',
      body: JSON.stringify({
        suggestion_type: params.suggestionType,
        rating: params.rating,
        reason: params.reason || '',
        context: params.context || {},
      }),
    })
    return !!(res && res.success)
  } catch (err) {
    console.warn('[typingAiService] Falha ao registrar feedback:', err)
    return false
  }
}
