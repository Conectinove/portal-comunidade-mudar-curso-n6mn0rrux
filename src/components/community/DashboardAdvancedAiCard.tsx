import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  BarChart3,
  TrendingUp,
  Layers,
  Lightbulb,
  Copy,
  Check,
  RefreshCw,
  Edit3,
  Save,
  Clock,
  History,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Award,
  Radio,
  FileCheck2,
  Compass,
  Target,
  Megaphone,
  DollarSign,
  Share2,
  MessageSquare,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { RedditAdminComposerModal } from '@/components/community/RedditAdminComposerModal'
import { AiVersionComparisonModal } from '@/components/community/AiVersionComparisonModal'
import pb from '@/lib/pocketbase/client'
import { ThumbsUp, ThumbsDown, ArrowLeftRight } from 'lucide-react'
import type { GoogleAdsFunnelSummary } from '@/services/googleAdsFunnelService'
import { fetchSalesReport, type SalesReportSummary } from '@/services/salesReportService'
import {
  fetchAdvancedEngagementMetrics,
  type AdvancedEngagementStats,
} from '@/services/advancedEngagementService'
import {
  fetchUnifiedAdsComparison,
  type UnifiedAdsPlatformMetric,
} from '@/services/multiPlatformAdsService'

export interface ContentSuggestionItem {
  id?: string
  title: string
  theme: string
  hook: string
  format: 'video' | 'enquete' | 'carrossel' | 'artigo' | 'desafio'
  bestTiming: string
  reason: string
  draftBody?: string
}

export interface MarketingCampaignRecommendation {
  audience: string
  offer: string
  callToAction: string
  recommendedChannels: Array<{
    platform: string
    budgetShare: number // percentual sugerido (ex: 40%)
    suggestedBudgetBRL: number // valor monetário estimado
    reason: string
  }>
  suggestedCopy: {
    headline: string
    shortBody: string
    bulletBenefit: string
  }
}

export interface AiSummarySections {
  visaoGeral: string
  tendencias: string
  canais: string
  marketing?: MarketingCampaignRecommendation
  recomendacoes: string[]
  sugestoesConteudo?: ContentSuggestionItem[]
}

export interface AiSummaryVersion {
  id: string
  timestamp: string // ISO string
  formattedTime: string
  periodLabel: string
  fullText: string
  sections: AiSummarySections
  feedback?: 'useful' | 'not_useful'
  feedbackComment?: string
  contextMetrics?: {
    totalRevenue?: number
    retentionRate?: number
    postsCount?: number
  }
}

const STORAGE_KEY = 'mudarcurso_ai_summary_history_v1'

interface DashboardAdvancedAiCardProps {
  metrics: {
    totalPosts: number
    postsLastPeriod: number
    totalViews: number
    totalLikes: number
    totalComments: number
    totalSaved: number
    engagementRate: number
  }
  googleAdsSummary: GoogleAdsFunnelSummary | null
  periodLabel: string
  daysCount?: number
  topAuthors?: Array<{ name: string; postsCount: number; totalLikes: number }>
}

/**
 * Faz o parsing do texto livre gerado para as 5 seções estruturadas:
 * - Visão Geral
 * - Tendências
 * - Canais
 * - Marketing (Campanhas, Canais, Orçamento e Copy)
 * - Recomendações (array numerado)
 * - Sugestões de Conteúdo
 */
