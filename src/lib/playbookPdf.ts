import { jsPDF } from 'jspdf'
import type { StudentPlaybook } from '@/services/studentPortal'

export interface PlaybookPdfOptions {
  playbook: StudentPlaybook
  studentName: string
  studentEmail?: string
}

/**
 * Utilitário para quebrar texto em linhas respeitando a largura máxima (em mm)
 */
function wrapAndRenderText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  pageHeight: number,
  margin: number,
  headerFn: () => void,
): number {
  if (!text || !text.trim()) return y
  const lines = doc.splitTextToSize(text.trim(), maxWidth)
  let curY = y

  for (let i = 0; i < lines.length; i++) {
    if (curY > pageHeight - 18) {
      doc.addPage()
      headerFn()
      curY = 28
    }
    doc.text(lines[i], x, curY)
    curY += lineHeight
  }

  return curY
}

/**
 * Gera documento PDF com alta fidelidade para o Playbook · Método MUDAR
 * - Cabeçalho com marca Comunidade MudarCurso (#6B03ED)
 * - Título "Playbook · Método MUDAR"
 * - Nome do aluno logado e data de emissão
 * - Todas as seções com dados preenchidos (omite placeholders vazios)
 * - Rodapé oficial com mudarcurso.com.br
 */
export function generatePlaybookPdf(options: PlaybookPdfOptions): jsPDF {
  const { playbook, studentName } = options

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

  const drawHeader = (isFirstPage: boolean) => {
    // Faixa superior violeta MudarCurso (#6B03ED -> rgb(107, 3, 237))
    doc.setFillColor(107, 3, 237)
    doc.rect(0, 0, pageWidth, isFirstPage ? 24 : 14, 'F')

    // Faixa sutil rosa/fúcsia (#ec4899)
    doc.setFillColor(236, 72, 153)
    doc.rect(0, isFirstPage ? 24 : 14, pageWidth, 2.5, 'F')

    // Texto do cabeçalho
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(isFirstPage ? 14 : 10)
    doc.setTextColor(255, 255, 255)
    doc.text('COMUNIDADE MUDARCURSO', margin, isFirstPage ? 11 : 9)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(isFirstPage ? 8.5 : 7)
    doc.setTextColor(237, 233, 254) // violeta bem claro

    if (isFirstPage) {
      doc.text('Playbook · Método MUDAR · Meu plano, práticas e próximos passos', margin, 18)
      const nowStr = new Date().toLocaleDateString('pt-BR')
      doc.text(
        `Aluno: ${studentName || 'Estudante'} · Emissão: ${nowStr}`,
        pageWidth - margin,
        18,
        {
          align: 'right',
        },
      )
    } else {
      doc.text('Playbook · Método MUDAR', pageWidth - margin, 9, { align: 'right' })
    }
  }

  // Desenhar cabeçalho da primeira página
  drawHeader(true)

  let currentY = 32

  const checkPageBreak = (neededHeight: number): void => {
    if (currentY + neededHeight > pageHeight - 18) {
      doc.addPage()
      drawHeader(false)
      currentY = 22
    }
  }

  const drawSectionHeader = (title: string, icon = '•') => {
    checkPageBreak(12)
    doc.setFillColor(245, 243, 255) // violeta suave
    doc.roundedRect(margin, currentY, contentWidth, 8, 1.5, 1.5, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.setTextColor(107, 3, 237) // violeta
    doc.text(`${icon}  ${title.toUpperCase()}`, margin + 3, currentY + 5.5)
    currentY += 11
  }

  // 1. DADOS INICIAIS
  drawSectionHeader('1. Dados Iniciais', '🧭')

  const dados = playbook.dados_iniciais || ({} as any)
  const metaCourseInfo = [
    { label: 'Curso', value: dados.nome_curso },
    { label: 'Área', value: dados.area },
    { label: 'Data de Início', value: dados.data_inicio },
    { label: 'Carga Horária', value: dados.carga_horaria },
  ].filter((item) => item.value && item.value.trim().length > 0)

  if (metaCourseInfo.length > 0) {
    checkPageBreak(12)
    const colW = contentWidth / metaCourseInfo.length
    metaCourseInfo.forEach((info, idx) => {
      const x = margin + idx * colW
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7)
      doc.setTextColor(100, 116, 139)
      doc.text(info.label.toUpperCase(), x, currentY)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(24, 24, 27)
      doc.text(String(info.value), x, currentY + 4)
    })
    currentY += 9
  }

  const fieldsText = [
    { label: 'Por que escolhi este curso?', val: dados.por_que_escolhi },
    { label: 'Minha meta profissional', val: dados.minha_meta },
    { label: 'Nome do Projeto', val: dados.nome_projeto },
    { label: 'Objetivo Principal', val: dados.objetivo_principal },
    { label: 'Público-Alvo', val: dados.publico_alvo },
    { label: 'Dor a Resolver', val: dados.dor_a_resolver },
    { label: 'Proposta de Valor', val: dados.proposta_valor },
  ]

  fieldsText.forEach((f) => {
    if (f.val && f.val.trim().length > 0) {
      checkPageBreak(12)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(107, 3, 237)
      doc.text(f.label, margin, currentY)
      currentY += 4

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(39, 39, 42)
      currentY = wrapAndRenderText(
        doc,
        f.val,
        margin,
        currentY,
        contentWidth,
        3.8,
        pageHeight,
        margin,
        () => drawHeader(false),
      )
      currentY += 3
    }
  })

  currentY += 2

  // 2. ANOTAÇÕES POR MÓDULO E POR AULA
  const modulos = playbook.anotacoes_modulos || []
  if (modulos.length > 0) {
    drawSectionHeader(`2. Anotações por Módulo & Aula (${modulos.length} módulos)`, '🧠')

    modulos.forEach((mod, modIdx) => {
      checkPageBreak(14)

      // Box do Módulo
      doc.setFillColor(250, 245, 255)
      doc.setDrawColor(221, 214, 254)
      doc.setLineWidth(0.3)
      doc.roundedRect(margin, currentY, contentWidth, 7.5, 1, 1, 'FD')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(91, 33, 182)
      const prioridadeStr = mod.prioridade ? `[Prioridade: ${mod.prioridade}]` : ''
      const statusModStr =
        mod.status === 'concluido'
          ? '✓ Concluído'
          : mod.status === 'em_andamento'
            ? '⏳ Em andamento'
            : 'Pendente'
      doc.text(`${mod.modulo_titulo}   ${prioridadeStr}`, margin + 3, currentY + 5)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(
        `Status: ${statusModStr}${mod.data ? ` · ${mod.data}` : ''}`,
        pageWidth - margin - 3,
        currentY + 5,
        {
          align: 'right',
        },
      )
      currentY += 10

      // Ideias-chave do módulo
      const ideiasMod = Array.isArray(mod.ideias_chave)
        ? mod.ideias_chave.filter((i) => i && i.trim().length > 0)
        : mod.conceitos_chave
          ? [mod.conceitos_chave]
          : []

      if (ideiasMod.length > 0) {
        checkPageBreak(8)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.5)
        doc.setTextColor(107, 3, 237)
        doc.text('3 Ideias-chave que não posso esquecer:', margin + 2, currentY)
        currentY += 3.8

        ideiasMod.forEach((idVal) => {
          checkPageBreak(6)
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(7.8)
          doc.setTextColor(39, 39, 42)
          currentY = wrapAndRenderText(
            doc,
            `• ${idVal}`,
            margin + 4,
            currentY,
            contentWidth - 6,
            3.6,
            pageHeight,
            margin,
            () => drawHeader(false),
          )
        })
        currentY += 2
      }

      // Aplicação 7 dias
      if (mod.como_aplicar_7_dias && mod.como_aplicar_7_dias.trim()) {
        checkPageBreak(8)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.5)
        doc.setTextColor(107, 3, 237)
        doc.text('Como vou aplicar isso nos próximos 7 dias:', margin + 2, currentY)
        currentY += 3.8

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7.8)
        doc.setTextColor(39, 39, 42)
        currentY = wrapAndRenderText(
          doc,
          mod.como_aplicar_7_dias,
          margin + 4,
          currentY,
          contentWidth - 6,
          3.6,
          pageHeight,
          margin,
          () => drawHeader(false),
        )
        currentY += 2
      }

      // Exemplo prático
      if (mod.exemplo_pratico && mod.exemplo_pratico.trim()) {
        checkPageBreak(8)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.5)
        doc.setTextColor(107, 3, 237)
        doc.text('Exemplo prático que quero criar:', margin + 2, currentY)
        currentY += 3.8

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7.8)
        doc.setTextColor(39, 39, 42)
        currentY = wrapAndRenderText(
          doc,
          mod.exemplo_pratico,
          margin + 4,
          currentY,
          contentWidth - 6,
          3.6,
          pageHeight,
          margin,
          () => drawHeader(false),
        )
        currentY += 2
      }

      // Anotações livres
      if (mod.anotacoes_livres && mod.anotacoes_livres.trim()) {
        checkPageBreak(8)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.5)
        doc.setTextColor(107, 3, 237)
        doc.text('Anotações livres do módulo:', margin + 2, currentY)
        currentY += 3.8

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7.8)
        doc.setTextColor(39, 39, 42)
        currentY = wrapAndRenderText(
          doc,
          mod.anotacoes_livres,
          margin + 4,
          currentY,
          contentWidth - 6,
          3.6,
          pageHeight,
          margin,
          () => drawHeader(false),
        )
        currentY += 2
      }

      // AULAS DO MÓDULO
      const aulas = mod.aulas || []
      if (aulas.length > 0) {
        checkPageBreak(8)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        doc.setTextColor(147, 51, 234)
        doc.text(`Aulas Registradas (${aulas.length}):`, margin + 2, currentY)
        currentY += 4.5

        aulas.forEach((aula, aIdx) => {
          checkPageBreak(12)
          doc.setFillColor(248, 250, 252)
          doc.setDrawColor(226, 232, 240)
          doc.setLineWidth(0.2)
          doc.roundedRect(margin + 4, currentY, contentWidth - 6, 6, 1, 1, 'FD')

          doc.setFont('helvetica', 'bold')
          doc.setFontSize(7.5)
          doc.setTextColor(30, 41, 59)
          const stAula =
            aula.status === 'concluido'
              ? '✓ Concluída'
              : aula.status === 'em_andamento'
                ? '⏳ Em andamento'
                : 'Pendente'
          doc.text(`▶ ${aula.titulo}`, margin + 6, currentY + 4)
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(7)
          doc.setTextColor(100, 116, 139)
          doc.text(`Status: ${stAula}`, pageWidth - margin - 5, currentY + 4, { align: 'right' })
          currentY += 8

          // Ideias da aula
          const ideiasAula = Array.isArray(aula.ideias_chave)
            ? aula.ideias_chave.filter((i) => i && i.trim().length > 0)
            : []
          if (ideiasAula.length > 0) {
            checkPageBreak(6)
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(7)
            doc.setTextColor(107, 3, 237)
            doc.text('Ideias-chave da aula:', margin + 6, currentY)
            currentY += 3.5

            ideiasAula.forEach((ia) => {
              checkPageBreak(5)
              doc.setFont('helvetica', 'normal')
              doc.setFontSize(7.5)
              doc.setTextColor(51, 65, 85)
              currentY = wrapAndRenderText(
                doc,
                `• ${ia}`,
                margin + 8,
                currentY,
                contentWidth - 12,
                3.4,
                pageHeight,
                margin,
                () => drawHeader(false),
              )
            })
            currentY += 1.5
          }

          if (aula.como_aplicar_7_dias && aula.como_aplicar_7_dias.trim()) {
            checkPageBreak(6)
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(7)
            doc.setTextColor(107, 3, 237)
            doc.text('Aplicação nos próximos 7 dias:', margin + 6, currentY)
            currentY += 3.5

            doc.setFont('helvetica', 'normal')
            doc.setFontSize(7.5)
            doc.setTextColor(51, 65, 85)
            currentY = wrapAndRenderText(
              doc,
              aula.como_aplicar_7_dias,
              margin + 8,
              currentY,
              contentWidth - 12,
              3.4,
              pageHeight,
              margin,
              () => drawHeader(false),
            )
            currentY += 1.5
          }

          if (aula.exemplo_pratico && aula.exemplo_pratico.trim()) {
            checkPageBreak(6)
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(7)
            doc.setTextColor(107, 3, 237)
            doc.text('Exemplo prático:', margin + 6, currentY)
            currentY += 3.5

            doc.setFont('helvetica', 'normal')
            doc.setFontSize(7.5)
            doc.setTextColor(51, 65, 85)
            currentY = wrapAndRenderText(
              doc,
              aula.exemplo_pratico,
              margin + 8,
              currentY,
              contentWidth - 12,
              3.4,
              pageHeight,
              margin,
              () => drawHeader(false),
            )
            currentY += 1.5
          }

          if (aula.anotacoes_livres && aula.anotacoes_livres.trim()) {
            checkPageBreak(6)
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(7)
            doc.setTextColor(107, 3, 237)
            doc.text('Anotações livres:', margin + 6, currentY)
            currentY += 3.5

            doc.setFont('helvetica', 'normal')
            doc.setFontSize(7.5)
            doc.setTextColor(51, 65, 85)
            currentY = wrapAndRenderText(
              doc,
              aula.anotacoes_livres,
              margin + 8,
              currentY,
              contentWidth - 12,
              3.4,
              pageHeight,
              margin,
              () => drawHeader(false),
            )
            currentY += 1.5
          }

          currentY += 2
        })
      }

      currentY += 4
    })
  }

  // 3. HABILIDADES & FERRAMENTAS
  if (playbook.habilidades_ferramentas) {
    const {
      tecnicas = [],
      comportamentais = [],
      ferramentas_digitais = [],
    } = playbook.habilidades_ferramentas

    const hasAnySkill =
      tecnicas.length > 0 || comportamentais.length > 0 || ferramentas_digitais.length > 0

    if (hasAnySkill) {
      drawSectionHeader('3. Habilidades & Ferramentas', '🛠')

      const renderSkillList = (title: string, list: string[]) => {
        if (!list || list.length === 0) return
        checkPageBreak(8)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(7.5)
        doc.setTextColor(107, 3, 237)
        doc.text(title, margin, currentY)
        currentY += 4

        list.forEach((item) => {
          checkPageBreak(5)
          doc.setFont('helvetica', 'normal')
          doc.setFontSize(7.5)
          doc.setTextColor(39, 39, 42)
          currentY = wrapAndRenderText(
            doc,
            `• ${item}`,
            margin + 3,
            currentY,
            contentWidth - 4,
            3.5,
            pageHeight,
            margin,
            () => drawHeader(false),
          )
        })
        currentY += 2
      }

      renderSkillList('Habilidades Técnicas', tecnicas)
      renderSkillList('Competências Comportamentais', comportamentais)
      renderSkillList('Ferramentas Digitais & Plataformas', ferramentas_digitais)
      currentY += 2
    }
  }

  // 4. PLANO DE AÇÃO IMEDIATO (60 DIAS)
  const planoAcao = playbook.plano_acao_60_dias || []
  if (planoAcao.length > 0) {
    drawSectionHeader('4. Plano de Ação Imediato (60 dias)', '📈')

    planoAcao.forEach((action) => {
      checkPageBreak(7)
      const isDone = Boolean(action.concluido)
      const mark = isDone ? '[X]' : '[ ]'

      doc.setFont('helvetica', isDone ? 'bold' : 'normal')
      doc.setFontSize(7.5)
      if (isDone) {
        doc.setTextColor(5, 150, 105)
      } else {
        doc.setTextColor(71, 85, 105)
      }
      doc.text(`${mark}  ${action.fase} (${action.dias || '60'} dias):`, margin, currentY)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      if (isDone) {
        doc.setTextColor(100, 116, 139)
      } else {
        doc.setTextColor(24, 24, 27)
      }
      currentY = wrapAndRenderText(
        doc,
        action.descricao,
        margin + 42,
        currentY,
        contentWidth - 44,
        3.5,
        pageHeight,
        margin,
        () => drawHeader(false),
      )
      currentY += 1.5
    })
    currentY += 3
  }

  // 5. ROTINA DE MICRO-HÁBITOS
  const habitos = playbook.micro_habitos || []
  if (habitos.length > 0) {
    drawSectionHeader('5. Rotina de Micro-Hábitos (5–15 min/dia)', '🔁')

    habitos.forEach((h) => {
      checkPageBreak(7)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(107, 3, 237)
      doc.text(`• ${h.habito} (${h.duracao_minutos} min / ${h.frequencia})`, margin, currentY)
      currentY += 3.8

      if (h.gatilho && h.gatilho.trim()) {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7)
        doc.setTextColor(100, 116, 139)
        doc.text(`Gatilho de ativação: ${h.gatilho}`, margin + 5, currentY)
        currentY += 3.5
      }
    })
    currentY += 3
  }

  // 6. REFLEXÃO FINAL
  if (playbook.reflexao_final && playbook.reflexao_final.trim()) {
    drawSectionHeader('6. Reflexão Final', '✍️')
    checkPageBreak(12)

    doc.setFillColor(250, 245, 255)
    doc.setDrawColor(221, 214, 254)
    doc.setLineWidth(0.3)
    doc.roundedRect(margin, currentY, contentWidth, 14, 1.5, 1.5, 'FD')

    doc.setFont('helvetica', 'italic')
    doc.setFontSize(8)
    doc.setTextColor(55, 48, 163)
    currentY = wrapAndRenderText(
      doc,
      `"${playbook.reflexao_final.trim()}"`,
      margin + 4,
      currentY + 5,
      contentWidth - 8,
      4,
      pageHeight,
      margin,
      () => drawHeader(false),
    )
    currentY += 8
  }

  // 7. NOTA QUE IMPORTA (Card destacado lilás/violeta)
  const notaImporta =
    playbook.nota_importa && playbook.nota_importa.trim()
      ? playbook.nota_importa.trim()
      : 'Conhecimento sem prática vira peso. Faça uma escolha pequena e consistente hoje — a soma dessas escolhas é o que cria resultado. Você tem mais potência do que imagina; só falta transformar o impulso em rotina.'

  checkPageBreak(18)
  doc.setFillColor(243, 232, 255) // violeta 100
  doc.setDrawColor(168, 85, 247) // violeta 500
  doc.setLineWidth(0.6)
  doc.roundedRect(margin, currentY, contentWidth, 18, 2, 2, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(107, 3, 237)
  doc.text('📌 NOTA QUE IMPORTA', margin + 4, currentY + 5.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.8)
  doc.setTextColor(55, 48, 163)
  wrapAndRenderText(
    doc,
    notaImporta,
    margin + 4,
    currentY + 10,
    contentWidth - 8,
    3.8,
    pageHeight,
    margin,
    () => drawHeader(false),
  )

  // 8. Rodapé em todas as páginas
  const totalPages = doc.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)

    // Linha divisória rosa/roxa
    doc.setFillColor(236, 72, 153)
    doc.rect(margin, pageHeight - 12, contentWidth, 0.4, 'F')

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(148, 163, 184)
    doc.text(
      'Comunidade MudarCurso · Playbook Oficial do Método MUDAR · mudarcurso.com.br',
      margin,
      pageHeight - 7,
    )
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    })
  }

  return doc
}

export function downloadPlaybookPdf(options: PlaybookPdfOptions): void {
  const doc = generatePlaybookPdf(options)
  const cleanName = (options.studentName || 'aluno')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
  const filename = `Playbook-Metodo-MUDAR-${cleanName}.pdf`
  doc.save(filename)
}
