import type { RecordModel } from 'pocketbase'

export type UserRole =
  | 'visitante'
  | 'estudante'
  | 'estudante_premium'
  | 'professor'
  | 'vendedor'
  | 'admin_master'

export type CustomAvatarConfig = {
  bg_gradient?: string
  bg_color?: string
  shape?: 'circle' | 'rounded'
  icon?: string // emoji ou nome de ícone (ex: '🎓', '🚀', '💡', '🔥', '🦊', '⭐', '💻', '🎨')
  image_url?: string
}

export type UserRecord = RecordModel & {
  name: string
  email?: string
  avatar?: string
  avatar_config?: CustomAvatarConfig
  is_online?: boolean
  role?: UserRole | 'admin' | 'member'
  disabled?: boolean
  phone?: string
  xp_month: number
  xp_total: number
  level: number
  streak: number
  bio?: string
  referral_code?: string
  custom_invite_message?: string
  topics?: string[]
}

export type StudyMaterialType = 'PDF' | 'Resumo' | 'Embed' | 'HTML'
export type StudyMaterialTrack =
  | 'Português'
  | 'Matemática'
  | 'Redação'
  | 'Informática'
  | 'Metodologia & Rotina'
  | 'Geral'

export type StudyMaterialRecord = RecordModel & {
  title: string
  description?: string
  track: StudyMaterialTrack
  type: StudyMaterialType
  file?: string
  external_url?: string
  file_size_bytes?: number
  file_size_formatted?: string
  downloads_count?: number
  uploaded_by?: string
  status?: 'ativo' | 'rascunho'
  html_content?: string
  published?: boolean
  is_premium?: boolean
  premium_teaser?: string
  lesson?: string
  expand?: {
    uploaded_by?: UserRecord
    lesson?: ClassLessonRecord
  }
}

export type ReferralStatus = 'concluido' | 'cancelado'

export type ReferralRecord = RecordModel & {
  referrer: string
  referred: string
  referral_code: string
  xp_referrer?: number
  xp_referred?: number
  status: ReferralStatus
  expand?: {
    referrer?: UserRecord
    referred?: UserRecord
  }
}

export type AmbassadorLevelKey = 'aspirante' | 'bronze' | 'prata' | 'ouro' | 'diamante'

export type AmbassadorMilestoneRecord = RecordModel & {
  user: string
  level_key: 'bronze' | 'prata' | 'ouro' | 'diamante'
  level_title: string
  friends_threshold: number
  bonus_xp: number
  awarded_at?: string
}

export type AmbassadorTierConfig = {
  key: AmbassadorLevelKey
  title: string
  minFriends: number
  maxFriends: number | null
  bonusXp: number
  badgeColor: string
  bgGradient: string
  textColor: string
  borderColor: string
  iconName: string
}

export type ReferralLookupResult = {
  valid: boolean
  code: string
  referrer_id: string
  referrer_name: string
  custom_invite_message?: string
  bonus_xp_referrer: number
  bonus_xp_referred: number
}

export type ReferralClaimResult = {
  success: boolean
  referral_id: string
  referrer_name: string
  xp_referrer: number
  xp_referred: number
}

export type CalendarUnifiedItemType = 'event' | 'challenge' | 'goal'

export type CalendarUnifiedItem = {
  id: string
  type: CalendarUnifiedItemType
  title: string
  description?: string
  date: string // ISO string or YYYY-MM-DD
  endDate?: string
  track?: string
  category?: string
  targetUrl: string
  actionLabel: string
  highlight?: boolean
  isConfirmed?: boolean
  isCompleted?: boolean
  daysRemaining?: number
  hoursRemaining?: number
  badgeText: string
  badgeColor: string
}

export type PostStatus = 'publicado' | 'pendente' | 'reprovado' | 'rascunho' | 'agendado'

export type DuelPostData = {
  duel_friend_id: string
  duel_friend_name: string
  duel_friend_avatar?: string
  user_name: string
  user_avatar?: string
  user_weekly_xp: number
  friend_weekly_xp: number
  xp_difference: number
  user_leading: boolean
  is_tied: boolean
  friendship_id?: string
}

export type PostLayoutType = 'editorial' | 'magazine' | 'minimal' | 'hero'
export type PostVisibility = 'public' | 'members' | 'premium'

export interface PostBlockQuizConfig {
  quiz_id?: string
  title?: string
  description?: string
  track?: string
  difficulty?: string
  xp_reward?: number
  options?: Array<{ id: string; text: string; is_correct?: boolean }>
  poll_id?: string // para enquetes rápidas com contagem de votos
}

export interface PostBlockNpsConfig {
  survey_id?: string
  title?: string
  question?: string
  category?: string
  target_slug?: string
  avg_score?: number
  responses_count?: number
}

export interface PostBlockCourseConfig {
  course_id?: string
  course_slug: string
  title: string
  description?: string
  price?: number
  cover_image?: string
  accent_color?: string
  tag?: string
}

export interface PostBlockReferralConfig {
  title?: string
  description?: string
  reward_text?: string
  code_preview?: string
  banner_url?: string
  action_label?: string
}

export interface PostBlockIframeToolConfig {
  tool: 'anki' | 'linkedin' | 'github' | 'gdrive' | 'gslides' | 'custom'
  title: string
  url: string
  height?: number
  description?: string
}

export interface PostBlockItem {
  id: string
  type:
    | 'paragraph'
    | 'heading'
    | 'list'
    | 'quote'
    | 'image'
    | 'video'
    | 'divider'
    | 'cta'
    | 'code'
    | 'callout'
    | 'quiz'
    | 'nps'
    | 'course'
    | 'referral'
    | 'iframe_tool'
    | 'embed'
  content?: string
  title?: string
  items?: string[]
  url?: string
  caption?: string
  style?: string
  buttonText?: string
  buttonUrl?: string
  config?:
    | PostBlockQuizConfig
    | PostBlockNpsConfig
    | PostBlockCourseConfig
    | PostBlockReferralConfig
    | PostBlockIframeToolConfig
    | Record<string, unknown>
}

export interface NpsSurveyRecord {
  id: string
  title: string
  description?: string
  question: string
  category?: 'geral' | 'curso' | 'plataforma' | 'atendimento' | 'evento' | string
  active?: boolean
  target_slug?: string
  responses_count?: number
  avg_score?: number
  created: string
  updated: string
}

export type NpsResponseRecord = RecordModel & {
  survey?: string
  user?: string
  score: number
  feedback?: string
  comentario?: string
  comment?: string
  visitor_identifier?: string
  respondent_name?: string
  respondent_email?: string
  category?: string
  created: string
  updated: string
  expand?: {
    survey?: NpsSurveyRecord
    user?: UserRecord
  }
}

export interface PostEmbedItem {
  id: string
  type: 'youtube' | 'vimeo' | 'spotify' | 'instagram' | 'twitter' | 'custom'
  url: string
  caption?: string
  /** Largura salva (px) da incorporação nativa; ausente = responsiva 16:9 */
  embed_width?: number
  /** Altura salva (px) da incorporação nativa; ausente = responsiva 16:9 */
  embed_height?: number
}

export interface PostBroadcastStatus {
  email_sent?: boolean
  email_count?: number
  push_sent?: boolean
  push_count?: number
  whatsapp_ready?: boolean
  dispatched_at?: string
}

export interface CommunityRuleItem {
  id?: string
  title: string
  description: string
}

export type CommunityRecord = RecordModel & {
  name: string
  display_name?: string
  slug: string
  description?: string
  theme_color?: string
  icon?: string
  banner?: string
  avatar?: string
  icon_url?: string
  cover_url?: string
  rules?: CommunityRuleItem[]
  creator?: string
  members_count?: number
  is_official?: boolean
  expand?: {
    creator?: UserRecord
  }
}

export type CommunityMemberRecord = RecordModel & {
  community: string
  user: string
  role?: string
  expand?: {
    community?: CommunityRecord
    user?: UserRecord
  }
}

export interface PortalLogoConfig {
  url?: string
  alt?: string
  updated_at?: string
}

export type FeedShareChannel =
  | 'copiar_link'
  | 'whatsapp'
  | 'telegram'
  | 'facebook'
  | 'twitter'
  | 'linkedin'
  | 'instagram'
  | 'pinterest'
  | 'reddit'
  | 'email'
  | 'incorporar'
  | 'native'
  | 'mais'

export type FeedShareEventRecord = RecordModel & {
  post: string
  shared_by?: string
  channel: FeedShareChannel
  share_url?: string
}

export type UserPostHistoryRecord = RecordModel & {
  user: string
  post: string
  expand?: {
    post?: PostRecord
  }
}

