import pb from '@/lib/pocketbase/client'

// ==========================================
// TIPOS DA JORNADA, EVENTOS E NOTIFICAÇÕES (Spec §2 a §8)
// ==========================================

export type JourneyStageKey =
  | 'visitante'
  | 'interessado'
  | 'lead_qualificado'
  | 'matriculado'
  | 'aluno_ativo'
  | 'aluno_atencao'
  | 'concluinte'
  | 'alumni'
  | 'premium'

export interface JourneyStageInfo {
  key: JourneyStageKey
  order: number
  label: string
  description: string
  nextStepTitle: string
  nextStepAction: string
  nextStepLink: string
  badgeColor: string
}

export const JOURNEY_STAGES: Record<JourneyStageKey, JourneyStageInfo> = {
  visitante: {
    key: 'visitante',
    order: 1,
    label: '1. Visitante',
    description: 'Acessou páginas ou cursos sem identificação ativa.',
    nextStepTitle: 'Apresentar conteúdo relevante e convite claro',
    nextStepAction: 'Conhecer uma trilha de aprendizagem',
    nextStepLink: '/catalogo',
    badgeColor: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  },
  interessado: {
    key: 'interessado',
    order: 2,
    label: '2. Interessado',
    description: 'Enviou formulário, iniciou conversa ou salvou um curso.',
    nextStepTitle: 'Qualificar objetivo e recomendar caminho',
    nextStepAction: 'Fazer teste vocacional ou falar com consultor',
    nextStepLink: '/comunidade/carreiras',
    badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  },
  lead_qualificado: {
    key: 'lead_qualificado',
    order: 3,
    label: '3. Lead Qualificado',
    description: 'Informou disponibilidade, objetivo e aceitou orientação.',
    nextStepTitle: 'Agendar conversa, aula experimental ou matrícula',
    nextStepAction: 'Finalizar matrícula com condições exclusivas',
    nextStepLink: '/matricula/serpro',
    badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  },
  matriculado: {
    key: 'matriculado',
    order: 4,
    label: '4. Matriculado / Onboarding',
    description: 'Matrícula confirmada no curso ou trilha.',
    nextStepTitle: 'Garantir acesso, boas-vindas e primeira entrega',
    nextStepAction: 'Completar os primeiros passos do onboarding',
    nextStepLink: '/aluno/onboarding',
    badgeColor: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  },
  aluno_ativo: {
    key: 'aluno_ativo',
    order: 5,
    label: '5. Aluno Ativo',
    description: 'Iniciou a trilha e mantém atividade acadêmica e prática frequente.',
    nextStepTitle: 'Recomendar próxima aula, prática e meta semanal',
    nextStepAction: 'Avançar na grade de aulas e registrar metas da semana',
    nextStepLink: '/comunidade/sala-de-aula',
    badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  },
  aluno_atencao: {
    key: 'aluno_atencao',
    order: 6,
    label: '6. Aluno em Atenção',
    description: 'Ausência, queda de atividade (+7d), bloqueio ou meta vencida.',
    nextStepTitle: 'Oferecer ajuda humana e um passo de retomada pequeno',
    nextStepAction: 'Retomar com uma micro-aula de 15 min ou pedir apoio pedagógico',
    nextStepLink: '/aluno?tab=jornada',
    badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  },
  concluinte: {
    key: 'concluinte',
    order: 7,
    label: '7. Concluinte',
    description: 'Cumpriu os requisitos acadêmicos, notas e aulas da trilha.',
    nextStepTitle: 'Apoiar apresentação de portfólio e certificado oficial',
    nextStepAction: 'Baixar certificado e publicar conquistas no portfólio',
    nextStepLink: '/comunidade/certificados',
    badgeColor: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
  },
  alumni: {
    key: 'alumni',
    order: 8,
    label: '8. Alumni / Avançado',
    description: 'Concluiu uma formação e segue conectado à rede de mentoria.',
    nextStepTitle: 'Sugerir continuidade alinhada ao objetivo profissional',
    nextStepAction: 'Explorar mentorias, novas especializações e vagas',
    nextStepLink: '/comunidade/carreiras',
    badgeColor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  },
  premium: {
    key: 'premium',
    order: 9,
    label: '9. Premium',
    description: 'Plano contratado ou benefícios exclusivos ativos no portal.',
    nextStepTitle: 'Acompanhamento prioritário, revisão de valor e suporte VIP',
    nextStepAction: 'Acessar Centro de Benefícios e ferramentas exclusivas',
    nextStepLink: '/aluno?tab=centro-beneficios',
    badgeColor: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  },
}

export type EnrollmentSituation =
  | 'interessado'
  | 'aguardando_pagamento'
  | 'matriculado'
  | 'em_andamento'
  | 'pausado'
  | 'concluido'
  | 'cancelado'
  | 'trancado'

