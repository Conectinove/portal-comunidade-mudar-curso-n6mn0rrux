import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  ExternalLink,
  GraduationCap,
  LoaderCircle,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Smartphone,
  User,
} from 'lucide-react'
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'

import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth, translatedFieldErrors } from '@/contexts/AuthContext'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { cn } from '@/lib/utils'
import { maskPhone } from '@/lib/masks'
import { claimReferralCode, lookupReferralCode, recordSignupTracking } from '@/services/community'
import pb from '@/lib/pocketbase/client'
import type { ReferralLookupResult } from '@/types/community'
import { Gift } from 'lucide-react'
import { ThemeCustomizer } from '@/components/common/ThemeCustomizer'

const WHATSAPP_SUPPORT_URL =
  'https://wa.me/5569992680811?text=Ol%C3%A1%21+Preciso+de+ajuda+com+o+meu+acesso+ao+Portal+MudarCurso.'

export default function Login() {
  const { user, loading, login, signUp, requestPasswordReset } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Destino pós-login: prioriza ?redirect= (ex.: /login?redirect=/comunidade/premium),
  // depois location.state.from (PrivateRoute), e por fim /comunidade.
  const postLoginTarget =
    new URLSearchParams(location.search).get('redirect') ||
    (location.state as { from?: string } | null)?.from ||
    '/comunidade'

  // Tabs: 'entrar' | 'criar-conta'
  const [tab, setTab] = useState<'entrar' | 'criar-conta'>('entrar')

  // Form fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Loading & error states
  const [submitting, setSubmitting] = useState(false)
  const [magicLinkLoading, setMagicLinkLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState<'google' | 'facebook' | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')

  // Modal de Recuperação de Senha
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetLoading, setResetLoading] = useState(false)

  // Suporte a código de indicação via URL (?ref=CODIGO)
  const [refCode, setRefCode] = useState('')
  const [referrerInfo, setReferrerInfo] = useState<ReferralLookupResult | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const refParam = params.get('ref')
    if (refParam?.trim()) {
      const codeClean = refParam.trim().toUpperCase()
      setRefCode(codeClean)
      setTab('criar-conta')
      lookupReferralCode(codeClean).then((info) => {
        if (info && info.valid) {
          setReferrerInfo(info)
        }
      })
    }

    const modeParam = params.get('mode')
    if (modeParam === 'signup' || modeParam === 'cadastro' || modeParam === 'criar-conta') {
      setTab('criar-conta')
    } else if (modeParam === 'login' || modeParam === 'entrar') {
      setTab('entrar')
    }
  }, [location.search])

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#150a2e]">
        <LoaderCircle className="h-10 w-10 animate-spin text-violet-400" />
      </div>
    )
  }

  if (user) {
    return <Navigate to={postLoginTarget} replace />
  }

  const switchTab = (next: 'entrar' | 'criar-conta') => {
    setTab(next)
    setFieldErrors({})
    setGeneralError('')
  }

  // Submissão do formulário principal (Entrar ou Criar Nova Conta)
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFieldErrors({})
    setGeneralError('')

    const errors: Record<string, string> = {}
    if (!email.trim()) {
      errors.email = 'Informe o seu e-mail de acesso.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Informe um e-mail válido.'
    }

    if (!password) {
      errors.password = 'Informe sua senha de acesso.'
    } else if (tab === 'criar-conta' && password.length < 8) {
      errors.password = 'A senha deve conter no mínimo 8 dígitos.'
    }

    if (tab === 'criar-conta' && !name.trim()) {
      errors.name = 'Informe o seu nome completo.'
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    try {
      if (tab === 'entrar') {
        await login(email.trim(), password)
      } else {
        await signUp({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim() ? phone.trim() : undefined,
        })

        // Tracking opcional de cadastro
        try {
          const params = new URLSearchParams(window.location.search)
          const utmSource = params.get('utm_source') || undefined
          const origemParam = params.get('origem') || undefined
          const utmCampaign = params.get('utm_campaign') || undefined
          const docReferrer = typeof document !== 'undefined' ? document.referrer : ''
          const originPath = window.location.pathname + window.location.search

          let detectedSource = utmSource || origemParam
          if (!detectedSource) {
            if (docReferrer) {
              try {
                const refUrl = new URL(docReferrer)
                detectedSource = refUrl.hostname.replace('www.', '')
              } catch {
                detectedSource = docReferrer.slice(0, 50)
              }
            } else {
              detectedSource = 'Direto'
            }
          }

          const currentUserId = pb.authStore.record?.id
          await recordSignupTracking({
            user: currentUserId,
            user_email: email.trim().toLowerCase(),
            user_name: name.trim(),
            source: detectedSource,
            utm_source: utmSource || origemParam,
            utm_campaign: utmCampaign,
            origin_path: originPath,
            referrer: docReferrer || undefined,
          })

          // Disparar conversão Google Ads (Cadastro de Conta)
          import('@/services/googleAdsService')
            .then((m) => m.googleAdsService.trackAccountRegistrationConversion())
            .catch(() => {})

          // Disparar conversão Facebook Ads (CompleteRegistration)
          import('@/services/facebookAdsService')
            .then((m) =>
              m.facebookAdsService.trackRegistration({
                email: email.trim().toLowerCase(),
                phone: phone.trim() || undefined,
                method: 'Email and Password',
              }),
            )
            .catch(() => {})
        } catch (trackingErr) {
          console.warn('Aviso ao registrar tracking de cadastro:', trackingErr)
        }

        // Se veio por indicação de amigo
        if (refCode.trim()) {
          try {
            const claimResult = await claimReferralCode(refCode.trim())
            if (claimResult && claimResult.success) {
              toast.success('+20 XP de boas-vindas!', {
                description: `Você foi indicado por ${claimResult.referrer_name || 'um amigo'} e começou ganhando +20 XP!`,
                duration: 6000,
              })
            }
          } catch (refErr) {
            console.warn('Aviso ao aplicar indicação:', refErr)
          }
        }
      }

      navigate(postLoginTarget, { replace: true })
    } catch (error) {
      const translated = translatedFieldErrors(error)
      const rawMsg = getErrorMessage(error)

      if (Object.keys(translated).length > 0) {
        setFieldErrors(translated)
      } else if (/auth|identity|password|failed to authenticate/i.test(rawMsg)) {
        setGeneralError('E-mail ou senha incorretos. Confira os dados e tente novamente.')
      } else if (/already exists|unique/i.test(rawMsg)) {
        setFieldErrors({ email: 'Este e-mail já está em uso no portal.' })
      } else {
        setGeneralError('Não foi possível continuar. Confira seus dados e tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Magic link: enviar link de acesso sem senha
  const handleMagicLink = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors((prev) => ({
        ...prev,
        email: 'Digite um e-mail válido acima para receber o link de acesso.',
      }))
      toast.error('Informe seu e-mail de acesso no campo acima.')
      return
    }

    setMagicLinkLoading(true)
    try {
      // Tenta requestOTP via PocketBase (suportado em v0.22+/v0.36 quando configurado)
      const usersCol = pb.collection('users')
      if (
        typeof (usersCol as unknown as { requestOTP?: (e: string) => Promise<unknown> })
          .requestOTP === 'function'
      ) {
        await (usersCol as unknown as { requestOTP: (e: string) => Promise<unknown> }).requestOTP(
          email.trim(),
        )
        toast.success('Link de acesso direto gerado!', {
          description: `Verifique a caixa de entrada de ${email.trim()} para acessar o portal sem senha.`,
          duration: 6000,
        })
      } else {
        // Fallback: se o backend não tiver authOTP configurado com SMTP
        toast.info('Acesso por link em configuração', {
          description:
            'O serviço de login sem senha requer verificação adicional no servidor. Por favor, utilize seu e-mail e senha cadastrados ou clique em "Esqueceu a senha?".',
          duration: 6000,
        })
      }
    } catch (err) {
      const msg = getErrorMessage(err)
      console.warn('Magic link attempt:', msg)
      toast.info('Login sem senha temporariamente indisponível', {
        description:
          'Utilize sua senha de acesso ou solicite a recuperação de senha. Se precisar de ajuda, fale com a tutoria no WhatsApp.',
        duration: 6000,
      })
    } finally {
      setMagicLinkLoading(false)
    }
  }

  // Social Login: Google / Facebook via fluxo nativo pb.collection('users').authWithOAuth2
  const handleSocialAuth = async (provider: 'google' | 'facebook') => {
    const providerName = provider === 'google' ? 'Google' : 'Facebook'
    setSocialLoading(provider)
    setGeneralError('')
    try {
      // Chama o fluxo real do SDK PocketBase para o provedor
      const authData = await pb.collection('users').authWithOAuth2({ provider })
      if (authData?.record) {
        toast.success(`Bem-vindo! Login com ${providerName} realizado com sucesso.`)
        navigate(postLoginTarget, { replace: true })
      }
    } catch (error: any) {
      const msg = getErrorMessage(error)
      const errStatus = error?.status || error?.statusCode || 0
      console.warn(`OAuth ${provider} response:`, { status: errStatus, message: msg, error })

      // Se o usuário cancelou ou fechou a janela do popup
      const isPopupClosed =
        /closed|cancel|popup|aborted/i.test(msg) || error?.isAbort || error?.name === 'AbortError'

      if (isPopupClosed) {
        toast.info(`Autenticação com ${providerName} cancelada.`)
        return
      }

      // Se o provedor não estiver configurado no backend (ex: 400 Failed to authenticate / provider not found / get_auth_config vazio)
      const isNotConfigured =
        errStatus === 400 ||
        errStatus === 404 ||
        /not enabled|not configured|missing provider|invalid provider|failed to authenticate/i.test(
          msg,
        ) ||
        !msg

      if (isNotConfigured) {
        toast.info(`Login com ${providerName} em configuração`, {
          description: `O provedor ${providerName} ainda não foi ativado no painel da aplicação. Por favor, utilize seu e-mail e senha para acessar.`,
          duration: 7000,
        })
        setGeneralError(
          `O acesso com ${providerName} está em homologação. Por favor, entre com seu e-mail e senha abaixo.`,
        )
      } else {
        toast.error(`Falha ao autenticar com ${providerName}.`, {
          description: msg || 'Tente novamente ou utilize seu e-mail e senha.',
        })
      }
    } finally {
      setSocialLoading(null)
    }
  }

  // Recuperação de senha
  const handleOpenResetModal = () => {
    setResetEmail(email.trim())
    setResetModalOpen(true)
  }

  const handleSendResetPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (!resetEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      toast.error('Informe um e-mail válido para recuperação.')
      return
    }

    setResetLoading(true)
    try {
      const res = await requestPasswordReset(resetEmail.trim())
      if (res.success) {
        toast.success('Solicitação de redefinição enviada!', {
          description: `Se o e-mail ${resetEmail.trim()} estiver cadastrado, você receberá as instruções de redefinição.`,
          duration: 6000,
        })
        setResetModalOpen(false)
      } else {
        const msg = getErrorMessage(res.error)
        console.warn('Password reset error:', msg)
        toast.info('Solicitação registrada', {
          description:
            'Caso não receba o e-mail em instantes, o envio via SMTP pode estar pendente de liberação. Fale com a tutoria no WhatsApp para suporte imediato.',
          duration: 7000,
        })
        setResetModalOpen(false)
      }
    } catch (err) {
      console.warn('Password reset err:', err)
      toast.error('Não foi possível enviar o e-mail no momento. Fale com a tutoria no WhatsApp.')
    } finally {
      setResetLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-[#150a2e] flex flex-col justify-between overflow-x-hidden text-slate-100">
      {/* Padrão de pontilhado sutil no fundo escuro */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(168, 85, 247, 0.45) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />

      {/* Brilho radial de fundo sutil */}
      <div
        className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full bg-violet-600/15 blur-[140px]"
        aria-hidden="true"
      />

      {/* Botão flutuante de acessibilidade/tema no canto superior */}
      <div className="theme-float">
        <ThemeCustomizer align="end" />
      </div>

      {/* Área central com o Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-[500px] animate-fade-in-up">
          {/* Card Principal Branco com barra gradiente no topo */}
          <div className="relative overflow-hidden rounded-[26px] bg-white text-slate-900 shadow-[0_24px_70px_rgba(0,0,0,0.45)] border border-white/60">
            {/* Barra gradiente violeta → rosa no topo */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#6B03ED] via-[#9333EA] to-[#EC4899]" />

            <div className="px-6 py-7 sm:px-9 sm:py-8">
              {/* Logo / Ícone de Chapéu com anel violeta e pingente rosa */}
              <div className="flex justify-center">
                <div className="relative inline-flex items-center justify-center">
                  <div className="h-16 w-16 rounded-[22px] bg-gradient-to-br from-[#9333EA] via-[#7C3AED] to-[#DB2777] p-0.5 shadow-lg shadow-violet-500/30 flex items-center justify-center">
                    <div className="h-full w-full rounded-[20px] bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] flex items-center justify-center">
                      <GraduationCap className="h-8 w-8 text-white stroke-[2.2]" />
                    </div>
                  </div>
                  {/* Pingente / badge de anel neon no canto inferior direito */}
                  <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-white flex items-center justify-center shadow-md">
                    <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-tr from-[#EC4899] to-[#F472B6]" />
                  </span>
                </div>
              </div>

              {/* Badge "PORTAL MUDAR CURSO • ACESSO SEGURO" */}
              <div className="mt-4 flex justify-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-50/90 border border-violet-200/80 px-3.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#6B03ED]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6B03ED]" />
                  <span>PORTAL MUDAR CURSO • ACESSO SEGURO</span>
                </div>
              </div>

              {/* Título & Subtítulo */}
              <div className="mt-3 text-center">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 font-display">
                  {tab === 'entrar' ? 'Acesso ao Portal' : 'Criar Nova Conta'}
                </h1>
                <p className="mt-1.5 text-xs sm:text-[13px] text-slate-500 leading-snug">
                  {tab === 'entrar'
                    ? 'Entre com suas credenciais de aluno, professor, afiliado ou administrador.'
                    : 'Cadastre-se gratuitamente para ingressar nos cursos e trilhas profissionalizantes.'}
                </p>
              </div>

              {/* Alerta de Indicação (se houver refCode na URL) */}
              {tab === 'criar-conta' && referrerInfo && (
                <div className="mt-4 rounded-xl border border-pink-200 bg-pink-50/80 p-3 text-xs flex items-center gap-2.5">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-pink-500 text-white shrink-0">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <strong className="block text-pink-700 font-bold truncate">
                      Indicado por {referrerInfo.referrer_name}!
                    </strong>
                    <span className="text-[11px] text-violet-700 font-medium">
                      +20 XP de bônus garantidos ao concluir o cadastro
                    </span>
                  </div>
                </div>
              )}

              {/* Abas Alternadoras: "Entrar" / "Criar Conta" */}
              <div className="mt-5 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => switchTab('entrar')}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all',
                    tab === 'entrar'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900',
                  )}
                >
                  <Lock className="h-3.5 w-3.5 text-[#6B03ED]" />
                  <span>Entrar</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('criar-conta')}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition-all',
                    tab === 'criar-conta'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900',
                  )}
                >
                  <User className="h-3.5 w-3.5 text-[#6B03ED]" />
                  <span>Criar Conta</span>
                </button>
              </div>

              {/* Formulário */}
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                {/* Campo: NOME COMPLETO (apenas na aba Criar Conta) */}
                {tab === 'criar-conta' && (
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700">
                      <User className="h-3.5 w-3.5 text-[#6B03ED]" />
                      <span>Nome Completo</span>
                    </label>
                    <Input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Como gostaria de ser chamado"
                      className={cn(
                        'h-11 rounded-xl bg-slate-50/70 border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-violet-500',
                        fieldErrors.name && 'border-red-400 bg-red-50/30',
                      )}
                      aria-invalid={Boolean(fieldErrors.name)}
                    />
                    {fieldErrors.name && (
                      <p className="text-[11px] font-bold text-red-500">{fieldErrors.name}</p>
                    )}
                  </div>
                )}

                {/* Campo: E-MAIL DE ACESSO / SEU E-MAIL */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-[#6B03ED]" />
                    <span>{tab === 'entrar' ? 'E-mail de Acesso' : 'Seu E-mail'}</span>
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    autoComplete="email"
                    className={cn(
                      'h-11 rounded-xl bg-slate-50/70 border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-violet-500',
                      fieldErrors.email && 'border-red-400 bg-red-50/30',
                    )}
                    aria-invalid={Boolean(fieldErrors.email)}
                  />
                  {fieldErrors.email && (
                    <p className="text-[11px] font-bold text-red-500">{fieldErrors.email}</p>
                  )}
                </div>

                {/* Campo: WHATSAPP (OPCIONAL) (apenas na aba Criar Conta) */}
                {tab === 'criar-conta' && (
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" />
                      <span>WhatsApp (Opcional)</span>
                    </label>
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(maskPhone(e.target.value))}
                      placeholder="(00) 00000-0000"
                      className="h-11 rounded-xl bg-slate-50/70 border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-violet-500"
                    />
                  </div>
                )}

                {/* Campo: SENHA / SENHA DE ACESSO (MÍNIMO 8 DÍGITOS) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700">
                      <Lock className="h-3.5 w-3.5 text-[#6B03ED]" />
                      <span>
                        {tab === 'entrar' ? 'Senha' : 'Senha de Acesso (Mínimo 8 dígitos)'}
                      </span>
                    </label>
                    {tab === 'entrar' && (
                      <button
                        type="button"
                        onClick={handleOpenResetModal}
                        className="text-xs font-bold text-[#6B03ED] hover:underline"
                      >
                        Esqueceu a senha?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={tab === 'entrar' ? 'current-password' : 'new-password'}
                      className={cn(
                        'h-11 rounded-xl bg-slate-50/70 border-slate-200 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-violet-500',
                        fieldErrors.password && 'border-red-400 bg-red-50/30',
                      )}
                      aria-invalid={Boolean(fieldErrors.password)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1"
                      aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="text-[11px] font-bold text-red-500">{fieldErrors.password}</p>
                  )}
                </div>

                {/* Mensagem geral de erro */}
                {generalError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-bold text-red-600">
                    {generalError}
                  </div>
                )}

                {/* Botão Principal: "Acessar Conta" ou "Concluir Cadastro e Ingressar" */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#DB2777] hover:from-[#6D28D9] hover:to-[#BE185D] text-white font-black text-sm tracking-wide shadow-md shadow-violet-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                  ) : tab === 'entrar' ? (
                    <>
                      <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                      <span>Acessar Conta</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 stroke-[2.5]" />
                      <span>Concluir Cadastro e Ingressar</span>
                    </>
                  )}
                </button>
              </form>

              {/* Divisor: OUTRAS OPÇÕES DE INGRESSAR */}
              <div className="relative my-6 text-center">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-400">
                    OUTRAS OPÇÕES DE INGRESSAR
                  </span>
                </div>
              </div>

              {/* Card "Entrar por link no e-mail (sem senha)" - visível na aba Entrar */}
              {tab === 'entrar' && (
                <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 text-left transition hover:border-violet-200">
                  <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-black text-slate-900">
                    <Sparkles className="h-4 w-4 text-[#9333EA]" />
                    <span>Entrar por link no e-mail (sem senha)</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                    Enviamos um link de acesso direto para o seu e-mail. Você clica e entra no
                    portal sem digitar senha.
                  </p>
                  <button
                    type="button"
                    onClick={handleMagicLink}
                    disabled={magicLinkLoading}
                    className="mt-3 w-full h-10 rounded-xl bg-white border border-violet-200 hover:bg-violet-50/60 text-xs font-bold text-[#6B03ED] transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-60"
                  >
                    {magicLinkLoading ? (
                      <LoaderCircle className="h-4 w-4 animate-spin text-[#6B03ED]" />
                    ) : (
                      <>
                        <Mail className="h-3.5 w-3.5 text-[#6B03ED]" />
                        <span>Receber link de acesso</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Botões Sociais: Google & Facebook */}
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Continuar com Google */}
                <button
                  type="button"
                  onClick={() => handleSocialAuth('google')}
                  disabled={socialLoading !== null}
                  className="h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 text-xs font-bold text-slate-700 transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-60"
                >
                  {socialLoading === 'google' ? (
                    <LoaderCircle className="h-4 w-4 animate-spin text-slate-500" />
                  ) : (
                    <>
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>Continuar com Google</span>
                    </>
                  )}
                </button>

                {/* Continuar com Facebook */}
                <button
                  type="button"
                  onClick={() => handleSocialAuth('facebook')}
                  disabled={socialLoading !== null}
                  className="h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 text-xs font-bold text-slate-700 transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-60"
                >
                  {socialLoading === 'facebook' ? (
                    <LoaderCircle className="h-4 w-4 animate-spin text-[#1877F2]" />
                  ) : (
                    <>
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="#1877F2"
                        aria-hidden="true"
                      >
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                      <span>Continuar com Facebook</span>
                    </>
                  )}
                </button>
              </div>

              {/* Botão: Pedir Acesso via WhatsApp Oficial */}
              <a
                href={WHATSAPP_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 w-full h-11 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-700 text-xs sm:text-[13px] font-bold transition flex items-center justify-center gap-2 shadow-xs"
              >
                {/* Ícone de Balão de WhatsApp */}
                <svg className="h-4 w-4 fill-emerald-600" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.861.174.086.275.072.376-.044.101-.116.433-.506.549-.68.116-.173.231-.144.39-.086s1.011.477 1.184.564.289.13.332.202c.043.073.043.419-.101.824zm-3.392-10.416c-5.518 0-10 4.482-10 10 0 1.764.46 3.422 1.264 4.868l-1.303 4.764 4.887-1.282c1.394.761 2.986 1.19 4.652 1.19 5.518 0 10-4.482 10-10 0-5.518-4.482-10-10-10zm0 18.2c-1.488 0-2.934-.395-4.2-1.144l-.301-.179-2.898.76.773-2.825-.196-.312c-.822-1.308-1.258-2.828-1.258-4.385 0-4.521 3.679-8.2 8.2-8.2 4.521 0 8.2 3.679 8.2 8.2 0 4.522-3.679 8.201-8.2 8.201z" />
                </svg>
                <span>Pedir Acesso via WhatsApp Oficial</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>

              {/* Linha de suporte: "Dúvidas com SMS ou ativação de celular? Fale com a tutoria no WhatsApp." */}
              <div className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10.5px] sm:text-[11px] text-slate-400">
                <Smartphone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  Dúvidas com SMS ou ativação de celular?{' '}
                  <a
                    href={WHATSAPP_SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-violet-600 hover:underline"
                  >
                    Fale com a tutoria no WhatsApp.
                  </a>
                </span>
              </div>
            </div>
          </div>

          {/* Links no rodapé abaixo do card branco */}
          <footer className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-violet-200/80">
            <button
              type="button"
              onClick={handleOpenResetModal}
              className="hover:text-white transition"
            >
              Esqueci minha senha
            </button>
            <span className="text-violet-400/40">•</span>
            <a
              href={WHATSAPP_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition"
            >
              Suporte ao Aluno
            </a>
            <span className="text-violet-400/40">•</span>
            <Link to="/" className="hover:text-white transition">
              Página Inicial
            </Link>
          </footer>
        </div>
      </main>

      {/* Modal / Dialog de Recuperação de Senha */}
      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="sm:max-w-md bg-white text-slate-900 border-violet-100 rounded-2xl">
          <form onSubmit={handleSendResetPassword}>
            <DialogHeader>
              <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-[#6B03ED]">
                <Lock className="h-6 w-6" />
              </div>
              <DialogTitle className="text-center text-xl font-black text-slate-900 font-display">
                Recuperar Senha de Acesso
              </DialogTitle>
              <DialogDescription className="text-center text-xs text-slate-500">
                Digite o e-mail cadastrado na sua conta. Se houver cadastro ativo, enviaremos o link
                de redefinição imediatamente.
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-2">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                Seu e-mail cadastrado
              </label>
              <Input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                required
                className="h-11 rounded-xl bg-slate-50 border-slate-200 text-sm text-slate-900 focus-visible:bg-white"
              />
            </div>

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={resetLoading}
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] hover:from-[#6D28D9] hover:to-[#DB2777] text-white text-xs font-black shadow-md shadow-violet-500/20 flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {resetLoading ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Mail className="h-3.5 w-3.5" />
                    <span>Enviar Link de Recuperação</span>
                  </>
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
