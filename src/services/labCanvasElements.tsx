// src/services/labCanvasElements.ts
// Fabrica de elementos + render do Studio de Artes. Todo elemento é REAL:
// o render desenha exatamente as propriedades que o inspetor edita.

import type { ReactElement } from 'react'
import type { CanvasElement, CanvasElementType, CanvasState } from './labCanvasState'

let idSeq = 0
export function newElementId(): string {
  idSeq += 1
  return `el_${Date.now().toString(36)}_${idSeq}`
}

export function createElement(
  type: CanvasElementType,
  props: Partial<CanvasElement> = {},
): CanvasElement {
  const base: CanvasElement = {
    id: newElementId(),
    type,
    name: TYPE_LABELS[type] || type,
    x: 40,
    y: 40,
    w: type === 'text' ? 320 : 200,
    h: type === 'text' ? 48 : 140,
    fill: type === 'text' ? '#0F172A' : type === 'line' ? '#0F172A' : '#7C3AED',
    stroke: undefined,
    strokeWidth: 0,
    radius: type === 'rect' ? 12 : 0,
    opacity: 1,
    rotation: 0,
  }
  if (type === 'text') {
    base.fontSize = 24
    base.fontWeight = 500
    base.fontFamily = 'Inter, sans-serif'
    base.align = 'left'
    base.text = 'Texto'
  }
  if (type === 'image') {
    base.src = ''
    base.fit = 'cover'
  }
  return { ...base, ...props, id: props.id || base.id }
}

export const TYPE_LABELS: Record<CanvasElementType, string> = {
  text: 'Texto',
  image: 'Imagem',
  rect: 'Retângulo',
  circle: 'Círculo',
  triangle: 'Triângulo',
  star: 'Estrela',
  polygon: 'Polígono',
  line: 'Linha',
  frame: 'Frame',
}

export function snap(value: number, enabled: boolean, grid = 8): number {
  if (!enabled) return Math.round(value)
  return Math.round(value / grid) * grid
}

export function normalizeRotation(el: CanvasElement): number {
  return (((el.rotation || 0) % 360) + 360) % 360
}