export type PostRecord = RecordModel & {
  author: string
  content: string
  title?: string
  subtitle?: string
  slug?: string
  layout?: PostLayoutType
  summary?: string
  cover_image?: string
  blocks?: PostBlockItem[]
  content_blocks?: PostBlockItem[]
  embeds?: PostEmbedItem[]
  seo_title?: string
  seo_description?: string
  meta_title?: string
  meta_description?: string
  keywords?: string
  og_title?: string
  og_description?: string
  og_image?: string
  twitter_title?: string
  twitter_description?: string
  twitter_image?: string
  lead_capture_enabled?: boolean
  lead_capture_title?: string
  lead_capture_cta?: string
  lead_capture_tag?: string
  lead_capture_config?: Record<string, unknown>
  visibility?: PostVisibility
  pin_to_top?: boolean
  pin_order?: number
  promoted_course?: string
  poll?: string[]
  poll_votes_count?: number
  poll_options?: string[]
  poll_type?: 'single' | 'multiple'
  poll_closed?: boolean
  poll_ends_at?: string
  hidden?: boolean
  allow_comments?: boolean
  auto_broadcast_on_publish?: boolean
  broadcast_status?: PostBroadcastStatus
  advanced_settings?: Record<string, unknown>
  published_at?: string
  scheduled_at?: string
  image?: string
  community?: string
  likes_count: number
  shares_count?: number
  views_count?: number
  status?: PostStatus
  post_type?: 'regular' | 'certificate' | 'duel' | 'playbook'
  playbook_summary?: {
    course_name?: string
    area?: string
    goal?: string
    completed_modules?: number
    total_modules?: number
    completed_lessons?: number
    total_lessons?: number
    playbook_id?: string
  }
  certificate?: string
  certificate_code?: string
  certificate_track?: string
  duel_friend?: string
  duel_user_xp?: number
  duel_friend_xp?: number
  duel_data?: DuelPostData
  expand?: {
    author?: UserRecord
    certificate?: CertificateRecord
    duel_friend?: UserRecord
    community?: CommunityRecord
    promoted_course?: CourseRecord
  }
  liked?: boolean
  comments_count?: number
}

export type CommentStatus = 'pendente' | 'aprovado' | 'rejeitado'

export type CommentRecord = RecordModel & {
  post: string
  author: string
  content: string
  status?: CommentStatus
  parent?: string
  likes_count?: number
  liked?: boolean
  expand?: {
    author?: UserRecord
    parent?: CommentRecord
    post?: PostRecord
  }
}

export type MissionRecord = RecordModel & {
  user: string
  title: string
  progress: number
  target: number
  xp_reward: number
  done: boolean
}

export type EventRecord = RecordModel & {
  title: string
  description: string
  date: string
  type: 'Live' | 'Workshop' | 'Comemoração'
  cover?: string
  attendees: string[]
}

export type GroupRecord = RecordModel & {
  name: string
  description: string
  members: string[]
  owner: string
  is_private?: boolean
  pinned_announcement?: string
  pinned_announcement_author?: string
  pinned_announcement_at?: string
  expand?: {
    owner?: UserRecord
    pinned_announcement_author?: UserRecord
  }
}

export type GroupInviteStatus = 'pending' | 'accepted' | 'rejected'

export type GroupInviteRecord = RecordModel & {
  group: string
  inviter: string
  invitee: string
  status: GroupInviteStatus
  expand?: {
    group?: GroupRecord
    inviter?: UserRecord
    invitee?: UserRecord
  }
}

export type GroupMessageRecord = RecordModel & {
  group: string
  author: string
  content: string
  is_pinned?: boolean
  pinned_by?: string
  pinned_at?: string
  expand?: {
    author?: UserRecord
    group?: GroupRecord
    pinned_by?: UserRecord
  }
}

export type OnboardingStepId =
  | 'welcome_video'
  | 'profile'
  | 'mood'
  | 'feed_post'
  | 'like_post'
  | 'study_group'
  | 'classroom_lesson'
  | 'quiz_attempt'
  | 'event_attendance'
  | 'friendship'
  | 'ai_assistant'

export type OnboardingStep = {
  id: OnboardingStepId
  title: string
  description: string
  actionUrl: string
  actionLabel: string
  completed: boolean
  icon: string
}

export type UserOnboardingRecord = RecordModel & {
  user: string
  completed: boolean
  completed_at?: string
  reward_claimed: boolean
  dismissed: boolean
  completed_steps?: OnboardingStepId[]
}

export type RewardRecord = RecordModel & {
  name: string
  description: string
  xp_cost: number
  icon: string
  stock?: number
  active?: boolean
}

export type RedemptionStatus = 'pendente' | 'concluido' | 'cancelado'

export type RedemptionRecord = RecordModel & {
  user: string
  reward: string
  status?: RedemptionStatus
  expand?: { reward?: RewardRecord; user?: UserRecord }
}

export type CertificateRecord = RecordModel & {
  user: string
  track: LessonTrack | string
  user_name: string
  duration_hours: number
  issued_at: string
  code: string
  lessons_count: number
  student_name?: string
  course_title?: string
  course?: string
  score?: number
}

export type CourseCertificateRecord = RecordModel & {
  user: string
  course: string
  code: string
  issued_at?: string
  emailed_at?: string
  score?: number
  student_name?: string
  course_title?: string
  instructor_name?: string
  track?: string
  duration_hours?: number
  certificate_type?: 'curso' | 'aula'
  lesson?: string
  lesson_title?: string
  metadata?: Record<string, any>
  expand?: {
    user?: UserRecord
    course?: CourseRecord
    lesson?: ClassLessonRecord
  }
}

export type AppSettingRecord = RecordModel & {
  key: string
  value_bool?: boolean
  value_text?: string
  description?: string
}

export type UserPostStateRecord = RecordModel & {
  user: string
  post: string
  saved?: boolean
  hidden?: boolean
  following?: boolean
}

export type SavedPostRecord = RecordModel & {
  user: string
  post: string
  expand?: {
    post?: PostRecord
    user?: UserRecord
  }
}

export type PostAiFilterType = 'all' | 'ai_generated' | 'original' | 'for_you' | 'ai_highlight'

export interface PostSearchFilters {
  query?: string
  authorId?: string
  tag?: string
  communityId?: string
  period?: '24h' | '7d' | '30d' | 'custom' | 'all'
  /** Data inicial do período personalizado (YYYY-MM-DD), usada quando period = 'custom' */
  customDateStart?: string
  /** Data final do período personalizado (YYYY-MM-DD), usada quando period = 'custom' */
  customDateEnd?: string
  sort?: 'recent' | 'relevant' | 'top_voted' | 'top_viewed'
  mediaOnly?: boolean
  hasInteractions?: boolean
  aiFilter?: PostAiFilterType
  aiTopic?: string
  typeChip?: 'all' | 'courses' | 'polls' | 'images' | 'pinned' | 'unanswered' | 'interactions'
  /** Tipos de conteúdo selecionados (multi-seleção); vazio/ausente = todos */
  contentTypes?: PostContentType[]
}

/**
 * Tipos de conteúdo reais dos posts do feed, derivados dos campos existentes
 * da coleção `posts` (image/cover_image, embeds, blocks, post_type, promoted_course).
 */
export type PostContentType = 'texto' | 'imagem' | 'video' | 'enquete' | 'conquista' | 'curso'

export type AchievementRecord = RecordModel & {
  user: string
  key: string
  label: string
  xp_reward: number
  unlocked_at?: string
}

export type BadgeCriterionType =
  | 'xp_total'
  | 'lessons_completed'
  | 'typing_sessions'
  | 'quiz_attempts'
  | 'streak_days'
  | 'posts_count'
  | 'comments_count'
  | 'certificates_count'
  | 'courses_completed'
  | 'tracks_completed'

export type BadgeTier = 'bronze' | 'prata' | 'ouro' | 'diamante'

export type BadgeRecord = RecordModel & {
  user?: string
  key: string
  label: string
  nome?: string
  description?: string
  icon?: string
  color: string
  criterion_type?: BadgeCriterionType
  target_value?: number
  tier?: BadgeTier
  xp_reward?: number
  active?: boolean
}

export type UserBadgeRecord = RecordModel & {
  user: string
  badge: string
  earned_at?: string
  expand?: {
    badge?: BadgeRecord
    user?: UserRecord
  }
}

export type MoodValue = 'muito-triste' | 'triste' | 'neutro' | 'feliz' | 'muito-feliz'

export type MoodRecord = RecordModel & {
  user: string
  mood: MoodValue
  note?: string
  date: string
}

export type ImportantDateRecord = RecordModel & {
  title: string
  date: string
}

export type NotificationRecord = RecordModel & {
  user: string
  title: string
  body?: string
  read: boolean
  type?: string
  link?: string
}

