import type { PortalGlobalConfig, PortalPrintedMaterialData } from '@/services/portalConfigService'

export interface PrintedMaterialTemplate {
  id: 'certificado' | 'flyer' | 'cartao' | 'cartaz'
  title: string
  subtitle: string
  description: string
  badge: string
}

export const PRINTED_TEMPLATES: PrintedMaterialTemplate[] = [
  {
    id: 'certificado',
    title: 'Certificado de Conclusão',
    subtitle: 'Certificação Oficial de Formação',
    description:
      'Documento solene com bordas clássicas, selo de autenticidade, carga horária e campos de assinatura.',
    badge: 'Oficial A4',
  },
  {
    id: 'flyer',
    title: 'Flyer / Panfleto da Escola',
    subtitle: 'Material Promocional & Matrículas',
    description:
      'Folder institucional moderno com destaques dos cursos, diferenciais metodológicos e QR code de contato.',
    badge: 'Divulgação A5',
  },
  {
    id: 'cartao',
    title: 'Cartão de Apresentação',
    subtitle: 'Cartão Institucional & Contato',
    description:
      'Cartão de visita com logo oficial em destaque, dados do instrutor, WhatsApp e links rápidos.',
    badge: 'Bolso / Visita',
  },
  {
    id: 'cartaz',
    title: 'Cartaz de Turma & Avisos',
    subtitle: 'Mural de Avisos & Próximas Turmas',
    description:
      'Pôster chamativo para afixação em salas presenciais com cronograma, vagas e chamada para matrícula.',
    badge: 'Mural A3/A4',
  },
]

// O material persiste em portal_config.printed_materials (parcial no banco), e o
// engine resolve os valores ausentes com fallbacks — por isso o tipo é o parcial
// do serviço (fonte única de verdade), nunca uma réplica com campos obrigatórios.
export type PrintedMaterialData = PortalPrintedMaterialData

