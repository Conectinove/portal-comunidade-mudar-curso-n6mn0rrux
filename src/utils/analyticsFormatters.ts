/**
 * Formatadores padronizados para o painel analítico do MudarCurso
 */

export function formatCurrency(value: number): string {
  if (isNaN(value) || value === null || value === undefined) return 'R$ 0,00'
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatPercent(value: number, decimals = 1): string {
  if (isNaN(value) || value === null || value === undefined) return '0%'
  return `${value.toFixed(decimals).replace('.', ',')}%`
}

export function formatCompactNumber(value: number): string {
  if (isNaN(value) || value === null || value === undefined) return '0'
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace('.', ',')}M`
  }
  if (Math.abs(value) >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace('.', ',')}k`
  }
  return value.toLocaleString('pt-BR')
}

export function formatNumber(value: number): string {
  if (isNaN(value) || value === null || value === undefined) return '0'
  return value.toLocaleString('pt-BR')
}