export type ChatRoomRecord = RecordModel & {
  name: string
  description?: string
  icon?: string
  active?: boolean
  order?: number
}

export type ChatMessageRecord = RecordModel & {
  user: string
  role?: 'user' | 'assistant'
  content?: string
  room?: string
  message?: string
  expand?: {
    user?: UserRecord
  }
}

export type LessonTrack =
  | 'Português'
  | 'Matemática'
  | 'Redação'
  | 'Informática'
  | 'Metodologia & Rotina'

export type QuizTrack = LessonTrack | 'Geral'

export type LessonProgressStatus = 'nao_iniciada' | 'em_andamento' | 'concluida'

export type LessonEmbedMediaType =
  | 'youtube'
  | 'tiktok'
  | 'instagram'
  | 'twitter'
  | 'audio'
  | 'vimeo'
  | 'custom'

export interface LessonEmbedItem {
  id: string
  type: LessonEmbedMediaType
  url: string
  title?: string
  start_time?: string
  end_time?: string
  notes?: string
  caption_url?: string
}

export interface LessonLabTask {
  id: string
  title: string
  instruction: string
  expected_result?: string
  points?: number
}

export interface LessonLabSkillsSection {
  meta?: string
  descricao?: string
  tarefas?: string[]
}

export interface LessonLabPortfolioAsset {
  entrega_principal?: string
  tarefas?: string[]
  entregas_adicionais?: string[]
}

export interface LessonLabScriptsTemplates {
  script_whatsapp?: string
  modelo_proposta?: string
  roteiro_reels?: string
  texto_card?: string
  mensagem_padrao?: string
  bio_sugerida?: string
}

export interface LessonLabBonusItem {
  id?: string
  titulo: string
  descricao?: string
  tipo?: string
  link_ou_anexo?: string
}

export interface LessonLabAdvancedContentItem {
  id?: string
  titulo: string
  conteudo?: string
  tipo?: string
  url?: string
}

export interface LessonLabConfig {
  enabled: boolean
  title?: string
  description?: string
  instructions?: string
  estimated_minutes?: number
  tasks: LessonLabTask[]
  starter_code_or_data?: string
  solution_notes?: string
  // Refino IA Avançada
  technical_skills?: LessonLabSkillsSection
  commercial_application?: LessonLabSkillsSection
  portfolio_asset?: LessonLabPortfolioAsset
  scripts_templates?: LessonLabScriptsTemplates
  weekly_pace?: string
  bonus_content?: LessonLabBonusItem[]
  advanced_content?: LessonLabAdvancedContentItem[]
}

export interface LessonQuizQuestionOption {
  id: string
  text: string
}

export interface LessonQuizQuestionItem {
  id: string
  statement: string
  options: LessonQuizQuestionOption[]
  correct_option: string
  explanation?: string
  points?: number
}

export interface LessonQuizConfig {
  enabled?: boolean
  passing_score_percent?: number
  questions: LessonQuizQuestionItem[]
}

export interface LessonExternalLinkItem {
  id: string
  title: string
  url: string
  category?: string
}

export interface LessonScormConfig {
  package_name?: string
  file_name?: string
  file_url?: string
  version?: '1.2' | '2004'
  entry_url?: string
  manifest_valid?: boolean
  uploaded_at?: string
}

export interface LessonLabAuditResult {
  errors: number
  warnings: number
  issues: string[]
  passed: boolean
  total_points: number
  has_checklist: boolean
  has_prohibited_terms: boolean
}

export interface LessonLabHistoryRecord extends RecordModel {
  lesson?: string
  user?: string
  type: string
  summary: string
  prompt?: string
  lab_config_snapshot?: LessonLabConfig
  audit_result?: LessonLabAuditResult
}

export interface LessonGenerationHistoryItem {
  id: string
  timestamp: string
  type: string
  prompt?: string
  summary: string
  lab_config_snapshot?: LessonLabConfig
  audit_result?: LessonLabAuditResult
}

export type ClassroomLessonRecord = RecordModel & {
  title: string
  description: string
  order: number
  duration_minutes: number
  track: LessonTrack
  material_url?: string
  video_url?: string
  video_file?: string
  pdf_file?: string
  caption_url?: string
  published: boolean
  content?: string
  course_id?: string
  module_id?: string
  embeds?: LessonEmbedItem[]
  lab_config?: LessonLabConfig
  quiz_config?: LessonQuizConfig
  scorm_config?: LessonScormConfig
  scorm_file?: string
  external_links?: LessonExternalLinkItem[]
  tags?: string[]
  admin_notes?: string
  is_premium?: boolean
  premium_min_plan?: string
  premium_min_xp?: number
  premium_lock_message?: string
  materials?: CourseBonusItem[]
  footnotes?: string[]
  premium_features?: LessonPremiumFeaturesConfig
  lesson_structure?: LessonStructureConfig
}

export type LessonObjectiveItem = {
  id?: string
  text: string
}

export type LessonResourceItem = {
  id?: string
  type: 'video' | 'file' | 'checklist' | 'link'
  title: string
  url?: string
  description?: string
}

export type LessonStructureConfig = {
  module_name?: string
  lesson_index?: number
  total_lessons?: number
  objectives?: string[]
  pro_tip?: string
  lesson_goal?: string
  tabs?: {
    technical_practice?: string
    market_application?: string
    portfolio_asset?: string
  }
  applied_exercise?: string
  resources?: {
    video_tutorial?: {
      title?: string
      url?: string
      duration?: string
    }
    model_file?: {
      title?: string
      url?: string
      size?: string
    }
    delivery_checklist?: {
      title?: string
      items?: string[]
    }
  }
}

export interface LessonFlashcardItem {
  id: string
  question: string
  answer: string
  image_url?: string
  audio_url?: string
  is_quiz?: boolean
  quiz_options?: string[]
  correct_option_index?: number
}

export interface LessonCodeSnippetConfig {
  code: string
  language?: string
  title?: string
}

export type PremiumFeatureKey =
  | 'escritor_ia'
  | 'imagem_ia'
  | 'recomendacao'
  | 'enquete'
  | 'impulsionar'
  | 'paywall'
  | 'indicacao'
  | 'produto'
  | 'rss_feed'
  | 'html_css'
  | 'flashcards'
  | 'code_block'

export type LessonPremiumFeaturesConfig = {
  active_features?: PremiumFeatureKey[]
  html_css?: {
    code?: string
    css?: string
  }
  enquete?: {
    question?: string
    options?: string[]
    poll_id?: string
  }
  flashcards?: {
    title?: string
    cards?: LessonFlashcardItem[]
  }
  code_block?: LessonCodeSnippetConfig
  paywall?: {
    price?: number
    plan_required?: string
    message?: string
  }
  escritor_ia?: {
    prompt?: string
    output?: string
  }
  imagem_ia?: {
    prompt?: string
    image_url?: string
  }
  recomendacao?: {
    title?: string
    link?: string
    description?: string
  }
  impulsionar?: {
    target_xp?: number
    badge_label?: string
  }
  indicacao?: {
    bonus_xp?: number
    campaign_name?: string
  }
  produto?: {
    title?: string
    price?: number
    cta_url?: string
    cta_label?: string
  }
  rss_feed?: {
    feed_url?: string
    max_items?: number
  }
}

export type LessonProgressRecord = RecordModel & {
  lesson: string
  user: string
  status: LessonProgressStatus
  completed_at?: string
  expand?: {
    lesson?: ClassroomLessonRecord
  }
}

export type UserSettingsRecord = RecordModel & {
  user: string
  notify_feed: boolean
  notify_events: boolean
  notify_weekly_report?: boolean
  notify_event_broadcast?: boolean
  notify_event_reminder_24h?: boolean
  notify_whatsapp?: boolean
  last_reengagement_email_at?: string
  accent: 'violeta' | 'rosa' | 'oceano'
  brand_glow_tone?: 'violet' | 'pink'
  push_enabled?: boolean
  color_theme?: string
  font_size?: string
}

export type WhatsAppStatusResponse = {
  connected: boolean
  endpoint: string
  profile_name: string
  sender_phone: string
  phone_number_id: string
  bsuid: string
  contact_attribute: string
}

export type AsaasStatusResponse = {
  configured: boolean
  connected: boolean
  environment: string
  api_base: string
  masked_key: string
  account_name?: string
  account_email?: string
  account_document?: string
  error?: string
  http_status?: number
  webhook?: {
    id?: string
    url?: string
    status?: string
    events?: string[]
    synced_at?: string
  }
}

export type WhatsAppTestResponse = {
  success: boolean
  status_code?: number
  phone?: string
  message?: string
  error?: string
  wati_response?: unknown
}

export type MonthlyGoalCategory = 'aulas' | 'horas' | 'ofensiva' | 'simulado' | 'geral'

