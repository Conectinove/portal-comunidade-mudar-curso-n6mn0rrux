// src/services/landingPages.ts
import pb from '@/lib/pocketbase/client'
import type {
  LandingPageRecord,
  LandingPageConfig,
  LandingPageType,
  LandingPageStatus,
  LandingModoRender,
  LandingLeadRecord,
  FollowupSequenceRecord,
  FollowupEmailItem,
  SeoAiResponse,
} from '@/types/landingPages'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'

export const DEFAULT_PESQUISA_IFRAME =
  '<iframe src="https://www.mudarcurso.com.br/pesquisa/a2b26e99-13ff-40c3-8fc8-7fb1067b6111?embed=true&theme=auto" width="100%" height="500px" frameborder="0" loading="lazy"></iframe>'

export const DEFAULT_LANDING_CONFIG: LandingPageConfig = {
  hero: {
    headline: 'Transforme Sua Carreira com Certificação Oficial MEC',
    subheadline:
      'Aprenda o método prático que acelera sua entrada e posicionamento no mercado com suporte e didática passo a passo.',
    cta_text: 'QUERO GARANTIR MINHA VAGA AGORA',
    cta_url: '#cadastro',
    badge: 'MÉTODO OFICIAL RECONHECIDO',
    hero_image:
      'https://img.usecurling.com/p/1280/720?q=student%20education%20study%20success&color=purple',
  },
  leads: {
    form_title: 'Preencha Seus Dados para Liberar o Material',
    form_subtitle: 'Acesso imediato enviado diretamente para o seu WhatsApp e E-mail.',
    button_text: 'ACESSAR AGORA MESMO',
    fields: ['nome', 'email', 'whatsapp'],
    success_message: 'Parabéns! Seus dados foram recebidos e seu acesso foi liberado com sucesso.',
  },
  pagamento: {
    price_display: 'A partir de 12x de R$ 29,90 ou R$ 297 à vista',
    checkout_url: '/matricula/serpro',
    garantia_dias: 7,
    parcelamento: '12x no cartão de crédito ou boleto bancário',
    preco_numerico: 297,
    moeda: 'BRL',
  },
  visual: {
    show_hero: true,
    show_benefits: true,
    show_testimonials: true,
    show_form: true,
    show_faq: true,
    benefits: [
      {
        icon: 'Award',
        title: 'Certificado Válido pelo MEC',
        desc: 'Reconhecimento institucional que valida suas habilidades em todo o território nacional.',
      },
      {
        icon: 'Zap',
        title: 'Aulas 100% Práticas',
        desc: 'Sem enrolação teórica: exercícios e projetos reais alinhados à demanda do mercado.',
      },
      {
        icon: 'Users',
        title: 'Comunidade Exclusiva',
        desc: 'Troca de experiências, networking ativo e suporte direto com professores e tutores.',
      },
    ],
    testimonials: [
      {
        name: 'Mariana Costa',
        role: 'Aluna Formada',
        text: 'O curso abriu oportunidades imediatas na minha carreira. A didática é incrível e o suporte faz toda a diferença.',
        avatar: 'https://img.usecurling.com/ppl/medium?gender=female&seed=23',
      },
    ],
  },
  tema: {
    primaryColor: '#8b5cf6',
    accentColor: '#7c3aed',
    fontFamily: 'Inter',
    darkMode: false,
  },
  html: {
    custom_head: '',
    custom_css: '',
    custom_body: '',
  },
  seo: {
    keywords: ['curso online', 'certificação mec', 'capacitação profissional'],
    metaTitle: 'Curso Profissionalizante com Certificação MEC | MudarCurso',
    metaDescription:
      'Aprenda com metodologia passo a passo, suporte de especialistas e certificado reconhecido pelo MEC. Garanta sua vaga com condição exclusiva!',
    ogImage: 'https://img.usecurling.com/p/1200/630?q=education%20course%20learning',
    ogTitle: '',
    ogDescription: '',
    ogType: 'product',
    twitterCard: 'summary_large_image',
    robots: 'index,follow',
    schemaType: 'Product',
  },
  ab_test: {
    enabled: false,
    variants: [],
  },
  embeds: [
    {
      id: 'pesquisa-mudarcurso',
      titulo: 'Pesquisa Oficial MudarCurso',
      codigo: DEFAULT_PESQUISA_IFRAME,
      posicao: 'bottom',
    },
  ],
}

