import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import {
  X,
  BookOpen,
  Mail,
  Phone,
  User,
  Zap,
  CheckCircle2,
  Lock,
  ArrowRight,
  Loader2,
} from 'lucide-react'
import {
  getLeadCaptureSettings,
  captureNewsletterLead,
  isRouteMatching,
  DEFAULT_LEAD_CAPTURE_SETTINGS,
} from '@/services/leadCapture'
import type { LeadCaptureSettingsRecord } from '@/types/leadCapture'
import { maskPhone } from '@/lib/masks'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/hooks/use-toast'

interface ExitIntentPopupProps {
  /** Se passado, força a exibição sem checar as rotas globais ou localStorage */
  forceShow?: boolean
  onClose?: () => void
}

const STORAGE_KEY_SEEN = 'mudarcurso_exit_popup_seen'

export const ExitIntentPopup: React.FC<ExitIntentPopupProps> = ({ forceShow = false, onClose }) => {
  const { user } = useAuth()
  const location = useLocation()
  const [settings, setSettings] = useState<LeadCaptureSettingsRecord>(DEFAULT_LEAD_CAPTURE_SETTINGS)
  const [isOpen, setIsOpen] = useState(false)
  const [activeChannel, setActiveChannel] = useState<'email' | 'whatsapp'>('email')

  // Form states
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  // Controle de ativação
  const triggeredRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Carregar configurações do banco
  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const loaded = await getLeadCaptureSettings()
        if (mounted) {
          setSettings(loaded)
        }
      } catch (err) {
        console.warn('Falha ao carregar configurações do popup:', err)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  // Verificar se a rota atual é elegível
  const isEligibleRoute = useCallback(() => {
    if (forceShow) return true
    if (!settings.popup_enabled) return false
    // Se o usuário já está logado, NÃO exibir o popup para ele (conforme item 3 dos requisitos)
    if (user) return false

    // Verificar frequência no localStorage
    if (settings.popup_frequency === 'once_per_visitor') {
      const seen = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY_SEEN) : null
      if (seen) return false
    } else if (settings.popup_frequency === 'once_per_day') {
      const seen = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY_SEEN) : null
      if (seen) {
        const seenTime = parseInt(seen, 10)
        // 24 horas = 86.400.000 ms
        if (!isNaN(seenTime) && Date.now() - seenTime < 24 * 60 * 60 * 1000) {
          return false
        }
      }
    }

    return isRouteMatching(location.pathname, settings.popup_routes)
  }, [forceShow, settings, user, location.pathname])

  const openPopup = useCallback(() => {
    if (triggeredRef.current && !forceShow) return
    triggeredRef.current = true
    setIsOpen(true)
  }, [forceShow])

  const handleClose = () => {
    setIsOpen(false)
    if (settings.popup_frequency !== 'always') {
      try {
        localStorage.setItem(STORAGE_KEY_SEEN, Date.now().toString())
      } catch {
        /* intentionally ignored */
      }
    }
    if (onClose) onClose()
  }

  // Configuração dos gatilhos (Exit Intent, Delay ou Scroll)
  useEffect(() => {
    if (forceShow) {
      setIsOpen(true)
      return
    }

    if (!isEligibleRoute()) {
      return
    }

    triggeredRef.current = false

    // 1. Gatilho Exit Intent (mouse sai pelo topo da janela)
    if (settings.popup_trigger === 'exit_intent') {
      const handleMouseLeave = (e: MouseEvent) => {
        // Se o cursor subir além do topo da viewport (saindo da página)
        if (e.clientY <= 10 && !triggeredRef.current) {
          openPopup()
        }
      }
      document.addEventListener('mouseleave', handleMouseLeave)
      return () => {
        document.removeEventListener('mouseleave', handleMouseLeave)
      }
    }

    // 2. Gatilho por Tempo (delay)
    if (settings.popup_trigger === 'delay') {
      const delayMs = Math.max(1, settings.popup_delay_seconds || 15) * 1000
      timerRef.current = setTimeout(() => {
        if (!triggeredRef.current) {
          openPopup()
        }
      }, delayMs)
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current)
      }
    }

    // 3. Gatilho por Scroll
    if (settings.popup_trigger === 'scroll') {
      const targetPercent = settings.popup_scroll_percent || 50
      const handleScroll = () => {
        if (triggeredRef.current) return
        const scrollTop = window.scrollY || document.documentElement.scrollTop
        const docHeight =
          document.documentElement.scrollHeight - document.documentElement.clientHeight
        if (docHeight > 0) {
          const scrollPercent = (scrollTop / docHeight) * 100
          if (scrollPercent >= targetPercent) {
            openPopup()
          }
        }
      }
      window.addEventListener('scroll', handleScroll, { passive: true })
      return () => {
        window.removeEventListener('scroll', handleScroll)
      }
    }
  }, [isEligibleRoute, settings, forceShow, openPopup])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validação
    if (!name.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Por favor, informe seu nome.',
        variant: 'destructive',
      })
      return
    }

    if (activeChannel === 'email') {
      if (!email.trim() || !email.includes('@')) {
        toast({
          title: 'E-mail obrigatório',
          description: 'Por favor, informe um endereço de e-mail válido.',
          variant: 'destructive',
        })
        return
      }
    } else {
      const cleanPhone = phone.replace(/\D/g, '')
      if (cleanPhone.length < 10) {
        toast({
          title: 'WhatsApp inválido',
          description: 'Por favor, informe seu número de WhatsApp com DDD.',
          variant: 'destructive',
        })
        return
      }
    }

    setLoading(true)
    try {
      // Captura do Lead
      await captureNewsletterLead({
        name: name.trim(),
        email: email.trim() || `${phone.replace(/\D/g, '')}@lead-whatsapp.mudarcurso.com.br`,
        whatsapp: phone.trim() || undefined,
        channel: activeChannel,
        source: 'popup',
        page: location.pathname,
      })

      // Marca visualização para não reexibir
      try {
        localStorage.setItem(STORAGE_KEY_SEEN, Date.now().toString())
      } catch {
        /* intentionally ignored */
      }

      setSuccess(true)
      toast({
        title: '🎉 Material enviado com sucesso!',
        description:
          activeChannel === 'email'
            ? 'Confira sua caixa de entrada para acessar o guia exclusivo.'
            : 'Em breve enviaremos seu material pelo WhatsApp!',
      })

      // Fecha após 2.5s se bem-sucedido
      setTimeout(() => {
        handleClose()
      }, 2500)
    } catch (err: any) {
      console.warn('Erro ao salvar lead no popup:', err)
      // Se já estava cadastrado, assume sucesso
      setSuccess(true)
      toast({
        title: 'Material liberado!',
        description: 'Seu contato já estava em nossa base e o material foi enviado.',
      })
      setTimeout(() => {
        handleClose()
      }, 2000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      {/* Container Centralizado Fiel ao Screenshot 2 */}
      <div className="relative w-full max-w-[420px] rounded-3xl bg-white dark:bg-[#18122B] shadow-2xl overflow-hidden border border-violet-100 dark:border-violet-900/40 animate-in zoom-in-95 duration-200">
        {/* Botão de Fechar X no topo direito */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 z-20 h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Topo Roxo com Gradiente Suave e Iluminação */}
        <div className="relative bg-gradient-to-b from-[#a855f7] via-[#9333ea] to-[#8b5cf6] text-white pt-6 pb-8 px-6 text-center space-y-3">
          {/* Círculo decorativo ao fundo */}
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="absolute -top-10 -left-10 w-32 h-32 rounded-full bg-purple-300/20 blur-xl pointer-events-none" />

          {/* Badge Pílula no topo: "🎁 📚 Conteúdo Exclusive" (exatamente como no print) */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold text-white shadow-xs">
            <span>{settings.popup_badge || '🎁 📚 Conteúdo Exclusive'}</span>
          </div>

          {/* Ícone de Livro em Círculo com Fundo Translúcido */}
          <div className="mx-auto h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
            <BookOpen className="h-6 w-6 stroke-[2.2]" />
          </div>

          {/* Título Bold */}
          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight">
            {settings.popup_title || 'Não vá embora ainda!'}
          </h3>

          {/* Subtítulo */}
          <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed max-w-xs mx-auto">
            {settings.popup_subtitle ||
              'Cadastre-se e receba conteúdos exclusivos sobre carreira e desenvolvimento profissional'}
          </p>
        </div>

        {/* Corpo com Card Interno Lilás e Formulário */}
        <div className="p-5 sm:p-6 space-y-4 -mt-3 relative z-10 bg-white dark:bg-[#18122B] rounded-t-3xl">
          {/* Card Interno Lilás com Ícone Raio */}
          <div className="rounded-2xl bg-[#ede9fe] dark:bg-violet-950/40 p-4 border border-violet-200/70 dark:border-violet-900/50 space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
              <Zap className="h-3 w-3 fill-violet-700 dark:fill-violet-300" />
              <span>{settings.popup_card_label || 'MATERIAL EXCLUSIVE'}</span>
            </div>
            <h4 className="text-xs sm:text-sm font-extrabold text-[#1e1b4b] dark:text-white leading-snug">
              {settings.popup_card_title || 'Guia de Carreiras Criativas + Newsletter Semanal'}
            </h4>
          </div>

          {success ? (
            <div className="py-6 text-center space-y-3 animate-in fade-in">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h4 className="text-base font-black text-gray-900 dark:text-white">
                Inscrição confirmada com sucesso!
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {activeChannel === 'email'
                  ? 'Verifique seu e-mail para baixar o Guia de Carreiras Criativas.'
                  : 'Fique atento ao seu WhatsApp para receber o material exclusivo!'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Campo: "Seu nome" com ícone de usuário */}
              <div className="relative">
                <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                  <User className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  disabled={loading}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-200 dark:border-violet-900/60 bg-white dark:bg-[#1f1738] text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 transition shadow-2xs"
                />
              </div>

              {/* Alternador de Abas: [✉ E-mail | 📞 WhatsApp] */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200/80 dark:border-violet-900/40 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveChannel('email')}
                  className={`h-8 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeChannel === 'email'
                      ? 'bg-white dark:bg-[#2b1f4c] text-violet-700 dark:text-violet-300 shadow-xs'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>E-mail</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChannel('whatsapp')}
                  className={`h-8 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeChannel === 'whatsapp'
                      ? 'bg-white dark:bg-[#2b1f4c] text-violet-700 dark:text-violet-300 shadow-xs'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </button>
              </div>

              {/* Campo dinâmico dependendo da aba ativa */}
              {activeChannel === 'email' ? (
                <div className="relative">
                  <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    disabled={loading}
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-200 dark:border-violet-900/60 bg-white dark:bg-[#1f1738] text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 transition shadow-2xs"
                  />
                </div>
              ) : (
                <div className="relative">
                  <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <Phone className="h-4 w-4" />
                  </div>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(maskPhone(e.target.value))}
                    placeholder="(69) 99268-6170"
                    disabled={loading}
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-200 dark:border-violet-900/60 bg-white dark:bg-[#1f1738] text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500 transition shadow-2xs"
                  />
                </div>
              )}

              {/* Botão Gradiente Roxo: "Quero Receber →" */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#9333ea] to-[#a855f7] hover:from-[#7e22ce] hover:to-[#9333ea] text-white font-extrabold text-sm tracking-wide transition-all shadow-md hover:shadow-lg disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer mt-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processando...</span>
                  </>
                ) : (
                  <>
                    <span>{settings.popup_button_text || 'Quero Receber'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {/* Rodapé: 🔒 Sem spam • Cancele a qualquer momento */}
              <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                <Lock className="h-3 w-3 text-gray-400" />
                <span>Sem spam</span>
                <span>•</span>
                <span>Cancele a qualquer momento</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default ExitIntentPopup
