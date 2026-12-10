// Frente 4 — Exportação do plano de estudos (CSV Excel-friendly + TXT legível).
// 100% frontend: Blob + download, sem endpoint. CSV usa ';' + BOM UTF-8 para acentos.

export interface PlanExportRow {
  trilha: string
  modulo: string
  aula: string
  status: string
}

function csvEscape(value: string): string {
  const v = (value || '').replace(/"/g, '""')
  return /[;"\r\n]/.test(v) ? '"' + v + '"' : v
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function dateStamp(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

export function buildPlanCsv(rows: PlanExportRow[], planoName?: string): string {
  const lines: string[] = []
  lines.push('Plano de Estudos' + (planoName ? ' - ' + planoName : ''))
  lines.push('Gerado em;' + new Date().toLocaleString('pt-BR'))
  lines.push('')
  lines.push(['Trilha', 'Módulo', 'Aula', 'Status'].map(csvEscape).join(';'))
  for (const r of rows) {
    lines.push([r.trilha, r.modulo, r.aula, r.status].map(csvEscape).join(';'))
  }
  const total = rows.length
  const done = rows.filter((r) => /conclu/i.test(r.status)).length
  lines.push('')
  lines.push('Total de aulas;' + total)
  lines.push('Aulas concluídas;' + done)
  lines.push('Progresso;' + (total > 0 ? Math.round((done / total) * 100) + '%' : '0%'))
  return '\uFEFF' + lines.join('\r\n')
}

export function buildPlanTxt(rows: PlanExportRow[], planoName?: string): string {
  const lines: string[] = []
  lines.push('PLANO DE ESTUDOS' + (planoName ? ' — ' + planoName : ''))
  lines.push('Gerado em: ' + new Date().toLocaleString('pt-BR'))
  lines.push('='.repeat(48))
  lines.push('')
  let currentTrack = ''
  let currentModule = ''
  for (const r of rows) {
    if (r.trilha !== currentTrack) {
      currentTrack = r.trilha
      currentModule = ''
      lines.push('')
      lines.push('📚 ' + currentTrack)
      lines.push('-'.repeat(48))
    }
    if (r.modulo !== currentModule) {
      currentModule = r.modulo
      lines.push('  📁 ' + currentModule)
    }
    const check = /conclu/i.test(r.status) ? '[x]' : '[ ]'
    lines.push('    ' + check + ' ' + r.aula + ' (' + r.status + ')')
  }
  const total = rows.length
  const done = rows.filter((r) => /conclu/i.test(r.status)).length
  lines.push('')
  lines.push('='.repeat(48))
  lines.push('Total de aulas: ' + total)
  lines.push(
    'Concluídas: ' + done + ' (' + (total > 0 ? Math.round((done / total) * 100) : 0) + '%)',
  )
  return '\uFEFF' + lines.join('\n')
}

export function downloadPlanCsv(rows: PlanExportRow[], planoName?: string) {
  const csv = buildPlanCsv(rows, planoName)
  download(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    'plano-de-estudos-' + dateStamp() + '.csv',
  )
}

export function downloadPlanTxt(rows: PlanExportRow[], planoName?: string) {
  const txt = buildPlanTxt(rows, planoName)
  download(
    new Blob([txt], { type: 'text/plain;charset=utf-8;' }),
    'plano-de-estudos-' + dateStamp() + '.txt',
  )
}
