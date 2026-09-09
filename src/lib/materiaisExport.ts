import type { StudyMaterialRecord } from '@/types/community'
import { fileUrl } from '@/services/community'
import {
  CONECTINOVE_LOGIN_URL,
  DEFAULT_CONECTINOVE_LOGIN,
  DEFAULT_CONECTINOVE_SENHA,
} from '@/lib/conectinoveLogin'

export interface GenerateHtmlOptions {
  materials: StudyMaterialRecord[]
  origin?: string
  exportedAt?: Date
}

function escapeHtml(str: string | undefined | null): string {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function generateMateriaisHtml({
  materials,
  origin = typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com.br',
  exportedAt = new Date(),
}: GenerateHtmlOptions): string {
  const formattedDate = exportedAt.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  // Categorizar por trilha
  const tracks = [
    'Todas as Trilhas',
    'Português',
    'Matemática',
    'Redação',
    'Informática',
    'Metodologia & Rotina',
    'Geral',
  ]

  const materialsJson = JSON.stringify(
    materials.map((m) => {
      let downloadUrl = ''
      if (m.file) {
        downloadUrl = fileUrl(m, m.file)
      } else if (m.external_url) {
        downloadUrl = m.external_url
      } else {
        downloadUrl = '#'
      }
      return {
        id: m.id,
        title: m.title,
        description: m.description || '',
        track: m.track,
        type: m.type,
        file_size_formatted: m.file_size_formatted || 'PDF',
        downloads_count: m.downloads_count || 0,
        downloadUrl,
      }
    }),
  )

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Materiais de Apoio & Resumos · Comunidade MudarCurso</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    :root {
      --font-family: 'Nunito', system-ui, -apple-system, sans-serif;
      --bg-gradient: linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #ec4899 100%);
      --surface-bg: #ffffff;
      --text-main: #0f172a;
      --text-muted: #64748b;
      --border-color: #f1e8fd;
      --primary: #7c3aed;
      --primary-hover: #6d28d9;
      --pink: #ec4899;
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --surface-bg: #111827;
        --text-main: #f8fafc;
        --text-muted: #94a3b8;
        --border-color: #374151;
      }
      body {
        background-color: #0b0f19;
        color: #f8fafc;
      }
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--font-family);
      background-color: #f8fafc;
      color: var(--text-main);
      line-height: 1.5;
      padding: 24px 16px 48px;
    }

    .container {
      max-width: 1140px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* Header */
    .header {
      background: var(--surface-bg);
      border: 1px solid var(--border-color);
      border-radius: 24px;
      padding: 24px 28px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 4px 20px rgba(124, 58, 237, 0.05);
    }

    .header-eyebrow {
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--primary);
    }

    .header-title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .header-title {
      font-size: 26px;
      font-weight: 900;
      color: var(--text-main);
      line-height: 1.2;
    }

    .header-desc {
      font-size: 14px;
      color: var(--text-muted);
      max-width: 760px;
    }

    .badge-count {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #f5f3ff;
      color: #6d28d9;
      font-size: 12px;
      font-weight: 800;
      padding: 6px 14px;
      border-radius: 9999px;
      border: 1px solid #ddd6fe;
    }

    /* Banner Conectinove */
    .banner-conectinove {
      background: linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #db2777 100%);
      color: #ffffff;
      border-radius: 24px;
      padding: 28px;
      box-shadow: 0 10px 25px -5px rgba(147, 51, 234, 0.3);
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .banner-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }

    .banner-content {
      max-width: 680px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .banner-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }

    .banner-tag {
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 3px 10px;
      border-radius: 9999px;
      backdrop-filter: blur(4px);
    }

    .banner-title {
      font-size: 22px;
      font-weight: 900;
      color: #ffffff;
      line-height: 1.2;
    }

    .banner-text {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.92);
      line-height: 1.5;
    }

    .banner-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 800;
      padding: 10px 20px;
      border-radius: 9999px;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.2s ease;
      border: none;
    }

    .btn-white {
      background: #ffffff;
      color: #6d28d9;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
    .btn-white:hover {
      background: #f8fafc;
      transform: translateY(-1px);
    }

    .btn-outline-white {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.35);
      backdrop-filter: blur(4px);
    }
    .btn-outline-white:hover {
      background: rgba(255, 255, 255, 0.22);
    }

    .credentials-box {
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 16px;
      padding: 14px 18px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
    }

    .credentials-info {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      align-items: center;
    }

    .credential-item strong {
      color: #fde047;
      margin-left: 4px;
    }

    /* Filter Surface */
    .filter-surface {
      background: var(--surface-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
    }

    .search-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
    }

    .search-input-wrapper {
      flex: 1;
      min-width: 240px;
      position: relative;
    }

    .search-input {
      width: 100%;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      padding: 10px 14px 10px 36px;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: var(--text-main);
      outline: none;
      transition: border-color 0.2s;
    }
    .search-input:focus {
      border-color: var(--primary);
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: 14px;
    }

    .type-filter-group {
      display: flex;
      background: #f1f5f9;
      padding: 4px;
      border-radius: 12px;
      gap: 4px;
    }

    .type-btn {
      font-family: inherit;
      font-size: 12px;
      font-weight: 800;
      padding: 6px 12px;
      border-radius: 8px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
      transition: all 0.2s;
    }

    .type-btn.active {
      background: #ffffff;
      color: var(--primary);
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }

    /* Track pills */
    .tracks-row {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 4px;
      scrollbar-width: thin;
    }

    .track-pill {
      font-family: inherit;
      font-size: 12px;
      font-weight: 800;
      padding: 6px 14px;
      border-radius: 9999px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: var(--text-main);
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s;
    }

    .track-pill.active {
      background: linear-gradient(135deg, #7c3aed 0%, #ec4899 100%);
      color: #ffffff;
      border-color: #7c3aed;
      box-shadow: 0 2px 8px rgba(124, 58, 237, 0.25);
    }

    /* Grid de materiais */
    .materials-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
    }

    .material-card {
      background: var(--surface-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
      transition: all 0.2s ease;
      position: relative;
    }

    .material-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(124, 58, 237, 0.08);
      border-color: #ddd6fe;
    }

    .card-top {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .card-badges {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .badge-track {
      font-size: 11px;
      font-weight: 900;
      padding: 3px 10px;
      border-radius: 9999px;
      background: #ede9fe;
      color: #6d28d9;
    }

    .badge-type {
      font-size: 11px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 9999px;
      background: #f1f5f9;
      color: #475569;
    }

    .card-title {
      font-size: 15px;
      font-weight: 900;
      color: var(--text-main);
      line-height: 1.35;
    }

    .card-desc {
      font-size: 12px;
      color: var(--text-muted);
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-footer {
      border-top: 1px solid var(--border-color);
      padding-top: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .card-meta {
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
    }

    .btn-download {
      background: linear-gradient(135deg, #7c3aed 0%, #ec4899 100%);
      color: #ffffff;
      font-size: 12px;
      font-weight: 800;
      padding: 7px 16px;
      border-radius: 9999px;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: opacity 0.2s;
    }
    .btn-download:hover {
      opacity: 0.92;
    }

    /* Track styles */
    .track-portugues { background: linear-gradient(135deg, rgba(124, 58, 237, 0.05), rgba(99, 102, 241, 0.05)); }
    .track-matematica { background: linear-gradient(135deg, rgba(236, 72, 153, 0.05), rgba(244, 63, 94, 0.05)); }
    .track-redacao { background: linear-gradient(135deg, rgba(245, 158, 11, 0.05), rgba(249, 115, 22, 0.05)); }
    .track-informatica { background: linear-gradient(135deg, rgba(6, 182, 212, 0.05), rgba(59, 130, 246, 0.05)); }
    .track-metodologia { background: linear-gradient(135deg, rgba(16, 185, 129, 0.05), rgba(20, 184, 166, 0.05)); }
    .track-geral { background: linear-gradient(135deg, rgba(168, 85, 247, 0.05), rgba(236, 72, 153, 0.05)); }

    /* Footer */
    .footer {
      text-align: center;
      font-size: 12px;
      color: var(--text-muted);
      padding: 24px 0 12px;
      border-top: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .footer a {
      color: var(--primary);
      text-decoration: none;
      font-weight: 700;
    }
    .footer a:hover {
      text-decoration: underline;
    }

    .empty-state {
      text-align: center;
      padding: 48px 24px;
      background: var(--surface-bg);
      border-radius: 20px;
      border: 1px dashed var(--border-color);
      grid-column: 1 / -1;
    }
    .empty-state h3 {
      font-size: 16px;
      font-weight: 900;
      margin-bottom: 6px;
    }
    .empty-state p {
      font-size: 13px;
      color: var(--text-muted);
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <header class="header">
      <div class="header-eyebrow">PLANNER 360 · MATERIAIS DE APOIO</div>
      <div class="header-title-row">
        <div>
          <h1 class="header-title">Materiais para Download & Resumos</h1>
          <p class="header-desc">
            Acesse PDFs imprimíveis, mapas conceituais, compêndios de fórmulas e resumos estratégicos organizados por cada trilha da Sala de Aula.
          </p>
        </div>
        <div class="badge-count">
          <span>✨</span>
          <span id="materialsCountDisplay">${materials.length} materiais disponíveis</span>
        </div>
      </div>
    </header>

    <!-- Banner Método Conectinove -->
    <section class="banner-conectinove">
      <div class="banner-top">
        <div class="banner-content">
          <div class="banner-tags">
            <span class="banner-tag">MÉTODO CONECTINOVE</span>
            <span class="banner-tag">🔒 ÁREA DE ALUNOS & EAD</span>
          </div>
          <h2 class="banner-title">Acesso Integrado ao Método Conectinove</h2>
          <p class="banner-text">
            Abra o ambiente de estudos oficial da Conectinove, acesse com seu login e senha e navegue pelos seus conteúdos didáticos.
          </p>
        </div>
        <div class="banner-actions">
          <a href="${escapeHtml(CONECTINOVE_LOGIN_URL)}" target="_blank" rel="noopener noreferrer" class="btn btn-white" id="btnConectinove">
            🎓 Acessar Portal EAD
          </a>
          <button type="button" class="btn btn-outline-white" onclick="copiarCredenciais()">
            🔑 Copiar Senha (${DEFAULT_CONECTINOVE_SENHA})
          </button>
        </div>
      </div>
      <div class="credentials-box">
        <div class="credentials-info">
          <span class="credential-item">👤 Usuário padrão: <strong>${DEFAULT_CONECTINOVE_LOGIN}</strong></span>
          <span class="credential-item">🔑 Senha padrão: <strong>${DEFAULT_CONECTINOVE_SENHA}</strong></span>
        </div>
        <span style="opacity: 0.85;">Dica: a senha é copiada automaticamente ao clicar no botão.</span>
      </div>
    </section>

    <!-- Filtros de Busca e Trilha -->
    <section class="filter-surface">
      <div class="search-row">
        <div class="search-input-wrapper">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            id="searchInput"
            class="search-input"
            placeholder="Buscar material por título, tema ou palavra-chave…"
            oninput="filtrarMateriais()"
          />
        </div>
        <div class="type-filter-group">
          <button type="button" class="type-btn active" data-type="todos" onclick="selecionarTipo('todos')">Todos</button>
          <button type="button" class="type-btn" data-type="PDF" onclick="selecionarTipo('PDF')">📄 PDFs</button>
          <button type="button" class="type-btn" data-type="Resumo" onclick="selecionarTipo('Resumo')">💡 Resumos</button>
        </div>
      </div>

      <div class="tracks-row">
        <button type="button" class="track-pill active" data-track="todas" onclick="selecionarTrilha('todas')">
          🌟 Todas as Trilhas
        </button>
        <button type="button" class="track-pill" data-track="Português" onclick="selecionarTrilha('Português')">
          📚 Português
        </button>
        <button type="button" class="track-pill" data-track="Matemática" onclick="selecionarTrilha('Matemática')">
          📐 Matemática
        </button>
        <button type="button" class="track-pill" data-track="Redação" onclick="selecionarTrilha('Redação')">
          ✍️ Redação
        </button>
        <button type="button" class="track-pill" data-track="Informática" onclick="selecionarTrilha('Informática')">
          💻 Informática
        </button>
        <button type="button" class="track-pill" data-track="Metodologia & Rotina" onclick="selecionarTrilha('Metodologia & Rotina')">
          🎯 Metodologia & Rotina
        </button>
        <button type="button" class="track-pill" data-track="Geral" onclick="selecionarTrilha('Geral')">
          🧭 Geral
        </button>
      </div>
    </section>

    <!-- Grid de Materiais -->
    <main class="materials-grid" id="materialsGrid">
      ${materials
        .map((m) => {
          let trackClass = 'track-geral'
          if (m.track === 'Português') trackClass = 'track-portugues'
          else if (m.track === 'Matemática') trackClass = 'track-matematica'
          else if (m.track === 'Redação') trackClass = 'track-redacao'
          else if (m.track === 'Informática') trackClass = 'track-informatica'
          else if (m.track === 'Metodologia & Rotina') trackClass = 'track-metodologia'

          let downloadUrl = '#'
          if (m.file) {
            downloadUrl = fileUrl(m, m.file)
          } else if (m.external_url) {
            downloadUrl = m.external_url
          }

          return `
      <article class="material-card ${trackClass}" data-track="${escapeHtml(m.track)}" data-type="${escapeHtml(m.type)}" data-title="${escapeHtml(m.title.toLowerCase())}" data-desc="${escapeHtml((m.description || '').toLowerCase())}">
        <div class="card-top">
          <div class="card-badges">
            <span class="badge-track">${escapeHtml(m.track)}</span>
            <span class="badge-type">${m.type === 'PDF' ? '📄 PDF' : '💡 Resumo'}</span>
          </div>
          <h3 class="card-title">${escapeHtml(m.title)}</h3>
          ${m.description ? `<p class="card-desc">${escapeHtml(m.description)}</p>` : ''}
        </div>
        <div class="card-footer">
          <div class="card-meta">
            <span>${escapeHtml(m.file_size_formatted || '1.8 MB')}</span>
            <span>·</span>
            <span>${m.downloads_count || 0} downloads</span>
          </div>
          <a href="${escapeHtml(downloadUrl)}" target="_blank" rel="noopener noreferrer" class="btn-download">
            ⬇️ Baixar
          </a>
        </div>
      </article>`
        })
        .join('')}
    </main>

    <!-- Rodapé -->
    <footer class="footer">
      <div>
        <strong>Comunidade MudarCurso</strong> · Exportado em ${formattedDate}
      </div>
      <div>
        <a href="${escapeHtml(origin)}/comunidade/materiais" target="_blank" rel="noopener noreferrer">
          Acessar página completa na Comunidade MudarCurso
        </a>
      </div>
    </footer>
  </div>

  <script>
    const allMaterials = ${materialsJson};
    let currentTrack = 'todas';
    let currentType = 'todos';

    function filtrarMateriais() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const cards = document.querySelectorAll('.material-card');
      let visibleCount = 0;

      cards.forEach(card => {
        const track = card.getAttribute('data-track');
        const type = card.getAttribute('data-type');
        const title = card.getAttribute('data-title');
        const desc = card.getAttribute('data-desc');

        const matchTrack = currentTrack === 'todas' || track === currentTrack;
        const matchType = currentType === 'todos' || type === currentType;
        const matchQuery = !q || title.includes(q) || desc.includes(q);

        if (matchTrack && matchType && matchQuery) {
          card.style.display = 'flex';
          visibleCount++;
        } else {
          card.style.display = 'none';
        }
      });

      const countDisplay = document.getElementById('materialsCountDisplay');
      if (countDisplay) {
        countDisplay.textContent = visibleCount + ' materiais exibidos';
      }
    }

    function selecionarTrilha(track) {
      currentTrack = track;
      document.querySelectorAll('.track-pill').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-track') === track);
      });
      filtrarMateriais();
    }

    function selecionarTipo(type) {
      currentType = type;
      document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-type') === type);
      });
      filtrarMateriais();
    }

    function copiarCredenciais() {
      const senha = '${DEFAULT_CONECTINOVE_SENHA}';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(senha).then(() => {
          alert('Senha (' + senha + ') copiada com sucesso para a área de transferência!');
        }).catch(() => {
          prompt('Copie a senha:', senha);
        });
      } else {
        prompt('Copie a senha:', senha);
      }
    }
  </script>
</body>
</html>`
}

export function downloadHtmlFile(content: string, filename = 'materiais-mudarcurso.html'): void {
  const blob = new Blob([content], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function generateEmbedSnippet({
  origin = typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com.br',
  path = '/comunidade/materiais?embed=1',
  width = '100%',
  height = '850px',
}: {
  origin?: string
  path?: string
  width?: string
  height?: string
} = {}): string {
  const fullUrl = `${origin.replace(/\/$/, '')}${path}`
  return `<iframe
  src="${fullUrl}"
  width="${width}"
  height="${height}"
  style="border: 0; border-radius: 16px; overflow: hidden; width: 100%; box-shadow: 0 4px 20px rgba(0,0,0,0.06);"
  title="Materiais de Apoio · Comunidade MudarCurso"
  allow="clipboard-write; fullscreen"
  loading="lazy">
</iframe>`
}
