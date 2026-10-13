// src/pages/LandingPagePublicView.tsx
import { useState, useEffect } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import type { LandingPageRecord } from '@/types/landingPages'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'
import {
  getLandingPageBySlug,
  captureLandingLead,
  trackLandingInteraction,
  DEFAULT_LANDING_CONFIG,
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
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

export default function LandingPagePublicView() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()

  const [loading, setLoading] = useState(true)
  const [landing, setLanding] = useState<LandingPageRecord | null>(null)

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
          void trackLandingInteraction(page.id, 'view')
        }
      } catch (err) {
        console.error('Erro ao carregar landing page:', err)
      } finally {
        setLoading(false)
      }
    }
    void loadLanding()
  }, [slug])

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
        <h1 className="text-2xl font-black text-foreground">Landing Page Não Encontrada</h1>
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

  const cfg = landing.config || DEFAULT_LANDING_CONFIG
  const primaryColor = cfg.tema?.primaryColor || '#8b5cf6'
  const fontFamily = cfg.tema?.fontFamily || 'Inter'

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
            href="#cadastro"
            className="text-xs font-black uppercase tracking-wider px-5 py-2.5 rounded-full text-white shadow-md hover:opacity-95 transition"
            style={{ backgroundColor: primaryColor }}
          >
            {cfg.hero?.cta_text || 'Garantir Acesso'}
          </a>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 max-w-5xl mx-auto px-4 py-12 space-y-16 sm:space-y-20 w-full">
        {/* HERO SECTION */}
        {cfg.visual?.show_hero && (
          <section className="text-center space-y-6 pt-4">
            {cfg.hero?.badge && (
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-violet-100 text-violet-800 shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {cfg.hero.badge}
              </span>
            )}

            <h1 className="text-3xl sm:text-5xl font-black text-violet-950 tracking-tight leading-tight max-w-4xl mx-auto">
              {cfg.hero?.headline || landing.nome}
            </h1>

            <p className="text-base sm:text-lg text-violet-900/80 max-w-2xl mx-auto font-medium leading-relaxed">
              {cfg.hero?.subheadline}
            </p>

            <div className="pt-2">
              <a
                href="#cadastro"
                className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-wider px-8 py-4 rounded-full text-white shadow-xl hover:scale-[1.02] active:scale-[0.98] transition"
                style={{ backgroundColor: primaryColor }}
              >
                <span>{cfg.hero?.cta_text || 'QUERO ME INSCREVER AGORA'}</span>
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

        {/* EMBEDS EXTERNOS (EX: PESQUISA MUDARCURSO) */}
        {cfg.embeds && cfg.embeds.length > 0 && (
          <section className="space-y-6">
            {cfg.embeds.map((em) => (
              <div
                key={em.id}
                className="rounded-3xl overflow-hidden shadow-xl border-2 border-violet-100 bg-white p-4"
              >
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
