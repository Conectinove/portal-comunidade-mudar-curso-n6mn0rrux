import { useState, useEffect } from 'react'
import {
  CreditCard,
  Sparkles,
  ShieldCheck,
  Eye,
  Save,
  Plus,
  Trash2,
  RefreshCw,
  Clock,
  Gift,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ShoppingBag,
  Info,
  Tag,
  Copy,
  Check,
  Edit2,
  Sliders,
  Globe,
  Layers,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { UniversalOnboardingConfig } from '@/components/classroom/UniversalOnboardingConfig'
import { Surface } from '@/components/community/CommunityUI'
import {
  getCheckoutSettings,
  saveCheckoutSettings,
  listCheckoutSettings,
  deleteCheckoutSettings,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '@/services/community'
import type { CheckoutSettingsRecord, CouponRecord } from '@/types/community'

export const DEFAULT_CHECKOUT_CONFIG: Omit<CheckoutSettingsRecord, 'id' | 'created' | 'updated'> = {
  slug: 'serpro',
  header_title: 'Checkout Seguro',
  show_social_proof: true,
  social_proof_text: '47 comprando agora',
  show_security_badge: true,
  security_badge_text: 'Dados protegidos',
  show_promo_banner: true,
  promo_banner_text:
    '🎉 Oferta especial · Grátis · Assinatura · PIX · Cartão · Boleto — todas as formas de pagamento em um só lugar',
  published: true,
  course_slug: 'serpro-capacitacao',
  badge_category: 'Carreira Pública & Tecnologia',
  badge_discount: '-50% OFF',
  product_title: 'SERPRÓ — Tecnologia, Métodos & Carreira Pública',
  product_description:
    'Formação preparatória completa para a carreira pública e tecnologia no SERPRÓ. Método 360 validado com resolução intensiva de questões comentadas, imersões semanais ao vivo, materiais atualizados em PDF e mentoria contínua com a Donna Simpática. Não é só um curso: é o seu plano de aprovação definitivo.',
  product_image_url: 'https://img.usecurling.com/p/800/600?q=study%20laptop%20student&color=violet',
  benefits: [
    'Aulas ao vivo + gravações para sempre com acesso vitalício',
    'Materiais e resumos em PDF completos e esquematizados',
    'Certificado oficial com validação pública e carga horária',
    'Comunidade gamificada com ranking, simulados e desafios semanais',
    'Suporte direto no WhatsApp com a Donna Simpática e mentores',
  ],
  original_price: 597.0,
  promo_price: 297.0,
  max_installments: 10,
  interest_free_installments: 6,
  monthly_interest_rate: 1.99,
  bank_slip_note: '1 boleto à vista, vencimento em 3 dias úteis. Acesso após compensação.',
  bump_enabled: true,
  bump_badge: 'Oferta Especial',
  bump_title: 'Leve Junto: Guia Estratégico de Estudos + Simulados Comentados',
  bump_description:
    'Por apenas R$ 9,90, adicione o Caderno Exclusivo de Questões Gabaritadas + Cronograma de Estudos Passo a Passo de 30 dias para acelerar sua aprovação.',
  bump_price: 9.9,
  bump_highlight_tag: 'Material Prático em PDF + Planner de Estudos',
  warranty_enabled: true,
  warranty_days: 7,
  warranty_title: 'Garantia Incondicional de 7 Dias',
  warranty_text:
    'Se você entrar e sentir que o treinamento não é para você, basta solicitar o reembolso em até 7 dias que devolvemos 100% do seu investimento. Sem burocracia.',
  countdown_enabled: true,
  countdown_label: 'Condição especial expira em:',
  countdown_duration_minutes: 15,
}

export function AdminCheckoutTab() {
  const [subTab, setSubTab] = useState<'checkouts' | 'coupons'>('checkouts')

  // Lista de checkouts disponíveis
  const [checkoutsList, setCheckoutsList] = useState<CheckoutSettingsRecord[]>([])
  const [selectedSlug, setSelectedSlug] = useState<string>('serpro')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<CheckoutSettingsRecord>({
    id: '',
    ...DEFAULT_CHECKOUT_CONFIG,
  })

  // Novo benefício
  const [newBenefit, setNewBenefit] = useState('')

  // Modal Novo Checkout
  const [isNewCheckoutModalOpen, setIsNewCheckoutModalOpen] = useState(false)
  const [newCheckoutSlug, setNewCheckoutSlug] = useState('')
  const [newCheckoutTitle, setNewCheckoutTitle] = useState('')
  const [newCheckoutPrice, setNewCheckoutPrice] = useState('97.00')

  // Estado de Cupons
  const [coupons, setCoupons] = useState<CouponRecord[]>([])
  const [loadingCoupons, setLoadingCoupons] = useState(false)
  const [couponModalOpen, setCouponModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<CouponRecord | null>(null)
  const [onboardingCoupon, setOnboardingCoupon] = useState<CouponRecord | null>(null)
  const [couponForm, setCouponForm] = useState<{
    code: string
    discount_type: 'percentage' | 'fixed'
    discount_value: number
    expires_at: string
    max_uses: number
    active: boolean
    course_slug: string
    description: string
  }>({
    code: '',
    discount_type: 'percentage',
    discount_value: 10,
    expires_at: '',
    max_uses: 100,
    active: true,
    course_slug: '',
    description: '',
  })

  // Carregar lista de checkouts
  const loadCheckouts = async (preferredSlug?: string) => {
    try {
      const list = await listCheckoutSettings()
      setCheckoutsList(list)
      const targetSlug = preferredSlug || selectedSlug || (list[0]?.slug ?? 'serpro')
      const target = list.find((c) => c.slug === targetSlug) || list[0]
      if (target) {
        setSelectedSlug(target.slug)
        setForm({
          ...DEFAULT_CHECKOUT_CONFIG,
          ...target,
          benefits: Array.isArray(target.benefits)
            ? target.benefits
            : DEFAULT_CHECKOUT_CONFIG.benefits,
        })
      }
    } catch (err) {
      console.error('Erro ao listar checkouts:', err)
    }
  }

  // Carregar dados iniciais
  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true)
      try {
        await loadCheckouts()
      } finally {
        if (mounted) setLoading(false)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  // Trocar de checkout selecionado
  const handleSelectCheckout = async (slug: string) => {
    setSelectedSlug(slug)
    setLoading(true)
    try {
      const data = await getCheckoutSettings(slug)
      if (data) {
        setForm({
          ...DEFAULT_CHECKOUT_CONFIG,
          ...data,
          benefits: Array.isArray(data.benefits) ? data.benefits : DEFAULT_CHECKOUT_CONFIG.benefits,
        })
      }
    } catch (err) {
      console.error('Erro ao trocar de checkout:', err)
    } finally {
      setLoading(false)
    }
  }

  // Carregar cupons
  const loadCouponsList = async () => {
    setLoadingCoupons(true)
    try {
      const list = await listCoupons()
      setCoupons(list)
    } catch (err) {
      console.error('Erro ao listar cupons:', err)
    } finally {
      setLoadingCoupons(false)
    }
  }

  useEffect(() => {
    if (subTab === 'coupons') {
      void loadCouponsList()
    }
  }, [subTab])

  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await saveCheckoutSettings({
        ...form,
        slug: selectedSlug,
      })
      setForm(updated)
      await loadCheckouts(updated.slug)
      toast.success('Configurações do checkout salvas com sucesso!')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar configurações do checkout.')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateNewCheckout = async () => {
    const rawSlug = newCheckoutSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
    if (!rawSlug) {
      toast.error('Informe um identificador / slug válido (ex: planner360-pro).')
      return
    }
    if (!newCheckoutTitle.trim()) {
      toast.error('Informe o título do produto.')
      return
    }

    const price = parseFloat(newCheckoutPrice) || 97.0
    const newRecordData: Partial<CheckoutSettingsRecord> & { slug: string } = {
      ...DEFAULT_CHECKOUT_CONFIG,
      slug: rawSlug,
      published: false,
      product_title: newCheckoutTitle.trim(),
      header_title: `Matrícula — ${newCheckoutTitle.trim()}`,
      promo_price: price,
      original_price: price * 2,
      course_slug: rawSlug,
    }

    try {
      setSaving(true)
      const created = await saveCheckoutSettings(newRecordData)
      setIsNewCheckoutModalOpen(false)
      setNewCheckoutSlug('')
      setNewCheckoutTitle('')
      setNewCheckoutPrice('97.00')
      await loadCheckouts(created.slug)
      toast.success(`Checkout "${created.slug}" criado com sucesso!`)
    } catch (err) {
      console.error('Erro ao criar novo checkout:', err)
      toast.error('Não foi possível criar o novo checkout.')
    } finally {
      setSaving(false)
    }
  }

  // Ações de Cupons
  const handleOpenCouponModal = (coupon?: CouponRecord) => {
    if (coupon) {
      setEditingCoupon(coupon)
      setCouponForm({
        code: coupon.code,
        discount_type: coupon.discount_type || 'percentage',
        discount_value: coupon.discount_value || 10,
        expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
        max_uses: coupon.max_uses || 100,
        active: coupon.active !== false,
        course_slug: coupon.course_slug || '',
        description: coupon.description || '',
      })
    } else {
      setEditingCoupon(null)
      setCouponForm({
        code: '',
        discount_type: 'percentage',
        discount_value: 10,
        expires_at: '',
        max_uses: 100,
        active: true,
        course_slug: '',
        description: '',
      })
    }
    setCouponModalOpen(true)
  }

  const handleSaveCoupon = async () => {
    const code = couponForm.code.trim().toUpperCase()
    if (!code) {
      toast.error('O código do cupom é obrigatório.')
      return
    }
    if (couponForm.discount_value <= 0) {
      toast.error('Informe um valor de desconto válido.')
      return
    }

    try {
      const payload: Partial<CouponRecord> = {
        code,
        discount_type: couponForm.discount_type,
        discount_value: Number(couponForm.discount_value),
        active: Boolean(couponForm.active),
        max_uses: Number(couponForm.max_uses) || 0,
        course_slug: couponForm.course_slug.trim(),
        description: couponForm.description.trim(),
        expires_at: couponForm.expires_at
          ? new Date(couponForm.expires_at).toISOString()
          : undefined,
      }

      if (editingCoupon) {
        await updateCoupon(editingCoupon.id, payload)
        toast.success('Cupom atualizado com sucesso!')
      } else {
        await createCoupon(payload)
        toast.success('Cupom criado com sucesso!')
      }
      setCouponModalOpen(false)
      void loadCouponsList()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar cupom.')
    }
  }

  const handleToggleCouponActive = async (coupon: CouponRecord) => {
    try {
      await updateCoupon(coupon.id, { active: !coupon.active })
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? { ...c, active: !c.active } : c)))
      toast.success(coupon.active ? 'Cupom desativado.' : 'Cupom ativado!')
    } catch (err) {
      toast.error('Erro ao atualizar status do cupom.')
    }
  }

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm('Deseja realmente excluir este cupom?')) return
    try {
      await deleteCoupon(id)
      setCoupons((prev) => prev.filter((c) => c.id !== id))
      toast.success('Cupom excluído com sucesso!')
    } catch (err) {
      toast.error('Erro ao excluir cupom.')
    }
  }

  const handleAddBenefit = () => {
    if (!newBenefit.trim()) return
    const current = form.benefits || []
    setForm({
      ...form,
      benefits: [...current, newBenefit.trim()],
    })
    setNewBenefit('')
  }

  const handleRemoveBenefit = (index: number) => {
    const current = form.benefits || []
    setForm({
      ...form,
      benefits: current.filter((_, i) => i !== index),
    })
  }

  // Cálculo de parcelas para o preview
  const installmentOptions = []
  const maxInst = Math.max(1, Math.min(12, Number(form.max_installments) || 10))
  const interestFree = Math.max(1, Number(form.interest_free_installments) || 6)
  const monthlyRate = (Number(form.monthly_interest_rate) || 1.99) / 100
  const promoPrice = Number(form.promo_price) || 297

  for (let i = 1; i <= maxInst; i++) {
    if (i === 1) {
      installmentOptions.push({
        times: 1,
        value: promoPrice,
        label: `1x de R$ ${promoPrice.toFixed(2).replace('.', ',')}`,
        tag: 'à vista',
      })
    } else if (i <= interestFree) {
      const val = promoPrice / i
      installmentOptions.push({
        times: i,
        value: val,
        label: `${i}x de R$ ${val.toFixed(2).replace('.', ',')}`,
        tag: 'sem juros',
      })
    } else {
      // Fórmula de amortização Price: PMT = PV * [i * (1+i)^n] / [(1+i)^n - 1]
      const factor = Math.pow(1 + monthlyRate, i)
      const pmt = (promoPrice * (monthlyRate * factor)) / (factor - 1)
      installmentOptions.push({
        times: i,
        value: pmt,
        label: `${i}x de R$ ${pmt.toFixed(2).replace('.', ',')}`,
        tag: `${form.monthly_interest_rate}% a.m.`,
      })
    }
  }

  if (loading) {
    return (
      <Surface className="p-10 text-center space-y-3">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto text-violet-600" />
        <p className="text-xs text-muted-foreground font-bold">
          Carregando dados do checkout personalizado...
        </p>
      </Surface>
    )
  }

  return (
    <div className="space-y-6">
      {/* Sub-Abas do Módulo de Checkout: Checkouts vs Cupons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2">
          <Button
            variant={subTab === 'checkouts' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSubTab('checkouts')}
            className={
              subTab === 'checkouts'
                ? 'gradient-button rounded-xl text-xs font-black shadow-xs gap-1.5'
                : 'rounded-xl text-xs font-bold gap-1.5'
            }
          >
            <Layers className="h-3.5 w-3.5" /> Checkouts & Produtos
            <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-black">
              {checkoutsList.length}
            </Badge>
          </Button>

          <Button
            variant={subTab === 'coupons' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSubTab('coupons')}
            className={
              subTab === 'coupons'
                ? 'gradient-button rounded-xl text-xs font-black shadow-xs gap-1.5'
                : 'rounded-xl text-xs font-bold gap-1.5'
            }
          >
            <Tag className="h-3.5 w-3.5" /> Cupons de Desconto
            {coupons.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-black">
                {coupons.length}
              </Badge>
            )}
          </Button>
        </div>

        {subTab === 'checkouts' && (
          <Button
            onClick={() => setIsNewCheckoutModalOpen(true)}
            size="sm"
            variant="outline"
            className="rounded-xl text-xs font-bold border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 gap-1.5 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 text-violet-600" /> Criar Novo Checkout
          </Button>
        )}

        {subTab === 'coupons' && (
          <Button
            onClick={() => handleOpenCouponModal()}
            size="sm"
            className="gradient-button rounded-xl text-xs font-black shadow-xs gap-1.5 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" /> Novo Cupom
          </Button>
        )}
      </div>

      {/* SUB-ABA 2: CRUD DE CUPONS */}
      {subTab === 'coupons' && (
        <div className="space-y-4">
          <Surface className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 mb-4">
              <div>
                <h3 className="text-base font-black text-foreground flex items-center gap-2">
                  <Tag className="h-4 w-4 text-violet-600" />
                  Gerenciador de Cupons de Desconto
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Cupons validados diretamente no backend para segurança no checkout Asaas.
                </p>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={loadCouponsList}
                disabled={loadingCoupons}
                className="text-xs font-bold gap-1"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingCoupons ? 'animate-spin' : ''}`} />
                Atualizar Lista
              </Button>
            </div>

            {loadingCoupons ? (
              <div className="text-center py-10 space-y-2">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-violet-600" />
                <p className="text-xs text-muted-foreground font-bold">Carregando cupons...</p>
              </div>
            ) : coupons.length === 0 ? (
              <div className="text-center py-10 space-y-3 border-2 border-dashed rounded-2xl">
                <Tag className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                <p className="text-sm font-bold text-foreground">Nenhum cupom cadastrado.</p>
                <Button
                  size="sm"
                  onClick={() => handleOpenCouponModal()}
                  className="gradient-button rounded-xl text-xs font-black"
                >
                  Criar Primeiro Cupom
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-2xl border p-4 transition-all space-y-3 ${
                      c.active
                        ? 'bg-card border-violet-200 dark:border-violet-900 shadow-xs'
                        : 'bg-muted/30 border-muted opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-base font-black tracking-wider text-violet-700 dark:text-pink-300">
                            {c.code}
                          </span>
                          <Badge
                            variant={c.active ? 'default' : 'secondary'}
                            className={`text-[9px] font-black uppercase py-0 px-1.5 h-4 ${
                              c.active ? 'bg-emerald-600 text-white' : 'bg-slate-400 text-white'
                            }`}
                          >
                            {c.active ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">
                          {c.description || 'Sem descrição'}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-black text-foreground block">
                          {c.discount_type === 'percentage'
                            ? `${c.discount_value}% OFF`
                            : `R$ ${Number(c.discount_value).toFixed(2).replace('.', ',')} OFF`}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {c.discount_type === 'percentage' ? 'Percentual' : 'Valor Fixo'}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] space-y-1 pt-2 border-t border-border/60 text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Produto:</span>
                        <strong className="text-foreground">
                          {c.course_slug || 'Válido para todos'}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Usos realizados:</span>
                        <span className="font-bold text-foreground">
                          {c.used_count || 0}
                          {c.max_uses ? ` / ${c.max_uses}` : ' (ilimitado)'}
                        </span>
                      </div>
                      {c.expires_at && (
                        <div className="flex justify-between">
                          <span>Expira em:</span>
                          <span className="text-foreground">
                            {new Date(c.expires_at).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 flex items-center justify-between border-t border-border/60">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleCouponActive(c)}
                        className="h-7 text-[11px] font-bold px-2"
                      >
                        {c.active ? 'Desativar' : 'Ativar'}
                      </Button>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setOnboardingCoupon(c)}
                          className="h-7 text-[10px] font-bold px-2 text-primary border-primary/30"
                          title="Configurar onboarding/destaque desta promoção"
                        >
                          <Sparkles className="h-3 w-3 mr-1" /> Onboarding
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenCouponModal(c)}
                          className="h-7 w-7 p-0 text-violet-600 hover:text-violet-800"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Surface>
        </div>
      )}

      {/* SUB-ABA 1: EDITOR DE CHECKOUTS */}
      {subTab === 'checkouts' && (
        <div className="space-y-6">
          {/* SELETOR DE PRODUTO / CHECKOUT */}
          <Surface className="p-4 sm:p-5 border-violet-200 dark:border-violet-800 bg-card">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-black tracking-wider text-muted-foreground flex items-center gap-1">
                  <Globe className="h-3 w-3 text-violet-600" /> Checkouts Ativos no Sistema
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {checkoutsList.map((item) => {
                    const isSelected = selectedSlug === item.slug
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => handleSelectCheckout(item.slug)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition-all ${
                          isSelected
                            ? 'bg-violet-600 text-white border-violet-600 shadow-md'
                            : 'bg-background hover:bg-muted text-foreground border-border'
                        }`}
                      >
                        <span>{item.product_title || item.slug}</span>
                        <Badge
                          variant={item.published !== false ? 'default' : 'secondary'}
                          className={`text-[9px] px-1.5 py-0 h-4 font-black ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : item.published !== false
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {item.published !== false ? 'Publicado' : 'Rascunho'}
                        </Badge>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Botão Ver Rota Pública & Salvar */}
              <div className="flex items-center gap-2 self-start md:self-auto">
                <a
                  href={`/matricula/${selectedSlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-input bg-card hover:bg-muted text-foreground transition-colors"
                >
                  <Eye className="h-4 w-4 text-violet-600" />
                  <span>Ver /matricula/{selectedSlug}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>

                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="gradient-button rounded-xl text-xs font-black shadow-md px-4 py-2 gap-1.5"
                >
                  {saving ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saving ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
              </div>
            </div>
          </Surface>

          {/* Cabeçalho do Editor do Produto Selecionado */}
          <Surface className="p-5 sm:p-6 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/10 border-violet-200 dark:border-violet-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-violet-600 text-white text-[10px] font-black uppercase tracking-wider">
                      PRODUTO: {selectedSlug.toUpperCase()}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-bold">
                      Rota pública: /matricula/{selectedSlug}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-foreground mt-0.5">
                    {form.product_title || `Checkout ${selectedSlug}`}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Edite todos os elementos da página de matrícula (preços, parcelas, order bump,
                    garantia, contagem e benefícios) com pré-visualização em tempo real.
                  </p>
                </div>
              </div>

              {/* Toggle Publicar Checkout */}
              <div className="p-3 rounded-2xl border bg-card shadow-xs flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs font-black text-foreground block">
                    Publicar Checkout
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {form.published !== false ? 'Aceitando matrículas' : 'Modo rascunho'}
                  </span>
                </div>
                <Switch
                  checked={form.published !== false}
                  onCheckedChange={(checked) => setForm({ ...form, published: checked })}
                />
              </div>
            </div>
          </Surface>

          {/* Grid com Formulário (Esquerda) e Preview ao vivo (Direita) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* COLUNA ESQUERDA: CAMPOS DO EDITOR */}
            <div className="lg:col-span-7 space-y-6">
              {/* Seção 1: Topo e Selos */}
              <Surface className="p-5 space-y-4">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2 border-b pb-2">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  1. Barra Superior, Selos e Banner Promocional
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Título da Barra do Topo:
                    </label>
                    <Input
                      value={form.header_title || ''}
                      onChange={(e) => setForm({ ...form, header_title: e.target.value })}
                      placeholder="Ex: Checkout Seguro"
                      className="rounded-xl text-xs h-9"
                    />
                  </div>

                  {/* Prova Social */}
                  <div className="p-3 rounded-xl border bg-muted/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">
                        Selo de Prova Social (Pessoas Comprando):
                      </span>
                      <Switch
                        checked={Boolean(form.show_social_proof)}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, show_social_proof: checked })
                        }
                      />
                    </div>
                    {form.show_social_proof && (
                      <Input
                        value={form.social_proof_text || ''}
                        onChange={(e) => setForm({ ...form, social_proof_text: e.target.value })}
                        placeholder="Ex: 47 comprando agora"
                        className="rounded-xl text-xs h-8 bg-background"
                      />
                    )}
                  </div>

                  {/* Selo Segurança */}
                  <div className="p-3 rounded-xl border bg-muted/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">
                        Selo de Segurança no Topo:
                      </span>
                      <Switch
                        checked={Boolean(form.show_security_badge)}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, show_security_badge: checked })
                        }
                      />
                    </div>
                    {form.show_security_badge && (
                      <Input
                        value={form.security_badge_text || ''}
                        onChange={(e) => setForm({ ...form, security_badge_text: e.target.value })}
                        placeholder="Ex: Dados protegidos"
                        className="rounded-xl text-xs h-8 bg-background"
                      />
                    )}
                  </div>

                  {/* Banner Promocional */}
                  <div className="p-3 rounded-xl border bg-muted/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground">
                        Banner Promocional Superior (Rosa Claro):
                      </span>
                      <Switch
                        checked={Boolean(form.show_promo_banner)}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, show_promo_banner: checked })
                        }
                      />
                    </div>
                    {form.show_promo_banner && (
                      <Textarea
                        value={form.promo_banner_text || ''}
                        onChange={(e) => setForm({ ...form, promo_banner_text: e.target.value })}
                        placeholder="Ex: 🎉 Oferta especial · Grátis · Assinatura · PIX · Cartão · Boleto — todas as formas de pagamento em um só lugar"
                        className="rounded-xl text-xs min-h-[55px] bg-background"
                      />
                    )}
                  </div>
                </div>
              </Surface>

              {/* Seção 2: Dados do Produto & Imagem */}
              <Surface className="p-5 space-y-4">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2 border-b pb-2">
                  <ShoppingBag className="h-4 w-4 text-pink-600" />
                  2. Produto & Imagem de Apresentação
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Tag de Categoria:
                    </label>
                    <Input
                      value={form.badge_category || ''}
                      onChange={(e) => setForm({ ...form, badge_category: e.target.value })}
                      placeholder="Ex: Curso"
                      className="rounded-xl text-xs h-9"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Tag de Desconto:
                    </label>
                    <Input
                      value={form.badge_discount || ''}
                      onChange={(e) => setForm({ ...form, badge_discount: e.target.value })}
                      placeholder="Ex: -50% OFF"
                      className="rounded-xl text-xs h-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">
                    Título do Produto:
                  </label>
                  <Input
                    value={form.product_title || ''}
                    onChange={(e) => setForm({ ...form, product_title: e.target.value })}
                    placeholder="Ex: Atendente de Farmácia - SERPRÓ"
                    className="rounded-xl text-xs h-9 font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">
                    Descrição do Produto:
                  </label>
                  <Textarea
                    value={form.product_description || ''}
                    onChange={(e) => setForm({ ...form, product_description: e.target.value })}
                    rows={3}
                    className="rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">
                    URL da Imagem do Produto:
                  </label>
                  <Input
                    value={form.product_image_url || ''}
                    onChange={(e) => setForm({ ...form, product_image_url: e.target.value })}
                    placeholder="https://..."
                    className="rounded-xl text-xs h-9 font-mono"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5 block">
                    Dica: Você pode usar imagens CDN permitidas como
                    https://img.usecurling.com/p/800/600?q=pharmacy
                  </span>
                </div>

                {/* Benefícios */}
                <div className="space-y-2 pt-2 border-t">
                  <label className="text-xs font-bold text-foreground flex items-center justify-between">
                    <span>Lista de Benefícios Incluídos (com checks verdes):</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {(form.benefits || []).length} itens
                    </span>
                  </label>

                  <div className="space-y-1.5">
                    {(form.benefits || []).map((b, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <Input
                          value={b}
                          onChange={(e) => {
                            const updated = [...(form.benefits || [])]
                            updated[idx] = e.target.value
                            setForm({ ...form, benefits: updated })
                          }}
                          className="rounded-xl text-xs h-8 flex-1"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveBenefit(idx)}
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Input
                      value={newBenefit}
                      onChange={(e) => setNewBenefit(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddBenefit()
                        }
                      }}
                      placeholder="Novo benefício..."
                      className="rounded-xl text-xs h-8"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddBenefit}
                      className="gradient-button rounded-xl text-xs h-8 px-3 gap-1 shrink-0 font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" /> Adicionar
                    </Button>
                  </div>
                </div>
              </Surface>

              {/* Seção 3: Preços & Regras de Parcelamento */}
              <Surface className="p-5 space-y-4">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2 border-b pb-2">
                  <CreditCard className="h-4 w-4 text-emerald-600" />
                  3. Preços e Regras do Dropdown de Parcelamento
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Preço Original Riscado (R$):
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.original_price ?? 597}
                      onChange={(e) => setForm({ ...form, original_price: Number(e.target.value) })}
                      className="rounded-xl text-xs h-9 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Preço Promocional Atual (R$):
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.promo_price ?? 297}
                      onChange={(e) => setForm({ ...form, promo_price: Number(e.target.value) })}
                      className="rounded-xl text-xs h-9 font-bold text-emerald-600 dark:text-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Máximo de Parcelas:
                    </label>
                    <Input
                      type="number"
                      min="1"
                      max="12"
                      value={form.max_installments ?? 10}
                      onChange={(e) =>
                        setForm({ ...form, max_installments: Number(e.target.value) })
                      }
                      className="rounded-xl text-xs h-9"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Sem Juros até (x):
                    </label>
                    <Input
                      type="number"
                      min="1"
                      max="12"
                      value={form.interest_free_installments ?? 6}
                      onChange={(e) =>
                        setForm({ ...form, interest_free_installments: Number(e.target.value) })
                      }
                      className="rounded-xl text-xs h-9"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-foreground block mb-1">
                      Juros (% ao mês):
                    </label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.monthly_interest_rate ?? 1.99}
                      onChange={(e) =>
                        setForm({ ...form, monthly_interest_rate: Number(e.target.value) })
                      }
                      className="rounded-xl text-xs h-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">
                    Nota Informativa do Boleto:
                  </label>
                  <Input
                    value={form.bank_slip_note || ''}
                    onChange={(e) => setForm({ ...form, bank_slip_note: e.target.value })}
                    placeholder="1 boleto à vista, vencimento em 3 dias úteis..."
                    className="rounded-xl text-xs h-9"
                  />
                </div>
              </Surface>

              {/* Seção 4: Order Bump (Oferta Especial - Leve Junto) */}
              <Surface className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                    <Gift className="h-4 w-4 text-violet-600" />
                    4. Order Bump (Oferta Especial — Leve Junto)
                  </h3>
                  <Switch
                    checked={Boolean(form.bump_enabled)}
                    onCheckedChange={(checked) => setForm({ ...form, bump_enabled: checked })}
                  />
                </div>

                {form.bump_enabled && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-foreground block mb-1">
                          Badge da Oferta:
                        </label>
                        <Input
                          value={form.bump_badge || ''}
                          onChange={(e) => setForm({ ...form, bump_badge: e.target.value })}
                          placeholder="Ex: Oferta Especial"
                          className="rounded-xl text-xs h-9"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground block mb-1">
                          Título do Bump:
                        </label>
                        <Input
                          value={form.bump_title || ''}
                          onChange={(e) => setForm({ ...form, bump_title: e.target.value })}
                          placeholder="Ex: Leve Junto"
                          className="rounded-xl text-xs h-9 font-bold"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">
                        Descrição do Bump:
                      </label>
                      <Textarea
                        value={form.bump_description || ''}
                        onChange={(e) => setForm({ ...form, bump_description: e.target.value })}
                        placeholder="Adicione uma sessão estratégica de 1h..."
                        rows={2}
                        className="rounded-xl text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-foreground block mb-1">
                          Preço Adicional (R$):
                        </label>
                        <Input
                          type="number"
                          step="0.01"
                          value={form.bump_price ?? 9.9}
                          onChange={(e) => setForm({ ...form, bump_price: Number(e.target.value) })}
                          className="rounded-xl text-xs h-9 font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-foreground block mb-1">
                          Etiqueta Extra (Ex: Pdf Explicado):
                        </label>
                        <Input
                          value={form.bump_highlight_tag || ''}
                          onChange={(e) => setForm({ ...form, bump_highlight_tag: e.target.value })}
                          placeholder="Ex: Pdf Explicado"
                          className="rounded-xl text-xs h-9"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </Surface>

              {/* Seção 5: Garantia & Contador */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Garantia */}
                <Surface className="p-4 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" /> Card de Garantia
                    </span>
                    <Switch
                      checked={Boolean(form.warranty_enabled)}
                      onCheckedChange={(checked) => setForm({ ...form, warranty_enabled: checked })}
                    />
                  </div>

                  {form.warranty_enabled && (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-0.5">
                          Título:
                        </label>
                        <Input
                          value={form.warranty_title || ''}
                          onChange={(e) => setForm({ ...form, warranty_title: e.target.value })}
                          className="rounded-xl text-xs h-8"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-0.5">
                          Texto:
                        </label>
                        <Textarea
                          value={form.warranty_text || ''}
                          onChange={(e) => setForm({ ...form, warranty_text: e.target.value })}
                          rows={2}
                          className="rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  )}
                </Surface>

                {/* Contador */}
                <Surface className="p-4 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-rose-500" /> Contador Regressivo
                    </span>
                    <Switch
                      checked={Boolean(form.countdown_enabled)}
                      onCheckedChange={(checked) =>
                        setForm({ ...form, countdown_enabled: checked })
                      }
                    />
                  </div>

                  {form.countdown_enabled && (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-0.5">
                          Rótulo:
                        </label>
                        <Input
                          value={form.countdown_label || ''}
                          onChange={(e) => setForm({ ...form, countdown_label: e.target.value })}
                          placeholder="Oferta expira em:"
                          className="rounded-xl text-xs h-8"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-0.5">
                          Duração (minutos de contagem regressiva):
                        </label>
                        <Input
                          type="number"
                          value={form.countdown_duration_minutes ?? 15}
                          onChange={(e) =>
                            setForm({ ...form, countdown_duration_minutes: Number(e.target.value) })
                          }
                          className="rounded-xl text-xs h-8 font-bold"
                        />
                      </div>
                    </div>
                  )}
                </Surface>
              </div>
            </div>

            {/* COLUNA DIREITA: PREVIEW AO VIVO FIEL AO SCREENSHOT */}
            <div className="lg:col-span-5 sticky top-20 space-y-4">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-violet-600" /> Prévia ao vivo do Checkout
                </span>
                <Badge variant="outline" className="text-[10px] border-violet-300 font-bold">
                  Atualização Instantânea
                </Badge>
              </div>

              <div className="rounded-3xl border border-violet-200 dark:border-violet-900 bg-card p-4 sm:p-5 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
                {/* Topo simulado */}
                <div className="border-b pb-2 flex items-center justify-between text-xs">
                  <span className="font-black flex items-center gap-1">
                    {form.header_title || 'Checkout Seguro'}
                  </span>
                  <div className="flex items-center gap-2">
                    {form.show_social_proof && (
                      <span className="text-[10px] text-muted-foreground font-bold">
                        👥 {form.social_proof_text}
                      </span>
                    )}
                    {form.show_security_badge && (
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                        <ShieldCheck className="h-3 w-3" /> {form.security_badge_text}
                      </span>
                    )}
                  </div>
                </div>

                {/* Banner promocional simulado */}
                {form.show_promo_banner && (
                  <div className="rounded-xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/40 p-2 text-center text-[10px] font-bold text-pink-700 dark:text-pink-300">
                    {form.promo_banner_text}
                  </div>
                )}

                {/* Preview do Card Produto */}
                <div className="space-y-3">
                  {form.product_image_url && (
                    <img
                      src={form.product_image_url}
                      alt="Produto"
                      className="w-full h-36 object-cover rounded-2xl shadow-sm"
                    />
                  )}

                  <div className="flex items-center gap-1.5">
                    {form.badge_category && (
                      <Badge className="bg-violet-600 text-white text-[10px] font-bold py-0.5 px-2">
                        {form.badge_category}
                      </Badge>
                    )}
                    {form.badge_discount && (
                      <Badge className="bg-rose-500 text-white text-[10px] font-bold py-0.5 px-2">
                        {form.badge_discount}
                      </Badge>
                    )}
                  </div>

                  <h4 className="font-black text-sm text-foreground">{form.product_title}</h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-3 leading-relaxed">
                    {form.product_description}
                  </p>

                  {/* Benefícios */}
                  <div className="space-y-1 pt-1">
                    {(form.benefits || []).map((b, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-1.5 text-[11px] text-foreground"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>

                  {/* Preço */}
                  <div className="flex items-baseline gap-2 pt-2 border-t">
                    <span className="text-2xl font-black text-foreground">
                      R${' '}
                      {Number(form.promo_price || 0)
                        .toFixed(2)
                        .replace('.', ',')}
                    </span>
                    {form.original_price && (
                      <span className="text-xs text-muted-foreground line-through">
                        R$ {Number(form.original_price).toFixed(2).replace('.', ',')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Dropdown de parcelas preview */}
                <div className="space-y-1.5 p-3 rounded-2xl bg-muted/40 border">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Preview do dropdown de parcelamento:
                  </span>
                  <div className="rounded-xl border bg-background p-2.5 flex items-center justify-between text-xs font-bold">
                    <span>{installmentOptions[0]?.label}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      {installmentOptions[0]?.tag}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <p className="text-[10px] text-muted-foreground">{form.bank_slip_note}</p>
                </div>

                {/* Order bump preview */}
                {form.bump_enabled && (
                  <div className="rounded-2xl border-2 border-violet-400 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge className="bg-violet-600 text-white text-[9px] font-black uppercase py-0.5 px-2">
                        ⚡ {form.bump_badge}
                      </Badge>
                      <span className="text-xs font-black text-violet-700 dark:text-pink-300">
                        Por apenas R${' '}
                        {Number(form.bump_price || 0)
                          .toFixed(2)
                          .replace('.', ',')}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked
                        readOnly
                        className="mt-0.5 h-4 w-4 rounded accent-violet-600"
                      />
                      <div>
                        <h5 className="text-xs font-black text-foreground">{form.bump_title}</h5>
                        <p className="text-[11px] text-muted-foreground leading-snug">
                          {form.bump_description}
                        </p>
                        {form.bump_highlight_tag && (
                          <span className="inline-block mt-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            📄 {form.bump_highlight_tag}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Garantia preview */}
                {form.warranty_enabled && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20 p-3 flex items-start gap-2.5">
                    <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-black text-foreground">{form.warranty_title}</h5>
                      <p className="text-[11px] text-muted-foreground">{form.warranty_text}</p>
                    </div>
                  </div>
                )}

                {/* Contador preview */}
                {form.countdown_enabled && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/50 dark:border-rose-900/40 dark:bg-rose-950/20 p-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> {form.countdown_label}
                    </span>
                    <span className="font-mono text-sm font-black text-rose-600 dark:text-rose-400 px-2.5 py-0.5 rounded-lg bg-white dark:bg-card border shadow-xs">
                      {form.countdown_duration_minutes ?? 15}:00
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CRIAR NOVO CHECKOUT */}
      <Dialog open={isNewCheckoutModalOpen} onOpenChange={setIsNewCheckoutModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <Plus className="h-5 w-5 text-violet-600" />
              Criar Novo Checkout
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Slug da Rota (Ex: planner360-pro):
              </label>
              <div className="flex items-center gap-1 font-mono text-xs">
                <span className="text-muted-foreground">/matricula/</span>
                <Input
                  value={newCheckoutSlug}
                  onChange={(e) =>
                    setNewCheckoutSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                  }
                  placeholder="novo-curso"
                  className="rounded-xl text-xs h-9 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Título do Produto:
              </label>
              <Input
                value={newCheckoutTitle}
                onChange={(e) => setNewCheckoutTitle(e.target.value)}
                placeholder="Ex: Formação em Gestão 360"
                className="rounded-xl text-xs h-9"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Preço Promocional Sugerido (R$):
              </label>
              <Input
                type="number"
                step="0.01"
                value={newCheckoutPrice}
                onChange={(e) => setNewCheckoutPrice(e.target.value)}
                placeholder="97.00"
                className="rounded-xl text-xs h-9 font-bold"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsNewCheckoutModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateNewCheckout}
              disabled={saving}
              className="gradient-button rounded-xl text-xs font-black shadow-md"
            >
              Criar Checkout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO ONBOARDING DA PROMOÇÃO / CUPOM */}
      <Dialog open={!!onboardingCoupon} onOpenChange={(v) => !v && setOnboardingCoupon(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-violet-200 dark:border-violet-800 p-6 bg-card">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              Onboarding & Banner da Promoção / Cupom
            </DialogTitle>
          </DialogHeader>
          {onboardingCoupon && (
            <UniversalOnboardingConfig
              scopeType="promotion"
              scopeId={onboardingCoupon.id}
              scopeTitle={onboardingCoupon.code}
              scopeSubtitle={onboardingCoupon.description}
              onSaved={() => setOnboardingCoupon(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL: NOVO / EDITAR CUPOM DE DESCONTO */}
      <Dialog open={couponModalOpen} onOpenChange={setCouponModalOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <Tag className="h-5 w-5 text-violet-600" />
              {editingCoupon ? 'Editar Cupom de Desconto' : 'Criar Novo Cupom de Desconto'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Código do Cupom:
                </label>
                <Input
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                    })
                  }
                  placeholder="EX: PROMO10"
                  className="rounded-xl text-xs h-9 font-mono uppercase font-black"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Tipo de Desconto:
                </label>
                <select
                  value={couponForm.discount_type}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      discount_type: e.target.value as 'percentage' | 'fixed',
                    })
                  }
                  className="w-full rounded-xl text-xs h-9 border bg-background px-3 font-bold"
                >
                  <option value="percentage">Percentual (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Valor do Desconto ({couponForm.discount_type === 'percentage' ? '%' : 'R$'}):
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={couponForm.discount_value}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      discount_value: Number(e.target.value),
                    })
                  }
                  className="rounded-xl text-xs h-9 font-bold text-emerald-600"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Limite Máximo de Usos:
                </label>
                <Input
                  type="number"
                  value={couponForm.max_uses}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      max_uses: Number(e.target.value),
                    })
                  }
                  placeholder="0 para ilimitado"
                  className="rounded-xl text-xs h-9"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Válido para o produto / slug:
                </label>
                <Input
                  value={couponForm.course_slug}
                  onChange={(e) => setCouponForm({ ...couponForm, course_slug: e.target.value })}
                  placeholder="Deixe vazio para qualquer produto"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Data de Expiração (opcional):
                </label>
                <Input
                  type="date"
                  value={couponForm.expires_at}
                  onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                  className="rounded-xl text-xs h-9"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Descrição / Nota interna:
              </label>
              <Input
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                placeholder="Ex: Campanha de lançamento de setembro"
                className="rounded-xl text-xs h-9"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
              <span className="text-xs font-bold text-foreground">Cupom Ativo:</span>
              <Switch
                checked={couponForm.active}
                onCheckedChange={(checked) => setCouponForm({ ...couponForm, active: checked })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setCouponModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveCoupon}
              className="gradient-button rounded-xl text-xs font-black shadow-md"
            >
              {editingCoupon ? 'Atualizar Cupom' : 'Salvar Cupom'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
