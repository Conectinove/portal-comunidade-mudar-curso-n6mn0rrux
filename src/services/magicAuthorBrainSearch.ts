// Busca inteligente do Segundo Cérebro: ranking por relevância combinando
// título, conteúdo e fonte, com extração de trecho para destaque.
// Busca LEXICAL (sem IA/embeddings) — a UI rotula como "Busca inteligente".

import type { BrainSearchItem } from '@/types/magicAuthorBrain'

export interface BrainSearchMatch {
  item: BrainSearchItem
  score: number
  snippet: string
  field: 'title' | 'content' | 'source'
}

function normalize(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function stripHtml(value: string): string {
  return String(value || '')
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0
  let count = 0
  let idx = haystack.indexOf(needle)
  while (idx !== -1) {
    count += 1
    idx = haystack.indexOf(needle, idx + needle.length)
  }
  return count
}

const SOURCE_LABELS: Record<string, string> = {
  note: 'nota',
  document: 'documento',
  drive: 'google drive',
  gmail: 'gmail',
  calendar: 'calendário',
  sheets: 'planilhas',
  link: 'link',
}

// Calcula score (0-100+) de um item contra a consulta
function scoreItem(item: BrainSearchItem, terms: string[], rawQuery: string): number {
  const title = normalize(item.title)
  const content = normalize(stripHtml(item.content || ''))
  const source = normalize(
    item.sourceLabel || SOURCE_LABELS[item.source] || String(item.source || ''),
  )

  let score = 0
  let matchedAnyTerm = false

  for (const term of terms) {
    let termMatched = false
    if (title.includes(term)) {
      score += title.startsWith(term) ? 30 : 18
      termMatched = true
    }
    const contentHits = countOccurrences(content, term)
    if (contentHits > 0) {
      score += Math.min(contentHits * 6, 24)
      termMatched = true
    }
    if (source.includes(term)) {
      score += 8
      termMatched = true
    }
    if (termMatched) matchedAnyTerm = true
  }

  // Busca pela frase completa (bônus, não obrigatória)
  if (rawQuery.length > 3) {
    if (title.includes(rawQuery)) score += 20
    if (content.includes(rawQuery)) score += 10
  }

  return matchedAnyTerm ? score : 0
}

// Extrai o trecho do conteúdo ao redor do primeiro termo encontrado
export function extractSnippet(content: string, terms: string[], maxLen = 160): string {
  const clean = stripHtml(content)
  const norm = normalize(clean)
  let bestIdx = -1
  let bestLen = 0
  for (const term of terms) {
    const idx = norm.indexOf(term)
    if (idx !== -1 && term.length > bestLen) {
      bestIdx = idx
      bestLen = term.length
    }
  }
  if (bestIdx === -1) return clean.slice(0, maxLen) + (clean.length > maxLen ? '…' : '')
  const start = Math.max(0, bestIdx - 50)
  const end = Math.min(clean.length, bestIdx + bestLen + 80)
  return `${start > 0 ? '…' : ''}${clean.slice(start, end).trim()}${end < clean.length ? '…' : ''}`
}

// Divide a consulta em termos (mín. 2 chars), tolerando acentos
export function parseQueryTerms(query: string): string[] {
  return Array.from(
    new Set(
      normalize(query)
        .split(/\s+/)
        .filter((t) => t.length >= 2),
    ),
  )
}

// Busca por relevância: retorna matches ordenados (score desc, depois data)
export function searchBrainItems(
  items: BrainSearchItem[],
  query: string,
  sourceFilter: string | null,
): BrainSearchMatch[] {
  const terms = parseQueryTerms(query)
  if (terms.length === 0) return []

  const pool =
    sourceFilter && sourceFilter !== 'all' ? items.filter((i) => i.source === sourceFilter) : items

  const matches: BrainSearchMatch[] = []
  for (const item of pool) {
    const score = scoreItem(item, terms, normalize(query))
    if (score <= 0) continue
    matches.push({
      item,
      score,
      snippet: extractSnippet(item.content || '', terms),
      field: normalize(item.title).includes(terms[0]) ? 'title' : 'content',
    })
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const da = new Date(a.item.updatedAt || a.item.createdAt || 0).getTime() || 0
    const db = new Date(b.item.updatedAt || b.item.createdAt || 0).includes
      ? new Date(b.item.updatedAt || b.item.createdAt || 0).getTime() || 0
      : 0
    return db - da
  })

  return matches
}
