// src/lib/customTextStatsPdf.ts
// Exportação em PDF das estatísticas dos textos salvos do Lab de Digitação
// (modal "Texto personalizado" → "Meus textos salvos"). Segue o MESMO padrão do
// exportador já existente no lab (src/components/typing/RankingExportButton.tsx):
// documento HTML em janela de impressão → "Salvar como PDF" do navegador. Sem
// dependências novas. Os números vêm da MESMA fonte exibida no modal
// (fetchCustomTextStatsBatch, via statsByTitle) e o estado vazio é honesto:
// texto nunca treinado aparece com 0 treinos e "—", sem números inventados.

export interface CustomTextStatsPdfRow {
  title: string
  /** Mesmos números exibidos na linha do modal (treinos, melhor WPM, melhor precisão). */
  stats: { sessions: number; bestWpm: number; bestAccuracy: number }
}

export interface CustomTextStatsPdfOptions {
  /** Nome do aluno logado (cabeçalho do documento). */
  studentName: string
  /** Textos exportados — já filtrados pela busca ativa, se houver. */
  rows: CustomTextStatsPdfRow[]
  /** Total de textos salvos do aluno (para indicar quantos foram exportados). */
  totalCount: number
  /** Termo de busca ativo no modal, quando houver. */
  searchQuery?: string
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function downloadCustomTextStatsPdf(options: CustomTextStatsPdfOptions) {
  const { studentName, rows, totalCount, searchQuery } = options
  if (rows.length === 0) return

  const emitted = new Date().toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const filtro = (searchQuery ?? '').trim()
  const totalTreinos = rows.reduce((acc, r) => acc + r.stats.sessions, 0)
  const treinados = rows.filter((r) => r.stats.sessions > 0).length

  const bodyRows = rows
    .map(
      (r) => `<tr>
        <td class="titulo">${escapeHtml(r.title)}</td>
        ${
          r.stats.sessions === 0
            ? // Estado vazio honesto: texto nunca treinado — 0 treinos, sem inventar WPM/precisão.
              '<td class="mono vazio">0</td><td class="vazio">—</td><td class="vazio">—</td>'
            : `<td class="mono">${r.stats.sessions}</td><td class="mono">${Math.round(r.stats.bestWpm)}</td><td class="mono">${Math.round(r.stats.bestAccuracy)}%</td>`
        }
      </tr>`,
    )
    .join('')

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Estatísticas de Digitação — Textos Salvos</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #171717; padding: 28px; }
  h1 { font-size: 18px; color: #5b21b6; margin-bottom: 10px; }
  .meta { font-size: 11px; color: #666; margin-bottom: 4px; }
  .filtro { font-size: 11px; color: #6d28d9; font-weight: 700; margin-bottom: 14px; }
  .resumo { font-size: 11px; color: #444; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; background: #f5f3ff; color: #5b21b6; padding: 7px 9px; border-bottom: 2px solid #ddd6fe; font-size: 10px; text-transform: uppercase; letter-spacing: .4px; }
  td { padding: 6px 9px; border-bottom: 1px solid #eee; vertical-align: top; }
  tr:nth-child(even) td { background: #fafafa; }
  .titulo { max-width: 380px; overflow-wrap: break-word; }
  .mono { font-variant-numeric: tabular-nums; }
  .vazio { color: #999; }
  .foot { margin-top: 16px; font-size: 10px; color: #999; }
  @media print { body { padding: 8mm; } }
</style>
</head>
<body>
  <h1>Estatísticas de Digitação — Textos Salvos</h1>
  <p class="meta">Aluno(a): <strong>${escapeHtml(studentName || 'Aluno(a)')}</strong> · Gerado em ${emitted}</p>
  <p class="filtro">${escapeHtml(`${rows.length} de ${totalCount} textos salvos exportados${filtro ? ` · busca ativa: "${filtro}"` : ''}`)}</p>
  <p class="resumo">${totalTreinos} treino${totalTreinos === 1 ? '' : 's'} no total, em ${treinados} de ${rows.length} texto${rows.length === 1 ? '' : 's'}. Textos nunca treinados aparecem com 0 treinos — ainda não há sessões gravadas com eles.</p>
  <table>
    <thead><tr><th>Texto</th><th>Treinos</th><th>Melhor WPM</th><th>Melhor precisão</th></tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
  <p class="foot">Fonte: sessões reais do Lab de Digitação (typing_sessions, licao = nome do texto salvo). "—" significa que o texto ainda não foi treinado. Portal Comunidade Mudar Curso.</p>
  <script>window.onload = function () { window.focus(); window.print(); }</script>
</body>
</html>`

  // Mesma estratégia do RankingExportButton: popup direto; se o navegador
  // bloquear, cai para um iframe oculto.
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
    }
    window.setTimeout(() => iframe.remove(), 60000)
  }
}
