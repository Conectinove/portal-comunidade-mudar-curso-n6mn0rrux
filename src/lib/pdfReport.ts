// Utilitário de exportação de PDF do Relatório Financeiro por Curso — Frente 2 (/gestao)
// Gera: título, período, data de geração, cards de totais e tabela por curso.
import { jsPDF } from 'jspdf'
import type { CourseReportData } from '@/services/financeiroCursoReport'

function fmtBrl(v: number): string {
  return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',')
}

function fmtDatePt(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('pt-BR')
  } catch (_) {
    return iso
  }
}

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  boleto: 'Boleto',
  outros: 'Outros',
}

export function exportFinancialReportPdf(data: CourseReportData): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 40
  const contentW = pageW - margin * 2
  let y = margin

  // Cabeçalho
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('Relatório Financeiro por Curso', margin, y)
  y += 16
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('Portal Comunidade MudarCurso', margin, y)
  doc.text('Gerado em ' + new Date().toLocaleString('pt-BR'), pageW - margin, y, { align: 'right' })
  y += 14
  doc.text('Período: ' + (data.period_label || '-'), margin, y)
  const af = data.applied_filters
  const filtrosExtra: string[] = []
  if (af?.course_id) filtrosExtra.push('Curso aplicado no relatório')
  if (af?.method && af.method !== 'todos') {
    filtrosExtra.push('Método: ' + (METHOD_LABELS[af.method] || af.method))
  }
  if (filtrosExtra.length > 0) {
    doc.text('Filtros: ' + filtrosExtra.join(' · '), pageW - margin, y, { align: 'right' })
  }
  y += 20

  // Cards de totais (grade 2×2)
  const cards: [string, string][] = [
    ['Receita total', fmtBrl(data.totals.total_revenue)],
    ['Pagamentos', String(data.totals.payments_count)],
    ['Ticket médio', fmtBrl(data.totals.average_ticket)],
    [
      'Pendente',
      fmtBrl(data.totals.pending_amount) + ' (' + (data.totals.pending_count || 0) + ')',
    ],
  ]
  const cardW = (contentW - 12) / 2
  const cardH = 46
  cards.forEach(([label, value], i) => {
    const cx = margin + (i % 2) * (cardW + 12)
    const cy = y + Math.floor(i / 2) * (cardH + 10)
    doc.setDrawColor(220, 220, 220)
    doc.setFillColor(246, 248, 246)
    doc.roundedRect(cx, cy, cardW, cardH, 6, 6, 'FD')
    doc.setFontSize(8)
    doc.setTextColor(110, 110, 110)
    doc.text(label.toUpperCase(), cx + 10, cy + 16)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(20, 90, 50)
    doc.text(value, cx + 10, cy + 34)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(0, 0, 0)
  })
  y += cardH * 2 + 10 + 20

  // Resumo por método
  const methods = ['pix', 'cartao', 'boleto', 'outros'] as const
  const methodLine =
    methods.map((m) => METHOD_LABELS[m] + ': ' + fmtBrl(data.by_method[m] || 0)).join('   ·   ') ||
    ''
  doc.setFontSize(9)
  doc.setTextColor(80, 80, 80)
  doc.text(methodLine, margin, y)
  doc.setTextColor(0, 0, 0)
  y += 24

  // Tabela por curso
  const cols = [
    { label: 'Curso', w: contentW * 0.3, align: 'left' as const },
    { label: 'Receita', w: contentW * 0.16, align: 'right' as const },
    { label: 'Pgts', w: contentW * 0.09, align: 'right' as const },
    { label: 'Ticket médio', w: contentW * 0.15, align: 'right' as const },
    { label: 'Pix', w: contentW * 0.1, align: 'right' as const },
    { label: 'Cartão', w: contentW * 0.1, align: 'right' as const },
    { label: 'Boleto', w: contentW * 0.1, align: 'right' as const },
  ]

  function drawTableHeader() {
    doc.setFillColor(240, 240, 240)
    doc.rect(margin, y, contentW, 20, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    let cx = margin
    for (const c of cols) {
      const tx = c.align === 'right' ? cx + c.w - 6 : cx + 6
      doc.text(c.label, tx, y + 13, { align: c.align })
      cx += c.w
    }
    doc.setFont('helvetica', 'normal')
    y += 20
  }

  drawTableHeader()

  const rows = data.courses.map((c) => [
    c.course_title || c.course_id,
    fmtBrl(c.total),
    String(c.count),
    fmtBrl(c.average_ticket || 0),
    fmtBrl(c.by_method.pix || 0),
    fmtBrl(c.by_method.cartao || 0),
    fmtBrl(c.by_method.boleto || 0),
  ])

  for (const row of rows) {
    if (y + 18 > pageH - margin) {
      doc.addPage()
      y = margin
      drawTableHeader()
    }
    doc.setFontSize(9)
    let cx = margin
    cols.forEach((c, i) => {
      let text = row[i] || ''
      const maxChars = Math.floor(c.w / 4.6)
      if (text.length > maxChars) text = text.slice(0, maxChars - 3) + '…'
      const tx = c.align === 'right' ? cx + c.w - 6 : cx + 6
      doc.text(text, tx, y + 13, { align: c.align })
      cx += c.w
    })
    doc.setDrawColor(235, 235, 235)
    doc.line(margin, y + 18, pageW - margin, y + 18)
    y += 18
  }

  if (rows.length === 0) {
    doc.setFontSize(10)
    doc.setTextColor(120, 120, 120)
    doc.text(
      'Nenhum pagamento confirmado em ' + (data.period_label || 'o período') + '.',
      margin,
      y + 14,
    )
    doc.setTextColor(0, 0, 0)
  }

  // Rodapé com a data de geração em todas as páginas
  const pageCount = doc.getNumberOfPages()
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p)
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text(
      'Relatório gerado em ' +
        new Date().toLocaleString('pt-BR') +
        ' — Portal Comunidade MudarCurso',
      pageW / 2,
      pageH - 20,
      { align: 'center' },
    )
    doc.setTextColor(0, 0, 0)
  }

  doc.save('relatorio-financeiro-cursos.pdf')
}
