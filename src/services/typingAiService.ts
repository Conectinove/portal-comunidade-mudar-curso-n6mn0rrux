// src/services/typingAiService.ts
// Serviço para comunicação com os recursos de IA avançada do Typing Lab (/typing-lab)
// Integrado ao PocketBase com rota /backend/v1/typing-lab/* e fallback resiliente

import pb from '@/lib/pocketbase/client'

export interface GeneratedTypingExercise {
  title: string
  category: string
  level: 'iniciante' | 'intermediario' | 'avancado'
  content: string
  target_wpm: number
  pedagogical_focus?: string
  focus_keys?: string[]
}

export interface TypingPerformanceAnalysis {
  summary: string
  classification: string
  strengths: string[]
  weaknesses: string[]
  tips: string[]
  recommended_drill: string
  practice_text: string
}

export interface GenerateExerciseParams {
  topic?: string
  difficulty?: 'iniciante' | 'intermediario' | 'avancado'
  lengthType?: 'curto' | 'medio' | 'longo'
  prompt?: string
  focusKeys?: string
}

export interface AnalyzePerformanceParams {
  wpm: number
  accuracy: number
  errors: number
  durationSeconds: number
  lessonTitle?: string
  topMistakes?: Array<{ key: string; count: number }>
}

export interface SubmitAiFeedbackParams {
  useful: boolean
  feature: 'exercise_generator' | 'performance_analysis'
  notes?: string
  context?: string
}

/**
 * Gera um exercício de digitação personalizado com IA no padrão do portal
 */
export async function generateTypingExerciseWithAi(
  params: GenerateExerciseParams,
): Promise<GeneratedTypingExercise> {
  try {
    const res = await pb.send<{
      success: boolean
      data: GeneratedTypingExercise
      generated_at: string
    }>('/backend/v1/typing-lab/generate-exercise', {
      method: 'POST',
      body: JSON.stringify({
        topic: params.topic || 'Geral',
        difficulty: params.difficulty || 'intermediario',
        length_type: params.lengthType || 'medio',
        prompt: params.prompt || '',
        focus_keys: params.focusKeys || '',
      }),
    })

    if (res?.success && res?.data) {
      return res.data
    }
  } catch (err) {
    console.warn('[typingAiService] Falha na chamada da IA remota, usando fallback:', err)
  }

  // Fallback local se backend offline ou erro de rede
  const baseTopic = params.topic || 'Prática Dinâmica'
  return {
    title: `Treino Prático — ${baseTopic}`,
    category: 'Comunidade MudarCurso',
    level: params.difficulty || 'intermediario',
    content:
      'A fluência no teclado decorre da repetição atenta e da postura estável diante da tela. Ao digitar sem olhar para as mãos e confiar na memória muscular, sua velocidade e precisão aumentam de forma contínua.',
    target_wpm: params.difficulty === 'avancado' ? 65 : params.difficulty === 'iniciante' ? 28 : 45,
    pedagogical_focus: 'Harmonização de ritmo e fixação das teclas guia',
    focus_keys: ['f', 'j', 'd', 'k'],
  }
}

/**
 * Analisa o desempenho de digitação do aluno e fornece diagnóstico detalhado
 */
export async function analyzeTypingPerformanceWithAi(
  params: AnalyzePerformanceParams,
): Promise<TypingPerformanceAnalysis> {
  try {
    const res = await pb.send<{
      success: boolean
      data: TypingPerformanceAnalysis
      analyzed_at: string
    }>('/backend/v1/typing-lab/analyze-performance', {
      method: 'POST',
      body: JSON.stringify({
        wpm: params.wpm,
        accuracy: params.accuracy,
        errors: params.errors,
        duration_seconds: params.durationSeconds,
        lesson_title: params.lessonTitle || 'Prática Livre',
        top_mistakes: params.topMistakes || [],
      }),
    })

    if (res?.success && res?.data) {
      return res.data
    }
  } catch (err) {
    console.warn('[typingAiService] Falha ao analisar com IA remota, usando fallback:', err)
  }

  const isHighAccuracy = params.accuracy >= 95
  return {
    summary: `Desempenho registrado: ${params.wpm} WPM com ${params.accuracy}% de precisão em ${params.durationSeconds}s.`,
    classification: isHighAccuracy ? 'Excelente' : 'Bom Ritmo',
    strengths: [
      params.wpm >= 40 ? 'Boa velocidade média' : 'Constância na digitação',
      isHighAccuracy ? 'Altíssima precisão nas teclas centrais' : 'Foco mantido até a conclusão',
    ],
    weaknesses: [
      params.accuracy < 92
        ? 'Ansiedade momentânea elevando erros'
        : 'Pequena oscilação em palavras longas',
      params.errors > 5 ? 'Uso frequente de tecla de correção' : 'Hesitação na fileira superior',
    ],
    tips: [
      'Priorize a precisão antes da velocidade; o ritmo vem naturalmente com o tempo.',
      'Mantenha os pulsos retos e suspensos levemente acima da mesa.',
      'Treine blocos curtos de 2 minutos para descansar a musculatura das mãos.',
    ],
    recommended_drill: 'Sessão de 3 minutos focada em precisão total (meta 98%+ de acerto).',
    practice_text:
      'Pequenos progressos diários resultam em gigantescas transformações na velocidade com que você trabalha e estuda.',
  }
}

/**
 * Envia feedback de utilidade (útil / não útil) da IA
 */
export async function submitTypingAiFeedback(params: SubmitAiFeedbackParams): Promise<boolean> {
  try {
    const res = await pb.send<{
      success: boolean
    }>('/backend/v1/typing-lab/feedback', {
      method: 'POST',
      body: JSON.stringify(params),
    })

    return Boolean(res?.success)
  } catch (err) {
    console.warn('[typingAiService] Erro ao enviar feedback de IA:', err)
    return false
  }
}