export type MonthlyGoalRecord = RecordModel & {
  user: string
  title: string
  description?: string
  category: MonthlyGoalCategory
  month: string // 'YYYY-MM'
  week: number // 1, 2, 3, 4
  target: number
  current: number
  unit: string
  completed: boolean
  completed_at?: string
  evidence_text?: string
  evidence_url?: string
  evidence_submitted_at?: string
  evidence_status?: 'sem_evidencia' | 'submetida' | 'validada' | 'revisao_solicitada'
  evidence_review_notes?: string
  reviewed_by?: string
  reviewed_at?: string
  xp_reward?: number
  expand?: {
    user?: UserRecord
    reviewed_by?: UserRecord
  }
}

export type QuizOption = {
  id: string
  text: string
}

export type QuizRecord = RecordModel & {
  title: string
  description: string
  track: QuizTrack
  difficulty?: 'Iniciante' | 'Intermediário' | 'Avançado'
  duration_minutes?: number
  xp_per_question?: number
  bonus_perfect_xp?: number
  published: boolean
  is_weekly_challenge?: boolean
  challenge_starts_at?: string
  challenge_ends_at?: string
  challenge_bonus_xp?: number
}

export type QuizQuestionRecord = RecordModel & {
  quiz: string
  statement: string
  options: QuizOption[]
  correct_option: string
  explanation?: string
  order: number
}

export type QuizAttemptRecord = RecordModel & {
  user: string
  quiz: string
  score: number
  total_questions: number
  percentage: number
  xp_earned: number
  is_first_attempt: boolean
  answers?: Record<string, string>
  expand?: {
    user?: UserRecord
    quiz?: QuizRecord
  }
}

export type QuizSubmissionResult = {
  attempt_id: string
  quiz_id: string
  track: QuizTrack
  score: number
  total_questions: number
  percentage: number
  xp_earned: number
  is_first_attempt: boolean
  is_weekly_challenge?: boolean
  challenge_bonus_awarded?: number
  feedback: {
    question_id: string
    statement: string
    chosen_option: string | null
    correct_option: string
    is_correct: boolean
    explanation?: string
  }[]
}

export type QuizWeeklyRankingItem = {
  userId: string
  name: string
  avatar?: string
  role?: string
  level?: number
  totalCorrect: number
  totalQuestions: number
  totalAttempts: number
  overallPercentage: number
  totalXp: number
  lastAttemptAt: string
}

export type QuizTrackStat = {
  track: QuizTrack
  totalAttempts: number
  averageScorePercent: number
  totalQuizzes: number
}

export type QuizHardestQuestion = {
  questionId: string
  statement: string
  quizTitle: string
  track: QuizTrack
  correctOption: string
  timesAnswered: number
  timesWrong: number
  errorRate: number
}

export type QuizAdminStats = {
  totalAttempts: number
  overallAveragePercent: number
  trackStats: QuizTrackStat[]
  hardestQuestions: QuizHardestQuestion[]
}

export type QuizCommunityComparison = {
  quizId: string
  userPercentage: number | null
  userBestScore: number | null
  userTotalQuestions: number | null
  communityAveragePercentage: number
  totalCommunityAttempts: number
  totalCommunityUsers: number
  isAboveAverage: boolean
  difference: number
}

export type ChallengeWinner = {
  userId: string
  name: string
  avatar?: string
  role?: string
  level?: number
  position: 1 | 2 | 3
  score: number
  totalQuestions: number
  percentage: number
  bonusXpEarned: number
  attemptDate: string
}

export type PastChallengeItem = {
  quiz: QuizRecord
  winners: ChallengeWinner[]
  totalParticipants: number
  averageScorePercentage: number
  challengeEndedAt: string
}

export type ChallengeHallOfFameItem = {
  userId: string
  name: string
  avatar?: string
  role?: string
  level?: number
  streak?: number
  totalChallengesParticipated: number
  totalCorrect: number
  totalQuestions: number
  bestPercentage: number
  overallPercentage: number
  totalBonusXp: number
  totalXpEarned: number
  lastAttemptAt: string
}

export type QuizScheduleRecord = RecordModel & {
  quiz: string
  active: boolean
  day_of_week: number
  time_utc: string
  bonus_xp: number
  duration_days: number
  last_published_at?: string
  last_challenge_ends_at?: string
  expand?: {
    quiz?: QuizRecord
  }
}

export type FriendshipStatus = 'pending' | 'accepted' | 'rejected'

export type FriendshipRecord = RecordModel & {
  requester: string
  target: string
  status: FriendshipStatus
  expand?: {
    requester?: UserRecord
    target?: UserRecord
  }
}

export type FriendDuelComparison = {
  friendshipId: string
  friend: UserRecord
  userWeeklyXp: number
  friendWeeklyXp: number
  xpDifference: number
  userLeading: boolean
  isTied: boolean
  userPercentageOfTotal: number
  friendPercentageOfTotal: number
}

export type DuelWeekHistoryItem = {
  weekKey: string // ex: "2026-W37"
  weekLabel: string // ex: "01/09 a 07/09"
  startDate: string
  endDate: string
  isCurrentWeek: boolean
  userXp: number
  friendXp: number
  xpDifference: number
  userWon: boolean
  friendWon: boolean
  isTied: boolean
}

export type FriendDuelHistory = {
  friendshipId: string
  friend: UserRecord
  userWins: number
  friendWins: number
  ties: number
  totalWeeks: number
  weeks: DuelWeekHistoryItem[]
}

export type CommunityHealthGroupActivity = {
  groupId: string
  name: string
  is_private: boolean
  membersCount: number
  messagesCount: number
  weeklyMessagesCount: number
  activityScore: number
}

export type CommunityHealthDailyActivity = {
  date: string
  label: string
  activeUsers: number
  posts: number
  comments: number
  quizAttempts: number
  lessonProgresses: number
}

export type CommunityHealthStats = {
  // Ativos na semana (últimos 7 dias)
  weeklyActiveMembersCount: number
  totalMembersCount: number
  weeklyActivePercent: number
  // Retenção
  previousWeekActiveMembersCount: number
  retentionRatePercent: number // % de ativos da semana passada que continuam ativos nesta semana
  inactive30DaysMembersCount: number
  inactive30DaysPercent: number
  // Atividades na semana
  newMembersThisWeek: number
  xpDistributedThisWeek: number
  weeklyChallengeParticipationPercent: number
  // Grupos mais movimentados
  topGroups: CommunityHealthGroupActivity[]
  // Atividade por dia (últimos 7 dias)
  dailyActivity: CommunityHealthDailyActivity[]
  periodLabel: string
}

export interface CourseRecord {
  id: string
  title: string
  slug: string
  description?: string
  category?: string
  price?: number
  duration_hours?: number
  workload_hours?: number
  badge?: string
  active: boolean
  is_published?: boolean
  published_at?: string
  course_cover?: string
  accent_color?: string
  font_family?: string
  page_bg_color?: string
  page_bg_image?: string
  page_text_color?: string
  module_title_style?: string
  module_banner_image?: string
  navigation_settings?: Record<string, any>
  layout_settings?: Record<string, any>
  addons_settings?: Record<string, any>
  content_blocks?: MagicAuthorBlock[]
  original_price?: number
  is_published_store?: boolean
  is_destaque_home?: boolean
  is_promocao_semana?: boolean
  total_students?: number
  total_lessons?: number
  rating?: number
  script_venda_rapida?: string
  modelo_proposta_comercial?: string
  checklist_entrega?: string
  copys_anuncios?: string
  contrato_prestacao_servico?: string
  produtos_iniciais?: string
  ritmo_semanal?: string
  instructor_name?: string
  course_level?: string
  course_duration_hours?: number
  certificate_delivery?: 'auto' | 'manual'
  script_whatsapp?: string
  proposal_template?: string
  proposal_model?: string
  reels_script?: string
  reels_roteiro?: string
  card_text?: string
  texto_card?: string
  short_message?: string
  mensagem_curta?: string
  bio?: string
  bio_profissional?: string
  initial_products?: string | string[]
  weekly_rhythm?: string
  weekly_pace?: string
  created: string
  updated: string
}

export interface CourseForumThreadRecord {
  id: string
  title: string
  content: string
  category?: 'Geral' | 'Dúvidas' | 'Dicas' | 'Grupo de Estudo' | string
  course: string
  user: string
  answers_count?: number
  is_pinned?: boolean
  is_resolved?: boolean
  created: string
  updated: string
  expand?: {
    user?: UserRecord
    course?: CourseRecord
  }
}

export interface CourseLabTaskRecord {
  id: string
  user: string
  course: string
  lesson_id?: string
  task_key: string
  completed: boolean
  created: string
  updated: string
}

