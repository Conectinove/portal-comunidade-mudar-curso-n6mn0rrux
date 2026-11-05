// src/components/typing/editor/ExcelWorkspace.tsx
// Espaço de planilha eletrônica (Excel) 100% interativo para o Editor Avançado v2.0.
// Fiel à captura 1: seletor de célula ativa (C8), barra de fórmula "Valor ou fórmula (ex: =SUM(A1:A10))",
// botão "Modelos", botão "Importar", botão "Exportar CSV" e botão "Limpar".
// Gaveta lateral de 17 Modelos Excel com suporte a Substituir ou Inserir (deslocar para baixo).

import React, { useState, useMemo, useCallback } from 'react'
import {
  FileSpreadsheet,
  Download,
  Trash2,
  FolderOpen,
  Upload,
  Check,
  Plus,
  ArrowDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EXCEL_FULL_MODELS, type ExcelFullModel, type ExcelCellData } from './lib/excelFullModels'
import {
  colIndexToLetter,
  parseCellCoord,
  evaluateCellValue,
  exportGridToCsv,
} from './lib/excelFormulaEvaluator'

interface ExcelWorkspaceProps {
  grid: Record<string, ExcelCellData>
  onChangeGrid: (newGrid: Record<string, ExcelCellData>) => void
  selectedCell: string
  onSelectCell: (cell: string) => void
  onNotify?: (msg: string) => void
}

const DEFAULT_ROWS = 24
const DEFAULT_COLS = 12

