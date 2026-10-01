import { jsPDF } from 'jspdf'

export interface CertificateData {
  userName: string
  track: string
  hours: number
  lessonsCount: number
  issueDate: string
  verificationCode: string
  template?: import('@/types/community').CourseCertificateTemplate
}

export function generateCertificatePdf(data: CertificateData): jsPDF {
  const tpl = data.template
  // A4 Paisagem: 297mm x 210mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  })

  const width = doc.internal.pageSize.getWidth() // 297
  const height = doc.internal.pageSize.getHeight() // 210

  // Cores dinâmicas de acordo com o preset do template
  let primaryColor = [124, 58, 237] // violeta
  let secondaryColor = [236, 72, 153] // rosa
  let outerBorderColor = [216, 180, 254]

  if (tpl?.colorPreset === 'dourado') {
    primaryColor = [180, 130, 20]
    secondaryColor = [245, 158, 11]
    outerBorderColor = [253, 230, 138]
  } else if (tpl?.colorPreset === 'azul') {
    primaryColor = [37, 99, 235]
    secondaryColor = [14, 165, 233]
    outerBorderColor = [191, 219, 254]
  } else if (tpl?.colorPreset === 'violeta') {
    primaryColor = [88, 28, 135]
    secondaryColor = [147, 51, 234]
    outerBorderColor = [233, 213, 255]
  }

  // 1. Fundo suave
  doc.setFillColor(253, 251, 255)
  doc.rect(0, 0, width, height, 'F')

  // 2. Bordas decorativas duplas estilo Planner 360
  doc.setDrawColor(outerBorderColor[0], outerBorderColor[1], outerBorderColor[2])
  doc.setLineWidth(1.5)
  doc.roundedRect(10, 10, width - 20, height - 20, 6, 6, 'S')

  doc.setDrawColor(secondaryColor[0], secondaryColor[1], secondaryColor[2])
  doc.setLineWidth(0.6)
  doc.roundedRect(13, 13, width - 26, height - 26, 4, 4, 'S')

  // Faixa decorativa no topo
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.rect(13, 13, width - 26, 6, 'F')
  doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2])
  doc.rect(13, 19, width - 26, 2, 'F')

  // Faixa decorativa no rodapé
  doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2])
  doc.rect(13, height - 21, width - 26, 2, 'F')
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.rect(13, height - 19, width - 26, 6, 'F')

  // Cabeçalho da Instituição
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.setFontSize(14)
  doc.text(tpl?.instituteName || 'COMUNIDADE MUDARCURSO · PLANNER 360', width / 2, 36, {
    align: 'center',
  })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(140, 130, 158)
  doc.text(
    tpl?.programSubtitle || 'Programa Oficial de Capacitação, Foco e Constância nos Estudos',
    width / 2,
    42,
    { align: 'center' },
  )

  // Título do Certificado
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 27, 75) // escuro
  doc.setFontSize(28)
  doc.text(tpl?.titleText || 'CERTIFICADO DE CONCLUSÃO', width / 2, 60, { align: 'center' })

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
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.text(data.userName, width / 2, 92, { align: 'center' })

  // Detalhes da Trilha
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(60, 50, 75)
  const paragraph = tpl?.completionText
    ? `${tpl.completionText}`
    : `concluiu com êxito todas as ${data.lessonsCount} aulas práticas e teóricas da Trilha Oficial de "${data.track.toUpperCase()}" na Sala de Aula da Comunidade MudarCurso, perfazendo uma carga horária estimada de ${data.hours} hora(s) de estudos.`

  const splitText = doc.splitTextToSize(paragraph, 210)
  doc.text(splitText, width / 2, 105, { align: 'center' })

  // Carimbo / Selo de Aprovação Simulado
  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.setLineWidth(0.8)
  doc.roundedRect(width / 2 - 45, 126, 90, 18, 3, 3, 'S')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.text('✓ TODAS AS AULAS DOMINADAS', width / 2, 134, { align: 'center' })
  doc.setFontSize(8)
  doc.setTextColor(100, 90, 120)
  const scoreMsg = tpl?.showScore
    ? `Aproveitamento: 100% da Grade (Mínimo: ${tpl?.minPassingScore || 80}%)`
    : 'Aproveitamento: 100% da Grade Concluída'
  doc.text(scoreMsg, width / 2, 140, { align: 'center' })

  // Assinaturas e Data (2 Signatários oficiais)
  const ySign = 166

  // Linha esquerda - Signatário 1
  doc.setDrawColor(180, 170, 195)
  doc.setLineWidth(0.5)
  doc.line(30, ySign, 120, ySign)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(45, 38, 75)
  doc.text(tpl?.signer1Name || 'Comunidade MudarCurso', 75, ySign + 5, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120, 110, 135)
  doc.text(tpl?.signer1Role || 'Coordenação Pedagógica & Metodologia 360', 75, ySign + 9, {
    align: 'center',
  })

  // Linha direita - Signatário 2
  doc.line(width - 120, ySign, width - 30, ySign)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(45, 38, 75)
  doc.text(tpl?.signer2Name || 'Instituto Conectinove Educação', width - 75, ySign + 5, {
    align: 'center',
  })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120, 110, 135)
  doc.text(tpl?.signer2Role || 'Direção Acadêmica & Certificação Oficial', width - 75, ySign + 9, {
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
