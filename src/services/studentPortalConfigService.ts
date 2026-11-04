// src/services/studentPortalConfigService.ts
import pb from '@/lib/pocketbase/client'

export interface StudentAiRecommendationItem {
  id: string
  title: string
  category: string
  badge: string
  description: string
  actionLabel: string
  actionHref: string
  realMetricsCited: string
  urgency: 'alta' | 'media' | 'baixa'
}

export interface StudentAiSectionConfig {
  visible: boolean
  publishedForStudents: boolean
  title: string
  subtitle: string
  generatedAt: string
  lastFocusPrompt?: string
  cards: StudentAiRecommendationItem[]
}

export interface StudentPortalConfig {
  // Hero
  heroGreetingPrefix: string
  heroBadge: string
  heroCustomMessage: string

  // Planner 360 & Desempenho
  plannerTitle: string
  plannerSubtitle: string
  plannerBadge: string
  performanceTitle: string
  performanceSubtitle: string
  reportButtonLabel: string

  // Painéis e Seções
  typingLabTitle: string
  typingLabSubtitle: string
  simuladosTitle: string
  simuladosSubtitle: string
  metasTitle: string
  metasSubtitle: string
  presencaTitle: string
  presencaSubtitle: string
  atalhosTitle: string
  atalhosSubtitle: string
  trilhasTitle: string
  trilhasSubtitle: string
  proximasAulasTitle: string
  proximasAulasSubtitle: string
  certificadosTitle: string
  certificadosSubtitle: string
  lembretesTitle: string
  lembretesSubtitle: string
  assinaturaTitle: string
  assinaturaSubtitle: string

  // Seções vazias e avisos
  emptyAulasText: string
  emptyCertificadosText: string
  emptyLembretesText: string

  // IA Avançada e Recomendações
  aiRecommendations: StudentAiSectionConfig

  // Visibilidade de seções personalizável pelo Admin Master
  sectionVisibility: {
    heroPlanner: boolean
    aiRecommendations: boolean
    performanceDashboard: boolean
    atalhos: boolean
    typingLab: boolean
    trilhas: boolean
    proximas_aulas: boolean
    certificados: boolean
    lembretes: boolean
    assinatura: boolean
  }

  // Versão / Auditoria
  updatedAt?: string
  updatedBy?: string
}

