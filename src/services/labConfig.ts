// src/services/labConfig.ts
import pb from '@/lib/pocketbase/client'

export interface LabLevelItem {
  id: string
  name: string
  min_wpm: number
  min_acc: number
  lessons_count: number
}

export interface LabProgramItem {
  id: string
  name: string
  total_modules: number
  lessons_count: number
  active: boolean
}

export interface LabPageItem {
  id: string
  title: string
  slug: string
  seo_description: string
  published: boolean
}

export interface LabRolePermission {
  role: string
  label: string
  permissions: string[]
}

export interface LabAvaliacaoConfig {
  grading_system: 'percentual' | 'notas_0_10' | 'letras_af'
  min_grade: number
  quiz_attempts: number
  quiz_time_limit: number
  attendance_required: boolean
  min_attendance: number
  auto_certificate: boolean
  min_progress: number
}

export interface LabTrilhaConfig {
  sequential_modules: boolean
  prerequisites: boolean
  drip_content: boolean
}

export interface LabMetodologiaConfig {
  competency_tracks: boolean
  skill_mapping: boolean
  peer_review: boolean
  laboratories: boolean
}

export interface LabPortalConfig {
  name: string
  route: string
  description: string
  meta_title: string
  meta_description: string
  og_image: string
  keywords: string
  canonical_url: string
  published: boolean
  featured_home: boolean
  noindex: boolean
  tagline: string
  welcome_message: string
  logo_url: string
  favicon_url: string
  whatsapp: string
  contact_email: string
  course_ids: string
  max_students: number
  timezone: string
  language: string
  maintenance_mode: boolean
}

export interface LabPortalTemaConfig {
  palette: string
  primary_color: string
  accent_color: string
  display_font: string
  body_font: string
  base_font_size: number
}

export interface LabPortalLayoutConfig {
  border_radius: number
  density: 'confortavel' | 'compacta'
  hero_style: 'gradiente' | 'solido' | 'imagem'
  card_style: 'elevado' | 'plano' | 'contorno'
  nav_position: 'topo' | 'lateral'
  dark_mode_default: boolean
  animations: boolean
}

export interface LabPortalCodigoConfig {
  custom_css: string
  header_script: string
  footer_script: string
}

export interface LabModulosConfig {
  // Núcleo Educacional
  quizzes_interativos: boolean
  certificados: boolean
  laboratorio_pratico: boolean
  scorm_xapi: boolean
  // Engajamento & Retenção
  gamificacao: boolean
  streaks_habitos: boolean
  mentoria: boolean
  portfolio: boolean
  foruns: boolean
  aulas_ao_vivo: boolean
  // Operacional
  pagamentos: boolean
  chat: boolean
  analytics: boolean
  webhooks: boolean
  notificacoes: boolean
  assistente_ia: boolean
  marketplace: boolean
  blog_conteudo: boolean
  calendario: boolean
  // Segurança
  two_fa_required: boolean
  ip_whitelisting: boolean
  session_timeout_min: number
  upload_limit_mb: number
  // Performance & Infraestrutura
  rate_limiting_api: boolean
  requests_per_min: number
  cdn_ativo: boolean
  cache_strategy: 'em_memoria' | 'redis' | 'arquivo'
  backup_automatico: 'diario' | 'semanal' | 'desativado'
  // Domínio & White Label
  white_label: boolean
  multi_tenant: boolean
  custom_domain: string
  // Modo Operacional
  maintenance_mode_module: boolean
  debug_mode: boolean
  raw_json: string
}

