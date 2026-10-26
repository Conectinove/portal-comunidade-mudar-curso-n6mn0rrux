// src/lib/magicImageSvgEngine.ts
/**
 * Motor de geração de imagens didáticas e ilustrações em SVG paramétrico com identidade violeta.
 * Tipos suportados:
 * - 'cover': Capa de módulo/aula estilizada com gradiente, badges e tipografia imersiva
 * - 'diagram': Diagrama conceitual de blocos (Etapas / Fluxo do Método Conectinove)
 * - 'illustration': Ilustração de conceito com formas geométricas harmônicas e ícones
 * - 'banner': Faixa panorâmica com destaques e chamada visual
 */

export interface SvgImageOptions {
  title: string
  subtitle?: string
  style: 'cover' | 'diagram' | 'illustration' | 'banner'
  badge?: string
  themeKeyword?: string
}

function escapeXml(unsafe: string): string {
  return (unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function generateMagicSvgImage(options: SvgImageOptions): string {
  const title = escapeXml(options.title || 'Lição Interativa')
  const subtitle = escapeXml(options.subtitle || 'Formação Prática MudarCurso')
  const badge = escapeXml(options.badge || 'Módulo Oficial')

  const width = 1200
  const height = options.style === 'banner' ? 420 : 675

  if (options.style === 'banner') {
    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
  <defs>
    <linearGradient id="bannerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4c1d95" />
      <stop offset="50%" stop-color="#7c3aed" />
      <stop offset="100%" stop-color="#c026d3" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#ec4899" />
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-opacity="0.35" />
    </filter>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#bannerGrad)" rx="24" />

  <!-- Efeitos de grade e ondas decorativas -->
  <g opacity="0.12" stroke="#ffffff" stroke-width="1.5">
    <line x1="0" y1="70" x2="${width}" y2="70" />
    <line x1="0" y1="140" x2="${width}" y2="140" />
    <line x1="0" y1="210" x2="${width}" y2="210" />
    <line x1="0" y1="280" x2="${width}" y2="280" />
    <line x1="0" y1="350" x2="${width}" y2="350" />
    <circle cx="1050" cy="210" r="160" stroke="#ffffff" stroke-width="2" fill="none" />
    <circle cx="1050" cy="210" r="110" stroke="#ffffff" stroke-width="1" fill="none" />
    <circle cx="1050" cy="210" r="60" stroke="#ffffff" stroke-width="1.5" fill="none" />
  </g>

  <!-- Badge Superior -->
  <rect x="70" y="70" width="220" height="38" rx="19" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5" />
  <text x="180" y="94" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="1">
    ★ ${badge.toUpperCase()}
  </text>

  <!-- Título do Banner -->
  <text x="70" y="190" font-family="system-ui, -apple-system, sans-serif" font-size="44" font-weight="900" fill="#ffffff" filter="url(#shadow)">
    ${title}
  </text>

  <!-- Subtítulo -->
  <text x="70" y="245" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="500" fill="#e9d5ff" opacity="0.95">
    ${subtitle}
  </text>

  <!-- Selo MudarCurso -->
  <g transform="translate(970, 140)">
    <rect width="160" height="140" rx="20" fill="#ffffff" fill-opacity="0.15" stroke="#ffffff" stroke-opacity="0.4" stroke-width="2" />
    <text x="80" y="65" font-size="38" text-anchor="middle">🚀</text>
    <text x="80" y="105" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#ffffff" text-anchor="middle">
      MUDARCURSO
    </text>
  </g>
</svg>
    `.trim()
  }

  if (options.style === 'diagram') {
    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e1b4b" />
      <stop offset="60%" stop-color="#2e1065" />
      <stop offset="100%" stop-color="#3b0764" />
    </linearGradient>
    <linearGradient id="step1Grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366f1" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
    <linearGradient id="step2Grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#8b5cf6" />
      <stop offset="100%" stop-color="#ec4899" />
    </linearGradient>
    <linearGradient id="step3Grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#bgGrad)" rx="24" />

  <!-- Cabeçalho do Diagrama -->
  <text x="600" y="90" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#c084fc" text-anchor="middle" letter-spacing="2">
    DIAGRAMA DIDÁTICO · FLUXO DE APRENDIZADO
  </text>
  <text x="600" y="145" font-family="system-ui, sans-serif" font-size="36" font-weight="900" fill="#ffffff" text-anchor="middle">
    ${title}
  </text>
  <text x="600" y="185" font-family="system-ui, sans-serif" font-size="18" font-weight="500" fill="#d8b4fe" text-anchor="middle">
    ${subtitle}
  </text>

  <!-- Conectores / Setas entre blocos -->
  <path d="M 400 370 L 450 370" stroke="#a855f7" stroke-width="4" stroke-dasharray="6,6" />
  <polygon points="450,364 466,370 450,376" fill="#a855f7" />

  <path d="M 750 370 L 800 370" stroke="#ec4899" stroke-width="4" stroke-dasharray="6,6" />
  <polygon points="800,364 816,370 800,376" fill="#ec4899" />

  <!-- Bloco 1: Técnica -->
  <g transform="translate(130, 260)">
    <rect width="270" height="230" rx="20" fill="url(#step1Grad)" opacity="0.9" stroke="#c7d2fe" stroke-width="2" />
    <circle cx="135" cy="50" r="30" fill="#ffffff" fill-opacity="0.2" />
    <text x="135" y="60" font-size="28" text-anchor="middle">💻</text>
    <text x="135" y="115" font-family="system-ui, sans-serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle">
      1. TÉCNICA
    </text>
    <text x="135" y="145" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#e0e7ff" text-anchor="middle">
      Fundamentos & Protocolos
    </text>
    <rect x="35" y="170" width="200" height="32" rx="16" fill="#ffffff" fill-opacity="0.2" />
    <text x="135" y="191" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">
      Execução sem atalhos
    </text>
  </g>

  <!-- Bloco 2: Mercado -->
  <g transform="translate(480, 260)">
    <rect width="270" height="230" rx="20" fill="url(#step2Grad)" opacity="0.9" stroke="#fbcfe8" stroke-width="2" />
    <circle cx="135" cy="50" r="30" fill="#ffffff" fill-opacity="0.2" />
    <text x="135" y="60" font-size="28" text-anchor="middle">💼</text>
    <text x="135" y="115" font-family="system-ui, sans-serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle">
      2. MERCADO
    </text>
    <text x="135" y="145" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#fdf2f8" text-anchor="middle">
      Aplicação & Oportunidade
    </text>
    <rect x="35" y="170" width="200" height="32" rx="16" fill="#ffffff" fill-opacity="0.2" />
    <text x="135" y="191" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">
      Demanda real de trabalho
    </text>
  </g>

  <!-- Bloco 3: Portfólio -->
  <g transform="translate(830, 260)">
    <rect width="270" height="230" rx="20" fill="url(#step3Grad)" opacity="0.9" stroke="#fef3c7" stroke-width="2" />
    <circle cx="135" cy="50" r="30" fill="#ffffff" fill-opacity="0.2" />
    <text x="135" y="60" font-size="28" text-anchor="middle">🏆</text>
    <text x="135" y="115" font-family="system-ui, sans-serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle">
      3. PORTFÓLIO
    </text>
    <text x="135" y="145" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#fffbeb" text-anchor="middle">
      Artefato & Comprovação
    </text>
    <rect x="35" y="170" width="200" height="32" rx="16" fill="#ffffff" fill-opacity="0.2" />
    <text x="135" y="191" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">
      Ativo de valor auditável
    </text>
  </g>

  <!-- Rodapé -->
  <text x="600" y="580" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#a855f7" text-anchor="middle">
    Método Conectinove 360 · Comunidade MudarCurso
  </text>
</svg>
    `.trim()
  }

  if (options.style === 'illustration') {
    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
  <defs>
    <linearGradient id="illGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#581c87" />
      <stop offset="50%" stop-color="#7c3aed" />
      <stop offset="100%" stop-color="#a855f7" />
    </linearGradient>
    <linearGradient id="circleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#illGrad)" rx="24" />

  <!-- Formas geométricas de fundo -->
  <circle cx="200" cy="180" r="140" fill="#ffffff" fill-opacity="0.05" />
  <circle cx="1020" cy="480" r="180" fill="#ffffff" fill-opacity="0.06" />
  <rect x="850" y="80" width="240" height="240" rx="40" fill="#ffffff" fill-opacity="0.04" transform="rotate(25 970 200)" />

  <!-- Card Central Flutuante -->
  <g transform="translate(240, 110)">
    <rect width="720" height="460" rx="28" fill="#0f172a" fill-opacity="0.85" stroke="#a855f7" stroke-width="2" />
    
    <!-- Ícone no topo -->
    <circle cx="360" cy="100" r="54" fill="url(#circleGrad)" />
    <text x="360" y="115" font-size="46" text-anchor="middle">✨</text>

    <!-- Título dentro do card -->
    <text x="360" y="215" font-family="system-ui, sans-serif" font-size="34" font-weight="900" fill="#ffffff" text-anchor="middle">
      ${title}
    </text>

    <!-- Subtítulo -->
    <text x="360" y="260" font-family="system-ui, sans-serif" font-size="18" font-weight="500" fill="#cbd5e1" text-anchor="middle">
      ${subtitle}
    </text>

    <!-- 3 Tags informativas -->
    <g transform="translate(140, 320)">
      <rect x="0" y="0" width="130" height="36" rx="18" fill="#8b5cf6" fill-opacity="0.3" stroke="#8b5cf6" stroke-width="1.5" />
      <text x="65" y="23" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">🎯 Objetivos</text>

      <rect x="155" y="0" width="130" height="36" rx="18" fill="#ec4899" fill-opacity="0.3" stroke="#ec4899" stroke-width="1.5" />
      <text x="220" y="23" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">⚡ Prática</text>

      <rect x="310" y="0" width="130" height="36" rx="18" fill="#f59e0b" fill-opacity="0.3" stroke="#f59e0b" stroke-width="1.5" />
      <text x="375" y="23" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff" text-anchor="middle">🏆 Conquista</text>
    </g>

    <text x="360" y="415" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#a855f7" text-anchor="middle">
      Laboratório Visual MudarCurso
    </text>
  </g>
</svg>
    `.trim()
  }

  // Padrão: 'cover' (Capa da Lição)
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
  <defs>
    <linearGradient id="coverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4c1d95" />
      <stop offset="45%" stop-color="#6b21a8" />
      <stop offset="85%" stop-color="#831843" />
      <stop offset="100%" stop-color="#1e1b4b" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
    <filter id="textGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#coverGrad)" rx="24" />

  <!-- Ondas decorativas de fundo -->
  <path d="M 0 520 Q 300 450, 600 520 T 1200 490 L 1200 675 L 0 675 Z" fill="#000000" fill-opacity="0.25" />
  <circle cx="1060" cy="180" r="140" fill="#ffffff" fill-opacity="0.04" />
  <circle cx="1120" cy="300" r="90" fill="#ffffff" fill-opacity="0.05" />

  <!-- Badge Oficial -->
  <g transform="translate(80, 80)">
    <rect width="210" height="42" rx="21" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-opacity="0.3" stroke-width="1.5" />
    <circle cx="24" cy="21" r="7" fill="#22c55e" />
    <text x="120" y="27" font-family="system-ui, sans-serif" font-size="14" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">
      ${badge.toUpperCase()}
    </text>
  </g>

  <!-- Título Master -->
  <text x="80" y="260" font-family="system-ui, sans-serif" font-size="52" font-weight="900" fill="#ffffff" letter-spacing="-1">
    ${title}
  </text>

  <!-- Linha divisória com gradiente -->
  <rect x="80" y="300" width="340" height="6" rx="3" fill="url(#accentGrad)" />

  <!-- Subtítulo / Descrição Pedagógica -->
  <text x="80" y="360" font-family="system-ui, sans-serif" font-size="24" font-weight="500" fill="#f3e8ff">
    ${subtitle}
  </text>

  <!-- Rodapé com Metadados da Aula -->
  <g transform="translate(80, 520)">
    <rect width="180" height="48" rx="16" fill="#000000" fill-opacity="0.3" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1" />
    <text x="90" y="30" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle">
      ⏱️ Aula Prática
    </text>

    <rect x="200" y="0" width="180" height="48" rx="16" fill="#000000" fill-opacity="0.3" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1" />
    <text x="290" y="30" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle">
      📝 Exercícios
    </text>

    <rect x="400" y="0" width="200" height="48" rx="16" fill="#000000" fill-opacity="0.3" stroke="#ffffff" stroke-opacity="0.2" stroke-width="1" />
    <text x="500" y="30" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#ffffff" text-anchor="middle">
      🏆 Certificação
    </text>
  </g>

  <!-- Marca MudarCurso -->
  <text x="1120" y="620" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#c084fc" text-anchor="end" letter-spacing="1">
    PORTAL MUDARCURSO
  </text>
</svg>
  `.trim()
}

export function svgToDataUrl(svgString: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`
}
