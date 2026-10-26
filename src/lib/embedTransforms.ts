// src/lib/embedTransforms.ts
// Utilitário para transformar links comuns (YouTube, Vimeo, Spotify, Instagram, TikTok, X/Twitter, Canva, SlideShare, CodePen, Google Forms/Maps, Tally, Typeform, Calendly, Loom, etc.)
// em embeds nativos ricos, responsivos, sanitizados e seguros para o leitor.

export type EmbedProvider =
  | 'youtube'
  | 'vimeo'
  | 'spotify'
  | 'instagram'
  | 'tiktok'
  | 'twitter_x'
  | 'canva'
  | 'slideshare'
  | 'codepen'
  | 'tally'
  | 'typeform'
  | 'calendly'
  | 'loom'
  | 'google_form'
  | 'google_maps'
  | 'generic_iframe'
  | 'raw_sanitized_iframe'
  | 'unknown'

export interface NativeEmbedResult {
  provider: EmbedProvider
  providerLabel: string
  originalUrl: string
  embedUrl: string
  iframeHtml: string
  aspectRatio: '16/9' | '4/3' | '1/1' | 'auto'
  defaultHeight: string
  isFullWidth: boolean
  cardNativePreview?: {
    title?: string
    badge?: string
    icon?: string
    description?: string
  }
}

/**
 * Sanitiza tags <iframe> coladas manualmente pelo usuário, removendo scripts maliciosos,
 * eventos inline (onload, onerror) e garantindo atributos seguros.
 */
export function sanitizeRawIframe(rawHtml: string): string | null {
  if (!rawHtml || typeof rawHtml !== 'string') return null
  const trimmed = rawHtml.trim()
  if (!trimmed.toLowerCase().startsWith('<iframe') && !trimmed.toLowerCase().includes('<iframe')) {
    return null
  }

  // Remove qualquer <script> inline ou tags perigosas
  let cleaned = trimmed
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, '') // remove onclick, onload, etc.
    .replace(/\bon\w+\s*=\s*[^>\s]+/gi, '')

  // Garante que tenha width 100% e borda arredondada estilosa
  if (!cleaned.includes('style=')) {
    cleaned = cleaned.replace(
      '<iframe',
      '<iframe style="border:0; width:100%; border-radius:18px;"',
    )
  }

  return cleaned
}

/**
 * Converte qualquer link comum em um embed com aparência nativa
 */