export interface LabConfigData {
  geral: {
    timer_enabled: boolean
    timer_seconds: number
    sound_effects: boolean
    sound_volume: number
    keyboard_layout: 'ABNT2' | 'US'
    virtual_keyboard_visible: boolean
    highlight_key: boolean
    live_wpm: boolean
    live_accuracy: boolean
    backspace_penalty: boolean
    strict_case: boolean
    theme_mode: 'light' | 'dark' | 'system'
    contrast_mode: 'normal' | 'high'
    font_size: 'small' | 'medium' | 'large'
    min_screen_width: number
  }
  programas: LabProgramItem[]
  tema: {
    primary_color: string
    secondary_color: string
    accent_color: string
    background_style: string
    dark_mode_supported: boolean
    font_family: string
    card_border_radius: string
  }
  recursos: {
    cronometro: { enabled: boolean; countdown_beeps: boolean; auto_stop_on_finish: boolean }
    teclado_virtual: { enabled: boolean; show_hands: boolean; abnt2_cedilla: boolean }
    sons_audio: {
      enabled: boolean
      click_type: 'mechanical' | 'soft' | 'typewriter'
      error_beep: boolean
      fanfare_on_win: boolean
    }
    sessao_fluxo: { auto_advance: boolean; repeat_on_fail: boolean; min_pass_accuracy: number }
    acessibilidade: { high_contrast: boolean; screen_reader_hints: boolean; focus_ring: boolean }
    conectividade: { offline_mode: boolean; sync_on_reconnect: boolean }
  }
  avancado: {
    webhook_url: string
    webhook_secret: string
    webhook_events: string[]
    simulation_mode: boolean
    lms_integration: boolean
    whatsapp_alerts: boolean
    ga4_measurement_id: string
  }
  gamificacao: {
    xp_per_lesson: number
    bonus_speed_xp: number
    bonus_streak_xp: number
    badges_enabled: boolean
    streaks_enabled: boolean
    sound_level_up: boolean
    leaderboard_enabled: boolean
  }
  pedagogico: {
    avaliacao_criterios: string
    ementa: string
    bibliografia: string
    materiais: string
    pre_requisitos: string
  }
  professor: {
    responsavel: string
    orientacoes: string
    contato_suporte: string
    auto_feedback: boolean
  }
  admin_master: {
    institution_name: string
    cnpj: string
    logo_url: string
    favicon_url: string
    footer_text: string
    rbac_roles: LabRolePermission[]
  }
  avaliacao: LabAvaliacaoConfig
  trilha: LabTrilhaConfig
  metodologia: LabMetodologiaConfig
  portal: LabPortalConfig
  portal_tema: LabPortalTemaConfig
  portal_layout: LabPortalLayoutConfig
  portal_codigo: LabPortalCodigoConfig
  modulos: LabModulosConfig
  publicacao: {
    slug: string
    visibility: 'authenticated_only' | 'public' | 'private'
    is_published: boolean
    custom_domain: string
    seo_title: string
    seo_description: string
    pages: LabPageItem[]
  }
}

export interface LabConfigRecord {
  id: string
  lab_slug: string
  name: string
  default_class: string
  description: string
  levels: LabLevelItem[]
  config: LabConfigData
  is_published: boolean
  created?: string
  updated?: string
}

export interface LabEventLogRecord {
  id: string
  lab_id: string
  event: string
  request_id: string
  simulated: boolean
  status_code: number
  payload: any
  delivery_info: any
  created: string
}