export interface StudentJourneyEvent {
  id: string
  event_id: string
  person_id: string
  enrollment_id?: string
  course_id?: string
  class_id?: string
  event_type: string
  occurred_at: string
  source: string
  actor_type?: string
  actor_id?: string
  channel?: string
  status?: string
  metadata?: Record<string, any>
  correlation_id?: string
  consent_context?: string
  created: string
}

export interface StudentGoal {
  id: string
  student: string
  goal_id?: string
  course_id?: string
  course_title?: string
  description: string
  type: 'aprendizagem' | 'aplicacao' | 'portfolio' | 'carreira' | 'frequencia'
  criteria?: string
  due_date?: string
  status: 'planejada' | 'em_andamento' | 'concluida' | 'atrasada' | 'cancelada'
  evidence_text?: string
  evidence_url?: string
  completed_at?: string
  origin?: string
  created: string
  updated: string
}

export interface StudentNotificationRule {
  id: string
  rule_key: string
  trigger_name: string
  when_label: string
  delay_hours?: number
  target_audience: string
  channel: string
  priority?: 'P1' | 'P2' | 'P3' | 'P4'
  template_text: string
  suggested_action?: string
  deep_link?: string
  repeat_limit?: number
  is_active: boolean
}

export interface StudentNotificationOutboxItem {
  id: string
  student: string
  rule_key?: string
  title?: string
  message: string
  channel: string
  status: 'queued' | 'sent' | 'delivered' | 'failed' | 'cancelled'
  priority?: string
  deep_link?: string
  attempts?: number
  scheduled_at?: string
  sent_at?: string
  cancelled_reason?: string
  correlation_id?: string
  metadata?: Record<string, any>
  created: string
}

export interface StaffTask {
  id: string
  student?: string
  assigned_to?: string
  title: string
  description?: string
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  queue_name?: string
  trigger_reason?: string
  sla_hours?: number
  due_date?: string
  status: 'aberta' | 'em_andamento' | 'resolvida' | 'cancelada'
  channel_contacted?: string
  attempts_count?: number
  outcome_notes?: string
  resolved_at?: string
  resolved_by?: string
  metadata?: Record<string, any>
  created: string
  updated: string
  expand?: {
    student?: {
      id: string
      name: string
      email: string
      phone?: string
      avatar?: string
      role?: string
    }
    assigned_to?: {
      id: string
      name: string
      email: string
    }
  }
}

// Categorias de eventos para agrupamento visual na timeline
export interface EventGroupDef {
  id: string
  label: string
  icon: string
  color: string
}

export const EVENT_GROUPS: Record<string, EventGroupDef> = {
  navegacao: { id: 'navegacao', label: 'Navegação', icon: 'Compass', color: 'text-blue-500' },
  relacionamento: {
    id: 'relacionamento',
    label: 'Relacionamento',
    icon: 'MessageCircle',
    color: 'text-indigo-500',
  },
  matricula: {
    id: 'matricula',
    label: 'Matrícula',
    icon: 'GraduationCap',
    color: 'text-violet-500',
  },
  aprendizagem: {
    id: 'aprendizagem',
    label: 'Aprendizagem',
    icon: 'BookOpen',
    color: 'text-emerald-500',
  },
  frequencia: {
    id: 'frequencia',
    label: 'Frequência',
    icon: 'CalendarCheck',
    color: 'text-teal-500',
  },
  metas: { id: 'metas', label: 'Metas & Progresso', icon: 'Target', color: 'text-amber-500' },
  apoio: { id: 'apoio', label: 'Apoio & Suporte', icon: 'LifeBuoy', color: 'text-pink-500' },
  conclusao: {
    id: 'conclusao',
    label: 'Conclusão & Carreira',
    icon: 'Award',
    color: 'text-purple-500',
  },
  comunidade: { id: 'comunidade', label: 'Comunidade', icon: 'Users', color: 'text-sky-500' },
  premium: { id: 'premium', label: 'Premium', icon: 'Sparkles', color: 'text-yellow-500' },
  preferencias: {
    id: 'preferencias',
    label: 'Preferências',
    icon: 'Sliders',
    color: 'text-zinc-500',
  },
}

