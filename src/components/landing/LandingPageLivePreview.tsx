// src/components/landing/LandingPageLivePreview.tsx
import { useState } from 'react'
import type { LandingPageConfig, LandingPageType } from '@/types/landingPages'
import {
  Monitor,
  Tablet,
  Smartphone,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Star,
  Award,
  Zap,
  Users,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

interface LandingPageLivePreviewProps {
  nome: string
  slug: string
  tipo: LandingPageType
  config: LandingPageConfig
}

export function LandingPageLivePreview({ nome, slug, tipo, config }: LandingPageLivePreviewProps) {
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')

  const primaryColor = config.tema?.primaryColor || '#8b5cf6'
  const fontFamily = config.tema?.fontFamily || 'Inter'

  const containerWidthClass =
    device === 'desktop'
      ? 'w-full max-w-full'
      : device === 'tablet'
        ? 'w-[768px] max-w-full'
        : 'w-[375px] max-w-full'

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
    <div className="flex flex-col h-full space-y-3">
      {/* Barra superior de controle do preview */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-violet-600 text-sm">👁</span>
          <h3 className="font-black text-sm tracking-tight text-foreground">Preview Ao Vivo</h3>
          <span className="text-[11px] text-muted-foreground font-mono bg-violet-50 dark:bg-white/5 px-2 py-0.5 rounded-md border border-violet-100 dark:border-white/10">
            /lp/{slug || 'exemplo'}
          </span>
        </div>

        {/* Alternador Desktop / Tablet / Celular fiel à Captura 2 */}
        <div className="flex items-center gap-1 bg-violet-100/60 p-1 rounded-xl dark:bg-white/5 border border-violet-200/50 dark:border-white/10">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`p-1.5 rounded-lg transition ${
              device === 'desktop'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            title="Visualização Desktop"
          >
            <Monitor className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDevice('tablet')}
            className={`p-1.5 rounded-lg transition ${
              device === 'tablet'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            title="Visualização Tablet"
          >
            <Tablet className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`p-1.5 rounded-lg transition ${
              device === 'mobile'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            title="Visualização Smartphone"
          >
            <Smartphone className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Moldura do dispositivo */}
      <div className="flex-1 overflow-auto rounded-3xl border-2 border-violet-100 bg-violet-50/30 p-2 sm:p-4 dark:border-violet-900/30 dark:bg-black/20 flex justify-center items-start min-h-[500px]">
        <div
          className={`transition-all duration-300 rounded-2xl bg-white shadow-xl border border-violet-100/80 dark:bg-card dark:border-white/10 overflow-hidden flex flex-col ${containerWidthClass}`}
          style={{ fontFamily }}
        >
          {/* Barra de navegador simulada */}
          <div className="bg-gray-100/80 px-4 py-2 border-b border-gray-200/80 dark:bg-white/5 dark:border-white/10 flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="flex-1 text-center">
              <span className="text-[10px] font-mono text-muted-foreground bg-white dark:bg-black/30 px-3 py-0.5 rounded-md inline-block max-w-[280px] truncate">
                https://mudarcurso.com.br/lp/{slug || 'exemplo'}
              </span>
            </div>
          </div>

          {/* Conteúdo Renderizado da Landing Page */}
          <div className="p-5 sm:p-8 space-y-10 text-foreground overflow-y-auto max-h-[700px]">
            {/* Header / Brand */}
            <div className="flex items-center justify-between pb-4 border-b border-violet-50 dark:border-white/5">
              <div className="flex items-center gap-2">
                <span
                  className="w-7 h-7 rounded-lg text-white font-black flex items-center justify-center text-xs shadow-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  M
                </span>
                <span className="font-black text-sm tracking-tight">MudarCurso</span>
              </div>
              <span className="text-[11px] font-bold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full dark:bg-violet-950/50 dark:text-violet-300">
                {tipo.toUpperCase()}
              </span>
            </div>

            {/* Hero Section */}
            {config.visual?.show_hero && (
              <div className="text-center space-y-4 pt-2">
                {config.hero?.badge && (
                  <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                    {config.hero.badge}
                  </span>
                )}
                <h1 className="text-xl sm:text-3xl font-black text-foreground tracking-tight leading-snug">
                  {config.hero?.headline || nome || 'Título da Landing Page'}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
                  {config.hero?.subheadline ||
                    'Subtítulo persuasivo com foco em conversão e destaque do método exclusivo com certificação MEC.'}
                </p>

                {config.hero?.hero_image && (
                  <div className="rounded-2xl overflow-hidden shadow-lg border-2 border-violet-100 dark:border-white/10 mt-4 max-h-[260px]">
                    <img
                      src={config.hero.hero_image}
                      alt={nome}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Benefícios */}
            {config.visual?.show_benefits && config.visual.benefits?.length > 0 && (
              <div className="space-y-4">
                <div className="text-center">
                  <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
                    O Que Você Irá Conquistar
                  </h3>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {config.visual.benefits.map((b, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-violet-100 bg-violet-50/30 dark:bg-white/[0.02] dark:border-white/10 space-y-1.5"
                    >
                      <div className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center dark:bg-violet-950/60 dark:text-violet-300">
                        {getIcon(b.icon)}
                      </div>
                      <h4 className="font-black text-xs text-foreground">{b.title}</h4>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">{b.desc}</p>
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
                    {config.leads?.form_subtitle || 'Preencha seus dados para receber o conteúdo.'}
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

            {/* Depoimento / Prova Social */}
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

            {/* Embeds Iframe Integrados */}
            {config.embeds && config.embeds.length > 0 && (
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground text-center">
                  Pesquisa & Integrações Externas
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
        </div>
      </div>
    </div>
  )
}