export const DEFAULT_LAB_CONFIG_DATA: LabConfigData = {
  geral: {
    timer_enabled: true,
    timer_seconds: 60,
    sound_effects: true,
    sound_volume: 70,
    keyboard_layout: 'ABNT2',
    virtual_keyboard_visible: true,
    highlight_key: true,
    live_wpm: true,
    live_accuracy: true,
    backspace_penalty: true,
    strict_case: true,
    theme_mode: 'system',
    contrast_mode: 'high',
    font_size: 'medium',
    min_screen_width: 380,
  },
  programas: [
    {
      id: 'prog_iniciante',
      name: 'Digitação Básica: Linha Guia',
      total_modules: 4,
      lessons_count: 16,
      active: true,
    },
    {
      id: 'prog_superior',
      name: 'Linha Superior e Inferior',
      total_modules: 4,
      lessons_count: 16,
      active: true,
    },
    {
      id: 'prog_numeros',
      name: 'Números e Símbolos ABNT2',
      total_modules: 3,
      lessons_count: 12,
      active: true,
    },
    {
      id: 'prog_aceleracao',
      name: 'Aceleração & Resistência Profissional',
      total_modules: 5,
      lessons_count: 20,
      active: true,
    },
  ],
  tema: {
    primary_color: '#8b5cf6',
    secondary_color: '#a855f7',
    accent_color: '#ec4899',
    background_style: 'portal_violet',
    dark_mode_supported: true,
    font_family: 'Quicksand, Inter, sans-serif',
    card_border_radius: '16px',
  },
  recursos: {
    cronometro: { enabled: true, countdown_beeps: true, auto_stop_on_finish: true },
    teclado_virtual: { enabled: true, show_hands: true, abnt2_cedilla: true },
    sons_audio: { enabled: true, click_type: 'mechanical', error_beep: true, fanfare_on_win: true },
    sessao_fluxo: { auto_advance: true, repeat_on_fail: true, min_pass_accuracy: 90 },
    acessibilidade: { high_contrast: true, screen_reader_hints: true, focus_ring: true },
    conectividade: { offline_mode: true, sync_on_reconnect: true },
  },
  avancado: {
    webhook_url: 'https://api.exemplo.com/hooks/lab',
    webhook_secret: 'whsec_lab_typing_online_prod',
    webhook_events: ['course.generated', 'lesson.completed', 'streak.milestone'],
    simulation_mode: true,
    lms_integration: true,
    whatsapp_alerts: true,
    ga4_measurement_id: 'G-TYPINGLAB01',
  },
  gamificacao: {
    xp_per_lesson: 50,
    bonus_speed_xp: 20,
    bonus_streak_xp: 15,
    badges_enabled: true,
    streaks_enabled: true,
    sound_level_up: true,
    leaderboard_enabled: true,
  },
  pedagogico: {
    avaliacao_criterios:
      'Média ponderada entre WPM líquido (peso 60%) e acurácia mínima de 90% (peso 40%).',
    ementa:
      'Domínio ergonômico, posicionamento das mãos na linha guia (ASDF JKLÇ), digitação sem olhar para o teclado, números e pontuação técnica.',
    bibliografia:
      'Manual de Ergonomia no Trabalho (NR-17); Técnicas Avançadas de Digitação Corporativa CtOnline.',
    materiais:
      'Apostila em PDF com exercícios complementares, guia de atalhos ABNT2 e folhas de metas semanais.',
    pre_requisitos:
      'Nenhum pré-requisito técnico; recomendado acesso a computador ou tablet com teclado físico/virtual.',
  },
  professor: {
    responsavel: 'Equipe Pedagógica CtOnline / MudarCurso',
    orientacoes:
      'Incentive o aluno a priorizar a precisão acima dos 95% antes de tentar aumentar o WPM bruto.',
    contato_suporte: 'suporte@mudarcurso.com.br',
    auto_feedback: true,
  },
  admin_master: {
    institution_name: 'MudarCurso Educação Tecnológica',
    cnpj: '48.914.821/0001-09',
    logo_url: 'https://portal.mudarcurso.com.br/logo.png',
    favicon_url: 'https://portal.mudarcurso.com.br/favicon.ico',
    footer_text: '© 2026 MudarCurso — Todos os direitos reservados. Plataforma CtOnline v2.0',
    rbac_roles: [
      { role: 'admin_master', label: 'Admin Master', permissions: ['all'] },
      {
        role: 'admin',
        label: 'Administrador',
        permissions: ['edit_config', 'view_logs', 'publish'],
      },
      {
        role: 'instructor',
        label: 'Professor / Instrutor',
        permissions: ['view_pedagogico', 'edit_pedagogico'],
      },
      {
        role: 'pedagogico',
        label: 'Coordenação Pedagógica',
        permissions: ['edit_ementa', 'edit_criterios'],
      },
      { role: 'student', label: 'Aluno', permissions: ['run_lab', 'view_ranking'] },
      { role: 'visitor', label: 'Visitante', permissions: ['preview_only'] },
    ],
  },
  avaliacao: {
    grading_system: 'percentual',
    min_grade: 70,
    quiz_attempts: 3,
    quiz_time_limit: 30,
    attendance_required: false,
    min_attendance: 75,
    auto_certificate: false,
    min_progress: 100,
  },
  trilha: {
    sequential_modules: false,
    prerequisites: false,
    drip_content: false,
  },
  metodologia: {
    competency_tracks: false,
    skill_mapping: false,
    peer_review: false,
    laboratories: true,
  },
  portal: {
    name: 'CtLabs',
    route: '/ctlabs',
    description: 'Laboratório de cursos, editor avançado e certificação',
    meta_title: '',
    meta_description: '',
    og_image: '',
    keywords: 'cursos, ead, online',
    canonical_url: '',
    published: true,
    featured_home: false,
    noindex: false,
    tagline: '',
    welcome_message: '',
    logo_url: '',
    favicon_url: '',
    whatsapp: '(69) 90000-0000',
    contact_email: 'contato@mudarcurso.com.br',
    course_ids: '',
    max_students: 100,
    timezone: 'America/Sao_Paulo',
    language: 'pt-BR',
    maintenance_mode: false,
  },
  portal_tema: {
    palette: 'violet',
    primary_color: '#8b5cf6',
    accent_color: '#ec4899',
    display_font: 'Plus Jakarta Sans',
    body_font: 'DM Sans',
    base_font_size: 16,
  },
  portal_layout: {
    border_radius: 12,
    density: 'confortavel',
    hero_style: 'gradiente',
    card_style: 'elevado',
    nav_position: 'topo',
    dark_mode_default: false,
    animations: true,
  },
  portal_codigo: {
    custom_css: '',
    header_script: '',
    footer_script: '',
  },
  modulos: {
    quizzes_interativos: true,
    certificados: true,
    laboratorio_pratico: true,
    scorm_xapi: false,
    gamificacao: true,
    streaks_habitos: true,
    mentoria: false,
    portfolio: true,
    foruns: true,
    aulas_ao_vivo: false,
    pagamentos: true,
    chat: true,
    analytics: true,
    webhooks: false,
    notificacoes: true,
    assistente_ia: true,
    marketplace: false,
    blog_conteudo: false,
    calendario: true,
    two_fa_required: false,
    ip_whitelisting: false,
    session_timeout_min: 30,
    upload_limit_mb: 10,
    rate_limiting_api: true,
    requests_per_min: 60,
    cdn_ativo: true,
    cache_strategy: 'em_memoria',
    backup_automatico: 'diario',
    white_label: false,
    multi_tenant: false,
    custom_domain: '',
    maintenance_mode_module: false,
    debug_mode: false,
    raw_json: '',
  },
  publicacao: {
    slug: 'typing-lab',
    visibility: 'authenticated_only',
    is_published: true,
    custom_domain: 'https://www.mudarcurso.com.br/typing-lab',
    seo_title: 'Lab Prático de Digitação Profissional — CtOnline',
    seo_description:
      'Pratique digitação profissional, meça seu WPM e ganhe certificados no laboratório interativo CtOnline.',
    pages: [
      {
        id: 'p1',
        title: 'Home do Laboratório',
        slug: '',
        seo_description: 'Visão principal de prática',
        published: true,
      },
      {
        id: 'p2',
        title: 'Ranking Geral WPM',
        slug: 'ranking',
        seo_description: 'Classificação dos melhores digitadores',
        published: true,
      },
      {
        id: 'p3',
        title: 'Certificado Oficial',
        slug: 'certificado',
        seo_description: 'Validação de velocidade e certificado',
        published: true,
      },
    ],
  },
}

