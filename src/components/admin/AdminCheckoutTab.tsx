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
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import { getCheckoutSettings, saveCheckoutSettings } from '@/services/community'
import type { CheckoutSettingsRecord } from '@/types/community'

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
  course_slug: 'serpro-capacitacao',
  badge_category: 'Curso',
  badge_discount: '-50% OFF',
  product_title: 'Atendente de Farmácia - SERPRÓ',
  product_description:
    'Sobre nosso curso de Atendente de Farmácia - SERPRÓ: De: Donna Simpática. Para: Você, que quer trabalhar em farmácias, drogarias e clínicas com certificado oficial. Assunto: Atendente de Farmácia (92h) — teoria + prática com estágio supervisionado. 📍 Não é só curso online.',
  product_image_url:
    'https://img.usecurling.com/p/800/600?q=pharmacy%20pharmacist%20team&color=violet',
  benefits: [
    'Acesso vitalício a todas as aulas gravadas e materiais',
    'Exercícios práticos com feedback personalizado',
    'Comunidade exclusiva de alunos e professores',
    'Certificado oficial de conclusão autenticado',
    'Suporte direto com o instrutor e mentores',
  ],
  original_price: 597.0,
  promo_price: 297.0,
  max_installments: 10,
  interest_free_installments: 6,
  monthly_interest_rate: 1.99,
  bank_slip_note: '1 boleto à vista, vencimento em 3 dias úteis. Acesso após compensação.',
  bump_enabled: true,
  bump_badge: 'Oferta Especial',
  bump_title: 'Leve Junto',
  bump_description:
    'Adicione uma sessão estratégica de 1h para transformar o curso em um plano de ação.',
  bump_price: 9.9,
  bump_highlight_tag: 'Pdf Explicado',
  warranty_enabled: true,
  warranty_days: 7,
  warranty_title: 'Garantia de 7 dias',
  warranty_text: 'Se não gostar, devolvemos 100% do valor. Sem perguntas.',
  countdown_enabled: true,
  countdown_label: 'Oferta expira em:',
  countdown_duration_minutes: 15,
}

export function AdminCheckoutTab() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<CheckoutSettingsRecord>({
    id: '',
    ...DEFAULT_CHECKOUT_CONFIG,
  })

  // Novo benefício
  const [newBenefit, setNewBenefit] = useState('')

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoading(true)
        const data = await getCheckoutSettings('serpro')
        if (mounted && data) {
          setForm({
            ...DEFAULT_CHECKOUT_CONFIG,
            ...data,
            benefits: Array.isArray(data.benefits)
              ? data.benefits
              : DEFAULT_CHECKOUT_CONFIG.benefits,
          })
        }
      } catch (err) {
        console.error('Erro ao carregar checkout settings:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await saveCheckoutSettings(form)
      setForm(updated)
      toast.success('Configurações do checkout salvas com sucesso!')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar configurações do checkout.')
    } finally {
      setSaving(false)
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
      {/* Cabeçalho do Editor */}
      <Surface className="p-5 sm:p-6 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/10 border-violet-200 dark:border-violet-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <CreditCard className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge className="bg-violet-600 text-white text-[10px] font-black uppercase tracking-wider">
                  ADMIN CHECKOUT 360
                </Badge>
                <span className="text-xs text-muted-foreground font-bold">
                  Rota pública: /matricula/serpro
                </span>
              </div>
              <h2 className="text-xl font-black text-foreground mt-0.5">
                Editor Visual de Checkout Personalizado
              </h2>
              <p className="text-xs text-muted-foreground">
                Edite todos os elementos da página de matrícula (preços, parcelas, order bump,
                garantia, contagem e benefícios) com pré-visualização em tempo real.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/matricula/serpro"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-input bg-card hover:bg-muted text-foreground transition-colors"
            >
              <Eye className="h-4 w-4 text-violet-600" /> Ver Checkout Público{' '}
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
                    onCheckedChange={(checked) => setForm({ ...form, show_social_proof: checked })}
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
                    onCheckedChange={(checked) => setForm({ ...form, show_promo_banner: checked })}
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
                  onChange={(e) => setForm({ ...form, max_installments: Number(e.target.value) })}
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
                  onCheckedChange={(checked) => setForm({ ...form, countdown_enabled: checked })}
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
                  <div key={i} className="flex items-center gap-1.5 text-[11px] text-foreground">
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
  )
}
