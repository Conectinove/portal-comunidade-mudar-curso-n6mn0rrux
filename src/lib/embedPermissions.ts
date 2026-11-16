/**
 * Permissões e helpers de tamanho para incorporações (embeds) do portal.
 * A "Edição avançada" fica liberada para quem pode criar conteúdo
 * (canCreateContent — admin, admin_master, professor e aluno com permissão).
 */

export type Role = string | undefined

/** Espelha a regra já usada em CentralPostAdvancedEditor.tsx (canUseAdvancedEditor = canCreateContent). */
export function canCreateContent(role: Role): boolean {
  return (
    role === 'admin' ||
    role === 'admin_master' ||
    role === 'professor' ||
    role === 'aluno_premium' ||
    role === 'creator'
  )
}

/** Alias compatível com o nome usado no editor avançado de posts. */
export function canUseAdvancedEditor(role: Role): boolean {
  return canCreateContent(role)
}

/** Tamanho (px) com que o iframe do embed é renderizado — ajustável pelo usuário. */
export interface UserEmbedSize {
  width: number
  height: number
}

export const EMBED_SIZE_PRESETS: Array<{
  id: string
  label: string
  icon: string
  size: UserEmbedSize
}> = [
  { id: 'desktop', label: 'Desktop', icon: 'desktop', size: { width: 1280, height: 720 } },
  { id: 'tablet', label: 'Tablet', icon: 'tablet', size: { width: 820, height: 640 } },
  { id: 'mobile', label: 'Mobile', icon: 'mobile', size: { width: 390, height: 620 } },
]

export const EMBED_SIZE_MIN = { width: 240, height: 180 }
export const EMBED_SIZE_MAX = { width: 2560, height: 1600 }

/** Limita o tamanho informado aos limites mín./máx. aceitáveis. */
export function clampEmbedSize(size: UserEmbedSize): UserEmbedSize {
  const clamp = (v: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Math.round(Number.isFinite(v) ? v : min)))
  return {
    width: clamp(size.width, EMBED_SIZE_MIN.width, EMBED_SIZE_MAX.width),
    height: clamp(size.height, EMBED_SIZE_MIN.height, EMBED_SIZE_MAX.height),
  }
}