export const DEFAULT_LAB_LEVELS: LabLevelItem[] = [
  { id: 'iniciante', name: 'Iniciante', min_wpm: 20, min_acc: 85, lessons_count: 12 },
  { id: 'intermediario', name: 'Intermediário', min_wpm: 40, min_acc: 92, lessons_count: 15 },
  { id: 'avancado', name: 'Avançado / Profissional', min_wpm: 65, min_acc: 96, lessons_count: 18 },
  { id: 'mestre', name: 'Mestre da Velocidade', min_wpm: 85, min_acc: 98, lessons_count: 10 },
]

/**
 * Resolve o registro real de lab_configs pelo slug (ignora ids 'fallback_*').
 * Usado antes de qualquer save para impedir CREATE duplicado contra o índice
 * único de lab_slug (fonte do erro "Failed to create record").
 */
export async function findLabConfigIdBySlug(slug = 'digitacao'): Promise<string | null> {
  try {
    const record = await pb
      .collection('lab_configs')
      .getFirstListItem<{ id: string }>(`lab_slug = "${slug}"`, { requestKey: null })
    return record?.id || null
  } catch {
    return null
  }
}

export async function getLabConfig(slug = 'digitacao'): Promise<LabConfigRecord> {
  try {
    const record = await pb
      .collection('lab_configs')
      .getFirstListItem<LabConfigRecord>(`lab_slug = "${slug}"`, { requestKey: null })
    return record
  } catch (_err) {
    // Se não existir, tenta criar com padrões
    try {
      const created = await pb.collection('lab_configs').create<LabConfigRecord>({
        lab_slug: slug,
        name: 'Lab de Digitação CtOnline',
        default_class: 'Turma Alpha — Digitação Profissional',
        description:
          'Laboratório prático de digitação com teclado virtual ABNT2 e métricas em tempo real.',
        is_published: true,
        levels: DEFAULT_LAB_LEVELS,
        config: DEFAULT_LAB_CONFIG_DATA,
      })
      return created
    } catch (_createErr) {
      // Retorna fallback local (somente leitura; save real resolve o id pelo slug)
      return {
        id: 'fallback_digitacao',
        lab_slug: slug,
        name: 'Lab de Digitação CtOnline',
        default_class: 'Turma Alpha — Digitação Profissional',
        description:
          'Laboratório prático de digitação com teclado virtual ABNT2 e métricas em tempo real.',
        is_published: true,
        levels: DEFAULT_LAB_LEVELS,
        config: DEFAULT_LAB_CONFIG_DATA,
      }
    }
  }
}

