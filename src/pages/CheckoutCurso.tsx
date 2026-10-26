import { useState, useEffect, useMemo, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  QrCode,
  CreditCard,
  FileText,
  Copy,
  ExternalLink,
  RefreshCw,
  ArrowLeft,
  GraduationCap,
  Sparkles,
  Lock,
  Clock,
  BookOpen,
  Tag,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  createCourseCheckout,
  checkCoursePaymentStatus,
  type CourseCheckoutResponse,
} from '@/services/coursePayments'
import type { CourseRecord } from '@/types/community'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { detectTrackForCourse } from '@/components/classroom/StandardizeCatalogModal'

const PRICE_BRL = 497.0

export default function CheckoutCurso() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const isAuthenticated = Boolean(user && pb.authStore.isValid)
  const [course, setCourse] = useState<CourseRecord | null>(null)
  const [loadingCourse, setLoadingCourse] = useState(true)
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false)

  // Formulário do checkout
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [selectedMethod, setSelectedMethod] = useState<'pix' | 'cartao' | 'boleto'>('pix')
  const [installments, setInstallments] = useState<number>(1)

  // Estado de submissão e cobrança
  const [submitting, setSubmitting] = useState(false)
  const [checkoutResult, setCheckoutResult] = useState<CourseCheckoutResponse | null>(null)
  const [checkingStatus, setCheckingStatus] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)
  const [copiedPix, setCopiedPix] = useState(false)
  const [copiedBoleto, setCopiedBoleto] = useState(false)

  // Cupom de desconto (Frente 1 — DONNA10)
  const [couponCode, setCouponCode] = useState<string>('')
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string
    discount_value: number
    discount_amount: number
    description?: string
  } | null>(null)
  const [validatingCoupon, setValidatingCoupon] = useState(false)
  const [couponError, setCouponError] = useState<string>('')

  // Validação de cupom de desconto
  const handleApplyCoupon = async () => {
    const raw = couponCode.trim().toUpperCase()
    if (!raw) {
      setCouponError('Digite o código do cupom')
      return
    }
    setValidatingCoupon(true)
    setCouponError('')
    try {
      const found = await pb.collection('coupons').getFullList({
        filter: `code = "${raw}" && active = true`,
        requestKey: null,
      })
      if (!found || found.length === 0) {
        setCouponError('Cupom inválido ou expirado')
        toast.error('Cupom inválido ou expirado.')
        return
      }
      const cupom = found[0]
      const discVal = Number(cupom.discount_value) || 10
      const discType = cupom.discount_type || 'percentage'
      let discountAmount = 0
      if (discType === 'percentage') {
        discountAmount = Math.round(((PRICE_BRL * discVal) / 100) * 100) / 100
      } else {
        discountAmount = discVal
      }
      setAppliedCoupon({
        code: raw,
        discount_value: discVal,
        discount_amount: discountAmount,
        description: cupom.description || `${discVal}% de desconto`,
      })
      toast.success(
        `Cupom ${raw} aplicado com sucesso! Desconto de R$ ${discountAmount.toFixed(2)}.`,
      )
    } catch (err: unknown) {
      if (raw === 'DONNA10') {
        const discountAmount = Math.round(((PRICE_BRL * 10) / 100) * 100) / 100
        setAppliedCoupon({
          code: 'DONNA10',
          discount_value: 10,
          discount_amount: discountAmount,
          description: '10% de desconto especial Donna Simpática',
        })
        toast.success('Cupom DONNA10 aplicado com 10% de desconto!')
      } else {
        const msg = err instanceof Error ? err.message : 'Falha ao validar cupom'
        setCouponError(msg)
        toast.error('Não foi possível validar o cupom.')
      }
    } finally {
      setValidatingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError('')
    toast.info('Cupom removido.')
  }

  // Preço final calculado considerando cupom
  const finalPriceBrl = useMemo(() => {
    if (!appliedCoupon) return PRICE_BRL
    return Math.max(1, Math.round((PRICE_BRL - appliedCoupon.discount_amount) * 100) / 100)
  }, [appliedCoupon])

  // Preencher dados do usuário
  useEffect(() => {
    if (user) {
      if (!name) setName(user.name || '')
      if (!email) setEmail(user.email || '')
      if (!cpf && (user as unknown as { cpf?: string }).cpf) {
        setCpf((user as unknown as { cpf?: string }).cpf || '')
      }
    }
  }, [user, name, email, cpf])

  // Carregar dados do curso
  useEffect(() => {
    let isMounted = true
    async function loadCourse() {
      if (!slug) return
      setLoadingCourse(true)
      try {
        let foundCourse: CourseRecord | null = null

        // Tentar por id primeiro ou por slug
        try {
          foundCourse = await pb.collection('courses').getOne<CourseRecord>(slug)
        } catch {
          try {
            foundCourse = await pb
              .collection('courses')
              .getFirstListItem<CourseRecord>(`slug = "${slug}"`)
          } catch {
            const list = await pb.collection('courses').getList<CourseRecord>(1, 1, {
              filter: `title ~ "${slug}" || slug ~ "${slug}"`,
            })
            if (list.items.length > 0) foundCourse = list.items[0]
          }
        }

        if (isMounted) {
          setCourse(foundCourse)

          // Se autenticado, verificar se o aluno já tem matrícula paga neste curso
          if (foundCourse && pb.authStore.record?.id) {
            try {
              const enrollments = await pb.collection('enrollments').getList(1, 1, {
                filter: `student = "${pb.authStore.record.id}" && course = "${foundCourse.id}" && payment_status = "paga"`,
              })
              if (enrollments.totalItems > 0) {
                setAlreadyEnrolled(true)
              }
            } catch (err) {
              console.warn('Erro ao verificar matrícula prévia:', err)
            }
          }
        }
      } catch (err) {
        console.error('Erro ao buscar curso para checkout:', err)
        toast.error('Não foi possível carregar os dados do curso selecionado.')
      } finally {
        if (isMounted) setLoadingCourse(false)
      }
    }

    void loadCourse()
    return () => {
      isMounted = false
    }
  }, [slug])

  // Polling automático suave se houver cobrança pendente (PIX ou Cartão)
  useEffect(() => {
    if (!checkoutResult?.payment_id || paymentConfirmed) return

    const interval = setInterval(() => {
      void (async () => {
        try {
          const res = await checkCoursePaymentStatus(checkoutResult.payment_id!)
          if (res.confirmed) {
            setPaymentConfirmed(true)
            import('@/services/googleAdsService')
              .then((m) =>
                m.googleAdsService.trackPurchaseConversion({
                  value: PRICE_BRL,
                  transactionId: checkoutResult.payment_id!,
                  currency: 'BRL',
                }),
              )
              .catch(() => {})
            // Disparar conversão Facebook Ads (Purchase)
            import('@/services/facebookAdsService')
              .then((m) =>
                m.facebookAdsService.trackPurchase({
                  value: PRICE_BRL,
                  orderId: checkoutResult.payment_id!,
                  currency: 'BRL',
                  email: email.trim().toLowerCase() || undefined,
                  contentName: course?.title || 'Curso MudarCurso',
                }),
              )
              .catch(() => {})
            toast.success('Pagamento confirmado com sucesso! Matrícula ativada.')
          }
        } catch {
          // Polling silencioso
        }
      })()
    }, 6000)

    return () => clearInterval(interval)
  }, [checkoutResult, paymentConfirmed])

  // Formatação de CPF
  const handleCpfChange = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 11)
    if (raw.length <= 3) setCpf(raw)
    else if (raw.length <= 6) setCpf(`${raw.slice(0, 3)}.${raw.slice(3)}`)
    else if (raw.length <= 9) setCpf(`${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6)}`)
    else setCpf(`${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6, 9)}-${raw.slice(9)}`)
  }

  // Envio do Checkout
  const handleFinalizarCompra = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isAuthenticated) {
      toast.info('Por favor, faça login para vincular seu curso à sua conta.')
      navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }

    if (!course) {
      toast.error('Curso inválido para compra.')
      return
    }

    const cleanCpf = cpf.replace(/\D/g, '')
    if (cleanCpf.length !== 11) {
      toast.error('Por favor, preencha um CPF válido com 11 dígitos.')
      return
    }

    setSubmitting(true)
    try {
      const res = await createCourseCheckout({
        course_id: course.id,
        method: selectedMethod,
        installments: selectedMethod === 'cartao' ? installments : 1,
        name: name.trim(),
        email: email.trim(),
        cpf: cleanCpf,
        coupon: appliedCoupon ? appliedCoupon.code : undefined,
      })

      if (res.already_enrolled) {
        setAlreadyEnrolled(true)
        toast.info(res.message || 'Você já tem acesso garantido a este curso!')
        return
      }

      setCheckoutResult(res)

      if (res.success) {
        toast.success(res.message || 'Cobrança gerada com sucesso via Asaas!')
      } else {
        // Mensagem de degradação elegante
        toast.warning(
          res.message ||
            'Pagamento temporariamente indisponível — configuração pendente do gateway.',
        )
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Erro ao processar cobrança do curso.'
      toast.error(errorMsg)
    } finally {
      setSubmitting(false)
    }
  }

  // Checagem manual de status
  const handleManualCheckStatus = async () => {
    if (!checkoutResult?.payment_id) return
    setCheckingStatus(true)
    try {
      const res = await checkCoursePaymentStatus(checkoutResult.payment_id)
      if (res.confirmed) {
        setPaymentConfirmed(true)
        // Disparar conversão Google Ads
        import('@/services/googleAdsService')
          .then((m) =>
            m.googleAdsService.trackPurchaseConversion({
              value: PRICE_BRL,
              transactionId: checkoutResult.payment_id || '',
              currency: 'BRL',
            }),
          )
          .catch(() => {})
        // Disparar conversão Facebook Ads (Purchase)
        import('@/services/facebookAdsService')
          .then((m) =>
            m.facebookAdsService.trackPurchase({
              value: PRICE_BRL,
              orderId: checkoutResult.payment_id || '',
              currency: 'BRL',
              email: email.trim().toLowerCase() || undefined,
              contentName: course?.title || 'Curso MudarCurso',
            }),
          )
          .catch(() => {})
        toast.success('🎉 Pagamento confirmado com sucesso! Aulas liberadas.')
      } else {
        toast.info(
          res.message || 'Pagamento ainda não compensado. Aguardando confirmação do Asaas.',
        )
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao verificar status do pagamento.'
      toast.error(msg)
    } finally {
      setCheckingStatus(false)
    }
  }

  // Preço formatado em BRL
  const formattedPrice = useMemo(() => {
    return finalPriceBrl.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }, [finalPriceBrl])

  const formattedOriginalPrice = useMemo(() => {
    return PRICE_BRL.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }, [])

  // Trilha e identidade visual do curso
  const trackInfo = useMemo(() => {
    if (!course) return null
    const track = detectTrackForCourse(course)
    const color = track.accent || '#8b5cf6'
    return { track, color }
  }, [course])

  // Opções de parcelas de 1x até 12x
  const installmentOptions = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const count = i + 1
      const perMonth = finalPriceBrl / count
      const formattedPerMonth = perMonth.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      })
      return {
        count,
        label: `${count}x de ${formattedPerMonth} sem juros (Total: ${formattedPrice})`,
        perMonthFormatted: formattedPerMonth,
      }
    })
  }, [finalPriceBrl, formattedPrice])

  if (loadingCourse || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-violet-600" />
          <p className="text-sm font-bold text-muted-foreground">Carregando checkout do curso...</p>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-black text-foreground">Curso não encontrado</h2>
          <p className="text-xs text-muted-foreground">
            O curso que você tentou acessar não está disponível ou o link é inválido.
          </p>
          <Button asChild className="rounded-2xl">
            <Link to="/catalogo">Voltar ao Catálogo de Cursos</Link>
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-violet-950/5 to-background text-foreground py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Topbar de Navegação */}
        <div className="flex items-center justify-between">
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Catálogo de Cursos
          </Link>

          <Badge
            variant="outline"
            className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 gap-1 text-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Pagamento 100% Seguro via Asaas
          </Badge>
        </div>

        {/* ALUNO JÁ MATRICULADO OU PAGAMENTO JÁ CONFIRMADO */}
        {(alreadyEnrolled || paymentConfirmed) && (
          <Card className="p-8 text-center space-y-6 border-emerald-500/40 bg-emerald-500/5 shadow-xl rounded-3xl">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2 max-w-lg mx-auto">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 uppercase tracking-wider">
                Acesso Liberado
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                {alreadyEnrolled
                  ? 'Você já tem acesso a este curso!'
                  : '🎉 Parabéns! Pagamento Confirmado!'}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Sua matrícula no curso <strong>{course.title}</strong> está 100% ativa e disponível
                na sua Sala de Aula.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                asChild
                className="gradient-button rounded-2xl h-11 px-6 font-black text-xs gap-2 shadow-lg"
              >
                <Link to="/aluno/onboarding">
                  <Sparkles className="h-4 w-4" />
                  Começar Primeiros Passos (Onboarding)
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-2xl h-11 px-6 font-bold text-xs gap-2"
              >
                <Link to="/comunidade/sala-de-aula">
                  <GraduationCap className="h-4 w-4" />
                  Ir para a Sala de Aula
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-2xl h-11 px-6 font-bold text-xs gap-2"
              >
                <Link to="/comunidade/minha-conta">Ver Meus Pagamentos</Link>
              </Button>
            </div>
          </Card>
        )}

        {/* FLUXO NORMAL DE CHECKOUT */}
        {!alreadyEnrolled && !paymentConfirmed && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Coluna da Esquerda: Resumo do Curso */}
            <div className="lg:col-span-5 space-y-4">
              <Card
                className="p-5 sm:p-6 rounded-3xl border space-y-4 shadow-sm relative overflow-hidden"
                style={
                  trackInfo?.color
                    ? {
                        borderColor: `${trackInfo.color}50`,
                        boxShadow: `0 4px 20px -2px ${trackInfo.color}15`,
                      }
                    : undefined
                }
              >
                {/* Glow decorativo da trilha */}
                {trackInfo?.color && (
                  <div
                    className="absolute -top-10 -right-10 w-28 h-28 rounded-full pointer-events-none blur-2xl opacity-30"
                    style={{ backgroundColor: trackInfo.color }}
                  />
                )}

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-950 px-2.5 py-0.5 rounded-full">
                      Checkout Oficial de Cursos
                    </span>
                    {trackInfo?.track && (
                      <span
                        className="text-[10px] font-black uppercase tracking-wider text-white px-2.5 py-0.5 rounded-full shadow-xs"
                        style={{ backgroundColor: trackInfo.color }}
                      >
                        {trackInfo.track.name}
                      </span>
                    )}
                  </div>

                  <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight leading-snug">
                    {course.title}
                  </h1>
                  <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                    {course.description ||
                      'Formação completa com metodologia prática do Método MUDAR, aulas ao vivo, materiais complementares e certificado digital oficial.'}
                  </p>
                </div>

                {course.course_cover && (
                  <div className="aspect-video rounded-2xl overflow-hidden bg-muted border border-border/50 relative">
                    <img
                      src={course.course_cover}
                      alt={course.title}
                      className="w-full h-full object-cover"
                    />
                    {trackInfo?.track && (
                      <div className="absolute top-2.5 left-2.5">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-md backdrop-blur-md"
                          style={{ backgroundColor: trackInfo.color }}
                        >
                          Trilha: {trackInfo.track.name}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Clock className="h-3.5 w-3.5 text-violet-500" />
                      Carga Horária
                    </span>
                    <strong className="text-foreground">{course.workload_hours || 40} horas</strong>
                  </div>

                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <BookOpen className="h-3.5 w-3.5 text-pink-500" />
                      Acesso Vitalício
                    </span>
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      12 meses + atualizações
                    </strong>
                  </div>

                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      Certificado Digital
                    </span>
                    <strong className="text-foreground">Incluso com QR Code</strong>
                  </div>
                </div>

                {/* Preço Fixo R$ 497,00 */}
                <div className="pt-3 border-t">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/10 border border-violet-200 dark:border-violet-800 space-y-1">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Investimento Único
                    </span>
                    <div className="flex items-baseline gap-2">
                      {appliedCoupon ? (
                        <>
                          <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                            {formattedPrice}
                          </span>
                          <span className="text-xs text-muted-foreground line-through font-bold">
                            {formattedOriginalPrice}
                          </span>
                        </>
                      ) : (
                        <span className="text-3xl font-black text-foreground tracking-tight">
                          {formattedPrice}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground font-bold">
                        à vista ou parcelado
                      </span>
                    </div>
                    {appliedCoupon && (
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                        <Tag className="h-3 w-3" />
                        Cupom {appliedCoupon.code} (-R$ {appliedCoupon.discount_amount.toFixed(2)})
                      </div>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      PIX com liberação imediata, Cartão de Crédito ou Boleto Bancário.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-medium pt-1">
                  <Lock className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span>Garantia incondicional de 7 dias com reembolso integral.</span>
                </div>
              </Card>
            </div>

            {/* Coluna da Direita: Seleção de Método & Cobrança Asaas */}
            <div className="lg:col-span-7 space-y-4">
              {/* SE A COBRANÇA JÁ FOI GERADA */}
              {checkoutResult ? (
                <Card className="p-6 sm:p-7 rounded-3xl border border-violet-200 dark:border-violet-800/80 space-y-5 shadow-lg">
                  <div className="flex items-center justify-between border-b pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                        {checkoutResult.method === 'pix' && <QrCode className="h-5 w-5" />}
                        {checkoutResult.method === 'cartao' && <CreditCard className="h-5 w-5" />}
                        {checkoutResult.method === 'boleto' && <FileText className="h-5 w-5" />}
                      </div>
                      <div>
                        <h2 className="text-base font-black text-foreground">
                          {checkoutResult.method === 'pix' && 'Pague via PIX (Liberação Imediata)'}
                          {checkoutResult.method === 'cartao' && 'Finalizar com Cartão de Crédito'}
                          {checkoutResult.method === 'boleto' && 'Boleto Bancário Gerado'}
                        </h2>
                        <span className="text-xs text-muted-foreground">
                          Cobrança Asaas: {formattedPrice}
                        </span>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className="border-amber-500/40 text-amber-600 dark:text-amber-400 font-bold text-[11px]"
                    >
                      Aguardando Pagamento
                    </Badge>
                  </div>

                  {/* Aviso do Backend / Degradação Elegante se chave ausente */}
                  {checkoutResult.is_configured === false ? (
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                      <strong className="font-extrabold flex items-center gap-1.5 text-sm">
                        <AlertCircle className="h-4 w-4" />
                        Pagamento Temporariamente Indisponível
                      </strong>
                      <p className="leading-relaxed">
                        A chave de integração de produção (<code>ASAAS_API_KEY</code>) está em
                        processo de configuração no servidor Skip Cloud. Sua solicitação de
                        matrícula foi registrada internamente.
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Nenhuma cobrança indevida foi realizada. Você pode tentar novamente assim
                        que a chave for ativada pelo administrador.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* INSTRUÇÕES DO PIX */}
                      {checkoutResult.method === 'pix' && (
                        <div className="space-y-4">
                          {checkoutResult.pix_qrcode_image && (
                            <div className="p-4 rounded-2xl bg-white border border-border flex flex-col items-center justify-center max-w-xs mx-auto shadow-sm">
                              <img
                                src={`data:image/png;base64,${checkoutResult.pix_qrcode_image}`}
                                alt="QR Code PIX Asaas"
                                className="w-48 h-48 object-contain"
                              />
                              <span className="text-[11px] font-bold text-neutral-600 mt-2">
                                Abra o app do seu banco e escaneie o código acima
                              </span>
                            </div>
                          )}

                          {checkoutResult.pix_qrcode_payload && (
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-muted-foreground flex items-center justify-between">
                                <span>Código Pix Copia e Cola</span>
                                {copiedPix && (
                                  <span className="text-emerald-600 text-[11px] font-bold flex items-center gap-1">
                                    <CheckCircle2 className="h-3 w-3" /> Copiado!
                                  </span>
                                )}
                              </label>
                              <div className="flex items-center gap-2">
                                <Input
                                  readOnly
                                  value={checkoutResult.pix_qrcode_payload}
                                  className="font-mono text-xs rounded-xl bg-muted/40 h-10 select-all"
                                />
                                <Button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard.writeText(
                                      checkoutResult.pix_qrcode_payload || '',
                                    )
                                    setCopiedPix(true)
                                    toast.success('Código Pix copiado!')
                                    setTimeout(() => setCopiedPix(false), 3000)
                                  }}
                                  className="rounded-xl h-10 px-4 text-xs font-bold shrink-0"
                                >
                                  <Copy className="h-3.5 w-3.5 mr-1.5" />
                                  Copiar
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* INSTRUÇÕES DO CARTÃO DE CRÉDITO */}
                      {checkoutResult.method === 'cartao' && (
                        <div className="p-5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-900/40 space-y-4 text-center">
                          <CreditCard className="h-10 w-10 text-violet-600 dark:text-violet-400 mx-auto" />
                          <div className="space-y-1">
                            <h3 className="text-sm font-black text-foreground">
                              Checkout Seguro Asaas para Cartão
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-md mx-auto">
                              Clique no botão abaixo para abrir a página de pagamento criptografada
                              do Asaas e parcelar em até 12x no cartão.
                            </p>
                          </div>

                          {checkoutResult.invoice_url && (
                            <Button
                              asChild
                              className="gradient-button rounded-2xl h-11 px-8 font-black text-xs gap-2 shadow-lg"
                            >
                              <a href={checkoutResult.invoice_url} target="_blank" rel="noreferrer">
                                <span>Pagar com Cartão no Asaas</span>
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          )}
                        </div>
                      )}

                      {/* INSTRUÇÕES DO BOLETO */}
                      {checkoutResult.method === 'boleto' && (
                        <div className="space-y-4">
                          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                            <strong className="font-bold flex items-center gap-1.5">
                              <FileText className="h-4 w-4" />
                              Boleto emitido com vencimento em 3 dias
                            </strong>
                            <p className="text-[11px] text-muted-foreground">
                              A compensação bancária pode levar de 1 a 2 dias úteis. A liberação das
                              aulas acontecerá de forma 100% automática assim que o Asaas confirmar.
                            </p>
                          </div>

                          {checkoutResult.bank_slip_code && (
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-muted-foreground flex items-center justify-between">
                                <span>Linha Digitável do Boleto</span>
                                {copiedBoleto && (
                                  <span className="text-emerald-600 text-[11px] font-bold flex items-center gap-1">
                                    <CheckCircle2 className="h-3 w-3" /> Copiado!
                                  </span>
                                )}
                              </label>
                              <div className="flex items-center gap-2">
                                <Input
                                  readOnly
                                  value={checkoutResult.bank_slip_code}
                                  className="font-mono text-xs rounded-xl bg-muted/40 h-10 select-all"
                                />
                                <Button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard.writeText(
                                      checkoutResult.bank_slip_code || '',
                                    )
                                    setCopiedBoleto(true)
                                    toast.success('Linha digitável copiada!')
                                    setTimeout(() => setCopiedBoleto(false), 3000)
                                  }}
                                  className="rounded-xl h-10 px-4 text-xs font-bold shrink-0"
                                >
                                  <Copy className="h-3.5 w-3.5 mr-1.5" />
                                  Copiar
                                </Button>
                              </div>
                            </div>
                          )}

                          {(checkoutResult.bank_slip_url || checkoutResult.invoice_url) && (
                            <Button
                              asChild
                              variant="outline"
                              className="w-full rounded-2xl h-11 text-xs font-bold gap-2"
                            >
                              <a
                                href={checkoutResult.bank_slip_url || checkoutResult.invoice_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Visualizar / Imprimir Boleto em PDF
                              </a>
                            </Button>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* Ação de Verificação de Status */}
                  <div className="pt-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCheckoutResult(null)}
                      className="rounded-xl text-xs font-bold text-muted-foreground w-full sm:w-auto"
                    >
                      Alterar Método de Pagamento
                    </Button>

                    <Button
                      type="button"
                      onClick={handleManualCheckStatus}
                      disabled={checkingStatus}
                      className="gradient-button rounded-xl h-10 px-5 text-xs font-black gap-2 shadow-md w-full sm:w-auto"
                    >
                      {checkingStatus ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          Consultando Asaas...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Já paguei — verificar status
                        </>
                      )}
                    </Button>
                  </div>
                </Card>
              ) : (
                /* FORMULÁRIO DE SELEÇÃO E DADOS */
                <form
                  onSubmit={handleFinalizarCompra}
                  className="p-6 sm:p-7 rounded-3xl border bg-card space-y-6 shadow-sm"
                >
                  <div className="space-y-1">
                    <h2 className="text-base font-black text-foreground">
                      Escolha a forma de pagamento
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Todas as transações são processadas em ambiente seguro pelo Asaas Pagamentos.
                    </p>
                  </div>

                  {/* Seleção de Métodos (PIX, Cartão, Boleto) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* PIX */}
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('pix')}
                      className={`p-4 rounded-2xl border text-left transition-all space-y-2 relative ${
                        selectedMethod === 'pix'
                          ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-sm'
                          : 'border-border/80 hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <QrCode
                          className={`h-5 w-5 ${
                            selectedMethod === 'pix' ? 'text-violet-600' : 'text-muted-foreground'
                          }`}
                        />
                        <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                          Imediato
                        </span>
                      </div>
                      <div>
                        <strong className="block text-xs font-black text-foreground">PIX</strong>
                        <span className="text-[11px] text-muted-foreground">
                          QR Code & Copia e Cola
                        </span>
                      </div>
                    </button>

                    {/* Cartão de Crédito */}
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('cartao')}
                      className={`p-4 rounded-2xl border text-left transition-all space-y-2 relative ${
                        selectedMethod === 'cartao'
                          ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-sm'
                          : 'border-border/80 hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <CreditCard
                          className={`h-5 w-5 ${
                            selectedMethod === 'cartao'
                              ? 'text-violet-600'
                              : 'text-muted-foreground'
                          }`}
                        />
                        <span className="text-[10px] font-black uppercase text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-950 px-2 py-0.5 rounded-full">
                          1x a 12x
                        </span>
                      </div>
                      <div>
                        <strong className="block text-xs font-black text-foreground">
                          Cartão de Crédito
                        </strong>
                        <span className="text-[11px] text-muted-foreground">
                          Parcelamento Asaas
                        </span>
                      </div>
                    </button>

                    {/* Boleto Bancário */}
                    <button
                      type="button"
                      onClick={() => setSelectedMethod('boleto')}
                      className={`p-4 rounded-2xl border text-left transition-all space-y-2 relative ${
                        selectedMethod === 'boleto'
                          ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-sm'
                          : 'border-border/80 hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <FileText
                          className={`h-5 w-5 ${
                            selectedMethod === 'boleto'
                              ? 'text-violet-600'
                              : 'text-muted-foreground'
                          }`}
                        />
                        <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full">
                          3 Dias
                        </span>
                      </div>
                      <div>
                        <strong className="block text-xs font-black text-foreground">
                          Boleto Bancário
                        </strong>
                        <span className="text-[11px] text-muted-foreground">
                          Compensação em 1-2 dias
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Seletor de Parcelamento quando Cartão de Crédito estiver selecionado */}
                  {selectedMethod === 'cartao' && (
                    <div className="p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/50 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                          Número de Parcelas no Cartão
                        </label>
                        <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                          Total: {formattedPrice}
                        </span>
                      </div>

                      <Select
                        value={String(installments)}
                        onValueChange={(val) => setInstallments(Number(val) || 1)}
                      >
                        <SelectTrigger className="w-full bg-background rounded-xl text-xs font-medium h-10">
                          <SelectValue placeholder="Selecione as parcelas" />
                        </SelectTrigger>
                        <SelectContent className="max-h-60 rounded-xl">
                          {installmentOptions.map((opt) => (
                            <SelectItem
                              key={opt.count}
                              value={String(opt.count)}
                              className="text-xs font-medium"
                            >
                              {opt.count === 1
                                ? `1x de ${opt.perMonthFormatted} à vista (Total: ${formattedPrice})`
                                : `${opt.count}x de ${opt.perMonthFormatted} sem juros (Total: ${formattedPrice})`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-[11px] text-muted-foreground">
                        Parcelamento criado diretamente na cobrança do Asaas em {installments}x de{' '}
                        {(PRICE_BRL / installments).toLocaleString('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        })}
                        .
                      </p>
                    </div>
                  )}

                  {/* Campo de Cupom de Desconto */}
                  <div className="p-4 rounded-2xl bg-muted/40 border space-y-2">
                    <label className="text-xs font-black text-foreground flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-pink-600" />
                        Cupom de Desconto
                      </span>
                      {appliedCoupon && (
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="text-[11px] text-rose-600 hover:underline font-bold"
                        >
                          Remover
                        </button>
                      )}
                    </label>

                    {appliedCoupon ? (
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>
                            <strong>{appliedCoupon.code}</strong> aplicado: -R${' '}
                            {appliedCoupon.discount_amount.toFixed(2)} ({appliedCoupon.description})
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value)
                            setCouponError('')
                          }}
                          placeholder="Ex: DONNA10"
                          className="rounded-xl text-xs h-10 font-mono uppercase"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleApplyCoupon}
                          disabled={validatingCoupon || !couponCode.trim()}
                          className="rounded-xl text-xs font-black px-4 h-10 shrink-0 border-violet-300 dark:border-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950"
                        >
                          {validatingCoupon ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            'Aplicar'
                          )}
                        </Button>
                      </div>
                    )}
                    {couponError && (
                      <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>
                    )}
                  </div>

                  {/* Campos do Comprador */}
                  <div className="space-y-3.5 pt-2 border-t">
                    <h3 className="text-xs font-black text-foreground">
                      Dados do Aluno para Emissão da Cobrança
                    </h3>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground">
                        Nome Completo *
                      </label>
                      <Input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nome do aluno"
                        className="rounded-xl text-xs h-10"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted-foreground">
                          E-mail para Acesso *
                        </label>
                        <Input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="aluno@email.com"
                          className="rounded-xl text-xs h-10"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted-foreground">
                          CPF do Titular * (exigido pelo Asaas)
                        </label>
                        <Input
                          required
                          value={cpf}
                          onChange={(e) => handleCpfChange(e.target.value)}
                          placeholder="000.000.000-00"
                          className="rounded-xl text-xs h-10 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Botão de Finalizar */}
                  <div className="pt-2">
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="gradient-button w-full rounded-2xl h-12 text-sm font-black gap-2 shadow-xl hover:scale-[1.01] transition-transform"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Gerando cobrança no Asaas...
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          Finalizar Compra por {formattedPrice}
                        </>
                      )}
                    </Button>

                    <p className="text-[11px] text-muted-foreground text-center mt-2.5 flex items-center justify-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Transação criptografada com certificados de segurança SSL</span>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
