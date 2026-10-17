// src/lib/embedTransforms.ts
// Utilitário para transformar links comuns (YouTube, Instagram, Spotify, Vimeo, Google Forms/Maps, Tally, Typeform, Calendly, Loom, etc.)
// em embeds nativos ricos, responsivos e com parâmetros corretos.

export type EmbedProvider =
  | 'youtube'
  | 'vimeo'
  | 'spotify'
  | 'instagram'
  | 'tally'
  | 'typeform'
  | 'calendly'
  | 'loom'
  | 'google_form'
  | 'google_maps'
  | 'generic_iframe'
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
  }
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

  // Se o usuário colou <iframe ... src="..." ...>, extrai o src
  let targetUrl = input
  const iframeMatch = input.match(/src=["']([^"']+)["']/i)
  if (iframeMatch && iframeMatch[1]) {
    targetUrl = iframeMatch[1].trim()
  }

  // 1. YouTube (watch, embed, shorts, youtu.be)
  const ytMatch = targetUrl.match(
    /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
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
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Vídeo do YouTube'}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="border:0; width:100%; height:100%; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Vídeo YouTube',
        badge: 'YouTube 16:9',
        icon: 'Video',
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
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Vídeo Vimeo'}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="border:0; width:100%; height:100%; border-radius:18px;"></iframe>`,
      cardNativePreview: {
        title: title || 'Vídeo Vimeo',
        badge: 'Vimeo HD',
        icon: 'Video',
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
      providerLabel: 'Loom Vídeo',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: '16/9',
      defaultHeight: '450px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Vídeo Loom'}" allow="fullscreen; microphone; camera" allowfullscreen style="border:0; width:100%; height:100%; border-radius:18px;"></iframe>`,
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
      providerLabel: 'Spotify Áudio',
      originalUrl: targetUrl,
      embedUrl,
      aspectRatio: 'auto',
      defaultHeight: isSingleTrack ? '152px' : '380px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${embedUrl}" title="${title || 'Spotify Player'}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" style="border:0; border-radius:16px; width:100%; height:${isSingleTrack ? '152px' : '380px'};"></iframe>`,
      cardNativePreview: {
        title: title || 'Spotify Audio',
        badge: `Spotify ${type}`,
        icon: 'Music',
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
      providerLabel: 'Instagram Post/Reel',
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

  // 6. Tally Forms (tally.so/r/... ou tally.so/embed/...)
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

  // 7. Typeform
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

  // 8. Calendly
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

  // 9. Google Forms (docs.google.com/forms/...)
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

  // 10. Google Maps
  if (targetUrl.includes('google.com/maps') || targetUrl.includes('maps.google.com')) {
    let embedUrl = targetUrl
    if (!embedUrl.includes('/embed')) {
      // Tenta transformar em embed se tiver coordenadas ou parâmetro q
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

  // 11. Qualquer URL válida HTTP/HTTPS (Embed genérico com visual nativo elegante)
  if (/^https?:\/\/[^\s]+$/i.test(targetUrl)) {
    return {
      provider: 'generic_iframe',
      providerLabel: 'Página/Widget Web',
      originalUrl: targetUrl,
      embedUrl: targetUrl,
      aspectRatio: 'auto',
      defaultHeight: '520px',
      isFullWidth: true,
      iframeHtml: `<iframe src="${targetUrl}" title="${title || 'Conteúdo Integrado'}" width="100%" height="520" frameborder="0" loading="lazy" style="border:0; border-radius:18px; width:100%; box-shadow:0 4px 20px -2px rgba(139, 92, 246, 0.08);"></iframe>`,
      cardNativePreview: {
        title: title || 'Widget Integrado',
        badge: 'Web Embed',
        icon: 'Globe',
      },
    }
  }

  return null
}
