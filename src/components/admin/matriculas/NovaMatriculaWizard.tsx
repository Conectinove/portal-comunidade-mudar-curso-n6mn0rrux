import React, { useState, useEffect } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileDown,
  GraduationCap,
  Info,
  Lock,
  Mail,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { maskCpf, maskDate, maskPhone, maskRg, maskCep, validateCpf } from '@/lib/masks'
import {
  fetchAddressByCep,
  validateCoupon,
  submitPresencialEnrollment,
  getFinancialRules,
  listClassSchedules,
} from '@/services/community'
import type {
  CourseClassRecord,
  CourseRecord,
  CheckoutSettingsRecord,
  PresencialEnrollmentResponse,
  EnrollmentFinancialRulesRecord,
  ClassScheduleRecord,
} from '@/types/community'

export interface WizardFormData {
  // Passo 1: Dados Pessoais
  student_name: string
  student_cpf: string
  student_rg: string
  student_birthdate: string
  student_phone: string
  phone_secondary: string
  student_email: string

  // Passo 2: Endereço
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string

  // Passo 3: Curso & Turma
  course_id: string
  class_id: string
  attendance_day: string
  attendance_time: string

  // Passo 4: Pagamento & Checkout
  payment_method: 'GRATIS' | 'ASSINATURA' | 'PIX' | 'CARTAO' | 'BOLETO'
  include_order_bump: boolean
  coupon_code: string

  // Passo 5: Contrato
  terms_accepted: boolean
}

interface NovaMatriculaWizardProps {
  currentStep: number
  onStepChange: (step: number) => void
  courses: CourseRecord[]
  classes: CourseClassRecord[]
  checkoutConfig?: CheckoutSettingsRecord | null
  onEnrollmentCreated?: (result: PresencialEnrollmentResponse) => void
  onOpenAdvancedEdit?: () => void
}

const WEEKDAYS = [
  { key: 'Seg', label: 'Seg', vagas: 140 },
  { key: 'Ter', label: 'Ter', vagas: 140 },
  { key: 'Qua', label: 'Qua', vagas: 139 },
  { key: 'Qui', label: 'Qui', vagas: 140 },
  { key: 'Sex', label: 'Sex', vagas: 138 },
  { key: 'Sáb', label: 'Sáb', vagas: 140 },
]

const TIME_SLOTS: Record<string, string[]> = {
  Seg: ['14:00 às 16:00', '16:30 às 18:30', '19:00 às 21:00'],
  Ter: ['14:00 às 16:00', '19:00 às 21:00'],
  Qua: ['14:00 às 16:00', '16:30 às 18:30', '19:00 às 21:00'],
  Qui: ['14:00 às 16:00', '19:00 às 21:00'],
  Sex: ['14:00 às 16:00', '16:30 às 18:30', '19:00 às 21:00'],
  Sáb: ['08:30 às 10:30', '10:45 às 12:45', '14:00 às 16:00'],
}

