// src/pages/LandingPagePublicView.tsx
import { useState, useEffect } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { LandingCheckoutSection } from '@/components/landing/LandingCheckoutSection'

import { instructorSlug } from '@/services/publicInstructorProfile'
import type { LandingPageRecord } from '@/types/landingPages'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'
import {
  getLandingPageBySlug,
  captureLandingLead,
  trackLandingInteraction,
  DEFAULT_LANDING_CONFIG,
  generateSchemaJsonLd,
} from '@/services/landingPages'
import {
  CheckCircle2,
  TrendingUp,
  ShieldCheck,
  Star,
  Award,
  Zap,
  Users,
  Send,
  Loader2,
  Lock,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Globe,
  Share2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import LandingPublicPollSection from '@/components/landing/LandingPublicPollSection'
import type { CourseLandingPageConfig } from '@/types/community'

export default function LandingPagePublicView() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()

  const [loading, setLoading] = useState(true)
  const [landing, setLanding] = useState<LandingPageRecord | null>(null)
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)
  // FRENTE C: nome do instrutor do curso vinculado (para o link do perfil público)
  const [instructorName, setInstructorName] = useState('')

  // Formulário de Lead
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    async function loadLanding() {
      if (!slug) return
      setLoading(true)
      try {
        const page = await getLandingPageBySlug(slug)
        setLanding(page)
        if (page?.id) {
          // Determinação de variante A/B se ativo
          let chosenVariantId: string | undefined = undefined
          const ab = page.config?.ab_test
          if (ab?.enabled && Array.isArray(ab.variants) && ab.variants.length > 0) {
            const storageKey = `lp_ab_${page.id}`
            const storedVariant = localStorage.getItem(storageKey)
            const matched = ab.variants.find((v) => v.id === storedVariant)
            if (matched) {
              chosenVariantId = matched.id
            } else {
              // Sorteio estável ponderado por tráfego ou split 50/50
              const rand = Math.random() * 100
              let accumulator = 0
              let picked = ab.variants[0]
              for (const variant of ab.variants) {
                accumulator += variant.traffic_percent || 100 / ab.variants.length
                if (rand <= accumulator) {
                  picked = variant
                  break
                }
              }
              chosenVariantId = picked.id
              try {
                localStorage.setItem(storageKey, chosenVariantId)
              } catch {
                /* intentionally ignored */
              }
            }
            setSelectedVariantId(chosenVariantId)
          }

          void trackLandingInteraction(page.id, 'view', chosenVariantId)
        }

        // FRENTE C: curso vinculado → nome do instrutor para o link do perfil
        if (page?.curso_id) {
          try {
            const course = await pb.collection('courses').getOne(page.curso_id)
            setInstructorName((course as { instructor_name?: string }).instructor_name || '')
          } catch {
            setInstructorName('')
          }
        }
      } catch (err) {
        console.error('Erro ao carregar landing page:', err)
      } finally {
        setLoading(false)
      }
    }
    void loadLanding()
  }, [slug])

  // Injeção de Meta Tags de SEO Avançado, Open Graph, Twitter e Schema.org JSON-LD no <head>
  useEffect(() => {
    if (!landing) return

    const cfg = landing.config || DEFAULT_LANDING_CONFIG
    const pageTitle = cfg.seo?.metaTitle || `${landing.nome} | Comunidade MudarCurso`
    const metaDesc =
      cfg.seo?.metaDescription ||
      cfg.hero?.subheadline ||
      'Página de vendas oficial da Comunidade MudarCurso.'
    const ogTitle = cfg.seo?.ogTitle || pageTitle
    const ogDesc = cfg.seo?.ogDescription || metaDesc
    const ogImage =
      cfg.seo?.ogImage ||
      cfg.hero?.hero_image ||
      'https://img.usecurling.com/p/1200/630?q=education%20course'
    const ogType = cfg.seo?.ogType || (landing.tipo === 'vendas' ? 'product' : 'website')
    const twitterCard = cfg.seo?.twitterCard || 'summary_large_image'
    const canonicalUrl = cfg.seo?.canonicalUrl || window.location.href
    const robots = cfg.seo?.robots || landing.robots || 'index,follow'

    // Atualiza title
    document.title = pageTitle

    // Helper para criar ou atualizar meta tag
    const setMetaTag = (attribute: string, key: string, content: string) => {
      let element = document.querySelector(`meta[${attribute}="${key}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute(attribute, key)
        document.head.appendChild(element)
      }
      element.setAttribute('content', content)
    }

    // Standard meta
    setMetaTag('name', 'description', metaDesc)
    setMetaTag('name', 'keywords', (cfg.seo?.keywords || []).join(', '))
    setMetaTag('name', 'robots', robots)

    // Open Graph
    setMetaTag('property', 'og:title', ogTitle)
    setMetaTag('property', 'og:description', ogDesc)
    setMetaTag('property', 'og:image', ogImage)
    setMetaTag('property', 'og:url', canonicalUrl)
    setMetaTag('property', 'og:type', ogType)
    setMetaTag('property', 'og:site_name', 'Comunidade MudarCurso')

    // Twitter Card
    setMetaTag('name', 'twitter:card', twitterCard)
    setMetaTag('name', 'twitter:title', ogTitle)
    setMetaTag('name', 'twitter:description', ogDesc)
    setMetaTag('name', 'twitter:image', ogImage)

    // Canonical link
    let canonicalElem = document.querySelector('link[rel="canonical"]')
    if (!canonicalElem) {
      canonicalElem = document.createElement('link')
      canonicalElem.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalElem)
    }
    canonicalElem.setAttribute('href', canonicalUrl)

    // Schema.org JSON-LD estruturado
    const schemaObj = generateSchemaJsonLd(landing)
    let scriptElem = document.querySelector('script[data-schema="landing-seo"]')
    if (!scriptElem) {
      scriptElem = document.createElement('script')
      scriptElem.setAttribute('type', 'application/ld+json')
      scriptElem.setAttribute('data-schema', 'landing-seo')
      document.head.appendChild(scriptElem)
    }
    scriptElem.textContent = JSON.stringify(schemaObj)

    return () => {
      // Limpeza opcional na saída
      scriptElem?.remove()
    }
  }, [landing])

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim() || !email.trim()) {
      toast.error('Preencha seu nome e e-mail.')
      return
    }

    setSubmitting(true)
    try {
      const utmSource = searchParams.get('utm_source') || 'direto'
      const utmMedium = searchParams.get('utm_medium') || ''
      const utmCampaign = searchParams.get('utm_campaign') || ''

      const res = await captureLandingLead({
        slug: slug || 'e',
        landing_id: landing?.id,
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        whatsapp: whatsapp.trim(),
        variant_id: selectedVariantId || undefined,
        utm_source: utmSource,
        utm_medium: utmMedium,
        utm_campaign: utmCampaign,
      })

      if (res.success) {
        setSubmitted(true)
        toast.success(
          landing?.config?.leads?.success_message ||
            'Parabéns! Seus dados foram recebidos com sucesso.',
        )
      } else {
        toast.error(res.message || 'Erro ao enviar dados.')
      }
    } catch {
      toast.error('Erro de conexão ao enviar o formulário.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-violet-50/50 p-4">
        <Loader2 className="h-10 w-10 text-violet-600 animate-spin" />
        <p className="mt-3 text-xs font-bold text-violet-800">Carregando página oficial...</p>
      </div>
    )
  }

  if (!landing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-violet-50/30 p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-violet-100 text-violet-600 flex items-center justify-center mx-auto text-2xl font-black">
          404
        </div>
        <h1 className="text-2xl font-black text-foreground">Página de Vendas Não Encontrada</h1>
        <p className="text-xs text-muted-foreground max-w-sm">
          A página que você tentou acessar não existe ou ainda não foi publicada.
        </p>
        <Link to="/catalogo">
          <Button className="rounded-full text-xs font-bold bg-violet-600 text-white">
            Ver Catálogo de Cursos
          </Button>
        </Link>
      </div>
    )
  }

  // CASO 1: MODO RENDER = HTML IMPORTADO
  // Se o HTML tem <html> ou <body> completo, renderiza de forma fiel e isolada com iframe fullscreen responsivo (ou injeção segura)
  if (landing.modo_render === 'html_importado' && landing.html_raw) {
    return (
      <div className="w-full min-h-screen flex flex-col bg-white">
        <iframe
          srcDoc={landing.html_raw}
          title={landing.nome}
          className="w-full flex-1 border-0 min-h-screen"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      </div>
    )
  }

  // CASO 2: MODO RENDER = EMBED_URL (PÁGINA EXTERNA EMBED INTEGRAL)
  if (landing.modo_render === 'embed_url' && landing.embed_url) {
    return (
      <div className="w-full min-h-screen flex flex-col bg-slate-900">
        <div className="py-2.5 px-4 bg-slate-950 text-white flex items-center justify-between text-xs border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-violet-600 text-white font-black flex items-center justify-center text-xs">
              M
            </span>
            <span className="font-bold text-slate-200">Comunidade MudarCurso</span>
            <span className="text-slate-400 font-mono">/lp/{landing.slug}</span>
          </div>
          <a
            href={landing.embed_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-violet-400 hover:text-white flex items-center gap-1 font-bold"
          >
            <span>Abrir original</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <iframe
          src={landing.embed_url}
          title={landing.nome}
          className="w-full flex-1 border-0 min-h-[calc(100vh-42px)]"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    )
  }

  // CASO 3: MODO RENDER = BUILDER VISUAL PADRÃO
  const cfg = landing.config || DEFAULT_LANDING_CONFIG
  const primaryColor = cfg.tema?.primaryColor || '#8b5cf6'
  const fontFamily = cfg.tema?.fontFamily || 'Inter'

  // Sobrescrita dinâmica da variante A/B se aplicável
  const activeVariant =
    cfg.ab_test?.enabled && selectedVariantId
      ? cfg.ab_test.variants.find((v) => v.id === selectedVariantId)
      : null

  const resolvedHeadline = activeVariant?.headline || cfg.hero?.headline || landing.nome
  const resolvedSubheadline = activeVariant?.subheadline || cfg.hero?.subheadline
  const resolvedCtaText =
    activeVariant?.cta_text || cfg.hero?.cta_text || 'QUERO ME INSCREVER AGORA'
  const resolvedBadge = activeVariant?.badge || cfg.hero?.badge

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'TrendingUp':
        return <TrendingUp className="h-5 w-5 text-violet-600" />
      case 'ShieldCheck':
        return <ShieldCheck className="h-5 w-5 text-violet-600" />
      case 'Award':
        return <Award className="h-5 w-5 text-violet-600" />
      case 'Zap':
        return <Zap className="h-5 w-5 text-violet-600" />
      case 'Users':
        return <Users className="h-5 w-5 text-violet-600" />
      default:
        return <CheckCircle2 className="h-5 w-5 text-violet-600" />
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased"
      style={{ fontFamily }}
    >
      {/* HEADER FIXO DA MARCA */}
      <header className="py-4 px-6 border-b border-violet-100 bg-white/90 backdrop-blur sticky top-0 z-50 shadow-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-2xl text-white font-black flex items-center justify-center text-sm shadow-md"
              style={{ backgroundColor: primaryColor }}
            >
              M
            </span>
            <div className="leading-none">
              <strong className="block text-base font-black tracking-tight text-violet-950">
                MudarCurso
              </strong>
              <span className="text-[10px] text-muted-foreground font-bold">
                Comunidade Oficial
              </span>
            </div>
          </Link>

          <a
            href={cfg.pagamento?.checkout_url || '#cadastro'}
            className="text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-full text-white shadow-md hover:opacity-95 transition"
            style={{ backgroundColor: primaryColor }}
          >
            {resolvedCtaText || 'Garantir Acesso'}
          </a>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 max-w-5xl mx-auto px-4 py-12 space-y-16 sm:space-y-20 w-full">
        {/* HERO SECTION */}
        {cfg.visual?.show_hero && (
          <section className="text-center space-y-6 pt-4">
            {resolvedBadge && (
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-violet-100 text-violet-800 shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {resolvedBadge}
              </span>
            )}

            <h1 className="text-3xl sm:text-5xl font-black text-violet-950 tracking-tight leading-tight max-w-4xl mx-auto">
              {resolvedHeadline}
            </h1>

            {resolvedSubheadline && (
              <p className="text-base sm:text-lg text-violet-900/80 max-w-2xl mx-auto font-medium leading-relaxed">
                {resolvedSubheadline}
              </p>
            )}

            <div className="pt-2">
              <a
                href={cfg.pagamento?.checkout_url || '#cadastro'}
                className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-wider px-8 py-4 rounded-full text-white shadow-xl hover:scale-[1.02] active:scale-[0.98] transition"
                style={{ backgroundColor: primaryColor }}
              >
                <span>{resolvedCtaText}</span>
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            {cfg.hero?.hero_image && (
              <div className="rounded-3xl overflow-hidden shadow-2xl border-4 border-white max-w-3xl mx-auto mt-8">
                <img
                  src={cfg.hero.hero_image}
                  alt={landing.nome}
                  className="w-full h-auto object-cover max-h-[420px]"
                />
              </div>
            )}
          </section>
        )}

        {/* OFERTA & PREÇO (CASO CONFIGURE NA ABA PAGAMENTO) */}
        {cfg.pagamento?.price_display && (
          <section className="max-w-2xl mx-auto p-8 rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-2xl text-center space-y-4">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 text-white">
              Condição Exclusiva da Comunidade
            </span>
            <div className="text-2xl sm:text-3xl font-black">{cfg.pagamento.price_display}</div>
            {cfg.pagamento.parcelamento && (
              <p className="text-xs text-purple-100 font-medium">{cfg.pagamento.parcelamento}</p>
            )}
            <div className="pt-2">
              <a
                href={cfg.pagamento?.checkout_url || '#cadastro'}
                className="inline-block px-8 py-3.5 rounded-full bg-white text-purple-900 font-black text-xs uppercase tracking-wider shadow-lg hover:bg-purple-50 transition"
              >
                Garantir Minha Vaga com Desconto
              </a>
            </div>
            {cfg.pagamento.garantia_dias && (
              <div className="text-[11px] text-purple-200 flex items-center justify-center gap-1.5 pt-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Garantia incondicional de {cfg.pagamento.garantia_dias} dias</span>
              </div>
            )}
          </section>
        )}

        {/* BENEFÍCIOS */}
        {cfg.visual?.show_benefits && cfg.visual.benefits?.length > 0 && (
          <section className="space-y-8">
            <div className="text-center space-y-1">
              <h2 className="text-xs font-black uppercase tracking-wider text-violet-600">
                Metodologia & Vantagens
              </h2>
              <h3 className="text-2xl sm:text-3xl font-black text-violet-950">
                Por que este método funciona?
              </h3>
            </div>

            <div className="grid sm:grid-cols-3 gap-6">
              {cfg.visual.benefits.map((b, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-3xl bg-white border border-violet-100 shadow-sm space-y-3 hover:border-violet-300 transition"
                >
                  <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-700 flex items-center justify-center">
                    {getIcon(b.icon)}
                  </div>
                  <h4 className="font-black text-base text-violet-950">{b.title}</h4>
                  <p className="text-xs text-violet-900/70 leading-relaxed font-medium">{b.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FORMULÁRIO DE CAPTURA DE LEADS (CONVERSÃO) */}
        {cfg.visual?.show_form && (
          <section
            id="cadastro"
            className="max-w-xl mx-auto p-7 sm:p-10 rounded-3xl bg-white border-2 border-violet-200 shadow-2xl space-y-6 text-center"
          >
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-700 mb-2">
                Acesso Imediato
              </span>
              <h3 className="text-2xl font-black text-violet-950">
                {cfg.leads?.form_title || 'Garanta Seu Acesso'}
              </h3>
              <p className="text-xs text-violet-800/80 mt-1 max-w-md mx-auto">
                {cfg.leads?.form_subtitle ||
                  'Preencha seus dados para receber o conteúdo completo.'}
              </p>
            </div>

            {submitted ? (
              <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="text-base font-black text-emerald-950">
                  {cfg.leads?.success_message || 'Inscrição confirmada com sucesso!'}
                </h4>
                <p className="text-xs text-emerald-800">
                  Enviamos as instruções e o material diretamente para o seu e-mail e WhatsApp.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitLead} className="space-y-4 text-left">
                {cfg.leads?.fields?.includes('nome') && (
                  <div>
                    <label className="block text-xs font-bold text-violet-950 mb-1">
                      Seu Nome Completo *
                    </label>
                    <Input
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex: João Pedro Silveira"
                      className="rounded-xl text-xs py-5 border-violet-200"
                    />
                  </div>
                )}

                {cfg.leads?.fields?.includes('email') && (
                  <div>
                    <label className="block text-xs font-bold text-violet-950 mb-1">
                      Seu Melhor E-mail *
                    </label>
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nome@exemplo.com"
                      className="rounded-xl text-xs py-5 border-violet-200"
                    />
                  </div>
                )}

                {cfg.leads?.fields?.includes('whatsapp') && (
                  <div>
                    <label className="block text-xs font-bold text-violet-950 mb-1">
                      WhatsApp com DDD (para receber o material)
                    </label>
                    <Input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="rounded-xl text-xs py-5 border-violet-200"
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-6 rounded-2xl font-black text-xs uppercase tracking-wider text-white shadow-xl hover:opacity-95 transition mt-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      {cfg.leads?.button_text || 'ACESSAR MEU MATERIAL AGORA'}
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                  <Lock className="h-3 w-3 text-emerald-600" />
                  <span>Seus dados estão 100% seguros e protegidos.</span>
                </div>
              </form>
            )}
          </section>
        )}

        {/* PROVA SOCIAL / DEPOIMENTOS */}
        {cfg.visual?.show_testimonials && cfg.visual.testimonials?.length > 0 && (
          <section className="space-y-6">
            <div className="text-center space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 bg-violet-100 px-3 py-1 rounded-full">
                Resultados Reais
              </span>
              <h3 className="text-2xl font-black text-violet-950">
                O que dizem os nossos alunos formados
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {cfg.visual.testimonials.map((t, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-3xl border border-violet-100 bg-white shadow-md space-y-3"
                >
                  <div className="flex items-center gap-1 text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm italic text-violet-950 font-medium leading-relaxed">
                    "{t.text}"
                  </p>
                  <div className="flex items-center gap-3 pt-2 border-t border-violet-50">
                    {t.avatar && (
                      <img
                        src={t.avatar}
                        alt={t.name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-violet-200"
                      />
                    )}
                    <div>
                      <strong className="block text-xs font-black text-violet-950">{t.name}</strong>
                      <span className="text-[11px] text-muted-foreground">{t.role}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CHECKOUT ASAAS PÚBLICO DA LANDING (FRENTE D) */}
        {landing.curso_id && landing.status === 'publicada' && (
          <LandingCheckoutSection
            landingSlug={landing.slug}
            accentColor={primaryColor}
            priceDisplay={cfg.pagamento?.price_display}
            priceNumeric={cfg.pagamento?.preco_numerico}
            ctaText={resolvedCtaText || 'GARANTIR MINHA VAGA'}
          />
        )}

        {/* LINK PARA O PERFIL PÚBLICO DO INSTRUTOR (FRENTE C) */}
        {instructorName && (
          <section className="text-center">
            <Link
              to={`/comunidade/instrutor/${instructorSlug(instructorName)}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border-2 border-violet-200 bg-white text-xs font-black text-violet-800 shadow-sm hover:border-violet-400 hover:text-violet-950 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ver perfil do instrutor: {instructorName}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        )}

        {/* ENQUETE DA LANDING (poll_config salvo pelo construtor da etapa 3 do wizard) */}
        {(() => {
          const pollCfg = (
            cfg as LandingPageConfig & { poll_config?: CourseLandingPageConfig['poll_config'] }
          ).poll_config
          if (!pollCfg?.enabled || !landing.id) return null
          return (
            <LandingPublicPollSection
              landingId={landing.id}
              landingSlug={landing.slug}
              pollConfig={pollCfg}
              accentColor={primaryColor}
            />
          )
        })()}

        {/* EMBEDS NATIVOS E INTEGRAÇÕES (YOUTUBE, INSTAGRAM, FORMS, SPOTIFY, ETC) */}
        {cfg.embeds && cfg.embeds.length > 0 && (
          <section className="space-y-6">
            <div className="text-center space-y-1">
              <h3 className="text-xl font-black text-violet-950">Conteúdos & Integrações</h3>
            </div>
            {cfg.embeds.map((em) => (
              <div
                key={em.id}
                className="rounded-3xl overflow-hidden shadow-xl border-2 border-violet-100 bg-white p-4 sm:p-6"
              >
                {em.titulo && (
                  <h4 className="text-xs font-black text-violet-900 uppercase tracking-wider mb-3">
                    {em.titulo}
                  </h4>
                )}
                <div
                  dangerouslySetInnerHTML={{ __html: em.codigo }}
                  className="overflow-hidden rounded-2xl"
                />
              </div>
            ))}
          </section>
        )}
      </main>

      {/* Faixa de Newsletter e Popup de Saída */}
      <NewsletterBand />
      <ExitIntentPopup />

      {/* RODAPÉ PÚBLICO */}
      <footer className="py-8 text-center text-xs text-violet-800/80 border-t border-violet-100 bg-white mt-12">
        <p className="font-bold">
          © {new Date().getFullYear()} Comunidade MudarCurso · Todos os direitos reservados.
        </p>
        <p className="text-[11px] text-muted-foreground mt-1">
          Plataforma de capacitação prática e certificação profissional credenciada.
        </p>
      </footer>
    </div>
  )
}