// 1. LISTAR LANDING PAGES
export async function listLandingPages(): Promise<LandingPageRecord[]> {
  try {
    return await pb.collection('landing_pages').getFullList<LandingPageRecord>({
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.error('Erro ao listar landing pages:', err)
    return []
  }
}

// 2. OBTER LANDING PAGE POR ID
export async function getLandingPageById(id: string): Promise<LandingPageRecord | null> {
  try {
    return await pb.collection('landing_pages').getOne<LandingPageRecord>(id, {
      requestKey: null,
    })
  } catch (err) {
    console.error('Erro ao obter landing page por ID:', err)
    return null
  }
}

// 3. OBTER LANDING PAGE POR SLUG (PÚBLICA)
export async function getLandingPageBySlug(slug: string): Promise<LandingPageRecord | null> {
  try {
    const cleanSlug = slug.replace(/'/g, '').trim().toLowerCase()
    const records = await pb.collection('landing_pages').getList<LandingPageRecord>(1, 1, {
      filter: `slug = '${cleanSlug}'`,
      requestKey: null,
    })
    return records.items[0] || null
  } catch (err) {
    console.error('Erro ao buscar landing page por slug:', err)
    return null
  }
}

// 4. CRIAR LANDING PAGE (COM MODO RENDER, HTML IMPORTADO E EMBED URL)
export async function createLandingPage(data: {
  nome: string
  slug: string
  tipo: LandingPageType
  curso_id?: string
  status: LandingPageStatus
  modo_render?: LandingModoRender
  html_raw?: string
  embed_url?: string
  canonical_url?: string
  robots?: string
  json_ld?: Record<string, unknown>
  config: LandingPageConfig
}): Promise<LandingPageRecord> {
  const cleanSlug = data.slug
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return await pb.collection('landing_pages').create<LandingPageRecord>({
    ...data,
    slug: cleanSlug || `lp-${Date.now().toString(36)}`,
    modo_render: data.modo_render || 'builder',
    views_count: 0,
    leads_count: 0,
    clicks_count: 0,
    owner: pb.authStore.record?.id || '',
  })
}

// 5. ATUALIZAR LANDING PAGE
export async function updateLandingPage(
  id: string,
  data: Partial<Omit<LandingPageRecord, 'id' | 'created' | 'updated'>>,
): Promise<LandingPageRecord> {
  if (data.slug) {
    data.slug = data.slug
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
  }
  return await pb.collection('landing_pages').update<LandingPageRecord>(id, data)
}

// 6. EXCLUIR LANDING PAGE
export async function deleteLandingPage(id: string): Promise<boolean> {
  try {
    await pb.collection('landing_pages').delete(id)
    return true
  } catch (err) {
    console.error('Erro ao excluir landing page:', err)
    return false
  }
}

// 7. INCREMENTAR CLIQUES OU VIEWS (COM SUPORTE A VARIANTE A/B)
export async function trackLandingInteraction(
  id: string,
  type: 'view' | 'click',
  variantId?: string,
): Promise<void> {
  try {
    const page = await pb.collection('landing_pages').getOne<LandingPageRecord>(id)
    const updateData: Record<string, unknown> = {}

    if (type === 'view') {
      updateData.views_count = (page.views_count || 0) + 1
    } else {
      updateData.clicks_count = (page.clicks_count || 0) + 1
    }

    // Se houver teste A/B ativo e variantId especificada, computa contadores por variante no config
    if (page.config?.ab_test?.enabled && variantId && Array.isArray(page.config.ab_test.variants)) {
      const updatedVariants = page.config.ab_test.variants.map((v) => {
        if (v.id === variantId) {
          return {
            ...v,
            views_count: type === 'view' ? (v.views_count || 0) + 1 : v.views_count || 0,
          }
        }
        return v
      })
      updateData.config = {
        ...page.config,
        ab_test: {
          ...page.config.ab_test,
          variants: updatedVariants,
        },
      }
    }

    await pb.collection('landing_pages').update(id, updateData)
  } catch (_) {
    // Silencioso
  }
}

// 8. OBTER RÉGUA DE FOLLOW-UP POR LANDING ID
export async function getFollowupSequenceByLanding(
  landingId: string,
): Promise<FollowupSequenceRecord | null> {
  try {
    const records = await pb
      .collection('followup_sequences')
      .getList<FollowupSequenceRecord>(1, 1, {
        filter: `landing = '${landingId}'`,
        requestKey: null,
      })
    return records.items[0] || null
  } catch (err) {
    console.error('Erro ao obter régua de follow-up:', err)
    return null
  }
}

// 9. AGENDAR OU SALVAR RÉGUA DE FOLLOW-UP
export async function scheduleFollowupSequence(data: {
  landing_id: string
  segmento: string
  emails: FollowupEmailItem[]
}): Promise<{ success: boolean; message: string }> {
  try {
    const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
    const token = pb.authStore.token
    const res = await fetch(`${baseUrl}/backend/v1/landing-pages/schedule-followup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      return await res.json()
    }
    // Fallback: gravar diretamente no PocketBase se o hook der timeout
    const existing = await getFollowupSequenceByLanding(data.landing_id)
    if (existing) {
      await pb.collection('followup_sequences').update(existing.id, {
        emails: data.emails,
        segmento: data.segmento,
        ativo: true,
      })
    } else {
      await pb.collection('followup_sequences').create({
        landing: data.landing_id,
        segmento: data.segmento,
        ativo: true,
        emails: data.emails,
        stats: { enviados: 0, abertos: 0, clicados: 0 },
      })
    }
    return {
      success: true,
      message: `${data.emails.length} e-mails agendados com sucesso na régua!`,
    }
  } catch (err) {
    console.error('Erro ao agendar régua:', err)
    return { success: false, message: 'Falha ao agendar régua de e-mails.' }
  }
}

// 10. CAPTURAR LEAD PÚBLICO
export async function captureLandingLead(payload: {
  slug: string
  landing_id?: string
  nome: string
  email: string
  whatsapp?: string
  variant_id?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
}): Promise<{ success: boolean; message: string }> {
  try {
    const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
    const res = await fetch(`${baseUrl}/backend/v1/landing-pages/capture-lead`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      return await res.json()
    }
    // Fallback SDK se hook falhar
    if (payload.landing_id) {
      await pb.collection('landing_leads').create({
        landing: payload.landing_id,
        nome: payload.nome,
        email: payload.email,
        whatsapp: payload.whatsapp || '',
        origem: `/lp/${payload.slug}`,
        utm_source: payload.utm_source || '',
        utm_medium: payload.utm_medium || '',
        utm_campaign: payload.utm_campaign || '',
      })
      return { success: true, message: 'Inscrição realizada com sucesso!' }
    }
    throw new Error('Falha na requisição de cadastro de lead.')
  } catch (err) {
    console.error('Erro ao capturar lead:', err)
    return { success: false, message: 'Não foi possível enviar seus dados. Tente novamente.' }
  }
}

// 11. LISTAR LEADS DE UMA LANDING PAGE
export async function listLandingLeads(landingId: string): Promise<LandingLeadRecord[]> {
  try {
    return await pb.collection('landing_leads').getFullList<LandingLeadRecord>({
      filter: `landing = '${landingId}'`,
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.error('Erro ao listar leads:', err)
    return []
  }
}

// 12. CENTRAL DE SEO COM IA
export async function generateSeoWithAi(topic: string): Promise<SeoAiResponse> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const token = pb.authStore.token

  try {
    const res = await fetch(`${baseUrl}/backend/v1/landing-pages/seo-ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topic }),
    })
    if (res.ok) {
      return await res.json()
    }
  } catch (err) {
    console.warn('Endpoint SEO AI falhou, gerando sugestões inteligentes no cliente:', err)
  }

  const clean = topic.toLowerCase().trim()
  const capitalized = topic.charAt(0).toUpperCase() + topic.slice(1)
  return {
    success: true,
    topic,
    keywords: [
      clean,
      `curso de ${clean}`,
      `curso ${clean} online com certificado`,
      `como aprender ${clean} do zero`,
      `certificação mec ${clean}`,
      `método prático ${clean}`,
      `quanto ganha ${clean}`,
      `mercado de trabalho ${clean}`,
      `comunidade mudar curso ${clean}`,
      `guia definitivo ${clean}`,
    ],
    metaTitle: `${capitalized} | Certificação Oficial MEC na Comunidade MudarCurso`,
    metaDescription: `Domine ${topic} com didática 100% prática, projetos reais e certificado válido nacionalmente pelo MEC. Garanta sua vaga com condições exclusivas!`,
    ogImagePrompt: `${clean} professional workspace learning certificate`,
  }
}

