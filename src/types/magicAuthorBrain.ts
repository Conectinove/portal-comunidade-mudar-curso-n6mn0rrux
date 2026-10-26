// Tipos do MagicAuthor Segundo Cérebro (Genspark inspired)
import type { MagicAuthorBlock } from '@/types/community'

export type MagicAuthorItemType = 'aula' | 'quiz' | 'material' | 'apresentacao'

export interface MagicAuthorBrainItem {
  id: string
  title: string
  location: string // e.g. "Meu Drive", "Turma 1 — Informática", "Redação 1000"
  type: MagicAuthorItemType
  createdBy: string
  createdAt: string
  modifiedAt: string
  lessonId?: string
  moduleId?: string
  courseSlug?: string
  contentHtml?: string
  blocks?: MagicAuthorBlock[]
  icon?: string
}

export interface MagicAuthorContextAttachment {
  id: string
  title: string
  type:
    | 'pedagogico'
    | 'screenshot'
    | 'material_texto'
    | 'arquivo'
    | 'gdrive'
    | 'gdoc'
    | 'gmail'
    | 'gsheet'
  sizeOrSource?: string
  contentSnippet?: string
  dataUrl?: string
}

export type ModelIntensity = 'Padrão' | 'Rápido' | 'Pro' | 'Ultra'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  attachments?: MagicAuthorContextAttachment[]
  generatedHtml?: string
  modelIntensity?: ModelIntensity
}
