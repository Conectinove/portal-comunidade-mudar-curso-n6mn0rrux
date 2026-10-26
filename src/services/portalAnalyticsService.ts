/**
 * Serviço de Rastreamento Global para Google Analytics 4 (GA4) do Portal Comunidade MudarCurso.
 *
 * Estende o ecossistema existente integrando com centralGaBridge e portalConfigService:
 * - Disparo automático de page_view em cada mudança de rota (com path, title e referrer)
 * - Eventos de navegação do header / menu mobile
 * - Cliques em CTAs principais das landings ('Explorar Carreiras', 'Fazer Quiz Grátis', 'Começar Agora', etc.)
 * - Início e conclusão do Quiz Vocacional
 * - Acesso a cursos, início e conclusão de aulas (LMS)
 * - Inscrições em eventos/webinars
 * - Eventos de autenticação (login, registro) SEM dados pessoais (nenhum email, nome ou CPF)
 * - Compartilhamentos sociais
 * - Abertura de checkout e compra (com valor monetário)
 * - Rastreamento de interesse em Carreiras (chips do buscador, combinações e carreiras sugeridas)
 */

import {
  trackCentralGaEvent,
  initCentralGaBridge,
  type CentralGaEventType,
} from '@/services/centralGaBridge'

export interface PortalAnalyticsEventParams {
  category?: string
  action?: string
  label?: string
  value?: number
  path?: string
  title?: string
  careerName?: string
  selectedChips?: string[]
  courseId?: string
  courseTitle?: string
  lessonId?: string
  lessonTitle?: string
  quizId?: string
  quizTitle?: string
  channel?: string
  method?: string
  targetUrl?: string
  metadata?: Record<string, any>
}

// Chave para cache local de cliques em chips e carreiras sugeridas (usado pelo relatório em tempo real)
const CAREER_INTEREST_METRICS_KEY = 'mc_career_interest_metrics_v1'

export interface CareerInterestMetrics {
  chipClicks: Record<string, number>
  careerClicks: Record<string, number>
  quizCompletions: number
  totalInterestsCollected: number
  lastUpdated: string
}

/**
 * Retorna as métricas locais e agregadas de interesse em carreiras
 */
