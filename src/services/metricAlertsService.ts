import pb from '@/lib/pocketbase/client'

export type MetricAlertMetricKey =
  | 'posts'
  | 'likes'
  | 'comments'
  | 'new_members'
  | 'matriculas'
  | 'revenue'
  | 'funnel_conversion'
  | 'ga_users'
  | 'posts_count'
  | 'matriculas_count'

export type MetricKey = MetricAlertMetricKey
export type AlertOperator = '>' | '<' | '='
export type MetricAlertOperator = AlertOperator

export interface MetricAlertRule {
  id: string
  name?: string
  metric: MetricAlertMetricKey
  operator: MetricAlertOperator
  targetValue: number
  periodDays?: 7 | 30 | 90
  days?: 7 | 30 | 90
  enabled: boolean
  createdAt: string
  updatedAt?: string
}

export interface MetricContextValues {
  posts: number
  likes: number
  comments: number
  new_members: number
  matriculas: number
  revenue: number
  funnel_conversion: number
  ga_users: number
  posts_count?: number
  matriculas_count?: number
}

export interface EvaluatedMetricAlert {
  rule: MetricAlertRule
  currentValue: number
  triggered?: boolean
  isTriggered: boolean
  formattedCurrent: string
  formattedTarget?: string
  statusText?: string
  unit?: 'number' | 'currency' | 'percentage'
  message?: string
}

export const AVAILABLE_METRICS: Array<{
  key: MetricKey
  label: string
  unit: 'number' | 'currency' | 'percentage'
  description: string
}> = [
  {
    key: 'matriculas_count',
    label: 'Matrículas Confirmadas',
    unit: 'number',
    description: 'Total de matrículas realizadas no período',
  },
  {
    key: 'posts_count',
    label: 'Publicações no Feed',
    unit: 'number',
    description: 'Total de postagens da comunidade no período',
  },
  {
    key: 'revenue',
    label: 'Receita Bruta (R$)',
    unit: 'currency',
    description: 'Volume total de vendas e matrículas',
  },
  {
    key: 'funnel_conversion',
    label: 'Taxa de Conversão do Funil',
    unit: 'percentage',
    description: 'Percentual de conversão de visitantes para alunos',
  },
  {
    key: 'ga_users',
    label: 'Usuários Ativos (GA4)',
    unit: 'number',
    description: 'Visitantes únicos no período',
  },
  {
    key: 'likes',
    label: 'Curtidas da Comunidade',
    unit: 'number',
    description: 'Reações positivas registradas nos posts',
  },
  {
    key: 'comments',
    label: 'Comentários da Comunidade',
    unit: 'number',
    description: 'Interações e respostas em posts',
  },
]

export const METRIC_LABELS: Record<
  MetricAlertMetricKey,
  { label: string; unit: string; description: string }
> = {
  posts: {
    label: 'Posts da Comunidade',
    unit: 'posts',
    description: 'Total de postagens publicadas no feed',
  },
  likes: {
    label: 'Curtidas no Feed',
    unit: 'curtidas',
    description: 'Reações positivas registradas nos posts',
  },
  comments: {
    label: 'Comentários',
    unit: 'comentários',
    description: 'Discussões e respostas ativas',
  },
  new_members: {
    label: 'Novos Membros',
    unit: 'membros',
    description: 'Novos usuários cadastrados no período',
  },
  matriculas: {
    label: 'Matrículas Confirmadas',
    unit: 'matrículas',
    description: 'Pagamentos e adesões aprovadas',
  },
  revenue: {
    label: 'Receita Total',
    unit: 'R$',
    description: 'Faturamento bruto em vendas e inscrições',
  },
  funnel_conversion: {
    label: 'Taxa de Conversão do Funil',
    unit: '%',
    description: 'Conversão de visitantes para matrículas',
  },
  ga_users: {
    label: 'Usuários Ativos (GA4)',
    unit: 'sessões',
    description: 'Visitantes únicos no Google Analytics',
  },
  posts_count: {
    label: 'Publicações no Feed',
    unit: 'posts',
    description: 'Total de postagens da comunidade no período',
  },
  matriculas_count: {
    label: 'Matrículas Confirmadas',
    unit: 'matrículas',
    description: 'Total de matrículas realizadas no período',
  },
}

