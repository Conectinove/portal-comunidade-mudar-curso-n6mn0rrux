import { CourseBonusItem } from '@/types/community'

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function formatMarkdownToHtml(markdown: string): string {
  if (!markdown) return ''

  let text = escapeHtml(markdown)

  // Code blocks
  text = text.replace(/```([\s\S]*?)```/g, (_m, code) => {
    return `<pre style="background: #1e1b4b; color: #f8fafc; padding: 16px; border-radius: 12px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; margin: 16px 0;"><code>${code}</code></pre>`
  })

  // Headers
  text = text.replace(
    /^### (.*$)/gim,
    '<h3 style="font-size: 1.15rem; font-weight: 800; color: #4338ca; margin-top: 24px; margin-bottom: 8px;">$1</h3>',
  )
  text = text.replace(
    /^## (.*$)/gim,
    '<h2 style="font-size: 1.35rem; font-weight: 900; color: #312e81; margin-top: 28px; margin-bottom: 12px; border-bottom: 2px solid #e0e7ff; padding-bottom: 6px;">$1</h2>',
  )
  text = text.replace(
    /^# (.*$)/gim,
    '<h1 style="font-size: 1.65rem; font-weight: 900; color: #1e1b4b; margin-top: 32px; margin-bottom: 14px;">$1</h1>',
  )

  // Checkboxes
  text = text.replace(
    /\[ \]\s*(.*$)/gim,
    '<div style="display: flex; align-items: flex-start; gap: 8px; margin: 6px 0;"><input type="checkbox" style="margin-top: 4px; accent-color: #7c3aed;" /> <span>$1</span></div>',
  )
  text = text.replace(
    /\[x\]\s*(.*$)/gim,
    '<div style="display: flex; align-items: flex-start; gap: 8px; margin: 6px 0;"><input type="checkbox" checked style="margin-top: 4px; accent-color: #7c3aed;" /> <span style="text-decoration: line-through; color: #64748b;">$1</span></div>',
  )

  // Bold & Italic
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/\*(.*?)\*/g, '<em>$1</em>')

  // Lists
  text = text.replace(
    /^\s*[-*]\s+(.*$)/gim,
    '<li style="margin-left: 20px; margin-bottom: 6px;">$1</li>',
  )

  // Paragraphs
  const lines = text.split('\n')
  const processedLines: string[] = []
  let inList = false

  for (const line of lines) {
    if (line.startsWith('<li')) {
      if (!inList) {
        processedLines.push(
          '<ul style="margin: 12px 0; padding-left: 12px; list-style-type: disc;">',
        )
        inList = true
      }
      processedLines.push(line)
    } else {
      if (inList) {
        processedLines.push('</ul>')
        inList = false
      }
      if (
        line.trim() &&
        !line.startsWith('<h1') &&
        !line.startsWith('<h2') &&
        !line.startsWith('<h3') &&
        !line.startsWith('<pre') &&
        !line.startsWith('<div') &&
        !line.startsWith('</pre')
      ) {
        processedLines.push(
          `<p style="margin: 10px 0; line-height: 1.65; color: #334155;">${line}</p>`,
        )
      } else {
        processedLines.push(line)
      }
    }
  }

  if (inList) {
    processedLines.push('</ul>')
  }

  return processedLines.join('\n')
}

export function generateBonusStandaloneHtml(bonus: CourseBonusItem): string {
  const renderedContent = formatMarkdownToHtml(bonus.content || bonus.description || '')
  const safeTitle = escapeHtml(bonus.title)
  const safeBadge = escapeHtml(bonus.badge || bonus.type)
  const safeDescription = escapeHtml(bonus.description || '')

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} · Material de Bônus Conectinove</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #1e293b;
      padding: 32px 16px;
      line-height: 1.6;
    }
    .container {
      max-width: 860px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 24px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 10px 30px -10px rgba(99, 102, 241, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #ec4899 100%);
      color: #ffffff;
      padding: 36px 32px;
      position: relative;
    }
    .header-badge {
      display: inline-block;
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(8px);
      color: #ffffff;
      padding: 4px 14px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .header h1 {
      font-size: 26px;
      font-weight: 900;
      line-height: 1.25;
      margin-bottom: 8px;
    }
    .header p {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.9);
      max-width: 650px;
    }
    .action-bar {
      background: #f1f5f9;
      padding: 12px 32px;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
      font-weight: 700;
      color: #475569;
    }
    .btn-print {
      background: #7c3aed;
      color: #ffffff;
      border: none;
      padding: 8px 16px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
    }
    .btn-print:hover { background: #6d28d9; }
    .content-body {
      padding: 36px 32px;
      font-size: 14px;
    }
    .footer {
      border-top: 1px solid #f1f5f9;
      padding: 20px 32px;
      background: #faf5ff;
      text-align: center;
      font-size: 12px;
      color: #7c3aed;
      font-weight: 700;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .container { border: none; box-shadow: none; max-width: 100%; border-radius: 0; }
      .action-bar { display: none !important; }
      .header { background: #7c3aed !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="header-badge">🎁 ${safeBadge}</span>
      <h1>${safeTitle}</h1>
      ${safeDescription ? `<p>${safeDescription}</p>` : ''}
    </div>

    <div class="action-bar">
      <span>Portal Comunidade Mudar Curso · Material Oficial</span>
      <button class="btn-print" onclick="window.print()">
        🖨️ Imprimir / Salvar em PDF
      </button>
    </div>

    <div class="content-body">
      ${renderedContent}
    </div>

    <div class="footer">
      ✨ Conteúdo gerado com IA Avançada · Método Conectinove 360 · Domine seus estudos!
    </div>
  </div>
</body>
</html>`
}

export function downloadBonusHtml(bonus: CourseBonusItem): void {
  const html = generateBonusStandaloneHtml(bonus)
  const safeFilename = (bonus.title || 'material-bonus')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 50)

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeFilename}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