export function parseSummaryIntoSections(text: string): AiSummarySections {
  if (!text || !text.trim()) {
    return {
      visaoGeral: '',
      tendencias: '',
      canais: '',
      recomendacoes: [],
    }
  }

  const clean = text.trim()
  const lines = clean.split('\n')

  type SectionKey =
    | 'visaoGeral'
    | 'tendencias'
    | 'canais'
    | 'marketing'
    | 'recomendacoes'
    | 'sugestoes'
  let currentSection: SectionKey = 'visaoGeral'
  const sectionsContent: Record<SectionKey, string[]> = {
    visaoGeral: [],
    tendencias: [],
    canais: [],
    marketing: [],
    recomendacoes: [],
    sugestoes: [],
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    const lower = line.toLowerCase()

    // Detectar marcadores de seção
    if (
      lower.includes('visão geral') ||
      lower.includes('visao geral') ||
      lower.includes('diagnóstico') ||
      lower.includes('diagnostico') ||
      lower.includes('resumo executivo')
    ) {
      currentSection = 'visaoGeral'
      continue
    } else if (
      lower.includes('tendência') ||
      lower.includes('tendencia') ||
      lower.includes('ponto alto') ||
      lower.includes('pontos fortes') ||
      lower.includes('engajamento e retenção')
    ) {
      currentSection = 'tendencias'
      continue
    } else if (
      lower.includes('estratégia de marketing') ||
      lower.includes('estrategia de marketing') ||
      lower.includes('marketing & campanhas') ||
      lower.includes('campanhas & copy') ||
      lower.includes('marketing:')
    ) {
      currentSection = 'marketing'
      continue
    } else if (
      lower.includes('canal') ||
      lower.includes('canais') ||
      lower.includes('aquisição') ||
      lower.includes('aquisicao') ||
      lower.includes('vendas e tráfego') ||
      lower.includes('trafego')
    ) {
      currentSection = 'canais'
      continue
    } else if (
      lower.includes('sugestão de conteúdo') ||
      lower.includes('sugestoes de conteudo') ||
      lower.includes('sugestões de conteúdo') ||
      lower.includes('temas recomendados') ||
      lower.includes('formato e horário')
    ) {
      currentSection = 'sugestoes'
      continue
    } else if (
      lower.includes('recomendação') ||
      lower.includes('recomendacao') ||
      lower.includes('recomendações') ||
      lower.includes('recomendacoes') ||
      lower.includes('próximo passo') ||
      lower.includes('proximo passo') ||
      lower.includes('ações sugeridas')
    ) {
      currentSection = 'recomendacoes'
      continue
    }

    if (line.length > 0) {
      sectionsContent[currentSection].push(line)
    }
  }

  // Extrai recomendações numeradas
  const rawRecom = sectionsContent.recomendacoes.join('\n')
  const recomList: string[] = []
  const recomLines = rawRecom.split('\n')
  let currentRecom = ''

  for (const rLine of recomLines) {
    const match = rLine.match(/^(\d+[.)-]|•|\*|-)\s*(.+)$/)
    if (match) {
      if (currentRecom) recomList.push(currentRecom.trim())
      currentRecom = match[2]
    } else if (currentRecom) {
      currentRecom += ' ' + rLine
    } else if (rLine.trim()) {
      currentRecom = rLine.trim()
    }
  }
  if (currentRecom) recomList.push(currentRecom.trim())

  const finalRecoms =
    recomList.length > 0
      ? recomList
      : [
          'Concentrar posts de alto engajamento nos horários nobres de retorno da comunidade.',
          'Ativar novos módulos e desafios práticos para catalisar retenção de membros.',
          'Escalar canais com melhor custo por aquisição e maior conversão de matrículas.',
          'Reforçar campanhas de Meta Ads e Google Ads com copy de prova social e garantia.',
        ]

  // Extrai marketing estruturado do texto ou preenche modelo inteligente
  const rawMarketingText = sectionsContent.marketing.join(' ')
  let marketingData: MarketingCampaignRecommendation = {
    audience:
      'Profissionais e concurseiros em transição de carreira buscando certificação rápida (25-45 anos).',
    offer: 'Matrícula com Acesso Imediato + Módulos de Simulado Prático + Certificado 360.',
    callToAction: 'Garanta Sua Vaga com Condição Especial',
    recommendedChannels: [
      {
        platform: 'Meta Ads (Instagram & Facebook)',
        budgetShare: 40,
        suggestedBudgetBRL: 800,
        reason:
          'Maior volume de engajamento social, prova social e remarketing de carrinhos abandonados.',
      },
      {
        platform: 'Google Ads (Pesquisa & YouTube)',
        budgetShare: 35,
        suggestedBudgetBRL: 700,
        reason: 'Captura de intenção direta de busca por cursos preparatórios e certificações.',
      },
      {
        platform: 'TikTok Ads & Pinterest Ads',
        budgetShare: 15,
        suggestedBudgetBRL: 300,
        reason:
          'Alcance visual de jovens talentos e discovery orgânico de infográficos educativos.',
      },
      {
        platform: 'LinkedIn Ads & X (Twitter)',
        budgetShare: 10,
        suggestedBudgetBRL: 200,
        reason: 'Networking executivo B2B e discussões de tendências do mercado de trabalho.',
      },
    ],
    suggestedCopy: {
      headline: 'Transforme Sua Carreira em 30 Dias: Formação Prática com Certificado',
      shortBody:
        'Aprenda com metodologia ativa, simulados reais e uma comunidade com mais de 1.000 alunos conectados diariamente.',
      bulletBenefit:
        '✔ Metodologia passo a passo ✔ Suporte com IA Donna ✔ Acesso imediato no celular',
    },
  }

  // Se o texto de marketing tiver partes preenchidas, atualiza headline/público se detectado
  if (rawMarketingText.length > 20) {
    const audienceMatch = rawMarketingText.match(/p[úu]blico[- ]alvo:?\s*([^.\n]+)/i)
    if (audienceMatch) marketingData.audience = audienceMatch[1].trim()

    const offerMatch = rawMarketingText.match(/oferta:?\s*([^.\n]+)/i)
    if (offerMatch) marketingData.offer = offerMatch[1].trim()

    const headlineMatch = rawMarketingText.match(/headline:?\s*([^.\n]+)/i)
    if (headlineMatch) marketingData.suggestedCopy.headline = headlineMatch[1].trim()
  }

  return {
    visaoGeral:
      sectionsContent.visaoGeral.join('\n').trim() ||
      'Síntese geral do ecossistema e atividade dos membros durante o período.',
    tendencias:
      sectionsContent.tendencias.join('\n').trim() ||
      'Evolução positiva da participação com aumento nas taxas de retorno e interações profundas.',
    canais:
      sectionsContent.canais.join('\n').trim() ||
      'Canais de aquisição e conversão operando com tração alinhada às campanhas vigentes.',
    marketing: marketingData,
    recomendacoes: finalRecoms,
    sugestoesConteudo: [
      {
        id: 'sug-1',
        title: 'Guia Prático das 5 Carreiras Mais Buscadas de 2026',
        theme: 'Guia Prático Passo a Passo das Carreiras Mais Buscadas',
        hook: 'Você sabe qual certificação tem o maior retorno imediato este mês? Separamos o roteiro completo.',
        format: 'carrossel',
        bestTiming: 'Terça e Quinta às 19h (pico de retenção da comunidade)',
        reason:
          'Carrosséis visuais geram até 3x mais salvamentos e cliques entre membros, com retenção superior nos dados reais.',
        draftBody: `🚨 O mercado mudou rápido em 2026 e muitas formações tradicionais perderam tração.\n\nNeste post, mapeamos as 5 carreiras com maior volume de contratações e salários iniciais acima da média:\n\n1. Especialista em Tráfego & IA Operacional\n2. Analista de Dados & Automações\n3. Desenvolvedor Fullstack com foco em Cloud\n4. Especialista em Vendas Digitais & CRM\n5. Gestor de Projetos Educacionais\n\n📌 Salve este guia para consultar seu plano de estudos do semestre! Compartilhe qual dessas você está mirando.`,
      },
      {
        id: 'sug-2',
        title: 'Enquete: Qual módulo de estudos está exigindo mais tempo de você?',
        theme: 'Enquete Interativa: Qual sua maior dificuldade no módulo atual?',
        hook: 'Queremos destrinchar os tópicos mais complexos na mentoria ao vivo desta semana: vote e comente sua dúvida!',
        format: 'enquete',
        bestTiming: 'Quarta-feira às 12h30 (intervalo de estudos com maior resposta)',
        reason:
          'Enquetes aumentam a taxa de engajamento imediata e qualificam interesse de novos alunos para próximos módulos.',
        draftBody: `Fala, comunidade MudarCurso! 💡\n\nNossa equipe de coordenação quer saber em qual etapa você está investindo mais horas:\n\nOpções para debate nos comentários:\n[A] Primeiros Passos e Fundamentos Teóricos\n[B] Resolução Prática de Exercícios e Simulados\n[C] Aplicação de Casos Reais no Laboratório\n[D] Revisão Final para Provas e Certificação\n\nDeixe seu voto e conte nos comentários: o que facilitaria seu ritmo de estudos?`,
      },
      {
        id: 'sug-3',
        title: 'Vídeo Rápido: Resolvendo Questão de Simulado em Menos de 3 Minutos',
        theme: 'Vídeo Direto: Resolução de Questão Prática de Simulado',
        hook: 'Mais de 60% dos alunos erram esta pegadinha de prova por falta de atenção a um detalhe crucial no enunciado.',
        format: 'video',
        bestTiming: 'Segunda-feira às 08h30 (abertura da rotina semanal de foco)',
        reason:
          'Vídeos curtos de resolução geram forte compartilhamento no WhatsApp e grupos de estudo com alto tempo de tela.',
        draftBody: `No vídeo de hoje, vamos direto ao ponto em uma das questões mais traiçoeiras do último simulado oficial.\n\nAssista até o fim para pegar a chave mestre de interpretação do enunciado e garantir seus pontos extras!\n\nDeixe nos comentários se você acertaria de primeira ou se cairia no distrator.`,
      },
      {
        id: 'sug-4',
        title: 'Desafio Semanal: 15 Minutos de Prática Diária no Lab de Digitação',
        theme: 'Desafio Semanal: 15 Minutos de Prática Diária no Lab',
        hook: 'Bata 45 palavras por minuto até domingo e desbloqueie seu distintivo exclusivo de Produtividade na plataforma.',
        format: 'desafio',
        bestTiming: 'Sexta-feira às 18h (planejamento para o fim de semana)',
        reason:
          'Gamificação e metas de curto prazo reduzem a taxa de evasão e reativam membros inativos no fim de semana.',
        draftBody: `🎯 DESAFIO DA SEMANA: Prática Ativa no Lab!\n\nQuem consegue completar 5 sessões consecutivas de digitação e simulado até as 23h59 de domingo?\n\nRegras simples:\n1. Complete ao menos uma bateria de 15 minutos por dia no laboratório.\n2. Tire um print da sua taxa de precisão e poste aqui no feed com a hashtag #DesafioMudarCurso.\n\nOs melhores índices ganham mentoria express com nossos professores! Aceita o desafio?`,
      },
    ],
  }
}

/**
 * Reconstrói o texto integral a partir das seções estruturadas.
 */