export interface CourseReviewRecord {
  id: string
  course: string
  user: string
  user_name?: string
  rating: number
  comment?: string
  instructor_reply?: string
  instructor_reply_at?: string
  created: string
  updated: string
  expand?: {
    user?: UserRecord
    course?: CourseRecord
  }
}

export interface CourseClassRecord {
  id: string
  name: string
  course: string
  teacher?: string
  schedule_days?: string
  schedule_start_time?: string
  schedule_end_time?: string
  status: 'planejada' | 'ativa' | 'concluida'
  is_live: boolean
  current_lesson_id?: string
  live_started_at?: string
  sla_attendance_hours?: number
  sla_feedback_hours?: number
  sla_enabled?: boolean
  created: string
  updated: string
  expand?: {
    course?: CourseRecord
    teacher?: UserRecord
  }
}

export interface ClassLessonRecord {
  id: string
  class: string
  title: string
  order: number
  scheduled_date?: string
  status: 'agendada' | 'em_andamento' | 'concluida'
  summary?: string
  material_url?: string
  recording_url?: string
  started_at?: string
  ended_at?: string
  duration_minutes?: number
  attendees_count?: number
  created: string
  updated: string
}

export interface AsaasInstallmentItem {
  id: string
  installment_number: number
  installment_count?: number
  value: number
  net_value?: number
  due_date: string
  status: string
  payment_date?: string | null
  paid_value?: number
  invoice_url?: string
  bank_slip_url?: string
  identification_field?: string
  nosso_numero?: string
  description?: string
}

export interface EnrollmentRecord {
  id: string
  student: string
  class: string
  course?: string
  notes?: string
  justificativa_cancelamento?: string
  payment_status: 'pendente' | 'paga' | 'cancelada'
  paid_at?: string
  amount: number
  access_code: string
  student_name?: string
  student_email?: string
  student_cpf?: string
  student_phone?: string
  student_rg?: string
  student_birthdate?: string
  phone_secondary?: string
  attendance_day?: string
  attendance_time?: string
  enrollment_origin?: string
  full_address?: string
  responsavel_nome?: string
  responsavel_rg?: string
  responsavel_cpf?: string
  student_sexo?: string
  polo?: string
  status_aluno?: string
  liberar_apostila?: string
  data_fim_curso?: string
  vendedor?: string
  liberacao_certificado?: string
  aluno_bolsista?: string
  tipo_acesso?: string
  student_login?: string
  student_password?: string
  student_photo?: string
  asaas_payment_id?: string
  asaas_installment_id?: string
  installment_count?: number
  installment_value?: number
  installment_data?: string
  asaas_customer_id?: string
  asaas_invoice_url?: string
  due_date?: string
  billing_type?: string
  bank_slip_code?: string
  pix_qr_code?: string
  pix_copy_paste?: string
  coupon_code?: string
  discount_amount?: number
  product_slug?: string
  created: string
  updated: string
  expand?: {
    student?: UserRecord
    class?: CourseClassRecord
    course?: CourseRecord
  }
}

export interface StudentAddressRecord {
  id: string
  user?: string
  student_cpf?: string
  student_name?: string
  cep: string
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  uf: string
  created?: string
  updated?: string
}

export interface ContractAuditLogEntry {
  action: string
  performed_by: string
  performed_by_id?: string
  ip?: string
  user_agent?: string
  timestamp: string
  hash?: string
  details?: string
  signature_invalidated?: boolean
  changes_count?: number
  changes?: Array<{
    field: string
    old_value: any
    new_value: any
  }>
  previous_hash?: string
  previous_signed_at?: string
  previous_signer?: string
}

export interface StudentContractRecord {
  id: string
  enrollment?: string
  user?: string
  contract_number: string
  signature_code?: string
  student_name: string
  student_email: string
  student_cpf: string
  student_rg?: string
  student_birthdate?: string
  student_phone?: string
  full_address?: string
  notes?: string
  student_login?: string
  student_password?: string
  ead_url?: string
  course_title: string
  class_name: string
  course_type?: string
  selected_day: string
  selected_time: string
  payment_method: string
  original_amount?: number
  discount_amount?: number
  total_amount: number
  installments_count?: number
  terms_accepted: boolean
  accepted_at?: string
  issued_at?: string
  sent_email?: boolean
  sent_whatsapp?: boolean
  sent_signature_request_at?: string
  sign_token?: string
  sign_token_expires_at?: string
  signed_at?: string
  signed_signer_name?: string
  signed_signer_cpf?: string
  signed_ip?: string
  signed_user_agent?: string
  signed_content_hash?: string
  funcionario_emissor?: string
  polo?: string
  responsavel_nome?: string
  responsavel_rg?: string
  responsavel_cpf?: string
  aluno_bolsista?: string
  custom_fields?: Record<string, any>
  audit_log?: ContractAuditLogEntry[]
  contract_html?: string
  status: 'pendente' | 'assinado' | 'com_problema' | 'cancelado'
  created?: string
  updated?: string
}

export interface EnrollmentFinancialRulesRecord {
  id?: string
  rule_key: string
  // Aba 1: Parcelamento & Automações
  max_installments: number
  min_installment_value: number
  enrollment_fee: number
  pro_rata_enabled: boolean
  auto_generate_carne: boolean
  send_payment_reminder: boolean
  reminder_days_before: number
  auto_suspension_overdue: boolean
  suspension_days_after_due: number
  // Aba 2: Descontos
  max_discount_percentage: number
  pix_discount_percentage: number
  family_discount_percentage: number
  cash_discount_percentage: number
  // Aba 3: Multas & Juros
  late_fee_percentage: number
  monthly_interest_percentage: number
  grace_period_days: number
  exemption_policy: string
  // Aba 4: Taxas
  material_fee: number
  certificate_fee: number
  class_replacement_fee: number
  // Aba 5: Políticas
  refund_policy_text: string
  full_refund_days: number
  allow_course_lock: boolean
  overdue_suspension_rules_text: string
  created?: string
  updated?: string
}

export interface ContractSettingsRecord {
  id?: string
  setting_key: string
  show_logo?: boolean
  show_director_signature?: boolean
  director_name?: string
  director_role?: string
  include_qr_code?: boolean
  include_signature_number?: boolean
  code_prefix?: string
  ead_default_url: string
  contract_template?: string
  reminders_due_day?: number
  reminders_advance_days?: number
  whatsapp_reminder_template?: string
  default_model_id?: string
  validity_days?: number
  require_digital_signature?: boolean
  send_email_enabled?: boolean
  email_subject?: string
  send_whatsapp_enabled?: boolean
  whatsapp_contract_message?: string
  created?: string
  updated?: string
}

export interface ClassScheduleRecord {
  id: string
  course?: string
  course_title?: string
  day_of_week:
    | 'Domingo'
    | 'Segunda-feira'
    | 'Terça-feira'
    | 'Quarta-feira'
    | 'Quinta-feira'
    | 'Sexta-feira'
    | 'Sábado'
  modality: 'Presencial' | 'EAD' | 'Híbrido'
  start_time: string
  end_time: string
  instructor?: string
  room_or_link?: string
  max_students?: number
  active?: boolean
  notes?: string
  created?: string
  updated?: string
}

export interface ContractModelRecord {
  id: string
  title: string
  slug: string
  category?: string
  description?: string
  badge_tag?: string
  content: string
  active?: boolean
  order?: number
  created?: string
  updated?: string
}

export interface PresencialEnrollmentPayload {
  student_name: string
  student_email: string
  student_cpf: string
  student_rg?: string
  student_birthdate?: string
  student_phone: string
  phone_secondary?: string
  // Endereço
  cep: string
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  uf: string
  // Curso / Turma / Agenda
  class_id?: string
  attendance_day: string
  attendance_time: string
  // Pagamento
  payment_method: 'GRATIS' | 'ASSINATURA' | 'PIX' | 'CARTAO' | 'BOLETO'
  include_order_bump?: boolean
  coupon_code?: string
  checkout_slug?: string
  responsavel_nome?: string
  responsavel_rg?: string
  responsavel_cpf?: string
  student_sexo?: string
  polo?: string
  status_aluno?: string
  liberar_apostila?: string
  data_fim_curso?: string
  vendedor?: string
  liberacao_certificado?: string
  aluno_bolsista?: string
  tipo_acesso?: string
  student_login?: string
  student_password?: string
  student_photo?: File | string
}

export interface PresencialEnrollmentResponse {
  success: boolean
  enrollment_id: string
  contract_id: string
  contract_number: string
  access_code: string
  payment_status: 'pendente' | 'paga' | 'cancelada'
  payment_method: string
  total_amount: number
  asaas_payment_id?: string
  asaas_invoice_url?: string
  bank_slip_code?: string
  pix_qr_code?: string
  pix_copy_paste?: string
  sent_email?: boolean
  sent_whatsapp?: boolean
  student: {
    id: string
    name: string
    email: string
    cpf: string
    phone: string
  }
  class: {
    id?: string | null
    name: string
    day: string
    time: string
  }
}

