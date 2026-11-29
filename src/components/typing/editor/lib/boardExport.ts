// src/components/typing/editor/lib/boardExport.ts
// Exportação do quadro infinito (InfiniteBoard) para PNG e PDF:
// - Serializa elementos + conectores em um <svg> com foreignObject (fontes de
//   sistema, sem imagens externas → rasterização same-origin segura);
// - PNG via Image + canvas (2x de densidade);
// - PDF via jspdf (já presente no projeto — src/lib/certificatePdf.ts).
import type { BoardElement, BoardConnector } from '@/components/typing/editor/board/InfiniteBoard'

export interface BoardBounds {
  minX: number
  minY: number
  width: number
  height: number
}

export function computeBoardBounds(elements: BoardElement[]): BoardBounds {
  if (!elements.length) return { minX: 0, minY: 0, width: 800, height: 600 }
  const minX = Math.min(...elements.map((e) => e.x)) - 60
  const minY = Math.min(...elements.map((e) => e.y)) - 60
  const maxX = Math.max(...elements.map((e) => e.x + e.width)) + 60
  const maxY = Math.max(...elements.map((e) => e.y + e.height)) + 80
  return { minX, minY, width: Math.max(320, maxX - minX), height: Math.max(240, maxY - minY) }
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Monta o SVG completo do quadro (coordenadas reais do board, sem zoom/pan). */
export function boardToSvgString(
  elements: BoardElement[],
  connectors: BoardConnector[] = [],
): string {
  const b = computeBoardBounds(elements)
  const cards = elements
    .map((el) => {
      const heading = el.type === 'heading'
      const bg = el.color || '#ffffff'
      const titleHtml = el.title
        ? `<div style="font-weight:700;color:#1f2937;margin-bottom:6px;overflow:hidden;">${escapeXml(
            el.title,
          )}</div>`
        : ''
      const lines = (el.content || '')
        .split('\n')
        .slice(0, 12)
        .map((line) => `<div style="margin:0;">${escapeXml(line) || '&nbsp;'}</div>`)
        .join('')
      const fontSize = heading ? 18 : 13
      return (
        `<foreignObject x="${el.x - b.minX}" y="${el.y - b.minY}" width="${el.width}" height="${el.height}">` +
        `<div xmlns="http://www.w3.org/1999/xhtml" style="box-sizing:border-box;width:100%;height:100%;` +
        `background-color:${bg};border:1px solid #e5e7eb;border-radius:12px;padding:12px;overflow:hidden;` +
        `font-family:Arial,Helvetica,sans-serif;font-size:${fontSize}px;line-height:1.45;color:#374151;">` +
        titleHtml +
        `<div style="font-weight:${heading ? 800 : 400};">${lines}</div>` +
        `</div></foreignObject>`
      )
    })
    .join('\n')

  const lines = connectors
    .map((c) => {
      const a = elements.find((n) => n.id === c.from)
      const z = elements.find((n) => n.id === c.to)
      if (!a || !z) return ''
      const x1 = a.x + a.width / 2 - b.minX
      const y1 = a.y + a.height / 2 - b.minY
      const x2 = z.x + z.width / 2 - b.minX
      const y2 = z.y + z.height / 2 - b.minY
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#a78bfa" stroke-width="2" stroke-dasharray="6 4" opacity="0.75"/>`
    })
    .join('\n')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${b.width}" height="${b.height}" ` +
    `viewBox="0 0 ${b.width} ${b.height}">` +
    `<rect x="0" y="0" width="${b.width}" height="${b.height}" fill="#ffffff"/>` +
    lines +
    cards +
    `</svg>`
  )
}

async function rasterizeBoard(
  elements: BoardElement[],
  connectors: BoardConnector[],
  scale = 2,
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (!elements.length) {
    throw new Error('O quadro está vazio — adicione cards antes de exportar.')
  }
  const b = computeBoardBounds(elements)
  const svg = boardToSvgString(elements, connectors)
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Falha ao rasterizar o quadro para exportação.'))
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(b.width * scale)
  canvas.height = Math.round(b.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponível neste navegador.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return { dataUrl: canvas.toDataURL('image/png'), width: b.width, height: b.height }
}

export function boardFileName(name: string, ext: 'png' | 'pdf'): string {
  const slug =
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'quadro'
  const date = new Date().toISOString().slice(0, 10)
  return `${slug}-${date}.${ext}`
}

export async function downloadBoardPng(
  elements: BoardElement[],
  connectors: BoardConnector[],
  boardName: string,
): Promise<void> {
  const { dataUrl } = await rasterizeBoard(elements, connectors)
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = boardFileName(boardName, 'png')
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export async function downloadBoardPdf(
  elements: BoardElement[],
  connectors: BoardConnector[],
  boardName: string,
): Promise<void> {
  const { dataUrl, width, height } = await rasterizeBoard(elements, connectors)
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({
    orientation: width >= height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [width, height],
    compress: true,
  })
  doc.addImage(dataUrl, 'PNG', 0, 0, width, height)
  doc.save(boardFileName(boardName, 'pdf'))
}
