/**
 * Serviço de Lead Scoring no Funil do Portal Comunidade MudarCurso.
 * Calcula score 0–100 por lead a partir de sinais reais do banco:
 * - Origem de campanha paga: +20 (google_ads, meta, instagram, fb, ads)
 * - Abriu o portal / page view registrado: +10
 * - Leu post até o fim (read_complete): +15
 * - Clicou em produto (product_click): +20
 * - Abriu checkout (checkout_open): +25
 * - Fez quiz vocacional (career_quiz_results): +15
 * - Cadastrou empresa/parceria (company_registrations B2B): +20
 *
 * Faixas de Scoring:
 * - Frio: 0 – 39
 * - Morno: 40 – 69
 * - Quente: 70 – 89
 * - Muito Quente / Pronto: 90 – 100
 *
 * Notificação in-app (coleção notifications) ao admin_master quando chega a Muito Quente.
 */
import pb from '@/lib/pocketbase/client'

export type LeadScoreTier = 'Frio' | 'Morno' | 'Quente' | 'Muito Quente'

export interface LeadScoreResult {
  score: number
  tier: LeadScoreTier
  breakdown: Array<{ signal: string; points: number }>
}

export interface LeadScoringPipelineSummary {
  frioCount: number
  mornoCount: number
  quenteCount: number
  muitoQuenteCount: number
  totalCount: number
  topLead: {
    id: string
    name: string
    score: number
    tier: LeadScoreTier
    channelLabel: string
  } | null
}

/**
 * Classifica a faixa a partir do valor numérico
 */
export function getScoreTier(score: number): LeadScoreTier {
  if (score >= 90) return 'Muito Quente'
  if (score >= 70) return 'Quente'
  if (score >= 40) return 'Morno'
  return 'Frio'
}

/**
 * Retorna cores de Tailwind e badges para cada faixa
 */
export function getScoreTierBadgeStyle(tier: LeadScoreTier): {
  badgeClass: string
  dotClass: string
  textClass: string
} {
  switch (tier) {
    case 'Muito Quente':
      return {
        badgeClass:
          'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800 font-black',
        dotClass: 'bg-rose-600 animate-pulse',
        textClass: 'text-rose-600 dark:text-rose-400',
      }
    case 'Quente':
      return {
        badgeClass:
          'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/80 dark:text-orange-300 dark:border-orange-800 font-bold',
        dotClass: 'bg-orange-500',
        textClass: 'text-orange-600 dark:text-orange-400',
      }
    case 'Morno':
      return {
        badgeClass:
          'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800 font-bold',
        dotClass: 'bg-amber-500',
        textClass: 'text-amber-600 dark:text-amber-400',
      }
    case 'Frio':
    default:
      return {
        badgeClass:
          'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 font-medium',
        dotClass: 'bg-slate-400',
        textClass: 'text-slate-600 dark:text-slate-400',
      }
  }
}

/**
 * Calcula o score de um lead a partir dos sinais conhecidos
 */
