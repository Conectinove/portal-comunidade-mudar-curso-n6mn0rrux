import { useState, useMemo, useRef, useEffect, FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  CreditCard,
  QrCode,
  FileText,
  Printer,
  Copy,
  ExternalLink,
  Lock,
  ArrowRight,
  ArrowLeft,
  GraduationCap,
  Users,
  AlertTriangle,
  RefreshCw,
  PhoneCall,
  Check,
  Sliders,
  ChevronDown,
  Gift,
  Flame,
  User,
  Mail,
  Fingerprint,
  Tag,
  X,
  MessageSquareText,
  Receipt,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Surface } from '@/components/community/CommunityUI'
import {
  submitPublicCheckout,
  recordCheckoutLead,
  getCheckoutSettings,
  validateCoupon,
  backendUrl,
} from '@/services/community'
import { DEFAULT_CHECKOUT_CONFIG } from '@/components/admin/AdminCheckoutTab'
import type {
  PublicCheckoutResponse,
  CheckoutSettingsRecord,
  CouponValidationResult,
  CourseRecord,
} from '@/types/community'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'

function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`
}

function isValidCpf(raw: string): boolean {
  const cpf = raw.replace(/\D/g, '')
  if (cpf.length !== 11) return false
  if (/^(\d)\1{10}$/.test(cpf)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (10 - i)
  }
  let rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  if (rev !== parseInt(cpf.charAt(9), 10)) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (11 - i)
  }
  rev = 11 - (sum % 11)
  if (rev === 10 || rev === 11) rev = 0
  return rev === parseInt(cpf.charAt(10), 10)
}

export default function CheckoutSerpro() {
  const { slug } = useParams<{ slug?: string }>()
  const [searchParams] = useSearchParams()
  const cursoParam = (searchParams.get('curso') || '').trim()
  const effectiveSlug = (cursoParam || slug || 'serpro').trim()

  const { user } = useAuth()
  const [selectedCourse, setSelectedCourse] = useState<CourseRecord | null>(null)
  const [availableCourses, setAvailableCourses] = useState<CourseRecord[]>([])
  const isAdmin = user?.role === 'admin'

  // Configurações do checkout
  const [config, setConfig] = useState<CheckoutSettingsRecord>({
    id: '',
    ...DEFAULT_CHECKOUT_CONFIG,
    slug: effectiveSlug,
  })
  const [loadingConfig, setLoadingConfig] = useState(true)

  // Dados do formulário
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [includeBump, setIncludeBump] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<PublicCheckoutResponse | null>(null)

  // Cupom de Desconto
  const [couponInput, setCouponInput] = useState('')
  const [validatingCoupon, setValidatingCoupon] = useState(false)
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null)

  // Estados de cópia
  const [copiedPix, setCopiedPix] = useState(false)
  const [copiedBoleto, setCopiedBoleto] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)

  // Seleção de método de pagamento (6 modos explícitos)
  type PaymentMode =
    | 'pix'
    | 'pix_parcelado'
    | 'boleto'
    | 'boleto_parcelado'
    | 'cartao'
    | 'cartao_parcelado'

  const [paymentMode, setPaymentMode] = useState<PaymentMode>('pix')

  // Dropdown de parcelamento (para métodos parcelados: índice relativo às parcelas disponíveis)
  const [isInstallmentOpen, setIsInstallmentOpen] = useState(false)
  const [selectedInstallmentIndex, setSelectedInstallmentIndex] = useState(0)

  // Rastreamento automático de lead
  const lastRecordedEmail = useRef<string>('')

  // Carregar lista de cursos do catálogo para permitir seleção / troca
  useEffect(() => {
    let mounted = true
    async function loadCourses() {
      try {
        const res = await pb.collection('courses').getFullList<CourseRecord>({
          filter: 'active = true',
          sort: 'title',
          requestKey: null,
        })
        if (mounted && res && res.length > 0) {
          setAvailableCourses(res)
        }
      } catch (err) {
        console.warn('Erro ao carregar cursos para o checkout:', err)
      }
    }
    void loadCourses()
    return () => {
      mounted = false
    }
  }, [])

  // Carregar configurações dinâmicas por slug e resolver o curso selecionado
  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoadingConfig(true)

        // 1. Tentar buscar curso pelo effectiveSlug (id, slug exato ou título)
        let foundCourse: CourseRecord | null = null
        if (effectiveSlug && effectiveSlug !== 'serpro') {
          try {
            foundCourse = await pb
              .collection('courses')
              .getFirstListItem<CourseRecord>(
                `id = "${effectiveSlug}" || slug = "${effectiveSlug}"`,
              )
          } catch {
            try {
              const list = await pb.collection('courses').getList<CourseRecord>(1, 1, {
                filter: `title ~ "${effectiveSlug}" || slug ~ "${effectiveSlug}"`,
              })
              if (list.items.length > 0) foundCourse = list.items[0]
            } catch {
              /* fallback */
            }
          }
        }

        // 2. Buscar configurações de checkout_settings
        const data = await getCheckoutSettings(effectiveSlug)
        if (mounted) {
          if (data) {
            setConfig({
              ...DEFAULT_CHECKOUT_CONFIG,
              ...data,
              benefits: Array.isArray(data.benefits)
                ? data.benefits
                : DEFAULT_CHECKOUT_CONFIG.benefits,
            })
          } else if (foundCourse) {
            // Se tem curso mas não tem checkout_settings específico, personalizar título e imagem
            const coursePrice = Number(foundCourse.price) > 0 ? Number(foundCourse.price) : 497
            const coverUrl = foundCourse.course_cover
              ? pb.files.getUrl(foundCourse, foundCourse.course_cover)
              : ''
            setConfig((prev) => ({
              ...prev,
              ...DEFAULT_CHECKOUT_CONFIG,
              slug: foundCourse?.slug || effectiveSlug,
              course_slug: foundCourse?.slug || effectiveSlug,
              product_title: foundCourse?.title || prev.product_title,
              product_description:
                foundCourse?.description ||
                `Acesso completo ao curso ${foundCourse?.title}, materiais, suporte com Donna e certificado oficial.`,
              product_image_url: coverUrl || prev.product_image_url,
              promo_price: coursePrice,
              original_price: Math.max(coursePrice * 2, 597),
            }))
          } else {
            // Fallback genérico mantendo o slug
            setConfig((prev) => ({
              ...prev,
              slug: effectiveSlug,
            }))
          }

          if (foundCourse) {
            setSelectedCourse(foundCourse)
          }
        }
      } catch (err) {
        console.warn('Falha ao obter checkout_settings:', err)
      } finally {
        if (mounted) setLoadingConfig(false)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [effectiveSlug])

  // Timer regressivo (ex.: 15 minutos / 13:38 estilo screenshot)
  const [timeLeft, setTimeLeft] = useState<number>(() => {
    return (config.countdown_duration_minutes || 15) * 60
  })

  useEffect(() => {
    if (config.countdown_duration_minutes) {
      setTimeLeft(config.countdown_duration_minutes * 60)
    }
  }, [config.countdown_duration_minutes])

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formattedMinutes = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const formattedSeconds = String(timeLeft % 60).padStart(2, '0')

  // Preço base e cálculo de parcelamento
  const promoPrice = Number(config.promo_price) || 297
  const originalPrice = Number(config.original_price) || 597
  const bumpPrice = config.bump_enabled ? Number(config.bump_price) || 9.9 : 0

  // Cálculo do desconto pelo cupom
  const discountAmount = useMemo(() => {
    if (!appliedCoupon || !appliedCoupon.valid) return 0
    if (appliedCoupon.discount_type === 'percentage') {
      const val = appliedCoupon.discount_value || 0
      return Math.round(((promoPrice * val) / 100) * 100) / 100
    }
    return Math.min(promoPrice, appliedCoupon.discount_value || 0)
  }, [appliedCoupon, promoPrice])

  const effectiveBasePrice = Math.max(1, promoPrice - discountAmount)
  const totalPrice = Math.max(1, includeBump ? effectiveBasePrice + bumpPrice : effectiveBasePrice)

  const maxInstallments = Math.max(1, Math.min(12, Number(config.max_installments) || 10))
  const interestFree = Math.max(1, Number(config.interest_free_installments) || 6)
  const monthlyRate = (Number(config.monthly_interest_rate) || 1.99) / 100

  // Gera todas as opções do dropdown com base no totalPrice
  const installmentOptions = useMemo(() => {
    const options = []
    const priceToFinance = totalPrice
    for (let i = 1; i <= maxInstallments; i++) {
      if (i === 1) {
        options.push({
          times: 1,
          value: priceToFinance,
          label: `1x de R$ ${priceToFinance.toFixed(2).replace('.', ',')}`,
          tag: 'à vista',
          isInterestFree: true,
        })
      } else if (i <= interestFree) {
        const val = priceToFinance / i
        options.push({
          times: i,
          value: val,
          label: `${i}x de R$ ${val.toFixed(2).replace('.', ',')}`,
          tag: 'sem juros',
          isInterestFree: true,
        })
      } else {
        // Amortização Price
        const factor = Math.pow(1 + monthlyRate, i)
        const pmt = (priceToFinance * (monthlyRate * factor)) / (factor - 1)
        options.push({
          times: i,
          value: pmt,
          label: `${i}x de R$ ${pmt.toFixed(2).replace('.', ',')}`,
          tag: `(${config.monthly_interest_rate || '1,99'}% a.m.)`,
          isInterestFree: false,
        })
      }
    }
    return options
  }, [totalPrice, maxInstallments, interestFree, monthlyRate, config.monthly_interest_rate])

  // Determina se o modo atual é parcelável
  const isInstallmentMode =
    paymentMode === 'pix_parcelado' ||
    paymentMode === 'boleto_parcelado' ||
    paymentMode === 'cartao_parcelado'

  // Opções de parcelas para os modos parcelados (2x até maxInstallments)
  const installmentChoices = useMemo(() => {
    return installmentOptions.filter((opt) => opt.times >= 2)
  }, [installmentOptions])

  // Parcela ativa: se parcelado usa a opção do dropdown (mínimo 2x); se à vista usa 1x
  const selectedInstallment = useMemo(() => {
    if (!isInstallmentMode) {
      return (
        installmentOptions[0] || {
          times: 1,
          value: totalPrice,
          label: `1x de R$ ${totalPrice.toFixed(2).replace('.', ',')}`,
          tag: 'à vista',
          isInterestFree: true,
        }
      )
    }
    return (
      installmentChoices[selectedInstallmentIndex] || installmentChoices[0] || installmentOptions[0]
    )
  }, [
    isInstallmentMode,
    installmentChoices,
    selectedInstallmentIndex,
    installmentOptions,
    totalPrice,
  ])

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase()
    if (!code) {
      toast.error('Digite o código do cupom de desconto.')
      return
    }
    setValidatingCoupon(true)
    try {
      const res = await validateCoupon({
        code,
        course_slug: config.course_slug || effectiveSlug,
        price: promoPrice,
      })
      if (res.valid) {
        setAppliedCoupon(res)
        toast.success(`Cupom ${res.code} aplicado com sucesso!`)
      } else {
        toast.error(res.message || 'Cupom inválido ou expirado.')
      }
    } catch (err) {
      toast.error('Erro ao validar cupom de desconto.')
    } finally {
      setValidatingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponInput('')
    toast.info('Cupom removido.')
  }

  const handleBlurEmail = () => {
    const trimmed = email.trim().toLowerCase()
    if (trimmed && trimmed.includes('@') && trimmed !== lastRecordedEmail.current) {
      lastRecordedEmail.current = trimmed
      recordCheckoutLead({
        email: trimmed,
        name: name.trim() || undefined,
        course_slug: config.course_slug || effectiveSlug,
      }).catch((e) => console.warn('Aviso: falha ao registrar checkout lead:', e))
    }
  }

  const isCpfValid = useMemo(() => {
    if (!cpf) return null
    return isValidCpf(cpf)
  }, [cpf])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!name.trim() || name.trim().length < 3) {
      toast.error('Informe seu nome completo.')
      return
    }

    if (!email.trim() || !email.includes('@')) {
      toast.error('Informe um e-mail válido para receber o acesso.')
      return
    }

    if (!isCpfValid) {
      toast.error('CPF inválido. Por favor, confira os números digitados.')
      return
    }

    setSubmitting(true)
    try {
      // Registrar/atualizar lead
      recordCheckoutLead({
        email: email.trim().toLowerCase(),
        name: name.trim(),
        course_slug: config.course_slug || effectiveSlug,
      }).catch(() => {})

      // Mapear modo para método de pagamento do gateway
      // Para parcelados com boleto/pix parcelado usa BOLETO (carnê Asaas).
      // Cartão parcelado ou à vista pode usar CREDIT_CARD / UNDEFINED.
      let backendPaymentMethod = 'UNDEFINED'
      if (paymentMode === 'pix') backendPaymentMethod = 'PIX'
      else if (paymentMode === 'pix_parcelado') backendPaymentMethod = 'BOLETO'
      else if (paymentMode === 'boleto') backendPaymentMethod = 'BOLETO'
      else if (paymentMode === 'boleto_parcelado') backendPaymentMethod = 'BOLETO'
      else if (paymentMode === 'cartao') backendPaymentMethod = 'CREDIT_CARD'
      else if (paymentMode === 'cartao_parcelado') backendPaymentMethod = 'CREDIT_CARD'

      const resp = await submitPublicCheckout({
        name: name.trim(),
        email: email.trim(),
        cpf: cpf.trim(),
        course_slug: config.course_slug || effectiveSlug,
        checkout_slug: effectiveSlug,
        include_order_bump: includeBump,
        bump_price: bumpPrice,
        coupon_code: appliedCoupon?.code || undefined,
        installment_count: isInstallmentMode ? selectedInstallment.times : 1,
        installment_value: isInstallmentMode ? selectedInstallment.value : totalPrice,
        payment_method: backendPaymentMethod,
      })
      setResult(resp)

      // Disparos automáticos de conversão nos canais configurados (Google Ads + Facebook Ads)
      if (typeof window !== 'undefined') {
        const orderValue = Number(resp.amount || 0)
        const txId = resp.asaas?.payment_id || resp.access_code || `serpro_${Date.now()}`
        const courseName = config.product_title || 'Curso SERPRO'

        import('@/services/googleAdsService')
          .then((m) =>
            m.googleAdsService.trackPurchaseConversion({
              transactionId: txId,
              value: orderValue,
              currency: 'BRL',
            }),
          )
          .catch(() => {})

        import('@/services/facebookAdsService')
          .then((m) =>
            m.facebookAdsService.trackPurchase({
              value: orderValue,
              orderId: txId,
              currency: 'BRL',
              contentName: courseName,
            }),
          )
          .catch(() => {})

        import('@/services/portalAnalyticsService')
          .then((m) =>
            m.trackCheckoutPurchase({
              orderId: txId,
              productTitle: courseName,
              value: orderValue,
              currency: 'BRL',
              paymentMethod: selectedInstallment.times > 1 ? 'boleto' : 'pix',
            }),
          )
          .catch(() => {})
      }

      toast.success('Inscrição registrada com sucesso!')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível processar a matrícula no momento.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const copyToClipboard = (text: string, type: 'pix' | 'boleto' | 'code') => {
    navigator.clipboard.writeText(text)
    if (type === 'pix') {
      setCopiedPix(true)
      setTimeout(() => setCopiedPix(false), 2500)
    } else if (type === 'boleto') {
      setCopiedBoleto(true)
      setTimeout(() => setCopiedBoleto(false), 2500)
    } else {
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2500)
    }
    toast.success('Copiado para a área de transferência!')
  }

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950 text-foreground transition-colors duration-200">
      {/* 1. BARRA SUPERIOR "CHECKOUT SEGURO" ESTILO SCREENSHOT */}
      <header className="border-b bg-card/95 backdrop-blur sticky top-0 z-40 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/curso/serpro"
              className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Voltar"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <BrandLogo variant="responsive" size="sm" />
            <div className="hidden sm:flex items-center gap-2 border-l pl-3 border-border/80">
              <span className="text-base font-black tracking-tight text-foreground">
                {config.header_title || 'Checkout Seguro'}
              </span>
              {config.published === false && (
                <Badge
                  variant="outline"
                  className="border-amber-400 text-amber-600 bg-amber-50 dark:bg-amber-950/40 text-[10px] font-bold"
                >
                  Rascunho
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* BOTÃO "EDIÇÃO AVANÇADA" (VISÍVEL SOMENTE PARA ADMIN) */}
            {isAdmin && (
              <Link
                to="/comunidade/admin"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 transition-colors shadow-xs"
              >
                <Sliders className="h-3.5 w-3.5 text-violet-600" />
                <span>Edição avançada</span>
                <Badge className="bg-gradient-to-r from-violet-600 to-pink-500 text-white text-[9px] font-black px-1.5 py-0 h-4">
                  Admin
                </Badge>
              </Link>
            )}

            {/* SELO DE PROVA SOCIAL: "47 comprando agora" */}
            {config.show_social_proof && (
              <div className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-xl border">
                <Users className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                <span>{config.social_proof_text || '47 comprando agora'}</span>
              </div>
            )}

            {/* SELO DADOS PROTEGIDOS */}
            {config.show_security_badge && (
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Lock className="h-3.5 w-3.5 text-emerald-500" />
                <span>{config.security_badge_text || 'Dados protegidos'}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* BANNER PROMOCIONAL SUPERIOR (ROSA/LILÁS CLARO) */}
      {config.show_promo_banner && (
        <div className="w-full bg-gradient-to-r from-pink-50 via-purple-50 to-violet-50 dark:from-pink-950/30 dark:via-purple-950/20 dark:to-violet-950/30 border-b border-pink-100 dark:border-pink-900/40 py-2.5 px-4 text-center">
          <p className="text-xs sm:text-[13px] font-extrabold text-violet-900 dark:text-violet-200 flex items-center justify-center gap-1.5 flex-wrap">
            {config.promo_banner_text ||
              '🎉 Oferta especial · Grátis · Assinatura · PIX · Cartão · Boleto — todas as formas de pagamento em um só lugar'}
          </p>
        </div>
      )}

      {/* CONTEÚDO PRINCIPAL */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {result ? (
          /* TELA DE SUCESSO APÓS MATRÍCULA */
          <div className="max-w-3xl mx-auto space-y-6">
            <Surface className="p-6 md:p-8 space-y-4 bg-gradient-to-tr from-violet-900 to-indigo-900 text-white rounded-3xl shadow-xl relative overflow-hidden">
              <div className="relative z-10 space-y-3">
                <Badge className="bg-emerald-500 text-white text-xs font-black uppercase tracking-wider px-3 py-1">
                  Matrícula Solicitada com Sucesso
                </Badge>
                <h1 className="text-2xl md:text-3xl font-black text-white">
                  Parabéns, {name.split(' ')[0]}! Sua vaga no curso está reservada.
                </h1>
                <p className="text-xs text-violet-200 leading-relaxed max-w-2xl">
                  Seu código de acesso único foi gerado. Assim que o pagamento for confirmado pelo
                  gateway Asaas, suas aulas, materiais e certificado serão liberados automaticamente
                  na sua tela pública do aluno.
                </p>

                {/* Código de Acesso */}
                <div className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-violet-300 block">
                      Seu Código Único de Acesso:
                    </span>
                    <span className="text-lg md:text-xl font-mono font-black text-pink-300">
                      {result.access_code}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(result.access_code, 'code')}
                      className="rounded-xl text-xs font-bold bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      {copiedCode ? (
                        <Check className="h-3.5 w-3.5 mr-1" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 mr-1" />
                      )}
                      Copiar Código
                    </Button>
                    <Link
                      to={`/aluno/${result.access_code}`}
                      target="_blank"
                      className="gradient-button text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1 shrink-0"
                    >
                      Ver Minha Tela do Aluno <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </Surface>

            {/* Formas de Pagamento Asaas */}
            {result.asaas.is_configured && result.asaas.is_available ? (
              <Surface className="p-6 md:p-8 space-y-6">
                <div>
                  <h2 className="text-lg font-black flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-emerald-500" />
                    Escolha Como Pagar (R$ {Number(result.amount).toFixed(2).replace('.', ',')})
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {result.included_bump && (
                      <span className="text-emerald-600 font-bold block mb-1">
                        ✓ Inclui Oferta Especial / Order Bump (+ R${' '}
                        {Number(result.bump_price || 0)
                          .toFixed(2)
                          .replace('.', ',')}
                        )
                      </span>
                    )}
                    Pagamento 100% processado pelo Asaas com liberação imediata via Pix.
                  </p>
                </div>

                <Tabs defaultValue="pix" className="space-y-4">
                  <TabsList className="grid grid-cols-3 h-auto p-1.5 rounded-2xl bg-violet-100/60 dark:bg-violet-950/40">
                    <TabsTrigger
                      value="pix"
                      className="rounded-xl font-bold text-xs py-2.5 gap-1.5"
                    >
                      <QrCode className="h-4 w-4 text-emerald-500" />
                      Pix (Instantâneo)
                    </TabsTrigger>
                    <TabsTrigger
                      value="boleto"
                      className="rounded-xl font-bold text-xs py-2.5 gap-1.5"
                    >
                      <FileText className="h-4 w-4 text-violet-500" />
                      Boleto Bancário
                    </TabsTrigger>
                    <TabsTrigger
                      value="cartao"
                      className="rounded-xl font-bold text-xs py-2.5 gap-1.5"
                    >
                      <CreditCard className="h-4 w-4 text-pink-500" />
                      Cartão / Fatura
                    </TabsTrigger>
                  </TabsList>

                  {/* Pix */}
                  <TabsContent value="pix" className="space-y-4">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row items-center gap-5">
                        {result.asaas.pix_qr_code ? (
                          <div className="bg-white p-3 rounded-2xl shadow-md border shrink-0">
                            <img
                              src={`data:image/png;base64,${result.asaas.pix_qr_code}`}
                              alt="QR Code Pix"
                              className="h-44 w-44 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs p-4 text-center shrink-0">
                            Abra o link da fatura para o QR Code dinâmico
                          </div>
                        )}

                        <div className="space-y-3 flex-1 w-full">
                          <h4 className="font-extrabold text-sm text-emerald-900 dark:text-emerald-200">
                            Pague com Pix e libere suas aulas agora
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Abra o app do seu banco, escolha a opção{' '}
                            <strong>Pix Copia e Cola</strong> ou leia o QR Code ao lado. A
                            compensação é automática em menos de 1 minuto!
                          </p>

                          {result.asaas.pix_copy_paste ? (
                            <div className="space-y-2">
                              <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                                Código Pix Copia e Cola:
                              </label>
                              <div className="flex items-center gap-2">
                                <Input
                                  readOnly
                                  value={result.asaas.pix_copy_paste}
                                  className="font-mono text-xs rounded-xl bg-background"
                                />
                                <Button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(result.asaas.pix_copy_paste || '', 'pix')
                                  }
                                  className="gradient-button shrink-0 text-xs font-bold rounded-xl"
                                >
                                  {copiedPix ? (
                                    <Check className="h-3.5 w-3.5 mr-1" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5 mr-1" />
                                  )}
                                  {copiedPix ? 'Copiado!' : 'Copiar'}
                                </Button>
                              </div>
                            </div>
                          ) : null}

                          {result.asaas.invoice_url && (
                            <a
                              href={result.asaas.invoice_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 underline pt-1"
                            >
                              Abrir fatura completa no Asaas <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Boleto & Carnê */}
                  <TabsContent value="boleto" className="space-y-4">
                    <div className="rounded-2xl border p-5 space-y-4 bg-muted/20">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-black text-sm">
                            {result.installments && result.installments.length > 1
                              ? `Carnê Asaas (${result.installments.length} boletos gerados)`
                              : result.installment_count && result.installment_count > 1
                                ? `Carnê Asaas (${result.installment_count} boletos)`
                                : 'Boleto Bancário Asaas'}
                          </h4>
                          {result.installments && result.installments.length > 1 && (
                            <Badge className="bg-emerald-600 text-white text-[10px] font-black uppercase">
                              {result.installments.length}x de R${' '}
                              {Number(
                                result.installment_value || result.installments[0]?.value || 0,
                              )
                                .toFixed(2)
                                .replace('.', ',')}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {result.installments && result.installments.length > 1
                            ? `Carnê completo com ${result.installments.length} parcelas mensais emitidas pelo Asaas. Você pode imprimir cada boleto ou abrir o carnê completo.`
                            : config.bank_slip_note ||
                              'Boleto à vista com vencimento em até 5 dias úteis. Acesso liberado após a compensação.'}
                        </p>
                      </div>

                      {/* Lista de Parcelas do Carnê (se parcelado > 1) */}
                      {result.installments && result.installments.length > 1 ? (
                        <div className="space-y-3 pt-2">
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-xs font-bold text-foreground">
                              Boletos do Carnê ({result.installments.length} parcelas):
                            </span>
                            {result.asaas.installment_id && (
                              <a
                                href={backendUrl(
                                  `/backend/v1/asaas/installments/${result.asaas.installment_id}/payment-book`,
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-200 transition-colors"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Imprimir Todos os Boletos (Carnê)
                              </a>
                            )}
                          </div>

                          <div className="divide-y divide-border/60 border rounded-2xl bg-card overflow-hidden">
                            {result.installments.map((inst, idx) => {
                              const num = inst.installment_number || idx + 1
                              const total =
                                inst.installment_count || result.installments?.length || 1
                              const valFormatted = Number(inst.value || 0)
                                .toFixed(2)
                                .replace('.', ',')
                              const dueFormatted = inst.due_date
                                ? new Date(inst.due_date).toLocaleDateString('pt-BR')
                                : 'A definir'
                              const openUrl =
                                inst.invoice_url || inst.bank_slip_url || result.asaas.invoice_url

                              return (
                                <div
                                  key={inst.id || idx}
                                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-black text-xs text-foreground">
                                        Parcela {num} de {total}
                                      </span>
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          'text-[10px] font-bold',
                                          inst.status === 'RECEIVED' || inst.status === 'CONFIRMED'
                                            ? 'border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                                            : 'border-amber-400 text-amber-600 bg-amber-50 dark:bg-amber-950/40',
                                        )}
                                      >
                                        {inst.status === 'RECEIVED' || inst.status === 'CONFIRMED'
                                          ? 'Recebida ✓'
                                          : 'Pendente'}
                                      </Badge>
                                      {inst.nosso_numero && (
                                        <span className="text-[10px] font-mono text-muted-foreground hidden md:inline">
                                          Nº {inst.nosso_numero}
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                      <span>
                                        Valor:{' '}
                                        <strong className="text-foreground">
                                          R$ {valFormatted}
                                        </strong>
                                      </span>
                                      <span>•</span>
                                      <span>
                                        Vencimento:{' '}
                                        <strong className="text-foreground">{dueFormatted}</strong>
                                      </span>
                                    </div>

                                    {inst.identification_field && (
                                      <div className="pt-1 flex items-center gap-2">
                                        <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[240px] sm:max-w-xs">
                                          {inst.identification_field}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            copyToClipboard(
                                              inst.identification_field || '',
                                              'boleto',
                                            )
                                          }
                                          className="text-[10px] text-violet-600 dark:text-violet-400 hover:underline font-bold"
                                        >
                                          Copiar linha
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {openUrl && (
                                      <a
                                        href={openUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-600 text-white hover:bg-violet-700 shadow-xs transition-colors"
                                      >
                                        <Printer className="h-3.5 w-3.5" />
                                        <span>Boleto / Pagar</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ) : (
                        /* Boleto Único (1x) */
                        <>
                          {result.asaas.bank_slip_code && (
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                                Linha digitável do boleto:
                              </label>
                              <div className="flex items-center gap-2">
                                <Input
                                  readOnly
                                  value={result.asaas.bank_slip_code}
                                  className="font-mono text-xs rounded-xl bg-background"
                                />
                                <Button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(result.asaas.bank_slip_code || '', 'boleto')
                                  }
                                  className="gradient-button shrink-0 text-xs font-bold rounded-xl"
                                >
                                  {copiedBoleto ? (
                                    <Check className="h-3.5 w-3.5 mr-1" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5 mr-1" />
                                  )}
                                  {copiedBoleto ? 'Copiado!' : 'Copiar'}
                                </Button>
                              </div>
                            </div>
                          )}

                          {result.asaas.invoice_url && (
                            <div className="pt-2">
                              <a
                                href={result.asaas.invoice_url}
                                target="_blank"
                                rel="noreferrer"
                                className="gradient-button inline-flex items-center gap-2 text-xs font-bold py-2.5 px-4 rounded-xl"
                              >
                                <FileText className="h-4 w-4" /> Visualizar & Imprimir Boleto em PDF{' '}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </TabsContent>

                  {/* Cartão */}
                  <TabsContent value="cartao" className="space-y-4">
                    <div className="rounded-2xl border p-5 space-y-4 bg-muted/20">
                      <div className="space-y-1">
                        <h4 className="font-black text-sm">Cartão de Crédito via Asaas</h4>
                        <p className="text-xs text-muted-foreground">
                          Pague em até 12x no cartão com total segurança pelo checkout oficial do
                          Asaas.
                        </p>
                      </div>

                      {result.asaas.invoice_url ? (
                        <div className="pt-2">
                          <a
                            href={result.asaas.invoice_url}
                            target="_blank"
                            rel="noreferrer"
                            className="gradient-button inline-flex items-center gap-2 text-xs font-bold py-3 px-5 rounded-xl shadow-lg"
                          >
                            <CreditCard className="h-4 w-4" /> Pagar com Cartão no Checkout Asaas{' '}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </TabsContent>
                </Tabs>
              </Surface>
            ) : (
              <Surface className="p-6 md:p-8 space-y-4 border-amber-300 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/20">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 shrink-0">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-amber-900 dark:text-amber-200">
                      Cobrança online em processamento
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Sua pré-matrícula foi <strong>salva e reservada com sucesso</strong> sob o
                      código{' '}
                      <strong className="font-mono text-foreground">{result.access_code}</strong>.
                    </p>
                  </div>
                </div>
              </Surface>
            )}
          </div>
        ) : (
          /* ESTRUTURA DO SCREENSHOT: 2 COLUNAS */
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* ========================================================= */}
              {/* COLUNA ESQUERDA: DADOS + FORMA DE PGTO / PARCELAMENTO + ORDER BUMP + GARANTIA */}
              {/* ========================================================= */}
              <div className="lg:col-span-7 space-y-6">
                {/* CARD "SEUS DADOS" */}
                <div className="bg-card border rounded-3xl p-6 sm:p-7 shadow-sm space-y-5">
                  <h3 className="text-lg font-black text-foreground">Seus Dados</h3>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1.5">
                        Nome completo
                      </label>
                      <div className="relative">
                        <User className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <Input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Seu nome"
                          className="pl-10 rounded-2xl h-12 text-sm bg-background"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1.5">
                        E-mail
                      </label>
                      <div className="relative">
                        <Mail className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onBlur={handleBlurEmail}
                          placeholder="seu@email.com"
                          className="pl-10 rounded-2xl h-12 text-sm bg-background"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-foreground">CPF</label>
                        {isCpfValid !== null && (
                          <span
                            className={cn(
                              'text-[10px] font-bold',
                              isCpfValid ? 'text-emerald-600' : 'text-red-500',
                            )}
                          >
                            {isCpfValid ? 'CPF válido ✓' : 'CPF incompleto ou inválido'}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <Fingerprint className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <Input
                          value={cpf}
                          onChange={(e) => setCpf(maskCpf(e.target.value))}
                          placeholder="000.000.000-00"
                          className={cn(
                            'pl-10 rounded-2xl h-12 text-sm font-mono bg-background',
                            isCpfValid === false && 'border-red-500 focus-visible:ring-red-400',
                          )}
                          maxLength={14}
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* CARD "FORMA DE PAGAMENTO & PARCELAMENTO COMPLETO" */}
                <div className="bg-card border rounded-3xl p-6 sm:p-7 shadow-sm space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-foreground">Forma de Pagamento</h3>
                    <Badge
                      variant="outline"
                      className="text-[11px] font-bold border-violet-300 text-violet-700 dark:text-violet-300"
                    >
                      Asaas Gateway
                    </Badge>
                  </div>

                  {/* 6 BOTÕES EXPLÍCITOS DE MÉTODO DE PAGAMENTO */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        id: 'pix' as const,
                        label: 'Pix',
                        subtitle: 'À vista instantâneo',
                        badge: 'Liberação imediata',
                        icon: QrCode,
                      },
                      {
                        id: 'pix_parcelado' as const,
                        label: 'Pix Parcelado',
                        subtitle: `Até ${maxInstallments}x no carnê Pix`,
                        badge: 'Sem cartão',
                        icon: QrCode,
                      },
                      {
                        id: 'boleto' as const,
                        label: 'Boleto',
                        subtitle: 'À vista com desconto',
                        badge: 'Compensa em 1-2 dias',
                        icon: Receipt,
                      },
                      {
                        id: 'boleto_parcelado' as const,
                        label: 'Boleto Parcelado',
                        subtitle: `Carnê em até ${maxInstallments}x`,
                        badge: 'Carnê Asaas',
                        icon: Receipt,
                      },
                      {
                        id: 'cartao' as const,
                        label: 'Cartão',
                        subtitle: '1x à vista no crédito',
                        badge: 'Aprovação na hora',
                        icon: CreditCard,
                      },
                      {
                        id: 'cartao_parcelado' as const,
                        label: 'Cartão Parcelado',
                        subtitle: `Em até ${maxInstallments}x no cartão`,
                        badge: `${interestFree}x sem juros`,
                        icon: CreditCard,
                      },
                    ].map((mode) => {
                      const isSelected = paymentMode === mode.id
                      const Icon = mode.icon
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setPaymentMode(mode.id)
                            setIsInstallmentOpen(false)
                          }}
                          className={cn(
                            'p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2 transition-all relative overflow-hidden group',
                            isSelected
                              ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/40 ring-2 ring-violet-500 shadow-sm'
                              : 'border-border/80 bg-background hover:border-violet-300 hover:bg-slate-50/50 dark:hover:bg-slate-900/50',
                          )}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div
                              className={cn(
                                'p-2 rounded-xl transition-colors',
                                isSelected
                                  ? 'bg-violet-600 text-white'
                                  : 'bg-muted text-muted-foreground group-hover:text-foreground',
                              )}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            {isSelected && (
                              <div className="h-5 w-5 rounded-full bg-violet-600 text-white flex items-center justify-center">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </div>
                            )}
                          </div>
                          <div>
                            <span className="text-xs sm:text-sm font-black text-foreground block">
                              {mode.label}
                            </span>
                            <span className="text-[11px] text-muted-foreground block leading-tight mt-0.5">
                              {mode.subtitle}
                            </span>
                          </div>
                          <span
                            className={cn(
                              'text-[9px] font-black uppercase px-2 py-0.5 rounded-md w-fit tracking-wider',
                              isSelected
                                ? 'bg-violet-200 text-violet-900 dark:bg-violet-900/60 dark:text-violet-200'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {mode.badge}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* QUANDO FOR PARCELÁVEL: EXIBE DROPDOWN DE NÚMERO DE PARCELAS */}
                  {isInstallmentMode ? (
                    <div className="pt-2 border-t border-border/80 space-y-2 relative">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-violet-600" />
                          Escolha o número de parcelas:
                        </label>
                        <span className="text-[10px] font-bold text-muted-foreground">
                          Até {maxInstallments}x (sendo {interestFree}x sem juros)
                        </span>
                      </div>

                      {/* Botão Gatilho do Dropdown de Parcelas */}
                      <button
                        type="button"
                        onClick={() => setIsInstallmentOpen(!isInstallmentOpen)}
                        className={cn(
                          'w-full text-left rounded-2xl border p-3.5 bg-background flex items-center justify-between transition-all shadow-xs',
                          isInstallmentOpen
                            ? 'ring-2 ring-violet-500 border-violet-500'
                            : 'hover:border-violet-300',
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <CreditCard className="h-4 w-4 text-violet-600" />
                          <span className="text-sm font-black text-foreground">
                            {selectedInstallment.label}
                          </span>
                          <span
                            className={cn(
                              'text-[10px] font-black px-2.5 py-0.5 rounded-full border',
                              selectedInstallment.isInterestFree
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300',
                            )}
                          >
                            {selectedInstallment.tag}
                          </span>
                        </div>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 text-muted-foreground transition-transform duration-200',
                            isInstallmentOpen && 'rotate-180',
                          )}
                        />
                      </button>

                      {/* MENU SUSPENSO ABERTO COM AS PARCELAS DISPONÍVEIS */}
                      {isInstallmentOpen && (
                        <div className="mt-1 w-full rounded-2xl border border-violet-200 dark:border-violet-800 bg-card shadow-xl overflow-hidden z-20 transition-all divide-y divide-border/60 max-h-64 overflow-y-auto">
                          {installmentChoices.map((opt, idx) => {
                            const isSelected = selectedInstallment.times === opt.times
                            return (
                              <button
                                key={opt.times}
                                type="button"
                                onClick={() => {
                                  setSelectedInstallmentIndex(idx)
                                  setIsInstallmentOpen(false)
                                }}
                                className={cn(
                                  'w-full text-left px-4 py-3 flex items-center justify-between text-xs sm:text-sm font-bold transition-colors',
                                  isSelected
                                    ? 'bg-violet-600 text-white font-black'
                                    : 'hover:bg-violet-50 dark:hover:bg-violet-950/30 text-foreground',
                                )}
                              >
                                <div className="flex items-center gap-2">
                                  {isSelected ? (
                                    <Check className="h-4 w-4 text-white" />
                                  ) : (
                                    <span className="w-4" />
                                  )}
                                  <span>{opt.label}</span>
                                </div>
                                <span
                                  className={cn(
                                    'text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider',
                                    isSelected
                                      ? 'bg-white/20 text-white'
                                      : opt.isInterestFree
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                        : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
                                  )}
                                >
                                  {opt.tag}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      )}

                      <div className="pt-1 text-[11px] text-muted-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>
                          {paymentMode === 'pix_parcelado' &&
                            'Carnê com boletos Pix gerados com QR Code individual por mês.'}
                          {paymentMode === 'boleto_parcelado' &&
                            'Carnê emitido pelo Asaas com código de barras para cada parcela.'}
                          {paymentMode === 'cartao_parcelado' &&
                            'Cobrança recorrente/parcelada com amortização transparente.'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* MODO À VISTA (SEM PARCELAMENTO) */
                    <div className="pt-2 border-t border-border/80 flex items-center justify-between text-xs text-muted-foreground bg-muted/30 p-3 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span className="font-bold text-foreground">
                          Pagamento à vista:{' '}
                          <span className="text-violet-700 dark:text-violet-300 font-black">
                            R$ {totalPrice.toFixed(2).replace('.', ',')}
                          </span>
                        </span>
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-bold">
                        1x sem acréscimo
                      </Badge>
                    </div>
                  )}

                  {/* Nota explicativa de segurança */}
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>
                      {config.bank_slip_note ||
                        'Transação 100% segura processada via Asaas. Acesso liberado após a confirmação.'}
                    </span>
                  </div>
                </div>

                {/* 3. ORDER BUMP: "OFERTA ESPECIAL — LEVE JUNTO" */}
                {config.bump_enabled && (
                  <div
                    onClick={() => setIncludeBump(!includeBump)}
                    className={cn(
                      'rounded-3xl border-2 p-5 sm:p-6 transition-all cursor-pointer relative shadow-sm',
                      includeBump
                        ? 'border-violet-600 bg-violet-100/50 dark:bg-violet-950/40'
                        : 'border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/20 hover:border-violet-400',
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <Badge className="bg-gradient-to-r from-violet-600 to-pink-500 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 w-fit">
                        ⚡ {config.bump_badge || 'Oferta Especial'}
                      </Badge>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground font-bold mr-1.5">
                          Por apenas
                        </span>
                        <span className="text-base sm:text-lg font-black text-violet-700 dark:text-pink-300">
                          R${' '}
                          {Number(config.bump_price || 9.9)
                            .toFixed(2)
                            .replace('.', ',')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={includeBump}
                        onChange={() => {}} // tratado no wrapper onClick
                        className="mt-1 h-5 w-5 rounded-md accent-violet-600 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <h4 className="text-sm font-black text-foreground">
                          {config.bump_title || 'Leve Junto'}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {config.bump_description ||
                            'Adicione uma sessão estratégica de 1h para transformar o curso em um plano de ação.'}
                        </p>
                        {config.bump_highlight_tag && (
                          <div className="pt-1.5 flex items-center gap-1 text-xs font-bold text-violet-700 dark:text-violet-300">
                            <FileText className="h-3.5 w-3.5 text-pink-500" />
                            <span>{config.bump_highlight_tag}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. CARD "GARANTIA DE 7 DIAS" */}
                {config.warranty_enabled && (
                  <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-5 flex items-start gap-4 shadow-xs">
                    <div className="h-10 w-10 rounded-2xl bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-foreground">
                        {config.warranty_title || 'Garantia de 7 dias'}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {config.warranty_text ||
                          'Se não gostar, devolvemos 100% do valor. Sem perguntas.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* ========================================================= */}
              {/* COLUNA DIREITA: IMAGEM + TÍTULO/DESC + BENEFÍCIOS + PREÇO + COUNTDOWN + RESUMO */}
              {/* ========================================================= */}
              <div className="lg:col-span-5 space-y-6">
                {/* CARD DO PRODUTO */}
                <div className="bg-card border rounded-3xl p-6 sm:p-7 shadow-sm space-y-5">
                  {/* Imagem do Produto */}
                  {config.product_image_url && (
                    <div className="overflow-hidden rounded-2xl shadow-sm border">
                      <img
                        src={config.product_image_url}
                        alt={config.product_title || 'Produto'}
                        className="w-full h-44 sm:h-52 object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  {/* Badges de Categoria e Desconto */}
                  <div className="flex items-center gap-2">
                    {config.badge_category && (
                      <Badge className="bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold py-0.5 px-2.5">
                        {config.badge_category}
                      </Badge>
                    )}
                    {config.badge_discount && (
                      <Badge className="bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-bold py-0.5 px-2.5">
                        {config.badge_discount}
                      </Badge>
                    )}
                  </div>

                  {/* Título e Descrição */}
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                        {config.product_title || 'Atendente de Farmácia - SERPRÓ'}
                      </h2>
                    </div>

                    {availableCourses.length > 1 && (
                      <div className="pt-1">
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Ou escolha outro curso do catálogo:
                        </label>
                        <select
                          value={selectedCourse?.id || ''}
                          onChange={(e) => {
                            const found = availableCourses.find((c) => c.id === e.target.value)
                            if (found) {
                              const search = `?curso=${encodeURIComponent(found.slug || found.id)}`
                              window.history.replaceState(
                                null,
                                '',
                                `${window.location.pathname}${search}`,
                              )
                              setSelectedCourse(found)
                              const coursePrice =
                                Number(found.price) > 0 ? Number(found.price) : 497
                              const coverUrl = found.course_cover
                                ? pb.files.getUrl(found, found.course_cover)
                                : ''
                              setConfig((prev) => ({
                                ...prev,
                                slug: found.slug || found.id,
                                course_slug: found.slug || found.id,
                                product_title: found.title || prev.product_title,
                                product_description:
                                  found.description ||
                                  `Acesso completo ao curso ${found.title}, materiais, suporte com Donna e certificado oficial.`,
                                product_image_url: coverUrl || prev.product_image_url,
                                promo_price: coursePrice,
                                original_price: Math.max(coursePrice * 2, 597),
                              }))
                            }
                          }}
                          className="w-full text-xs font-bold rounded-xl border border-input bg-background px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="">Selecione um curso...</option>
                          {availableCourses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title} — R${' '}
                              {Number(c.price || 497)
                                .toFixed(2)
                                .replace('.', ',')}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {config.product_description}
                    </p>
                  </div>

                  {/* Lista de Benefícios com checks verdes */}
                  {(config.benefits || []).length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-border/60">
                      {(config.benefits || []).map((benefit, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-foreground">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span className="leading-snug">{benefit}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Preço Grande com riscado */}
                  <div className="pt-3 border-t border-border/60 flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-black text-foreground tracking-tight">
                      R$ {promoPrice.toFixed(2).replace('.', ',')}
                    </span>
                    {originalPrice > 0 && (
                      <span className="text-sm sm:text-base font-bold text-muted-foreground line-through">
                        R$ {originalPrice.toFixed(2).replace('.', ',')}
                      </span>
                    )}
                  </div>
                </div>

                {/* CARD "OFERTA EXPIRA EM: MM:SS" */}
                {config.countdown_enabled && (
                  <div className="rounded-3xl border border-rose-200 bg-rose-50/70 dark:border-rose-900/40 dark:bg-rose-950/20 p-4 flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-rose-500 animate-pulse" />
                      <span className="text-xs font-black text-rose-800 dark:text-rose-200">
                        {config.countdown_label || 'Oferta expira em:'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 font-mono text-base font-black text-rose-600 dark:text-rose-400">
                      <span className="bg-white dark:bg-card px-2 py-0.5 rounded-lg border shadow-2xs">
                        {formattedMinutes}
                      </span>
                      <span>:</span>
                      <span className="bg-white dark:bg-card px-2 py-0.5 rounded-lg border shadow-2xs">
                        {formattedSeconds}
                      </span>
                    </div>
                  </div>
                )}

                {/* CARD "RESUMO DO PEDIDO" */}
                <div className="bg-card border rounded-3xl p-6 shadow-sm space-y-4">
                  <h3 className="text-base font-black text-foreground">Resumo do Pedido</h3>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Produto</span>
                      <div className="text-right">
                        {originalPrice > 0 && (
                          <span className="text-[11px] text-muted-foreground line-through mr-1.5">
                            R$ {originalPrice.toFixed(2).replace('.', ',')}
                          </span>
                        )}
                        <strong className="text-foreground font-black">
                          R$ {promoPrice.toFixed(2).replace('.', ',')}
                        </strong>
                      </div>
                    </div>

                    {includeBump && (
                      <div className="flex items-center justify-between text-violet-700 dark:text-violet-300 font-bold">
                        <span>Extra: {config.bump_title || 'Leve Junto'}</span>
                        <span>+ R$ {bumpPrice.toFixed(2).replace('.', ',')}</span>
                      </div>
                    )}

                    {/* CUPOM DE DESCONTO APLICADO NO RESUMO */}
                    {appliedCoupon && discountAmount > 0 && (
                      <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/60 dark:bg-emerald-950/30 p-2 rounded-xl border border-emerald-200 dark:border-emerald-800">
                        <div className="flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5" />
                          <span>Cupom {appliedCoupon.code}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span>- R$ {discountAmount.toFixed(2).replace('.', ',')}</span>
                          <button
                            type="button"
                            onClick={handleRemoveCoupon}
                            className="text-muted-foreground hover:text-red-500 transition-colors p-0.5"
                            title="Remover cupom"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* CAMPO DE CUPOM DE DESCONTO */}
                    {!appliedCoupon && (
                      <div className="pt-2 border-t border-border/60">
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Possui cupom de desconto?
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <Tag className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                              value={couponInput}
                              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  void handleApplyCoupon()
                                }
                              }}
                              placeholder="CÓDIGO DO CUPOM"
                              className="pl-9 text-xs h-9 font-mono uppercase tracking-wider rounded-xl bg-background"
                            />
                          </div>
                          <Button
                            type="button"
                            onClick={handleApplyCoupon}
                            disabled={validatingCoupon || !couponInput.trim()}
                            variant="outline"
                            className="h-9 px-3 text-xs font-bold rounded-xl border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50"
                          >
                            {validatingCoupon ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              'Aplicar'
                            )}
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="pt-3 border-t flex items-baseline justify-between">
                      <div>
                        <span className="text-sm font-black text-foreground block">
                          Total a Pagar
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {selectedInstallment.label}
                        </span>
                      </div>
                      <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
                        R$ {totalPrice.toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  </div>

                  {/* Botão de Finalizar */}
                  <div className="pt-2">
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="gradient-button w-full h-14 rounded-2xl text-sm font-black shadow-lg"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Processando Pagamento...
                        </>
                      ) : (
                        <>
                          Finalizar Matrícula Segura
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </div>

                  <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1 pt-1">
                    <Lock className="h-3 w-3 text-emerald-500" />
                    Transação 100% Criptografada e Segura
                  </p>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Bloco de Destaque da Comunidade MudarCurso no Checkout */}
        <div className="mt-12 pt-8 border-t border-violet-100 dark:border-violet-900/40">
          <Surface className="relative overflow-hidden rounded-3xl border border-pink-200/80 bg-gradient-to-br from-violet-600/10 via-pink-500/10 to-amber-400/5 p-5 sm:p-6 shadow-sm transition-all dark:border-pink-900/40 dark:from-violet-950/40 dark:via-pink-950/20 dark:to-background">
            <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-md ring-4 ring-pink-500/20">
                  <GraduationCap className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black text-foreground">
                      Conheça a Comunidade MudarCurso 🎓
                    </h3>
                    <span className="inline-flex rounded-full bg-pink-100 dark:bg-pink-950/60 px-2 py-0.5 text-[10px] font-black text-pink-700 dark:text-pink-300">
                      Feed Aberto
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Veja as publicações, resumos e a evolução dos nossos alunos — grátis e sem
                    cadastro.
                  </p>
                </div>
              </div>

              <div className="shrink-0 pt-2 sm:pt-0">
                <Button
                  asChild
                  variant="outline"
                  className="w-full sm:w-auto h-10 rounded-xl border-pink-300 dark:border-pink-800 text-pink-700 dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/40 font-bold text-xs"
                >
                  <Link
                    to="/comunidade/feed"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Ver Feed dos Alunos
                    <ArrowRight className="h-3.5 w-3.5 ml-0.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </Surface>
        </div>

        {/* Rodapé Oficial do Checkout */}
        <footer className="mt-12 pt-6 pb-10 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-muted-foreground space-y-2">
          <div className="flex justify-center mb-2">
            <BrandLogo
              variant="horizontal"
              size="sm"
              className="opacity-85 hover:opacity-100 transition-opacity"
            />
          </div>
          <p className="font-semibold">{BRAND_INFO.legalEntity}</p>
          <p className="text-[11px]">
            Dúvidas sobre sua inscrição ou pagamento? Fale com nosso time:{' '}
            <a
              href={`mailto:${BRAND_INFO.contactEmail}`}
              className="font-bold text-violet-600 dark:text-violet-400 hover:underline"
            >
              {BRAND_INFO.contactEmail}
            </a>
          </p>
        </footer>
      </main>
    </div>
  )
}
