// src/components/typing/editor/lib/excelFormulaEvaluator.ts
// Motor leve e seguro de cálculo de fórmulas estilo Excel para o Typing Lab.
// Suporta: =SUM(A1:A10), =AVERAGE(A1:A10), =COUNT(A1:A10), =MAX(A1:A10), =MIN(A1:A10),
// referências diretas (=A1, =B2 + C2), e operações aritméticas básicas (+, -, *, /).

import type { ExcelCellData } from './excelFullModels'

/**
 * Converte índice de coluna (0=A, 1=B, ..., 25=Z) para letra
 */
export function colIndexToLetter(colIndex: number): string {
  let letter = ''
  let temp = colIndex
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter
    temp = Math.floor(temp / 26) - 1
  }
  return letter
}

/**
 * Converte letra de coluna ("A" -> 0, "Z" -> 25, "AA" -> 26) para índice 0-based
 */
export function letterToColIndex(letter: string): number {
  const upper = letter.toUpperCase()
  let col = 0
  for (let i = 0; i < upper.length; i++) {
    col = col * 26 + (upper.charCodeAt(i) - 64)
  }
  return col - 1
}

/**
 * Parseia uma coordenada como "C8" -> { col: 2, row: 8, colLetter: 'C' }
 */
export function parseCellCoord(
  coord: string,
): { col: number; row: number; colLetter: string } | null {
  const match = coord
    .trim()
    .toUpperCase()
    .match(/^([A-Z]+)(\d+)$/)
  if (!match) return null
  return {
    colLetter: match[1],
    col: letterToColIndex(match[1]),
    row: parseInt(match[2], 10),
  }
}

/**
 * Expande um intervalo como "A1:A5" para a lista de células: ["A1", "A2", "A3", "A4", "A5"]
 */
export function expandRange(rangeStr: string): string[] {
  const parts = rangeStr.split(':')
  if (parts.length === 1) return [parts[0].trim().toUpperCase()]
  if (parts.length !== 2) return []

  const start = parseCellCoord(parts[0])
  const end = parseCellCoord(parts[1])
  if (!start || !end) return []

  const minCol = Math.min(start.col, end.col)
  const maxCol = Math.max(start.col, end.col)
  const minRow = Math.min(start.row, end.row)
  const maxRow = Math.max(start.row, end.row)

  const cells: string[] = []
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      cells.push(`${colIndexToLetter(c)}${r}`)
    }
  }
  return cells
}

/**
 * Converte valor de célula para número (remove formatação de moeda R$, %, etc)
 */
export function cellToNumber(rawVal: string | undefined): number {
  if (!rawVal) return 0
  const clean = rawVal
    .replace(/^R\$\s*/i, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '') // remove milhar brasileiro se houver vírgula
    .replace(',', '.')

  const num = parseFloat(clean)
  return isNaN(num) ? 0 : num
}

/**
 * Avalia o valor exibido de uma célula, calculando fórmulas se começarem com "="
 */