/** Renderiza um elemento dentro de um <svg> (usado no canvas e na exportação). */
export function renderElementSvg(el: CanvasElement, key: string): ReactElement {
  const common = {
    opacity: el.opacity ?? 1,
    transform: el.rotation
      ? `rotate(${el.rotation} ${el.x + el.w / 2} ${el.y + el.h / 2})`
      : undefined,
  }
  const cx = el.x + el.w / 2
  const cy = el.y + el.h / 2

  switch (el.type) {
    case 'text':
      return (
        <g key={key} {...common}>
          <foreignObject x={el.x} y={el.y} width={el.w} height={el.h}>
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent:
                  el.align === 'center'
                    ? 'center'
                    : el.align === 'right'
                      ? 'flex-end'
                      : 'flex-start',
                fontSize: el.fontSize || 24,
                fontWeight: el.fontWeight || 500,
                fontFamily: el.fontFamily || 'Inter, sans-serif',
                color: el.fill || '#0F172A',
                lineHeight: 1.25,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                overflow: 'hidden',
              }}
            >
              {el.text || ''}
            </div>
          </foreignObject>
        </g>
      )
    case 'image':
      return (
        <image
          key={key}
          {...common}
          href={el.src || ''}
          x={el.x}
          y={el.y}
          width={el.w}
          height={el.h}
          preserveAspectRatio={el.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'}
          style={{ borderRadius: el.radius || 0 }}
        />
      )
    case 'circle':
      return (
        <ellipse
          key={key}
          {...common}
          cx={cx}
          cy={cy}
          rx={el.w / 2}
          ry={el.h / 2}
          fill={el.fill || '#7C3AED'}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth || 0}
        />
      )
    case 'triangle': {
      const pts = `${el.x + el.w / 2},${el.y} ${el.x + el.w},${el.y + el.h} ${el.x},${el.y + el.h}`
      return (
        <polygon
          key={key}
          {...common}
          points={pts}
          fill={el.fill || '#7C3AED'}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth || 0}
        />
      )
    }
    case 'star': {
      const pts = starPoints(el.x, el.y, el.w, el.h, 5)
      return (
        <polygon
          key={key}
          {...common}
          points={pts}
          fill={el.fill || '#7C3AED'}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth || 0}
        />
      )
    }
    case 'polygon': {
      const pts = polygonPoints(el.x, el.y, el.w, el.h, el.points || 6)
      return (
        <polygon
          key={key}
          {...common}
          points={pts}
          fill={el.fill || '#7C3AED'}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth || 0}
        />
      )
    }
    case 'line':
      return (
        <line
          key={key}
          {...common}
          x1={el.x}
          y1={el.y + el.h / 2}
          x2={el.x + el.w}
          y2={el.y + el.h / 2}
          stroke={el.stroke || el.fill || '#0F172A'}
          strokeWidth={Math.max(1, el.strokeWidth || 2)}
        />
      )
    case 'frame':
      return (
        <rect
          key={key}
          {...common}
          x={el.x}
          y={el.y}
          width={el.w}
          height={el.h}
          fill="none"
          stroke={el.stroke || '#7C3AED'}
          strokeWidth={Math.max(1, el.strokeWidth || 2)}
          strokeDasharray="8 6"
          rx={el.radius || 0}
        />
      )
    case 'rect':
    default:
      return (
        <rect
          key={key}
          {...common}
          x={el.x}
          y={el.y}
          width={el.w}
          height={el.h}
          rx={el.radius || 0}
          fill={el.fill && el.fill !== 'transparent' ? el.fill : 'none'}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth || 0}
        />
      )
  }
}

function starPoints(x: number, y: number, w: number, h: number, spikes: number): string {
  const cx = x + w / 2
  const cy = y + h / 2
  const outerRx = w / 2
  const outerRy = h / 2
  const innerRx = outerRx * 0.42
  const innerRy = outerRy * 0.42
  const pts: string[] = []
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (Math.PI / spikes) * i - Math.PI / 2
    const rx = i % 2 === 0 ? outerRx : innerRx
    const ry = i % 2 === 0 ? outerRy : innerRy
    pts.push(`${(cx + Math.cos(angle) * rx).toFixed(1)},${(cy + Math.sin(angle) * ry).toFixed(1)}`)
  }
  return pts.join(' ')
}

function polygonPoints(x: number, y: number, w: number, h: number, sides: number): string {
  const cx = x + w / 2
  const cy = y + h / 2
  const pts: string[] = []
  for (let i = 0; i < sides; i++) {
    const angle = (2 * Math.PI * i) / sides - Math.PI / 2
    pts.push(
      `${(cx + Math.cos(angle) * (w / 2)).toFixed(1)},${(cy + Math.sin(angle) * (h / 2)).toFixed(1)}`,
    )
  }
  return pts.join(' ')
}