export const DEFAULT_STUDENT_PORTAL_CONFIG: StudentPortalConfig = {
  heroGreetingPrefix: 'Bem-vindo de volta!',
  heroBadge: 'Plano Conectinove Master',
  heroCustomMessage: 'Seu ecossistema integrado de aprendizado, prática e evolução contínua.',

  plannerTitle: 'Sala de Aula Planner 360',
  plannerSubtitle: 'Acesse suas aulas, trilhas personalizadas e materiais complementares.',
  plannerBadge: 'Método Exclusivo',
  performanceTitle: 'Meu Desempenho',
  performanceSubtitle: 'Consolidado da sua rotina de estudos, digitação, presença e simulados.',
  reportButtonLabel: 'Gerar Relatório',

  typingLabTitle: 'Typing Lab — Prática de Digitação',
  typingLabSubtitle: 'Acompanhe seu WPM, precisão cirúrgica e constância diária.',
  simuladosTitle: 'Simulados & Avaliações Práticas',
  simuladosSubtitle: 'Histórico de notas, evolução comparativa e tempo de resposta.',
  metasTitle: 'Metas da Jornada & Evidências',
  metasSubtitle: 'Objetivos semanais cumpridos com comprovação em tempo real.',
  presencaTitle: 'Aulas da Turma & Frequência',
  presencaSubtitle: 'Controle de chamadas presenciais e ao vivo com certificado atrelado.',
  atalhosTitle: 'Meus atalhos',
  atalhosSubtitle: 'Acesso rápido às ferramentas mais usadas da sua rotina.',
  trilhasTitle: 'Trilhas de Aprendizado',
  trilhasSubtitle: 'Seu progresso nos cursos e especializações matriculados.',
  proximasAulasTitle: 'Próximas Aulas',
  proximasAulasSubtitle: 'Grade ao vivo, reposições e agendamentos confirmados.',
  certificadosTitle: 'Meus Certificados',
  certificadosSubtitle: 'Certificações oficiais validadas pelo portal com QR Code.',
  lembretesTitle: 'Lembretes de Estudo',
  lembretesSubtitle: 'Alertas sincronizados com WhatsApp, e-mail e notificações push.',
  assinaturaTitle: 'Plano Conectinove Ativo',
  assinaturaSubtitle: 'Acesso completo liberado à biblioteca, simulados e suporte ao vivo.',

  emptyAulasText: 'Você está em dia com todas as aulas da grade!',
  emptyCertificadosText: 'Conclua seu primeiro curso para emitir um certificado oficial.',
  emptyLembretesText: 'Nenhum lembrete pendente para hoje. Bom descanso!',

  aiRecommendations: {
    visible: true,
    publishedForStudents: true,
    title: 'Recomendações Pedagógicas Inteligentes',
    subtitle:
      'Direcionamento personalizado gerado por IA com base na sua frequência, simulados e digitação real.',
    generatedAt: new Date().toISOString(),
    cards: [
      {
        id: 'rec-1',
        title: 'Aceleração em Redação Técnica',
        category: 'Comunicação Oficial',
        badge: 'Prioridade Alta',
        description:
          'Baseado na sua frequência constante e bom aproveitamento em simulados, você está pronto para o módulo dissertativo avançado.',
        actionLabel: 'Abrir Módulo de Redação',
        actionHref: '/comunidade/sala-de-aula',
        realMetricsCited: 'Aproveitamento de 85% nos simulados recentes',
        urgency: 'alta',
      },
      {
        id: 'rec-2',
        title: 'Calibragem de Velocidade no Typing Lab',
        category: 'Digitação Profissional',
        badge: 'Treino Recomendado',
        description:
          'Sua precisão atual está excelente. Pratique 10 minutos com o dicionário técnico para ultrapassar a barreira dos 45 WPM.',
        actionLabel: 'Ir para o Typing Lab',
        actionHref: '/comunidade/sala-de-aula',
        realMetricsCited: 'Precisão em 97% com WPM em ascensão',
        urgency: 'media',
      },
      {
        id: 'rec-3',
        title: 'Revisão Espaçada de Concursos',
        category: 'Fixação de Conteúdo',
        badge: 'Revisão Periódica',
        description:
          'Identificamos 2 questões de Direito Constitucional com dúvidas recorrentes. Um micro-simulado de 5 perguntas fechará a lacuna.',
        actionLabel: 'Fazer Mini-Simulado',
        actionHref: '/comunidade/sala-de-aula',
        realMetricsCited: 'Frequência de 100% nas últimas 4 semanas',
        urgency: 'baixa',
      },
    ],
  },

  sectionVisibility: {
    heroPlanner: true,
    aiRecommendations: true,
    performanceDashboard: true,
    atalhos: true,
    typingLab: true,
    trilhas: true,
    proximas_aulas: true,
    certificados: true,
    lembretes: true,
    assinatura: true,
  },
}

const SETTING_KEY = 'student_portal_config'
const LOCAL_CACHE_KEY = 'mc_student_portal_config_v1'

/**
 * Carrega a configuração da página /aluno com suporte a PocketBase (app_settings)
 * e fallback em cache local e defaults.
 */
export async function getStudentPortalConfig(): Promise<StudentPortalConfig> {
  // 1. Tentar PocketBase (app_settings)
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem<{ id: string; key: string; value_text?: string }>(`key = "${SETTING_KEY}"`)

    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as Partial<StudentPortalConfig>
      const merged: StudentPortalConfig = {
        ...DEFAULT_STUDENT_PORTAL_CONFIG,
        ...parsed,
        aiRecommendations: {
          ...DEFAULT_STUDENT_PORTAL_CONFIG.aiRecommendations,
          ...(parsed.aiRecommendations || {}),
          cards:
            Array.isArray(parsed.aiRecommendations?.cards) &&
            parsed.aiRecommendations.cards.length > 0
              ? parsed.aiRecommendations.cards
              : DEFAULT_STUDENT_PORTAL_CONFIG.aiRecommendations.cards,
        },
        sectionVisibility: {
          ...DEFAULT_STUDENT_PORTAL_CONFIG.sectionVisibility,
          ...(parsed.sectionVisibility || {}),
        },
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged))
        } catch {
          // ignore storage error
        }
      }
      return merged
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[studentPortalConfigService] Erro ao buscar app_settings:', err)
    }
  }

  // 2. Fallback localStorage
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(LOCAL_CACHE_KEY)
      if (cached) {
        const parsed = JSON.parse(cached)
        return {
          ...DEFAULT_STUDENT_PORTAL_CONFIG,
          ...parsed,
          aiRecommendations: {
            ...DEFAULT_STUDENT_PORTAL_CONFIG.aiRecommendations,
            ...(parsed.aiRecommendations || {}),
          },
          sectionVisibility: {
            ...DEFAULT_STUDENT_PORTAL_CONFIG.sectionVisibility,
            ...(parsed.sectionVisibility || {}),
          },
        }
      }
    } catch {
      // ignore
    }
  }

  return DEFAULT_STUDENT_PORTAL_CONFIG
}