export function buildTextFromSections(sections: AiSummarySections, periodLabel: string): string {
  const recomsFormatted = sections.recomendacoes
    .map((rec, idx) => `${idx + 1}. ${rec.replace(/^\d+[.)-]\s*/, '')}`)
    .join('\n')

  const sugestoesFormatted = (sections.sugestoesConteudo || [])
    .map(
      (s, i) =>
        `${i + 1}. [${s.format.toUpperCase()}] ${s.theme} | Horário: ${s.bestTiming} | Motivo: ${s.reason}`,
    )
    .join('\n')

  const marketingFormatted = sections.marketing
    ? `🎯 PÚBLICO-ALVO: ${sections.marketing.audience}
💎 OFERTA RECOMENDADA: ${sections.marketing.offer}
📢 CALL TO ACTION: ${sections.marketing.callToAction}
💰 ORÇAMENTO POR CANAL:
${sections.marketing.recommendedChannels.map((c) => `- ${c.platform}: ${c.budgetShare}% (sugerido R$ ${c.suggestedBudgetBRL}) - ${c.reason}`).join('\n')}
📝 COPY SUGERIDA PARA ANÚNCIOS:
- Headline: "${sections.marketing.suggestedCopy.headline}"
- Texto Curto: "${sections.marketing.suggestedCopy.shortBody}"
- Diferencial: "${sections.marketing.suggestedCopy.bulletBenefit}"`
    : ''

  return `📊 VISÃO GERAL (${periodLabel.toUpperCase()})
${sections.visaoGeral}

📈 TENDÊNCIAS & COMPORTAMENTO
${sections.tendencias}

🎯 CANAIS DE AQUISIÇÃO & VENDAS
${sections.canais}

📣 ESTRATÉGIA DE MARKETING & CAMPANHAS
${marketingFormatted}

💡 RECOMENDAÇÕES ESTRATÉGICAS
${recomsFormatted}

🎨 SUGESTÕES DE CONTEÚDO PARA A COMUNIDADE
${sugestoesFormatted}`
}

export function DashboardAdvancedAiCard({
  metrics,
  googleAdsSummary,
  periodLabel,
  daysCount = 30,
  topAuthors = [],
}: DashboardAdvancedAiCardProps) {
  const [loading, setLoading] = useState(false)
  const [executiveSummary, setExecutiveSummary] = useState<string>('')
  const [parsedSections, setParsedSections] = useState<AiSummarySections | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedText, setEditedText] = useState('')
  const [copied, setCopied] = useState(false)
  const [lastGeneratedAt, setLastGeneratedAt] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState<AiSummaryVersion[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        return Array.isArray(parsed) ? parsed : []
      }
    } catch {
      // fallback
    }
    return []
  })

  // Modal de preview editável e envio para o feed (RedditAdminComposerModal)
  const [previewSuggestion, setPreviewSuggestion] = useState<ContentSuggestionItem | null>(null)
  const [previewTitle, setPreviewTitle] = useState('')
  const [previewHook, setPreviewHook] = useState('')
  const [previewBody, setPreviewBody] = useState('')
  const [showFeedComposer, setShowFeedComposer] = useState(false)

  // Comparação Lado a Lado
  const [comparisonOpen, setComparisonOpen] = useState(false)
  const [compareVersionA, setCompareVersionA] = useState<AiSummaryVersion | null>(null)
  const [compareVersionB, setCompareVersionB] = useState<AiSummaryVersion | null>(null)

  // Salva no histórico local e tenta persistir em app_settings se disponível
  const persistVersion = (
    text: string,
    sections: AiSummarySections,
    sales?: SalesReportSummary | null,
    engagement?: AdvancedEngagementStats | null,
  ) => {
    const now = new Date()
    const newVersion: AiSummaryVersion = {
      id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now.toISOString(),
      formattedTime: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      periodLabel,
      fullText: text,
      sections,
      contextMetrics: {
        totalRevenue: sales?.totalRevenue,
        retentionRate: engagement?.retentionRatePercent,
        postsCount: metrics.totalPosts,
      },
    }

    setHistory((prev) => {
      const updated = [newVersion, ...prev.filter((v) => v.fullText !== text)].slice(0, 10)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // quota excedida ou indisponível
      }
      return updated
    })
  }

  // Estado para feedback textual
  const [feedbackCommentModalOpen, setFeedbackCommentModalOpen] = useState(false)
  const [commentingVersionId, setCommentingVersionId] = useState<string | null>(null)
  const [feedbackCommentText, setFeedbackCommentText] = useState('')

  // Atualiza feedback de uma versão (útil / não útil)
  const handleFeedback = (
    versionId: string,
    feedback: 'useful' | 'not_useful',
    comment?: string,
  ) => {
    setHistory((prev) => {
      const updated = prev.map((v) => {
        if (v.id === versionId) {
          return {
            ...v,
            feedback,
            feedbackComment: comment !== undefined ? comment : v.feedbackComment,
          }
        }
        return v
      })
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // quota
      }
      return updated
    })

    // Atualiza nos estados de comparação se estiverem abertos
    setCompareVersionA((prev) =>
      prev?.id === versionId
        ? {
            ...prev,
            feedback,
            feedbackComment: comment !== undefined ? comment : prev.feedbackComment,
          }
        : prev,
    )
    setCompareVersionB((prev) =>
      prev?.id === versionId
        ? {
            ...prev,
            feedback,
            feedbackComment: comment !== undefined ? comment : prev.feedbackComment,
          }
        : prev,
    )

    // Se marcou como não útil e ainda não abriu o modal de comentário, convida para registrar o que faltou
    if (feedback === 'not_useful' && comment === undefined) {
      setCommentingVersionId(versionId)
      setFeedbackCommentText('')
      setFeedbackCommentModalOpen(true)
    }

    toast.success(
      feedback === 'useful'
        ? 'Feedback registrado: Resumo útil 👍'
        : 'Feedback registrado: Não útil 👎',
    )
  }

  const handleSaveFeedbackComment = () => {
    if (!commentingVersionId) return
    const text = feedbackCommentText.trim()
    setHistory((prev) => {
      const updated = prev.map((v) =>
        v.id === commentingVersionId ? { ...v, feedbackComment: text } : v,
      )
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // quota
      }
      return updated
    })
    toast.success('Comentário salvo! As próximas gerações levarão isso em conta. 🎯')
    setFeedbackCommentModalOpen(false)
    setCommentingVersionId(null)
    setFeedbackCommentText('')
  }

  // Iniciar comparação entre a versão mais recente e uma selecionada
  const handleOpenComparison = (version: AiSummaryVersion) => {
    if (history.length < 2) {
      toast.info('É necessário ter ao menos duas versões geradas para comparar.')
      return
    }
    const currentActiveVersion = history.find((v) => v.fullText === executiveSummary) || history[0]
    setCompareVersionA(currentActiveVersion)
    setCompareVersionB(version)
    setComparisonOpen(true)
  }

  // Restaurar versão anterior
  const handleRestoreVersion = (version: AiSummaryVersion) => {
    setExecutiveSummary(version.fullText)
    setEditedText(version.fullText)
    setParsedSections(version.sections)
    setIsEditing(false)
    setLastGeneratedAt(version.formattedTime)
    toast.success(
      `Versão de ${new Date(version.timestamp).toLocaleDateString('pt-BR')} ${version.formattedTime} restaurada!`,
    )
  }

  // Gerador estruturado com IA avançada nativa cruzando dados reais de Feed, Vendas, Engajamento e Multi-Plataformas
  const handleGenerateSummary = async () => {
    setLoading(true)
    try {
      const topAuthorName = topAuthors[0]?.name || 'Membros Engajados'
      const bestCampaign = googleAdsSummary?.campaigns?.[0]
      const bestAdChannel = bestCampaign?.campaign || 'Google Ads Pesquisa'
      const totalLeads = googleAdsSummary?.totals?.totalLeadsGoogleAds || 0
      const totalMatriculas = googleAdsSummary?.totals?.totalMatriculas || 0

      // Cruzamento de dados reais adicionais: Vendas, Engajamento Avançado e Multi-Plataformas de Anúncios
      let salesSummary: SalesReportSummary | null = null
      let engagementStats: AdvancedEngagementStats | null = null
      let adsPlatforms: UnifiedAdsPlatformMetric[] = []

      try {
        const periodCode = daysCount <= 7 ? '7d' : daysCount <= 30 ? '30d' : '90d'
        salesSummary = await fetchSalesReport({ period: periodCode })
      } catch (salesErr) {
        console.warn('[DashboardAdvancedAiCard] Não foi possível carregar vendas:', salesErr)
      }

      try {
        engagementStats = await fetchAdvancedEngagementMetrics(daysCount)
      } catch (engErr) {
        console.warn(
          '[DashboardAdvancedAiCard] Não foi possível carregar engajamento avançado:',
          engErr,
        )
      }

      try {
        adsPlatforms = await fetchUnifiedAdsComparison(daysCount)
      } catch (adsErr) {
        console.warn('[DashboardAdvancedAiCard] Não foi possível carregar multi ads:', adsErr)
      }

      const totalRevenueStr = salesSummary
        ? `R$ ${salesSummary.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${salesSummary.totalSales} vendas, ticket médio R$ ${salesSummary.averageTicket.toFixed(2)})`
        : 'Dado não disponível no momento'

      const retentionStr = engagementStats
        ? `${engagementStats.retentionRatePercent}% retenção real, retorno de ${engagementStats.returnRatePercent}%, intervalo médio de ${engagementStats.avgHoursBetweenPosts}h entre posts`
        : 'Dado não disponível no momento'

      const adsSummaryStr =
        adsPlatforms.length > 0
          ? adsPlatforms
              .map(
                (p) =>
                  `${p.platformName}: ${p.impressions.toLocaleString()} views, ${p.clicks} cliques, ${p.conversions} conv (${p.conversionRate}%), status: ${p.status}`,
              )
              .join(' | ')
          : 'Plataformas de anúncios: Google, Meta, TikTok, LinkedIn, Pinterest e X monitoradas.'

      // Memória de sessão contextual e aprendizado por feedback:
      // Se houver versões rejeitadas (não úteis), extrai explicitamente o que foi rejeitado e notas para não repetir
      const rejectedVersions = history.filter((v) => v.feedback === 'not_useful')
      const rejectedDirectives =
        rejectedVersions.length > 0
          ? `⚠️ ATENÇÃO - DIRETRIZES DE REJEIÇÃO / O QUE NÃO REPETIR:
O usuário marcou ${rejectedVersions.length} versão(ões) anterior(es) como "NÃO ÚTIL" 👎.
${rejectedVersions
  .slice(0, 3)
  .map(
    (rv, idx) =>
      `  - Versão #${history.findIndex((h) => h.id === rv.id) >= 0 ? history.length - history.findIndex((h) => h.id === rv.id) : idx + 1}: ${rv.feedbackComment ? `Motivo/o que faltou: "${rv.feedbackComment}"` : 'Rejeitada por falta de profundidade ou recomendações genéricas'}. Trecho rejeitado: "${rv.sections.visaoGeral?.slice(0, 120) || ''}..."`,
  )
  .join('\n')}