export async function saveLabConfig(
  id: string,
  data: Partial<LabConfigRecord>,
): Promise<LabConfigRecord> {
  // Ids 'fallback_*' são locais: rebusca o registro real pelo slug antes de
  // decidir entre update e create (nunca criar às cegas — índice único).
  let targetId = id && !id.startsWith('fallback_') ? id : null
  if (!targetId) {
    targetId = await findLabConfigIdBySlug(data.lab_slug || 'digitacao')
  }
  if (targetId) {
    const updated = await pb.collection('lab_configs').update<LabConfigRecord>(targetId, data)
    return updated
  }
  const created = await pb.collection('lab_configs').create<LabConfigRecord>(data)
  return created
}

export async function listLabEventLogs(
  labSlug = 'digitacao',
  limit = 50,
): Promise<LabEventLogRecord[]> {
  try {
    const result = await pb.collection('lab_event_logs').getList<LabEventLogRecord>(1, limit, {
      filter: `lab_id = "${labSlug}" || lab_id = ""`,
      sort: '-created',
    })
    return result.items
  } catch (err) {
    console.error('Falha ao listar lab_event_logs:', err)
    return []
  }
}

export async function clearLabEventLogs(labSlug = 'digitacao'): Promise<void> {
  try {
    const list = await listLabEventLogs(labSlug, 100)
    for (const item of list) {
      await pb.collection('lab_event_logs').delete(item.id)
    }
  } catch (err) {
    console.error('Falha ao limpar lab_event_logs:', err)
  }
}