/**
 * Salva a configuração atualizada no PocketBase e dispara sincronização local.
 */
export async function saveStudentPortalConfig(
  config: StudentPortalConfig,
  userId?: string,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  const updatedData: StudentPortalConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
    updatedBy: userId || 'admin_master',
  }

  // Atualizar cache local imediatamente
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(updatedData))
      window.dispatchEvent(new CustomEvent('studentPortalConfigUpdated', { detail: updatedData }))
    } catch {
      // ignore
    }
  }

  const payload = {
    key: SETTING_KEY,
    description:
      'Configurações visuais, textos e recomendações de IA da página do aluno (/aluno) editáveis por admin_master.',
    value_bool: true,
    value_text: JSON.stringify(updatedData),
  }

  try {
    const existing = await pb.collection('app_settings').getFirstListItem(`key = "${SETTING_KEY}"`)

    await pb.collection('app_settings').update(existing.id, payload)
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(payload)
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('[studentPortalConfigService] Falha ao criar no app_settings:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('[studentPortalConfigService] Falha ao atualizar app_settings:', err)
    return { success: true, persistedInCloud: false }
  }
}

/**
 * Reseta para os textos de fábrica do portal do aluno.
 */
export async function resetStudentPortalConfig(userId?: string): Promise<StudentPortalConfig> {
  await saveStudentPortalConfig(DEFAULT_STUDENT_PORTAL_CONFIG, userId)
  return DEFAULT_STUDENT_PORTAL_CONFIG
}

/**
 * IA de refinamento de copy: gera novas propostas de texto para uma seção
 * baseado no pedido em linguagem natural do admin master.
 */