export const ExcelWorkspace: React.FC<ExcelWorkspaceProps> = ({
  grid,
  onChangeGrid,
  selectedCell,
  onSelectCell,
  onNotify,
}) => {
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [cellInputValue, setCellInputValue] = useState('')
  const [modelDrawerOpen, setModelDrawerOpen] = useState(false)
  const [activeModelId, setActiveModelId] = useState<string>('excel-controle-financeiro-mensal')

  // Letras das colunas de A a L
  const columns = useMemo(() => {
    return Array.from({ length: DEFAULT_COLS }, (_, i) => colIndexToLetter(i))
  }, [])

  const rows = useMemo(() => {
    return Array.from({ length: DEFAULT_ROWS }, (_, i) => i + 1)
  }, [])

  // Valor bruto (ou fórmula) da célula selecionada atualmente
  const currentCellRaw = grid[selectedCell]?.value ?? ''

  // Ao alterar o input na barra de fórmula
  const handleFormulaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    const updated = {
      ...grid,
      [selectedCell]: {
        ...(grid[selectedCell] || {}),
        value: val,
      },
    }
    onChangeGrid(updated)
  }

  // Foco e início de edição direta na célula
  const handleCellDoubleClick = (coord: string) => {
    setEditingCell(coord)
    setCellInputValue(grid[coord]?.value ?? '')
  }

  const handleCellBlur = (coord: string) => {
    if (editingCell === coord) {
      const updated = {
        ...grid,
        [coord]: {
          ...(grid[coord] || {}),
          value: cellInputValue,
        },
      }
      onChangeGrid(updated)
      setEditingCell(null)
    }
  }

  const handleCellKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, coord: string) => {
    if (e.key === 'Enter') {
      handleCellBlur(coord)
      // Mover seleção para a linha seguinte
      const parsed = parseCellCoord(coord)
      if (parsed) {
        onSelectCell(`${parsed.colLetter}${parsed.row + 1}`)
      }
    } else if (e.key === 'Escape') {
      setEditingCell(null)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      handleCellBlur(coord)
      const parsed = parseCellCoord(coord)
      if (parsed) {
        onSelectCell(`${colIndexToLetter(parsed.col + 1)}${parsed.row}`)
      }
    }
  }

  // Aplicar modelo substituindo a planilha
  const applyModelReplace = (model: ExcelFullModel) => {
    setActiveModelId(model.id)
    onChangeGrid({ ...model.data })
    onSelectCell('A1')
    onNotify?.(`Modelo "${model.title}" aplicado com sucesso!`)
  }

  // Aplicar modelo INSERINDO (desloca para baixo de onde houver conteúdo)
  const applyModelInsert = (model: ExcelFullModel) => {
    setActiveModelId(model.id)
    // Encontrar a maior linha ocupada na planilha atual
    let maxRow = 0
    for (const k of Object.keys(grid)) {
      const p = parseCellCoord(k)
      if (p && p.row > maxRow) maxRow = p.row
    }
    const offsetRow = maxRow > 0 ? maxRow + 2 : 0

    const merged = { ...grid }
    for (const [coord, cell] of Object.entries(model.data)) {
      const p = parseCellCoord(coord)
      if (p) {
        const newCoord = `${p.colLetter}${p.row + offsetRow}`
        // Ajusta intervalos de fórmulas simples se houver
        let adjustedVal = cell.value
        if (adjustedVal.startsWith('=')) {
          adjustedVal = adjustedVal.replace(/([A-Z]+)(\d+)/g, (_m, colLet, rNum) => {
            const rowNumber = parseInt(rNum, 10) + offsetRow
            return `${colLet}${rowNumber}`
          })
        }
        merged[newCoord] = { ...cell, value: adjustedVal }
      }
    }

    onChangeGrid(merged)
    onSelectCell(offsetRow > 0 ? `A${offsetRow + 1}` : 'A1')
    onNotify?.(`Modelo "${model.title}" inserido abaixo no documento!`)
  }

  // Exportar CSV
  const handleExportCsv = () => {
    const csvContent = exportGridToCsv(grid, DEFAULT_ROWS, DEFAULT_COLS)
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `planilha-typing-lab-${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    onNotify?.('Planilha exportada em formato CSV!')
  }

  // Limpar planilha
  const handleClear = () => {
    if (confirm('Deseja limpar todos os dados da planilha atual?')) {
      onChangeGrid({})
      onSelectCell('A1')
      onNotify?.('Planilha limpa.')
    }
  }

  // Importar CSV local
  const handleImportCsv = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.csv,text/csv,text/plain'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (evt) => {
        const text = evt.target?.result as string
        if (!text) return
        const lines = text.split(/\r?\n/)
        const newGrid: Record<string, ExcelCellData> = {}
        lines.forEach((line, rIdx) => {
          if (!line.trim()) return
          // Suporta separador vírgula ou ponto e vírgula
          const sep = line.includes(';') ? ';' : ','
          const cells = line.split(sep)
          cells.forEach((val, cIdx) => {
            const clean = val.replace(/^"|"$/g, '').trim()
            if (clean) {
              const coord = `${colIndexToLetter(cIdx)}${rIdx + 1}`
              newGrid[coord] = { value: clean }
            }
          })
        })
        onChangeGrid(newGrid)
        onNotify?.(`CSV importado com ${lines.length} linhas!`)
      }
      reader.readAsText(file)
    }
    input.click()
  }

  return (
    <div className="flex flex-col h-full bg-slate-100">
      {/* Barra de Ações & Fórmulas do Excel (fiel à captura 1) */}
      <div className="flex flex-wrap items-center gap-2 p-2 bg-white border-b border-slate-200">
        {/* Botão Modelos Excel */}
        <DropdownMenu open={modelDrawerOpen} onOpenChange={setModelDrawerOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-semibold text-purple-700 border-purple-200 hover:bg-purple-50"
            >
              <FileSpreadsheet className="w-4 h-4 text-purple-600" />
              <span>Modelos</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-80 max-h-[520px] overflow-y-auto">
            <DropdownMenuLabel className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Modelos Excel ({EXCEL_FULL_MODELS.length})</span>
              <span className="text-[10px] text-purple-600 font-normal">
                Exemplos reais prontos
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {EXCEL_FULL_MODELS.map((model) => {
              const isCurrent = activeModelId === model.id
              return (
                <div
                  key={model.id}
                  className="flex items-center justify-between p-2 rounded hover:bg-slate-50 transition-colors group"
                >
                  <div
                    onClick={() => {
                      applyModelReplace(model)
                      setModelDrawerOpen(false)
                    }}
                    className="flex items-center gap-2.5 flex-1 cursor-pointer min-w-0 pr-2"
                  >
                    <span className="text-base shrink-0">{model.icon}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1.5">
                        {model.title}
                        {isCurrent && <Check className="w-3 h-3 text-purple-600 shrink-0" />}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">{model.summary}</p>
                    </div>
                  </div>
                  {/* Botões de Ação: Substituir ou Inserir */}
                  <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
                    <button
                      type="button"
                      title="Substituir planilha atual"
                      onClick={(e) => {
                        e.stopPropagation()
                        applyModelReplace(model)
                        setModelDrawerOpen(false)
                      }}
                      className="px-1.5 py-0.5 text-[10px] font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 rounded border border-purple-200"
                    >
                      Abrir
                    </button>
                    <button
                      type="button"
                      title="Inserir modelo abaixo no documento"
                      onClick={(e) => {
                        e.stopPropagation()
                        applyModelInsert(model)
                        setModelDrawerOpen(false)
                      }}
                      className="p-1 text-slate-600 hover:text-purple-700 hover:bg-purple-50 rounded border border-slate-200"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Botão Importar CSV */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleImportCsv}
          className="gap-1.5 text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
        >
          <Upload className="w-3.5 h-3.5 text-slate-500" />
          <span>Importar</span>
        </Button>

        {/* Caixa de Coordenada da Célula Ativa (ex.: C8) */}
        <div className="flex items-center justify-center px-3 py-1 font-mono text-xs font-bold text-slate-800 bg-slate-100 border border-slate-300 rounded min-w-[54px] shadow-inner">
          {selectedCell}
        </div>

        {/* Indicador de Fórmula = */}
        <span className="font-mono text-xs font-bold text-slate-400">=</span>

        {/* Barra de Fórmula estilo Excel */}
        <div className="flex-1 min-w-[200px]">
          <Input
            value={currentCellRaw}
            onChange={handleFormulaChange}
            placeholder="Valor ou fórmula (ex: =SUM(A1:A10))"
            className="h-8 font-mono text-xs bg-white border-slate-300 focus-visible:ring-1 focus-visible:ring-purple-500"
          />
        </div>

        {/* Botão Exportar CSV */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          className="gap-1.5 text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Exportar CSV</span>
        </Button>

        {/* Botão Limpar */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="gap-1.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Limpar</span>
        </Button>
      </div>

      {/* Grid Principal da Planilha Excel */}
      <div className="flex-1 overflow-auto bg-slate-50 select-none">
        <table className="w-full border-collapse table-fixed text-xs font-sans">
          <thead>
            <tr className="bg-slate-200 text-slate-600 sticky top-0 z-10 shadow-sm">
              {/* Célula de canto superior esquerdo */}
              <th className="w-12 h-6 border border-slate-300 bg-slate-200 text-center font-mono text-[10px] text-slate-500">
                #
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  className="w-28 h-6 border border-slate-300 font-mono text-[11px] font-semibold text-center bg-slate-200 text-slate-700"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row} className="h-7 hover:bg-slate-100/50">
                {/* Cabeçalho da Linha (1, 2, 3...) */}
                <td className="w-12 border border-slate-300 font-mono text-[11px] font-medium text-center bg-slate-100 text-slate-500 sticky left-0 z-[5]">
                  {row}
                </td>

                {/* Células da Linha */}
                {columns.map((col) => {
                  const coord = `${col}${row}`
                  const isSelected = selectedCell === coord
                  const isEditing = editingCell === coord
                  const cellData = grid[coord]
                  const displayedValue = evaluateCellValue(coord, grid)

                  return (
                    <td
                      key={coord}
                      onClick={() => onSelectCell(coord)}
                      onDoubleClick={() => handleCellDoubleClick(coord)}
                      style={{
                        backgroundColor: cellData?.bg || (isSelected ? '#faf5ff' : '#ffffff'),
                        color: cellData?.color || '#0f172a',
                        fontWeight: cellData?.bold ? '600' : 'normal',
                        textAlign: cellData?.align || 'left',
                      }}
                      className={`border border-slate-200 px-2 py-0.5 relative truncate text-xs ${
                        isSelected ? 'outline outline-2 outline-pink-600 z-[2] shadow-sm' : ''
                      }`}
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          value={cellInputValue}
                          onChange={(e) => setCellInputValue(e.target.value)}
                          onBlur={() => handleCellBlur(coord)}
                          onKeyDown={(e) => handleCellKeyDown(e, coord)}
                          className="w-full h-full p-0 font-sans text-xs bg-white border-none outline-none ring-0"
                        />
                      ) : (
                        <span className="block truncate">{displayedValue}</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Barra de Status Inferior do Excel */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-white border-t border-slate-200 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-medium text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Pronto para digitação
          </span>
          <span>•</span>
          <span>
            Célula ativa: <strong className="font-mono text-slate-800">{selectedCell}</strong>
          </span>
          {grid[selectedCell]?.value?.startsWith('=') && (
            <>
              <span>•</span>
              <span className="font-mono text-purple-700">
                Fórmula: {grid[selectedCell]?.value} = {evaluateCellValue(selectedCell, grid)}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <span>
            {DEFAULT_ROWS} linhas × {DEFAULT_COLS} colunas
          </span>
          <span>•</span>
          <span>Padrão ABNT2 / Excel</span>
        </div>
      </div>
    </div>
  )
}
