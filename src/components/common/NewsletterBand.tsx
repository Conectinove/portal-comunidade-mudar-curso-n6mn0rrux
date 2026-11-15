import React, { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, ChevronDown, Loader2 } from 'lucide-react'
import {
  getLeadCaptureSettings,
  captureNewsletterLead,
  listInterestAreas,
  isRouteMatching,
  DEFAULT_LEAD_CAPTURE_SETTINGS,
} from '@/services/leadCapture'
import type { LeadCaptureSettingsRecord } from '@/types/leadCapture'
import { toast } from '@/hooks/use-toast'

interface NewsletterBandProps {
  /** Se passado, força a exibição sem checar as rotas globais */
  forceShow?: boolean
  className?: string
  /** Textos customizados caso queira sobrepor */
  customTitle?: string
  customSubtitle?: string
  customButtonText?: string
}

export const NewsletterBand: React.FC<NewsletterBandProps> = ({
  forceShow = false,
  className = '',
  customTitle,
  customSubtitle,
  customButtonText,
}) => {
  const location = useLocation()
  const [settings, setSettings] = useState<LeadCaptureSettingsRecord>(DEFAULT_LEAD_CAPTURE_SETTINGS)
  const [areas, setAreas] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [selectedArea, setSelectedArea] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [visible, setVisible] = useState(forceShow)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const [loadedSettings, loadedAreas] = await Promise.all([
          getLeadCaptureSettings(),
          listInterestAreas(),
        ])
        if (!mounted) return
        setSettings(loadedSettings)
        setAreas(loadedAreas)

        if (forceShow) {
          setVisible(true)
        } else {
          const isEnabled = loadedSettings.band_enabled
          const routeMatches = isRouteMatching(location.pathname, loadedSettings.band_routes)
          setVisible(isEnabled && routeMatches)
        }
      } catch (err) {
        console.warn('Erro ao carregar configurações da faixa de newsletter:', err)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [location.pathname, forceShow])

  if (!visible) return null

  const title =
    customTitle ||
    settings.band_title ||
    'Receba os melhores conteúdos sobre Carreiras e Tecnologia.'
  const buttonText = customButtonText || settings.band_button_text || 'INSCREVA–SE'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      toast({
        title: 'E-mail obrigatório',
        description: 'Por favor, informe um endereço de e-mail válido.',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)
    try {
      await captureNewsletterLead({
        email: email.trim(),
        area_interesse: selectedArea || undefined,
        source: 'faixa',
        page: location.pathname,
      })

      setSuccess(true)
      setEmail('')
      setSelectedArea('')
      toast({
        title: '🎉 Inscrição confirmada!',
        description: 'Você receberá os melhores conteúdos e a MudarCurso News toda semana.',
      })
    } catch (err: any) {
      console.error('Falha ao cadastrar lead:', err)
      // Mensagem amigável caso já esteja cadastrado
      if (err?.message?.includes('email') || err?.status === 400) {
        setSuccess(true)
        toast({
          title: 'Inscrição atualizada!',
          description: 'Seu e-mail já estava cadastrado e sua preferência foi registrada.',
        })
      } else {
        toast({
          title: 'Ops! Algo deu errado',
          description: 'Não foi possível salvar sua inscrição agora. Tente novamente em instantes.',
          variant: 'destructive',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      aria-label="Inscrição na Newsletter"
      className={`w-full bg-[#a855f7] text-white py-10 sm:py-14 px-4 sm:px-8 md:px-12 transition-colors ${className}`}
      style={{ backgroundColor: '#a855f7' }}
    >
      <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-12">
        {/* Coluna Esquerda: Textos FIEIS ao Screenshot 1 */}
        <div className="flex-1 space-y-3.5 max-w-xl">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            {title}
          </h2>
          <p className="text-white/95 text-sm sm:text-base leading-relaxed font-normal">
            <span className="font-bold">Inscreva-se</span> e receba com{' '}
            <span className="font-bold">exclusividade</span> toda semana a{' '}
            <span className="font-bold">MudarCurso News</span> no seu e-mail.
          </p>
        </div>

        {/* Coluna Direita: Formulário Fiel ao Screenshot 1 */}
        <div className="flex-1 w-full max-w-md lg:max-w-lg">
          {success ? (
            <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/30 p-6 text-white space-y-3 animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-300 shrink-0" />
                <h3 className="font-extrabold text-base sm:text-lg">Inscrição Confirmada!</h3>
              </div>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                Obrigado por se juntar à comunidade! Fique de olho na sua caixa de entrada para
                receber as novidades de Carreiras e Tecnologia.
              </p>
              <button
                type="button"
                onClick={() => setSuccess(false)}
                className="text-xs font-bold underline hover:text-white/80 transition"
              >
                Cadastrar outro e-mail
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Campo E-mail com borda suave translúcida como no print */}
              <div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-mail"
                  disabled={loading}
                  className="w-full h-12 px-4 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/30 focus:border-white text-white placeholder-white/70 text-sm font-medium outline-none transition-all shadow-inner"
                />
              </div>

              {/* Select Área de Interesse com as categorias reais */}
              <div className="relative">
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  disabled={loading}
                  className="w-full h-12 px-4 pr-10 rounded-xl bg-white/10 hover:bg-white/15 focus:bg-white/20 border border-white/30 focus:border-white text-white text-sm font-medium outline-none appearance-none transition-all cursor-pointer"
                >
                  <option value="" className="text-gray-900 bg-white">
                    Área de interesse
                  </option>
                  {areas.map((cat) => (
                    <option key={cat} value={cat} className="text-gray-900 bg-white">
                      {cat}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-white/80">
                  <ChevronDown className="h-4 w-4" />
                </div>
              </div>

              {/* Texto Legal com link para Política de Privacidade */}
              <p className="text-[11px] sm:text-xs text-white/90 leading-normal">
                Ao enviar este formulário, declaro que li e aceito a{' '}
                <Link
                  to="/comunidade/configuracoes#privacidade"
                  className="underline hover:text-white transition font-medium"
                >
                  Política de Privacidade
                </Link>
                .
              </p>

              {/* Botão Roxo Escuro / Fiel ao Screenshot 1 */}
              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-auto min-w-[140px] px-8 h-12 rounded-xl bg-[#9333ea] hover:bg-[#7e22ce] active:bg-[#6b21a8] text-white font-extrabold text-xs sm:text-sm tracking-wider uppercase transition-all shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: '#9333ea' }}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>ENVIANDO...</span>
                    </>
                  ) : (
                    <span>{buttonText}</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

export default NewsletterBand
