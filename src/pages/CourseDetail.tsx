import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Lock,
  BookOpen,
  Clock,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogIn,
  Star,
  GraduationCap,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { formatBRL } from '@/lib/utils'
import { instructorSlug } from '@/services/publicInstructorProfile'
import { CourseReviewsSection } from '@/components/course/CourseReviewsSection'
import { WishlistButton } from '@/components/course/WishlistButton'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'

type LessonItem = {
  id: string
  title: string
  order: number
  duration_minutes: number
  track?: string
  module_id?: string
  index: number
}

type ModuleItem = {
  id: string
  title: string
  order: number
  badge_label?: string
  icon?: string
}

// Grade pública do curso (módulos + aulas publicadas), via hook course_public_grade
// (a coleção classroom_lessons exige autenticação — hook faz a leitura pública).
async function fetchCourseGrade(courseIdOrSlug: string): Promise<{
  course_id: string
  title?: string
  modules: ModuleItem[]
  lessons: LessonItem[]
}> {
  return pb.send('/backend/v1/public/course-grade', {
    method: 'GET',
    query: { course: courseIdOrSlug },
  })
}

function CheckoutCursoModal({
  open,
  onOpenChange,
  courseId,
  courseTitle,
  price,
  slug,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  courseId: string
  courseTitle: string
  price: number
  slug?: string
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [method, setMethod] = useState<'pix' | 'cartao'>('pix')
  const [installments, setInstallments] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentUrl, setPaymentUrl] = useState('')
  const [pixPayload, setPixPayload] = useState('')
  const [pixImage, setPixImage] = useState('')
  const [copied, setCopied] = useState(false)
  const [coupon, setCoupon] = useState('')
  const [couponInfo, setCouponInfo] = useState<{
    code: string
    calculated_discount: number
  } | null>(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [checkingCoupon, setCheckingCoupon] = useState(false)

  // Validação pública do cupom (hook coupon_validate) — preview do desconto
  // antes de pagar; o desconto REAL é reaplicado server-side no checkout.
  const applyCoupon = async () => {
    const code = coupon.trim().toUpperCase()
    if (!code) return
    setCheckingCoupon(true)
    setCouponMsg('')
    setCouponInfo(null)
    try {
      const res: any = await pb.send('/backend/v1/coupons/validate', {
        method: 'POST',
        body: { code, course_slug: slug, price },
      })
      if (res?.valid) {
        setCouponInfo(res)
      } else {
        setCouponMsg(res?.message || 'Cupom inválido.')
      }
    } catch (err: any) {
      setCouponMsg(err?.message || 'Não foi possível validar o cupom.')
    } finally {
      setCheckingCoupon(false)
    }
  }

  const discount = couponInfo ? Math.min(price, Number(couponInfo.calculated_discount) || 0) : 0
  const finalPrice = Math.max(0, price - discount)

  const handleSubmit = async () => {
    setError('')
    if (!name.trim() || !email.trim() || !cpf.trim()) {
      setError('Preencha nome, e-mail e CPF.')
      return
    }
    setLoading(true)
    try {
      // Fluxo Asaas de cursos (já existente desde 0.0.694) — reutilizado, não recriado.
      // O hook lê o preço real da coleção courses (anti-burla) e valida cupom opcionalmente.
      const res: any = await pb.send('/backend/v1/asaas/checkout-course', {
        method: 'POST',
        body: {
          course_id: courseId,
          name,
          email,
          cpf,
          method,
          installments,
          coupon: couponInfo?.code || '',
        },
      })
      if (res?.already_enrolled) {
        onOpenChange(false)
        return
      }
      if (!res?.success) {
        setError(res?.message || 'Não foi possível gerar a cobrança. Tente novamente.')
        return
      }
      // PIX tem prioridade (QR + copia-e-cola); a fatura fica como fallback.
      // A imagem base64 pode vir sem prefixo data URI (mesmo endurecimento do premium).
      const pixImgRaw = String(res.pix_qrcode_image || '')
      const pixImg =
        pixImgRaw && !pixImgRaw.startsWith('data:')
          ? 'data:image/png;base64,' + pixImgRaw
          : pixImgRaw
      const pixP = String(res.pix_qrcode_payload || '')
      const url = res.invoice_url || res.bank_slip_url || ''
      if (pixP || pixImg) {
        setPixPayload(pixP)
        setPixImage(pixImg)
        setPaymentUrl(url)
      } else if (url) {
        setPaymentUrl(url)
      } else {
        setPaymentUrl('https://www.asaas.com/c/payment/' + res.asaas_payment_id)
      }
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message || 'Falha ao criar cobrança no Asaas.')
    } finally {
      setLoading(false)
    }
  }

  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText(pixPayload)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // Fallback para contextos sem Clipboard API
      const ta = document.getElementById('pix-copy-payload') as HTMLTextAreaElement | null
      if (ta) {
        ta.select()
        document.execCommand('copy')
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2500)
      }
    }
  }

  if (paymentUrl || pixPayload) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cobrança criada no Asaas!</DialogTitle>
            <DialogDescription>
              Finalize o pagamento do curso <strong>{courseTitle}</strong>.
            </DialogDescription>
          </DialogHeader>
          {pixImage || pixPayload ? (
            <div className="space-y-3">
              {pixImage ? (
                <div className="flex justify-center">
                  <img
                    src={pixImage}
                    alt="QR Code do PIX para pagamento do curso"
                    width={200}
                    height={200}
                    className="h-[200px] w-[200px] rounded-md border bg-white object-contain p-1"
                  />
                </div>
              ) : null}
              {pixPayload ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Escaneie o QR Code no app do seu banco ou copie o código PIX abaixo:
                  </p>
                  <textarea
                    id="pix-copy-payload"
                    readOnly
                    value={pixPayload}
                    className="h-24 w-full rounded-md border border-input bg-muted p-2 font-mono text-xs"
                    aria-label="Código PIX para cópia"
                  />
                  <Button className="w-full" onClick={() => void copyPix()}>
                    {copied ? (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" /> Código copiado!
                      </>
                    ) : (
                      'Copiar código PIX'
                    )}
                  </Button>
                </>
              ) : null}
              {paymentUrl ? (
                <Button asChild variant="outline" className="w-full">
                  <a href={paymentUrl} target="_blank" rel="noopener noreferrer">
                    Abrir fatura no Asaas
                  </a>
                </Button>
              ) : null}
            </div>
          ) : paymentUrl ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Abrimos a página de pagamento do Asaas em uma nova aba. Se não abriu, use o botão
                abaixo.
              </p>
              <Button asChild className="w-full">
                <a href={paymentUrl} target="_blank" rel="noopener noreferrer">
                  Abrir página de pagamento
                </a>
              </Button>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Comprar curso — {courseTitle}</DialogTitle>
          <DialogDescription>
            Investimento:{' '}
            {discount > 0 ? (
              <>
                <span className="mr-1 line-through opacity-70">{formatBRL(price)}</span>
                <strong>{formatBRL(finalPrice)}</strong> com cupom{' '}
                <strong>{couponInfo?.code}</strong> (pagamento único)
              </>
            ) : (
              <>
                <strong>{formatBRL(price)}</strong> (pagamento único)
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="curso-nome">Nome completo</Label>
            <Input
              id="curso-nome"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              autoComplete="name"
              placeholder="Seu nome completo"
            />
          </div>
          <div>
            <Label htmlFor="curso-email">E-mail</Label>
            <Input
              id="curso-email"
              type="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              autoComplete="email"
              placeholder="voce@email.com"
            />
          </div>
          <div>
            <Label htmlFor="curso-cpf">CPF</Label>
            <Input
              id="curso-cpf"
              value={cpf}
              onChange={(ev) => setCpf(ev.target.value)}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
            />
          </div>
          <div>
            <Label htmlFor="curso-cupom">Cupom de desconto</Label>
            <div className="flex gap-2">
              <Input
                id="curso-cupom"
                value={coupon}
                onChange={(ev) => setCoupon(ev.target.value.toUpperCase())}
                placeholder="Ex.: MUDAR10"
                className="uppercase"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void applyCoupon()}
                disabled={checkingCoupon || !coupon.trim()}
              >
                {checkingCoupon ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  'Aplicar'
                )}
              </Button>
            </div>
            {couponInfo && (
              <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                Cupom {couponInfo.code} aplicado — desconto de {formatBRL(discount)}.
              </p>
            )}
            {couponMsg && <p className="mt-1 text-xs text-destructive">{couponMsg}</p>}
          </div>

          <div>
            <Label>Forma de pagamento</Label>
            <RadioGroup
              value={method}
              onValueChange={(v) => setMethod(v as 'pix' | 'cartao')}
              className="mt-1 flex flex-row gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="pix" id="pg-pix" />
                <Label htmlFor="pg-pix" className="font-normal cursor-pointer">
                  PIX
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="cartao" id="pg-card" />
                <Label htmlFor="pg-card" className="font-normal cursor-pointer">
                  Cartão de crédito
                </Label>
              </div>
            </RadioGroup>
          </div>

          {method === 'cartao' && (
            <div>
              <Label htmlFor="curso-parcelas">Parcelas</Label>
              <select
                id="curso-parcelas"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={installments}
                onChange={(ev) => setInstallments(Number(ev.target.value))}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}x de {formatBRL(finalPrice / n)} sem juros
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Gerando cobrança…
              </>
            ) : (
              <>Confirmar e pagar {formatBRL(finalPrice)}</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [course, setCourse] = useState<any>(null)
  const [grade, setGrade] = useState<{ modules: ModuleItem[]; lessons: LessonItem[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasAccess, setHasAccess] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      // 1) Curso (coleção courses — leitura pública liberada)
      let rec: any = null
      try {
        rec = await pb.collection('courses').getOne(id)
      } catch (_) {
        // fallback: busca por slug
        rec = await pb.collection('courses').getFirstListItem(`slug = "${id}"`)
      }
      setCourse(rec)

      // 2) Grade (módulos + aulas) via hook público
      try {
        const g = await fetchCourseGrade(rec?.id || id)
        setGrade({ modules: g.modules || [], lessons: g.lessons || [] })
      } catch (_) {
        setGrade({ modules: [], lessons: [] })
      }

      // 3) Acesso: matrícula paga do usuário logado neste curso (coleção enrollments)
      if (pb.authStore.isValid) {
        try {
          const uid = pb.authStore.record?.id
          const found = await pb.collection('enrollments').getList(1, 1, {
            filter: `student = "${uid}" && course = "${rec?.id || id}" && payment_status = 'paga'`,
          })
          setHasAccess(found.items.length > 0)
        } catch (_) {
          setHasAccess(false)
        }
      }
    } catch (_) {
      setCourse(null)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-8 space-y-4" aria-busy="true">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <SkeletonCardRows rows={3} />
        <span className="sr-only" role="status">
          Carregando curso…
        </span>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="Curso não encontrado"
          description="Verifique o link ou volte para a lista de cursos."
          action={
            <Button asChild size="sm">
              <Link to="/planos-e-cursos">
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para Planos e Cursos
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  const price = Number(course.price || 0)
  const cover = course.course_cover || ''
  const modules: ModuleItem[] = (grade?.modules || [])
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
  const lessons: LessonItem[] = (grade?.lessons || [])
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))

  // Agrupa aulas por módulo (quando houver module_id)
  const lessonsByModule = new Map<string, LessonItem[]>()
  const orphans: LessonItem[] = []
  for (const l of lessons) {
    if (l.module_id && modules.some((m) => m.id === l.module_id)) {
      const arr = lessonsByModule.get(l.module_id) || []
      arr.push(l)
      lessonsByModule.set(l.module_id, arr)
    } else {
      orphans.push(l)
    }
  }

  let globalIndex = 0

  const renderLessonRow = (l: LessonItem) => {
    globalIndex += 1
    return (
      <li key={l.id} className="flex items-center gap-3 py-2 text-sm">
        <span className="w-6 shrink-0 text-center text-xs font-medium text-muted-foreground">
          {globalIndex}
        </span>
        <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="flex-1">{l.title}</span>
        {l.duration_minutes > 0 && (
          <span className="shrink-0 text-xs text-muted-foreground">{l.duration_minutes} min</span>
        )}
      </li>
    )
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <Link
        to="/planos-e-cursos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar para Planos e Cursos
      </Link>

      {/* Capa + cabeçalho */}
      <Card className="mt-4 overflow-hidden">
        {cover ? (
          <img
            src={cover}
            alt={`Capa do curso ${course.title}`}
            className="aspect-video w-full object-cover"
            width={1200}
            height={675}
          />
        ) : (
          <div className="aspect-video w-full bg-gradient-to-br from-primary/20 to-primary/5" />
        )}
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-[260px]">
              <h1 className="text-3xl font-bold tracking-tight">{course.title}</h1>
              {course.description && (
                <p className="mt-2 whitespace-pre-line text-muted-foreground">
                  {course.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {course.instructor_name && (
                  <Link
                    to={`/comunidade/instrutor/${instructorSlug(course.instructor_name)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    Ver perfil do instrutor: {course.instructor_name}
                  </Link>
                )}
                <Badge variant="secondary" className="gap-1">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {lessons.length} {lessons.length === 1 ? 'aula' : 'aulas'}
                </Badge>
                {modules.length > 0 && (
                  <Badge variant="outline">
                    {modules.length} {modules.length === 1 ? 'módulo' : 'módulos'}
                  </Badge>
                )}
                {course.duration_hours || course.workload_hours ? (
                  <Badge variant="outline" className="gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {course.duration_hours || course.workload_hours}h de conteúdo
                  </Badge>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Investimento</p>
                <p className="text-3xl font-bold">{formatBRL(price)}</p>
                <p className="text-xs text-muted-foreground">pagamento único</p>
              </div>
              {hasAccess ? (
                <Badge className="gap-1 bg-green-600 hover:bg-green-600">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Você tem acesso
                </Badge>
              ) : (
                <>
                  {pb.authStore.isValid ? (
                    <Button size="lg" onClick={() => setCheckoutOpen(true)}>
                      Comprar curso — {formatBRL(price)}
                    </Button>
                  ) : (
                    <Button size="lg" asChild>
                      <Link to="/login">
                        <LogIn className="mr-2 h-4 w-4" aria-hidden="true" /> Entrar para comprar
                      </Link>
                    </Button>
                  )}
                </>
              )}
              <WishlistButton courseId={course.id} className="w-full justify-center" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grade de aulas */}
      <section className="mt-8" aria-label="Grade de aulas do curso">
        <h2 className="text-xl font-semibold">Grade do curso</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {hasAccess
            ? 'Todas as aulas liberadas na sua Sala do Aluno.'
            : 'Visualização da grade — as aulas são liberadas após a compra.'}
        </p>

        {modules.length > 0 ? (
          <div className="mt-4 space-y-4">
            {modules.map((m, mi) => {
              const mLessons = (lessonsByModule.get(m.id) || [])
                .slice()
                .sort((a, b) => (a.order || 0) - (b.order || 0))
              return (
                <Card key={m.id}>
                  <CardContent className="pt-4 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">Módulo {mi + 1}</Badge>
                      <h3 className="font-semibold">{m.title}</h3>
                      {m.badge_label && (
                        <Badge variant="outline" className="text-xs">
                          {m.badge_label}
                        </Badge>
                      )}
                    </div>
                    {mLessons.length > 0 ? (
                      <ul className="mt-3 divide-y">{mLessons.map((l) => renderLessonRow(l))}</ul>
                    ) : (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Aulas deste módulo em preparação.
                      </p>
                    )}
                  </CardContent>
                </Card>
              )
            })}
            {orphans.length > 0 && (
              <Card>
                <CardContent className="pt-4 pb-4">
                  <h3 className="font-semibold">Aulas avulsas</h3>
                  <ul className="mt-3 divide-y">{orphans.map((l) => renderLessonRow(l))}</ul>
                </CardContent>
              </Card>
            )}
          </div>
        ) : lessons.length > 0 ? (
          <Card className="mt-4">
            <CardContent className="pt-4 pb-4">
              <ul className="divide-y">{lessons.map((l) => renderLessonRow(l))}</ul>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="Grade em montagem"
              description="A grade de aulas deste curso está sendo montada. Volte em breve!"
            />
          </div>
        )}
      </section>

      {/* Avaliações dos alunos (média em estrelas + lista; form só para logado) */}
      <CourseReviewsSection courseId={course.id} courseTitle={course.title} />
      <div className="mt-3 flex justify-end">
        <Link
          to="/avaliacoes"
          className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Ver todas as avaliações
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Checkout */}
      {course && (
        <CheckoutCursoModal
          open={checkoutOpen}
          onOpenChange={setCheckoutOpen}
          courseId={course.id}
          courseTitle={course.title}
          price={price}
          slug={course.slug}
        />
      )}
    </div>
  )
}