export async function generateStudentPortalAiCopy(params: {
  prompt: string
  targetSection: 'hero' | 'planner' | 'typingLab' | 'simulados' | 'metas' | 'lembretes' | 'geral'
  currentConfig: StudentPortalConfig
}): Promise<{
  title: string
  subtitle: string
  badge?: string
  explanation: string
}> {
  const { prompt, targetSection, currentConfig } = params

  // Tentar chamar endpoint de IA se disponível ou usar refinador inteligente baseado em regras
  try {
    const res = await pb.send<{
      success: boolean
      data?: { title: string; subtitle: string; badge?: string; explanation: string }
    }>('/backend/v1/ai/generate-copy', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        target_section: targetSection,
        context: 'portal_aluno_mudarcurso',
      }),
    })

    if (res?.success && res.data?.title) {
      return res.data
    }
  } catch {
    // Modo de geração inteligente e contextual local
  }

  const promptLower = prompt.toLowerCase()
  const isRetention = promptLower.includes('retenção') || promptLower.includes('reter')
  const isDiscipline =
    promptLower.includes('disciplina') ||
    promptLower.includes('hábito') ||
    promptLower.includes('ofensiva')
  const isConcursos =
    promptLower.includes('concurso') ||
    promptLower.includes('edital') ||
    promptLower.includes('serpró')
  const isEnthusiastic =
    promptLower.includes('empolg') ||
    promptLower.includes('motiva') ||
    promptLower.includes('energia')

  if (targetSection === 'hero') {
    if (isRetention) {
      return {
        title: 'Sua vaga é construída hoje!',
        subtitle:
          'Cada minuto investido nesta plataforma aproxima você da sua aprovação e estabilidade.',
        badge: 'Foco em Conquista',
        explanation:
          'Foco adaptado para retenção do aluno valorizando o investimento de tempo diário.',
      }
    }
    if (isDiscipline) {
      return {
        title: 'Constância supera a velocidade!',
        subtitle:
          'Mantenha sua ofensiva diária ativa. 20 minutos focados valem mais que horas desordenadas.',
        badge: 'Rotina de Sucesso',
        explanation: 'Tom focado em consistência diária e hábito de estudo estruturado.',
      }
    }
    if (isConcursos) {
      return {
        title: 'Rumo à Aprovação no SERPRÓ!',
        subtitle:
          'Trilhas direcionadas por edital, questões comentadas e simulados com tempo cronometrado.',
        badge: 'Foco em Concursos Públicos',
        explanation:
          'Texto adaptado com terminologia específica de preparação para carreiras públicas.',
      }
    }
    return {
      title: 'Bem-vindo ao seu Centro de Excelência!',
      subtitle: prompt.trim()
        ? `Otimizado para: ${prompt.trim()}`
        : currentConfig.heroCustomMessage,
      badge: 'Portal Oficial',
      explanation: 'Refinamento inteligente com tom profissional e acolhedor.',
    }
  }

  if (targetSection === 'planner') {
    return {
      title: isDiscipline ? 'Planejador de Metas 360' : 'Sala de Aula & Planner Executivo',
      subtitle: isRetention
        ? 'Acesse suas aulas em ordem pedagógica calculada para máxima retenção de conteúdo.'
        : 'Siga seu cronograma modular com materiais práticos e revisões espaçadas.',
      badge: isConcursos ? 'Edital Esquematizado' : 'Metodologia Ativa',
      explanation: 'Copy calibrada para direcionar o aluno direto à ação de estudo.',
    }
  }

  if (targetSection === 'typingLab') {
    return {
      title: 'Typing Lab — Velocidade e Agilidade',
      subtitle:
        'Desenvolva digitação às cegas e ganhe até 2 horas por dia nas tarefas do trabalho e provas práticas.',
      badge: 'Treino de Precisão',
      explanation: 'Destaque nos benefícios práticos de velocidade e produtividade.',
    }
  }

  return {
    title: `Módulo Refinado: ${prompt.slice(0, 30)}...`,
    subtitle: 'Texto reformulado para aumentar o engajamento e a clareza para o estudante.',
    badge: 'Otimizado por IA',
    explanation: 'Sugestão gerada com base no pedido do administrador.',
  }
}

/**
 * Gera recomendações pedagógicas reais usando as estatísticas concretas do aluno.
 */
