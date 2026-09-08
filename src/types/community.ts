import type { RecordModel } from 'pocketbase'

export type UserRecord = RecordModel & {
  name: string
  email?: string
  avatar?: string
  role?: 'admin' | 'member'
  disabled?: boolean
  xp_month: number
  xp_total: number
  level: number
  streak: number
  bio?: string
}

export type PostStatus = 'publicado' | 'pendente' | 'reprovado'

export type PostRecord = RecordModel & {
  author: string
  content: string
  image?: string
  likes_count: number
  status?: PostStatus
  expand?: { author?: UserRecord }
  liked?: boolean
  comments_count?: number
}

export type CommentRecord = RecordModel & {
  post: string
  author: string
  content: string
  expand?: { author?: UserRecord }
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
}

export type RewardRecord = RecordModel & {
  name: string
  description: string
  xp_cost: number
  icon: string
  stock?: number
  active?: boolean
}

export type RedemptionStatus = 'pendente' | 'concluido'

export type RedemptionRecord = RecordModel & {
  user: string
  reward: string
  status?: RedemptionStatus
  expand?: { reward?: RewardRecord; user?: UserRecord }
}

export type CertificateRecord = RecordModel & {
  user: string
  track: LessonTrack
  user_name: string
  duration_hours: number
  issued_at: string
  code: string
  lessons_count: number
}

export type AppSettingRecord = RecordModel & {
  key: string
  value_bool?: boolean
  value_text?: string
  description?: string
}

export type AchievementRecord = RecordModel & {
  user: string
  key: string
  label: string
  xp_reward: number
  unlocked_at?: string
}

export type BadgeRecord = RecordModel & {
  user: string
  key: string
  label: string
  color: string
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
}

export type ChatMessageRecord = RecordModel & {
  user: string
  role: 'user' | 'assistant'
  content: string
}

export type LessonTrack =
  | 'Português'
  | 'Matemática'
  | 'Redação'
  | 'Informática'
  | 'Metodologia & Rotina'

export type LessonProgressStatus = 'nao_iniciada' | 'em_andamento' | 'concluida'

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
  published: boolean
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
  accent: 'violeta' | 'rosa' | 'oceano'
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
