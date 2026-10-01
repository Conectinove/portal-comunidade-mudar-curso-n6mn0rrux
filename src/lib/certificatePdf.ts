import { jsPDF } from 'jspdf'
import type { CourseCertificateTemplate, CourseIdCardTemplate } from '@/types/community'
import { getQrCodeDataUrl } from '@/components/common/QRCodeRenderer'

export interface CertificateData {
  userName: string
  track: string
  hours: number
  lessonsCount: number
  issueDate: string
  verificationCode: string
  template?: CourseCertificateTemplate
}

export interface IdCardData {
  studentName: string
  studentLevel?: number
  matriculaCode: string
  turmaName?: string
  validityText?: string
  verificationCode: string
  template?: CourseIdCardTemplate
}

function resolveColors(preset?: string) {
  let primary = [124, 58, 237] // violeta
  let secondary = [236, 72, 153] // rosa
  let outerBorder = [216, 180, 254]
  let hexPrimary = '#7c3aed'

  if (preset === 'dourado') {
    primary = [180, 130, 20]
    secondary = [245, 158, 11]
    outerBorder = [253, 230, 138]
    hexPrimary = '#b45309'
  } else if (preset === 'azul') {
    primary = [37, 99, 235]
    secondary = [14, 165, 233]
    outerBorder = [191, 219, 254]
    hexPrimary = '#2563eb'
  } else if (preset === 'violeta') {
    primary = [88, 28, 135]
    secondary = [147, 51, 234]
    outerBorder = [233, 213, 255]
    hexPrimary = '#581c87'
  }

  return { primary, secondary, outerBorder, hexPrimary }
}

function getValidationUrl(code: string): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
  return `${origin}/validar/${encodeURIComponent(code)}`
}

/**
 * Renderiza a página da Frente do Certificado
 */