export function generateMaterialHtml(
  templateId: PrintedMaterialTemplate['id'],
  data: PortalPrintedMaterialData,
  portalConfig: PortalGlobalConfig,
  logoUrl?: string,
): string {
  const accentColor = portalConfig.appearance?.accentColor || '#6B03ED'
  const schoolName = data.schoolName || portalConfig.identity?.portalName || 'Comunidade MudarCurso'
  const instructor = data.instructorName || 'Prof. Ronaldo Conectinove'
  const logoTag = logoUrl
    ? `<img src="${logoUrl}" alt="${schoolName}" style="max-height: 64px; max-width: 220px; object-fit: contain;" />`
    : `<div style="font-size: 24px; font-weight: 900; letter-spacing: -0.5px; color: ${accentColor}; font-family: 'Poppins', sans-serif;">${schoolName.toUpperCase()}</div>`

  const baseStyles = `
    @page {
      size: A4;
      margin: 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      margin: 0;
      padding: 24px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1e1b4b;
      background: #ffffff;
      line-height: 1.5;
    }
    @media print {
      body {
        padding: 0;
        background: #ffffff;
      }
      .no-print {
        display: none !important;
      }
    }
  `

  if (templateId === 'certificado') {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Certificado - ${data.studentName || 'Aluno'}</title>
  <style>
    ${baseStyles}
    .cert-frame {
      border: 8px double ${accentColor};
      padding: 36px 48px;
      position: relative;
      background: linear-gradient(145deg, #ffffff 0%, #faf8ff 100%);
      border-radius: 12px;
      min-height: 640px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
    }
    .cert-corner {
      position: absolute;
      width: 40px;
      height: 40px;
      border: 3px solid ${accentColor};
    }
    .tl { top: 12px; left: 12px; border-right: none; border-bottom: none; }
    .tr { top: 12px; right: 12px; border-left: none; border-bottom: none; }
    .bl { bottom: 12px; left: 12px; border-right: none; border-top: none; }
    .br { bottom: 12px; right: 12px; border-left: none; border-top: none; }
    .header-logo {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 20px;
    }
    .cert-title {
      font-size: 36px;
      font-weight: 900;
      letter-spacing: 4px;
      text-transform: uppercase;
      color: ${accentColor};
      margin: 10px 0 6px;
    }
    .cert-subtitle {
      font-size: 14px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #64748b;
      margin-bottom: 30px;
    }
    .cert-body {
      font-size: 16px;
      line-height: 1.8;
      color: #334155;
      max-width: 720px;
      margin: 0 auto 30px;
    }
    .student-name {
      font-size: 30px;
      font-weight: 800;
      color: #0f172a;
      display: block;
      margin: 12px 0;
      border-bottom: 2px solid ${accentColor};
      padding-bottom: 4px;
    }
    .signatures {
      display: flex;
      justify-content: space-around;
      margin-top: 40px;
      padding-top: 20px;
    }
    .sign-box {
      width: 240px;
      text-align: center;
    }
    .sign-line {
      border-top: 1.5px solid #64748b;
      margin-bottom: 8px;
    }
    .sign-role {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #64748b;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="cert-frame">
    <div class="cert-corner tl"></div>
    <div class="cert-corner tr"></div>
    <div class="cert-corner bl"></div>
    <div class="cert-corner br"></div>

    <div>
      <div class="header-logo">${logoTag}</div>
      <div class="cert-title">Certificado</div>
      <div class="cert-subtitle">De Conclusão e Mérito Acadêmico</div>

      <div class="cert-body">
        Certificamos com distinção que
        <span class="student-name">${data.studentName || 'Nome do Estudante'}</span>
        concluiu com êxito os estudos e práticas aplicadas referentes ao programa
        <strong style="color: ${accentColor}; font-size: 18px;">${data.courseTitle || 'Formação Planner 360 & Capacitação Profissional'}</strong>,
        com carga horária de <strong>${data.workloadHours || 60} horas</strong> de imersão técnica,
        cumprindo integralmente todos os requisitos pedagógicos exigidos.
      </div>
    </div>

    <div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
        ${data.cityState || 'Ji-Paraná - RO'}, emitido em ${data.date || new Date().toLocaleDateString('pt-BR')}.
      </p>

      <div class="signatures">
        <div class="sign-box">
          <div class="sign-line"></div>
          <strong>${instructor}</strong>
          <div class="sign-role">Coordenação Pedagógica</div>
        </div>
        <div class="sign-box">
          <div class="sign-line"></div>
          <strong>${schoolName}</strong>
          <div class="sign-role">Direção Geral</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`
  }

  if (templateId === 'flyer') {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Panfleto Promocional - ${schoolName}</title>
  <style>
    ${baseStyles}
    .flyer {
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 10px 25px rgba(0,0,0,0.08);
      border: 1px solid #e2e8f0;
      max-width: 650px;
      margin: 0 auto;
    }
    .flyer-hero {
      background: linear-gradient(135deg, ${accentColor} 0%, #4f46e5 100%);
      color: #ffffff;
      padding: 40px 32px;
      text-align: center;
    }
    .flyer-badge {
      display: inline-block;
      background: rgba(255,255,255,0.2);
      backdrop-filter: blur(8px);
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .flyer-title {
      font-size: 32px;
      font-weight: 900;
      line-height: 1.2;
      margin: 0 0 12px;
    }
    .flyer-subtitle {
      font-size: 15px;
      opacity: 0.9;
      margin: 0;
    }
    .flyer-body {
      padding: 32px;
      background: #ffffff;
    }
    .benefit-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin: 24px 0;
    }
    .benefit-card {
      padding: 16px;
      border-radius: 12px;
      background: #f8fafc;
      border-left: 4px solid ${accentColor};
    }
    .benefit-title {
      font-weight: 800;
      font-size: 14px;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .benefit-desc {
      font-size: 12px;
      color: #64748b;
    }
    .flyer-cta {
      background: #f1f5f9;
      padding: 24px;
      border-radius: 16px;
      text-align: center;
      margin-top: 20px;
    }
    .cta-btn {
      display: inline-block;
      background: ${accentColor};
      color: #ffffff;
      padding: 12px 28px;
      border-radius: 12px;
      font-weight: 800;
      font-size: 14px;
      text-decoration: none;
      margin-top: 12px;
    }
    .footer-contacts {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #64748b;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
    }
  </style>
</head>
<body>
  <div class="flyer">
    <div class="flyer-hero">
      <div class="flyer-badge">Matrículas Abertas</div>
      <div style="margin-bottom: 12px;">${logoTag}</div>
      <h1 class="flyer-title">${data.courseTitle || 'Transforme Seu Futuro Profissional'}</h1>
      <p class="flyer-subtitle">${portalConfig.identity?.tagline || 'Descubra maneiras criativas de gerar renda e alavancar sua carreira.'}</p>
    </div>

    <div class="flyer-body">
      <p style="font-size: 14px; color: #475569; text-align: center; margin-top: 0;">
        ${data.additionalText || 'Venha aprender com metodologia 100% prática, professores atuantes no mercado e materiais oficiais que abrem portas.'}
      </p>

      <div class="benefit-grid">
        <div class="benefit-card">
          <div class="benefit-title">🚀 Aulas Práticas</div>
          <div class="benefit-desc">Exercícios reais em computadores e plataformas de ponta.</div>
        </div>
        <div class="benefit-card">
          <div class="benefit-title">🎓 Certificação Válida</div>
          <div class="benefit-desc">Certificado nacional aceito em empresas e concursos.</div>
        </div>
        <div class="benefit-card">
          <div class="benefit-title">🤝 Suporte ao Aluno</div>
          <div class="benefit-desc">Acompanhamento direto do instrutor e comunidade ativa.</div>
        </div>
        <div class="benefit-card">
          <div class="benefit-title">💼 Foco em Renda</div>
          <div class="benefit-desc">Treinamento orientado a contratação e oportunidades.</div>
        </div>
      </div>

      <div class="flyer-cta">
        <div style="font-weight: 800; font-size: 16px; color: #0f172a;">Garanta sua vaga na próxima turma!</div>
        <div style="font-size: 13px; color: #64748b; margin-top: 4px;">Início: ${data.date || 'Próxima Segunda-feira'} · Vagas limitadas por turma.</div>
        <div class="cta-btn">INSCREVA-SE JÁ</div>
      </div>

      <div class="footer-contacts">
        <div><strong>WhatsApp:</strong> ${data.contactPhone || portalConfig.identity?.contactPhone || '(11) 98765-4321'}</div>
        <div><strong>E-mail:</strong> ${data.contactEmail || portalConfig.identity?.contactEmail || 'oi@mudarcurso.com.br'}</div>
        <div><strong>Local:</strong> ${data.cityState || 'Ji-Paraná - RO'}</div>
      </div>
    </div>
  </div>
</body>
</html>`
  }

  if (templateId === 'cartao') {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Cartão de Apresentação - ${instructor}</title>
  <style>
    ${baseStyles}
    .card-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 32px;
      padding-top: 40px;
    }
    .business-card {
      width: 480px;
      height: 270px;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.1);
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .card-front {
      background: linear-gradient(135deg, #0F0B1F 0%, #1a103c 100%);
      color: #ffffff;
      border: 1px solid rgba(255,255,255,0.1);
    }
    .card-back {
      background: #ffffff;
      color: #0f172a;
      border: 2px solid ${accentColor};
    }
    .card-accent-bar {
      position: absolute;
      top: 0;
      left: 0;
      width: 6px;
      height: 100%;
      background: ${accentColor};
    }
    .card-person {
      font-size: 20px;
      font-weight: 800;
      margin: 0;
      color: #ffffff;
    }
    .card-role {
      font-size: 11px;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #a78bfa;
      font-weight: 700;
      margin-top: 4px;
    }
    .card-info {
      font-size: 12px;
      color: #cbd5e1;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
  </style>
</head>
<body>
  <div class="card-wrap">
    <!-- Frente -->
    <div class="business-card card-front">
      <div class="card-accent-bar"></div>
      <div style="display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <h2 class="card-person">${instructor}</h2>
          <div class="card-role">Instrutor & Especialista de Ensino</div>
        </div>
        <div style="transform: scale(0.85); transform-origin: top right;">
          ${logoTag}
        </div>
      </div>

      <div class="card-info">
        <div>📱 <strong>WhatsApp:</strong> ${data.contactPhone || portalConfig.identity?.contactPhone || '(69) 99268-0811'}</div>
        <div>✉️ <strong>E-mail:</strong> ${data.contactEmail || portalConfig.identity?.contactEmail || 'oi@mudarcurso.com.br'}</div>
        <div>🌐 <strong>Portal:</strong> ${portalConfig.identity?.portalName || 'mudarcurso.com.br'}</div>
      </div>
    </div>

    <!-- Verso -->
    <div class="business-card card-back">
      <div style="text-align: center; margin: auto 0;">
        <div style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: ${accentColor};">
          ${schoolName}
        </div>
        <h3 style="font-size: 18px; font-weight: 900; margin: 8px 0; color: #0f172a;">
          ${data.courseTitle || 'Formações Profissionais & Método 360'}
        </h3>
        <p style="font-size: 12px; color: #64748b; max-width: 380px; margin: 0 auto;">
          ${portalConfig.identity?.tagline || 'Cursos práticos com certificado oficial, turmas presenciais e comunidade online.'}
        </p>
      </div>

      <div style="font-size: 11px; text-align: center; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 8px;">
        ${data.cityState || 'Ji-Paraná - RO'} · Agende uma aula experimental gratuita
      </div>
    </div>
  </div>
</body>
</html>`
  }

  // templateId === 'cartaz'
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Cartaz de Turma - ${schoolName}</title>
  <style>
    ${baseStyles}
    .poster {
      border: 4px solid ${accentColor};
      border-radius: 24px;
      padding: 40px;
      background: #ffffff;
      min-height: 800px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
    }
    .poster-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #f1f5f9;
      padding-bottom: 24px;
    }
    .poster-hero {
      text-align: center;
      margin: 40px 0;
    }
    .poster-tag {
      display: inline-block;
      background: ${accentColor};
      color: #ffffff;
      padding: 6px 18px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 14px;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 16px;
    }
    .poster-title {
      font-size: 42px;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.15;
      margin: 0 0 16px;
    }
    .poster-highlight {
      font-size: 20px;
      color: ${accentColor};
      font-weight: 700;
    }
    .info-boxes {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin: 32px 0;
    }
    .info-box {
      border: 2px solid #e2e8f0;
      border-radius: 16px;
      padding: 16px;
      text-align: center;
      background: #fafafa;
    }
    .info-label {
      font-size: 11px;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .info-value {
      font-size: 16px;
      font-weight: 900;
      color: #0f172a;
      margin-top: 6px;
    }
    .poster-footer {
      background: #0f172a;
      color: #ffffff;
      border-radius: 16px;
      padding: 24px 32px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  </style>
</head>
<body>
  <div class="poster">
    <div class="poster-header">
      <div>${logoTag}</div>
      <div style="text-align: right; font-size: 13px; color: #64748b;">
        <strong>${schoolName}</strong><br/>
        ${data.cityState || 'Unidade Presencial & EAD'}
      </div>
    </div>

    <div class="poster-hero">
      <div class="poster-tag">Avisos & Próximas Turmas</div>
      <h1 class="poster-title">${data.courseTitle || 'Capacitação Profissional Completa'}</h1>
      <div class="poster-highlight">
        ${data.additionalText || 'Vagas abertas para o novo ciclo presencial. Garanta sua participação!'}
      </div>

      <div class="info-boxes">
        <div class="info-box">
          <div class="info-label">📅 Início das Aulas</div>
          <div class="info-value">${data.date || 'Segunda-feira'}</div>
        </div>
        <div class="info-box">
          <div class="info-label">👨‍🏫 Instrutor Oficial</div>
          <div class="info-value">${instructor}</div>
        </div>
        <div class="info-box">
          <div class="info-label">⏱️ Carga Horária</div>
          <div class="info-value">${data.workloadHours || 60} Horas</div>
        </div>
      </div>
    </div>

    <div class="poster-footer">
      <div>
        <div style="font-size: 16px; font-weight: 900;">Informações & Secretaria</div>
        <div style="font-size: 12px; opacity: 0.8; margin-top: 2px;">
          WhatsApp: ${data.contactPhone || portalConfig.identity?.contactPhone || '(69) 99268-0811'}
        </div>
      </div>
      <div style="font-size: 14px; font-weight: 800; background: ${accentColor}; padding: 10px 20px; border-radius: 10px;">
        VAGAS LIMITADAS
      </div>
    </div>
  </div>
</body>
</html>`
}
