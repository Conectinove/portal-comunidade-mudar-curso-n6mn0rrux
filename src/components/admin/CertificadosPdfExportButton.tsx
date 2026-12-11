// src/components/admin/CertificadosPdfExportButton.tsx
// Botão "Exportar PDF" do histórico de certificados da Gestão.
// Segue o mesmo padrão da exportação de ranking do Typing Lab
// (src/components/typing/RankingExportButton.tsx): janela de impressão com
// cabeçalho título/data e tabela de colunas — sem dependências novas.

import { useState } from 'react'
import { FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { CourseCertificateRecord } from '@/types/community'

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatDate(value?: string): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('pt-BR')
}

interface CertificadosPdfExportButtonProps {
  items: CourseCertificateRecord[]
  /** Filtros aplicados, exibidos no cabeçalho do PDF. */
  filterDescription?: string
  ariaLabel?: string
  className?: string
}

export function CertificadosPdfExportButton({
  items,
  filterDescription,
  ariaLabel,
  className,
}: CertificadosPdfExportButtonProps) {
  const [exported, setExported] = useState(false)

  function handleExport() {
    if (items.length === 0) return
    const emitted = new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    const rows = items
      .map((cert) => {
        const student = cert.student_name || 'Aluno'
        const course = cert.course_title || 'Curso Profissional'
        const track = cert.track || 'Geral'
        const hours = cert.duration_hours ? `${cert.duration_hours}h` : '—'
        const code = cert.code || '—'
        const email = cert.emailed_at ? `Enviado em ${formatDate(cert.emailed_at)}` : 'Pendente'
        const issued = formatDate(cert.issued_at || cert.created)
        return [student, course, track, hours, code, email, issued]
          .map((v) => escapeHtml(String(v)))
          .join('|')
      })
      .map((line) => {
        const cells = line.split('|')
        return `<tr>${cells.map((v) => `<td class="mono">${v}</td>`).join('')}</tr>`
      })
      .join('')

    const filterLine = filterDescription
      ? `<p class="filter">Filtros aplicados: ${escapeHtml(filterDescription)}</p>`
      : ''

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Histórico de Certificados</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #171717; padding: 28px; }
  h1 { font-size: 18px; margin-bottom: 6px; }
  .emitted { font-size: 11px; color: #888; margin-bottom: 6px; }
  .filter { font-size: 11px; color: #555; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { text-align: left; background: #f5f5f5; padding: 7px 9px; border-bottom: 2px solid #ddd; font-size: 10px; text-transform: uppercase; letter-spacing: .4px; color: #555; }
  td { padding: 6px 9px; border-bottom: 1px solid #eee; }
  tr:nth-child(even) td { background: #fafafa; }
  .mono { font-variant-numeric: tabular-nums; }
  @media print { body { padding: 8mm; } }
</style>
</head>
<body>
  <h1>Histórico de Emissão de Certificados</h1>
  <p class="emitted">Emitido em ${emitted} — ${items.length} ${items.length === 1 ? 'certificado' : 'certificados'}</p>
  ${filterLine}
  <table>
    <thead><tr><th>Aluno</th><th>Curso</th><th>Trilha</th><th>Carga</th><th>Código</th><th>E-mail ao aluno</th><th>Emissão</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="foot" style="margin-top:16px;font-size:10px;color:#999;">Portal Comunidade Mudar Curso — Gestão de Certificados</p>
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
      variant="outline"
      size="sm"
      disabled={items.length === 0}
      onClick={handleExport}
      aria-label={ariaLabel ?? 'Exportar histórico de certificados em PDF'}
      className={className ?? 'h-8 text-xs font-bold rounded-xl gap-1.5'}
    >
      <FileDown className="h-3.5 w-3.5" />
      {exported ? 'Preparando…' : 'Exportar PDF'}
    </Button>
  )
}

export default CertificadosPdfExportButton