function renderCertificateFront(
  doc: jsPDF,
  data: CertificateData,
  qrDataUrl: string | null,
  showQr: boolean,
) {
  const tpl = data.template
  const width = doc.internal.pageSize.getWidth() // 297
  const height = doc.internal.pageSize.getHeight() // 210
  const colors = resolveColors(tpl?.colorPreset)

  // 1. Fundo suave
  doc.setFillColor(253, 251, 255)
  doc.rect(0, 0, width, height, 'F')

  // 2. Bordas decorativas duplas estilo Planner 360
  doc.setDrawColor(colors.outerBorder[0], colors.outerBorder[1], colors.outerBorder[2])
  doc.setLineWidth(1.5)
  doc.roundedRect(10, 10, width - 20, height - 20, 6, 6, 'S')

  doc.setDrawColor(colors.secondary[0], colors.secondary[1], colors.secondary[2])
  doc.setLineWidth(0.6)
  doc.roundedRect(13, 13, width - 26, height - 26, 4, 4, 'S')

  // Faixa decorativa no topo
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.rect(13, 13, width - 26, 6, 'F')
  doc.setFillColor(colors.secondary[0], colors.secondary[1], colors.secondary[2])
  doc.rect(13, 19, width - 26, 2, 'F')

  // Faixa decorativa no rodapé
  doc.setFillColor(colors.secondary[0], colors.secondary[1], colors.secondary[2])
  doc.rect(13, height - 21, width - 26, 2, 'F')
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.rect(13, height - 19, width - 26, 6, 'F')

  // Cabeçalho da Instituição: Marca Oficial e Identidade
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.setFontSize(15)
  doc.text('PORTAL MUDARCURSO.COM.BR', width / 2, 32, {
    align: 'center',
  })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(120, 110, 140)
  doc.text(
    tpl?.instituteName || 'COMUNIDADE MUDARCURSO · METODOLOGIA PLANNER 360',
    width / 2,
    37.5,
    { align: 'center' },
  )

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(140, 130, 158)
  doc.text(
    tpl?.programSubtitle ||
      'Programa Oficial de Capacitação, Foco e Constância · oi@mudarcurso.com.br',
    width / 2,
    42,
    { align: 'center' },
  )

  // Título do Certificado
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 27, 75)
  doc.setFontSize(26)
  doc.text(tpl?.titleText || 'CERTIFICADO DE CONCLUSÃO', width / 2, 56, { align: 'center' })

  // Linha sutil separadora
  doc.setDrawColor(colors.secondary[0], colors.secondary[1], colors.secondary[2])
  doc.setLineWidth(1)
  doc.line(width / 2 - 35, 61, width / 2 + 35, 61)

  // Texto certificamos que
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(80, 70, 95)
  doc.text('Certificamos para os devidos fins que', width / 2, 72, { align: 'center' })

  // Nome do Estudante (Destacado)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.text(data.userName, width / 2, 86, { align: 'center' })

  // Detalhes da Trilha
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(60, 50, 75)
  const paragraph = tpl?.completionText
    ? `${tpl.completionText}`
    : `concluiu com êxito todas as ${data.lessonsCount} aulas práticas e teóricas da Trilha Oficial de "${data.track.toUpperCase()}" na Sala de Aula da Comunidade MudarCurso, perfazendo uma carga horária estimada de ${data.hours} hora(s) de estudos.`

  const splitText = doc.splitTextToSize(paragraph, 210)
  doc.text(splitText, width / 2, 98, { align: 'center' })

  // Carimbo / Selo de Aprovação Simulado
  doc.setDrawColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.setLineWidth(0.8)
  doc.roundedRect(width / 2 - 45, 118, 90, 16, 3, 3, 'S')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.text('✓ TODAS AS AULAS DOMINADAS', width / 2, 125, { align: 'center' })
  doc.setFontSize(7.5)
  doc.setTextColor(100, 90, 120)
  const scoreMsg = tpl?.showScore
    ? `Aproveitamento: 100% da Grade (Mínimo: ${tpl?.minPassingScore || 80}%)`
    : 'Aproveitamento: 100% da Grade Concluída'
  doc.text(scoreMsg, width / 2, 131, { align: 'center' })

  // Assinaturas e Data (2 Signatários oficiais)
  const ySign = 158

  // Linha esquerda - Signatário 1
  doc.setDrawColor(180, 170, 195)
  doc.setLineWidth(0.5)
  doc.line(26, ySign, 110, ySign)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(45, 38, 75)
  doc.text(tpl?.signer1Name || 'Portal MudarCurso.com.br', 68, ySign + 4, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(120, 110, 135)
  doc.text(
    tpl?.signer1Role || 'Coordenação Pedagógica & Metodologia 360 (oi@mudarcurso.com.br)',
    68,
    ySign + 8,
    {
      align: 'center',
    },
  )

  // Linha direita - Signatário 2
  doc.line(width - 110, ySign, width - 26, ySign)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(45, 38, 75)
  doc.text(tpl?.signer2Name || 'Instituto Conectinove Educação', width - 68, ySign + 4, {
    align: 'center',
  })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(120, 110, 135)
  doc.text(tpl?.signer2Role || 'Direção Acadêmica & Certificação Oficial', width - 68, ySign + 8, {
    align: 'center',
  })

  // QR Code na Frente (caso ativado ou se houver imagem pronta)
  if (showQr && qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', width / 2 - 12, 148, 24, 24)
      doc.setFontSize(6.5)
      doc.setTextColor(100, 90, 120)
      doc.text('Validação Digital', width / 2, 175, { align: 'center' })
    } catch {
      // ignore
    }
  }

  // Rodapé informativo
  doc.setFontSize(7.5)
  doc.setTextColor(140, 130, 155)
  doc.text(
    `Portal MudarCurso.com.br · Validação oficial: ${getValidationUrl(data.verificationCode)} · Registro: ${data.verificationCode} · Contato: oi@mudarcurso.com.br`,
    width / 2,
    184,
    { align: 'center' },
  )
}

/**
 * Renderiza o Verso do Certificado (Conteúdo Programático, Carga Horária, QR Code Grande, Leis)
 */
