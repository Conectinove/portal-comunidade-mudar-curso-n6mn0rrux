import { jsPDF } from 'jspdf'
import type { AuthorStat } from '@/components/community/FeedAnalyticsDashboard'

export interface CustomReportPdfOptions {
  name: string
  period: string
  notes?: string
  groupByAuthor?: boolean
  blocks?: string[]
  metrics: Array<{
    id: string
    label: string
    category: string
    value: string | number
  }>
  topAuthors?: AuthorStat[]
  generatedAt?: Date
  blockSummaries?: Array<{
    id: string
    title: string
    summary: string
  }>
}

export function generateCustomReportPdf(options: CustomReportPdfOptions): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth() // 210mm
  const pageHeight = doc.internal.pageSize.getHeight() // 297mm
  const margin = 14
  const contentWidth = pageWidth - margin * 2 // 182mm
  const now = options.generatedAt || new Date()

  // 1. Cabeçalho Premium com identidade MudarCurso (Gradiente simulado roxo/fuchsia)
  doc.setFillColor(109, 40, 217) // #6d28d9
  doc.rect(0, 0, pageWidth, 24, 'F')

  doc.setFillColor(217, 70, 239) // #d946ef fuchsia
  doc.rect(0, 24, pageWidth, 2.5, 'F')

  doc.setFillColor(245, 243, 255) // #f5f3ff lavanda sutil
  doc.rect(0, 26.5, pageWidth, 12, 'F')

  // Texto do cabeçalho
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(255, 255, 255)
  doc.text('COMUNIDADE MUDARCURSO', margin, 11)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(243, 232, 255)
  doc.text('Relatório Analítico Customizado · Painel de Gestão & Métricas', margin, 17)

  // Data e hora de emissão no canto superior direito
  doc.setFontSize(7.5)
  const emissaoStr = `Gerado em: ${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
  doc.text(emissaoStr, pageWidth - margin, 17, { align: 'right' })

  // Subtítulo com período e nome
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(91, 33, 182)
  doc.text(`Relatório: ${options.name}`, margin, 34)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(`Período: ${options.period}`, pageWidth - margin, 34, { align: 'right' })

  let currentY = 44

  // Se houver anotações adicionais
  if (options.notes && options.notes.trim()) {
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(margin, currentY, contentWidth, 12, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(51, 65, 85)
    doc.text('Anotações:', margin + 3, currentY + 5)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    const splitNotes = doc.splitTextToSize(options.notes, contentWidth - 25)
    doc.text(splitNotes[0] || '', margin + 22, currentY + 5)

    currentY += 16
  }

  // 2. Tabela de Métricas do Relatório
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(15, 23, 42)
  doc.text('Métricas Consolidadas no Período', margin, currentY)
  currentY += 4

  // Cabeçalho da tabela de métricas
  doc.setFillColor(241, 245, 249)
  doc.setDrawColor(203, 213, 225)
  doc.rect(margin, currentY, contentWidth, 7, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(71, 85, 105)
  doc.text('MÉTRICA', margin + 3, currentY + 4.8)
  doc.text('CATEGORIA', margin + 95, currentY + 4.8)
  doc.text('VALOR NO PERÍODO', pageWidth - margin - 3, currentY + 4.8, { align: 'right' })
  currentY += 7

  // Linhas das métricas
  options.metrics.forEach((m, idx) => {
    const isEven = idx % 2 === 0
    if (isEven) {
      doc.setFillColor(255, 255, 255)
    } else {
      doc.setFillColor(248, 250, 252)
    }
    doc.setDrawColor(241, 245, 249)
    doc.rect(margin, currentY, contentWidth, 7, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(30, 41, 59)
    doc.text(m.label, margin + 3, currentY + 4.8)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(m.category, margin + 95, currentY + 4.8)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(109, 40, 217) // Destaque violeta
    doc.text(String(m.value), pageWidth - margin - 3, currentY + 4.8, { align: 'right' })

    currentY += 7
  })

  currentY += 6

  // 2.5 Se houver blocos analíticos adicionais selecionados
  if (options.blockSummaries && options.blockSummaries.length > 0) {
    if (currentY > pageHeight - 60) {
      doc.addPage()
      currentY = 20
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(15, 23, 42)
    doc.text('Blocos Analíticos Inclusos', margin, currentY)
    currentY += 4

    doc.setFillColor(241, 245, 249)
    doc.setDrawColor(203, 213, 225)
    doc.rect(margin, currentY, contentWidth, 7, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    doc.text('BLOCO ANALÍTICO', margin + 3, currentY + 4.8)
    doc.text('RESUMO DO PERÍODO', margin + 80, currentY + 4.8)
    currentY += 7

    options.blockSummaries.forEach((b, bIdx) => {
      if (currentY > pageHeight - 20) {
        doc.addPage()
        currentY = 20
      }

      const isEven = bIdx % 2 === 0
      doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252)
      doc.setDrawColor(241, 245, 249)
      doc.rect(margin, currentY, contentWidth, 6.5, 'FD')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(15, 23, 42)
      doc.text(b.title.slice(0, 36), margin + 3, currentY + 4.5)

      doc.setFont('helvetica', 'normal')
      doc.setTextColor(71, 85, 105)
      doc.text(b.summary.slice(0, 60), margin + 80, currentY + 4.5)

      currentY += 6.5
    })

    currentY += 6
  }

  // 3. Se for agrupado por autor OU houver lista de top autores para exibir
  if (options.groupByAuthor && options.topAuthors && options.topAuthors.length > 0) {
    // Quebrar página se estiver próximo do rodapé
    if (currentY > pageHeight - 75) {
      doc.addPage()
      currentY = 20
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(15, 23, 42)
    doc.text('Desempenho Agrupado por Autor (Top 10 do Período)', margin, currentY)
    currentY += 4

    // Cabeçalho da tabela de autores
    doc.setFillColor(241, 245, 249)
    doc.setDrawColor(203, 213, 225)
    doc.rect(margin, currentY, contentWidth, 7, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    doc.text('#', margin + 3, currentY + 4.8)
    doc.text('AUTOR', margin + 10, currentY + 4.8)
    doc.text('POSTS', margin + 85, currentY + 4.8, { align: 'right' })
    doc.text('VIEWS', margin + 115, currentY + 4.8, { align: 'right' })
    doc.text('CURTIDAS', margin + 145, currentY + 4.8, { align: 'right' })
    doc.text('ENGAJAMENTO', pageWidth - margin - 3, currentY + 4.8, { align: 'right' })
    currentY += 7

    options.topAuthors.slice(0, 10).forEach((author, idx) => {
      // Checar quebra de página
      if (currentY > pageHeight - 25) {
        doc.addPage()
        currentY = 20
      }

      const isEven = idx % 2 === 0
      doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252)
      doc.setDrawColor(241, 245, 249)
      doc.rect(margin, currentY, contentWidth, 6.5, 'FD')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(`${idx + 1}º`, margin + 3, currentY + 4.5)

      doc.setTextColor(15, 23, 42)
      const cleanName = (author.name || `Autor #${idx + 1}`).slice(0, 32)
      doc.text(cleanName, margin + 10, currentY + 4.5)

      doc.setFont('helvetica', 'normal')
      doc.setTextColor(51, 65, 85)
      doc.text(String(author.postsCount || 0), margin + 85, currentY + 4.5, { align: 'right' })
      doc.text((author.totalViews || 0).toLocaleString('pt-BR'), margin + 115, currentY + 4.5, {
        align: 'right',
      })
      doc.text((author.totalLikes || 0).toLocaleString('pt-BR'), margin + 145, currentY + 4.5, {
        align: 'right',
      })

      // Engajamento estimado por autor
      const authorEng =
        author.totalViews > 0
          ? ((author.totalLikes / author.totalViews) * 100).toFixed(1) + '%'
          : author.postsCount > 0
            ? ((author.totalLikes / author.postsCount) * 10).toFixed(1) + '%'
            : '0%'

      doc.setFont('helvetica', 'bold')
      doc.setTextColor(109, 40, 217)
      doc.text(authorEng, pageWidth - margin - 3, currentY + 4.5, { align: 'right' })

      currentY += 6.5
    })
  }

  // 4. Rodapé em todas as páginas
  const totalPages = doc.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)

    // Linha divisória
    doc.setDrawColor(226, 232, 240)
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(148, 163, 184)
    doc.text(
      'Documento confidencial gerado pelo Portal Comunidade MudarCurso · Uso interno administrativo',
      margin,
      pageHeight - 8,
    )
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    })
  }

  return doc
}