export function convertCommonLinkToNativeEmbed(
  rawInput: string,
  title?: string,
): NativeEmbedResult | null {
  if (!rawInput || typeof rawInput !== 'string') return null
  const input = rawInput.trim()

  // Se o usuário colou código HTML de iframe direto
  if (input.toLowerCase().startsWith('<iframe') || input.toLowerCase().includes('<iframe')) {
    const sanitized = sanitizeRawIframe(input)
    const srcMatch = input.match(/src=["']([^"']+)["']/i)
    const src = srcMatch ? srcMatch[1].trim() : ''

    if (sanitized) {
      return {
        provider: 'raw_sanitized_iframe',
        providerLabel: 'Código HTML / Iframe Incorporado',
        originalUrl: src || input,
        embedUrl: src || '',
        aspectRatio: 'auto',
        defaultHeight: '480px',
        isFullWidth: true,
        iframeHtml: sanitized,
        cardNativePreview: {
          title: title || 'Conteúdo Incorporado',
          badge: 'HTML Iframe',
          icon: 'Code',
          description: 'Código embed inserido com sanitização de segurança.',
        },
      }
    }
  }

  // Se tem src embutido em texto
  let targetUrl = input
  const iframeMatch = input.match(/src=["']([^"']+)["']/i)
  if (iframeMatch && iframeMatch[1]) {
    targetUrl = iframeMatch[1].trim()
  }

  // 1. YouTube (watch, embed, shorts, youtu.be, live)
  const ytMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
  )
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1]
    const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`
    return {
      provider: 'youtube',
      providerLabel: 'YouTube Vídeo',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '480px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Vídeo do YouTube'}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="border:0; width:100%; height:100%; min-height:380px; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Vídeo YouTube',
        badge: 'YouTube 16:9',
        icon: 'Video',
        description: 'Reprodutor oficial de vídeo do YouTube em alta definição.',
      },
    }
  }

  // 2. Vimeo
  const vimeoMatch = targetUrl.match(/(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vimeoMatch && vimeoMatch[1]) {
    const videoId = vimeoMatch[1]
    const embedUrl = `https://player.vimeo.com/video/${videoId}?title=0&byline=0&portrait=0`
    return {
      provider: 'vimeo',
      providerLabel: 'Vimeo',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '480px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Vídeo Vimeo'}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="border:0; width:100%; height:100%; min-height:380px; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Vídeo Vimeo',
        badge: 'Vimeo HD',
        icon: 'Video',
        description: 'Player profissional Vimeo com controles otimizados.',
      },
    }
  }

  // 3. Loom
  const loomMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/i,
  )
  if (loomMatch && loomMatch[1]) {
    const videoId = loomMatch[1]
    const embedUrl = `https://www.loom.com/embed/${videoId}`
    return {
      provider: 'loom',
      providerLabel: 'Loom Gravação',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '450px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Vídeo Loom'}" allow="fullscreen; microphone; camera" allowfullscreen style="border:0; width:100%; height:100%; min-height:380px; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Loom Recording',
        badge: 'Loom 16:9',
        icon: 'Video',
      },
    }
  }

  // 4. Spotify (track, album, playlist, episode, show)
  const spotifyMatch = targetUrl.match(
    /open\.spotify\.com\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/i,
  )
  if (spotifyMatch && spotifyMatch[1] && spotifyMatch[2]) {
    const type = spotifyMatch[1]
    const id = spotifyMatch[2]
    const embedUrl = `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`
    const isSingleTrack = type === 'track'
    return {
      provider: 'spotify',
      providerLabel: 'Spotify Áudio & Podcast',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: isSingleTrack ? '152px' : '380px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Spotify Player'}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" style="border:0; border-radius:16px; width:100%; height:${isSingleTrack ? '152px' : '380px'};"></iframe>`,
      cardNativePreview: {
        title: title || 'Spotify Audio',
        badge: `Spotify ${type.toUpperCase()}`,
        icon: 'Music',
        description: 'Faixa de áudio ou playlist oficial do Spotify.',
      },
    }
  }

  // 5. Instagram (post, reel)
  const instaMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:p|reel)\/([a-zA-Z0-9_-]+)/i,
  )
  if (instaMatch && instaMatch[1]) {
    const code = instaMatch[1]
    const embedUrl = `https://www.instagram.com/p/${code}/embed/`
    return {
      provider: 'instagram',
      providerLabel: 'Instagram Post / Reel',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '560px',
      isFullWidth: false,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Instagram Post'}" allowtransparency="true" allowfullscreen="true" frameborder="0" scrolling="no" style="border:0; border-radius:18px; width:100%; max-width:540px; height:560px; margin:0 auto; display:block; box-shadow:0 10px 25px -5px rgba(0,0,0,0.1);"></iframe>`,
      cardNativePreview: {
        title: title || 'Instagram Post',
        badge: 'Instagram Feed',
        icon: 'Instagram',
      },
    }
  }

  // 6. TikTok
  const tiktokMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([a-zA-Z0-9_.-]+)\/video\/(\d+)/i,
  )
  if (tiktokMatch && tiktokMatch[2]) {
    const videoId = tiktokMatch[2]
    const embedUrl = `https://www.tiktok.com/embed/v2/${videoId}`
    return {
      provider: 'tiktok',
      providerLabel: 'TikTok Vídeo',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '580px',
      isFullWidth: false,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'TikTok Video'}" allow="fullscreen" style="border:0; border-radius:18px; width:100%; max-width:400px; height:580px; margin:0 auto; display:block;"></iframe>`,
      cardNativePreview: {
        title: title || 'TikTok Vídeo',
        badge: 'TikTok',
        icon: 'Video',
      },
    }
  }

  // 7. X / Twitter
  const twitterMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/([a-zA-Z0-9_]+)\/status\/(\d+)/i,
  )
  if (twitterMatch && twitterMatch[2]) {
    const tweetId = twitterMatch[2]
    const embedUrl = `https://platform.twitter.com/embed/Tweet.html?id=${tweetId}`
    return {
      provider: 'twitter_x',
      providerLabel: 'X / Twitter Post',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '480px',
      isFullWidth: false,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'X Post'}" style="border:0; border-radius:16px; width:100%; max-width:500px; height:480px; margin:0 auto; display:block;" scrolling="no"></iframe>`,
      cardNativePreview: {
        title: title || 'Publicação no X',
        badge: 'X / Twitter',
        icon: 'MessageSquare',
      },
    }
  }

  // 8. Canva Presentation / Design
  const canvaMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?canva\.com\/design\/([a-zA-Z0-9_-]+)/i,
  )
  if (canvaMatch) {
    let embedUrl = targetUrl
    if (!embedUrl.includes('view?embed')) {
      embedUrl = embedUrl.replace(/\/view.*$/, '/view?embed')
      if (!embedUrl.includes('view?embed')) {
        embedUrl = `${embedUrl}/view?embed`
      }
    }
    return {
      provider: 'canva',
      providerLabel: 'Canva Design / Slides',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '480px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Canva Presentation'}" allowfullscreen="allowfullscreen" allow="fullscreen" style="border:0; width:100%; height:480px; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Apresentação Canva',
        badge: 'Canva',
        icon: 'Layout',
      },
    }
  }

  // 9. SlideShare
  const slideshareMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?slideshare\.net\/slideshow\/embed_code\/key\/([a-zA-Z0-9]+)/i,
  )
  if (slideshareMatch) {
    return {
      provider: 'slideshare',
      providerLabel: 'SlideShare Apresentação',
      originalUrl: targetUrl,
      embedUrl: targetUrl,
      aspectRatio: '4/3',
      defaultHeight: '460px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${targetUrl}" title="${title || 'SlideShare'}" width="100%" height="460" frameborder="0" marginwidth="0" marginheight="0" scrolling="no" style="border:0; border-radius:18px; width:100%;" allowfullscreen></iframe>`,
      cardNativePreview: {
        title: title || 'Slides SlideShare',
        badge: 'SlideShare',
        icon: 'FileText',
      },
    }
  }

  // 10. CodePen
  const codepenMatch = targetUrl.match(
    /(?:https?:\/\/)?codepen\.io\/([a-zA-Z0-9_-]+)\/(?:pen|embed)\/([a-zA-Z0-9_-]+)/i,
  )
  if (codepenMatch && codepenMatch[1] && codepenMatch[2]) {
    const user = codepenMatch[1]
    const penId = codepenMatch[2]
    const embedUrl = `https://codepen.io/${user}/embed/${penId}?default-tab=result&theme-id=dark`
    return {
      provider: 'codepen',
      providerLabel: 'CodePen Demo Interativo',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '450px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'CodePen'}" height="450" style="width:100%; border:0; border-radius:16px;" scrolling="no" frameborder="no" loading="lazy" allowtransparency="true" allowfullscreen="true"></iframe>`,
      cardNativePreview: {
        title: title || 'Código Interativo CodePen',
        badge: 'CodePen',
        icon: 'Code',
      },
    }
  }

  // 11. Tally Forms
  const tallyMatch = targetUrl.match(/tally\.so\/(?:r|embed)\/([a-zA-Z0-9]+)/i)
  if (tallyMatch && tallyMatch[1]) {
    const formId = tallyMatch[1]
    const embedUrl = `https://tally.so/embed/${formId}?alignLeft=1&hideTitle=1&transparentBackground=1`
    return {
      provider: 'tally',
      providerLabel: 'Formulário Tally',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '520px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Formulário Tally'}" loading="lazy" width="100%" height="520" frameborder="0" marginheight="0" marginwidth="0" style="border:0; border-radius:18px; width:100%;"></iframe>`,
      cardNativePreview: {
        title: title || 'Formulário Tally',
        badge: 'Tally Forms',
        icon: 'FileText',
      },
    }
  }

  // 12. Typeform
  const typeformMatch = targetUrl.match(/([a-zA-Z0-9]+)\.typeform\.com\/to\/([a-zA-Z0-9]+)/i)
  if (typeformMatch) {
    const embedUrl = `https://${typeformMatch[1]}.typeform.com/to/${typeformMatch[2]}`
    return {
      provider: 'typeform',
      providerLabel: 'Typeform',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '560px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Typeform'}" style="border:0; border-radius:18px; width:100%; height:560px;" allow="camera; microphone; autoplay; encrypted-media;"></iframe>`,
      cardNativePreview: {
        title: title || 'Typeform Interativo',
        badge: 'Typeform',
        icon: 'FileText',
      },
    }
  }

  // 13. Calendly
  const calendlyMatch = targetUrl.match(/calendly\.com\/([a-zA-Z0-9_-]+)(?:\/([a-zA-Z0-9_-]+))?/i)
  if (calendlyMatch) {
    const cleanUrl = targetUrl.split('?')[0]
    return {
      provider: 'calendly',
      providerLabel: 'Calendly Agendamento',
      originalUrl: targetUrl,
      embedUrl: cleanUrl,
      aspectRatio: 'auto',
      defaultHeight: '660px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${cleanUrl}" title="${title || 'Agendamento Calendly'}" width="100%" height="660" frameborder="0" style="border:0; border-radius:18px; width:100%;"></iframe>`,
      cardNativePreview: {
        title: title || 'Agendamento Online',
        badge: 'Calendly',
        icon: 'Calendar',
      },
    }
  }

  // 14. Google Forms
  if (targetUrl.includes('docs.google.com/forms/')) {
    let embedUrl = targetUrl
    if (!embedUrl.includes('embedded=true')) {
      embedUrl = embedUrl.replace(/\/viewform.*$/, '/viewform?embedded=true')
      if (!embedUrl.includes('embedded=true')) {
        embedUrl = `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}embedded=true`
      }
    }
    return {
      provider: 'google_form',
      providerLabel: 'Google Forms',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: '640px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Formulário Google'}" width="100%" height="640" frameborder="0" marginheight="0" marginwidth="0" style="border:0; border-radius:18px; width:100%;">Carregando formulário…</iframe>`,
      cardNativePreview: {
        title: title || 'Google Forms',
        badge: 'Google Forms',
        icon: 'FileText',
      },
    }
  }

  // 15. Google Maps
  if (targetUrl.includes('google.com/maps') || targetUrl.includes('maps.google.com')) {
    let embedUrl = targetUrl
    if (!embedUrl.includes('/embed')) {
      const qMatch = targetUrl.match(/[?&]q=([^&]+)/)
      if (qMatch) {
        embedUrl = `https://maps.google.com/maps?q=${qMatch[1]}&output=embed`
      }
    }
    return {
      provider: 'google_maps',
      providerLabel: 'Google Maps',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '400px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Google Maps'}" width="100%" height="400" style="border:0; border-radius:18px; width:100%;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`,
      cardNativePreview: {
        title: title || 'Localização no Mapa',
        badge: 'Google Maps',
        icon: 'MapPin',
      },
    }
  }

  // 15.1. Figma (Design, Prototype, FigJam)
  const figmaMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?figma\.com\/(file|design|proto|board)\/([a-zA-Z0-9]+)/i,
  )
  if (figmaMatch || targetUrl.includes('figma.com/embed')) {
    const embedUrl = targetUrl.includes('figma.com/embed')
      ? targetUrl
      : `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(targetUrl)}`
    return {
      provider: 'canva', // compatível com layouts visuais de apresentação/design
      providerLabel: 'Figma Design & Protótipo',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '480px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Protótipo Figma'}" allowfullscreen="true" style="border:0; width:100%; height:480px; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Protótipo Figma',
        badge: 'Figma',
        icon: 'Layout',
        description: 'Design de interface e protótipo interativo do Figma.',
      },
    }
  }

  // 16. Fallback com preview enriquecido para links genéricos da web (HTTP/HTTPS)
  if (/^https?:\/\/[^\s]+$/i.test(targetUrl)) {
    let hostname = ''
    try {
      hostname = new URL(targetUrl).hostname.replace(/^www\./, '')
    } catch {
      /* intentionally ignored */
    }

    return {
      provider: 'generic_iframe',
      providerLabel: hostname ? `Link / Embed (${hostname})` : 'Página / Link Externo',
      originalUrl: targetUrl,
      embedUrl: targetUrl,
      aspectRatio: 'auto',
      defaultHeight: '480px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${targetUrl}" title="${title || 'Conteúdo Integrado'}" width="100%" height="480" frameborder="0" loading="lazy" style="border:0; border-radius:18px; width:100%; box-shadow:0 4px 20px -2px rgba(139, 92, 246, 0.08);"></iframe>`,
      cardNativePreview: {
        title: title || hostname || 'Link Externo',
        badge: hostname ? hostname.toUpperCase() : 'WEB LINK',
        icon: 'Globe',
        description: targetUrl,
      },
    }
  }

  return null
}
