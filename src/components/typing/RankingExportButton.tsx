// Botão "Exportar CSV" reutilizável para os rankings do Lab de Digitação.
// Padrão Excel BR: separador ';' + BOM UTF-8, nome de arquivo com data.

import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buildCsv, csvDateSuffix, downloadCsv, type CsvCellValue } from '@/lib/csv'

export interface RankingExportColumn<T> {
  header: string
  value: (item: T) => CsvCellValue
}

interface RankingExportButtonProps<T> {
  items: T[]
  columns: RankingExportColumn<T>[]
  /** Base do nome do arquivo, ex: "ranking_velocidade" */
  fileBase: string
  className?: string
  ariaLabel?: string
}

export function RankingExportButton<T>({
  items,
  columns,
  fileBase,
  className,
  ariaLabel,
}: RankingExportButtonProps<T>) {
  const handleExport = () => {
    if (items.length === 0) return
    const csv = buildCsv(
      columns.map((c) => c.header),
      items.map((item) => columns.map((c) => c.value(item))),
    )
    downloadCsv(`${fileBase}_${csvDateSuffix()}.csv`, csv)
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleExport}
      disabled={items.length === 0}
      aria-label={ariaLabel || 'Exportar ranking em CSV'}
      className={className}
    >
      <Download className="h-3.5 w-3.5" />
      CSV
    </Button>
  )
}