export interface CouponRecord {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  expires_at?: string
  max_uses?: number
  used_count?: number
  active: boolean
  course_slug?: string
  description?: string
  created?: string
  updated?: string
}

export interface CouponValidationResult {
  valid: boolean
  message?: string
  code?: string
  discount_type?: 'percentage' | 'fixed'
  discount_value?: number
  calculated_discount?: number
  description?: string
  course_slug?: string
}

export interface CheckoutSettingsRecord {
  id: string
  slug: string
  published?: boolean
  header_title?: string
  show_social_proof?: boolean
  social_proof_text?: string
  show_security_badge?: boolean
  security_badge_text?: string
  show_promo_banner?: boolean
  promo_banner_text?: string
  course_slug?: string
  badge_category?: string
  badge_discount?: string
  product_title?: string
  product_description?: string
  product_image_url?: string
  product_image_file?: string
  benefits?: string[]
  original_price?: number
  promo_price?: number
  max_installments?: number
  interest_free_installments?: number
  monthly_interest_rate?: number
  bank_slip_note?: string
  bump_enabled?: boolean
  bump_badge?: string
  bump_title?: string
  bump_description?: string
  bump_price?: number
  bump_highlight_tag?: string
  warranty_enabled?: boolean
  warranty_days?: number
  warranty_title?: string
  warranty_text?: string
  countdown_enabled?: boolean
  countdown_label?: string
  countdown_duration_minutes?: number
  countdown_target_date?: string
  created?: string
  updated?: string
}

export interface PublicCheckoutPayload {
  name: string
  email: string
  cpf: string
  course_slug?: string
  checkout_slug?: string
  slug?: string
  include_order_bump?: boolean
  bump_price?: number
  coupon_code?: string
  installment_count?: number
  installment_value?: number
  payment_method?: string
}

export interface PublicCheckoutResponse {
  success: boolean
  enrollment_id: string
  access_code: string
  student_portal_url: string
  payment_status: 'pendente' | 'paga' | 'cancelada'
  amount: number
  base_price?: number
  bump_price?: number
  discount_amount?: number
  coupon_code?: string | null
  included_bump?: boolean
  due_date?: string
  installment_count?: number
  installment_value?: number
  asaas_installment_id?: string | null
  installments?: AsaasInstallmentItem[]
  product?: {
    slug: string
    title: string
    price: number
  }
  course?: {
    id: string
    title: string
    price: number
  } | null
  class?: {
    id: string
    name: string
    schedule_days: string
    schedule_start_time: string
    schedule_end_time: string
  } | null
  asaas: {
    is_configured: boolean
    is_available: boolean
    notice: string
    payment_id?: string
    installment_id?: string
    invoice_url?: string
    bank_slip_code?: string
    pix_qr_code?: string
    pix_copy_paste?: string
    installments?: AsaasInstallmentItem[]
  }
}

export interface LiveRoomEventRecord {
  id: string
  class: string
  user: string
  event_type: 'enter' | 'leave' | 'lesson_view' | 'heartbeat'
  current_lesson_title?: string
  active: boolean
  last_seen_at?: string
  created: string
  updated: string
  expand?: {
    user?: UserRecord
  }
}

export interface LiveRoomMessageRecord {
  id: string
  class: string
  author?: string
  content: string
  type: 'chat' | 'system' | 'announcement'
  created: string
  updated: string
  expand?: {
    author?: UserRecord
  }
}

export interface StudentPortalData {
  student_name: string
  student_email?: string
  access_code: string
  payment_status: 'pendente' | 'paga' | 'cancelada'
  paid_at?: string
  amount: number
  course?: {
    id: string
    title: string
    description?: string
  } | null
  class?: {
    id: string
    name: string
    schedule_days?: string
    schedule_start_time?: string
    schedule_end_time?: string
    is_live?: boolean
  } | null
  lessons: {
    id: string
    title: string
    order: number
    status: 'agendada' | 'em_andamento' | 'concluida'
    summary?: string
    duration_minutes?: number
    material_url?: string
    recording_url?: string
  }[]
  completed_lessons: {
    id: string
    title: string
    order: number
    status: string
  }[]
  certificate?: {
    id: string
    code: string
    track: string
    user_name: string
    duration_hours: number
    lessons_count: number
    issued_at: string
  } | null
  history: {
    id: string
    type: 'matricula' | 'pagamento' | 'aula' | 'certificado'
    title: string
    date: string
    description: string
    status: 'completed' | 'pending'
  }[]
  lessons_unlocked: boolean
}

export interface VideoTestimonialRecord {
  id: string
  nome_aluno: string
  curso_trilha: string
  video_url?: string
  video_file?: string
  depoimento_texto?: string
  nota_estrelas?: number
  destaque?: boolean
  publicado?: boolean
  ordem?: number
  created: string
  updated: string
}

export interface CheckoutLeadRecord {
  id: string
  email: string
  nome?: string
  checkout_token?: string
  visited_at: string
  last_reminder_at?: string
  sent_count: number
  matriculado: boolean
  course_slug?: string
  notes?: string
  created: string
  updated: string
}

export interface NurtureStatusResponse {
  total_leads: number
  matriculados: number
  abandonados: number
  taxa_conversao: number
  total_sent_emails: number
  recent_leads: Array<{
    id: string
    email: string
    nome: string
    visited_at: string
    last_reminder_at?: string
    sent_count: number
    matriculado: boolean
    checkout_token?: string
  }>
}

export interface OnboardingStepRecord {
  id: string
  order: number
  title: string
  description?: string
  weight: number
  weight_percentage: number
  message_template: string
  channel_whatsapp: boolean
  channel_email: boolean
  channel_site: boolean
  current_version: number
  active: boolean
  created: string
  updated: string
}

export interface OnboardingStepVersionRecord {
  id: string
  step: string
  version_number: number
  title: string
  description?: string
  weight: number
  weight_percentage: number
  message_template: string
  channel_whatsapp: boolean
  channel_email: boolean
  channel_site: boolean
  change_note?: string
  created: string
  updated: string
}

export type OnboardingProgressStatus = 'no_prazo' | 'atrasado' | 'em_risco' | 'concluido'

export interface OnboardingAccountRecord {
  id: string
  name: string
  phone?: string
  email?: string
  product?: string
  enrollment?: string
  user?: string
  is_active: boolean
  pause_automation?: boolean
  progress_status: OnboardingProgressStatus
  current_step: number
  days_active: number
  failures_count: number
  last_step_advanced_at?: string
  completed_at?: string
  notes?: string
  created: string
  updated: string
  expand?: {
    enrollment?: EnrollmentRecord
    user?: UserRecord
  }
}

export interface OnboardingEventRecord {
  id: string
  account: string
  step_order?: number
  step_title?: string
  channel: 'whatsapp' | 'email' | 'site'
  status: 'enviado' | 'falhou' | 'lido' | 'pendente'
  version_used?: number
  dispatched_message?: string
  recipient?: string
  attempts?: number
  error_details?: string
  is_automated?: boolean
  created: string
  updated: string
  expand?: {
    account?: OnboardingAccountRecord
  }
}

export interface OnboardingAutoAdvanceSettings {
  days: number
  enabled: boolean
  total_automated_events: number
  automated_accounts_count: number
  cron_schedule?: string
}

export interface OnboardingPerformanceResponse {
  summary: {
    total_accounts: number
    active_accounts: number
    inactive_accounts: number
    no_prazo: number
    atrasado: number
    em_risco: number
    concluido: number
    completion_rate: number
  }
  channels: {
    whatsapp: { total: number; enviado: number; falhou: number }
    email: { total: number; enviado: number; falhou: number }
    site: { total: number; enviado: number; falhou: number }
  }
  step_distribution: Record<number, number>
  recent_events_count: number
}

export type CashFlowType = 'entrada' | 'saida'
export type CashFlowCategory =
  | 'matricula'
  | 'mensalidade'
  | 'material'
  | 'servicos'
  | 'salarios_professores'
  | 'infraestrutura_polo'
  | 'marketing_trafego'
  | 'tecnologia_software'
  | 'impostos_taxas'
  | 'outros'

export type CashFlowPaymentMethod =
  | 'PIX'
  | 'CARTAO'
  | 'BOLETO'
  | 'DINHEIRO'
  | 'TRANSFERENCIA'
  | 'OUTRO'

export interface CourseModuleRecord {
  id: string
  course: string
  title: string
  slug?: string
  description?: string
  order: number
  icon?: string
  badge_label?: string
  status?: 'publicado' | 'rascunho'
  unlock_all_lessons?: boolean
  highlight_color?: string
  tecnica_text?: string
  mercado_text?: string
  portfolio_text?: string
  created?: string
  updated?: string
}