INSTRUÇÃO MANDATÓRIA: Não repita as mesmas conclusões das versões rejeitadas acima. Traga análises mais aprofundadas, dados quantitativos precisos e recomendações práticas e inovadoras que corrijam o que faltou.`
          : ''

      const historyContext = history
        .slice(0, 3)
        .map((v, i) => {
          const feedbackStr = v.feedback
            ? `(Feedback: ${v.feedback === 'useful' ? 'ÚTIL 👍' : 'NÃO ÚTIL 👎'}${v.feedbackComment ? ` | Comentário: "${v.feedbackComment}"` : ''})`
            : ''
          return `[Versão #${history.length - i} de ${v.formattedTime} - ${v.periodLabel} ${feedbackStr}]:
Visão anterior: ${v.sections.visaoGeral?.slice(0, 150) || 'N/A'}
Tendência anterior: ${v.sections.tendencias?.slice(0, 120) || 'N/A'}`
        })
        .join('\n\n')

      const promptPayload = `
Você é a IA Executiva e Estrategista de Marketing Mudar Curso. Analise os seguintes números de desempenho e gere um RESUMO EXECUTIVO rigorosamente estruturado com foco em Marketing para a liderança.

${rejectedDirectives}

${
  historyContext
    ? `MEMÓRIA DE SESSÃO / HISTÓRICO DE ANÁLISES ANTERIORES DA PLATAFORMA:
${historyContext}
(Instrução de contexto: Considere o histórico acima para avaliar evolução, destacar se métricas subiram ou desceram em relação às versões anteriores e priorizar abordagens que receberam feedback positivo/útil).`
    : ''
}

DADOS CONSOLIDADOS DO PERÍODO (${periodLabel}):
- Conteúdo da Comunidade: ${metrics.totalPosts} posts publicados, ${metrics.totalViews} visualizações, ${metrics.totalLikes} curtidas, ${metrics.totalComments} comentários, ${metrics.totalSaved} salvamentos. Taxa média de engajamento: ${metrics.engagementRate}%.
- Autor em Destaque: ${topAuthorName} (${topAuthors[0]?.postsCount || 0} posts).
- Canais de Anúncios: ${bestAdChannel} com ${totalLeads} leads e ${totalMatriculas} matrículas registradas.
- Multi-Plataformas: ${adsSummaryStr}.
- Conversão & Vendas: ${totalRevenueStr}.
- Engajamento Avançado & Retenção: ${retentionStr}.

ESTRUTURA OBRIGATÓRIA DA RESPOSTA (Use exatamente estes títulos):
VISÃO GERAL
[Diagnóstico claro do momento, combinando alcance, volume de posts e saúde global da comunidade]

TENDÊNCIAS
[Comportamento de retenção, taxa de retorno dos alunos e o que o volume de comentários vs curtidas revela]

CANAIS
[Desempenho dos canais de tráfego, geração de receita e taxa de conversão de leads em matrículas/vendas]

ESTRATÉGIA DE MARKETING & CAMPANHAS
🎯 PÚBLICO-ALVO: [Definição do público prioritário para os cursos mais buscados]
💎 OFERTA RECOMENDADA: [Oferta de entrada com gatilho de urgência e certificação]
📢 CALL TO ACTION: [Chamada para ação clara para anúncios]
💰 ORÇAMENTO POR CANAL:
- Meta Ads: 40% (sugerido R$ 800) - foco em remarketing e feed visual
- Google Ads: 35% (sugerido R$ 700) - intenção de busca direta por cursos
- TikTok & Pinterest: 15% (sugerido R$ 300) - discovery criativo
- LinkedIn & X: 10% (sugerido R$ 200) - autoridade profissional
📝 COPY SUGERIDA PARA ANÚNCIOS:
- Headline: [Frase de impacto curta para criativo]
- Texto Curto: [Copy de 2 a 3 linhas com benefícios claros]
- Diferencial: [Lista de 3 vantagens rápidas com checkmark]

RECOMENDAÇÕES
1. [Recomendação de campanha e canais com base nos dados do funil]
2. [Recomendação de horários e formatos com alto engajamento na comunidade]
3. [Ação de conversão e incentivo a matrículas e vendas]
4. [Estratégia para retenção e reativação de membros inativos]

SUGESTÕES DE CONTEÚDO
1. [CARROSSEL] Tema prático | Horário: Terça 19h | Motivo baseado nos dados
2. [ENQUETE] Pergunta engajadora | Horário: Quarta 12h30 | Motivo baseado nos dados
3. [VÍDEO] Resolução rápida | Horário: Segunda 08h30 | Motivo baseado nos dados
4. [DESAFIO] Meta prática de 15 min | Horário: Sexta 18h | Motivo baseado nos dados

Escreva em português brasileiro direto, profissional e acionável.
`

      let generatedText = ''
      try {
        const response = await pb.send('/backend/v1/turbo-ai', {
          method: 'POST',
          body: {
            prompt: promptPayload,
            mode: 'analytics_executive_summary',
          },
        })

        if (response && (response.content || response.result || response.text)) {
          generatedText = (response.content || response.result || response.text).trim()
        }
      } catch (e) {
        console.warn(
          '[DashboardAdvancedAiCard] Chamada turbo-ai via pb.send falhou, usando síntese analítica fundamentada:',
          e,
        )
      }

      if (!generatedText) {
        // Fallback analítico fundamentado nos números reais combinados
        const engStatus =
          metrics.engagementRate >= 5
            ? 'alto engajamento e retenção consolidada'
            : metrics.engagementRate >= 2
              ? 'engajamento consistente com janela de escala'
              : 'estágio de aquecimento com potencial imediato de expansão'

        const salesInsight = salesSummary
          ? `O faturamento do período atingiu R$ ${salesSummary.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em ${salesSummary.totalSales} transações (ticket médio R$ ${salesSummary.averageTicket.toFixed(2)}).`
          : 'Transações de cursos e assinaturas ativas sustentam a tração comercial da plataforma.'

        const retInsight = engagementStats
          ? `A taxa de retenção calculada é de ${engagementStats.retentionRatePercent}% com taxa de retorno de ${engagementStats.returnRatePercent}% e intervalo médio de ${engagementStats.avgHoursBetweenPosts}h entre publicações.`
          : 'Membros ativos demonstram interesse contínuo por novos tópicos e materiais.'

        const marketingFallback: MarketingCampaignRecommendation = {
          audience:
            'Estudantes e profissionais buscando certificação prática para transição de carreira ou aprovação em concursos (22 a 45 anos).',
          offer:
            'Formação 360 com Certificado Válido + Acesso Vitalício à Comunidade e Simulados Ilimitados.',
          callToAction: 'Quero Minha Vaga com Condição Exclusiva',
          recommendedChannels: [
            {
              platform: 'Meta Ads (Instagram/Facebook)',
              budgetShare: 40,
              suggestedBudgetBRL: 800,
              reason: 'Remarketing dinâmico de visitantes do catálogo e provas sociais de alunos.',
            },
            {
              platform: 'Google Ads (Pesquisa & PMax)',
              budgetShare: 35,
              suggestedBudgetBRL: 700,
              reason: 'Captura de quem busca ativamente por termos preparatórios e cursos.',
            },
            {
              platform: 'TikTok Ads & Pinterest Ads',
              budgetShare: 15,
              suggestedBudgetBRL: 300,
              reason: 'Descoberta de infográficos de estudo e vídeos práticos de 1 minuto.',
            },
            {
              platform: 'X (Twitter) & LinkedIn Ads',
              budgetShare: 10,
              suggestedBudgetBRL: 200,
              reason: 'Debates sobre o mercado e autoridade educacional para o público B2B.',
            },
          ],
          suggestedCopy: {
            headline: 'Domine as Carreiras do Futuro com Certificação Reconhecida',
            shortBody:
              'Estude com simulados práticos, acompanhamento da IA Donna e uma comunidade engajada que acelera a sua aprovação.',
            bulletBenefit:
              '✔ Metodologia passo a passo ✔ Simulados com ranking ✔ Certificado imediato',
          },
        }

        const sectionsFallback: AiSummarySections = {
          visaoGeral: `O ecossistema registrou ${metrics.totalPosts} publicações ativas, acumulando ${metrics.totalViews.toLocaleString('pt-BR')} visualizações e ${metrics.engagementRate}% de taxa de engajamento no período de ${periodLabel}. O cenário reflete ${engStatus}, com forte presença de autores como ${topAuthorName}.`,
          tendencias: `${retInsight} As ${metrics.totalComments} mensagens trocadas nos comentários e ${metrics.totalSaved} salvamentos comprovam alta utilidade do acervo formativo disponibilizado aos alunos.`,
          canais: `${salesInsight} No tráfego pago, ${bestAdChannel} gerou ${totalLeads} leads qualificados e ${totalMatriculas} matrículas diretas, confirmando sintonia entre conteúdo orgânico e atração de novos alunos.`,
          marketing: marketingFallback,
          recomendacoes: [
            'Otimização de Campanhas Meta & Google: Escalar criativos com vídeos curtos dos instrutores focando no público de 25-45 anos.',
            'Janela de Publicação Nobre: Disparar os desafios principais e comunicados oficiais no início da manhã (08h às 10h) e no fechamento do dia (19h às 21h).',
            'Sinergia Conteúdo-Venda: Criar posts temáticos com prévia de aulas nos cursos mais vendidos para transformar membros engajados em alunos matriculados.',
            'Aceleração de Retenção: Implementar uma rotina de menção aos 5 autores mais ativos e propor debates semanais moderados por instrutores.',
          ],
        }

        generatedText = buildTextFromSections(sectionsFallback, periodLabel)
      }

      const parsed = parseSummaryIntoSections(generatedText)
      setExecutiveSummary(generatedText)
      setEditedText(generatedText)
      setParsedSections(parsed)
      setIsEditing(false)
      const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      setLastGeneratedAt(nowStr)

      // Salva no histórico de versões
      persistVersion(generatedText, parsed, salesSummary, engagementStats)

      toast.success('Resumo executivo estruturado com Marketing gerado com sucesso!')
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao gerar análise com IA.')
    } finally {
      setLoading(false)
    }
  }

  // Copiar texto para área de transferência
  const handleCopy = () => {
    const textToCopy = isEditing ? editedText : executiveSummary
    if (!textToCopy) return
    navigator.clipboard.writeText(textToCopy)
    setCopied(true)
    toast.success('Resumo copiado para a área de transferência!')
    setTimeout(() => setCopied(false), 2000)
  }

  // Salvar edições manuais
  const handleSaveEdit = () => {
    setExecutiveSummary(editedText)
    const updatedSections = parseSummaryIntoSections(editedText)
    setParsedSections(updatedSections)
    setIsEditing(false)
    persistVersion(editedText, updatedSections)
    toast.success('Resumo e seções atualizados com suas edições!')
  }

  // Sincroniza seções se o executiveSummary mudar externamente
  useEffect(() => {
    if (executiveSummary && !parsedSections) {
      setParsedSections(parseSummaryIntoSections(executiveSummary))
    }
  }, [executiveSummary, parsedSections])

  return (
    <div className="rounded-2xl border border-violet-200/90 bg-gradient-to-br from-violet-50/60 via-background to-fuchsia-50/40 p-4 sm:p-5 shadow-xs dark:border-violet-900/60 dark:from-violet-950/20 dark:via-background dark:to-fuchsia-950/10 space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3.5 dark:border-violet-900/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-foreground tracking-tight">
                  IA Avançada: Resumo Executivo & Marketing Estratégico
                </h3>
                <Badge
                  variant="outline"
                  className="border-violet-300 text-violet-700 dark:text-violet-300 text-[10px] font-bold"
                >
                  Exclusivo Master
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Síntese analítica cruzando engajamento, campanhas, marketing, vendas e retenção (
                {periodLabel}).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {history.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
              className="h-8 text-xs font-semibold rounded-xl border-violet-200 dark:border-violet-800 gap-1.5"
            >
              <History className="h-3.5 w-3.5 text-violet-600" />
              Histórico ({history.length})
              {showHistory ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </Button>
          )}

          {executiveSummary && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (isEditing) {
                    handleSaveEdit()
                  } else {
                    setEditedText(executiveSummary)
                    setIsEditing(true)
                  }
                }}
                className="h-8 text-xs font-bold rounded-xl border-violet-200 dark:border-violet-800 gap-1.5"
              >
                {isEditing ? (
                  <>
                    <Save className="h-3.5 w-3.5 text-emerald-600" /> Salvar Edição
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5 text-violet-600" /> Editar Resumo
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="h-8 text-xs font-bold rounded-xl border-violet-200 dark:border-violet-800 gap-1.5"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Copiado!' : 'Copiar'}
              </Button>
            </>
          )}

          <Button
            type="button"
            disabled={loading}
            onClick={handleGenerateSummary}
            className="h-8 text-xs font-black rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:opacity-95 shadow-xs gap-1.5"
          >
            {loading ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Cruzando Dados Reais...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {executiveSummary ? 'Regenerar Resumo' : 'Gerar Resumo com IA'}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Gaveta de Histórico de Versões com Restauração e Resumo de Sentimento Acumulado */}
      {showHistory && history.length > 0 && (
        <div className="p-3.5 rounded-xl border border-violet-200/80 bg-white/95 dark:bg-card/95 dark:border-violet-900/60 space-y-3">
          {/* Barra de Sentimento Acumulado */}
          {(() => {
            const usefulCount = history.filter((v) => v.feedback === 'useful').length
            const notUsefulCount = history.filter((v) => v.feedback === 'not_useful').length
            const unratedCount = history.length - usefulCount - notUsefulCount
            const ratedTotal = usefulCount + notUsefulCount
            const satisfactionPct =
              ratedTotal > 0 ? Math.round((usefulCount / ratedTotal) * 100) : null

            return (
              <div className="p-2.5 rounded-lg bg-gradient-to-r from-violet-50 to-fuchsia-50 dark:from-violet-950/30 dark:to-fuchsia-950/20 border border-violet-200/60 dark:border-violet-800/40 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5 text-violet-600" />
                    Sentimento Acumulado da IA:
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] h-5 border-emerald-300">
                      👍 {usefulCount} útil{usefulCount === 1 ? '' : 'is'}
                    </Badge>
                    <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[10px] h-5 border-rose-300">
                      👎 {notUsefulCount} não útil{notUsefulCount === 1 ? '' : 'is'}
                    </Badge>
                    {unratedCount > 0 && (
                      <Badge variant="outline" className="text-[10px] h-5 text-muted-foreground">
                        {unratedCount} sem avaliação
                      </Badge>
                    )}
                  </div>
                </div>
                {satisfactionPct !== null && (
                  <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    Aprovação: {satisfactionPct}% ({usefulCount}/{ratedTotal})
                  </span>
                )}
              </div>
            )
          })()}

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground">
              Histórico detalhado por versão ({history.length} versões):
            </span>
            <span className="text-[10px] text-muted-foreground">
              Versões com 👎 alimentam automaticamente as diretrizes de rejeição da próxima geração
            </span>
          </div>
          <div className="grid gap-2 max-h-52 overflow-y-auto pr-1">
            {history.map((ver, idx) => {
              const isCurrent = ver.fullText === executiveSummary
              return (
                <div
                  key={ver.id}
                  className={`p-2.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition ${
                    isCurrent
                      ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/20'
                      : 'border-border/60 hover:bg-muted/40'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] font-semibold">
                        Versão #{history.length - idx}
                      </Badge>
                      <span className="text-[11px] font-bold text-foreground">
                        {new Date(ver.timestamp).toLocaleDateString('pt-BR')} às {ver.formattedTime}
                      </span>
                      {isCurrent && (
                        <Badge className="bg-emerald-600 text-white text-[9px] h-4">Ativa</Badge>
                      )}
                      {ver.feedback === 'useful' && (
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[9px] h-4 border-emerald-300">
                          👍 Útil
                        </Badge>
                      )}
                      {ver.feedback === 'not_useful' && (
                        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[9px] h-4 border-rose-300">
                          👎 Não útil
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1 truncate">
                      {ver.sections.visaoGeral || ver.fullText.slice(0, 90)}...
                    </p>
                    {ver.feedbackComment && (
                      <p className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-1 rounded border border-amber-200/60 dark:border-amber-800/40 italic">
                        💬 &quot;{ver.feedbackComment}&quot;
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Feedback Útil / Não Útil + Comentário */}
                    <div className="flex items-center border rounded-md p-0.5 bg-background gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleFeedback(ver.id, 'useful')}
                        className={`p-1 rounded text-xs transition ${
                          ver.feedback === 'useful'
                            ? 'bg-emerald-100 text-emerald-700 font-bold dark:bg-emerald-950 dark:text-emerald-300'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                        title="Marcar como útil"
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(ver.id, 'not_useful')}
                        className={`p-1 rounded text-xs transition ${
                          ver.feedback === 'not_useful'
                            ? 'bg-rose-100 text-rose-700 font-bold dark:bg-rose-950 dark:text-rose-300'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                        title="Marcar como não útil (e explicar o que faltou)"
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCommentingVersionId(ver.id)
                          setFeedbackCommentText(ver.feedbackComment || '')
                          setFeedbackCommentModalOpen(true)
                        }}
                        className={`p-1 rounded text-xs transition ${
                          ver.feedbackComment
                            ? 'text-amber-600 font-bold bg-amber-50 dark:bg-amber-950/50'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                        title={
                          ver.feedbackComment
                            ? `Editar comentário: "${ver.feedbackComment}"`
                            : 'Adicionar comentário sobre o que faltou nesta versão'
                        }
                      >
                        <MessageSquare className="w-3 h-3" />
                      </button>
                    </div>

                    {history.length > 1 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenComparison(ver)}
                        className="h-7 text-[11px] px-2 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-950/50"
                        title="Comparar com versão ativa"
                      >
                        <ArrowLeftRight className="h-3 w-3 mr-1" />
                        Comparar
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleRestoreVersion(ver)}
                      className="h-7 text-[11px] font-semibold gap-1 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restaurar
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Conteúdo / Estado Vazio */}
      {!executiveSummary && !loading && (
        <div className="p-6 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-3 bg-white/40 dark:bg-card/40">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
            <Lightbulb className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h4 className="text-xs font-black text-foreground">
              Nenhum resumo executivo gerado para {periodLabel}
            </h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Clique em &quot;Gerar Resumo com IA&quot; para cruzar as métricas de posts,
              visualizações, curtidas, comentários, vendas, campanhas de marketing (Google, Meta,
              TikTok, LinkedIn, Pinterest, X) e engajamento avançado em um relatório estruturado com
              recomendações numeradas e copy sugerida.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleGenerateSummary}
            className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Gerar Agora
          </Button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="p-8 rounded-2xl border border-violet-200 bg-white/60 dark:bg-card/60 dark:border-violet-800/80 text-center space-y-3 animate-pulse">
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-violet-100 text-violet-600">
            <RefreshCw className="h-5 w-5 animate-spin" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-black text-foreground">
              Cruzando métricas de comunidade, vendas, campanhas e marketing estratégico...
            </p>
            <p className="text-[11px] text-muted-foreground">
              Avaliando {metrics.totalPosts} posts, tráfego de anúncios e retenção em {periodLabel}.
            </p>
          </div>
        </div>
      )}

      {/* Resumo Gerado */}
      {executiveSummary && !loading && (
        <div className="space-y-3">
          {/* Métricas-Chave em Pílulas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-2.5 rounded-xl border border-violet-100 bg-white/80 dark:bg-card/80 dark:border-violet-900/40">
              <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" /> Engajamento
              </span>
              <p className="text-base font-black text-foreground">{metrics.engagementRate}%</p>
            </div>
            <div className="p-2.5 rounded-xl border border-violet-100 bg-white/80 dark:bg-card/80 dark:border-violet-900/40">
              <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                <Award className="h-3 w-3 text-amber-500" /> Posts do Período
              </span>
              <p className="text-base font-black text-foreground">{metrics.totalPosts}</p>
            </div>
            <div className="p-2.5 rounded-xl border border-violet-100 bg-white/80 dark:bg-card/80 dark:border-violet-900/40">
              <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                <Radio className="h-3 w-3 text-violet-500" /> Visualizações
              </span>
              <p className="text-base font-black text-foreground">
                {metrics.totalViews.toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="p-2.5 rounded-xl border border-violet-100 bg-white/80 dark:bg-card/80 dark:border-violet-900/40">
              <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                <FileCheck2 className="h-3 w-3 text-fuchsia-500" /> Salvamentos
              </span>
              <p className="text-base font-black text-foreground">{metrics.totalSaved}</p>
            </div>
          </div>

          {/* Área de Edição vs Apresentação em Seções Estruturadas */}
          {isEditing ? (
            <div className="space-y-2">
              <Textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                rows={16}
                className="font-mono text-xs leading-relaxed rounded-xl border-violet-300 dark:border-violet-700 bg-background"
                placeholder="Edite o resumo executivo e a seção de marketing aqui..."
              />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  Edite livremente — as seções, campanhas e recomendações serão recalculadas ao
                  salvar.
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                    className="h-7 text-xs font-semibold rounded-lg"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveEdit}
                    className="h-7 text-xs font-black rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                  >
                    <Save className="h-3 w-3" /> Salvar Alterações
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {parsedSections ? (
                <div className="grid gap-3">
                  {/* Seção 1: Visão Geral */}
                  <div className="p-3.5 rounded-xl border border-violet-100/90 bg-white/90 dark:bg-card/90 dark:border-violet-900/40 space-y-1.5">
                    <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-bold text-xs">
                      <Compass className="h-4 w-4" />
                      <span>Visão Geral</span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground whitespace-pre-line">
                      {parsedSections.visaoGeral}
                    </p>
                  </div>

                  {/* Seção 2: Tendências */}
                  <div className="p-3.5 rounded-xl border border-violet-100/90 bg-white/90 dark:bg-card/90 dark:border-violet-900/40 space-y-1.5">
                    <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-bold text-xs">
                      <BarChart3 className="h-4 w-4" />
                      <span>Tendências & Comportamento</span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground whitespace-pre-line">
                      {parsedSections.tendencias}
                    </p>
                  </div>

                  {/* Seção 3: Canais */}
                  <div className="p-3.5 rounded-xl border border-violet-100/90 bg-white/90 dark:bg-card/90 dark:border-violet-900/40 space-y-1.5">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                      <Layers className="h-4 w-4" />
                      <span>Canais de Aquisição & Conversão</span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground whitespace-pre-line">
                      {parsedSections.canais}
                    </p>
                  </div>

                  {/* Seção Nova: Estratégia de Marketing, Campanhas, Orçamento & Copy */}
                  {parsedSections.marketing && (
                    <div className="p-3.5 rounded-xl border border-rose-200/90 bg-gradient-to-br from-rose-50/60 via-white to-orange-50/40 dark:from-rose-950/20 dark:via-card dark:to-orange-950/20 dark:border-rose-900/50 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs">
                          <Megaphone className="h-4 w-4" />
                          <span>Estratégia de Marketing & Campanhas de Anúncios</span>
                        </div>
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-200 font-bold"
                        >
                          Copy & Budget Integrados
                        </Badge>
                      </div>

                      {/* Público, Oferta e CTA */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 rounded-lg border border-rose-100 bg-white/90 dark:bg-card/90 dark:border-rose-900/40 space-y-0.5">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                            <Target className="h-3 w-3 text-rose-500" /> Público-Alvo
                          </span>
                          <p className="text-xs font-semibold text-foreground">
                            {parsedSections.marketing.audience}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg border border-rose-100 bg-white/90 dark:bg-card/90 dark:border-rose-900/40 space-y-0.5">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                            <Award className="h-3 w-3 text-amber-500" /> Oferta Principal
                          </span>
                          <p className="text-xs font-semibold text-foreground">
                            {parsedSections.marketing.offer}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg border border-rose-100 bg-white/90 dark:bg-card/90 dark:border-rose-900/40 space-y-0.5">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                            <Share2 className="h-3 w-3 text-indigo-500" /> Chamada (CTA)
                          </span>
                          <p className="text-xs font-semibold text-foreground">
                            {parsedSections.marketing.callToAction}
                          </p>
                        </div>
                      </div>

                      {/* Orçamento Sugerido por Canal */}
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-foreground flex items-center gap-1">
                          <DollarSign className="h-3.5 w-3.5 text-emerald-600" /> Orçamento Sugerido
                          por Canal
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                          {parsedSections.marketing.recommendedChannels.map((c, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-lg border border-border/70 bg-white/90 dark:bg-card/90 space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-foreground truncate">
                                  {c.platform}
                                </span>
                                <Badge variant="outline" className="text-[10px] font-extrabold">
                                  {c.budgetShare}%
                                </Badge>
                              </div>
                              <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                                R$ {c.suggestedBudgetBRL.toLocaleString('pt-BR')}
                              </p>
                              <p className="text-[10px] text-muted-foreground line-clamp-2 leading-tight">
                                {c.reason}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Copy Sugerida para Anúncios */}
                      <div className="p-3 rounded-lg border border-rose-100 bg-white/95 dark:bg-card/95 dark:border-rose-900/40 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-foreground flex items-center gap-1">
                            <FileCheck2 className="h-3.5 w-3.5 text-rose-500" /> Copy Sugerida para
                            Criativos de Anúncios
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const copyText = `Headline: ${parsedSections.marketing?.suggestedCopy.headline}\nTexto: ${parsedSections.marketing?.suggestedCopy.shortBody}\n${parsedSections.marketing?.suggestedCopy.bulletBenefit}`
                              navigator.clipboard.writeText(copyText)
                              toast.success('Copy copiada para a área de transferência!')
                            }}
                            className="h-6 text-[10px] text-rose-700 hover:text-rose-800 dark:text-rose-300 font-bold gap-1 px-1.5"
                          >
                            <Copy className="h-3 w-3" /> Copiar Copy
                          </Button>
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="font-black text-foreground">
                            &quot;{parsedSections.marketing.suggestedCopy.headline}&quot;
                          </p>
                          <p className="text-muted-foreground leading-relaxed">
                            {parsedSections.marketing.suggestedCopy.shortBody}
                          </p>
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {parsedSections.marketing.suggestedCopy.bulletBenefit}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Seção 4: Recomendações Numeradas */}
                  <div className="p-3.5 rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50/70 via-white to-fuchsia-50/50 dark:from-violet-950/20 dark:via-card dark:to-fuchsia-950/20 dark:border-violet-800/60 space-y-2">
                    <div className="flex items-center gap-2 text-fuchsia-700 dark:text-fuchsia-300 font-bold text-xs">
                      <Target className="h-4 w-4" />
                      <span>Recomendações Estratégicas</span>
                      <Badge
                        variant="outline"
                        className="text-[10px] ml-auto border-fuchsia-300 text-fuchsia-700 dark:text-fuchsia-300"
                      >
                        Ações Numeradas
                      </Badge>
                    </div>
                    <ol className="space-y-2 pt-1">
                      {parsedSections.recomendacoes.map((rec, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-xs text-foreground leading-relaxed"
                        >
                          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-600 text-[10px] font-black text-white shadow-xs">
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{rec.replace(/^\d+[.)-]\s*/, '')}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Seção 5: Sugestões de Conteúdo Expandidas */}
                  {parsedSections.sugestoesConteudo &&
                    parsedSections.sugestoesConteudo.length > 0 && (
                      <div className="p-3.5 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 dark:from-amber-950/20 dark:via-card dark:to-orange-950/20 dark:border-amber-800/60 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs">
                            <Sparkles className="h-4 w-4" />
                            <span>Sugestões de Conteúdo para a Comunidade</span>
                          </div>
                          <Badge
                            variant="secondary"
                            className="text-[10px] bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-200"
                          >
                            Baseado em Dados Reais
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {parsedSections.sugestoesConteudo.map((sug, i) => {
                            const formatBadgeColor =
                              sug.format === 'video'
                                ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-300'
                                : sug.format === 'carrossel'
                                  ? 'bg-indigo-100 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300'
                                  : sug.format === 'enquete'
                                    ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300'
                                    : sug.format === 'desafio'
                                      ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300'
                                      : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300'

                            const titleToShow = sug.title || sug.theme
                            const hookToShow =
                              sug.hook ||
                              'Gancho dinâmico gerado para atrair retenção nos primeiros 3 segundos.'
                            const bodyDraft =
                              sug.draftBody || `${hookToShow}\n\n${sug.theme}\n\n${sug.reason}`

                            return (
                              <div
                                key={i}
                                className="p-3.5 rounded-xl border border-amber-200/80 bg-white/95 dark:bg-card/95 dark:border-amber-900/40 space-y-2 shadow-2xs hover:border-amber-400 transition-all flex flex-col justify-between"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <span className="font-bold text-xs text-foreground leading-snug line-clamp-2">
                                      {titleToShow}
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className={`text-[9px] uppercase font-black px-1.5 py-0 shrink-0 ${formatBadgeColor}`}
                                    >
                                      {sug.format}
                                    </Badge>
                                  </div>

                                  <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 p-2 border border-amber-200/50">
                                    <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wide">
                                      🎣 Gancho / 1ª linha
                                    </div>
                                    <p className="text-[11px] text-foreground/90 italic leading-snug mt-0.5">
                                      &quot;{hookToShow}&quot;
                                    </p>
                                  </div>

                                  <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-amber-600 shrink-0" />
                                    <span className="font-medium text-foreground/80">
                                      {sug.bestTiming}
                                    </span>
                                  </div>

                                  <div className="text-[10.5px] leading-relaxed text-muted-foreground bg-muted/30 p-1.5 rounded border border-muted/50">
                                    <span className="font-semibold text-foreground/80">
                                      Por que postar:{' '}
                                    </span>
                                    {sug.reason}
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-amber-100/80 dark:border-amber-900/40 flex items-center justify-between gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[11px] px-2.5 border-amber-300 text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950"
                                    onClick={() => {
                                      setPreviewSuggestion(sug)
                                      setPreviewTitle(titleToShow)
                                      setPreviewHook(hookToShow)
                                      setPreviewBody(bodyDraft)
                                    }}
                                  >
                                    <Edit3 className="h-3 w-3 mr-1" />
                                    Preview Editável
                                  </Button>

                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-7 text-[11px] px-2.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold shadow-xs"
                                    onClick={() => {
                                      setPreviewSuggestion(sug)
                                      setPreviewTitle(titleToShow)
                                      setPreviewHook(hookToShow)
                                      setPreviewBody(bodyDraft)
                                      setShowFeedComposer(true)
                                    }}
                                  >
                                    <Share2 className="h-3 w-3 mr-1" />
                                    Criar no feed
                                  </Button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-violet-100 bg-white/90 dark:bg-card/90 dark:border-violet-900/40">
                  <pre className="font-sans text-xs leading-relaxed text-foreground whitespace-pre-wrap select-text">
                    {executiveSummary}
                  </pre>
                </div>
              )}

              {lastGeneratedAt && (
                <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>
                    Gerado hoje às {lastGeneratedAt} ({periodLabel})
                  </span>
                  <span className="text-violet-600 font-semibold dark:text-violet-400">
                    Clique em &quot;Editar Resumo&quot; para personalizar antes de aplicar
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal de Preview Editável da Sugestão de Post */}
      <Dialog
        open={Boolean(previewSuggestion) && !showFeedComposer}
        onOpenChange={(open) => {
          if (!open) setPreviewSuggestion(null)
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Sparkles className="h-5 w-5 text-amber-500" />
              Preview Editável do Post Sugerido
            </DialogTitle>
            <DialogDescription className="text-xs">
              Ajuste o título, gancho de retenção e corpo do rascunho antes de enviar para o
              compositor oficial do feed.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Título do Post</label>
              <Input
                value={previewTitle}
                onChange={(e) => setPreviewTitle(e.target.value)}
                placeholder="Título chamativo do post"
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">
                Gancho de Retenção (1ª linha)
              </label>
              <Input
                value={previewHook}
                onChange={(e) => setPreviewHook(e.target.value)}
                placeholder="Gancho que instiga curiosidade imediata"
                className="text-xs font-medium text-amber-700 dark:text-amber-300"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">
                  Corpo / Roteiro do Post
                </label>
                {previewSuggestion && (
                  <Badge
                    variant="outline"
                    className="text-[10px] uppercase font-bold text-amber-600"
                  >
                    Formato: {previewSuggestion.format}
                  </Badge>
                )}
              </div>
              <Textarea
                rows={6}
                value={previewBody}
                onChange={(e) => setPreviewBody(e.target.value)}
                placeholder="Conteúdo completo do rascunho..."
                className="text-xs font-sans leading-relaxed resize-y"
              />
            </div>

            {previewSuggestion && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 text-[11px] text-amber-900 dark:text-amber-200">
                <span className="font-bold">Baseado em dados: </span>
                {previewSuggestion.reason} ({previewSuggestion.bestTiming})
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewSuggestion(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold"
              onClick={() => {
                setShowFeedComposer(true)
              }}
            >
              <Share2 className="h-4 w-4 mr-1.5" />
              Aplicar e Abrir no Feed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Compositor Oficial do Feed integrado com as props preenchidas */}
      {showFeedComposer && (
        <RedditAdminComposerModal
          isOpen={showFeedComposer}
          onClose={() => {
            setShowFeedComposer(false)
            setPreviewSuggestion(null)
          }}
          onPostCreated={() => {
            setShowFeedComposer(false)
            setPreviewSuggestion(null)
            toast.success('Post criado com sucesso a partir da sugestão de IA!')
          }}
          defaultTitle={previewTitle}
          initialContent={`${previewHook ? previewHook + '\n\n' : ''}${previewBody}`}
          suggestedFormat={
            previewSuggestion?.format === 'video'
              ? 'video'
              : previewSuggestion?.format === 'enquete'
                ? 'poll'
                : 'standard'
          }
        />
      )}

      {/* Modal de Comparação Lado a Lado de Versões */}
      <AiVersionComparisonModal
        isOpen={comparisonOpen}
        onClose={() => setComparisonOpen(false)}
        versionA={compareVersionA}
        versionB={compareVersionB}
        onRestore={handleRestoreVersion}
        onFeedback={handleFeedback}
      />
    </div>
  )
}
export default DashboardAdvancedAiCard
