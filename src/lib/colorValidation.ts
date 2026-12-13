// Utilidades de validação de cor hexadecimal para os editores de aparência do portal
const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

/** true somente quando a string é um hex válido (#RGB ou #RRGGBB) */
export function isValidHexColor(value: string | undefined | null): boolean {
  if (!value) return false
  return HEX_RE.test(value.trim())
}

/** Normaliza para #RRGGBB (uppercase); '' quando inválido ou undefined */
export function normalizeHexColor(value: string | undefined | null): string {
  if (!isValidHexColor(value)) return ''
  const v = (value as string).trim().replace(/^#/, '')
  if (v.length === 3) {
    return ('#' + v[0] + v[0] + v[1] + v[1] + v[2] + v[2]).toUpperCase()
  }
  return ('#' + v).toUpperCase()
}

/**
 * Cor de fallback para renderização inline (style) — garante que um hex
 * inválido digitado pelo admin nunca vaze como CSS inválido.
 */
export function safeHex(value: string | undefined | null, fallback: string): string {
  return normalizeHexColor(value) || fallback
}
