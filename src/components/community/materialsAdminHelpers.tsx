import { useMemo } from 'react'
import type { StudyMaterialRecord } from '@/types/community'

export type AdminSortKey = 'recent' | 'title' | 'type' | 'created' | 'updated' | 'status'
export type SortDir = 'asc' | 'desc'

export interface AdminSortState {
  key: AdminSortKey
  dir: SortDir
}

/** Padrão = comportamento de hoje: mais recentes primeiro. */
export const DEFAULT_SORT: AdminSortState = { key: 'recent', dir: 'desc' }

export function getAuthorName(m: StudyMaterialRecord): string {
  return m.expand?.uploaded_by?.name || m.expand?.uploaded_by?.email || ''
}

function searchableText(m: StudyMaterialRecord): string {
  return [
    m.title,
    m.description,
    m.html_content,
    m.expand?.uploaded_by?.name,
    m.expand?.uploaded_by?.email,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

function compareValues(a: StudyMaterialRecord, b: StudyMaterialRecord, key: AdminSortKey): number {
  switch (key) {
    case 'recent':
      return (b.updated || b.created || '').localeCompare(a.updated || a.created || '')
    case 'created':
      return (a.created || '').localeCompare(b.created || '')
    case 'updated':
      return (a.updated || '').localeCompare(b.updated || '')
    case 'title':
      return a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base', numeric: true })
    case 'type':
      return a.type.localeCompare(b.type, 'pt-BR', { sensitivity: 'base', numeric: true })
    case 'status':
      return (a.published === false ? 1 : 0) - (b.published === false ? 1 : 0)
    default:
      return 0
  }
}

export function filterAndSortMaterials(
  materials: StudyMaterialRecord[],
  search: string,
  selectedTypes: string[],
  status: 'todos' | 'publicado' | 'oculto',
  sort: AdminSortState,
): StudyMaterialRecord[] {
  const q = search.trim().toLowerCase()
  const list = materials.filter((m) => {
    if (q && !searchableText(m).includes(q)) return false
    if (selectedTypes.length > 0 && !selectedTypes.includes(m.type)) return false
    if (status === 'publicado' && m.published === false) return false
    if (status === 'oculto' && m.published !== false) return false
    return true
  })
  if (sort.key === 'recent' && sort.dir === 'desc') {
    return list // comportamento original: ordem do backend (mais recentes primeiro)
  }
  return [...list].sort((a, b) => {
    const cmp = compareValues(a, b, sort.key)
    return sort.dir === 'asc' ? cmp : -cmp
  })
}

/** Divide o texto em segmentos, marcando o trecho correspondente à busca. */
export function splitHighlight(text: string, query: string): { seg: string; hit: boolean }[] {
  const queryLc = query.trim().toLowerCase()
  if (!queryLc || !text) return [{ seg: text, hit: false }]
  const lower = text.toLowerCase()
  const out: { seg: string; hit: boolean }[] = []
  let i = 0
  while (i < text.length && out.length <= 24) {
    const found = lower.indexOf(queryLc, i)
    if (found === -1) {
      out.push({ seg: text.slice(i), hit: false })
      break
    }
    if (found > i) out.push({ seg: text.slice(i, found), hit: false })
    out.push({ seg: text.slice(found, found + queryLc.length), hit: true })
    i = found + queryLc.length
  }
  if (i < text.length && out.length > 24) out.push({ seg: text.slice(i), hit: false })
  return out
}

export function HighlightedText({ text, query }: { text: string; query: string }) {
  const parts = useMemo(() => splitHighlight(text, query), [text, query])
  return (
    <>
      {parts.map((p, idx) =>
        p.hit ? (
          <mark
            key={idx}
            className="rounded bg-yellow-200 px-0.5 text-foreground dark:bg-yellow-500/40"
          >
            {p.seg}
          </mark>
        ) : (
          <span key={idx}>{p.seg}</span>
        ),
      )}
    </>
  )
}

/* ------------- Exportação CSV (client-side: BOM UTF-8 + separador ";") ------------- */

function csvCell(v: string): string {
  if (/[";\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`
  return v
}

function fmtDate(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso ?? ''
  return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

export function exportMaterialsCsv(list: StudyMaterialRecord[]): boolean {
  if (list.length === 0) return false
  const header = ['Título', 'Tipo', 'Status', 'Criado em', 'Atualizado em', 'Autor']
  const rows = list.map((m) => [
    m.title ?? '',
    m.type ?? '',
    m.published === false ? 'Oculto' : 'Publicado',
    fmtDate(m.created),
    fmtDate(m.updated),
    getAuthorName(m),
  ])
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const today = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `materiais-${today}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}

/** Linha de resumo dos filtros ativos (para contagem "X materiais"). */
export function filterSummaryLabel(count: number, total: number): string {
  if (count === total) return `${count} material${count === 1 ? '' : 'ais'}`
  return `${count} de ${total} material${total === 1 ? '' : 'ais'}`
}

export const adminSortAriaLabel = (label: string, dir: SortDir) =>
  `Ordenar por ${label} (${dir === 'asc' ? 'crescente' : 'decrescente'})`