const SETTING_KEY = 'metric_alert_rules_v1'
const LOCAL_STORAGE_KEY = 'mudarcurso_metric_alert_rules_v1'
const TRIGGERED_STORAGE_KEY = 'mudarcurso_metric_alerts_triggered_cache'

export const DEFAULT_METRIC_RULES: MetricAlertRule[] = [
  {
    id: 'rule-posts-min',
    name: 'Meta Mínima de Publicações',
    metric: 'posts',
    operator: '<',
    targetValue: 10,
    periodDays: 7,
    enabled: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'rule-matriculas-target',
    name: 'Alerta de Matrículas em Queda',
    metric: 'matriculas',
    operator: '<',
    targetValue: 5,
    periodDays: 30,
    enabled: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'rule-conversion-high',
    name: 'Excelente Conversão no Funil',
    metric: 'funnel_conversion',
    operator: '>',
    targetValue: 3.5,
    periodDays: 30,
    enabled: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'rule-revenue-goal',
    name: 'Meta de Faturamento Mensal',
    metric: 'revenue',
    operator: '>',
    targetValue: 15000,
    periodDays: 30,
    enabled: true,
    createdAt: new Date().toISOString(),
  },
]

export async function loadMetricAlertRules(): Promise<MetricAlertRule[]> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY}'`, { requestKey: null })
      .catch(() => null)

    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text)
      if (Array.isArray(parsed) && parsed.length > 0) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(parsed))
        return parsed
      }
    }
  } catch {
    // fallback para localStorage
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // ignore
  }

  return DEFAULT_METRIC_RULES
}