export interface LearningTrackCourseItem {
  id: string
  title: string
  duration_hours?: number
  order?: number
  confirmed?: boolean
  confirmed_at?: string
  modules_count?: number
  matched_course_id?: string
  stage_name?: string
  ai_justification?: string
  estimated_hours?: number
}

export interface LearningTrackRecord {
  id: string
  user?: string
  title: string
  description: string
  target_audience?: string
  level?: string
  starting_level?: string
  weekly_hours?: number
  target_deadline?: string
  courses?: LearningTrackCourseItem[]
  is_ai_generated?: boolean
  is_template?: boolean
  category?: string
  choices_confirmed?: boolean
  status?: 'em_andamento' | 'concluida' | 'rascunho'
  cover_url?: string
  icon?: string
  color?: string
  active?: boolean
  total_duration_hours?: number
  journey_steps?: Array<{
    step: number
    title: string
    goal: string
    estimated_hours?: number
    ai_justification?: string
    course_id?: string
    course_title?: string
  }>
  created?: string
  updated?: string
}

export interface LearningTrackCourseLinkRecord {
  id: string
  track: string
  course: string
  order?: number
  created?: string
  updated?: string
  expand?: {
    course?: CourseRecord
    track?: LearningTrackRecord
  }
}

export interface CourseNavigationSettings {
  progression_mode: 'free' | 'sequential'
  show_durations: boolean
  show_progress_bar: boolean
  show_next_module_button: boolean
}

export interface CourseLayoutSettings {
  density: 'comfortable' | 'compact'
  sections_order: Array<'continue' | 'modules' | 'bonus' | 'included'>
  show_stats: boolean
}

export interface CourseAddonsSettings {
  enable_mindmap: boolean
  enable_magiccast: boolean
  enable_magicvideo: boolean
  enable_polls: boolean
  enable_quiz: boolean
  enable_certificate: boolean
}

export interface CourseAdvancedConfig {
  id?: string
  course_slug: string
  title: string
  description?: string
  // Visual
  course_cover?: string
  accent_color?: string
  font_family?: string
  page_bg_color?: string
  page_bg_image?: string
  page_text_color?: string
  module_title_style?: 'text' | 'banner'
  module_banner_image?: string
  // Navegação
  navigation_settings?: CourseNavigationSettings
  // Layout
  layout_settings?: CourseLayoutSettings
  // Add-ons
  addons_settings?: CourseAddonsSettings
}

export interface CourseHeaderSettings {
  title: string
  tagline: string
  highlightQuote: string
  badgeProgram: string
  badgeTrack: string
  turboBadge: string
  subtitle?: string
  totalHours: string
  modulesCount: number
  lessonsCount: number
  bonusInfo?: string
  customMessage?: string
  // Opções de personalização avançadas
  colorPreset?: 'roxo-rosa' | 'violeta-deep' | 'rosa-pink' | 'indigo-azul'
  welcomeMessage?: string
  requireSequentialProgress?: boolean
  sequentialPassingScore?: number
  // Campos visuais e comportamentais estendidos
  course_cover?: string
  accent_color?: string
  font_family?: string
  page_bg_color?: string
  page_bg_image?: string
  page_text_color?: string
  module_title_style?: 'text' | 'banner'
  module_banner_image?: string
  navigation_settings?: CourseNavigationSettings
  layout_settings?: CourseLayoutSettings
  addons_settings?: CourseAddonsSettings
  badge_text?: string
  hoursCount?: number
  xpReward?: number
  layout_conf?: Record<string, unknown>
}

export type CourseBonusType =
  | 'PDF'
  | 'Vídeo'
  | 'Documento'
  | 'Template'
  | 'Checklist'
  | 'Embed'
  | 'Link Externo'
  | 'Planilha'
  | 'Comunidade'
  | 'Outro'

export interface CourseBonusItem {
  id: string
  title: string
  description: string
  type: CourseBonusType
  link: string
  badge?: string
  active?: boolean
  content?: string
  embed_code?: string
}

export type DocumentLayoutMode = 'frente' | 'frente-verso'

export interface CourseCertificateBackTemplate {
  modulesList: string[]
  observationsText?: string
  showSyllabus: boolean
  showQrCode: boolean
  showIssueDate: boolean
  showVerificationCode: boolean
  showSignaturesSmall?: boolean
  legalNote?: string
}

export interface CourseCertificateTemplate {
  titleText: string
  instituteName: string
  programSubtitle: string
  signer1Name: string
  signer1Role: string
  signer2Name: string
  signer2Role: string
  completionText: string
  durationHours: number
  colorPreset: 'roxo-rosa' | 'violeta' | 'dourado' | 'azul'
  layoutStyle: 'gradiente' | 'moderno' | 'classico'
  showScore: boolean
  minPassingScore: number
  showQrCode?: boolean
  layoutMode?: DocumentLayoutMode // 'frente' | 'frente-verso'
  backTemplate?: CourseCertificateBackTemplate
}

export interface CourseIdCardBackTemplate {
  rulesOfUseText?: string
  institutionContact?: string
  observationsText?: string
  showValidity: boolean
  showQrCode: boolean
  websiteUrl?: string
}

export interface CourseIdCardTemplate {
  programName: string
  instituteSubtitle: string
  validityText: string
  colorPreset: 'roxo-rosa' | 'violeta' | 'dourado' | 'azul'
  showQrCode: boolean
  showMatricula: boolean
  showTurma: boolean
  showLevel: boolean
  matriculaPrefix: string
  turmaName: string
  layoutStyle: 'vertical-cracha' | 'cartao-horizontal'
  layoutMode?: DocumentLayoutMode // 'frente' | 'frente-verso'
  backTemplate?: CourseIdCardBackTemplate
}

export type MagicAuthorBlockType =
  | 'paragraph'
  | 'heading'
  | 'quote'
  | 'list'
  | 'divider'
  | 'spacer'
  | 'divider-title'
  | 'image'
  | 'video'
  | 'audio'
  | 'gallery'
  | 'poll'
  | 'callout'
  | 'cta'
  | 'quiz'
  | 'assignment'
  | 'embed'
  | 'carousel'
  | 'magicvideo'
  // Novos blocos avançados (referência CtLabs)
  | 'code'
  | 'table'
  | 'section'
  | 'columns2'
  | 'subscriber_pause'
  | 'toc'
  | 'file_attachment'
  | 'merge_tags'
  | 'price_tag'
  | 'task_list'
  | 'ai_image'
  | 'mindmap'

/**
 * Configuração de blocos habilitados no MagicAuthor por curso.
 * Agrupados nas 6 categorias: AI/IA, Texto, Divisores, Mídias, Interações e Avaliações.
 */
export interface CourseEnabledBlocksConfig {
  // 1. AI/IA
  magic_ai_text?: boolean
  magic_ai_topics?: boolean
  // 2. Texto
  paragraph?: boolean
  heading?: boolean
  quote?: boolean
  list?: boolean
  // 3. Divisores
  divider?: boolean
  spacer?: boolean
  divider_title?: boolean
  // 4. Mídias
  image?: boolean
  video?: boolean
  audio?: boolean
  gallery?: boolean
  embed?: boolean
  carousel?: boolean
  magicvideo?: boolean
  // 5. Interações
  poll?: boolean
  callout?: boolean
  cta?: boolean
  // 6. Avaliações
  quiz?: boolean
  assignment?: boolean
}

export const DEFAULT_ENABLED_BLOCKS_CONFIG: Required<CourseEnabledBlocksConfig> = {
  magic_ai_text: true,
  magic_ai_topics: true,
  paragraph: true,
  heading: true,
  quote: true,
  list: true,
  divider: true,
  spacer: true,
  divider_title: true,
  image: true,
  video: true,
  audio: true,
  gallery: true,
  embed: true,
  carousel: true,
  magicvideo: true,
  poll: true,
  callout: true,
  cta: true,
  quiz: true,
  assignment: true,
}

export interface CarouselSlideItem {
  id: string
  imageUrl: string
  caption?: string
  text?: string
  imageMode?: 'upload' | 'ai' | 'url'
}

export type CarouselStyleType = 'full_overlay' | 'centered_bottom'

export interface MagicVideoAvatarDef {
  id: string
  name: string
  gender: 'female' | 'male'
  role: string
  avatarUrl: string
  voiceName?: string
}

export interface MagicVideoSlideItem {
  title: string
  content: string
  speakerNotes?: string
  bgKeywords?: string
}