export async function testLabWebhook(payload: {
  lab_slug?: string
  event?: string
  simulated?: boolean
  webhook_url?: string
  payload?: any
}): Promise<{
  success: boolean
  request_id: string
  simulated: boolean
  status_code: number
  delivery_info: any
  payload: any
}> {
  const backendBase = import.meta.env.VITE_POCKETBASE_URL || ''
  const url = `${backendBase}/backend/v1/lab/test-webhook`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(pb.authStore.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(`Falha ao testar webhook: HTTP ${res.status}`)
  }
  return res.json()
}

export interface LabPracticeMaterialRecord {
  id: string
  lab_slug: string
  title: string
  category?: string
  program_name?: string
  level: 'iniciante' | 'intermediario' | 'avancado' | string
  content: string
  min_wpm?: number
  min_accuracy?: number
  active?: boolean
  order?: number
  created?: string
  updated?: string
}

export async function listLabPracticeMaterials(
  labSlug = 'digitacao',
  onlyActive = false,
): Promise<LabPracticeMaterialRecord[]> {
  try {
    const filter = onlyActive
      ? `lab_slug = '${labSlug}' && active = true`
      : `lab_slug = '${labSlug}'`
    const records = await pb
      .collection('lab_practice_materials')
      .getFullList<LabPracticeMaterialRecord>({
        filter,
        sort: 'order,created',
        requestKey: null,
      })
    return records
  } catch (err) {
    console.warn('Erro ao listar materiais de prática do lab:', err)
    return []
  }
}

export async function saveLabPracticeMaterial(
  data: Partial<LabPracticeMaterialRecord> & { title: string; content: string; level: string },
): Promise<LabPracticeMaterialRecord> {
  const labSlug = data.lab_slug || 'digitacao'
  const payload = {
    lab_slug: labSlug,
    title: data.title.trim(),
    category: data.category?.trim() || 'Material do Curso',
    program_name: data.program_name?.trim() || 'Linha Guia',
    level: data.level || 'iniciante',
    content: data.content.trim(),
    min_wpm: Number(data.min_wpm) || 20,
    min_accuracy: Number(data.min_accuracy) || 90,
    active: data.active !== false,
    order: Number(data.order) || 1,
  }

  if (data.id) {
    return await pb
      .collection('lab_practice_materials')
      .update<LabPracticeMaterialRecord>(data.id, payload)
  }
  return await pb.collection('lab_practice_materials').create<LabPracticeMaterialRecord>(payload)
}

export async function deleteLabPracticeMaterial(id: string): Promise<void> {
  await pb.collection('lab_practice_materials').delete(id)
}

export interface LabRbacRoleRecord {
  id: string
  role: string
  label: string
  permissions: string[]
  order?: number
  created?: string
  updated?: string
}

export interface LabProgramRecord {
  id: string
  lab_slug: string
  name: string
  total_modules: number
  lessons_count: number
  active: boolean
  order?: number
  created?: string
  updated?: string
}

export const DEFAULT_RBAC_ROLES: LabRolePermission[] = [
  { role: 'admin_master', label: 'Admin Master', permissions: ['all'] },
  {
    role: 'admin',
    label: 'Administrador',
    permissions: ['edit_config', 'view_logs', 'publish'],
  },
  {
    role: 'instructor',
    label: 'Professor / Instrutor',
    permissions: ['view_pedagogico', 'edit_pedagogico'],
  },
  {
    role: 'pedagogico',
    label: 'Coordenação Pedagógica',
    permissions: ['edit_ementa', 'edit_criterios'],
  },
  { role: 'student', label: 'Aluno', permissions: ['run_lab', 'view_ranking'] },
  { role: 'visitor', label: 'Visitante', permissions: ['preview_only'] },
]

