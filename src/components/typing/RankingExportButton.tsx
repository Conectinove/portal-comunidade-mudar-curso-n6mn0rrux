// src/components/typing/RankingExportButton.tsx
// Botão "Exportar PDF" dos rankings do Typing Lab (velocidade, precisão, turma).
// API usada pelos cards desde a rodada 0.0.1018: items + columns + fileBase.
// Gera o PDF via janela de impressão (window.print) — sem dependências novas.

import { useState } from 'react'
import { FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface RankingExportColumn<T> {
  header: string
  value: (item: T, index: number) => string | number
}

interface RankingExportButtonProps<T> {
  items: T[]
  columns: RankingExportColumn<T>[]
  /** Base do nome do arquivo PDF gerado (ex.: ranking_velocidade). */
  fileBase: string
  /** Texto acessível do botão (ex.: "Exportar ranking de velocidade em PDF"). */
  ariaLabel?: string
  className?: string
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function RankingExportButton<T>({
  items,
  columns,
  fileBase,
  ariaLabel,
  className,
}: RankingExportButtonProps<T>) {
  const [exported, setExported] = useState(false)

  function handleExport() {
    if (items.length === 0 || columns.length === 0) return
    const rows = items.map((item, idx) => columns.map((c) => String(c.value(item, idx))))
    const emitted = new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(fileBase.replace(/_/g, ' '))}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #171717; padding: 28px; }
  h1 { font-size: 18px; text-transform: capitalize; margin-bottom: 14px; }
  .emitted { font-size: 11px; color: #888; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; background: #f5f5f5; padding: 7px 9px; border-bottom: 2px solid #ddd; font-size: 10px; text-transform: uppercase; letter-spacing: .4px; color: #555; }
  td { padding: 6px 9px; border-bottom: 1px solid #eee; }
  tr:nth-child(even) td { background: #fafafa; }
  .mono { font-variant-numeric: tabular-nums; }
  @media print { body { padding: 8mm; } }
</style>
</head>
<body>
  <h1>${escapeHtml(fileBase.replace(/_/g, ' '))}</h1>
  <p class="emitted">Emitido em ${emitted}</p>
  <table>
    <thead><tr>${columns.map((c) => `<th>${escapeHtml(c.header)}</th>`).join('')}</tr></thead>
    <tbody>
      ${rows
        .map(
          (cells) =>
            `<tr>${cells.map((v) => `<td class="mono">${escapeHtml(v)}</td>`).join('')}</tr>`,
        )
        .join('')}
    </tbody>
  </table>
  <p class="foot" style="margin-top:16px;font-size:10px;color:#999;">Portal Comunidade Mudar Curso — Typing Lab</p>
  <script>window.onload = function () { window.focus(); window.print(); }</script>
</body>
</html>`

    // Popup direto; se o navegador bloquear, cai para um iframe oculto.
    let win: Window | null = null
    try {
      win = window.open('', '_blank', 'width=800,height=900')
    } catch {
      win = null
    }
    if (win) {
      win.document.open()
      win.document.write(html)
      win.document.close()
      window.setTimeout(() => {
        try {
          win?.close()
        } catch {
          /* janela já fechada */
        }
      }, 1000)
    } else {
      const iframe = document.createElement('iframe')
      iframe.setAttribute('aria-hidden', 'true')
      iframe.style.position = 'fixed'
      iframe.style.right = '0'
      iframe.style.bottom = '0'
      iframe.style.width = '0'
      iframe.style.height = '0'
      iframe.style.border = '0'
      document.body.appendChild(iframe)
      const doc = iframe.contentDocument
      if (doc) {
        doc.open()
        doc.write(html)
        doc.close()
        window.setTimeout(() => iframe.remove(), 60_000)
      } else {
        iframe.remove()
      }
    }

    setExported(true)
    window.setTimeout(() => setExported(false), 2000)
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={items.length === 0}
      onClick={handleExport}
      aria-label={ariaLabel ?? 'Exportar ranking em PDF'}
      className={
        className ??
        'h-7 gap-1 rounded-lg px-2 text-[10px] font-bold text-muted-foreground hover:text-foreground'
      }
    >
      <FileDown className="h-3.5 w-3.5" />
      {exported ? 'Preparando…' : 'Exportar PDF'}
    </Button>
  )
}
