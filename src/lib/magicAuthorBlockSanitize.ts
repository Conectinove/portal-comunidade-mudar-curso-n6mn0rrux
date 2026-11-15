import type { MagicAuthorBlock } from '@/types/community'

/** Decodifica entidades HTML comuns sem depender do DOM. */
function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

/**
 * Converte HTML de uma aula em linhas de texto puro, uma por bloco de conteúdo
 * (parágrafo, título, item de lista). Linhas vazias são descartadas.
 */
export function htmlToBlockLines(html: string): string[] {
  if (!html) return []
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
  const withBreaks = withoutScripts
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|blockquote|tr)>/gi, '\n')
  const plain = decodeEntities(withBreaks.replace(/<[^>]+>/g, ''))
  return plain
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

/** Remove duplicatas consecutivas de linhas e trechos excluídos (ex.: título/descrição do módulo). */
export function cleanParagraphText(text: string, excluded: string[] = []): string {
  if (!text) return ''
  const exclusions = excluded
    .map((e) => (e || '').trim())
    .filter((e) => e.length > 0)
    .sort((a, b) => b.length - a.length)

  const lines = text.split('\n').map((line) => {
    let current = line.trim()
    for (const ex of exclusions) {
      if (current.toLowerCase() === ex.toLowerCase()) return ''
    }
    return current
  })

  const result: string[] = []
  for (const line of lines) {
    if (!line) continue
    if (result[result.length - 1] === line) continue
    result.push(line)
  }
  return result.join('\n')
}

/**
 * Desfaz concatenação indevida: se o texto é exatamente a mesma sequência repetida
 * duas vezes (ex.: "ABAB" ou "A\nA"), devolve apenas uma ocorrência.
 */
function collapseRepeatedHalves(text: string): string {
  const trimmed = text.trim()
  const len = trimmed.length
  if (len < 4 || len % 2 !== 0) return text
  const half = len / 2
  if (trimmed.slice(0, half) === trimmed.slice(half)) return trimmed.slice(0, half).trim()
  return text
}

/** Limpa o conteúdo de um parágrafo sem tocar em texto normal. */
function sanitizeParagraphContent(content: string, headingTexts: string[]): string {
  let next = content || ''
  // Título/subtítulo do próprio módulo colados dentro do parágrafo (duplicação)
  for (const h of headingTexts) {
    const needle = h.trim()
    if (needle.length < 3) continue
    const occurrences = next.split(needle).length - 1
    if (occurrences >= 2) {
      next = next.split(needle).join('')
    }
  }
  next = cleanParagraphText(next)
  return collapseRepeatedHalves(next).trim()
}

/**
 * Garante que cada bloco persista apenas o seu próprio conteúdo:
 * remove duplicações de texto geradas por merges anteriores de título/descrição.
 */
export function sanitizeModuleBlocks(blocks: MagicAuthorBlock[]): MagicAuthorBlock[] {
  if (!Array.isArray(blocks)) return []
  const headingTexts: string[] = []
  blocks.forEach((b) => {
    if (b.type === 'heading') {
      if (b.title) headingTexts.push(b.title)
      if (b.subtitle) headingTexts.push(b.subtitle)
    }
  })
  return blocks.map((b) => {
    if (b.type === 'paragraph' && typeof b.content === 'string') {
      const cleaned = sanitizeParagraphContent(b.content, headingTexts)
      return cleaned === b.content ? b : { ...b, content: cleaned }
    }
    return b
  })
}
