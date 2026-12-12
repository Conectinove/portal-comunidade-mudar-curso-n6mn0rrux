// src/lib/customTextsJsonExport.ts
// Exportação em JSON dos textos salvos do Lab de Digitação (modal "Texto
// personalizado" → "Meus textos salvos"). FRENTE 2: array com nome, conteúdo,
// categoria e datas de criação/edição, respeitando a busca e o filtro de
// categoria ativos no modal. Download via Blob + a.download. Sem dependências.

export interface CustomTextJsonRow {
  nome: string
  conteudo: string
  categoria: string
  criado_em: string
  atualizado_em: string
}

export interface CustomTextJsonExportOptions {
  studentName: string
  /** Textos exportados — já filtrados pela busca e categoria ativas. */
  rows: CustomTextJsonRow[]
  /** Total de textos salvos do aluno (para indicar quantos foram exportados). */
  totalCount: number
  searchQuery?: string
  categoryFilter?: string
}

export function downloadCustomTextsJson(options: CustomTextJsonExportOptions): boolean {
  const { studentName, rows, totalCount, searchQuery, categoryFilter } = options
  if (rows.length === 0) return false

  const filtro = (searchQuery ?? '').trim()
  const categoria = (categoryFilter ?? '').trim()
  const payload = {
    aplicacao: 'Portal Comunidade Mudar Curso — Lab de Digitação',
    aluno: studentName || 'Aluno(a)',
    gerado_em: new Date().toISOString(),
    exportados: rows.length,
    total_salvos: totalCount,
    filtro_busca: filtro || null,
    filtro_categoria: categoria || null,
    textos: rows,
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `textos-digitacao-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  return true
}
