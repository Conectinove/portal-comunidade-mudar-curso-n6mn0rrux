// src/components/landing/LandingPageLivePreview.tsx
import React, { useState } from 'react'
import {
  Smartphone,
  Tablet,
  Monitor,
  ExternalLink,
  Star,
  CheckCircle2,
  Code,
  Globe,
  Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { LandingPageConfig, LandingPageType, LandingModoRender } from '@/types/landingPages'

interface LandingPageLivePreviewProps {
  nome: string
  slug: string
  tipo: LandingPageType
  config: LandingPageConfig
  modoRender?: LandingModoRender
  htmlRaw?: string
  embedUrl?: string
}

export const LandingPageLivePreview: React.FC<LandingPageLivePreviewProps> = ({
  nome,
  slug,
  tipo,
  config,
  modoRender = 'builder',
  htmlRaw,
  embedUrl,
}) => {
  const [device, setDevice] = useState<'mobile' | 'tablet' | 'desktop'>('desktop')

  const containerWidth =
    device === 'mobile' ? 'max-w-[375px]' : device === 'tablet' ? 'max-w-[768px]' : 'w-full'

  const primaryColor = config.tema?.primaryColor || '#8b5cf6'
  const fontFamily = config.tema?.fontFamily || 'Inter'

  return (
    <div className="flex flex-col h-full rounded-2xl border border-violet-100 dark:border-white/10 bg-white dark:bg-card overflow-hidden shadow-xs">
      {/* Barra de Controle do Preview */}
      <div className="px-4 py-2.5 border-b border-violet-100 bg-gray-50/70 dark:bg-white/[0.02] dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-foreground">Prévia em Tempo Real</span>
          {modoRender === 'html_importado' && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center gap-1">
              <Code className="h-3 w-3" /> HTML Importado
            </span>
          )}
          {modoRender === 'embed_url' && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold flex items-center gap-1">
              <Globe className="h-3 w-3" /> Página Embed
            </span>
          )}
        </div>

        {/* Seletores de Dispositivo */}
        <div className="flex items-center gap-1 bg-white dark:bg-card p-0.5 rounded-xl border border-violet-100 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDevice('mobile')}
            className={`h-7 px-2 rounded-lg text-xs ${
              device === 'mobile' ? 'bg-violet-100 text-violet-700 font-bold dark:bg-white/10' : ''
            }`}
            title="Visualização Mobile"
          >
            <Smartphone className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDevice('tablet')}
            className={`h-7 px-2 rounded-lg text-xs ${
              device === 'tablet' ? 'bg-violet-100 text-violet-700 font-bold dark:bg-white/10' : ''
            }`}
            title="Visualização Tablet"
          >
            <Tablet className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDevice('desktop')}
            className={`h-7 px-2 rounded-lg text-xs ${
              device === 'desktop' ? 'bg-violet-100 text-violet-700 font-bold dark:bg-white/10' : ''
            }`}
            title="Visualização Desktop"
          >
            <Monitor className="h-3.5 w-3.5" />
          </Button>
        </div>

        {slug && (
          <a
            href={`/lp/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-violet-600 hover:text-violet-700 flex items-center gap-1"
          >
            <span>/lp/{slug}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Janela de Renderização Responsiva */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-black/40 flex justify-center items-start">
        <div
          className={`${containerWidth} w-full transition-all duration-300 rounded-2xl shadow-xl bg-white dark:bg-card overflow-hidden border border-violet-100 dark:border-white/10 min-h-[500px] flex flex-col`}
          style={{ fontFamily }}
        >
          {/* MODO 1: HTML IMPORTADO */}
          {modoRender === 'html_importado' ? (
            htmlRaw ? (
              <div className="w-full flex-1 min-h-[500px] bg-white">
                <iframe
                  title="Prévia do HTML Importado"
                  srcDoc={htmlRaw}
                  className="w-full h-full min-h-[600px] border-0"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              </div>
            ) : (
              <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
                <Code className="h-8 w-8 text-amber-500 mx-auto" />
                <p className="font-bold text-foreground">Nenhum código HTML importado ainda</p>
                <p>Cole seu código na aba HTML ou clique em "Importar HTML Completo".</p>
              </div>
            )
          ) : modoRender === 'embed_url' ? (
            /* MODO 2: PÁGINA EMBED INTEGRAL */
            embedUrl ? (
              <div className="w-full flex-1 min-h-[600px] bg-white">
                <iframe
                  title="Página Externa Embed"
                  src={embedUrl}
                  className="w-full h-full min-h-[650px] border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
                <Globe className="h-8 w-8 text-sky-500 mx-auto" />
                <p className="font-bold text-foreground">Nenhuma URL de página externa informada</p>
                <p>Informe a URL da página externa para exibi-la como página de vendas.</p>
              </div>
            )
          ) : (
            /* MODO 3: BUILDER VISUAL */
            <>
              {/* Header Simulado */}
              <header className="px-5 py-3 border-b border-violet-100 flex items-center justify-between bg-white/90 backdrop-blur sticky top-0 z-10 dark:bg-card">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-lg text-white font-black text-xs flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: primaryColor }}
                  >
                    M
                  </div>
                  <span className="font-black text-xs tracking-tight text-foreground">
                    Comunidade MudarCurso
                  </span>
                </div>
                <div
                  className="px-3 py-1 rounded-full text-[10px] font-black uppercase text-white shadow-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  {config.hero?.cta_text || 'Garantir Vaga'}
                </div>
              </header>

              {/* Corpo da Landing */}
              <div className="p-5 sm:p-8 space-y-8 flex-1">
                {/* Hero Section */}
                {config.visual?.show_hero && (
                  <div className="text-center space-y-4">
                    {config.hero?.badge && (
                      <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                        {config.hero.badge}
                      </span>
                    )}

                    <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight leading-snug">
                      {config.hero?.headline || nome || 'Título da Landing Page'}
                    </h1>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-xl mx-auto">
                      {config.hero?.subheadline ||
                        'Subtítulo explicativo com a proposta de valor do curso ou mentoria.'}
                    </p>

                    {config.hero?.hero_image && (
                      <div className="rounded-2xl overflow-hidden shadow-md border border-violet-100 dark:border-white/10 max-w-lg mx-auto">
                        <img
                          src={config.hero.hero_image}
                          alt="Hero"
                          className="w-full h-auto object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Preço & Oferta */}
                {config.pagamento?.price_display && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-pink-500/10 border border-violet-200 dark:border-violet-800/40 text-center space-y-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 block">
                      Condição Especial
                    </span>
                    <strong className="text-base sm:text-lg font-black text-foreground block">
                      {config.pagamento.price_display}
                    </strong>
                    {config.pagamento.parcelamento && (
                      <span className="text-xs text-muted-foreground block">
                        {config.pagamento.parcelamento}
                      </span>
                    )}
                  </div>
                )}

                {/* Benefícios */}
                {config.visual?.show_benefits && config.visual.benefits?.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground text-center">
                      O Que Você Vai Aprender
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {config.visual.benefits.map((b, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 space-y-1"
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                            <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" />
                            <span>{b.title}</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground pl-5">{b.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Formulário de Captura de Leads */}
                {config.visual?.show_form && (
                  <div className="rounded-2xl border-2 border-violet-200 bg-white p-5 sm:p-6 shadow-md dark:bg-card dark:border-violet-900/60 text-center space-y-4">
                    <div>
                      <h3 className="text-base font-black text-foreground">
                        {config.leads?.form_title || 'Garanta Seu Acesso'}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {config.leads?.form_subtitle ||
                          'Preencha seus dados para receber o conteúdo.'}
                      </p>
                    </div>

                    <div className="space-y-2.5 text-left max-w-md mx-auto">
                      {config.leads?.fields?.includes('nome') && (
                        <div>
                          <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                            Nome Completo
                          </label>
                          <input
                            type="text"
                            disabled
                            placeholder="Ex: João da Silva"
                            className="w-full px-3 py-2 rounded-xl border border-violet-100 text-xs bg-gray-50/60 dark:bg-white/5 dark:border-white/10"
                          />
                        </div>
                      )}
                      {config.leads?.fields?.includes('email') && (
                        <div>
                          <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                            Seu Melhor E-mail
                          </label>
                          <input
                            type="email"
                            disabled
                            placeholder="nome@email.com"
                            className="w-full px-3 py-2 rounded-xl border border-violet-100 text-xs bg-gray-50/60 dark:bg-white/5 dark:border-white/10"
                          />
                        </div>
                      )}
                      {config.leads?.fields?.includes('whatsapp') && (
                        <div>
                          <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                            WhatsApp com DDD
                          </label>
                          <input
                            type="tel"
                            disabled
                            placeholder="(11) 99999-9999"
                            className="w-full px-3 py-2 rounded-xl border border-violet-100 text-xs bg-gray-50/60 dark:bg-white/5 dark:border-white/10"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        disabled
                        className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider text-white shadow-md mt-2 transition"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {config.leads?.button_text || config.hero?.cta_text || 'Acessar Agora'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Depoimentos */}
                {config.visual?.show_testimonials && config.visual.testimonials?.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-center">
                      <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 bg-violet-100 px-3 py-0.5 rounded-full dark:bg-violet-950 dark:text-violet-300">
                        Depoimento de Aluno
                      </span>
                    </div>
                    {config.visual.testimonials.map((t, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 space-y-2"
                      >
                        <div className="flex items-center gap-1 text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                        <p className="text-xs italic text-foreground leading-relaxed font-medium">
                          "{t.text}"
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          {t.avatar && (
                            <img
                              src={t.avatar}
                              alt={t.name}
                              className="w-7 h-7 rounded-full object-cover border border-violet-200"
                            />
                          )}
                          <div>
                            <strong className="block text-xs font-black">{t.name}</strong>
                            <span className="text-[10px] text-muted-foreground">{t.role}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Embeds Nativos & Integrados */}
                {config.embeds && config.embeds.length > 0 && (
                  <div className="space-y-4 pt-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground text-center">
                      Conteúdos & Integrações
                    </h4>
                    {config.embeds.map((em, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-violet-100 bg-white p-3 shadow-sm dark:bg-card dark:border-white/10"
                      >
                        <div
                          dangerouslySetInnerHTML={{ __html: em.codigo }}
                          className="overflow-hidden rounded-xl"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