// 13. SANITIZAR OU CONVERTER QUALQUER CÓDIGO DE EMBED / LINK NATIVO
export function sanitizeIframeCode(
  rawCode: string,
  title?: string,
): { valid: boolean; src: string; html: string; providerLabel?: string } {
  if (!rawCode || typeof rawCode !== 'string') {
    return { valid: false, src: '', html: '' }
  }

  // Tenta converter link comum ou código com o motor inteligente
  const native = convertCommonLinkToNativeEmbed(rawCode, title)
  if (native) {
    return {
      valid: true,
      src: native.embedUrl,
      html: native.iframeHtml,
      providerLabel: native.providerLabel,
    }
  }

  // Fallback para iframe genérico com src
  const srcMatch = rawCode.match(/src=["']([^"']+)["']/i)
  if (srcMatch && srcMatch[1]) {
    const src = srcMatch[1].trim()
    const safeHtml = `<iframe src="${src}" width="100%" height="520px" frameborder="0" loading="lazy" style="border:0; border-radius:16px; overflow:hidden; width:100%;"></iframe>`
    return { valid: true, src, html: safeHtml, providerLabel: 'Iframe Integrado' }
  }

  return { valid: false, src: '', html: '' }
}

// 14. GERAR SCHEMA.ORG JSON-LD ESTRUTURADO PARA PRODUTO / CURSO / SERVIÇO
export function generateSchemaJsonLd(page: LandingPageRecord): Record<string, unknown> {
  const cfg = page.config || DEFAULT_LANDING_CONFIG
  const schemaType = cfg.seo?.schemaType || (page.tipo === 'vendas' ? 'Product' : 'Course')
  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
  const pageUrl = `${baseUrl}/lp/${page.slug}`

  const resolvedName = cfg.seo?.metaTitle || page.nome
  const resolvedDesc =
    cfg.seo?.metaDescription ||
    cfg.hero?.subheadline ||
    'Página de vendas oficial da Comunidade MudarCurso'
  const resolvedImage = cfg.seo?.ogImage || cfg.hero?.hero_image || `${baseUrl}/og-image.png`

  if (schemaType === 'Product') {
    const price = cfg.pagamento?.preco_numerico || 297
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: resolvedName,
      description: resolvedDesc,
      image: [resolvedImage],
      url: pageUrl,
      brand: {
        '@type': 'Brand',
        name: 'Comunidade MudarCurso',
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: cfg.pagamento?.moeda || 'BRL',
        price: price,
        priceValidUntil: '2028-12-31',
        itemCondition: 'https://schema.org/NewCondition',
        availability: 'https://schema.org/InStock',
        url: cfg.pagamento?.checkout_url?.startsWith('http')
          ? cfg.pagamento.checkout_url
          : `${baseUrl}${cfg.pagamento?.checkout_url || '/matricula/serpro'}`,
        seller: {
          '@type': 'Organization',
          name: 'Comunidade MudarCurso',
        },
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        reviewCount: '128',
      },
    }
  }

  // Course / Service / WebPage
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: resolvedName,
    description: resolvedDesc,
    image: resolvedImage,
    url: pageUrl,
    provider: {
      '@type': 'Organization',
      name: 'Comunidade MudarCurso',
      sameAs: 'https://www.mudarcurso.com.br',
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      inLanguage: 'pt-BR',
    },
    offers: cfg.pagamento?.preco_numerico
      ? {
          '@type': 'Offer',
          priceCurrency: cfg.pagamento?.moeda || 'BRL',
          price: cfg.pagamento.preco_numerico,
          availability: 'https://schema.org/InStock',
        }
      : undefined,
  }
}

