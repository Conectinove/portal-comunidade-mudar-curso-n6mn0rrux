// Exportação CSV no padrão Excel BR: separador ';' + BOM UTF-8.

export type CsvCellValue = string | number | null | undefined

/** Monta o conteúdo do CSV (com BOM) a partir de cabeçalhos + linhas. */
export function buildCsv(headers: string[], rows: CsvCellValue[][]): string {
  const esc = (v: CsvCellValue): string => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))]
  return '\uFEFF' + lines.join('\r\n')
}

/** Dispara o download de um CSV gerado, com nome de arquivo descritivo. */
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Sufixo de data (YYYY-MM-DD) para nomear arquivos exportados. */
export function csvDateSuffix(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}