export function getEventGroup(eventType: string): EventGroupDef {
  if (['page_viewed', 'course_viewed', 'search_performed', 'cta_clicked'].includes(eventType)) {
    return EVENT_GROUPS.navegacao
  }
  if (
    ['lead_created', 'qualification_answered', 'contact_requested', 'message_sent'].includes(
      eventType,
    )
  ) {
    return EVENT_GROUPS.relacionamento
  }
  if (
    [
      'enrollment_created',
      'enrollment_confirmed',
      'payment_status_changed',
      'access_granted',
      'onboarding_step_completed',
    ].includes(eventType)
  ) {
    return EVENT_GROUPS.matricula
  }
  if (
    [
      'course_started',
      'lesson_started',
      'lesson_completed',
      'learning_session_completed',
      'assessment_submitted',
      'practice_submitted',
    ].includes(eventType)
  ) {
    return EVENT_GROUPS.aprendizagem
  }
  if (
    [
      'class_scheduled',
      'attendance_marked',
      'absence_marked',
      'late_arrival_marked',
      'makeup_requested',
    ].includes(eventType)
  ) {
    return EVENT_GROUPS.frequencia
  }
  if (
    [
      'goal_created',
      'goal_due_soon',
      'goal_completed',
      'goal_overdue',
      'streak_reached',
      'milestone_reached',
    ].includes(eventType)
  ) {
    return EVENT_GROUPS.metas
  }
  if (
    [
      'help_requested',
      'support_case_opened',
      'support_case_resolved',
      'human_followup_recorded',
    ].includes(eventType)
  ) {
    return EVENT_GROUPS.apoio
  }
  if (
    [
      'course_completed',
      'certificate_issued',
      'portfolio_shared',
      'job_application_recorded',
    ].includes(eventType)
  ) {
    return EVENT_GROUPS.conclusao
  }
  if (
    ['community_joined', 'event_registered', 'event_attended', 'referral_submitted'].includes(
      eventType,
    )
  ) {
    return EVENT_GROUPS.comunidade
  }
  if (eventType.startsWith('premium_')) {
    return EVENT_GROUPS.premium
  }
  return EVENT_GROUPS.preferencias
}

// ==========================================
// OPERAÇÕES DE CONSULTA E REGISTRO DE EVENTOS
// ==========================================

export async function listStudentJourneyEvents(
  personId: string,
  limit = 50,
): Promise<StudentJourneyEvent[]> {
  try {
    const records = await pb
      .collection('student_journey_events')
      .getList<StudentJourneyEvent>(1, limit, {
        filter: `person_id = "${personId}"`,
        sort: '-occurred_at',
      })
    return records.items
  } catch (err) {
    console.warn('Erro ao listar eventos da jornada:', err)
    return []
  }
}

export async function recordJourneyEvent(event: {
  person_id: string
  event_type: string
  occurred_at?: string
  source?: string
  actor_type?: string
  actor_id?: string
  channel?: string
  status?: string
  enrollment_id?: string
  course_id?: string
  class_id?: string
  metadata?: Record<string, any>
  correlation_id?: string
}): Promise<StudentJourneyEvent | null> {
  try {
    const event_id = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const payload = {
      event_id,
      person_id: event.person_id,
      event_type: event.event_type,
      occurred_at: event.occurred_at || new Date().toISOString(),
      source: event.source || 'portal',
      actor_type: event.actor_type || 'student',
      actor_id: event.actor_id || event.person_id,
      channel: event.channel || 'site',
      status: event.status || 'success',
      enrollment_id: event.enrollment_id || '',
      course_id: event.course_id || '',
      class_id: event.class_id || '',
      metadata: event.metadata || {},
      correlation_id: event.correlation_id || '',
    }
    const created = await pb
      .collection('student_journey_events')
      .create<StudentJourneyEvent>(payload)

    // Cancelamento inteligente de lembretes pendentes conforme o tipo de evento (Fase 3 / Spec §10.5)
    void smartCancelPendingNotifications(event.person_id, {
      type: event.event_type,
      metadata: event.metadata,
    })

    return created
  } catch (err) {
    console.error('Erro ao registrar evento da jornada:', err)
    return null
  }
}

// Cancelamento inteligente: anula notificações em fila para a meta concluída (Spec §10.5)
export async function cancelPendingRemindersForGoal(studentId: string, goalId: string) {
  try {
    const queuedItems = await pb
      .collection('student_notifications_outbox')
      .getList<StudentNotificationOutboxItem>(1, 20, {
        filter: `student = "${studentId}" && status = "queued" && (rule_key = "meta_proxima_prazo" || rule_key = "meta_atrasada")`,
      })
    for (const item of queuedItems.items) {
      if (item.metadata?.goal_id === goalId || !item.metadata?.goal_id) {
        await pb.collection('student_notifications_outbox').update(item.id, {
          status: 'cancelled',
          cancelled_reason: 'Meta concluída pelo aluno antes do envio',
        })
      }
    }
  } catch (err) {
    console.warn('Falha no cancelamento inteligente:', err)
  }
}

// ==========================================
// METAS DO ALUNO (Spec §4)
// ==========================================