export function evaluateCellValue(
  coord: string,
  grid: Record<string, ExcelCellData>,
  visiting = new Set<string>(),
): string {
  const cell = grid[coord]
  if (!cell || !cell.value) return ''

  const raw = cell.value.trim()
  if (!raw.startsWith('=')) {
    return raw
  }

  // Prevenir ciclos de recursão infinita
  if (visiting.has(coord)) {
    return '#CIRCULAR!'
  }
  visiting.add(coord)

  try {
    const formula = raw.substring(1).trim().toUpperCase()

    // 1. Função SUM / SOMA: =SUM(A1:A10) ou =SOMA(A1:A10)
    const sumMatch = formula.match(/^(?:SUM|SOMA)\(([^)]+)\)$/)
    if (sumMatch) {
      const rangeArg = sumMatch[1]
      const cellList = expandRange(rangeArg)
      let total = 0
      for (const c of cellList) {
        const valStr = evaluateCellValue(c, grid, new Set(visiting))
        total += cellToNumber(valStr)
      }
      visiting.delete(coord)
      // Formata com 2 casas se houver decimal, senão inteiro
      return total % 1 === 0 ? total.toString() : total.toFixed(2)
    }

    // 2. Função AVERAGE / MEDIA: =AVERAGE(A1:A5)
    const avgMatch = formula.match(/^(?:AVERAGE|MEDIA|MÉDIA)\(([^)]+)\)$/)
    if (avgMatch) {
      const rangeArg = avgMatch[1]
      const cellList = expandRange(rangeArg)
      let total = 0
      let count = 0
      for (const c of cellList) {
        const valStr = evaluateCellValue(c, grid, new Set(visiting))
        if (valStr) {
          total += cellToNumber(valStr)
          count++
        }
      }
      visiting.delete(coord)
      if (count === 0) return '0'
      const avg = total / count
      return avg % 1 === 0 ? avg.toString() : avg.toFixed(2)
    }

    // 3. Função MAX: =MAX(A1:A10)
    const maxMatch = formula.match(/^MAX\(([^)]+)\)$/)
    if (maxMatch) {
      const cellList = expandRange(maxMatch[1])
      const nums = cellList.map((c) => cellToNumber(evaluateCellValue(c, grid, new Set(visiting))))
      visiting.delete(coord)
      return nums.length ? Math.max(...nums).toString() : '0'
    }

    // 4. Função MIN: =MIN(A1:A10)
    const minMatch = formula.match(/^MIN\(([^)]+)\)$/)
    if (minMatch) {
      const cellList = expandRange(minMatch[1])
      const nums = cellList.map((c) => cellToNumber(evaluateCellValue(c, grid, new Set(visiting))))
      visiting.delete(coord)
      return nums.length ? Math.min(...nums).toString() : '0'
    }

    // 5. Função COUNT / CONT.NUM: =COUNT(A1:A10)
    const countMatch = formula.match(/^(?:COUNT|CONT\.NÚM|CONT\.NUM)\(([^)]+)\)$/)
    if (countMatch) {
      const cellList = expandRange(countMatch[1])
      let cCount = 0
      for (const c of cellList) {
        const val = evaluateCellValue(c, grid, new Set(visiting))
        if (val && !isNaN(parseFloat(val))) cCount++
      }
      visiting.delete(coord)
      return cCount.toString()
    }

    // 6. Expressão aritmética direta (ex.: A1 - B1 ou C4 * 1.1)
    // Substitui referências tipo [A-Z]+\d+ pelo seu valor numérico
    const replacedExpr = formula.replace(/[A-Z]+\d+/g, (matchedCell) => {
      const v = evaluateCellValue(matchedCell, grid, new Set(visiting))
      return cellToNumber(v).toString()
    })

    // Validação estrita de segurança antes de avaliar aritmética: permite apenas dígitos, espaços e +-/*().%
    if (/^[\d\s+\-*/().%]+$/.test(replacedExpr)) {
      // Safe arithmetic evaluator
      const safeCompute = new Function(`return (${replacedExpr})`)
      const res = Number(safeCompute())
      visiting.delete(coord)
      if (isNaN(res)) return '#VALOR!'
      return res % 1 === 0 ? res.toString() : res.toFixed(2)
    }

    visiting.delete(coord)
    return raw
  } catch {
    visiting.delete(coord)
    return '#ERRO!'
  }
}

/**
 * Converte os dados da planilha atual para CSV no padrão brasileiro (separador ponto e vírgula)
 */
export function exportGridToCsv(
  grid: Record<string, ExcelCellData>,
  rowCount = 20,
  colCount = 10,
): string {
  const rows: string[] = []

  // Descobre a maior linha e coluna com conteúdo para delimitar o CSV
  let maxR = Math.min(rowCount, 25)
  let maxC = Math.min(colCount, 12)

  for (const coord of Object.keys(grid)) {
    const parsed = parseCellCoord(coord)
    if (parsed) {
      if (parsed.row > maxR) maxR = parsed.row
      if (parsed.col + 1 > maxC) maxC = parsed.col + 1
    }
  }

  for (let r = 1; r <= maxR; r++) {
    const rowCells: string[] = []
    for (let c = 0; c < maxC; c++) {
      const coord = `${colIndexToLetter(c)}${r}`
      const val = evaluateCellValue(coord, grid)
      // Escapar aspas duplas e envolver em aspas caso tenha vírgula/quebra de linha/ponto-e-vírgula
      const escaped = val.replace(/"/g, '""')
      rowCells.push(`"${escaped}"`)
    }
    rows.push(rowCells.join(';'))
  }

  return rows.join('\r\n')
}
