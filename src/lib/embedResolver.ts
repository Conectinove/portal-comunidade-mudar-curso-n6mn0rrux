// src/lib/embedResolver.ts
// Adaptador fino sobre src/lib/embedTransforms.ts — NÃO duplica provedores aqui.
// Resolve uma URL ou código <iframe> colado para { kind, src, provider, label, aspectRatio }.
import {
  convertCommonLinkToNativeEmbed,
  sanitizeRawIframe,
  type EmbedProvider,
} from '@/lib/embedTransforms'

export type { EmbedProvider }

export type ResolvedEmbed = {
  /** 'url' = link convertido para embed nativo; 'iframe' = código iframe sanitizado pelo usuário. */
  kind: 'url' | 'iframe'
  /** URL final (do iframe sanitizado ou do embed convertido) — segura para <iframe src>. */
  src: string
  originalUrl: string
  provider: EmbedProvider
  providerLabel: string
  aspectRatio: '16/9' | '4/3' | '1/1' | 'auto'
  defaultHeight: number | null
}

/** Alturas-padrão do embedTransforms em px → número (null quando 'auto' sem altura fixa). */
function defaultHeightToNumber(value: string): number | null {
  const match = value.match(/^(\d+(?:\.\d+)?)px$/)
  return match ? Math.round(Number(match[1])) : null
}

/**
 * Resolve uma URL (ou código iframe) para os dados do embed.
 * Retorna null quando o conteúdo não é permitido (sem https, iframe malformado etc.).
 */
export function resolveEmbedSource(rawInput: string): ResolvedEmbed | null {
  if (!rawInput || typeof rawInput !== 'string') return null
  const input = rawInput.trim()
  if (!input) return null

  const native = convertCommonLinkToNativeEmbed(input)
  if (!native) return null

  if (native.provider === 'raw_sanitized_iframe') {
    // Código <iframe> colado: só aceita se a sanitização de segurança passar.
    if (!sanitizeRawIframe(input)) return null
    return {
      kind: 'iframe',
      src: native.embedUrl,
      originalUrl: native.originalUrl,
      provider: native.provider,
      providerLabel: native.providerLabel,
      aspectRatio: native.aspectRatio,
      defaultHeight: defaultHeightToNumber(native.defaultHeight),
    }
  }

  // Link (ou texto com src=) convertido para embed nativo — precisa de https.
  const embedUrl = native.embedUrl || native.originalUrl
  if (!/^https:\/\//i.test(embedUrl)) return null

  return {
    kind: 'url',
    src: embedUrl,
    originalUrl: native.originalUrl,
    provider: native.provider,
    providerLabel: native.providerLabel,
    aspectRatio: native.aspectRatio,
    defaultHeight: defaultHeightToNumber(native.defaultHeight),
  }
}