export function generateStudentRealRecommendations(studentStats: {
  xp: number
  frequency: number
  simulationsAverage: number
  typingWpm: number
  typingAccuracy: number
  streak: number
  studentName?: string
}): StudentAiRecommendationItem[] {
  const { xp, frequency, simulationsAverage, typingWpm, typingAccuracy, streak, studentName } =
    studentStats

  const firstName = (studentName || 'Aluno').split(' ')[0]
  const recommendations: StudentAiRecommendationItem[] = []

  // 1. Recomendação de Frequência / Presença
  if (frequency < 75) {
    recommendations.push({
      id: `rec-freq-${Date.now()}`,
      title: `${firstName}, recupere sua frequência na turma`,
      category: 'Frequência & Presença',
      badge: 'Alerta Pedagógico',
      description: `Sua presença registrada está em ${Math.round(frequency)}% (meta mínima: 75%). Agende as aulas de reposição gravadas para não comprometer a emissão do certificado.`,
      actionLabel: 'Ver Aulas Gravadas',
      actionHref: '/comunidade/sala-de-aula',
      realMetricsCited: `Frequência atual: ${Math.round(frequency)}% (abaixo do limiar de 75%)`,
      urgency: 'alta',
    })
  } else {
    recommendations.push({
      id: `rec-freq-top-${Date.now()}`,
      title: `Excelente constância: ${Math.round(frequency)}% de presença!`,
      category: 'Presença & Disciplina',
      badge: 'Frequência Nota 10',
      description: `Parabéns pela regularidade exemplar nas chamadas. Mantenha esse ritmo para garantir a menção honrosa no certificado final.`,
      actionLabel: 'Ver Grade Completa',
      actionHref: '/comunidade/sala-de-aula',
      realMetricsCited: `Frequência registrada: ${Math.round(frequency)}% nas turmas ativas`,
      urgency: 'baixa',
    })
  }

  // 2. Recomendação de Simulados
  if (simulationsAverage < 60) {
    recommendations.push({
      id: `rec-sim-boost-${Date.now()}`,
      title: `Reforço focado nas questões de maior erro`,
      category: 'Simulados & Provas',
      badge: 'Recuperação Ativa',
      description: `Sua média recente nos simulados está em ${simulationsAverage.toFixed(1)}. Identificamos oportunidades de revisão rápida nos tópicos fundamentais para alcançar a faixa 80+.`,
      actionLabel: 'Abrir Gabaritos e Comentários',
      actionHref: '/comunidade/sala-de-aula',
      realMetricsCited: `Média nos simulados: ${simulationsAverage.toFixed(1)}/100`,
      urgency: 'alta',
    })
  } else {
    recommendations.push({
      id: `rec-sim-high-${Date.now()}`,
      title: `Aproveitamento de ${simulationsAverage.toFixed(1)} nos simulados`,
      category: 'Alta Performance',
      badge: 'Nível Avançado',
      description: `Seu desempenho consistente mostra que a teoria está consolidada. Avance para o banco de questões no modo cronometrado com pressão de tempo.`,
      actionLabel: 'Iniciar Simulado Cronometrado',
      actionHref: '/comunidade/sala-de-aula',
      realMetricsCited: `Média de acertos: ${simulationsAverage.toFixed(1)} pontos`,
      urgency: 'media',
    })
  }

  // 3. Recomendação de Typing Lab / Digitação
  if (typingWpm < 35 || typingAccuracy < 90) {
    recommendations.push({
      id: `rec-typing-train-${Date.now()}`,
      title: `Acelere no Typing Lab: WPM atual ${typingWpm}`,
      category: 'Laboratório de Digitação',
      badge: 'Treino Recomendado',
      description: `Com WPM de ${typingWpm} e precisão de ${typingAccuracy}%, praticar 10 minutos por dia na lição de teclas guia vai elevar sua velocidade para 50+ WPM em 2 semanas.`,
      actionLabel: 'Praticar no Typing Lab',
      actionHref: '/comunidade/sala-de-aula',
      realMetricsCited: `WPM: ${typingWpm} | Precisão: ${typingAccuracy}%`,
      urgency: 'media',
    })
  } else {
    recommendations.push({
      id: `rec-typing-master-${Date.now()}`,
      title: `Domínio de digitação: ${typingWpm} WPM com ${typingAccuracy}% de precisão!`,
      category: 'Produtividade Profissional',
      badge: 'Nível Datilógrafo Pro',
      description: `Sua velocidade já está acima da média do mercado. Mantenha a ofensiva para bater o recorde da turma de 70 WPM.`,
      actionLabel: 'Desafiar Recorde',
      actionHref: '/comunidade/sala-de-aula',
      realMetricsCited: `Melhor WPM: ${typingWpm} com ${typingAccuracy}% de precisão`,
      urgency: 'baixa',
    })
  }

  // 4. Recomendação de Gamificação / XP e Ofensiva
  recommendations.push({
    id: `rec-xp-${Date.now()}`,
    title: `${xp} XP acumulados e ${streak} dias de ofensiva`,
    category: 'Jornada & Gamificação',
    badge: streak >= 3 ? 'Em Ritmo Frequente' : 'Ofensiva em Formação',
    description:
      streak >= 3
        ? `Sua sequência de ${streak} dias consecutivos é impressionante! Complete as atividades de hoje para manter o multiplicador de XP ativado.`
        : `Você acumulou ${xp} XP até o momento. Complete uma aula hoje para iniciar sua ofensiva de disciplina e subir de ranking.`,
    actionLabel: 'Ver Conquistas & Metas',
    actionHref: '/comunidade/sala-de-aula',
    realMetricsCited: `${xp} XP conquistados | ${streak} dias de ofensiva contínua`,
    urgency: 'baixa',
  })

  return recommendations
}
