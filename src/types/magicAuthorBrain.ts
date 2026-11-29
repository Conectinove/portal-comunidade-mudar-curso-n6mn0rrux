// Tipos do MagicAuthor Segundo Cérebro (Genspark inspired)
import type { MagicAuthorBlock } from '@/types/community'

export type MagicAuthorItemType =
  | 'aula'
  | 'quiz'
  | 'material'
  | 'apresentacao'
  | 'docx'
  | 'pptx'
  | 'jsx'
  | 'md'
  | 'xlsx'
  | 'pdf'

export interface MagicAuthorBrainItem {
  id: string
  title: string
  location: string // e.g. "Meu Drive", "Notas particulares", "Projeto Genspark"
  type: MagicAuthorItemType
  createdBy: string // e.g. "Ronaldo Barreto", "—", "MudarCurso IA"
  creatorAvatar?: string
  createdAt: string
  modifiedAt: string // e.g. "Hoje 17:47", "10 de dez. de 2025 11:17"
  lessonId?: string
  moduleId?: string
  courseSlug?: string
  /** Identificador do quadro profissional de origem (reabre /typing-lab/editor-avancado). */
  boardId?: string
  contentHtml?: string
  blocks?: MagicAuthorBlock[]
  icon?: string
  source?:
    | 'drive'
    | 'notas'
    | 'projeto'
    | 'gmail'
    | 'docs'
    | 'sheets'
    | 'notion'
    | 'slides'
    | 'onedrive-excel'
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
