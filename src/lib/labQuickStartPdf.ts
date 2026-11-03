// src/lib/labQuickStartPdf.ts
// Geração client-side de PDFs do bloco "Início Rápido" do Typing Lab (jsPDF).

import { jsPDF } from 'jspdf'
import {
  QUICK_START_LESSONS,
  QUICK_START_QUESTIONS,
  QUICK_START_PASS_PCT,
  type LessonBlock,
} from '@/components/typing/labQuickStartContent'

function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (doc.getTextWidth(candidate) > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  if (current) lines.push(current)
  return lines
}

function ensureSpace(doc: jsPDF, needed: number, y: number, margin: number): number {
  const pageHeight = doc.internal.pageSize.getHeight()
  if (y + needed > pageHeight - margin) {
    doc.addPage()
    return margin
  }
  return y
}

function blockToLines(doc: jsPDF, block: LessonBlock, maxWidth: number): string[] {
  const out: string[] = []
  if (block.type === 'text') {
    out.push(...wrapText(doc, block.body, maxWidth))
  } else if (block.type === 'flashcards') {
    block.cards.forEach((c, i) => {
      out.push(`• Cartão ${i + 1} (frente): ${c.front}`)
      out.push(`  Verso: ${c.back}`)
    })
  } else if (block.type === 'accordion') {
    block.items.forEach((it) => {
      out.push(`• ${it.title}`)
      out.push(...wrapText(doc, it.body, maxWidth - 6).map((l) => `  ${l}`))
    })
  } else if (block.type === 'tabs') {
    block.tabs.forEach((t) => {
      out.push(`• Aba "${t.label}"`)
      out.push(...wrapText(doc, t.body, maxWidth - 6).map((l) => `  ${l}`))
    })
  } else if (block.type === 'carousel') {
    block.slides.forEach((s, i) => {
      out.push(`• Slide ${i + 1} — ${s.title}`)
      out.push(...wrapText(doc, s.text, maxWidth - 6).map((l) => `  ${l}`))
    })
  } else if (block.type === 'checkpoint') {
    out.push(`• Checkpoint: ${block.question}`)
    block.options.forEach((o, i) => {
      out.push(`   ${String.fromCharCode(97 + i)}) ${o}${i === block.correct ? ' ✔' : ''}`)
    })
    out.push(
      ...wrapText(doc, `Explicação: ${block.explanation}`, maxWidth - 6).map((l) => `  ${l}`),
    )
  }
  return out
}

export function downloadQuickStartLessonPdf(lessonId: string) {
  const lesson = QUICK_START_LESSONS.find((l) => l.id === lessonId)
  if (!lesson) return

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 18
  const maxWidth = pageWidth - margin * 2
  let y = margin

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(88, 28, 135)
  doc.text('Início Rápido · Typing Lab CtLabs', margin, y)
  y += 9

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(30, 27, 75)
  doc.text(lesson.title, margin, y)
  y += 7

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(90, 85, 110)
  doc.text(doc.splitTextToSize(lesson.subtitle, maxWidth), margin, y)
  y += 12

  for (const block of lesson.blocks) {
    if (block.type === 'text') {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(88, 28, 135)
      const heading =
        block.title && block.title.trim().length > 0 ? block.title : 'Sobre esta lição'
      y = ensureSpace(doc, 10, y, margin)
      doc.text(heading, margin, y)
      y += 6
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(60, 55, 75)
      for (const line of wrapText(doc, block.body, maxWidth)) {
        y = ensureSpace(doc, 6, y, margin)
        doc.text(line, margin, y)
        y += 5.4
      }
      y += 3
    } else {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(88, 28, 135)
      y = ensureSpace(doc, 10, y, margin)
      doc.text(
        block.type === 'flashcards'
          ? block.title
          : block.type === 'accordion'
            ? block.title
            : block.type === 'tabs'
              ? block.title
              : block.type === 'carousel'
                ? block.title
                : block.title,
        margin,
        y,
      )
      y += 6
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(60, 55, 75)
      for (const line of blockToLines(doc, block, maxWidth)) {
        y = ensureSpace(doc, 6, y, margin)
        doc.text(line, margin, y)
        y += 5
      }
      y += 3
    }
  }

  doc.save(`licao-${lesson.id}-inicio-rapido-ctlabs.pdf`)
}

export function downloadQuickStartAllPdf() {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 18
  const maxWidth = pageWidth - margin * 2
  let y = margin

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(88, 28, 135)
  doc.text('Início Rápido · Guia Completo de Práticas', margin, y)
  y += 9
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(90, 85, 110)
  doc.text(
    doc.splitTextToSize(
      'Typing Lab CtLabs · Portal MudarCurso — todas as lições do bloco Início Rápido em um único material.',
      maxWidth,
    ),
    margin,
    y,
  )
  y += 12

  QUICK_START_LESSONS.forEach((lesson, li) => {
    if (li > 0) doc.addPage()
    y = margin
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(15)
    doc.setTextColor(30, 27, 75)
    doc.text(`${li + 1}. ${lesson.title}`, margin, y)
    y += 7
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(90, 85, 110)
    doc.text(doc.splitTextToSize(lesson.subtitle, maxWidth), margin, y)
    y += 9

    for (const block of lesson.blocks) {
      const lines = blockToLines(doc, block, maxWidth)
      if (block.type === 'text') {
        for (const line of wrapText(doc, block.body, maxWidth)) {
          y = ensureSpace(doc, 6, y, margin)
          doc.text(line, margin, y)
          y += 5.4
        }
        y += 3
      } else {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10.5)
        doc.setTextColor(88, 28, 135)
        y = ensureSpace(doc, 8, y, margin)
        doc.text(block.title, margin, y)
        y += 5.6
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(10)
        doc.setTextColor(60, 55, 75)
        for (const line of lines) {
          y = ensureSpace(doc, 6, y, margin)
          doc.text(line, margin, y)
          y += 5
        }
        y += 3
      }
    }
  })

  doc.addPage()
  y = margin
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(30, 27, 75)
  doc.text('Avaliação Rápida (4 perguntas · aprovação 70%)', margin, y)
  y += 8
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(60, 55, 75)
  QUICK_START_QUESTIONS.forEach((q) => {
    y = ensureSpace(doc, 16, y, margin)
    doc.text(wrapText(doc, q.question, maxWidth), margin, y)
    y += 5.6
    q.options.forEach((o, i) => {
      y = ensureSpace(doc, 6, y, margin)
      doc.text(
        `   ${String.fromCharCode(97 + i)}) ${o}${i === q.correct ? ' ✔ (gabarito)' : ''}`,
        margin,
        y,
      )
      y += 5
    })
    y = ensureSpace(doc, 6, y, margin)
    doc.setTextColor(120, 115, 135)
    doc.text(
      wrapText(doc, `Explicação: ${q.explanation}`, maxWidth - 6).map((l) => `  ${l}`),
      margin,
      y,
    )
    doc.setTextColor(60, 55, 75)
    y += 6
  })
  doc.setTextColor(120, 115, 135)
  doc.setFontSize(9)
  doc.text(
    `Aprovação: ${QUICK_START_PASS_PCT}% · Tentativas ilimitadas · Progresso salvo por usuário e por curso.`,
    margin,
    y + 4,
  )

  doc.save('inicio-rapido-praticas-completas-ctlabs.pdf')
}