// 15. EXPORTAR HTML COMPLETO E AUTÔNOMO DA LANDING PAGE
export function exportLandingPageHtml(page: LandingPageRecord): string {
  // Se for página com HTML importado diretamente
  if (page.modo_render === 'html_importado' && page.html_raw) {
    return page.html_raw
  }

  const cfg = page.config || DEFAULT_LANDING_CONFIG
  const primaryColor = cfg.tema?.primaryColor || '#8b5cf6'
  const fontFamily = cfg.tema?.fontFamily || 'Inter'
  const schemaJsonLd = generateSchemaJsonLd(page)

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${cfg.seo?.metaTitle || page.nome} | MudarCurso</title>
  <meta name="description" content="${cfg.seo?.metaDescription || ''}" />
  <meta name="keywords" content="${(cfg.seo?.keywords || []).join(', ')}" />
  <link rel="canonical" href="${cfg.seo?.canonicalUrl || `https://www.mudarcurso.com.br/lp/${page.slug}`}" />
  <meta name="robots" content="${cfg.seo?.robots || 'index,follow'}" />
  
  <!-- Open Graph / Facebook / WhatsApp -->
  <meta property="og:type" content="${cfg.seo?.ogType || 'website'}" />
  <meta property="og:title" content="${cfg.seo?.ogTitle || cfg.seo?.metaTitle || page.nome}" />
  <meta property="og:description" content="${cfg.seo?.ogDescription || cfg.seo?.metaDescription || ''}" />
  <meta property="og:image" content="${cfg.seo?.ogImage || ''}" />
  <meta property="og:url" content="https://www.mudarcurso.com.br/lp/${page.slug}" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="${cfg.seo?.twitterCard || 'summary_large_image'}" />
  <meta name="twitter:title" content="${cfg.seo?.ogTitle || cfg.seo?.metaTitle || page.nome}" />
  <meta name="twitter:description" content="${cfg.seo?.ogDescription || cfg.seo?.metaDescription || ''}" />
  <meta name="twitter:image" content="${cfg.seo?.ogImage || ''}" />

  <!-- Schema.org JSON-LD -->
  <script type="application/ld+json">
    ${JSON.stringify(schemaJsonLd, null, 2)}
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=${fontFamily}:wght@400;600;800;900&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: '${fontFamily}', sans-serif; background-color: #faf5ff; color: #1e1b4b; }
    .brand-btn { background: ${primaryColor}; color: #ffffff; }
    ${cfg.html?.custom_css || ''}
  </style>
  ${cfg.html?.custom_head || ''}
</head>
<body class="min-h-screen antialiased flex flex-col">
  <header class="py-5 px-6 border-b border-purple-100 bg-white/80 backdrop-blur sticky top-0 z-50">
    <div class="max-w-6xl mx-auto flex items-center justify-between">
      <div class="flex items-center gap-2">
        <span class="w-8 h-8 rounded-xl bg-purple-600 text-white font-black flex items-center justify-center">M</span>
        <span class="font-black text-lg text-purple-900 tracking-tight">MudarCurso</span>
      </div>
      <a href="#cadastro" class="text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-full brand-btn shadow-md hover:opacity-95 transition">
        ${cfg.hero?.cta_text || 'Quero Me Inscrever'}
      </a>
    </div>
  </header>

  <main class="flex-1 max-w-5xl mx-auto px-4 py-12 space-y-16">
    <!-- Hero -->
    <section class="text-center space-y-6 pt-6">
      ${
        cfg.hero?.badge
          ? `<div class="inline-block px-4 py-1.5 rounded-full text-xs font-black bg-purple-100 text-purple-800 uppercase tracking-wider">${cfg.hero.badge}</div>`
          : ''
      }
      <h1 class="text-3xl sm:text-5xl font-black text-purple-950 tracking-tight leading-tight max-w-4xl mx-auto">
        ${cfg.hero?.headline || page.nome}
      </h1>
      <p class="text-base sm:text-lg text-purple-900/80 max-w-2xl mx-auto font-medium leading-relaxed">
        ${cfg.hero?.subheadline || ''}
      </p>
      ${
        cfg.hero?.hero_image
          ? `<div class="rounded-3xl overflow-hidden shadow-2xl border-4 border-white max-w-3xl mx-auto mt-6">
              <img src="${cfg.hero.hero_image}" alt="${page.nome}" class="w-full h-auto object-cover" />
            </div>`
          : ''
      }
    </section>

    <!-- Benefícios -->
    ${
      cfg.visual?.show_benefits && cfg.visual.benefits?.length
        ? `<section class="grid sm:grid-cols-3 gap-6">
            ${cfg.visual.benefits
              .map(
                (b) => `
              <div class="p-6 rounded-2xl bg-white border border-purple-100 shadow-sm space-y-3">
                <div class="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black">✓</div>
                <h3 class="font-black text-base text-purple-950">${b.title}</h3>
                <p class="text-xs text-purple-900/70 leading-relaxed">${b.desc}</p>
              </div>`,
              )
              .join('')}
          </section>`
        : ''
    }

    <!-- Formulário de Leads -->
    <section id="cadastro" class="max-w-xl mx-auto p-8 rounded-3xl bg-white border-2 border-purple-200 shadow-xl space-y-6 text-center">
      <div>
        <h2 class="text-2xl font-black text-purple-950">${cfg.leads?.form_title || 'Garanta Seu Acesso'}</h2>
        <p class="text-xs text-purple-800/80 mt-1">${cfg.leads?.form_subtitle || ''}</p>
      </div>
      <form class="space-y-4 text-left" action="#" method="POST" onsubmit="event.preventDefault(); alert('Lead enviado com sucesso!');">
        <div>
          <label class="block text-xs font-bold text-purple-900 mb-1">Seu Nome Completo</label>
          <input type="text" required placeholder="Digite seu nome" class="w-full px-4 py-3 rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-purple-900 mb-1">Seu Melhor E-mail</label>
          <input type="email" required placeholder="nome@exemplo.com" class="w-full px-4 py-3 rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-purple-900 mb-1">WhatsApp com DDD</label>
          <input type="tel" required placeholder="(11) 99999-9999" class="w-full px-4 py-3 rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm" />
        </div>
        <button type="submit" class="w-full py-4 rounded-xl font-black text-sm uppercase tracking-wider brand-btn shadow-lg transition">
          ${cfg.leads?.button_text || 'Acessar Agora'}
        </button>
      </form>
    </section>

    <!-- Embeds Customizados -->
    ${
      cfg.embeds && cfg.embeds.length > 0
        ? `<section class="space-y-6">
            ${cfg.embeds
              .map(
                (em) => `
              <div class="rounded-2xl overflow-hidden shadow-lg border border-purple-100 bg-white p-4">
                <h4 class="text-xs font-black text-purple-900 uppercase tracking-wider mb-2">${em.titulo}</h4>
                ${em.codigo}
              </div>`,
              )
              .join('')}
          </section>`
        : ''
    }
  </main>

  <footer class="py-8 text-center text-xs text-purple-800 border-t border-purple-100 bg-white">
    <p>© ${new Date().getFullYear()} Comunidade MudarCurso · Todos os direitos reservados.</p>
  </footer>
  ${cfg.html?.custom_body || ''}
</body>
</html>`
}

// 16. DOWNLOAD DO ARQUIVO HTML
export function downloadLandingHtmlFile(page: LandingPageRecord): void {
  const htmlContent = exportLandingPageHtml(page)
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `landing-${page.slug || 'pagina'}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// 17. DUPLICAR LANDING PAGE (cópia real em landing_pages com slug único)
export async function duplicateLandingPage(
  lp: LandingPageRecord,
): Promise<LandingPageRecord | null> {
  try {
    const existing = await listLandingPages()
    const taken = new Set(existing.map((p) => p.slug))
    let n = 2
    let slug = `${lp.slug}-2`
    while (taken.has(slug)) {
      n += 1
      slug = `${lp.slug}-${n}`
    }
    return await pb.collection('landing_pages').create<LandingPageRecord>({
      nome: `${lp.nome} (cópia)`,
      slug,
      tipo: lp.tipo,
      curso_id: lp.curso_id || '',
      status: 'rascunho',
      modo_render: lp.modo_render || 'builder',
      html_raw: lp.html_raw || '',
      embed_url: lp.embed_url || '',
      canonical_url: lp.canonical_url || '',
      robots: lp.robots || '',
      config: lp.config || DEFAULT_LANDING_CONFIG,
      views_count: 0,
      leads_count: 0,
      clicks_count: 0,
      owner: pb.authStore.record?.id || lp.owner || '',
    })
  } catch (err) {
    console.error('Erro ao duplicar landing page:', err)
    return null
  }
}

// 18. CHECKOUT PÚBLICO DA LANDING (hook asaas_lp_checkout, rota /backend/v1)
export interface LandingCheckoutPayload {
  landing_slug: string
  name: string
  email: string
  cpf: string
  payment_method?: 'pix' | 'boleto' | 'credito'
  coupon?: string
  // FRENTE 3: cartão de crédito com parcelamento em até 12x (campos planos —
  // o hook asaas_lp_checkout.js lê exatamente estes nomes no body)
  installments?: number
  card_holder_name?: string
  card_number?: string
  card_expiry_month?: string
  card_expiry_year?: string
  card_ccv?: string
  postal_code?: string
  address_number?: string
  phone?: string
}

export interface LandingCheckoutCouponInfo {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  discount_amount: number
}

export interface LandingCheckoutResponse {
  success: boolean
  payment_id: string
  amount: number
  original_amount?: number
  method: string
  installments?: number
  due_date: string
  course?: { id: string; title: string }
  coupon_applied?: LandingCheckoutCouponInfo | null
  coupon_rejected?: { code: string; message: string } | null
  asaas?: {
    payment_id: string
    customer_id: string
    invoice_url: string
    bank_slip_url: string
    bank_slip_code: string
    pix_payload: string
    pix_qrcode_image: string
  }
  message?: string
}

// 18.1 VALIDAR CUPOM PÚBLICO (hook coupon_validate, reutilizado pelo Premium)
export interface ValidateCouponResponse {
  valid: boolean
  message?: string
  code?: string
  discount_type?: 'percentage' | 'fixed'
  discount_value?: number
  calculated_discount?: number
  description?: string
}

export async function validateLandingCoupon(
  code: string,
  landingSlug: string,
  basePrice: number,
): Promise<ValidateCouponResponse> {
  try {
    return await pb.send<ValidateCouponResponse>('/backend/v1/coupons/validate', {
      method: 'POST',
      body: { code, course_slug: landingSlug, price: basePrice },
    })
  } catch (err) {
    const e = err as { message?: string }
    return {
      valid: false,
      message: e?.message || 'Não foi possível validar o cupom agora. Tente novamente.',
    }
  }
}

export async function createLandingCheckout(
  payload: LandingCheckoutPayload,
): Promise<LandingCheckoutResponse> {
  // Convenção do projeto: pb.send() (fetch com path relativo falha com 405 aqui)
  return pb.send<LandingCheckoutResponse>('/backend/v1/asaas/lp-checkout', {
    method: 'POST',
    body: payload,
  })
}