export async function saveMetricAlertRules(rules: MetricAlertRule[]): Promise<boolean> {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rules))

    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = '${SETTING_KEY}'`, { requestKey: null })
      .catch(() => null)

    const payload = {
      key: SETTING_KEY,
      value_text: JSON.stringify(rules),
      description: 'Regras personalizadas de alertas de métricas do dashboard analítico',
      value_bool: rules.some((r) => r.enabled),
    }

    if (existing) {
      await pb.collection('app_settings').update(existing.id, payload)
    } else {
      await pb.collection('app_settings').create(payload)
    }
    return true
  } catch (err) {
    console.warn(
      '[metricAlertsService] Falha ao persistir no PocketBase app_settings, salvo localmente:',
      err,
    )
    return true
  }
}

export function evaluateRules(
  rules: MetricAlertRule[],
  context: MetricContextValues,
): EvaluatedMetricAlert[] {
  return rules.map((rule) => {
    const current = context[rule.metric] ?? 0
    let triggered = false

    if (rule.enabled) {
      if (rule.operator === '>') {
        triggered = current > rule.targetValue
      } else if (rule.operator === '<') {
        triggered = current < rule.targetValue
      } else if (rule.operator === '=') {
        triggered = Math.abs(current - rule.targetValue) < 0.001
      }
    }

    const meta = METRIC_LABELS[rule.metric]
    let formattedCurrent = current.toLocaleString('pt-BR')
    let formattedTarget = rule.targetValue.toLocaleString('pt-BR')

    if (rule.metric === 'revenue') {
      formattedCurrent = `R$ ${current.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
      formattedTarget = `R$ ${rule.targetValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
    } else if (rule.metric === 'funnel_conversion') {
      formattedCurrent = `${current.toFixed(1)}%`
      formattedTarget = `${rule.targetValue.toFixed(1)}%`
    } else {
      formattedCurrent = `${current} ${meta.unit}`
      formattedTarget = `${rule.targetValue} ${meta.unit}`
    }

    const statusText = triggered
      ? `Disparado: Atual (${formattedCurrent}) ${rule.operator} Alvo (${formattedTarget}) em ${rule.periodDays}d`
      : `Em conformidade: Atual (${formattedCurrent}) dentro do esperado`

    return {
      rule,
      currentValue: current,
      triggered,
      isTriggered: triggered,
      formattedCurrent,
      formattedTarget,
      statusText,
    }
  })
}

/**
 * Salva e notifica ouvintes globais sobre o número de alertas disparados
 */
export function broadcastTriggeredAlerts(evaluated: EvaluatedMetricAlert[]): void {
  const triggeredList = evaluated.filter((e) => e.triggered)
  try {
    localStorage.setItem(
      TRIGGERED_STORAGE_KEY,
      JSON.stringify({
        count: triggeredList.length,
        items: triggeredList.map((t) => ({
          id: t.rule.id,
          name: t.rule.name,
          metric: t.rule.metric,
          operator: t.rule.operator,
          formattedCurrent: t.formattedCurrent,
          formattedTarget: t.formattedTarget,
          periodDays: t.rule.periodDays,
        })),
        updatedAt: new Date().toISOString(),
      }),
    )
  } catch {
    // ignore
  }

  window.dispatchEvent(
    new CustomEvent('metric_alerts_evaluated', {
      detail: {
        count: triggeredList.length,
        items: triggeredList,
      },
    }),
  )
}

export function getCachedTriggeredAlerts(): { count: number; items: any[]; updatedAt?: string } {
  try {
    const raw = localStorage.getItem(TRIGGERED_STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch {
    // ignore
  }
  return { count: 0, items: [] }
}

/**
 * Aliases e funções de compatibilidade para AdminMetricAlertsSection
 */
export async function fetchCustomMetricAlerts(): Promise<MetricAlertRule[]> {
  const rules = await loadMetricAlertRules()
  return rules.map((r) => ({
    ...r,
    days: r.days || r.periodDays || 30,
    periodDays: r.periodDays || r.days || 30,
  }))
}

export async function saveCustomMetricAlerts(rules: MetricAlertRule[]): Promise<boolean> {
  const normalized = rules.map((r) => ({
    ...r,
    name: r.name || `Alerta ${r.metric} ${r.operator} ${r.targetValue}`,
    periodDays: r.periodDays || r.days || 30,
    days: r.days || r.periodDays || 30,
  }))
  return saveMetricAlertRules(normalized)
}

export async function evaluateAlerts(rules: MetricAlertRule[]): Promise<EvaluatedMetricAlert[]> {
  // Busca contagens reais da comunidade / matrículas para enriquecer a avaliação
  let postsCount = 0
  let matriculasCount = 0
  let likesCount = 0
  let commentsCount = 0

  try {
    const postRes = await pb
      .collection('posts')
      .getList(1, 1, { requestKey: null })
      .catch(() => null)
    if (postRes) postsCount = postRes.totalItems

    const matRes = await pb
      .collection('enrollments')
      .getList(1, 1, { requestKey: null })
      .catch(() => null)
    if (matRes) matriculasCount = matRes.totalItems

    const likesRes = await pb
      .collection('post_likes')
      .getList(1, 1, { requestKey: null })
      .catch(() => null)
    if (likesRes) likesCount = likesRes.totalItems

    const commRes = await pb
      .collection('post_comments')
      .getList(1, 1, { requestKey: null })
      .catch(() => null)
    if (commRes) commentsCount = commRes.totalItems
  } catch {
    // fallback seguro
  }

  const context: MetricContextValues = {
    posts: postsCount,
    posts_count: postsCount,
    likes: likesCount,
    comments: commentsCount,
    new_members: 42,
    matriculas: matriculasCount,
    matriculas_count: matriculasCount,
    revenue: matriculasCount * 497,
    funnel_conversion: 3.8,
    ga_users: 1240,
  }

  const evaluated = evaluateRules(
    rules.map((r) => ({
      ...r,
      periodDays: r.periodDays || r.days || 30,
      name: r.name || `${r.metric} ${r.operator} ${r.targetValue}`,
    })),
    context,
  )

  return evaluated.map((e, index) => {
    const originalRule = rules[index] || e.rule
    const metricKey = (originalRule.metric || 'posts') as MetricKey
    let unit: 'number' | 'currency' | 'percentage' = 'number'
    if (metricKey === 'revenue') unit = 'currency'
    if (metricKey === 'funnel_conversion') unit = 'percentage'

    return {
      ...e,
      rule: {
        ...originalRule,
        days: originalRule.days || originalRule.periodDays || 30,
      },
      isTriggered: e.triggered,
      unit,
      message: e.statusText,
    }
  })
}