function renderCertificateBack(doc: jsPDF, data: CertificateData, qrDataUrl: string | null) {
  const tpl = data.template
  const back = tpl?.backTemplate
  const width = doc.internal.pageSize.getWidth() // 297
  const height = doc.internal.pageSize.getHeight() // 210
  const colors = resolveColors(tpl?.colorPreset)

  // 1. Fundo suave
  doc.setFillColor(250, 249, 253)
  doc.rect(0, 0, width, height, 'F')

  // Bordas
  doc.setDrawColor(colors.outerBorder[0], colors.outerBorder[1], colors.outerBorder[2])
  doc.setLineWidth(1.2)
  doc.roundedRect(10, 10, width - 20, height - 20, 6, 6, 'S')

  // Topo do Verso
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.rect(10, 10, width - 20, 12, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(255, 255, 255)
  doc.text('CONTEÚDO PROGRAMÁTICO & REGISTRO ACADÊMICO OFICIAL', width / 2, 18, {
    align: 'center',
  })

  // Coluna Esquerda: Grade de Módulos
  const colLeftX = 18
  const colLeftW = 175

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.text('ESTRUTURA CURRICULAR E COMPETÊNCIAS DESENVOLVIDAS', colLeftX, 32)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(60, 50, 75)

  const modules =
    back?.modulesList && back.modulesList.length > 0
      ? back.modulesList
      : [
          'Módulo 1: Introdução ao Ambiente Digital & Sistema Operacional',
          'Módulo 2: Digitação Profissional, Produtividade & Atalhos do Teclado',
          'Módulo 3: Ferramentas de Escritório: Editor de Textos & Documentos Técnicos',
          'Módulo 4: Planilhas Inteligentes: Funções, Fórmulas & Controle Financeiro',
          'Módulo 5: Internet Segura, Gestão de Arquivos em Nuvem & E-mails Profissionais',
          'Módulo 6: Inteligência Artificial no Trabalho & Ferramentas Modernas',
        ]

  let curY = 40
  modules.forEach((mod, idx) => {
    doc.setFillColor(colors.outerBorder[0], colors.outerBorder[1], colors.outerBorder[2])
    doc.circle(colLeftX + 2, curY - 1, 1.2, 'F')
    const splitMod = doc.splitTextToSize(mod, colLeftW - 10)
    doc.text(splitMod, colLeftX + 6, curY)
    curY += splitMod.length * 5 + 3
  })

  // Observações Legais
  if (back?.observationsText) {
    curY = Math.max(curY + 4, 115)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
    doc.text('BASE LEGAL E OBSERVAÇÕES:', colLeftX, curY)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(90, 80, 110)
    const splitObs = doc.splitTextToSize(back.observationsText, colLeftW)
    doc.text(splitObs, colLeftX, curY + 5)
  }

  // Coluna Direita: Box de Autenticação Digital e QR Code
  const colRightX = 205
  const colRightW = 74
  const boxY = 30
  const boxH = 145

  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(colors.outerBorder[0], colors.outerBorder[1], colors.outerBorder[2])
  doc.setLineWidth(0.8)
  doc.roundedRect(colRightX, boxY, colRightW, boxH, 4, 4, 'FD')

  // Topo do Box
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.roundedRect(colRightX, boxY, colRightW, 10, 4, 4, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(255, 255, 255)
  doc.text('AUTENTICAÇÃO PÚBLICA', colRightX + colRightW / 2, boxY + 6.5, { align: 'center' })

  // QR Code Grande no Box
  const qrBoxY = boxY + 16
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', colRightX + (colRightW - 36) / 2, qrBoxY, 36, 36)
    } catch {
      // ignore
    }
  } else {
    doc.setDrawColor(180, 180, 180)
    doc.roundedRect(colRightX + (colRightW - 36) / 2, qrBoxY, 36, 36, 2, 2, 'S')
    doc.setFontSize(7)
    doc.setTextColor(140, 140, 140)
    doc.text('QR Code Digital', colRightX + colRightW / 2, qrBoxY + 18, { align: 'center' })
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.text('Escaneie com a câmera', colRightX + colRightW / 2, qrBoxY + 41, { align: 'center' })

  // Dados de Registro
  let infoY = qrBoxY + 50
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 95, 120)

  doc.text('Código de Registro Único:', colRightX + 6, infoY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.text(data.verificationCode, colRightX + 6, infoY + 4)

  infoY += 12
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 95, 120)
  doc.text('Data de Emissão Oficial:', colRightX + 6, infoY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(30, 27, 75)
  doc.text(data.issueDate, colRightX + 6, infoY + 4)

  infoY += 12
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 95, 120)
  doc.text('Carga Horária Reconhecida:', colRightX + 6, infoY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(30, 27, 75)
  doc.text(`${data.hours} Horas (${data.lessonsCount} aulas)`, colRightX + 6, infoY + 4)

  infoY += 12
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(100, 95, 120)
  doc.text('Aluno(a) Concluinte:', colRightX + 6, infoY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setTextColor(30, 27, 75)
  const shortName = doc.splitTextToSize(data.userName, colRightW - 12)
  doc.text(shortName, colRightX + 6, infoY + 4)

  // Rodapé do Verso
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(130, 125, 145)
  doc.text(
    `Este verso integra oficialmente o Certificado ${data.verificationCode}. Registro arquivado no Portal MudarCurso.com.br · Suporte: oi@mudarcurso.com.br`,
    width / 2,
    192,
    { align: 'center' },
  )
}

/**
 * Gera e retorna a instância jsPDF do Certificado (Frente ou Frente e Verso)
 */
export async function generateCertificatePdf(data: CertificateData): Promise<jsPDF> {
  const tpl = data.template
  const isTwoSided = tpl?.layoutMode === 'frente-verso'
  const validationUrl = getValidationUrl(data.verificationCode)
  const colors = resolveColors(tpl?.colorPreset)

  // Carregar QR Code DataUrl
  const qrDataUrl = await getQrCodeDataUrl(validationUrl, 220, colors.hexPrimary, '#ffffff')

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  })

  // 1. Frente
  const showQrFront = Boolean(tpl?.showQrCode ?? true)
  renderCertificateFront(doc, data, qrDataUrl, showQrFront)

  // 2. Verso (se selecionado)
  if (isTwoSided) {
    doc.addPage('a4', 'landscape')
    renderCertificateBack(doc, data, qrDataUrl)
  }

  return doc
}