export const ALL_AVAILABLE_PERMISSIONS: { key: string; label: string; description: string }[] = [
  { key: 'all', label: 'Acesso Total (all)', description: 'Superusuário com todas as permissões' },
  {
    key: 'edit_config',
    label: 'Editar Configurações',
    description: 'Permite alterar configurações do lab',
  },
  {
    key: 'view_logs',
    label: 'Visualizar Logs',
    description: 'Acesso aos logs de auditoria e webhooks',
  },
  { key: 'publish', label: 'Publicar Laboratório', description: 'Alternar status público/privado' },
  {
    key: 'view_pedagogico',
    label: 'Ver Conteúdo Pedagógico',
    description: 'Consultar ementas e critérios',
  },
  {
    key: 'edit_pedagogico',
    label: 'Editar Pedagógico',
    description: 'Alterar materiais e metodologia',
  },
  { key: 'edit_ementa', label: 'Editar Ementa', description: 'Atualizar ementa e bibliografia' },
  {
    key: 'edit_criterios',
    label: 'Editar Critérios',
    description: 'Alterar regras de avaliação e notas',
  },
  { key: 'run_lab', label: 'Executar Laboratório', description: 'Praticar sessões de digitação' },
  {
    key: 'view_ranking',
    label: 'Visualizar Ranking',
    description: 'Acesso ao placar de líderes da turma',
  },
  {
    key: 'preview_only',
    label: 'Somente Pré-visualização',
    description: 'Visualizar sem gravar progresso',
  },
]

export async function listLabRbacRoles(): Promise<LabRbacRoleRecord[]> {
  try {
    const list = await pb.collection('lab_rbac_roles').getFullList<LabRbacRoleRecord>({
      sort: 'order',
      requestKey: null,
    })
    return list
  } catch (err) {
    console.warn('Erro ao listar lab_rbac_roles:', err)
    return []
  }
}

export async function saveLabRbacRole(
  role: string,
  data: Partial<LabRbacRoleRecord>,
): Promise<LabRbacRoleRecord> {
  try {
    const existing = await pb
      .collection('lab_rbac_roles')
      .getFirstListItem<LabRbacRoleRecord>(`role = "${role}"`, { requestKey: null })
    return await pb.collection('lab_rbac_roles').update<LabRbacRoleRecord>(existing.id, data)
  } catch {
    return await pb.collection('lab_rbac_roles').create<LabRbacRoleRecord>({
      role,
      label: data.label || role,
      permissions: data.permissions || [],
      order: data.order ?? 99,
    })
  }
}

export async function saveAllLabRbacRoles(roles: LabRolePermission[]): Promise<void> {
  for (let i = 0; i < roles.length; i++) {
    const r = roles[i]
    await saveLabRbacRole(r.role, {
      label: r.label,
      permissions: r.permissions,
      order: i + 1,
    })
  }
}

export async function listLabPrograms(labSlug = 'digitacao'): Promise<LabProgramRecord[]> {
  try {
    const list = await pb.collection('lab_programs').getFullList<LabProgramRecord>({
      filter: `lab_slug = "${labSlug}"`,
      sort: 'order',
      requestKey: null,
    })
    return list
  } catch (err) {
    console.warn('Erro ao listar lab_programs:', err)
    return []
  }
}

export async function saveAllLabPrograms(
  labSlug: string,
  programs: LabProgramItem[],
): Promise<void> {
  try {
    const existing = await pb.collection('lab_programs').getFullList<LabProgramRecord>({
      filter: `lab_slug = "${labSlug}"`,
      requestKey: null,
    })

    const existingById = new Map(existing.map((e) => [e.id, e]))
    const existingByName = new Map(existing.map((e) => [e.name, e]))

    for (let i = 0; i < programs.length; i++) {
      const p = programs[i]
      const match = (p.id && existingById.get(p.id)) || existingByName.get(p.name) || existing[i]

      const payload = {
        lab_slug: labSlug,
        name: p.name,
        total_modules: Number(p.total_modules) || 1,
        lessons_count: Number(p.lessons_count) || 1,
        active: p.active !== false,
        order: i + 1,
      }

      if (match) {
        await pb.collection('lab_programs').update(match.id, payload)
        existingById.delete(match.id)
      } else {
        await pb.collection('lab_programs').create(payload)
      }
    }

    // Remove programas excluídos que existiam antes
    for (const [remId] of existingById) {
      if (!programs.some((p) => p.id === remId)) {
        try {
          await pb.collection('lab_programs').delete(remId)
        } catch (_) {
          /* ignore */
        }
      }
    }
  } catch (err) {
    console.warn('Erro ao sincronizar lab_programs:', err)
  }
}