export function NovaMatriculaWizard({
  currentStep,
  onStepChange,
  courses,
  classes,
  checkoutConfig,
  onEnrollmentCreated,
  onOpenAdvancedEdit,
}: NovaMatriculaWizardProps) {
  // Form State
  const [formData, setFormData] = useState<WizardFormData>({
    student_name: '',
    student_cpf: '',
    student_rg: '',
    student_birthdate: '',
    student_phone: '',
    phone_secondary: '',
    student_email: '',
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    uf: '',
    course_id: courses[0]?.id || '',
    class_id: classes[0]?.id || '',
    attendance_day: 'Qua',
    attendance_time: '19:00 às 21:00',
    payment_method: 'PIX',
    include_order_bump: false,
    coupon_code: '',
    terms_accepted: true,
  })

  // Loading states
  const [loadingCep, setLoadingCep] = useState(false)
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0)
  const [appliedCouponInfo, setAppliedCouponInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [createdResult, setCreatedResult] = useState<PresencialEnrollmentResponse | null>(null)

  // Regras financeiras sincronizadas com enrollment_financial_rules
  const [financialRules, setFinancialRules] = useState<EnrollmentFinancialRulesRecord | null>(null)
  const [dbSchedules, setDbSchedules] = useState<ClassScheduleRecord[]>([])

  useEffect(() => {
    getFinancialRules()
      .then((rules) => {
        if (rules) setFinancialRules(rules)
      })
      .catch(() => {})

    listClassSchedules()
      .then((res) => {
        if (res && res.length > 0) setDbSchedules(res)
      })
      .catch(() => {})
  }, [])

  // Preços conforme o print de referência
  const basePromoPrice = checkoutConfig?.promo_price ?? 197.0
  const baseOriginalPrice = checkoutConfig?.original_price ?? 397.0
  const bumpPrice = checkoutConfig?.bump_price ?? 75.0
  const bumpTitle = checkoutConfig?.bump_title || 'Order Bump'
  const bumpBadge = checkoutConfig?.bump_badge || 'Oferta Especial'

  // Limite de parcelas lido das Regras Financeiras (padrão 12)
  const maxInstallments = financialRules?.max_installments ?? 12
  // Percentual de desconto PIX lido das Regras Financeiras (padrão 10%)
  const pixDiscountPercent = financialRules?.pix_discount_percentage ?? 10

  // Cálculos financeiros
  const bumpTotal = formData.include_order_bump ? bumpPrice : 0
  const subtotalWithCoupon = Math.max(0, basePromoPrice - appliedDiscount)
  // Desconto PIX calculado dinamicamente com base nas regras financeiras
  const pixDiscount =
    formData.payment_method === 'PIX'
      ? Math.round(subtotalWithCoupon * (pixDiscountPercent / 100) * 100) / 100
      : 0
  const finalTotal =
    formData.payment_method === 'GRATIS'
      ? 0
      : Math.max(0, subtotalWithCoupon + bumpTotal - pixDiscount)

  // Validação CEP
  const handleCepBlur = async () => {
    const clean = formData.cep.replace(/\D/g, '')
    if (clean.length === 8) {
      setLoadingCep(true)
      try {
        const addr = await fetchAddressByCep(clean)
        if (addr) {
          setFormData((prev) => ({
            ...prev,
            logradouro: addr.logradouro || prev.logradouro,
            bairro: addr.bairro || prev.bairro,
            cidade: addr.localidade || prev.cidade,
            uf: addr.uf || prev.uf,
          }))
          toast.success('Endereço preenchido automaticamente via CEP!')
        }
      } catch {
        // Silencioso
      } finally {
        setLoadingCep(false)
      }
    }
  }

  // Validação de Cupom
  const handleApplyCoupon = async () => {
    if (!formData.coupon_code.trim()) return
    setApplyingCoupon(true)
    try {
      const res = await validateCoupon({
        code: formData.coupon_code.trim(),
        price: basePromoPrice,
        course_slug: checkoutConfig?.course_slug || 'descubra-seu-proposito',
      })
      if (res.valid && res.calculated_discount) {
        setAppliedDiscount(res.calculated_discount)
        setAppliedCouponInfo(
          `Cupom ${res.code} aplicado: -R$ ${res.calculated_discount.toFixed(2).replace('.', ',')}`,
        )
        toast.success(`Cupom ${res.code} validado com sucesso!`)
      } else {
        setAppliedDiscount(0)
        setAppliedCouponInfo(null)
        toast.error(res.message || 'Cupom inválido ou expirado.')
      }
    } catch {
      toast.error('Erro ao validar cupom.')
    } finally {
      setApplyingCoupon(false)
    }
  }

  // Validações por etapa
  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!formData.student_name.trim() || formData.student_name.trim().length < 3) {
        toast.error('Informe o Nome Completo do aluno.')
        return false
      }
      if (!validateCpf(formData.student_cpf)) {
        toast.error('Informe um CPF válido (000.000.000-00).')
        return false
      }
      if (!formData.student_birthdate.trim() || formData.student_birthdate.length < 10) {
        toast.error('Informe a Data de Nascimento (dd/mm/aaaa).')
        return false
      }
      if (!formData.student_phone.trim() || formData.student_phone.length < 14) {
        toast.error('Informe o Telefone/WhatsApp válido.')
        return false
      }
      if (!formData.student_email.trim() || !formData.student_email.includes('@')) {
        toast.error('Informe o Melhor E-mail do aluno.')
        return false
      }
      return true
    }

    if (step === 2) {
      if (!formData.cep.trim() || formData.cep.length < 9) {
        toast.error('Informe um CEP válido.')
        return false
      }
      if (!formData.logradouro.trim()) {
        toast.error('Informe o Logradouro.')
        return false
      }
      if (!formData.numero.trim()) {
        toast.error('Informe o Número do endereço.')
        return false
      }
      if (!formData.bairro.trim() || !formData.cidade.trim() || !formData.uf.trim()) {
        toast.error('Preencha Bairro, Cidade e UF.')
        return false
      }
      return true
    }

    return true
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 6) {
        onStepChange(currentStep + 1)
      }
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      onStepChange(currentStep - 1)
    }
  }

  // Submissão Final do Wizard
  const handleConfirmEnrollment = async () => {
    setSubmitting(true)
    try {
      const payload = {
        student_name: formData.student_name.trim(),
        student_email: formData.student_email.trim().toLowerCase(),
        student_cpf: formData.student_cpf,
        student_rg: formData.student_rg,
        student_birthdate: formData.student_birthdate,
        student_phone: formData.student_phone,
        phone_secondary: formData.phone_secondary,
        cep: formData.cep,
        logradouro: formData.logradouro,
        numero: formData.numero,
        complemento: formData.complemento,
        bairro: formData.bairro,
        cidade: formData.cidade,
        uf: formData.uf,
        class_id: formData.class_id,
        attendance_day: formData.attendance_day,
        attendance_time: formData.attendance_time,
        payment_method: formData.payment_method,
        include_order_bump: formData.include_order_bump,
        coupon_code: formData.coupon_code.trim(),
        checkout_slug: checkoutConfig?.slug || 'matricula-presencial',
      }

      const res = await submitPresencialEnrollment(payload)
      setCreatedResult(res)
      onEnrollmentCreated?.(res)
      toast.success(
        `Matrícula nº ${res.access_code} criada com sucesso! Contrato nº ${res.contract_number} gerado.`,
      )
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao processar matrícula presencial.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* PASSO 1: DADOS PESSOAIS */}
      {/* ============================================================== */}
      {currentStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <Surface className="p-6 lg:col-span-2 space-y-6">
            <div className="flex items-center gap-3 border-b pb-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                <User className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-lg font-black tracking-tight">Dados Pessoais</h3>
                <p className="text-xs text-muted-foreground font-bold">Informações do aluno</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nome Completo */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-muted-foreground" /> Nome Completo{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formData.student_name}
                  onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                  placeholder="Nome completo do aluno"
                  className="rounded-2xl h-11 text-xs font-semibold"
                />
              </div>

              {/* CPF */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <span>#</span> CPF <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formData.student_cpf}
                  onChange={(e) =>
                    setFormData({ ...formData, student_cpf: maskCpf(e.target.value) })
                  }
                  placeholder="000.000.000-00"
                  className="rounded-2xl h-11 text-xs font-mono font-bold"
                />
              </div>

              {/* RG */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <span>📄</span> RG
                </label>
                <Input
                  value={formData.student_rg}
                  onChange={(e) => setFormData({ ...formData, student_rg: maskRg(e.target.value) })}
                  placeholder="00.000.000-0"
                  className="rounded-2xl h-11 text-xs font-mono"
                />
              </div>

              {/* Data de Nascimento */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" /> Data de Nascimento{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formData.student_birthdate}
                  onChange={(e) =>
                    setFormData({ ...formData, student_birthdate: maskDate(e.target.value) })
                  }
                  placeholder="dd/mm/aaaa"
                  className="rounded-2xl h-11 text-xs font-bold"
                />
              </div>

              {/* Telefone/WhatsApp */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" /> Telefone/WhatsApp{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formData.student_phone}
                  onChange={(e) =>
                    setFormData({ ...formData, student_phone: maskPhone(e.target.value) })
                  }
                  placeholder="(00) 00000-0000"
                  className="rounded-2xl h-11 text-xs font-bold font-mono"
                />
              </div>

              {/* Telefone 2 */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" /> Telefone 2 (opcional)
                </label>
                <Input
                  value={formData.phone_secondary}
                  onChange={(e) =>
                    setFormData({ ...formData, phone_secondary: maskPhone(e.target.value) })
                  }
                  placeholder="(00) 00000-0000"
                  className="rounded-2xl h-11 text-xs font-mono"
                />
              </div>

              {/* Melhor E-mail */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" /> Melhor E-mail{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="email"
                  value={formData.student_email}
                  onChange={(e) => setFormData({ ...formData, student_email: e.target.value })}
                  placeholder="email.aluno@provedor.com"
                  className="rounded-2xl h-11 text-xs font-medium"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button
                type="button"
                onClick={handleNext}
                className="gradient-button rounded-2xl px-6 font-black text-xs"
              >
                Próximo: Endereço →
              </Button>
            </div>
          </Surface>

          {/* Card Lateral Resumo da Matrícula */}
          <Surface className="p-6 space-y-4">
            <div className="flex items-center gap-2 border-b pb-3 text-violet-700 dark:text-violet-300">
              <Info className="h-4 w-4" />
              <h4 className="font-black text-sm">Resumo da Matrícula</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              O cadastro pessoal cria a conta do aluno na plataforma Comunidade MudarCurso e
              alimenta o contrato oficial de prestação educacional presencial.
            </p>
            <div className="rounded-2xl bg-violet-50/60 p-4 space-y-2 dark:bg-violet-950/20 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Turma Padrão:</span>
                <span className="font-bold text-foreground">Polo Central Presencial</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Carga Horária:</span>
                <span className="font-bold text-foreground">2h semanais</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Contrato Digital:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Ativo</span>
              </div>
            </div>
          </Surface>
        </div>
      )}

      {/* ============================================================== */}
      {/* PASSO 2: ENDEREÇO */}
      {/* ============================================================== */}
      {currentStep === 2 && (
        <Surface className="p-6 max-w-3xl space-y-6">
          <div className="flex items-center gap-3 border-b pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <MapPin className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-black tracking-tight">Endereço Residencial</h3>
              <p className="text-xs text-muted-foreground font-bold">
                Localização para validação cadastral e polo mais próximo
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* CEP */}
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-black text-foreground">
                CEP <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Input
                  value={formData.cep}
                  onChange={(e) => setFormData({ ...formData, cep: maskCep(e.target.value) })}
                  onBlur={handleCepBlur}
                  placeholder="00000-000"
                  className="rounded-2xl h-11 text-xs font-mono font-bold"
                />
                {loadingCep && (
                  <span className="absolute right-3 top-3 text-[10px] text-violet-600 animate-pulse font-bold">
                    Buscando...
                  </span>
                )}
              </div>
            </div>

            {/* Logradouro */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-black text-foreground">
                Logradouro (Rua/Avenida) <span className="text-rose-500">*</span>
              </label>
              <Input
                value={formData.logradouro}
                onChange={(e) => setFormData({ ...formData, logradouro: e.target.value })}
                placeholder="Ex: Av. Paulista"
                className="rounded-2xl h-11 text-xs"
              />
            </div>

            {/* Número */}
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-black text-foreground">
                Número <span className="text-rose-500">*</span>
              </label>
              <Input
                value={formData.numero}
                onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                placeholder="123"
                className="rounded-2xl h-11 text-xs"
              />
            </div>

            {/* Complemento */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-black text-foreground">Complemento (opcional)</label>
              <Input
                value={formData.complemento}
                onChange={(e) => setFormData({ ...formData, complemento: e.target.value })}
                placeholder="Apto 42, Bloco B"
                className="rounded-2xl h-11 text-xs"
              />
            </div>

            {/* Bairro */}
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-black text-foreground">
                Bairro <span className="text-rose-500">*</span>
              </label>
              <Input
                value={formData.bairro}
                onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                placeholder="Bairro"
                className="rounded-2xl h-11 text-xs"
              />
            </div>

            {/* Cidade */}
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-black text-foreground">
                Cidade <span className="text-rose-500">*</span>
              </label>
              <Input
                value={formData.cidade}
                onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                placeholder="Cidade"
                className="rounded-2xl h-11 text-xs"
              />
            </div>

            {/* UF */}
            <div className="space-y-1.5 sm:col-span-1">
              <label className="text-xs font-black text-foreground">
                UF <span className="text-rose-500">*</span>
              </label>
              <Input
                value={formData.uf}
                onChange={(e) =>
                  setFormData({ ...formData, uf: e.target.value.toUpperCase().slice(0, 2) })
                }
                placeholder="SP"
                maxLength={2}
                className="rounded-2xl h-11 text-xs font-bold uppercase"
              />
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              className="rounded-2xl text-xs font-bold"
            >
              ← Voltar
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              className="gradient-button rounded-2xl px-6 font-black text-xs"
            >
              Próximo: Curso & Turma →
            </Button>
          </div>
        </Surface>
      )}

      {/* ============================================================== */}
      {/* PASSO 3: CURSO & TURMA */}
      {/* ============================================================== */}
      {currentStep === 3 && (
        <Surface className="p-6 max-w-3xl space-y-6">
          <div className="flex items-center gap-3 border-b pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <GraduationCap className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-black tracking-tight">Curso & Turma Presencial</h3>
              <p className="text-xs text-muted-foreground font-bold">
                Selecione o programa pedagógico e a turma presencial
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-black text-foreground mb-1 block">
                Curso / Programa
              </label>
              <select
                value={formData.course_id}
                onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
                className="w-full rounded-2xl border border-input bg-background px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-violet-500 focus:outline-none"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} — R$ {c.price ? c.price.toFixed(2).replace('.', ',') : '197,00'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-black text-foreground mb-1 block">
                Turma de Destino
              </label>
              <select
                value={formData.class_id}
                onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                className="w-full rounded-2xl border border-input bg-background px-4 py-3 text-xs font-bold focus:ring-2 focus:ring-violet-500 focus:outline-none"
              >
                {classes.map((cl) => (
                  <option key={cl.id} value={cl.id}>
                    {cl.name} ({cl.schedule_days || 'Semanal'} · {cl.schedule_start_time || '19:00'}{' '}
                    às {cl.schedule_end_time || '21:00'})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-violet-900/40 dark:bg-violet-950/20">
              <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-300">
                Polo mais próximo
              </span>
              <p className="text-xs font-bold text-foreground mt-0.5">
                Polo Central Comunidade MudarCurso (Ambiente com salas climatizadas, lousa digital e
                estacionamento).
              </p>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              className="rounded-2xl text-xs font-bold"
            >
              ← Voltar
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              className="gradient-button rounded-2xl px-6 font-black text-xs"
            >
              Próximo: Checkout & Pagamento →
            </Button>
          </div>
        </Surface>
      )}

      {/* ============================================================== */}
      {/* PASSO 4: PAGAMENTO / CHECKOUT MUDARCURSO · PASSO 2 (CONFORME PRINT) */}
      {/* ============================================================== */}
      {currentStep === 4 && (
        <div className="space-y-6">
          {/* Header conforme Print */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground">
                Checkout MudarCurso · Passo 2
              </h3>
              <p className="text-xs text-muted-foreground font-medium">
                Após cadastrar o aluno, escolha aqui a forma de pagamento e o horário da turma.
                Contrato é enviado por email e WhatsApp ao confirmar.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenAdvancedEdit?.()}
              className="rounded-full border-violet-300 bg-white text-xs font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:bg-card dark:text-violet-300 gap-1.5 shadow-xs shrink-0 self-start sm:self-center"
            >
              <span>⚙ Edição avançada</span>
              <Badge className="bg-purple-600 text-white text-[9px] py-0 px-1.5">Admin</Badge>
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Coluna Esquerda: Seus Dados, Turma Presencial, Forma de Pagamento, Order Bump (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Card 1: Seus Dados */}
              <Surface className="p-5 space-y-4">
                <h4 className="text-sm font-black text-foreground">Seus Dados</h4>
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      Nome completo
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground/60" />
                      <Input
                        value={formData.student_name}
                        onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                        placeholder="Seu nome"
                        className="rounded-2xl pl-9 text-xs h-10 font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      E-mail
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground/60" />
                      <Input
                        type="email"
                        value={formData.student_email}
                        onChange={(e) =>
                          setFormData({ ...formData, student_email: e.target.value })
                        }
                        placeholder="seu@email.com"
                        className="rounded-2xl pl-9 text-xs h-10 font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                        CPF
                      </label>
                      <Input
                        value={formData.student_cpf}
                        onChange={(e) =>
                          setFormData({ ...formData, student_cpf: maskCpf(e.target.value) })
                        }
                        placeholder="000.000.000-00"
                        className="rounded-2xl text-xs h-10 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                        WhatsApp
                      </label>
                      <Input
                        value={formData.student_phone}
                        onChange={(e) =>
                          setFormData({ ...formData, student_phone: maskPhone(e.target.value) })
                        }
                        placeholder="(11) 99999-9999"
                        className="rounded-2xl text-xs h-10 font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>
              </Surface>

              {/* Card 2: Escolha sua turma presencial */}
              <Surface className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-purple-600" />
                    <h4 className="text-sm font-black text-foreground">
                      Escolha sua turma presencial
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Polo mais próximo
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  2h semanais. Vagas atualizam em tempo real.
                </p>

                {/* Seletor DIA DA SEMANA */}
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block mb-2">
                    DIA DA SEMANA
                  </span>
                  <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                    {WEEKDAYS.map((d) => {
                      const isSelected = formData.attendance_day === d.key
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setFormData({ ...formData, attendance_day: d.key })}
                          className={cn(
                            'flex flex-col items-center justify-center rounded-2xl py-2 px-1 border transition-all',
                            isSelected
                              ? 'border-violet-600 bg-violet-600 text-white shadow-sm ring-2 ring-violet-500/20'
                              : 'border-border bg-background hover:border-violet-300 text-foreground',
                          )}
                        >
                          <span className="text-xs font-black">{d.label}</span>
                          <span
                            className={cn(
                              'text-[9px] font-semibold mt-0.5',
                              isSelected ? 'text-violet-100' : 'text-muted-foreground',
                            )}
                          >
                            {d.vagas} vagas
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Seletor HORÁRIO */}
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-2">
                    <Clock className="h-3 w-3" /> HORÁRIO
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(() => {
                      // Se houver horários cadastrados na coleção class_schedules para esse dia, priorizar
                      const customDaySchedules = dbSchedules
                        .filter(
                          (s) =>
                            s.active !== false &&
                            (s.day_of_week === formData.attendance_day ||
                              s.day_of_week.startsWith(formData.attendance_day.split('-')[0])),
                        )
                        .map((s) => `${s.start_time} às ${s.end_time}`)

                      const availableSlots =
                        customDaySchedules.length > 0
                          ? Array.from(new Set(customDaySchedules))
                          : TIME_SLOTS[formData.attendance_day] || ['19:00 às 21:00']

                      return availableSlots.map((t) => {
                        const isTimeSelected = formData.attendance_time === t
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setFormData({ ...formData, attendance_time: t })}
                            className={cn(
                              'rounded-xl border py-2 px-3 text-xs font-bold transition-all text-center',
                              isTimeSelected
                                ? 'border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'
                                : 'border-border bg-card text-foreground hover:border-violet-200',
                            )}
                          >
                            {t}
                          </button>
                        )
                      })
                    })()}
                  </div>
                </div>
              </Surface>

              {/* Card 3: Forma de Pagamento */}
              <Surface className="p-5 space-y-4">
                <h4 className="text-sm font-black text-foreground">Forma de Pagamento</h4>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {/* Opção Grátis */}
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, payment_method: 'GRATIS' })}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-2xl py-2.5 px-1 border transition-all text-center',
                      formData.payment_method === 'GRATIS'
                        ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                        : 'border-border hover:border-violet-300',
                    )}
                  >
                    <span className="text-sm">🎁</span>
                    <strong className="text-[11px] font-black mt-1">Grátis</strong>
                    <span className="text-[9px] text-muted-foreground leading-tight">
                      Acesso imediato
                    </span>
                  </button>

                  {/* Opção Assinatura */}
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, payment_method: 'ASSINATURA' })}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-2xl py-2.5 px-1 border transition-all text-center',
                      formData.payment_method === 'ASSINATURA'
                        ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                        : 'border-border hover:border-violet-300',
                    )}
                  >
                    <Badge className="absolute -top-2 bg-purple-600 text-white text-[8px] py-0 px-1 font-black">
                      ILIMITADO
                    </Badge>
                    <span className="text-sm">👑</span>
                    <strong className="text-[11px] font-black mt-1">Assinatura</strong>
                    <span className="text-[9px] text-muted-foreground leading-tight">
                      Ilimitado mensal
                    </span>
                  </button>

                  {/* Opção PIX (Destaque do Print) */}
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, payment_method: 'PIX' })}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-2xl py-2.5 px-1 border-2 transition-all text-center',
                      formData.payment_method === 'PIX'
                        ? 'border-purple-600 bg-purple-50/70 text-purple-700 ring-2 ring-purple-500/20 dark:bg-purple-950/40 dark:text-purple-300'
                        : 'border-border hover:border-violet-300',
                    )}
                  >
                    <Badge className="absolute -top-2 bg-emerald-500 text-white text-[8px] py-0 px-1 font-black">
                      -10%
                    </Badge>
                    <QrCode className="h-4 w-4 text-purple-600" />
                    <strong className="text-[11px] font-black mt-1">PIX</strong>
                    <span className="text-[9px] text-purple-700 dark:text-purple-300 leading-tight font-bold">
                      Aprovação instantânea
                    </span>
                  </button>

                  {/* Opção Cartão */}
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, payment_method: 'CARTAO' })}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-2xl py-2.5 px-1 border transition-all text-center',
                      formData.payment_method === 'CARTAO'
                        ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                        : 'border-border hover:border-violet-300',
                    )}
                  >
                    <span className="text-sm">💳</span>
                    <strong className="text-[11px] font-black mt-1">Cartão</strong>
                    <span className="text-[9px] text-muted-foreground leading-tight">
                      Até {maxInstallments}x
                    </span>
                  </button>

                  {/* Opção Boleto */}
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, payment_method: 'BOLETO' })}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-2xl py-2.5 px-1 border transition-all text-center',
                      formData.payment_method === 'BOLETO'
                        ? 'border-purple-600 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                        : 'border-border hover:border-violet-300',
                    )}
                  >
                    <span className="text-sm">📄</span>
                    <strong className="text-[11px] font-black mt-1">Boleto</strong>
                    <span className="text-[9px] text-muted-foreground leading-tight">
                      Até {maxInstallments}x
                    </span>
                  </button>
                </div>

                {/* Bloco Verde % Desconto PIX integrado às Regras Financeiras */}
                {formData.payment_method === 'PIX' && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <h5 className="text-xs font-black text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <span>%</span> Desconto PIX: {pixDiscountPercent}%
                    </h5>
                    <p className="text-xs text-emerald-900 dark:text-emerald-200">
                      Pague <strong>R$ {finalTotal.toFixed(2).replace('.', ',')}</strong> à vista
                      via PIX (-{pixDiscountPercent}% configurado nas regras financeiras). QR Code
                      gerado após confirmar o pedido.
                    </p>
                  </div>
                )}
              </Surface>

              {/* Card 4: Oferta Especial / Order Bump (conforme print com badge roxa) */}
              <div
                onClick={() =>
                  setFormData({ ...formData, include_order_bump: !formData.include_order_bump })
                }
                className={cn(
                  'cursor-pointer relative overflow-hidden rounded-3xl border-2 p-5 transition-all shadow-sm',
                  formData.include_order_bump
                    ? 'border-purple-500 bg-purple-100/40 dark:bg-purple-950/40'
                    : 'border-purple-200 bg-purple-50/30 hover:border-purple-300 dark:border-purple-900/40 dark:bg-purple-950/10',
                )}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="rounded-full bg-purple-600 text-white font-black text-[9px] px-2.5 py-0.5 flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> {bumpBadge}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={formData.include_order_bump}
                      onChange={() => {}}
                      className="mt-1 h-5 w-5 rounded-md accent-purple-600"
                    />
                    <div>
                      <h4 className="text-sm font-black text-foreground">{bumpTitle}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {checkoutConfig?.bump_description ||
                          'Adicione materiais complementares exclusivos e mentoria'}
                      </p>
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 inline-block">
                        🎁 {checkoutConfig?.bump_highlight_tag || 'Material Prático Incluso'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-muted-foreground font-bold block">
                      Por apenas
                    </span>
                    <strong className="text-base font-black text-purple-700 dark:text-purple-300">
                      R$ {bumpPrice.toFixed(2).replace('.', ',')}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Coluna Direita: Imagem Produto, Título, Benefícios, Urgência, Resumo do Pedido (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Card Produto conforme Print */}
              <Surface className="overflow-hidden p-0 border border-violet-100 dark:border-violet-900/40">
                <div className="relative h-44 w-full overflow-hidden bg-violet-100">
                  <img
                    src={
                      checkoutConfig?.product_image_url ||
                      'https://img.usecurling.com/p/800/600?q=students%20group%20classroom%20laptop&color=violet'
                    }
                    alt="Produto"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge className="bg-purple-600 text-white font-bold text-[10px]">
                      {checkoutConfig?.badge_category || 'Curso'}
                    </Badge>
                    <Badge className="bg-rose-500 text-white font-bold text-[10px]">
                      {checkoutConfig?.badge_discount || '-50% OFF'}
                    </Badge>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <h3 className="text-base font-black text-foreground leading-snug">
                      {checkoutConfig?.product_title ||
                        'Descubra Seu Propósito: Da Paixão ao Negócio Lucrativo'}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {checkoutConfig?.product_description ||
                        'Um curso completo para identificar sua paixão, validar sua ideia e criar um negócio real.'}
                    </p>
                  </div>

                  {/* Benefícios com Checks Verdes */}
                  <div className="space-y-2 border-t pt-3">
                    {(
                      checkoutConfig?.benefits || [
                        'Acesso vitalício a todas as aulas',
                        'Exercícios práticos com feedback',
                        'Comunidade exclusiva de alunos',
                        'Certificado de conclusão',
                        'Suporte direto com o instrutor',
                      ]
                    ).map((b, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-xs font-bold text-foreground/90"
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>

                  {/* Preço de Destaque R$ 197,00 */}
                  <div className="flex items-baseline gap-2 pt-2 border-t">
                    <span className="text-2xl font-black text-foreground">
                      R$ {basePromoPrice.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-sm font-bold text-muted-foreground line-through">
                      R$ {baseOriginalPrice.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>
              </Surface>

              {/* Card Urgência "Oferta expira em: 14 : 26" */}
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 flex items-center justify-between dark:border-rose-900/40 dark:bg-rose-950/20">
                <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 font-extrabold text-xs">
                  <span>🔥</span> Oferta expira em:
                </div>
                <div className="flex items-center gap-1.5 font-black text-xs text-rose-800 dark:text-rose-300">
                  <span className="rounded-lg bg-rose-200/80 px-2 py-1 dark:bg-rose-900/60">
                    14
                  </span>
                  <span>:</span>
                  <span className="rounded-lg bg-rose-200/80 px-2 py-1 dark:bg-rose-900/60">
                    26
                  </span>
                </div>
              </div>

              {/* Card Resumo do Pedido conforme Print */}
              <Surface className="p-5 space-y-4">
                <h4 className="text-sm font-black text-foreground">Resumo do Pedido</h4>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="text-muted-foreground">Produto</span>
                    <div className="flex items-center gap-2">
                      <span className="line-through text-muted-foreground">
                        R$ {baseOriginalPrice.toFixed(2).replace('.', ',')}
                      </span>
                      <span className="text-foreground font-black">
                        R$ {basePromoPrice.toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  </div>

                  {formData.include_order_bump && (
                    <div className="flex justify-between font-bold text-purple-700 dark:text-purple-300">
                      <span>{bumpTitle}</span>
                      <span>+R$ {bumpPrice.toFixed(2).replace('.', ',')}</span>
                    </div>
                  )}

                  {appliedDiscount > 0 && (
                    <div className="flex justify-between font-bold text-emerald-600">
                      <span>Cupom de Desconto</span>
                      <span>-R$ {appliedDiscount.toFixed(2).replace('.', ',')}</span>
                    </div>
                  )}

                  {formData.payment_method === 'PIX' && (
                    <div className="flex justify-between font-black text-emerald-600 dark:text-emerald-400">
                      <span>Desconto PIX</span>
                      <span>-R$ {pixDiscount.toFixed(2).replace('.', ',')}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-baseline pt-2 border-t font-black">
                    <span className="text-sm">Total</span>
                    <span className="text-xl text-foreground font-black">
                      R$ {finalTotal.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>

                {/* Campo Cupom */}
                <div className="flex gap-2 pt-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      value={formData.coupon_code}
                      onChange={(e) =>
                        setFormData({ ...formData, coupon_code: e.target.value.toUpperCase() })
                      }
                      placeholder="CUPOM DE DESCONTO"
                      className="rounded-2xl pl-8 text-xs font-mono font-bold h-9 uppercase"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon || !formData.coupon_code.trim()}
                    className="rounded-2xl text-xs font-bold h-9"
                  >
                    ✓ Aplicar
                  </Button>
                </div>
                {appliedCouponInfo && (
                  <span className="text-[11px] font-bold text-emerald-600 block">
                    {appliedCouponInfo}
                  </span>
                )}

                {/* Botão Grande Roxo do Print "🔒 Gerar PIX →" */}
                <Button
                  type="button"
                  onClick={handleNext}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Lock className="h-4 w-4" />
                  {formData.payment_method === 'PIX'
                    ? '🔒 Gerar PIX →'
                    : formData.payment_method === 'GRATIS'
                      ? 'Liberar Acesso Grátis →'
                      : 'Avançar para o Contrato →'}
                </Button>

                {/* Selos de Rodapé do Print */}
                <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-2 border-t font-semibold">
                  <span className="flex items-center gap-1">🔒 Pagamento seguro</span>
                  <span className="flex items-center gap-1">📋 Dados protegidos</span>
                  <span className="flex items-center gap-1">✅ Garantia total</span>
                </div>
              </Surface>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PASSO 5: CONTRATO */}
      {/* ============================================================== */}
      {currentStep === 5 && (
        <Surface className="p-6 max-w-3xl space-y-6">
          <div className="flex items-center gap-3 border-b pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-black tracking-tight">
                Contrato de Matrícula Presencial
              </h3>
              <p className="text-xs text-muted-foreground font-bold">
                Termo educacional para assinatura digital e envio automático
              </p>
            </div>
          </div>

          <div className="rounded-2xl border p-4 bg-muted/20 space-y-3 text-xs leading-relaxed max-h-80 overflow-y-auto">
            <h4 className="font-black text-sm text-center text-violet-900 dark:text-violet-200">
              INSTRUMENTO PARTICULAR DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS
            </h4>
            <p>
              <strong>CONTRATADA:</strong> COMUNIDADE MUDARCURSO LTDA, polo presencial autorizado de
              capacitação.
            </p>
            <p>
              <strong>CONTRATANTE (ALUNO):</strong> {formData.student_name || '[Nome do Aluno]'},
              CPF nº {formData.student_cpf || '[000.000.000-00]'}, residente em{' '}
              {formData.logradouro ? `${formData.logradouro}, ${formData.numero}` : '[Endereço]'},{' '}
              {formData.cidade}/{formData.uf}.
            </p>
            <p>
              <strong>OBJETO:</strong> Matrícula no curso{' '}
              <strong>{checkoutConfig?.product_title || 'Descubra Seu Propósito'}</strong>, com
              aulas presenciais semanais toda <strong>{formData.attendance_day}</strong> no horário
              das <strong>{formData.attendance_time}</strong>.
            </p>
            <p>
              <strong>VALOR TOTAL:</strong> R$ {finalTotal.toFixed(2).replace('.', ',')} via
              modalidade <strong>{formData.payment_method}</strong>.
            </p>
            <p>
              <strong>POLÍTICA DE GARANTIA:</strong> O aluno dispõe de 7 dias de garantia
              incondicional conforme Código de Defesa do Consumidor e termos contratuais.
            </p>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-violet-50/70 border border-violet-100 dark:bg-violet-950/30 dark:border-violet-900/40">
            <input
              type="checkbox"
              id="terms"
              checked={formData.terms_accepted}
              onChange={(e) => setFormData({ ...formData, terms_accepted: e.target.checked })}
              className="h-5 w-5 rounded-md accent-violet-600"
            />
            <label htmlFor="terms" className="text-xs font-bold cursor-pointer text-foreground">
              Declaro que os dados fornecidos são verídicos e aceito os termos do contrato
              presencial. Autorizo o envio da cópia autenticada por E-mail e WhatsApp.
            </label>
          </div>

          <div className="flex justify-between pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              className="rounded-2xl text-xs font-bold"
            >
              ← Voltar
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              disabled={!formData.terms_accepted}
              className="gradient-button rounded-2xl px-6 font-black text-xs"
            >
              Próximo: Revisão Final →
            </Button>
          </div>
        </Surface>
      )}

      {/* ============================================================== */}
      {/* PASSO 6: REVISÃO FINAL */}
      {/* ============================================================== */}
      {currentStep === 6 && (
        <Surface className="p-6 max-w-3xl space-y-6">
          <div className="flex items-center gap-3 border-b pb-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <h3 className="text-lg font-black tracking-tight">Revisão Final da Matrícula</h3>
              <p className="text-xs text-muted-foreground font-bold">
                Confira todas as informações antes de oficializar a vaga do aluno
              </p>
            </div>
          </div>

          {/* Dados resumidos em cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl border p-4 bg-muted/10 space-y-1.5">
              <strong className="block text-violet-700 dark:text-violet-300 uppercase tracking-wide text-[10px]">
                Aluno & Contato
              </strong>
              <p className="font-extrabold text-sm">{formData.student_name}</p>
              <p className="text-muted-foreground">CPF: {formData.student_cpf}</p>
              <p className="text-muted-foreground">E-mail: {formData.student_email}</p>
              <p className="text-muted-foreground">WhatsApp: {formData.student_phone}</p>
            </div>

            <div className="rounded-2xl border p-4 bg-muted/10 space-y-1.5">
              <strong className="block text-violet-700 dark:text-violet-300 uppercase tracking-wide text-[10px]">
                Turma & Horário Presencial
              </strong>
              <p className="font-extrabold text-sm">
                {checkoutConfig?.product_title || 'Descubra Seu Propósito'}
              </p>
              <p className="text-muted-foreground">
                Dia da Semana: <strong>{formData.attendance_day}</strong>
              </p>
              <p className="text-muted-foreground">
                Horário: <strong>{formData.attendance_time}</strong>
              </p>
              <p className="text-muted-foreground">
                Endereço: {formData.logradouro}, {formData.numero} - {formData.cidade}/{formData.uf}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-r from-violet-50 to-pink-50 p-4 border border-violet-100 dark:from-violet-950/30 dark:to-pink-950/20 dark:border-violet-900/40 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-muted-foreground block">
                Forma de Pagamento: {formData.payment_method}
              </span>
              <strong className="text-xl font-black text-foreground">
                Total: R$ {finalTotal.toFixed(2).replace('.', ',')}
              </strong>
            </div>
            <Badge className="bg-emerald-600 text-white font-black text-xs py-1 px-3">
              {formData.payment_method === 'PIX'
                ? 'PIX com 10% OFF'
                : formData.payment_method === 'GRATIS'
                  ? 'Bolsa 100%'
                  : 'Cobrança Asaas'}
            </Badge>
          </div>

          {/* Resultado Pós Matrícula (se já enviou) */}
          {createdResult && (
            <div className="rounded-3xl border-2 border-emerald-500 bg-emerald-50/70 p-5 space-y-4 dark:bg-emerald-950/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                  <h4 className="font-black text-sm">
                    Matrícula Confirmada! Código: {createdResult.access_code}
                  </h4>
                </div>
                <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                  Credenciais EAD Ativas
                </Badge>
              </div>

              <div className="text-xs space-y-1.5 text-emerald-900 dark:text-emerald-200">
                <p>
                  Contrato emitido: <strong>{createdResult.contract_number}</strong>
                </p>
                <div className="p-3 bg-white/80 dark:bg-card/80 rounded-xl border border-emerald-200 dark:border-emerald-900 space-y-1">
                  <div className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    Credenciais automáticas do aluno (EAD):
                  </div>
                  <div className="font-mono text-xs text-foreground">
                    Senha padrão gerada: <strong>12345</strong> (login derivado do nome)
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Link de assinatura eletrônica enviado por WhatsApp (Donna Simpática) e E-mail.
                  </div>
                </div>
                <p>
                  Notificações: {createdResult.sent_email ? '✓ E-mail enviado' : 'E-mail em fila'} ·{' '}
                  {createdResult.sent_whatsapp ? '✓ WhatsApp enviado' : 'WhatsApp pronto'}
                </p>
              </div>
              {createdResult.pix_copy_paste && (
                <div className="space-y-2 pt-2 border-t border-emerald-200 dark:border-emerald-900">
                  <span className="text-xs font-bold">PIX Copia e Cola:</span>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={createdResult.pix_copy_paste}
                      className="text-xs font-mono bg-white dark:bg-card"
                    />
                    <Button
                      type="button"
                      onClick={() => {
                        if (createdResult.pix_copy_paste) {
                          navigator.clipboard.writeText(createdResult.pix_copy_paste)
                          toast.success('Código PIX copiado!')
                        }
                      }}
                      className="gradient-button text-xs font-bold"
                    >
                      Copiar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-between pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              disabled={submitting}
              className="rounded-2xl text-xs font-bold"
            >
              ← Voltar
            </Button>
            <Button
              type="button"
              onClick={handleConfirmEnrollment}
              disabled={submitting || Boolean(createdResult)}
              className="gradient-button rounded-2xl px-8 font-black text-sm h-12 shadow-md"
            >
              {submitting ? 'Confirmando...' : 'Confirmar Matrícula Presencial ✓'}
            </Button>
          </div>
        </Surface>
      )}
    </div>
  )
}
