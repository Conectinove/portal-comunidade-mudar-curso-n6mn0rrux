/**
 * Utilitários e definições dos canais de compartilhamento social do Portal MudarCurso.
 * Abrange: WhatsApp, WhatsApp Business, Facebook, Threads, X/Twitter, LinkedIn,
 * Telegram, Reddit, Pinterest, Instagram (cópia de legenda pronta), TikTok (cópia de link), Email e Copiar Link.
 */

export interface SocialChannelConfig {
  key: string
  label: string
  name?: string
  icon?: string
  color: string
  category: 'direct' | 'social' | 'copy'
}

export const CENTRAL_SOCIAL_CHANNELS: SocialChannelConfig[] = [
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    name: 'WhatsApp',
    icon: '💬',
    color: '#25D366',
    category: 'direct',
  },
  {
    key: 'whatsapp_business',
    label: 'WhatsApp Business',
    name: 'WhatsApp Business',
    icon: '💼',
    color: '#128C7E',
    category: 'direct',
  },
  {
    key: 'telegram',
    label: 'Telegram',
    name: 'Telegram',
    icon: '✈️',
    color: '#229ED9',
    category: 'direct',
  },
  {
    key: 'email',
    label: 'E-mail',
    name: 'E-mail',
    icon: '✉️',
    color: '#EA4335',
    category: 'direct',
  },
  {
    key: 'snapchat',
    label: 'Snapchat',
    name: 'Snapchat',
    icon: '👻',
    color: '#FFFC00',
    category: 'social',
  },
  {
    key: 'tumblr',
    label: 'Tumblr',
    name: 'Tumblr',
    icon: 't',
    color: '#36465D',
    category: 'social',
  },
  {
    key: 'bluesky',
    label: 'Bluesky',
    name: 'Bluesky',
    icon: '🦋',
    color: '#0085FF',
    category: 'social',
  },
  {
    key: 'mastodon',
    label: 'Mastodon',
    name: 'Mastodon',
    icon: '🦣',
    color: '#6364FF',
    category: 'social',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    name: 'Facebook',
    icon: '📘',
    color: '#1877F2',
    category: 'social',
  },
  {
    key: 'threads',
    label: 'Threads',
    name: 'Threads',
    icon: '@',
    color: '#000000',
    category: 'social',
  },
  {
    key: 'twitter',
    label: 'X (Twitter)',
    name: 'X (Twitter)',
    icon: '𝕏',
    color: '#0F1419',
    category: 'social',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    name: 'LinkedIn',
    icon: '💼',
    color: '#0A66C2',
    category: 'social',
  },
  {
    key: 'reddit',
    label: 'Reddit',
    name: 'Reddit',
    icon: '🤖',
    color: '#FF4500',
    category: 'social',
  },
  {
    key: 'pinterest',
    label: 'Pinterest',
    name: 'Pinterest',
    icon: '📌',
    color: '#E60023',
    category: 'social',
  },
  {
    key: 'instagram',
    label: 'Instagram (Legenda)',
    name: 'Instagram',
    icon: '📷',
    color: '#E1306C',
    category: 'copy',
  },
  {
    key: 'tiktok',
    label: 'TikTok (Link)',
    name: 'TikTok',
    icon: '🎵',
    color: '#000000',
    category: 'copy',
  },
  {
    key: 'copy_link',
    label: 'Copiar link',
    name: 'Copiar link',
    icon: '🔗',
    color: '#6B03ED',
    category: 'copy',
  },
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

/**
 * Monta a URL de compartilhamento para o canal especificado
 */
export function buildCentralShareUrl(
  channelKey: string,
  params: {
    url: string
    title?: string
    text?: string
    coverImage?: string
  },
): string {
  const normalized = normalizeShareChannel(channelKey)
  const encodedUrl = encodeURIComponent(params.url || '')
  const titleText = params.title || 'MudarCurso'
  const fullText = params.text
    ? `${titleText}\n\n${params.text}\n\n${params.url}`
    : `${titleText}\n${params.url}`
  const encodedText = encodeURIComponent(fullText)
  const encodedShortTitle = encodeURIComponent(titleText)

  switch (normalized) {
    case 'whatsapp':
    case 'whatsapp_business':
      return `https://wa.me/?text=${encodedText}`
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
    case 'twitter':
      return `https://twitter.com/intent/tweet?text=${encodedShortTitle}&url=${encodedUrl}`
    case 'threads':
      return `https://threads.net/intent/post?text=${encodedText}`
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
    case 'telegram':
      return `https://t.me/share/url?url=${encodedUrl}&text=${encodedShortTitle}`
    case 'reddit':
      return `https://reddit.com/submit?url=${encodedUrl}&title=${encodedShortTitle}`
    case 'pinterest': {
      const media = params.coverImage ? `&media=${encodeURIComponent(params.coverImage)}` : ''
      return `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedShortTitle}${media}`
    }
    case 'snapchat':
      return `https://snapchat.com/scan?attachmentUrl=${encodedUrl}`
    case 'tumblr':
      return `https://tumblr.com/widgets/share/tool?canonicalUrl=${encodedUrl}&title=${encodedShortTitle}`
    case 'bluesky':
      return `https://bsky.app/intent/compose?text=${encodedText}`
    case 'mastodon':
      return `https://mastodonshare.com/?text=${encodedShortTitle}&url=${encodedUrl}`
    case 'email':
      return `mailto:?subject=${encodedShortTitle}&body=${encodedText}`
    case 'instagram':
    case 'tiktok':
    case 'copy_link':
    default:
      return params.url
  }
}
