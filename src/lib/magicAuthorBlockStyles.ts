/**
 * Formatação de blocos do MagicAuthor aplicada pela toolbar (ênfase, alinhamento e fonte).
 * A formatação é persistida no bloco (blockStyles) e respeitada no editor e no player.
 */
import type { CSSProperties } from 'react'
import type { MagicAuthorBlock } from '@/types/community'

export interface BlockStyles {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  align?: 'left' | 'center' | 'right' | 'justify'
  font?: 'sans' | 'serif' | 'mono'
}

const ALIGN_CLASS: Record<NonNullable<BlockStyles['align']>, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
  justify: 'text-justify',
}

const FONT_CLASS: Record<NonNullable<BlockStyles['font']>, string> = {
  sans: 'font-sans',
  serif: 'font-serif',
  mono: 'font-mono',
}

const FONT_FAMILY_STYLE: Record<NonNullable<BlockStyles['font']>, string> = {
  sans: 'var(--font-sans, ui-sans-serif, system-ui, sans-serif)',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
}

/** Classes CSS equivalentes ao blockStyles do bloco (para uso em JSX). */
export function getBlockStylesClass(styles?: BlockStyles): string {
  if (!styles) return ''
  const parts: string[] = []
  if (styles.bold) parts.push('font-bold')
  if (styles.italic) parts.push('italic')
  if (styles.underline) parts.push('underline')
  if (styles.strike) parts.push('line-through')
  if (styles.align) parts.push(ALIGN_CLASS[styles.align])
  if (styles.font) parts.push(FONT_CLASS[styles.font])
  return parts.join(' ')
}

/** Estilo inline (font-family) e classes combinados, para player e export. */
export function getBlockStylesProps(styles?: BlockStyles): {
  className: string
  style?: CSSProperties
} {
  let className = getBlockStylesClass(styles)
  let style: CSSProperties | undefined
  if (styles?.font) {
    style = { fontFamily: FONT_FAMILY_STYLE[styles.font] }
  }
  return { className, style }
}

/** Aplica um comando de formatação da toolbar sobre os estilos atuais do bloco. */
export function applyBlockFormat(
  current: BlockStyles | undefined,
  format: string,
): BlockStyles | null {
  const styles: BlockStyles = { ...(current || {}) }

  switch (format) {
    case 'bold':
      styles.bold = !styles.bold
      break
    case 'italic':
      styles.italic = !styles.italic
      break
    case 'underline':
      styles.underline = !styles.underline
      break
    case 'strike':
      styles.strike = !styles.strike
      break
    case 'align-left':
      styles.align = styles.align === 'left' ? undefined : 'left'
      break
    case 'align-center':
      styles.align = styles.align === 'center' ? undefined : 'center'
      break
    case 'align-right':
      styles.align = styles.align === 'right' ? undefined : 'right'
      break
    case 'align-justify':
      styles.align = styles.align === 'justify' ? undefined : 'justify'
      break
    case 'font-sans':
      styles.font = styles.font === 'sans' ? undefined : 'sans'
      break
    case 'font-serif':
      styles.font = styles.font === 'serif' ? undefined : 'serif'
      break
    case 'font-mono':
      styles.font = styles.font === 'mono' ? undefined : 'mono'
      break
    case 'clear':
      return {}
    default:
      return null
  }

  if (styles.align === undefined) delete styles.align
  if (styles.font === undefined) delete styles.font

  return styles
}

/** Atributo style em HTML para exportação (font-family, text-align, font-weight...). */
export function getBlockStylesHtml(styles?: BlockStyles): string {
  if (!styles) return ''
  const decls: string[] = []
  if (styles.bold) decls.push('font-weight: 700')
  if (styles.italic) decls.push('font-style: italic')
  if (styles.underline && styles.strike) decls.push('text-decoration: underline line-through')
  else if (styles.underline) decls.push('text-decoration: underline')
  else if (styles.strike) decls.push('text-decoration: line-through')
  if (styles.align) decls.push(`text-align: ${styles.align}`)
  if (styles.font) decls.push(`font-family: ${FONT_FAMILY_STYLE[styles.font]}`)
  return decls.length > 0 ? ` style="${decls.join('; ')}"` : ''
}

/** Retorna os blockStyles do bloco, quando existirem. */
export function getBlockStyles(
  block: Pick<MagicAuthorBlock, 'blockStyles'>,
): BlockStyles | undefined {
  return block.blockStyles
}
