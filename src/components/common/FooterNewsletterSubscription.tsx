import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail, CheckCircle2, Loader2, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/hooks/use-toast'
import { captureNewsletterLead } from '@/services/leadCapture'
import { syncEmailMarketingContact } from '@/services/emailMarketingIntegrationService'

export function FooterNewsletterSubscription() {
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [subscribed, setSubscribed] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      toast({
        title: 'E-mail inválido',
        description: 'Por favor, informe um endereço de e-mail válido para assinar.',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)
    try {
      // 1. Grava na coleção newsletter_leads (com disparadores automáticos de Google Ads / Facebook Ads)
      await captureNewsletterLead({
        email: cleanEmail,
        name: name.trim() || undefined,
        source: 'rodape',
        page: location.pathname,
        channel: 'email',
        area_interesse: 'Newsletter Geral Portal',
      })

      // 2. Dispara evento de e-mail marketing oficial 'lead'/'lead_captado' (registra em email_marketing_logs)
      void syncEmailMarketingContact({
        eventType: 'lead_captado',
        email: cleanEmail,
        name: name.trim() || 'Assinante Portal',
        tags: ['newsletter', 'rodape_portal', 'mudarcurso_news'],
        customFields: {
          origem: 'rodape_portal',
          url_origem: location.pathname,
          assinado_em: new Date().toISOString(),
        },
      }).catch((syncErr) => {
        console.warn(
          '[FooterNewsletterSubscription] Falha não bloqueante na sincronização de e-mail mkt:',
          syncErr,
        )
      })

      setSubscribed(true)
      setEmail('')
      setName('')
      toast({
        title: '🎉 Inscrição confirmada!',
        description:
          'Você receberá com exclusividade as melhores novidades, artigos e dicas da MudarCurso.',
      })
    } catch (err: any) {
      console.warn('[FooterNewsletterSubscription] Erro na inscrição:', err)
      // Se já estava cadastrado, dar feedback acolhedor
      if (err?.message?.includes('email') || err?.status === 400) {
        setSubscribed(true)
        toast({
          title: 'Assinatura atualizada!',
          description:
            'Seu e-mail já estava registrado em nossa comunidade. Suas preferências foram renovadas!',
        })
      } else {
        toast({
          title: 'Não foi possível concluir a inscrição',
          description: 'Verifique sua conexão ou tente novamente em alguns instantes.',
          variant: 'destructive',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full rounded-3xl bg-gradient-to-br from-violet-900/90 via-purple-950 to-[#1e1438] text-white p-6 sm:p-8 border border-violet-700/50 shadow-xl mb-6 relative overflow-hidden">
      {/* Detalhes luminosos de fundo na identidade violeta */}
      <div className="absolute -right-16 -top-16 w-56 h-56 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-16 -bottom-16 w-56 h-56 bg-pink-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-8">
        {/* Lado Esquerdo: Chamada com Proposta de Valor */}
        <div className="flex-1 space-y-2 text-center lg:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/25 border border-violet-400/40 text-violet-200 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5 text-pink-400" />
            <span>MudarCurso News Semanal</span>
          </div>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black text-white tracking-tight">
            Receba Conteúdos Exclusivos & Oportunidades
          </h3>
          <p className="text-xs sm:text-sm text-violet-200/90 max-w-xl leading-relaxed">
            Inscreva-se gratuitamente para receber em primeira mão artigos práticos sobre carreiras,
            inteligência artificial, redação e concursos.
          </p>
        </div>

        {/* Lado Direito: Formulário com Validação & Consentimento */}
        <div className="w-full max-w-md">
          {subscribed ? (
            <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-white flex items-center justify-between gap-3 animate-in fade-in duration-300">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="text-xs">
                  <strong className="block font-bold">Obrigado por assinar!</strong>
                  <span className="text-emerald-100/90 text-[11px]">
                    Verifique sua caixa de entrada para conferir os primeiros conteúdos.
                  </span>
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSubscribed(false)}
                className="text-[10px] text-white/80 hover:text-white underline p-1 h-auto"
              >
                Novo e-mail
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-violet-300" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Seu melhor e-mail..."
                    disabled={loading}
                    className="h-11 pl-10 bg-white/10 hover:bg-white/15 focus:bg-white/20 border-violet-400/40 text-white placeholder-violet-300/70 text-xs rounded-xl transition-all"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-11 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white font-black text-xs gap-1.5 shadow-md hover:shadow-lg cursor-pointer shrink-0"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Assinando...</span>
                    </>
                  ) : (
                    <>
                      <span>Assinar</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>

              {/* Aviso Curto de Consentimento e Privacidade */}
              <div className="flex items-center gap-1.5 text-[10px] text-violet-300/80 justify-center lg:justify-start">
                <ShieldCheck className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                <span>
                  Respeitamos sua privacidade. Cancele quando quiser na{' '}
                  <Link
                    to="/comunidade/configuracoes#privacidade"
                    className="underline hover:text-white font-medium"
                  >
                    Política de Privacidade
                  </Link>
                  . Sem spam.
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