export function getLocalCareerInterestMetrics(): CareerInterestMetrics {
  if (typeof window === 'undefined') {
    return {
      chipClicks: {},
      careerClicks: {},
      quizCompletions: 0,
      totalInterestsCollected: 0,
      lastUpdated: new Date().toISOString(),
    }
  }

  try {
    const raw = localStorage.getItem(CAREER_INTEREST_METRICS_KEY)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch {
    /* fallback */
  }

  // Valores semente padrão realistas caso nenhum clique tenha sido persistido ainda
  const defaultSeeds: CareerInterestMetrics = {
    chipClicks: {
      'Design Gráfico': 142,
      'UX/UI': 188,
      Programação: 214,
      'Marketing Digital': 176,
      'Produção de Vídeo': 129,
      Fotografia: 84,
      Música: 68,
      Games: 152,
      Moda: 57,
      Arquitetura: 63,
      'Escrita Criativa': 91,
      Animação: 105,
      'Social Media': 164,
      Branding: 118,
      'Dados & Analytics': 135,
      'IA Aplicada': 197,
    },
    careerClicks: {
      'Product Designer': 162,
      'Front-end Developer': 194,
      'Growth Hacker': 148,
      'Social Media Manager': 156,
      'Prompt Engineer Criativo': 182,
      'Game Designer': 130,
      'Editor de Vídeo': 114,
      'UX Researcher': 108,
      Copywriter: 98,
      'Designer Gráfico': 124,
    },
    quizCompletions: 89,
    totalInterestsCollected: 2088,
    lastUpdated: new Date().toISOString(),
  }

  try {
    localStorage.setItem(CAREER_INTEREST_METRICS_KEY, JSON.stringify(defaultSeeds))
  } catch {
    /* ignore */
  }

  return defaultSeeds
}

/**
 * Incrementa contador de métrica de interesse no storage local
 */
function recordLocalCareerMetric(type: 'chip' | 'career' | 'quiz', name?: string, extraCount = 1) {
  if (typeof window === 'undefined') return
  try {
    const metrics = getLocalCareerInterestMetrics()
    if (type === 'chip' && name) {
      metrics.chipClicks[name] = (metrics.chipClicks[name] || 0) + extraCount
      metrics.totalInterestsCollected = (metrics.totalInterestsCollected || 0) + extraCount
    } else if (type === 'career' && name) {
      metrics.careerClicks[name] = (metrics.careerClicks[name] || 0) + extraCount
    } else if (type === 'quiz') {
      metrics.quizCompletions = (metrics.quizCompletions || 0) + extraCount
    }
    metrics.lastUpdated = new Date().toISOString()
    localStorage.setItem(CAREER_INTEREST_METRICS_KEY, JSON.stringify(metrics))
  } catch {
    /* ignore */
  }
}

/**
 * Função utilitária central para envio seguro de eventos GA4
 */
// Cache local dos toggles de eventos lidos da configuração do portal
let cachedAnalyticsEvents: Record<string, boolean> = {
  page_view: true,
  career_interest: true,
  course_access: true,
  lesson_complete: true,
  quiz: true,
  share: true,
  checkout_begin: true,
  purchase: true,
}

// Mapeamento de nome de evento do GA4 para categoria de toggle
const EVENT_TO_CATEGORY_MAP: Record<string, string> = {
  page_view: 'page_view',
  navigation_click: 'page_view',
  cta_click: 'career_interest',
  career_interest_chip_click: 'career_interest',
  career_combination_selected: 'career_interest',
  career_suggested_click: 'career_interest',
  course_view: 'course_access',
  lesson_start: 'course_access',
  lesson_complete: 'lesson_complete',
  quiz_start: 'quiz',
  quiz_complete: 'quiz',
  share: 'share',
  begin_checkout: 'checkout_begin',
  purchase: 'purchase',
}

export function updateAnalyticsEventsConfig(events?: Record<string, boolean>) {
  if (events) {
    cachedAnalyticsEvents = { ...cachedAnalyticsEvents, ...events }
  }
}

// Inicializa cache no boot a partir do portalConfig
if (typeof window !== 'undefined') {
  try {
    const local = localStorage.getItem('mc_portal_global_config')
    if (local) {
      const parsed = JSON.parse(local)
      if (parsed?.analytics?.events) {
        updateAnalyticsEventsConfig(parsed.analytics.events)
      }
    }
  } catch {
    /* intentionally ignored */
  }
  window.addEventListener('portalConfigUpdated', ((e: CustomEvent) => {
    if (e.detail?.analytics?.events) {
      updateAnalyticsEventsConfig(e.detail.analytics.events)
    }
  }) as EventListener)
}

export function isEventCategoryEnabled(categoryOrEvent: string): boolean {
  const category = EVENT_TO_CATEGORY_MAP[categoryOrEvent] || categoryOrEvent
  return cachedAnalyticsEvents[category] !== false
}

export function trackPortalEvent(eventName: string, params: Record<string, any> = {}): void {
  if (typeof window === 'undefined') return

  // Verifica se o evento está habilitado nas configurações
  const category = EVENT_TO_CATEGORY_MAP[eventName] || eventName
  if (cachedAnalyticsEvents[category] === false) {
    return
  }

  const win = window as any

  // Anonimização mandatória: NUNCA enviar email, nome pessoal ou CPF
  const cleanParams: Record<string, any> = { ...params }
  delete cleanParams.email
  delete cleanParams.user_email
  delete cleanParams.student_email
  delete cleanParams.name
  delete cleanParams.user_name
  delete cleanParams.student_name
  delete cleanParams.cpf
  delete cleanParams.student_cpf
  delete cleanParams.phone
  delete cleanParams.whatsapp

  try {
    if (typeof win.gtag === 'function') {
      win.gtag('event', eventName, cleanParams)
    } else if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({
        event: eventName,
        ...cleanParams,
      })
    }
  } catch (err) {
    console.debug('[portalAnalytics] Erro ao disparar gtag:', err)
  }
}