export async function listStudentGoals(studentId: string): Promise<StudentGoal[]> {
  try {
    const records = await pb.collection('student_goals').getList<StudentGoal>(1, 50, {
      filter: `student = "${studentId}"`,
      sort: '-created',
    })
    return records.items
  } catch (err) {
    console.warn('Erro ao carregar metas:', err)
    return []
  }
}

export async function createStudentGoal(data: {
  student: string
  description: string
  type: 'aprendizagem' | 'aplicacao' | 'portfolio' | 'carreira' | 'frequencia'
  criteria?: string
  due_date?: string
  origin?: string
  course_id?: string
  course_title?: string
}): Promise<StudentGoal> {
  const goal_id = `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const record = await pb.collection('student_goals').create<StudentGoal>({
    ...data,
    goal_id,
    status: 'em_andamento',
  })

  // Registrar evento goal_created
  void recordJourneyEvent({
    person_id: data.student,
    event_type: 'goal_created',
    channel: 'site',
    metadata: {
      goal_id,
      description: data.description,
      type: data.type,
      due_date: data.due_date,
    },
  })

  return record
}

export async function updateStudentGoal(
  id: string,
  data: Partial<StudentGoal>,
  studentId: string,
): Promise<StudentGoal> {
  const updated = await pb.collection('student_goals').update<StudentGoal>(id, data)

  // Se concluída, registrar goal_completed
  if (data.status === 'concluida') {
    void recordJourneyEvent({
      person_id: studentId,
      event_type: 'goal_completed',
      channel: 'site',
      metadata: {
        goal_id: updated.goal_id || updated.id,
        evidence_text: updated.evidence_text,
        evidence_url: updated.evidence_url,
      },
    })
  }

  return updated
}

// ==========================================
// MOTOR DE JORNADA (Spec §2)
// Deriva a etapa atual a partir dos eventos e dados do usuário
// ==========================================

export function deriveJourneyStage(
  userRole?: string,
  events: StudentJourneyEvent[] = [],
  enrollmentsCount = 0,
  hasConsecutiveAbsences = false,
  overdueGoalsCount = 0,
): JourneyStageInfo {
  if (userRole === 'estudante_premium') {
    return JOURNEY_STAGES.premium
  }

  // Verificar se há sinal de atenção: faltas consecutivas ou meta muito atrasada ou sem atividade recente
  if (hasConsecutiveAbsences || overdueGoalsCount >= 2) {
    return JOURNEY_STAGES.aluno_atencao
  }

  const hasEvent = (type: string) => events.some((e) => e.event_type === type)

  if (hasEvent('course_completed') || hasEvent('certificate_issued')) {
    return JOURNEY_STAGES.concluinte
  }

  if (
    hasEvent('lesson_completed') ||
    hasEvent('practice_submitted') ||
    hasEvent('attendance_marked')
  ) {
    return JOURNEY_STAGES.aluno_ativo
  }

  if (enrollmentsCount > 0 || hasEvent('enrollment_confirmed') || hasEvent('access_granted')) {
    return JOURNEY_STAGES.matriculado
  }

  if (hasEvent('qualification_answered') || hasEvent('contact_requested')) {
    return JOURNEY_STAGES.lead_qualificado
  }

  if (hasEvent('lead_created') || hasEvent('course_viewed')) {
    return JOURNEY_STAGES.interessado
  }

  return JOURNEY_STAGES.visitante
}

// ==========================================
// FILA DE TAREFAS DA EQUIPE (Spec §6)
// ==========================================

export async function listStaffTasks(statusFilter?: string): Promise<StaffTask[]> {
  try {
    const filter = statusFilter && statusFilter !== 'todas' ? `status = "${statusFilter}"` : ''
    const list = await pb.collection('staff_tasks').getList<StaffTask>(1, 100, {
      filter,
      sort: '-created',
      expand: 'student,assigned_to',
    })
    return list.items
  } catch (err) {
    console.warn('Erro ao listar staff_tasks:', err)
    return []
  }
}

export async function createStaffTask(task: {
  student?: string
  assigned_to?: string
  title: string
  description?: string
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  queue_name?: string
  trigger_reason?: string
  sla_hours?: number
  due_date?: string
  metadata?: Record<string, any>
}): Promise<StaffTask> {
  return await pb.collection('staff_tasks').create<StaffTask>({
    ...task,
    status: 'aberta',
    attempts_count: 0,
  })
}

export async function resolveStaffTask(
  taskId: string,
  data: {
    status: 'resolvida' | 'cancelada'
    outcome_notes: string
    channel_contacted?: string
    resolved_by?: string
  },
): Promise<StaffTask> {
  return await pb.collection('staff_tasks').update<StaffTask>(taskId, {
    ...data,
    resolved_at: new Date().toISOString(),
  })
}

// ==========================================
// REGRAS DE NOTIFICAÇÃO E FILA OUTBOX
// ==========================================

export async function listNotificationRules(): Promise<StudentNotificationRule[]> {
  try {
    const list = await pb
      .collection('student_notification_rules')
      .getList<StudentNotificationRule>(1, 100, {
        sort: 'rule_key',
      })
    return list.items
  } catch (err) {
    console.warn('Erro ao listar regras:', err)
    return []
  }
}

export async function listNotificationsOutbox(
  studentId?: string,
): Promise<StudentNotificationOutboxItem[]> {
  try {
    const filter = studentId ? `student = "${studentId}"` : ''
    const list = await pb
      .collection('student_notifications_outbox')
      .getList<StudentNotificationOutboxItem>(1, 50, {
        filter,
        sort: '-created',
      })
    return list.items
  } catch (err) {
    console.warn('Erro ao listar outbox:', err)
    return []
  }
}

// ==========================================
// MOTOR DE AVALIAÇÃO DE REGRAS (Spec §5 e §6)
// Avalia eventos, faltas e metas, gerando outbox e staff_tasks de forma idempotente
// ==========================================

export interface EvaluationResult {
  evaluatedCount: number
  outboxCreatedCount: number
  staffTasksCreatedCount: number
  slaBreachesCount?: number
  advancementsCount?: number
  alerts: string[]
}

// ==========================================
// FASE 3: PREFERÊNCIAS, LIMITES E CANCELAMENTO INTELIGENTE (Spec §7)
// ==========================================

export interface StudentNotificationPrefs {
  email_enabled: boolean
  whatsapp_enabled: boolean
  portal_enabled: boolean
  quiet_hours_start?: number // ex: 20
  quiet_hours_end?: number // ex: 8
  max_daily_promos?: number // padrão 2
  paused_until?: string | null
}

/**
 * Retorna as preferências de notificação do aluno do banco de dados (Spec §7)
 */
export async function getStudentNotificationPreferences(
  studentId: string,
): Promise<StudentNotificationPrefs> {
  try {
    const record = await pb
      .collection('notification_preferences')
      .getFirstListItem(`user = "${studentId}"`)
    const raw = (record as any)?.preferences || {}
    return {
      email_enabled: raw.email_enabled ?? true,
      whatsapp_enabled: raw.whatsapp_enabled ?? true,
      portal_enabled: raw.portal_enabled ?? true,
      quiet_hours_start: raw.quiet_hours_start ?? 20,
      quiet_hours_end: raw.quiet_hours_end ?? 8,
      max_daily_promos: raw.max_daily_promos ?? 2,
      paused_until: raw.paused_until || null,
    }
  } catch {
    return {
      email_enabled: true,
      whatsapp_enabled: true,
      portal_enabled: true,
      quiet_hours_start: 20,
      quiet_hours_end: 8,
      max_daily_promos: 2,
      paused_until: null,
    }
  }
}

/**
 * Verifica limites diários e semanais de notificações não-essenciais (Spec §7: max 2/dia e 5/semana)
 */
export async function checkNotificationFrequencyLimits(studentId: string): Promise<{
  canSend: boolean
  reason?: string
}> {
  try {
    const prefs = await getStudentNotificationPreferences(studentId)

    // Se estiver pausado
    if (prefs.paused_until && new Date(prefs.paused_until) > new Date()) {
      return { canSend: false, reason: 'Comunicações temporariamente pausadas a pedido do aluno' }
    }

    // Horário de descanso (quiet hours)
    const currentHour = new Date().getHours()
    const startQuiet = prefs.quiet_hours_start ?? 20
    const endQuiet = prefs.quiet_hours_end ?? 8
    const isQuietTime =
      startQuiet > endQuiet
        ? currentHour >= startQuiet || currentHour < endQuiet
        : currentHour >= startQuiet && currentHour < endQuiet

    if (isQuietTime) {
      return { canSend: false, reason: `Horário de descanso (${startQuiet}h às ${endQuiet}h)` }
    }

    const todayStr = new Date().toISOString().slice(0, 10)
    const sevenDaysAgoStr = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    const recentOutbox = await pb.collection('student_notifications_outbox').getList(1, 10, {
      filter: `student = "${studentId}" && (status = "sent" || status = "delivered") && created >= "${sevenDaysAgoStr}"`,
    })

    const sentToday = recentOutbox.items.filter((item) => (item.created || '').startsWith(todayStr))
    if (sentToday.length >= (prefs.max_daily_promos ?? 2)) {
      return {
        canSend: false,
        reason: 'Limite diário de notificações automatizadas atingido (máx 2)',
      }
    }

    if (recentOutbox.totalItems >= 5) {
      return {
        canSend: false,
        reason: 'Limite semanal de notificações automatizadas atingido (máx 5)',
      }
    }

    return { canSend: true }
  } catch {
    return { canSend: true }
  }
}

/**
 * Cancelamento Inteligente: anula lembretes pendentes na outbox quando evento correspondente é concluído (Spec §10.5)
 */
export async function smartCancelPendingNotifications(
  studentId: string,
  event: { type: string; metadata?: Record<string, any> },
): Promise<number> {
  let cancelledCount = 0
  try {
    const queuedItems = await pb
      .collection('student_notifications_outbox')
      .getList<StudentNotificationOutboxItem>(1, 50, {
        filter: `student = "${studentId}" && status = "queued"`,
      })

    for (const item of queuedItems.items) {
      let shouldCancel = false
      let reason = ''

      if (event.type === 'goal_completed') {
        if (item.rule_key === 'meta_atrasada' || item.rule_key === 'meta_proxima_prazo') {
          shouldCancel = true
          reason = 'Meta concluída antes do disparo'
        }
      } else if (event.type === 'lesson_completed') {
        if (item.rule_key === '7d_sem_atividade' || item.rule_key === '14d_sem_atividade') {
          shouldCancel = true
          reason = 'Aluno reassumiu atividade letiva'
        }
      } else if (event.type === 'onboarding_step_completed') {
        if (
          item.rule_key === 'onboarding_incompleto_72h' ||
          item.rule_key === 'acesso_nao_iniciado_48h'
        ) {
          shouldCancel = true
          reason = 'Etapa de onboarding cumprida'
        }
      }

      if (shouldCancel) {
        await pb.collection('student_notifications_outbox').update(item.id, {
          status: 'cancelled',
          cancelled_reason: reason,
        })
        cancelledCount++
      }
    }
  } catch (err) {
    console.warn('Erro no smartCancelPendingNotifications:', err)
  }
  return cancelledCount
}

// ==========================================
// FASE 4: OPERAÇÃO, SLAS E FILAS INTERNAS (Spec §6)
// ==========================================

export interface SlaStatus {
  taskId: string
  priority: 'P1' | 'P2' | 'P3' | 'P4'
  maxHours: number
  elapsedHours: number
  isBreached: boolean
  remainingHours: number
}

/**
 * Calcula o cumprimento do SLA para uma tarefa interna (Spec §6)
 * P1 = 1h útil | P2 = 24h | P3 = 48h | P4 = 72h
 */
export function calculateTaskSla(task: StaffTask): SlaStatus {
  const slaHoursMap: Record<string, number> = {
    P1: 1,
    P2: 24,
    P3: 48,
    P4: 72,
  }
  const maxHours = task.sla_hours || slaHoursMap[task.priority] || 48
  const createdDate = new Date(task.created)
  const referenceDate = task.resolved_at ? new Date(task.resolved_at) : new Date()
  const elapsedMs = referenceDate.getTime() - createdDate.getTime()
  const elapsedHours = Math.max(0, Math.round((elapsedMs / (1000 * 60 * 60)) * 10) / 10)
  const remainingHours = Math.round((maxHours - elapsedHours) * 10) / 10
  const isBreached =
    elapsedHours > maxHours && task.status !== 'resolvida' && task.status !== 'cancelada'

  return {
    taskId: task.id,
    priority: task.priority,
    maxHours,
    elapsedHours,
    isBreached,
    remainingHours,
  }
}

// ==========================================
// FASE 5: AVANÇO, PORTFÓLIO, ALUMNI E PREMIUM (Spec §12, §8 e §2)
// ==========================================

export interface PremiumEligibilityResult {
  isEligible: boolean
  criteria: {
    minXp: boolean
    currentXp: number
    targetXp: number
    courseCompleted: boolean
    attendanceRateOk: boolean
    attendanceRatePercent: number
    portfolioCreated: boolean
  }
}

/**
 * Avalia a elegibilidade transparente do aluno para o plano Premium ou Alumni (Spec §2 e §8)
 * Critérios: Ter concluído ao menos 1 curso OU 80%+ de presença e 500+ XP
 */
export async function evaluatePremiumEligibility(
  studentId: string,
): Promise<PremiumEligibilityResult> {
  const result: PremiumEligibilityResult = {
    isEligible: false,
    criteria: {
      minXp: false,
      currentXp: 0,
      targetXp: 500,
      courseCompleted: false,
      attendanceRateOk: false,
      attendanceRatePercent: 0,
      portfolioCreated: false,
    },
  }

  try {
    const [user, certificates, attendances, portfolios] = await Promise.all([
      pb.collection('users').getOne(studentId),
      pb
        .collection('certificates')
        .getList(1, 1, { filter: `user = "${studentId}"` })
        .catch(() => ({ totalItems: 0 })),
      pb
        .collection('attendance_records')
        .getList(1, 50, { filter: `user = "${studentId}"` })
        .catch(() => ({ items: [], totalItems: 0 })),
      pb
        .collection('portfolios')
        .getList(1, 1, { filter: `user = "${studentId}"` })
        .catch(() => ({ totalItems: 0 })),
    ])

    const totalXp = Number(user.xp_total || 0)
    result.criteria.currentXp = totalXp
    result.criteria.minXp = totalXp >= 500
    result.criteria.courseCompleted = certificates.totalItems > 0
    result.criteria.portfolioCreated = portfolios.totalItems > 0

    if (attendances.totalItems > 0) {
      const presents = attendances.items.filter((a: any) => a.status === 'present').length
      const rate = Math.round((presents / attendances.totalItems) * 100)
      result.criteria.attendanceRatePercent = rate
      result.criteria.attendanceRateOk = rate >= 75
    } else {
      result.criteria.attendanceRateOk = true
      result.criteria.attendanceRatePercent = 100
    }

    // Elegível se completou curso OU (atingiu 500 XP + presença boa)
    if (
      result.criteria.courseCompleted ||
      (result.criteria.minXp && result.criteria.attendanceRateOk)
    ) {
      result.isEligible = true
    }
  } catch (err) {
    console.warn('Erro ao avaliar elegibilidade Premium:', err)
  }

  return result
}

/**
 * Concede status Premium/Alumni ao estudante de forma transparente e auditada (Spec §9 e §12)
 */
export async function grantStudentPremium(
  studentId: string,
  grantorId?: string,
  reason = 'Critérios de avanço atingidos na jornada',
): Promise<boolean> {
  try {
    await pb.collection('users').update(studentId, {
      role: 'estudante_premium',
    })

    // Registrar evento de jornada auditado
    await recordJourneyEvent({
      person_id: studentId,
      event_type: 'premium_granted',
      actor_type: grantorId ? 'staff' : 'system',
      actor_id: grantorId || 'system',
      channel: 'portal',
      metadata: {
        reason,
        granted_at: new Date().toISOString(),
      },
    })

    await pb.collection('notifications').create({
      user: studentId,
      title: '👑 Parabéns! Você agora é Estudante Premium',
      body: 'Seu avanço e dedicação foram reconhecidos. Acesso completo aos benefícios exclusivos de Alumni!',
      read: false,
    })

    return true
  } catch (err) {
    console.error('Erro ao conceder status Premium:', err)
    return false
  }
}

export async function runRulesEvaluation(targetStudentId?: string): Promise<EvaluationResult> {
  const result: EvaluationResult = {
    evaluatedCount: 0,
    outboxCreatedCount: 0,
    staffTasksCreatedCount: 0,
    alerts: [],
  }

  try {
    // 1. Obter regras ativas
    const rules = await listNotificationRules()
    const activeRules = rules.filter((r) => r.is_active)
    if (activeRules.length === 0) return result

    // Obter todas as tarefas abertas para verificar violações de SLA (Fase 4)
    const openTasks = await listStaffTasks('aberta')
    let slaBreaches = 0
    for (const t of openTasks) {
      const sla = calculateTaskSla(t)
      if (sla.isBreached) slaBreaches++
    }
    result.slaBreachesCount = slaBreaches

    // 2. Determinar estudantes a avaliar
    let studentsToEvaluate: Array<{ id: string; name: string; email: string }> = []
    if (targetStudentId) {
      const u = await pb.collection('users').getOne(targetStudentId)
      studentsToEvaluate = [{ id: u.id, name: u.name, email: u.email }]
    } else {
      const uList = await pb.collection('users').getList(1, 100, {
        filter: 'disabled = false',
      })
      studentsToEvaluate = uList.items.map((i: any) => ({ id: i.id, name: i.name, email: i.email }))
    }

    result.evaluatedCount = studentsToEvaluate.length

    // 3. Avaliar cada estudante
    for (const st of studentsToEvaluate) {
      // a. Carregar eventos recentes do aluno
      const events = await listStudentJourneyEvents(st.id, 50)
      const goals = await listStudentGoals(st.id)

      // b. Avaliar regra: Onboarding Incompleto (72h) -> cria P3 staff_task e notificação se faltar onboarding
      const hasOnboardingDone = events.some((e) => e.event_type === 'onboarding_step_completed')
      const hasEnrollment = events.some((e) => e.event_type === 'enrollment_confirmed')

      if (hasEnrollment && !hasOnboardingDone) {
        // Verificar se já existe staff_task aberta
        const existingTask = await pb.collection('staff_tasks').getList(1, 1, {
          filter: `student = "${st.id}" && trigger_reason = "onboarding_incompleto_72h" && status != "resolvida"`,
        })
        if (existingTask.totalItems === 0) {
          await createStaffTask({
            student: st.id,
            title: `Onboarding pendente: ${st.name}`,
            description: `Aluno matriculado ainda não concluiu o onboarding. Oferecer suporte e verificar acesso.`,
            priority: 'P3',
            queue_name: 'Sucesso do Aluno',
            trigger_reason: 'onboarding_incompleto_72h',
            sla_hours: 48,
          })
          result.staffTasksCreatedCount++
          result.alerts.push(`Tarefa P3 criada para ${st.name} (Onboarding pendente)`)
        }
      }

      // c. Avaliar regra: Metas atrasadas
      const now = new Date()
      const overdueGoals = goals.filter(
        (g) => g.status === 'em_andamento' && g.due_date && new Date(g.due_date) < now,
      )

      if (overdueGoals.length > 0) {
        // Atualizar status para 'atrasada'
        for (const og of overdueGoals) {
          await pb.collection('student_goals').update(og.id, { status: 'atrasada' })
          void recordJourneyEvent({
            person_id: st.id,
            event_type: 'goal_overdue',
            channel: 'portal',
            metadata: { goal_id: og.id, title: og.description },
          })
        }

        // Criar staff_task se não houver recente
        const existingGoalTask = await pb.collection('staff_tasks').getList(1, 1, {
          filter: `student = "${st.id}" && trigger_reason = "meta_atrasada" && status != "resolvida"`,
        })
        if (existingGoalTask.totalItems === 0) {
          await createStaffTask({
            student: st.id,
            title: `Meta atrasada: ${st.name} (${overdueGoals.length} meta(s))`,
            description: `Aluno possui metas fora do prazo. Verificar se precisa de revisão de escopo ou apoio pedagógico.`,
            priority: 'P3',
            queue_name: 'Pedagógico',
            trigger_reason: 'meta_atrasada',
            sla_hours: 48,
          })
          result.staffTasksCreatedCount++
        }

        // Criar item na outbox respeitando os limites diários de frequência (Fase 3)
        const freqCheck = await checkNotificationFrequencyLimits(st.id)
        if (freqCheck.canSend) {
          const existingOutbox = await pb.collection('student_notifications_outbox').getList(1, 1, {
            filter: `student = "${st.id}" && rule_key = "meta_atrasada" && status = "queued"`,
          })
          if (existingOutbox.totalItems === 0) {
            const rule = activeRules.find((r) => r.rule_key === 'meta_atrasada')
            await pb.collection('student_notifications_outbox').create({
              student: st.id,
              rule_key: 'meta_atrasada',
              title: 'Meta aguardando revisão',
              message:
                rule?.template_text ||
                'Sua meta venceu ontem. O portal não pune atrasos: você pode concluir agora, estender o prazo ou pedir orientação.',
              channel: 'portal',
              status: 'queued',
              priority: 'P3',
              deep_link: '/aluno?tab=jornada',
              attempts: 0,
              metadata: { overdue_count: overdueGoals.length },
            })
            result.outboxCreatedCount++
          }
        }
      }

      // d. Avaliar regra: Ausências / Faltas consecutivas (usando attendance_records)
      try {
        const attendances = await pb.collection('attendance_records').getList(1, 5, {
          filter: `user = "${st.id}"`,
          sort: '-date',
        })
        const items = attendances.items as any[]
        if (items.length >= 2 && items[0].status === 'absent' && items[1].status === 'absent') {
          const existingAbsenceTask = await pb.collection('staff_tasks').getList(1, 1, {
            filter: `student = "${st.id}" && trigger_reason = "duas_faltas_consecutivas" && status != "resolvida"`,
          })
          if (existingAbsenceTask.totalItems === 0) {
            await createStaffTask({
              student: st.id,
              title: `2 Faltas Consecutivas: ${st.name}`,
              description: `Aluno ausente em duas aulas consecutivas. Realizar acolhimento humano e plano de reposição.`,
              priority: 'P2',
              queue_name: 'Pedagógico / Sucesso',
              trigger_reason: 'duas_faltas_consecutivas',
              sla_hours: 24,
            })
            result.staffTasksCreatedCount++
            result.alerts.push(`Alerta P2: ${st.name} tem 2 faltas consecutivas`)
          }
        }
      } catch {
        /* intentionally ignored */
      }

      // e. Avaliar avanço para Premium / Conclusão (Fase 5)
      try {
        const premCheck = await evaluatePremiumEligibility(st.id)
        if (premCheck.isEligible) {
          result.advancementsCount = (result.advancementsCount || 0) + 1
          result.alerts.push(`Aluno elegível para Premium/Alumni: ${st.name}`)
        }
      } catch {
        /* intentionally ignored */
      }
    }
  } catch (err) {
    console.error('Erro na avaliação de regras:', err)
  }

  return result
}
