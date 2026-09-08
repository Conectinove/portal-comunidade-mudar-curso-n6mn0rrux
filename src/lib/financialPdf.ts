import { jsPDF } from 'jspdf'
import type { EnrollmentRecord } from '@/types/community'

export interface FinancialReportData {
  month: number // 1-12
  year: number
  generatedAt: Date
  enrollments: EnrollmentRecord[]
  metrics: {
    receitaTotal: number
    receitaPrevista: number
    totalPagas: number
    totalPendentes: number
    totalInadimplentes: number
    totalMatriculas: number
    taxaConversao: string
  }
}

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export function generateFinancialReportPdf(data: FinancialReportData): jsPDF {
  // A4 Retrato: 210mm x 297mm
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth() // 210
  const pageHeight = doc.internal.pageSize.getHeight() // 297
  const margin = 14
  const contentWidth = pageWidth - margin * 2 // 182

  // 1. Cabeçalho com identidade visual Planner 360 (gradiente roxo-rosa simulado)
  // Faixa superior roxo profundo
  doc.setFillColor(109, 40, 217) // #6d28d9
  doc.rect(0, 0, pageWidth, 24, 'F')

  // Faixa rosa vibrante de destaque
  doc.setFillColor(236, 72, 153) // #ec4899
  doc.rect(0, 24, pageWidth, 3, 'F')

  // Faixa sutil lavanda abaixo
  doc.setFillColor(245, 243, 255) // #f5f3ff
  doc.rect(0, 27, pageWidth, 12, 'F')

  // Texto do cabeçalho
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(255, 255, 255)
  doc.text('COMUNIDADE MUDARCURSO', margin, 12)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(243, 232, 255) // violeta claro
  doc.text('Relatório Financeiro & Faturamento Mensal · Método Planner 360', margin, 18)

  // Data de emissão no canto direito do cabeçalho
  doc.setFontSize(7.5)
  doc.setTextColor(243, 232, 255)
  const emissaoStr = `Emitido em: ${data.generatedAt.toLocaleDateString('pt-BR')} às ${data.generatedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
  doc.text(emissaoStr, pageWidth - margin, 18, { align: 'right' })

  // Subfaixa de período
  const monthName = MONTH_NAMES_PT[data.month - 1] || 'Mês'
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(91, 33, 182) // violeta escuro
  doc.text(`Período de Referência: ${monthName} de ${data.year}`, margin, 35)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(
    `Total de matrículas no período: ${data.metrics.totalMatriculas}`,
    pageWidth - margin,
    35,
    {
      align: 'right',
    },
  )

  // 2. Cartões de Métricas Principais (KPIs)
  const kpiTop = 44
  const kpiHeight = 22
  const kpiGap = 3
  const kpiWidth = (contentWidth - kpiGap * 3) / 4

  const kpis = [
    {
      title: 'RECEITA TOTAL RECEBIDA',
      value: `R$ ${data.metrics.receitaTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${data.metrics.totalPagas} pagas`,
      color: [16, 185, 129] as [number, number, number], // emerald
      bgColor: [236, 253, 245] as [number, number, number],
      borderColor: [167, 243, 208] as [number, number, number],
    },
    {
      title: 'RECEITA PREVISTA',
      value: `R$ ${data.metrics.receitaPrevista.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${data.metrics.totalPendentes} pendentes`,
      color: [217, 119, 6] as [number, number, number], // amber
      bgColor: [254, 252, 232] as [number, number, number],
      borderColor: [254, 240, 138] as [number, number, number],
    },
    {
      title: 'INADIMPLENTES',
      value: `${data.metrics.totalInadimplentes}`,
      subtitle: 'boletos/cobranças vencidas',
      color: [225, 29, 72] as [number, number, number], // rose
      bgColor: [255, 241, 242] as [number, number, number],
      borderColor: [254, 205, 211] as [number, number, number],
    },
    {
      title: 'TAXA DE CONVERSÃO',
      value: `${data.metrics.taxaConversao}%`,
      subtitle: `${data.metrics.totalPagas} de ${data.metrics.totalMatriculas} alunos`,
      color: [124, 58, 237] as [number, number, number], // violeta
      bgColor: [245, 243, 255] as [number, number, number],
      borderColor: [221, 214, 254] as [number, number, number],
    },
  ]

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (kpiWidth + kpiGap)
    // Box
    doc.setFillColor(kpi.bgColor[0], kpi.bgColor[1], kpi.bgColor[2])
    doc.setDrawColor(kpi.borderColor[0], kpi.borderColor[1], kpi.borderColor[2])
    doc.setLineWidth(0.4)
    doc.roundedRect(x, kpiTop, kpiWidth, kpiHeight, 2, 2, 'FD')

    // Título
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.5)
    doc.setTextColor(100, 116, 139)
    doc.text(kpi.title, x + 3, kpiTop + 5.5)

    // Valor principal
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2])
    doc.text(kpi.value, x + 3, kpiTop + 13)

    // Subtítulo
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6)
    doc.setTextColor(100, 116, 139)
    doc.text(kpi.subtitle, x + 3, kpiTop + 18.5)
  })

  // 3. Tabela Detalhada de Matrículas do Mês
  let currentY = kpiTop + kpiHeight + 8

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(30, 27, 75)
  doc.text('Detalhamento das Matrículas do Período', margin, currentY)

  currentY += 4

  // Definição das Colunas da Tabela
  // Total de largura: 182mm
  // Aluno: 42mm, Turma: 34mm, Código: 24mm, Valor: 18mm, Pagamento: 22mm, Status: 20mm, Data: 22mm
  const cols = [
    { header: 'ALUNO', width: 44 },
    { header: 'TURMA', width: 34 },
    { header: 'CÓDIGO', width: 26 },
    { header: 'VALOR', width: 18 },
    { header: 'FORMA', width: 18 },
    { header: 'STATUS', width: 20 },
    { header: 'DATA / VENC.', width: 22 },
  ]

  const drawTableHeader = (y: number) => {
    doc.setFillColor(109, 40, 217) // Roxo cabeçalho
    doc.rect(margin, y, contentWidth, 7, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(255, 255, 255)

    let colX = margin + 2
    cols.forEach((col) => {
      doc.text(col.header, colX, y + 4.8)
      colX += col.width
    })
  }

  drawTableHeader(currentY)
  currentY += 7

  if (data.enrollments.length === 0) {
    // Linha vazia
    doc.setFillColor(249, 250, 251)
    doc.rect(margin, currentY, contentWidth, 12, 'F')
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(
      'Nenhuma matrícula registrada para o mês e ano selecionados.',
      pageWidth / 2,
      currentY + 7.5,
      { align: 'center' },
    )
    currentY += 14
  } else {
    data.enrollments.forEach((enr, i) => {
      // Se estourar a página, adicionar nova página e redesenhar cabeçalho
      if (currentY > pageHeight - 22) {
        doc.addPage()
        // Pequeno cabeçalho de continuação
        doc.setFillColor(109, 40, 217)
        doc.rect(0, 0, pageWidth, 12, 'F')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(9)
        doc.setTextColor(255, 255, 255)
        doc.text(
          `COMUNIDADE MUDARCURSO · Relatório Financeiro (${monthName}/${data.year}) - Continuação`,
          margin,
          8,
        )
        currentY = 18
        drawTableHeader(currentY)
        currentY += 7
      }

      // Linha zebra
      const isZebra = i % 2 === 1
      if (isZebra) {
        doc.setFillColor(248, 250, 252) // #f8fafc
        doc.rect(margin, currentY, contentWidth, 7.5, 'F')
      }

      // Linha separadora bem suave
      doc.setDrawColor(241, 245, 249)
      doc.setLineWidth(0.2)
      doc.line(margin, currentY + 7.5, margin + contentWidth, currentY + 7.5)

      // Dados
      const studentName = enr.student_name || enr.expand?.student?.name || 'Aluno'
      const truncatedName = studentName.length > 24 ? studentName.slice(0, 23) + '…' : studentName
      const className = enr.expand?.class?.name || 'SERPRÓ — Turma 1'
      const truncatedClass = className.length > 20 ? className.slice(0, 19) + '…' : className
      const accessCode = enr.access_code || '—'
      const amount = enr.amount || 297.0
      const billingType = enr.billing_type || (enr.pix_copy_paste ? 'PIX' : 'Asaas')

      // Status
      const isPaid = enr.payment_status === 'paga'
      const isCancelled = enr.payment_status === 'cancelada'
      let statusLabel = 'PENDENTE'
      let statusColor: [number, number, number] = [217, 119, 6] // amber
      if (isPaid) {
        statusLabel = 'PAGA'
        statusColor = [16, 185, 129] // emerald
      } else if (isCancelled) {
        statusLabel = 'CANCELADA'
        statusColor = [100, 116, 139] // cinza
      } else if (enr.due_date && new Date(enr.due_date) < new Date()) {
        statusLabel = 'ATRASADA'
        statusColor = [225, 29, 72] // rose
      }

      // Data exibida
      let dateLabel = '—'
      if (isPaid && enr.paid_at) {
        dateLabel = new Date(enr.paid_at).toLocaleDateString('pt-BR')
      } else if (enr.due_date) {
        dateLabel = `V:${new Date(enr.due_date).toLocaleDateString('pt-BR')}`
      } else if (enr.created) {
        dateLabel = new Date(enr.created).toLocaleDateString('pt-BR')
      }

      let colX = margin + 2
      // Aluno
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(30, 27, 75)
      doc.text(truncatedName, colX, currentY + 4.8)
      colX += cols[0].width

      // Turma
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.setTextColor(71, 85, 105)
      doc.text(truncatedClass, colX, currentY + 4.8)
      colX += cols[1].width

      // Código do Aluno
      doc.setFont('courier', 'bold')
      doc.setFontSize(6.5)
      doc.setTextColor(190, 24, 93) // rosa escuro
      doc.text(accessCode, colX, currentY + 4.8)
      colX += cols[2].width

      // Valor
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7)
      doc.setTextColor(15, 23, 42)
      doc.text(`R$ ${amount.toFixed(2)}`, colX, currentY + 4.8)
      colX += cols[3].width

      // Forma
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.setTextColor(100, 116, 139)
      doc.text(billingType.toUpperCase(), colX, currentY + 4.8)
      colX += cols[4].width

      // Status
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7)
      doc.setTextColor(statusColor[0], statusColor[1], statusColor[2])
      doc.text(statusLabel, colX, currentY + 4.8)
      colX += cols[5].width

      // Data
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.setTextColor(100, 116, 139)
      doc.text(dateLabel, colX, currentY + 4.8)

      currentY += 7.5
    })
  }

  // 4. Rodapé fixo na página
  const totalPages = doc.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)

    // Linha divisória rosa/roxa no rodapé
    doc.setFillColor(236, 72, 153)
    doc.rect(margin, pageHeight - 14, contentWidth, 0.5, 'F')

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(148, 163, 184)
    doc.text(
      'Comunidade MudarCurso · Painel Financeiro Integrado Asaas · Sistema Oficial',
      margin,
      pageHeight - 9,
    )
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 9, { align: 'right' })
  }

  return doc
}

export function downloadFinancialReportPdf(data: FinancialReportData) {
  const doc = generateFinancialReportPdf(data)
  const monthPadded = String(data.month).padStart(2, '0')
  const filename = `Relatorio-Financeiro-MudarCurso-${data.year}-${monthPadded}.pdf`
  doc.save(filename)
}