export interface MagicVideoRecord {
  id?: string
  course_slug: string
  course_title?: string
  module_id?: string
  title: string
  mode: 'module' | 'manual'
  script: string
  avatar?: MagicVideoAvatarDef
  style?: 'professional' | 'energetic' | 'conversational' | 'academic'
  duration_seconds?: number
  slides?: MagicVideoSlideItem[]
  created?: string
  updated?: string
}

export interface PollOptionItem {
  id: string
  text: string
}

export interface QuizQuestionBlockItem {
  id: string
  statement: string
  options: Array<{ id: string; text: string }>
  correct_option: string
  explanation?: string
}

export interface MagicAuthorTableData {
  headers: string[]
  rows: string[][]
}

export interface MagicAuthorTaskItem {
  id: string
  text: string
  completed: boolean
}

export interface MagicAuthorBlock {
  id: string
  type: MagicAuthorBlockType
  disabled?: boolean
  /** Formatação aplicada pela toolbar (ênfase, alinhamento e fonte do bloco) */
  blockStyles?: {
    bold?: boolean
    italic?: boolean
    underline?: boolean
    strike?: boolean
    align?: 'left' | 'center' | 'right' | 'justify'
    font?: 'sans' | 'serif' | 'mono'
  }
  content?: string
  title?: string
  subtitle?: string
  level?: 1 | 2 | 3 | 4 | 5 | 6
  quoteAuthor?: string
  listType?: 'bullet' | 'ordered'
  listItems?: string[]
  dividerVariant?: 'simple' | 'gradient' | 'spacer' | 'with-title'
  dividerTitle?: string
  spacerHeight?: 'sm' | 'md' | 'lg'
  url?: string
  caption?: string
  aspectRatio?: '16/9' | '4/3' | '1/1'
  images?: Array<{ url: string; caption?: string }>
  // 1. Enquete (poll)
  pollQuestion?: string
  pollOptions?: PollOptionItem[]
  // 2. Aviso / Destaque (callout)
  calloutVariant?: 'info' | 'warning' | 'success'
  calloutTitle?: string
  calloutText?: string
  // 3. Botão / CTA (cta)
  ctaLabel?: string
  ctaUrl?: string
  ctaDescription?: string
  // 4. Quiz da Aula (quiz)
  quizId?: string // Vinculação com coleção quizzes
  quizTitle?: string
  quizXpReward?: number
  quizQuestions?: QuizQuestionBlockItem[]
  // 5. Tarefa / Entrega (assignment)
  assignmentTitle?: string
  assignmentInstructions?: string
  assignmentPlaceholder?: string
  assignmentMaxScore?: number
  // 6. Embed Geral (embed - Captura 2)
  embedCode?: string
  embedUrl?: string
  embedHeight?: string // ex: "400px" ou "400"
  // 7. Carrossel de Imagens e Slides (carousel - Captura 3)
  carouselStyle?: CarouselStyleType
  carouselSlides?: CarouselSlideItem[]
  // 8. MagicVideo Apresentação com Avatar e Narração (magicvideo - Captura 1)
  magicVideoScript?: string
  magicVideoTitle?: string
  magicVideoAvatar?: MagicVideoAvatarDef
  magicVideoStyle?: string
  magicVideoSlides?: MagicVideoSlideItem[]
  // 9. Novos campos CtLabs
  codeLanguage?: string
  codeSnippet?: string
  tableData?: MagicAuthorTableData
  sectionVariant?: 'card' | 'gradient' | 'bordered'
  columnLeftContent?: string
  columnRightContent?: string
  fileName?: string
  fileSize?: string
  fileUrl?: string
  fileType?: string
  priceValue?: string
  priceOriginal?: string
  pricePeriod?: string
  priceBadge?: string
  priceCtaText?: string
  priceCtaUrl?: string
  taskItems?: MagicAuthorTaskItem[]
  imagePrompt?: string
  imageStyle?: 'cover' | 'diagram' | 'illustration' | 'banner'
  imageSvg?: string
  mindmapNodes?: Array<{ id: string; label: string; children?: string[] }>
  tocHeaders?: Array<{ id: string; text: string; level: number }>
}

export interface PollVoteRecord {
  id: string
  poll_id: string
  user: string
  option_id: string
  option_text?: string
  course_slug?: string
  module_id?: string
  created: string
  updated: string
  expand?: {
    user?: UserRecord
  }
}

export interface LessonSubmissionRecord {
  id: string
  assignment_id: string
  user: string
  course_slug?: string
  module_id?: string
  lesson_id?: string
  submission_text: string
  attachment_url?: string
  status?: 'enviado' | 'avaliado' | 'pendente_ajuste'
  feedback?: string
  score?: number
  created: string
  updated: string
  expand?: {
    user?: UserRecord
  }
}

export interface CourseLandingFormField {
  id: string
  label: string
  field_type: 'text' | 'email' | 'phone' | 'choice' | 'textarea'
  required?: boolean
  placeholder?: string
  choices?: string[]
}

export interface CourseLandingFormConfig {
  enabled: boolean
  title: string
  description?: string
  button_text: string
  fields: CourseLandingFormField[]
}

export interface CourseLandingPollConfig {
  enabled: boolean
  title?: string
  question: string
  choices: Array<{ id: string; text: string }>
}

export interface CourseLandingFaqItem {
  q: string
  a: string
}

export interface CourseLandingPageConfig {
  hero_title?: string
  hero_subtitle?: string
  cta_text?: string
  price_display?: string
  theme_mode?: 'moderno' | 'classico' | 'gradiente' | 'minimalista'
  highlights?: string[]
  form_config?: CourseLandingFormConfig
  poll_config?: CourseLandingPollConfig
  faq_items?: CourseLandingFaqItem[]
  blocks?: MagicAuthorBlock[]
}

export interface CourseOnboardingStepConfig {
  step: number
  title: string
  desc: string
  icon?: string
}

export interface CourseOnboardingConfig {
  welcome_title: string
  welcome_text: string
  steps: CourseOnboardingStepConfig[]
}

export type OnboardingScopeType = 'course' | 'package' | 'module' | 'promotion'

export interface OnboardingChecklistItem {
  id: string
  title: string
  desc?: string
  icon?: string
  link?: string
  target_url?: string
}

export interface OnboardingConfigRecord {
  id: string
  scope_type: OnboardingScopeType
  scope_id: string
  title: string
  subtitle?: string
  welcome_message?: string
  checklist_items: OnboardingChecklistItem[]
  promo_badge?: string
  promo_banner_text?: string
  promo_cta_text?: string
  promo_cta_url?: string
  active: boolean
  created_by?: string
  created: string
  updated: string
}

export interface CourseCustomizationRecord {
  id?: string
  course_slug: string
  course_id?: string
  bonuses?: CourseBonusItem[]
  course_settings?: Partial<CourseHeaderSettings>
  certificate_template?: CourseCertificateTemplate
  idcard_template?: CourseIdCardTemplate
  module_blocks?: Record<string, MagicAuthorBlock[]>
  enabled_blocks?: CourseEnabledBlocksConfig
  onboarding_config?: CourseOnboardingConfig
  landing_page_config?: CourseLandingPageConfig
  content_blocks?: MagicAuthorBlock[]
  created?: string
  updated?: string
}

export interface CashFlowRecord {
  id: string
  type: CashFlowType
  category: CashFlowCategory
  description: string
  amount: number
  entry_date: string
  payment_method?: CashFlowPaymentMethod
  status?: 'realizado' | 'previsto' | 'cancelado'
  enrollment?: string
  created_by?: string
  asaas_payment_id?: string
  receipt_url?: string
  notes?: string
  created: string
  updated: string
  expand?: {
    enrollment?: EnrollmentRecord
    created_by?: UserRecord
  }
}

export interface FunnelMetricsResponse {
  periodDays: number
  visitorsCount: number
  checkoutsCount: number
  registersCount: number
  paymentsGeneratedCount: number
  enrollmentsPaidCount: number
  conversionRates: {
    visitorToCheckout: number
    checkoutToRegister: number
    registerToPayment: number
    paymentToPaid: number
    overallConversion: number
  }
  financials: {
    totalReceived: number
    totalForecast: number
  }
  topOrigins: Array<{
    origin: string
    count: number
    percentage: number
  }>
}

export const moodMeta: Record<
  MoodValue,
  { emoji: string; label: string; color: string; score: number }
> = {
  'muito-triste': { emoji: '😭', label: 'Muito triste', color: '#60a5fa', score: 1 },
  triste: { emoji: '😔', label: 'Triste', color: '#818cf8', score: 2 },
  neutro: { emoji: '😐', label: 'Neutro', color: '#f59e0b', score: 3 },
  feliz: { emoji: '😊', label: 'Feliz', color: '#34d399', score: 4 },
  'muito-feliz': { emoji: '😄', label: 'Muito feliz', color: '#ec4899', score: 5 },
}