/**
 * Faz download do Certificado em PDF
 */
export async function downloadCertificatePdf(data: CertificateData): Promise<void> {
  const doc = await generateCertificatePdf(data)
  const filename = `Certificado-${data.track.replace(/\s+/g, '_')}-${data.userName.replace(/\s+/g, '_')}.pdf`
  doc.save(filename)
}

/**
 * Gera e retorna a instância jsPDF da Carteirinha (Crachá vertical ou Frente e Verso)
 * Formato padrão crachá: 85mm x 125mm (proporção vertical oficial de crachá de identificação)
 */
export async function generateIdCardPdf(data: IdCardData): Promise<jsPDF> {
  const tpl = data.template
  const isTwoSided = tpl?.layoutMode === 'frente-verso'
  const validationUrl = getValidationUrl(data.verificationCode)
  const colors = resolveColors(tpl?.colorPreset)

  const qrDataUrl = await getQrCodeDataUrl(validationUrl, 180, colors.hexPrimary, '#ffffff')

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [85, 125], // Formato crachá padrão
  })

  const width = doc.internal.pageSize.getWidth() // 85
  const height = doc.internal.pageSize.getHeight() // 125

  // ===================== FRENTE DA CARTEIRINHA =====================
  // Fundo gradiente/sólido
  doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.roundedRect(4, 4, width - 8, height - 8, 4, 4, 'F')

  // Topo com furo de fita
  doc.setFillColor(30, 20, 50)
  doc.roundedRect(width / 2 - 8, 7, 16, 3, 1.5, 1.5, 'F')

  // Instituição e Programa
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(255, 255, 255)
  doc.text('PORTAL MUDARCURSO.COM.BR', width / 2, 16.5, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6)
  doc.setTextColor(230, 220, 245)
  doc.text(
    tpl?.instituteSubtitle || 'Planner 360 · Aluno Oficial · oi@mudarcurso.com.br',
    width / 2,
    20.5,
    {
      align: 'center',
    },
  )

  // Foto / Avatar placeholder
  doc.setFillColor(255, 255, 255)
  doc.roundedRect(width / 2 - 13, 26, 26, 26, 3, 3, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
  doc.text(data.studentName.charAt(0).toUpperCase() || 'A', width / 2, 43, { align: 'center' })

  // Nome do Estudante
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(255, 255, 255)
  const splitName = doc.splitTextToSize(data.studentName, width - 16)
  doc.text(splitName, width / 2, 58, { align: 'center' })

  // Badge Nível
  if (tpl?.showLevel) {
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(width / 2 - 16, 64, 32, 5, 2.5, 2.5, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6)
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
    doc.text(`Nível ${data.studentLevel || 5} · Aluno Oficial`, width / 2, 67.5, {
      align: 'center',
    })
  }

  // Bloco de Dados
  doc.setFillColor(20, 10, 40)
  doc.roundedRect(8, 72, width - 16, 26, 3, 3, 'F')

  let dataY = 77
  if (tpl?.showMatricula) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6)
    doc.setTextColor(190, 180, 210)
    doc.text('Matrícula:', 11, dataY)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(255, 255, 255)
    doc.text(data.matriculaCode, width - 11, dataY, { align: 'right' })
    dataY += 5
  }

  if (tpl?.showTurma) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6)
    doc.setTextColor(190, 180, 210)
    doc.text('Turma:', 11, dataY)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(255, 255, 255)
    const tName = tpl?.turmaName || data.turmaName || 'Turma Oficial 2026'
    doc.text(tName.substring(0, 20), width - 11, dataY, { align: 'right' })
    dataY += 5
  }

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6)
  doc.setTextColor(190, 180, 210)
  doc.text('Validade:', 11, dataY)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(253, 224, 71) // amarelo
  doc.text(tpl?.validityText || data.validityText || 'Dezembro / 2027', width - 11, dataY, {
    align: 'right',
  })

  // Rodapé da Frente com QR Code
  if (tpl?.showQrCode && qrDataUrl) {
    try {
      doc.setFillColor(255, 255, 255)
      doc.roundedRect(8, 101, width - 16, 17, 2, 2, 'F')
      doc.addImage(qrDataUrl, 'PNG', 10, 102.5, 14, 14)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.5)
      doc.setTextColor(30, 20, 50)
      doc.text('Autenticação Digital', 27, 107)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(5.5)
      doc.setTextColor(90, 80, 110)
      doc.text('Escaneie para validar o status', 27, 111)
      doc.text(`Cód: ${data.verificationCode}`, 27, 114)
    } catch {
      // ignore
    }
  }

  // ===================== VERSO DA CARTEIRINHA =====================
  if (isTwoSided) {
    doc.addPage([85, 125], 'portrait')

    // Fundo claro
    doc.setFillColor(250, 248, 255)
    doc.roundedRect(4, 4, width - 8, height - 8, 4, 4, 'F')
    doc.setDrawColor(colors.outerBorder[0], colors.outerBorder[1], colors.outerBorder[2])
    doc.setLineWidth(0.8)
    doc.roundedRect(4, 4, width - 8, height - 8, 4, 4, 'S')

    // Topo do Verso
    doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
    doc.rect(4, 4, width - 8, 10, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(255, 255, 255)
    doc.text('TERMOS & REGRAS DE USO', width / 2, 10.5, { align: 'center' })

    // Regras de Uso
    const back = tpl?.backTemplate
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.5)
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
    doc.text('ORIENTAÇÕES AO ESTUDANTE:', 8, 20)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(5.8)
    doc.setTextColor(50, 40, 70)
    const rules =
      back?.rulesOfUseText ||
      '1. Esta carteirinha é pessoal e intransferível, válida para comprovação de vínculo ativo.\n2. Dá direito a acesso às atividades acadêmicas, sala de aula e eventos exclusivos.\n3. Em caso de perda, solicite a 2ª via digital no suporte.'
    const splitRules = doc.splitTextToSize(rules, width - 16)
    doc.text(splitRules, 8, 24)

    // Contatos da Instituição
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.5)
    doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
    doc.text('CONTATO & SUPORTE:', 8, 55)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(5.8)
    doc.setTextColor(50, 40, 70)
    const contacts =
      back?.institutionContact ||
      'oi@mudarcurso.com.br · Portal MudarCurso.com.br · WhatsApp: (11) 98765-4321'
    const splitContacts = doc.splitTextToSize(contacts, width - 16)
    doc.text(splitContacts, 8, 59)

    // QR Code Centralizado no Verso para conferência
    if (qrDataUrl) {
      try {
        doc.setFillColor(255, 255, 255)
        doc.setDrawColor(colors.outerBorder[0], colors.outerBorder[1], colors.outerBorder[2])
        doc.roundedRect(width / 2 - 14, 72, 28, 28, 2, 2, 'FD')
        doc.addImage(qrDataUrl, 'PNG', width / 2 - 12, 74, 24, 24)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(6)
        doc.setTextColor(colors.primary[0], colors.primary[1], colors.primary[2])
        doc.text('Validação 24/7', width / 2, 104, { align: 'center' })
      } catch {
        // ignore
      }
    }

    // Validade destacada no rodapé
    doc.setFillColor(colors.primary[0], colors.primary[1], colors.primary[2])
    doc.roundedRect(8, 108, width - 16, 9, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.5)
    doc.setTextColor(255, 255, 255)
    doc.text(
      `VALIDADE: ${tpl?.validityText || data.validityText || 'Dezembro / 2027'}`,
      width / 2,
      113.5,
      { align: 'center' },
    )
  }

  return doc
}

/**
 * Faz download da Carteirinha Digital em PDF
 */
export async function downloadIdCardPdf(data: IdCardData): Promise<void> {
  const doc = await generateIdCardPdf(data)
  const filename = `Carteirinha-${data.studentName.replace(/\s+/g, '_')}-${data.matriculaCode}.pdf`
  doc.save(filename)
}
