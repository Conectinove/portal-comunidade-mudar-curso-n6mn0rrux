import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth, translatedFieldErrors } from '@/contexts/AuthContext'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { cn } from '@/lib/utils'
import { claimReferralCode, lookupReferralCode, recordSignupTracking } from '@/services/community'
import pb from '@/lib/pocketbase/client'
import type { ReferralLookupResult } from '@/types/community'
import { Gift } from 'lucide-react'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'
import { getHomePageLoginCards, type LoginCardItem, DEFAULT_LOGIN_CARDS } from '@/services/homePage'

export default function Login() {
  const { user, loading, login, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem('comunidade-tema')
    return stored ? stored === 'dark' : false
  })

  // Cards configuráveis do login via app_settings
  const [loginCards, setLoginCards] = useState<LoginCardItem[]>(DEFAULT_LOGIN_CARDS)

  // Suporte a código de indicação via URL (?ref=CODIGO)
  const [refCode, setRefCode] = useState('')
  const [referrerInfo, setReferrerInfo] = useState<ReferralLookupResult | null>(null)

  useEffect(() => {
    getHomePageLoginCards()
      .then((cards) => {
        if (cards && cards.length > 0) {
          setLoginCards(cards)
        }
      })
      .catch((err) => {
        console.warn('Erro ao carregar cards do login:', err)
      })
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const refParam = params.get('ref')
    if (refParam?.trim()) {
      const codeClean = refParam.trim().toUpperCase()
      setRefCode(codeClean)
      setMode('signup') // se veio por indicação, abre em modo cadastro
      lookupReferralCode(codeClean).then((info) => {
        if (info && info.valid) {
          setReferrerInfo(info)
        }
      })
    }

    const modeParam = params.get('mode')
    if (modeParam === 'signup' || modeParam === 'cadastro') {
      setMode('signup')
    } else if (modeParam === 'login' || modeParam === 'entrar') {
      setMode('login')
    }
  }, [location.search])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('comunidade-tema', dark ? 'dark' : 'light')
  }, [dark])

  if (loading)
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <LoaderCircle className="h-8 w-8 animate-spin text-violet-500" />
      </div>
    )
  if (user)
    return (
      <Navigate to={(location.state as { from?: string } | null)?.from || '/comunidade'} replace />
    )

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})
    setGeneralError('')
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await signUp({ name, email, password })

        // Captura de tracking de origem de cadastro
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
        } catch (trackingErr) {
          console.warn('Aviso ao registrar tracking de cadastro:', trackingErr)
        }

        // Se houver indicação, reivindicar bônus de XP após cadastro
        if (refCode.trim()) {
          try {
            const claimResult = await claimReferralCode(refCode.trim())
            if (claimResult && claimResult.success) {
              toast.success('+20 XP de boas-vindas!', {
                description: `Você foi indicado por ${claimResult.referrer_name || 'um amigo'} e começou ganhando +20 XP no Planner 360!`,
                duration: 6000,
              })
            }
          } catch (refErr) {
            console.warn('Aviso ao aplicar indicação:', refErr)
          }
        }
      }
      navigate((location.state as { from?: string } | null)?.from || '/comunidade', {
        replace: true,
      })
    } catch (error) {
      const errors = translatedFieldErrors(error)
      setFieldErrors(errors)
      if (Object.keys(errors).length === 0) {
        const message = getErrorMessage(error)
        setGeneralError(
          /auth|identity|password|failed to authenticate/i.test(message)
            ? 'E-mail ou senha incorretos. Confira os dados e tente novamente.'
            : 'Não foi possível continuar. Confira seus dados e tente novamente.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next)
    setFieldErrors({})
    setGeneralError('')
  }

  return (
    <main className="login-shell">
      <button
        className="theme-float"
        onClick={() => setDark((value) => !value)}
        aria-label="Alternar Tema"
      >
        {dark ? <Sun /> : <Moon />}
        <span>Alternar Tema</span>
      </button>

      <section className="login-card">
        <div className="login-art">
          <div className="relative z-10 max-w-lg">
            <div className="flex items-center gap-3">
              <BrandLogo variant="white" size="lg" interactive={true} />
            </div>
            <p className="overline mt-12 !text-[#F472B6] font-bold tracking-widest">
              {BRAND_INFO.taglineUpper}
            </p>
            <h1 className="font-display font-black tracking-tight text-white mt-4">
              Mudar é
              <br />
              o verbo.
              <br />
              <span className="text-[#F472B6]">Sua nova rota.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-[#C4B5FD]">
              Descubra maneiras criativas de gerar renda. Formação prática, certificações e uma
              comunidade ativa para acelerar a sua evolução profissional.
            </p>
            <div className="mt-10 grid gap-3 sm:grid-cols-3">
              {loginCards.map((card, idx) => (
                <div
                  className="login-benefit border-white/10 bg-white/5 text-white flex flex-col justify-between hover:bg-white/10 transition p-3.5"
                  key={card.id || idx}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xl">{card.icon || '🚀'}</span>
                      {card.badge && (
                        <span className="rounded-full bg-pink-500/20 px-2 py-0.5 text-[9px] font-black text-pink-300 border border-pink-500/30">
                          {card.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-xs text-white leading-tight">{card.title}</h3>
                  </div>
                  {card.subtitle && (
                    <p className="mt-2 text-[11px] text-[#C4B5FD] leading-snug line-clamp-2">
                      {card.subtitle}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
          <i className="login-orb login-orb-one" />
          <i className="login-orb login-orb-two" />
        </div>

        <div className="login-form-panel">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <BrandLogo variant="responsive" size="md" interactive={true} />
            </div>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40">
              <GraduationCap />
            </span>

            {/* Badge de Indicação */}
            {mode === 'signup' && referrerInfo && (
              <div className="mt-4 rounded-2xl border border-pink-200 bg-gradient-to-br from-pink-50 via-purple-50 to-violet-50 p-3.5 text-xs shadow-xs dark:border-pink-900/40 dark:bg-pink-950/20 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 text-white shrink-0 shadow-xs">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-black text-pink-700 dark:text-pink-300 block text-xs truncate">
                      Você foi convidado por {referrerInfo.referrer_name}!
                    </span>
                    <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                      🎁 +20 XP de boas-vindas garantidos ao criar sua conta
                    </span>
                  </div>
                </div>
                {referrerInfo.custom_invite_message && (
                  <p className="rounded-xl border border-pink-200/60 bg-white/80 p-2.5 text-[11px] italic text-muted-foreground dark:bg-white/5 dark:border-white/10 leading-relaxed">
                    “{referrerInfo.custom_invite_message}”
                  </p>
                )}
              </div>
            )}

            <h2 className="mt-5 text-3xl font-black tracking-tight">
              {mode === 'login' ? 'Que bom ter você aqui!' : 'Comece sua nova jornada'}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {mode === 'login'
                ? 'Entre para acompanhar seu progresso na comunidade.'
                : 'Crie sua conta e conheça pessoas na mesma jornada.'}
            </p>

            <div className="mt-8 grid grid-cols-2 rounded-full bg-violet-50 p-1 dark:bg-white/5">
              <button
                className={cn('auth-tab', mode === 'login' && 'active')}
                onClick={() => switchMode('login')}
              >
                Entrar
              </button>
              <button
                className={cn('auth-tab', mode === 'signup' && 'active')}
                onClick={() => switchMode('signup')}
              >
                Criar conta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              {mode === 'signup' && (
                <label className="field-label">
                  <span>Nome</span>
                  <div className="field-with-icon">
                    <UserRound />
                    <Input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Como devemos chamar você?"
                      aria-invalid={Boolean(fieldErrors.name)}
                    />
                  </div>
                  {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
                </label>
              )}
              <label className="field-label">
                <span>E-mail</span>
                <div className="field-with-icon">
                  <Mail />
                  <Input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="voce@exemplo.com"
                    aria-invalid={Boolean(fieldErrors.email || fieldErrors.identity)}
                  />
                </div>
                {(fieldErrors.email || fieldErrors.identity) && (
                  <small className="field-error">{fieldErrors.email || fieldErrors.identity}</small>
                )}
              </label>
              {mode === 'signup' && (
                <label className="field-label">
                  <div className="flex items-center justify-between">
                    <span>Código de Indicação (opcional)</span>
                    {referrerInfo && (
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                        ✓ Bônus +20 XP ativo
                      </span>
                    )}
                  </div>
                  <div className="field-with-icon">
                    <Gift />
                    <Input
                      value={refCode}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase().trim()
                        setRefCode(val)
                        if (val.length >= 4) {
                          lookupReferralCode(val).then((info) => {
                            if (info && info.valid) setReferrerInfo(info)
                            else setReferrerInfo(null)
                          })
                        } else {
                          setReferrerInfo(null)
                        }
                      }}
                      placeholder="Ex: JMHENZ-Y0ZQ"
                      className="font-mono"
                    />
                  </div>
                  <small className="text-[11px] text-muted-foreground">
                    Ganhe <strong>+20 XP de boas-vindas</strong> inserindo o código do seu amigo.
                  </small>
                </label>
              )}

              <label className="field-label">
                <span>Senha</span>
                <div className="field-with-icon">
                  <LockKeyhole />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={mode === 'signup' ? 'Pelo menos 5 caracteres' : 'Sua senha'}
                    aria-invalid={Boolean(fieldErrors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <small className="field-error">{fieldErrors.password}</small>
                )}
              </label>

              {generalError && (
                <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 dark:bg-red-950/30">
                  {generalError}
                </p>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="gradient-button h-12 w-full text-base"
              >
                {submitting ? <LoaderCircle className="mr-2 h-5 w-5 animate-spin" /> : null}
                {mode === 'login' ? 'Entrar' : 'Criar conta'}
                {!submitting && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>

            <p className="mt-7 text-center text-sm text-muted-foreground">
              {mode === 'login' ? 'Ainda não faz parte?' : 'Já possui uma conta?'}{' '}
              <button
                className="font-extrabold text-violet-600 hover:underline"
                onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
              >
                {mode === 'login' ? 'Criar conta' : 'Entrar'}
              </button>
            </p>

            <div className="mt-6 pt-4 border-t border-violet-100/80 dark:border-[#2e285d] text-center text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground/80">{BRAND_INFO.legalEntity}</span>
              <p className="text-[10px] text-[#C4B5FD] mt-1 font-medium">{BRAND_INFO.tagline}</p>
              <a
                href={`mailto:${BRAND_INFO.contactEmail}`}
                className="font-bold text-[#7C3AED] dark:text-[#C4B5FD] hover:underline mt-1 inline-block"
              >
                {BRAND_INFO.contactEmail}
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