export async function restoreLabDefaults(labSlug = 'digitacao'): Promise<LabConfigRecord> {
  const seedRoles = DEFAULT_RBAC_ROLES
  await saveAllLabRbacRoles(seedRoles)
  await saveAllLabPrograms(labSlug, DEFAULT_LAB_CONFIG_DATA.programas)

  const payload: Partial<LabConfigRecord> = {
    lab_slug: labSlug,
    name: 'Lab de Digitação CtOnline',
    default_class: 'Turma Alpha — Digitação Profissional',
    description:
      'Laboratório prático de digitação com teclado virtual ABNT2, métricas em tempo real (WPM, precisão) e gamificação completa.',
    is_published: true,
    levels: DEFAULT_LAB_LEVELS,
    config: DEFAULT_LAB_CONFIG_DATA,
  }

  const existing = await getLabConfig(labSlug)
  return await saveLabConfig(existing.id, payload)
}

export interface LabRealtimeMetrics {
  programas_count: number
  modulos_count: number
  licoes_count: number
  recursos_ativos_count: number
}

export async function calculateLabRealtimeMetrics(
  configData: LabConfigData,
  labSlug = 'digitacao',
): Promise<LabRealtimeMetrics> {
  let programas_count = configData.programas?.length || 4
  let modulos_count = 0
  let licoes_count = 0

  // Consulta programas reais na coleção lab_programs caso existam
  try {
    const realPrograms = await pb.collection('lab_programs').getFullList<LabProgramRecord>({
      filter: `lab_slug = "${labSlug}"`,
      requestKey: null,
    })
    if (realPrograms.length > 0) {
      programas_count = realPrograms.length
      modulos_count = realPrograms.reduce((acc, p) => acc + (p.total_modules || 0), 0)
      licoes_count = realPrograms.reduce((acc, p) => acc + (p.lessons_count || 0), 0)
    } else if (configData.programas) {
      for (const prog of configData.programas) {
        modulos_count += prog.total_modules || 0
        licoes_count += prog.lessons_count || 0
      }
    }
  } catch {
    if (configData.programas) {
      for (const prog of configData.programas) {
        modulos_count += prog.total_modules || 0
        licoes_count += prog.lessons_count || 0
      }
    }
  }

  // Se licoes_count ainda for 0, busca contagem real de classroom_lessons
  try {
    const lessonsCount = await pb
      .collection('classroom_lessons')
      .getList(1, 1, { requestKey: null })
    if (lessonsCount.totalItems > 0 && licoes_count === 0) {
      licoes_count = lessonsCount.totalItems
    }
  } catch {
    /* intentionally ignored */
  }

  // Contagem de recursos ativos
  let recursosAtivos = 0
  const r = configData.recursos || DEFAULT_LAB_CONFIG_DATA.recursos
  if (r.cronometro?.enabled) recursosAtivos++
  if (r.teclado_virtual?.enabled) recursosAtivos++
  if (r.sons_audio?.enabled) recursosAtivos++
  if (r.sessao_fluxo?.auto_advance) recursosAtivos++
  if (r.acessibilidade?.high_contrast) recursosAtivos++
  if (r.conectividade?.offline_mode) recursosAtivos++
  if (configData.avancado?.lms_integration) recursosAtivos++
  if (configData.avancado?.whatsapp_alerts) recursosAtivos++
  if (configData.gamificacao?.badges_enabled) recursosAtivos++
  if (configData.gamificacao?.streaks_enabled) recursosAtivos++

  return {
    programas_count: programas_count || 4,
    modulos_count: modulos_count || 16,
    licoes_count: licoes_count || 64,
    recursos_ativos_count: recursosAtivos || 10,
  }
}