/** Exporta o design como SVG standalone e dispara download. */
export function exportCanvasSvg(state: CanvasState, fileName: string): void {
  const parts: string[] = []
  for (const el of state.elements) {
    parts.push(elementToSvgString(el))
  }
  const bg =
    state.background && state.background !== 'transparent'
      ? `<rect width="${state.width}" height="${state.height}" fill="${state.background}"/>`
      : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${state.width}" height="${state.height}" viewBox="0 0 ${state.width} ${state.height}">${bg}${parts.join('')}</svg>`
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.endsWith('.svg') ? fileName : `${fileName}.svg`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function escapeXml(s: string): string {
  return (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function elementToSvgString(el: CanvasElement): string {
  if (el.visible === false) return ''
  const opacityAttr = el.opacity != null && el.opacity < 1 ? ` opacity="${el.opacity}"` : ''
  const transformAttr = el.rotation
    ? ` transform="rotate(${el.rotation} ${el.x + el.w / 2} ${el.y + el.h / 2})"`
    : ''
  const cx = el.x + el.w / 2
  const cy = el.y + el.h / 2
  switch (el.type) {
    case 'text': {
      const anchor = el.align === 'center' ? 'middle' : el.align === 'right' ? 'end' : 'start'
      const tx = el.align === 'center' ? cx : el.align === 'right' ? el.x + el.w : el.x
      const lines = (el.text || '').split('\n')
      const lineHeight = (el.fontSize || 24) * 1.25
      const tspans = lines
        .map(
          (l, i) =>
            `<tspan x="${tx}" dy="${i === 0 ? el.fontSize || 24 : lineHeight}">${escapeXml(l)}</tspan>`,
        )
        .join('')
      return `<text x="${tx}" y="${el.y}" text-anchor="${anchor}" font-size="${el.fontSize || 24}" font-weight="${el.fontWeight || 500}" font-family="${escapeXml(el.fontFamily || 'Inter, sans-serif')}" fill="${el.fill || '#0F172A'}"${opacityAttr}${transformAttr}>${tspans}</text>`
    }
    case 'image':
      return `<image href="${escapeXml(el.src || '')}" x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" preserveAspectRatio="${el.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'}"${opacityAttr}${transformAttr}/>`
    case 'circle':
      return `<ellipse cx="${cx}" cy="${cy}" rx="${el.w / 2}" ry="${el.h / 2}" fill="${el.fill || '#7C3AED'}"${el.stroke ? ` stroke="${el.stroke}" stroke-width="${el.strokeWidth || 0}"` : ''}${opacityAttr}${transformAttr}/>`
    case 'triangle': {
      const pts = `${el.x + el.w / 2},${el.y} ${el.x + el.w},${el.y + el.h} ${el.x},${el.y + el.h}`
      return `<polygon points="${pts}" fill="${el.fill || '#7C3AED'}"${el.stroke ? ` stroke="${el.stroke}" stroke-width="${el.strokeWidth || 0}"` : ''}${opacityAttr}${transformAttr}/>`
    }
    case 'star': {
      const pts = starPoints(el.x, el.y, el.w, el.h, 5)
      return `<polygon points="${pts}" fill="${el.fill || '#7C3AED'}"${el.stroke ? ` stroke="${el.stroke}" stroke-width="${el.strokeWidth || 0}"` : ''}${opacityAttr}${transformAttr}/>`
    }
    case 'polygon': {
      const pts = polygonPoints(el.x, el.y, el.w, el.h, el.points || 6)
      return `<polygon points="${pts}" fill="${el.fill || '#7C3AED'}"${el.stroke ? ` stroke="${el.stroke}" stroke-width="${el.strokeWidth || 0}"` : ''}${opacityAttr}${transformAttr}/>`
    }
    case 'line':
      return `<line x1="${el.x}" y1="${el.y + el.h / 2}" x2="${el.x + el.w}" y2="${el.y + el.h / 2}" stroke="${el.stroke || el.fill || '#0F172A'}" stroke-width="${Math.max(1, el.strokeWidth || 2)}"${opacityAttr}${transformAttr}/>`
    case 'frame':
      return `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" rx="${el.radius || 0}" fill="none" stroke="${el.stroke || '#7C3AED'}" stroke-width="${Math.max(1, el.strokeWidth || 2)}" stroke-dasharray="8 6"${opacityAttr}${transformAttr}/>`
    case 'rect':
    default:
      return `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" rx="${el.radius || 0}" fill="${el.fill && el.fill !== 'transparent' ? el.fill : 'none'}"${el.stroke ? ` stroke="${el.stroke}" stroke-width="${el.strokeWidth || 0}"` : ''}${opacityAttr}${transformAttr}/>`
  }
}
