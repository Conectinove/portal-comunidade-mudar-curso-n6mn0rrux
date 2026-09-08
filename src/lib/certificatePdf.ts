import { jsPDF } from 'jspdf'

export interface CertificateData {
  userName: string
  track: string
  hours: number
  lessonsCount: number
  issueDate: string
  verificationCode: string
}

export function generateCertificatePdf(data: CertificateData): jsPDF {
  // A4 Paisagem: 297mm x 210mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  })

  const width = doc.internal.pageSize.getWidth() // 297
  const height = doc.internal.pageSize.getHeight() // 210

  // 1. Fundo suave
  doc.setFillColor(253, 251, 255)
  doc.rect(0, 0, width, height, 'F')

  // 2. Bordas decorativas duplas estilo Planner 360
  // Borda externa em tom roxo-escuro suave
  doc.setDrawColor(216, 180, 254) // #d8b4fe
  doc.setLineWidth(1.5)
  doc.roundedRect(10, 10, width - 20, height - 20, 6, 6, 'S')

  // Borda interna fina rosa
  doc.setDrawColor(244, 114, 182) // #f472b6
  doc.setLineWidth(0.6)
  doc.roundedRect(13, 13, width - 26, height - 26, 4, 4, 'S')

  // Faixa decorativa no topo (gradiente simulado com faixas)
  doc.setFillColor(124, 58, 237) // violeta
  doc.rect(13, 13, width - 26, 6, 'F')
  doc.setFillColor(236, 72, 153) // rosa
  doc.rect(13, 19, width - 26, 2, 'F')

  // Faixa decorativa no rodapé
  doc.setFillColor(236, 72, 153) // rosa
  doc.rect(13, height - 21, width - 26, 2, 'F')
  doc.setFillColor(124, 58, 237) // violeta
  doc.rect(13, height - 19, width - 26, 6, 'F')

  // Cabeçalho da Instituição
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(109, 40, 217) // #6d28d9
  doc.setFontSize(14)
  doc.text('COMUNIDADE MUDARCURSO · PLANNER 360', width / 2, 36, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(140, 130, 158)
  doc.text('Programa Oficial de Capacitação, Foco e Constância nos Estudos', width / 2, 42, {
    align: 'center',
  })

  // Título do Certificado
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 27, 75) // escuro
  doc.setFontSize(28)
  doc.text('CERTIFICADO DE CONCLUSÃO', width / 2, 60, { align: 'center' })

  // Linha sutil separadora
  doc.setDrawColor(236, 72, 153)
  doc.setLineWidth(1)
  doc.line(width / 2 - 35, 65, width / 2 + 35, 65)

  // Texto certificamos que
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(80, 70, 95)
  doc.text('Certificamos para os devidos fins que', width / 2, 78, { align: 'center' })

  // Nome do Estudante (Destacado)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  doc.setTextColor(124, 58, 237) // violeta forte
  doc.text(data.userName, width / 2, 92, { align: 'center' })

  // Detalhes da Trilha
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(60, 50, 75)
  const paragraph =
    `concluiu com êxito todas as ${data.lessonsCount} aulas práticas e teóricas da Trilha Oficial de ` +
    `"${data.track.toUpperCase()}" na Sala de Aula da Comunidade MudarCurso, ` +
    `perfazendo uma carga horária estimada de ${data.hours} hora(s) de estudos.`

  const splitText = doc.splitTextToSize(paragraph, 210)
  doc.text(splitText, width / 2, 105, { align: 'center' })

  // Carimbo / Selo de Aprovação Simulado
  doc.setDrawColor(124, 58, 237)
  doc.setLineWidth(0.8)
  doc.roundedRect(width / 2 - 40, 128, 80, 18, 3, 3, 'S')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(124, 58, 237)
  doc.text('✓ TODAS AS AULAS DOMINADAS', width / 2, 137, { align: 'center' })
  doc.setFontSize(8)
  doc.setTextColor(100, 90, 120)
  doc.text('Aproveitamento: 100% da Trilha', width / 2, 142, { align: 'center' })

  // Assinaturas e Data
  const ySign = 166

  // Linha esquerda - Coordenação Pedagógica
  doc.setDrawColor(180, 170, 195)
  doc.setLineWidth(0.5)
  doc.line(40, ySign, 115, ySign)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(45, 38, 75)
  doc.text('Comunidade MudarCurso', 77.5, ySign + 5, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120, 110, 135)
  doc.text('Coordenação Pedagógica & Metodologia 360', 77.5, ySign + 9, { align: 'center' })

  // Linha direita - Emissão e Validação
  doc.line(width - 115, ySign, width - 40, ySign)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(45, 38, 75)
  doc.text(`Emitido em: ${data.issueDate}`, width - 77.5, ySign + 5, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120, 110, 135)
  doc.text(`Código de Validação: ${data.verificationCode}`, width - 77.5, ySign + 9, {
    align: 'center',
  })

  // Rodapé informativo
  doc.setFontSize(7.5)
  doc.setTextColor(140, 130, 155)
  doc.text(
    'Validação digital disponível na plataforma Comunidade MudarCurso · www.mudarcurso.com.br',
    width / 2,
    186,
    { align: 'center' },
  )

  return doc
}

export function downloadCertificatePdf(data: CertificateData) {
  const doc = generateCertificatePdf(data)
  const filename = `Certificado-${data.track.replace(/\s+/g, '_')}-${data.userName.replace(/\s+/g, '_')}.pdf`
  doc.save(filename)
}