export function computeLeadScore(signals: {
  source?: string
  isB2B?: boolean
  hasPageView?: boolean
  hasReadComplete?: boolean
  hasProductClick?: boolean
  hasCheckoutOpen?: boolean
  hasVocationalQuiz?: boolean
}): LeadScoreResult {
  let score = 10 // Ponto de partida por cadastro confirmado
  const breakdown: Array<{ signal: string; points: number }> = [
    { signal: 'Cadastro inicial realizado', points: 10 },
  ]

  const src = (signals.source || '').toLowerCase()
  if (
    src.includes('google') ||
    src.includes('meta') ||
    src.includes('instagram') ||
    src.includes('fb') ||
    src.includes('ads') ||
    src.includes('cpc')
  ) {
    score += 20
    breakdown.push({ signal: 'Campanha de tráfego pago (Google/Meta)', points: 20 })
  } else if (src.includes('whatsapp') || src.includes('zap')) {
    score += 15
    breakdown.push({ signal: 'Canal WhatsApp direto', points: 15 })
  } else if (src.includes('linkedin') || src.includes('youtube')) {
    score += 10
    breakdown.push({ signal: 'Canal institucional qualificado', points: 10 })
  }

  if (signals.hasPageView) {
    score += 10
    breakdown.push({ signal: 'Visualizou artigos no portal', points: 10 })
  }

  if (signals.hasReadComplete) {
    score += 15
    breakdown.push({ signal: 'Leu conteúdo até o final (read_complete)', points: 15 })
  }

  if (signals.hasProductClick) {
    score += 20
    breakdown.push({ signal: 'Clicou em bloco de produto/oferta', points: 20 })
  }

  if (signals.hasCheckoutOpen) {
    score += 25
    breakdown.push({ signal: 'Abriu modal de checkout', points: 25 })
  }

  if (signals.hasVocationalQuiz) {
    score += 15
    breakdown.push({ signal: 'Realizou quiz vocacional de carreiras', points: 15 })
  }

  if (signals.isB2B) {
    score += 20
    breakdown.push({ signal: 'Cadastro corporativo B2B / Parcerias', points: 20 })
  }

  if (score > 100) score = 100
  const tier = getScoreTier(score)

  return { score, tier, breakdown }
}

/**
 * Notifica o admin_master in-app quando um lead atinge a faixa "Muito Quente"
 */
export async function notifyAdminMasterHotLead(lead: {
  id: string
  name: string
  score: number
  phone?: string
  source?: string
}): Promise<boolean> {
  try {
    // 1. Localizar usuário admin_master
    const admins = await pb.collection('users').getList(1, 5, {
      filter: 'role = "admin_master"',
      requestKey: null,
    })
    if (admins.items.length === 0) return false

    for (const admin of admins.items) {
      await pb.collection('notifications').create({
        user: admin.id,
        title: `🔥 Lead Muito Quente: ${lead.name} (${lead.score} pts)`,
        body: `O lead "${lead.name}" (${lead.source || 'Landing'}) atingiu score ${lead.score}/100 e está pronto para contato comercial.`,
        read: false,
      })
    }
    return true
  } catch (err) {
    console.warn('[leadScoringService] Falha ao notificar admin_master:', err)
    return false
  }
}

/**
 * Recalcula e persiste o score de um lead específico no banco
 */
export async function updateLeadScoreRecord(
  collection: 'creative_leads' | 'company_registrations',
  leadId: string,
  newScore: number,
  newTier: LeadScoreTier,
): Promise<void> {
  try {
    const updatedRec = await pb.collection(collection).update(leadId, {
      score: newScore,
      score_tier: newTier,
    })

    // Disparar sincronização automática com CRM externo se qualificado ou criado
    try {
      const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
      if (baseUrl) {
        const isQualified = newScore >= 70
        await fetch(`${baseUrl}/backend/v1/crm/dispatch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event_type: isQualified ? 'lead_qualificado' : 'lead_novo',
            payload: {
              id: leadId,
              nome: (updatedRec as any).nome || '',
              email: (updatedRec as any).email || '',
              whatsapp: (updatedRec as any).whatsapp || '',
              score: newScore,
              score_tier: newTier,
              curso_interesse: (updatedRec as any).material_interesse || '',
              origem: (updatedRec as any).origem || '',
              utm_source: (updatedRec as any).utm_source || '',
              utm_medium: (updatedRec as any).utm_medium || '',
              utm_campaign: (updatedRec as any).utm_campaign || '',
            },
          }),
        }).catch((e) => console.warn('[leadScoringService] Aviso CRM dispatch:', e))
      }
    } catch {
      /* intentionally ignored */
    }
  } catch (err) {
    console.warn(`[leadScoringService] Erro ao persistir score em ${collection}:`, err)
  }
}
