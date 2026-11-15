// Busca inteligente do Segundo Cérebro: ranking por relevância combinando
// título, conteúdo e fonte, com extração de trecho para destaque.
// Busca LEXICAL (sem IA/embeddings) — a UI rotula como "Busca inteligente".

import type { MagicAuthorBrainItem } from '@/types/magicAuthorBrain'

export interface BrainSearchMatch {
  item: MagicAuthorBrainItem
  score: number
  snippet: string
  field: 'title' | 'content' | 'source'
}

// Período de datas aplicado ao filtro da busca (baseado em createdAt)
export type BrainSearchPeriod = '7d' | '30d' | 'all'

// Ordenação dos resultados: relevância (score) ou mais recentes primeiro
export type BrainSearchSort = 'relevancia' | 'recentes'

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

function toTime(value: string | undefined): number {
  if (!value) return 0
  const t = new Date(value).getTime()
  return Number.isFinite(t) ? t : 0
}

const PERIOD_MS: Record<Exclude<BrainSearchPeriod, 'all'>, number> = {
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
}

function itemWithinPeriod(item: MagicAuthorBrainItem, period: BrainSearchPeriod): boolean {
  if (period === 'all') return true
  const created = toTime(item.createdAt)
  if (!created) return true // itens sem data válida não são descartados pelo período
  return Date.now() - created <= PERIOD_MS[period]
}

const SOURCE_LABELS: Record<string, string> = {
  note: 'nota',
  document: 'documento',
  drive: 'google drive',
  gmail: 'gmail',
  calendar: 'calendário',
  sheets: 'planilhas',
  docs: 'documentos',
  projeto: 'projeto',
  notas: 'notas',
  notion: 'notion',
  slides: 'apresentações slides',
  'onedrive-excel': 'onedrive excel planilhas',
  link: 'link',
}

const SOURCE_LABELS_BY_LOCATION: Record<string, string> = {}

// Pesos do ranking: título vale mais que conteúdo
const TITLE_WEIGHT_PREFIX = 30
const TITLE_WEIGHT = 18
const CONTENT_WEIGHT_PER_HIT = 6
const CONTENT_WEIGHT_MAX = 24
const SOURCE_WEIGHT = 8

// Calcula score (0-100+) de um item contra a consulta.
// Multi-termo AND: o item SÓ pontua se TODOS os termos casarem
// (título, conteúdo ou fonte), com o título ponderado acima do conteúdo.
function scoreItem(item: MagicAuthorBrainItem, terms: string[], rawQuery: string): number {
  const title = normalize(item.title)
  const content = normalize(stripHtml(item.contentHtml || ''))
  const source = normalize(
    SOURCE_LABELS[item.source] || SOURCE_LABELS_BY_LOCATION[item.location] || item.location || '',
  )

  if (terms.length === 0) return 0

  let score = 0
  let matchedAllTerms = true

  for (const term of terms) {
    let termMatched = false
    if (title.includes(term)) {
      score += title.startsWith(term) ? TITLE_WEIGHT_PREFIX : TITLE_WEIGHT
      termMatched = true
    }
    const contentHits = countOccurrences(content, term)
    if (contentHits > 0) {
      score += Math.min(contentHits * CONTENT_WEIGHT_PER_HIT, CONTENT_WEIGHT_MAX)
      termMatched = true
    }
    if (source.includes(term)) {
      score += SOURCE_WEIGHT
      termMatched = true
    }
    if (!termMatched) {
      matchedAllTerms = false
      break
    }
  }

  // Faltou algum termo: o item não entra no resultado (multi-termo AND)
  if (!matchedAllTerms) return 0

  // Busca pela frase completa (bônus, não obrigatória)
  if (rawQuery.length > 3) {
    if (title.includes(rawQuery)) score += 20
    if (content.includes(rawQuery)) score += 10
  }

  return score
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

export interface BrainSearchOptions {
  sourceFilter?: string | null
  period?: BrainSearchPeriod
  sort?: BrainSearchSort
}

// Busca lexical com filtros de fonte, período e ordenação.
// Multi-termo AND: só retornam itens que contêm TODOS os termos.
export function searchBrainItems(
  items: MagicAuthorBrainItem[],
  query: string,
  sourceFilter: string | null,
  options?: BrainSearchOptions,
): BrainSearchMatch[] {
  const terms = parseQueryTerms(query)
  if (terms.length === 0) return []

  const period = options?.period ?? 'all'
  const sort = options?.sort ?? 'relevancia'

  const pool = items
    .filter((i) => (sourceFilter && sourceFilter !== 'all' ? i.source === sourceFilter : true))
    .filter((i) => itemWithinPeriod(i, period))

  const matches: BrainSearchMatch[] = []
  for (const item of pool) {
    const score = scoreItem(item, terms, normalize(query))
    if (score <= 0) continue
    matches.push({
      item,
      score,
      snippet: extractSnippet(item.contentHtml || '', terms),
      field: normalize(item.title).includes(terms[0]) ? 'title' : 'content',
    })
  }

  matches.sort((a, b) => {
    if (sort === 'recentes') {
      const da = toTime(a.item.createdAt)
      const db = toTime(b.item.createdAt)
      if (db !== da) return db - da
      return b.score - a.score
    }
    if (b.score !== a.score) return b.score - a.score
    return toTime(b.item.createdAt) - toTime(a.item.createdAt)
  })

  return matches
}
