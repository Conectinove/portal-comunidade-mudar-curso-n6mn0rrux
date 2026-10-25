/**
 * Utilitários e definições dos canais de compartilhamento social do Portal MudarCurso.
 * Abrange: WhatsApp, WhatsApp Business, Facebook, Threads, X/Twitter, LinkedIn,
 * Telegram, Reddit, Pinterest, Instagram (cópia de legenda pronta), TikTok (cópia de link), Email e Copiar Link.
 */

export interface SocialChannelConfig {
  key: string
  label: string
  color: string
  category: 'direct' | 'social' | 'copy'
}

export const CENTRAL_SOCIAL_CHANNELS: SocialChannelConfig[] = [
  { key: 'whatsapp', label: 'WhatsApp', color: '#25D366', category: 'direct' },
  { key: 'whatsapp_business', label: 'WhatsApp Business', color: '#128C7E', category: 'direct' },
  { key: 'telegram', label: 'Telegram', color: '#229ED9', category: 'direct' },
  { key: 'email', label: 'E-mail', color: '#EA4335', category: 'direct' },
  { key: 'snapchat', label: 'Snapchat', color: '#FFFC00', category: 'social' },
  { key: 'tumblr', label: 'Tumblr', color: '#36465D', category: 'social' },
  { key: 'bluesky', label: 'Bluesky', color: '#0085FF', category: 'social' },
  { key: 'mastodon', label: 'Mastodon', color: '#6364FF', category: 'social' },
  { key: 'facebook', label: 'Facebook', color: '#1877F2', category: 'social' },
  { key: 'threads', label: 'Threads', color: '#000000', category: 'social' },
  { key: 'twitter', label: 'X (Twitter)', color: '#0F1419', category: 'social' },
  { key: 'linkedin', label: 'LinkedIn', color: '#0A66C2', category: 'social' },
  { key: 'reddit', label: 'Reddit', color: '#FF4500', category: 'social' },
  { key: 'pinterest', label: 'Pinterest', color: '#E60023', category: 'social' },
  { key: 'instagram', label: 'Instagram (Legenda)', color: '#E1306C', category: 'copy' },
  { key: 'tiktok', label: 'TikTok (Link)', color: '#000000', category: 'copy' },
  { key: 'copy_link', label: 'Copiar link', color: '#6B03ED', category: 'copy' },
]

/**
 * Normaliza o slug do canal vindo do banco ou evento
 */
export function normalizeShareChannel(rawChannel: string): string {
  const ch = (rawChannel || '').toLowerCase().trim()
  if (
    ch === 'whatsapp_business' ||
    ch === 'whatsapp-business' ||
    ch === 'wabusiness' ||
    ch === 'wa_business'
  ) {
    return 'whatsapp_business'
  }
  if (ch === 'whatsapp' || ch === 'zap' || ch === 'whats') {
    return 'whatsapp'
  }
  if (ch === 'snapchat' || ch === 'snap') return 'snapchat'
  if (ch === 'tumblr') return 'tumblr'
  if (ch === 'bluesky' || ch === 'bsky') return 'bluesky'
  if (ch === 'mastodon' || ch === 'mstdn') return 'mastodon'
  if (ch === 'facebook' || ch === 'fb') return 'facebook'
  if (ch === 'threads') return 'threads'
  if (ch === 'x' || ch === 'twitter' || ch === 'tt') return 'twitter'
  if (ch === 'linkedin' || ch === 'li') return 'linkedin'
  if (ch === 'telegram' || ch === 'tg') return 'telegram'
  if (ch === 'reddit') return 'reddit'
  if (ch === 'pinterest' || ch === 'pin') return 'pinterest'
  if (ch === 'instagram' || ch === 'insta' || ch === 'ig') return 'instagram'
  if (ch === 'tiktok' || ch === 'tt_video') return 'tiktok'
  if (ch === 'email' || ch === 'mailto') return 'email'
  return 'copy_link'
}

/**
 * Gera a legenda pronta para colar no Instagram com hashtags contextuais
 */
export function generateInstagramCaption(post: {
  title: string
  subtitle?: string
  author_name?: string
  url: string
}): string {
  const baseTitle = post.title || 'Boletim Especial'
  const baseSubtitle = post.subtitle ? `${post.subtitle}\n\n` : ''
  const author = post.author_name ? `Por: ${post.author_name}\n` : ''

  return `✨ ${baseTitle}\n\n${baseSubtitle}${author}🔗 Leia na íntegra no link da bio ou acesse:\n${post.url}\n\n#MudarCurso #Educacao #Carreiras #Tecnologia #Conhecimento #Comunidade #Aprendizado`
}