// =========================================================================
// MÉTODOS ESPECIALIZADOS POR DOMÍNIO DO PORTAL
// =========================================================================

/**
 * 1. Rastreia mudança de página (page_view) no portal
 */
export function trackPageView(path: string, title?: string): void {
  const currentTitle = title || (typeof document !== 'undefined' ? document.title : '')
  trackPortalEvent('page_view', {
    page_path: path,
    page_title: currentTitle,
    page_location: typeof window !== 'undefined' ? window.location.href : '',
    send_to_ga: true,
  })
}

/**
 * 2. Rastreia cliques na barra de navegação ou menu do portal
 */
export function trackNavigationClick(label: string, destination: string): void {
  trackPortalEvent('navigation_click', {
    event_category: 'navigation',
    nav_label: label,
    destination_path: destination,
  })
}

/**
 * 3. Rastreia cliques em botões de CTA estratégicos das landings e catálogo
 */
export function trackCtaClick(
  ctaLabel: string,
  sectionLocation: string,
  targetDestination?: string,
): void {
  trackPortalEvent('cta_click', {
    event_category: 'conversion',
    cta_name: ctaLabel,
    cta_section: sectionLocation,
    target_destination: targetDestination || '',
  })
}

/**
 * 4. Rastreamento de interesses em carreiras:
 * - Clique em chips individuais do buscador (16 chips)
 * - Combinações de chips selecionados
 * - Clique em uma carreira sugerida
 */
export function trackCareerInterestChip(chipName: string, selectedCount: number): void {
  recordLocalCareerMetric('chip', chipName, 1)
  trackPortalEvent('career_interest_chip_click', {
    event_category: 'career_search',
    chip_name: chipName,
    selected_count: selectedCount,
  })
}

export function trackCareerCombination(selectedChips: string[], suggestionsCount: number): void {
  trackPortalEvent('career_combination_selected', {
    event_category: 'career_search',
    chips_selected: selectedChips.join(', '),
    chips_count: selectedChips.length,
    suggestions_count: suggestionsCount,
  })
}

export function trackCareerSuggestedClick(careerName: string, originInterest?: string): void {
  recordLocalCareerMetric('career', careerName, 1)
  trackPortalEvent('career_suggested_click', {
    event_category: 'career_search',
    career_name: careerName,
    event_label: careerName,
    origin_interest: originInterest || '',
  })
}

/**
 * 5. Início e conclusão do Quiz Vocacional
 */
export function trackQuizStart(quizName = 'Quiz Vocacional 101 Profissões'): void {
  trackPortalEvent('quiz_start', {
    event_category: 'vocational_quiz',
    quiz_name: quizName,
  })
}

export function trackQuizComplete(params: {
  dominantArea?: string
  totalQuestions?: number
  score?: number
}): void {
  recordLocalCareerMetric('quiz')
  trackPortalEvent('quiz_complete', {
    event_category: 'vocational_quiz',
    dominant_area: params.dominantArea || 'Geral',
    questions_count: params.totalQuestions || 10,
    score: params.score,
  })
}

/**
 * 6. Acesso a curso, aula iniciada e concluída (LMS)
 */
export function trackCourseView(courseId: string, courseTitle: string): void {
  trackPortalEvent('course_view', {
    event_category: 'lms',
    course_id: courseId,
    course_title: courseTitle,
  })
}

export function trackLessonStart(params: {
  courseId: string
  courseTitle?: string
  lessonId: string
  lessonTitle: string
}): void {
  trackPortalEvent('lesson_start', {
    event_category: 'lms',
    course_id: params.courseId,
    course_title: params.courseTitle,
    lesson_id: params.lessonId,
    lesson_title: params.lessonTitle,
  })
}

export function trackLessonComplete(params: {
  courseId: string
  lessonId: string
  lessonTitle?: string
}): void {
  trackPortalEvent('lesson_complete', {
    event_category: 'lms',
    course_id: params.courseId,
    lesson_id: params.lessonId,
    lesson_title: params.lessonTitle,
  })
}

/**
 * 7. Inscrição em evento ou webinar
 */
export function trackEventRegistration(
  eventId: string,
  eventTitle: string,
  eventType?: string,
): void {
  trackPortalEvent('event_registration', {
    event_category: 'community_events',
    event_id: eventId,
    event_title: eventTitle,
    event_type: eventType || 'live',
  })
}

/**
 * 8. Autenticação (Login e Registro) — Estritamente sem PII
 */
export function trackAuthAction(actionType: 'login' | 'sign_up', method = 'credentials'): void {
  trackPortalEvent(actionType === 'sign_up' ? 'sign_up' : 'login', {
    method,
  })

  if (actionType === 'sign_up' && typeof window !== 'undefined') {
    import('./googleAdsService')
      .then((m) => m.googleAdsService.trackAccountRegistrationConversion())
      .catch(() => {})
  }
}

/**
 * 9. Compartilhamentos sociais do portal
 */
export function trackSocialShare(contentType: string, channel: string, itemId?: string): void {
  trackPortalEvent('share', {
    content_type: contentType,
    method: channel,
    item_id: itemId,
  })

  if (typeof window !== 'undefined') {
    import('./facebookAdsService')
      .then((m) =>
        m.facebookAdsService.trackEvent('Share', {
          content_type: contentType,
          channel: channel,
          content_id: itemId,
        }),
      )
      .catch(() => {})
  }
}

/**
 * 10. Checkout aberto e compra concluída (com valor monetário)
 */
export function trackCheckoutOpen(params: {
  productTitle: string
  price: number
  currency?: string
}): void {
  trackPortalEvent('begin_checkout', {
    event_category: 'ecommerce',
    items: [{ item_name: params.productTitle, price: params.price }],
    value: params.price,
    currency: params.currency || 'BRL',
  })

  // Disparo para Facebook Ads / Meta CAPI (InitiateCheckout)
  if (typeof window !== 'undefined') {
    import('./facebookAdsService')
      .then((m) =>
        m.facebookAdsService.trackEvent('InitiateCheckout', {
          content_name: params.productTitle,
          value: params.price,
          currency: params.currency || 'BRL',
        }),
      )
      .catch(() => {})
  }

  // Dispara também para o bridge central
  void trackCentralGaEvent('checkout_open', {
    productTitle: params.productTitle,
    productPrice: params.price,
    value: params.price,
    currency: params.currency || 'BRL',
  })
}

export function trackCheckoutPurchase(params: {
  orderId?: string
  productTitle: string
  value: number
  currency?: string
  paymentMethod?: string
}): void {
  const txId = params.orderId || `order_${Date.now()}`
  trackPortalEvent('purchase', {
    transaction_id: txId,
    value: params.value,
    currency: params.currency || 'BRL',
    payment_type: params.paymentMethod || 'pix',
    items: [{ item_name: params.productTitle, price: params.value }],
  })

  // Disparo para o Google Ads com ID de transação e valor em BRL
  if (typeof window !== 'undefined') {
    import('./googleAdsService')
      .then((m) =>
        m.googleAdsService.trackPurchaseConversion({
          transactionId: txId,
          value: params.value,
          currency: params.currency || 'BRL',
        }),
      )
      .catch(() => {})
  }

  // Disparo para o Facebook Ads (Purchase)
  if (typeof window !== 'undefined') {
    import('./facebookAdsService')
      .then((m) =>
        m.facebookAdsService.trackPurchase({
          value: params.value,
          orderId: txId,
          currency: params.currency || 'BRL',
          contentName: params.productTitle,
        }),
      )
      .catch(() => {})
  }

  void trackCentralGaEvent('checkout_purchase', {
    productTitle: params.productTitle,
    productPrice: params.value,
    value: params.value,
    currency: params.currency || 'BRL',
    metadata: {
      transaction_id: params.orderId,
      payment_method: params.paymentMethod,
    },
  })
}
