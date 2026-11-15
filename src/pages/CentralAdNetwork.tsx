import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Check,
  Zap,
  Sparkles,
  ExternalLink,
  Plus,
  Edit2,
  Trash2,
  Save,
  Calculator,
  RefreshCw,
  Target,
  ArrowRight,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { CentralBeehiivLayout } from '@/components/central/CentralBeehiivLayout'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import {
  listCentralAdOffers,
  saveCentralAdOffer,
  deleteCentralAdOffer,
  type CentralAdOffer,
} from '@/services/centralAdNetworkService'
import { toast } from 'sonner'

export default function CentralAdNetwork() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const permissions = getUserPermissions(user)

  const [loading, setLoading] = useState(true)
  const [offers, setOffers] = useState<CentralAdOffer[]>([])
  const [calculatorOpen, setCalculatorOpen] = useState(false)
  const [calcSubscribers, setCalcSubscribers] = useState(1000)
  const [calcOpenRate, setCalcOpenRate] = useState(45)
  const [calcAdsPerMonth, setCalcAdsPerMonth] = useState(4)

  // Modal de edição / adição de parceiro (Admin Master)
  const [editingOffer, setEditingOffer] = useState<Partial<CentralAdOffer> | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadOffers = async () => {
    try {
      setLoading(true)
      const data = await listCentralAdOffers()
      setOffers(data)
    } catch (err) {
      console.error('Erro ao carregar ofertas:', err)
      toast.error('Erro ao listar ofertas da Rede de Anúncios.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOffers()
  }, [])

  if (!permissions.isAdminMaster) {
    return (
      <AccessDenied
        title="Acesso Restrito — Rede de Anúncios"
        description="Esta seção é restrita ao Administrador Master da plataforma."
        requiredRole="Admin Master"
        allowedRoles={['admin_master']}
        backUrl="/comunidade/central"
        backLabel="Voltar para a Central"
      />
    )
  }

  // Cálculo de ganhos estimados em Reais (CPC base entre R$ 0,80 e R$ 2,50 por clique qualificado)
  const estimatedClicksPerAd = Math.round(calcSubscribers * (calcOpenRate / 100) * 0.08)
  const avgCpc = 1.65 // Média equilibrada entre R$ 0,80 e R$ 2,50
  const estimatedMonthlyEarningsNum = estimatedClicksPerAd * avgCpc * calcAdsPerMonth
  const brlCurrency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
  const estimatedMonthlyEarnings = brlCurrency.format(estimatedMonthlyEarningsNum)

  // Salvar parceiro/oferta
  const handleSaveOffer = async () => {
    if (!editingOffer?.partner_name) {
      toast.error('Informe o nome do parceiro.')
      return
    }
    try {
      setSaving(true)
      await saveCentralAdOffer(editingOffer)
      toast.success('Oferta de anúncio salva!')
      setModalOpen(false)
      loadOffers()
    } catch (err) {
      console.error('Erro ao salvar oferta:', err)
      toast.error('Erro ao gravar oferta no banco.')
    } finally {
      setSaving(false)
    }
  }

  // Deletar oferta
  const handleDeleteOffer = async (id: string) => {
    if (!confirm('Deseja realmente remover esta oferta?')) return
    try {
      await deleteCentralAdOffer(id)
      toast.success('Oferta removida.')
      loadOffers()
    } catch {
      toast.error('Erro ao remover oferta.')
    }
  }

  return (
    <CentralBeehiivLayout activeItem="anuncios">
      <div className="p-4 sm:p-8 max-w-[1240px] mx-auto space-y-6 animate-in fade-in duration-300">
        {/* Banner Hero Gradiente (Fiel à captura 2) */}
        <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-100/80 via-purple-50 to-pink-100/70 dark:from-violet-950/40 dark:via-purple-950/20 dark:to-pink-950/30 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-sm sm:text-base font-extrabold text-violet-950 dark:text-violet-100 leading-snug">
              A maioria das editoras cobre o custo da assinatura exibindo alguns anúncios por mês.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => {
                toast.info('Recurso Lite ativado pelo Admin Master para fins de demonstração!')
              }}
              className="min-h-[44px] rounded-xl text-xs font-black bg-white text-violet-950 hover:bg-violet-50 dark:bg-card dark:text-foreground border border-violet-200 dark:border-violet-800 shadow-sm gap-1.5"
            >
              <Zap className="h-3.5 w-3.5 text-violet-600 fill-violet-600" />
              <span>Desbloqueie com Plano Lite</span>
            </Button>

            <button
              type="button"
              onClick={() => setCalculatorOpen(true)}
              className="min-h-[44px] px-3 text-xs font-extrabold text-violet-900 dark:text-violet-300 hover:underline flex items-center gap-1.5 rounded-lg active:bg-violet-100/60"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Calcule seus ganhos</span>
            </button>
          </div>
        </div>

        {/* Card Principal: Rede de anúncios + 4 Passos + Mockup Ilustrado (Captura 2) */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Lado Esquerdo: Textos + 4 Passos com Checkmarks Roxos */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                    Rede de anúncios
                  </h1>
                  <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-[10px] px-2 py-0.5 border-0 shadow-2xs">
                    beehiiv Ads Model
                  </Badge>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Ganhe dinheiro com oportunidades pré-negociadas de nossos parceiros. Elas já estão
                  com preços definidos e prontas para uso. Você ganhará por clique (CPC) ou por mil
                  visualizações (CPM).{' '}
                  <button
                    type="button"
                    onClick={() => setCalculatorOpen(true)}
                    className="min-h-[44px] inline-flex items-center font-bold text-pink-600 dark:text-pink-400 hover:underline"
                  >
                    Saiba mais.
                  </button>
                </p>
              </div>

              {/* 4 Passos com círculos roxos e ícone Check */}
              <div className="space-y-3.5 pt-2">
                {[
                  'Reivindique o anúncio',
                  'Adicione ao seu post',
                  'Publique-o',
                  'Receba pagamento',
                ].map((step, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="h-5 w-5 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-foreground">{step}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <Button
                  onClick={() => navigate('/comunidade/central/posts/novo/editor')}
                  className="min-h-[44px] rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20 gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Criar Novo Post com Anúncio</span>
                </Button>
              </div>
            </div>

            {/* Lado Direito: Ilustração / Mockup do Editor (Captura 2) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-border/80 bg-slate-50 dark:bg-slate-900/40 p-4 sm:p-6 shadow-inner relative overflow-hidden group">
                <div className="rounded-xl border border-border/80 bg-background p-4 shadow-md space-y-3">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground border-b border-border pb-2">
                    <span className="font-bold text-violet-600">⚡ Add thumbnail</span>
                    <span className="font-medium">Add content tag</span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-sm font-black text-foreground">New Post</div>
                    <div className="inline-block px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-bold">
                      Claimed Ad: PARTICLE
                    </div>
                  </div>

                  {/* Dropdown de blocos simulado estilo captura 2 */}
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5 text-[9px] font-mono text-muted-foreground space-y-1 shadow-inner">
                    <div className="flex justify-between">
                      <span className="font-bold text-foreground">Featured Ad</span>
                      <span>CPC R$ 1,87</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Header Block</span>
                      <span>Clean</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Content Body</span>
                      <span>662 words</span>
                    </div>
                    <div className="flex justify-between text-violet-600 font-bold">
                      <span>Partner Tag</span>
                      <span>Verified</span>
                    </div>
                  </div>
                </div>

                <div className="text-center pt-3">
                  <span className="text-[11px] font-bold text-muted-foreground">
                    Prévia da inserção de anúncios nativos
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Seção Inferior: "Você tem ofertas de anúncios esperando por você." (Captura 2) */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
                Você tem ofertas de anúncios esperando por você.
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Faça upgrade para o plano Lite para resgatá-los e começar a ganhar.
              </p>
            </div>

            {/* Ação do Admin Master: Adicionar Parceiro */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingOffer({
                  partner_name: '',
                  partner_logo_text: '',
                  partner_category: 'Geral',
                  headline: '',
                  payout_text: 'Ganhe R$ 2,00 por clique',
                  payout_cpc: 2.0,
                  payout_type: 'cpc',
                  earnings_cap_text: 'Ganhos ilimitados',
                  cta_text: 'Reivindicar anúncio',
                  target_url: 'https://',
                  accent_color: '#6B03ED',
                  badge_text: 'Novo',
                  active: true,
                  order: offers.length + 1,
                })
                setModalOpen(true)
              }}
              className="min-h-[44px] rounded-xl text-xs font-bold gap-1.5 self-start sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5 text-violet-600" />
              <span>Adicionar Oferta (Admin)</span>
            </Button>
          </div>

          {/* Grid de Cards de Parceiros (Capturas 2 e 3) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs hover:shadow-md hover:border-violet-300 dark:hover:border-violet-700 transition-all flex flex-col justify-between space-y-4 group relative"
              >
                {/* Cabeçalho do Card: Logo texto estilizado + Badge */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-black tracking-wider text-foreground font-sans">
                      {offer.partner_logo_text || offer.partner_name}
                    </span>
                    {offer.badge_text && (
                      <Badge className="bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800 text-[10px] font-black">
                        {offer.badge_text}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-foreground">{offer.partner_name}</h3>
                    {offer.headline && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{offer.headline}</p>
                    )}
                  </div>
                </div>

                {/* Métricas e CTA */}
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-foreground">
                      {offer.payout_text}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-semibold">
                      {offer.earnings_cap_text}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => {
                        toast.success(
                          `Anúncio ${offer.partner_name} reivindicado com sucesso! Pronto para inserção no post.`,
                        )
                      }}
                      className="flex-1 min-h-[44px] rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs"
                    >
                      {offer.cta_text || 'Reivindicar anúncio'}
                    </Button>

                    {/* Botões do Admin Master para editar e deletar */}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditingOffer(offer)
                        setModalOpen(true)
                      }}
                      className="h-11 w-11 rounded-lg text-muted-foreground hover:text-foreground"
                      title="Editar oferta"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteOffer(offer.id)}
                      className="h-11 w-11 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title="Excluir oferta"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: Calculadora de Ganhos */}
      <Dialog open={calculatorOpen} onOpenChange={setCalculatorOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2">
              <Calculator className="h-5 w-5 text-violet-600" />
              <span>Calculadora de Ganhos da Rede</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Número de Inscritos</label>
              <Input
                type="number"
                min={100}
                step={500}
                value={calcSubscribers}
                onChange={(e) => setCalcSubscribers(Number(e.target.value) || 100)}
                className="h-10 rounded-xl text-xs font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Taxa Média de Abertura ({calcOpenRate}%)
              </label>
              <input
                type="range"
                min={10}
                max={90}
                value={calcOpenRate}
                onChange={(e) => setCalcOpenRate(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Anúncios por mês ({calcAdsPerMonth} anúncios)
              </label>
              <input
                type="range"
                min={1}
                max={12}
                value={calcAdsPerMonth}
                onChange={(e) => setCalcAdsPerMonth(Number(e.target.value))}
                className="w-full accent-violet-600"
              />
            </div>

            {/* Resultado Estimado */}
            <div className="p-4 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-center space-y-1">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                Estimativa Mensal de Ganhos
              </span>
              <div className="text-3xl font-black text-violet-700 dark:text-violet-300">
                {estimatedMonthlyEarnings}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Baseado em CTR médio de 8% e CPC médio ponderado de {brlCurrency.format(avgCpc)}{' '}
                (faixa de R$ 0,80 a R$ 2,50).
              </p>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              onClick={() => setCalculatorOpen(false)}
              className="w-full min-h-[44px] rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white"
            >
              Fechar Calculadora
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Editar / Criar Oferta (Admin Master) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2">
              <Target className="h-5 w-5 text-violet-600" />
              <span>
                {editingOffer?.id ? 'Editar Oferta de Anúncio' : 'Nova Oferta de Parceiro'}
              </span>
            </DialogTitle>
          </DialogHeader>

          {editingOffer && (
            <div className="space-y-3 pt-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold">Nome do Parceiro</label>
                  <Input
                    placeholder="ex: Kalshi"
                    value={editingOffer.partner_name || ''}
                    onChange={(e) =>
                      setEditingOffer({ ...editingOffer, partner_name: e.target.value })
                    }
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold">Texto do Logotipo</label>
                  <Input
                    placeholder="ex: Kalshi"
                    value={editingOffer.partner_logo_text || ''}
                    onChange={(e) =>
                      setEditingOffer({ ...editingOffer, partner_logo_text: e.target.value })
                    }
                    className="h-9 rounded-xl text-xs font-black"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold">Headline / Proposta de Valor</label>
                <Input
                  placeholder="ex: Negocie eventos reais no primeiro mercado regulamentado dos EUA"
                  value={editingOffer.headline || ''}
                  onChange={(e) => setEditingOffer({ ...editingOffer, headline: e.target.value })}
                  className="h-9 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold">Texto de Pagamento</label>
                  <Input
                    placeholder="Ganhe R$ 2,25 por clique"
                    value={editingOffer.payout_text || ''}
                    onChange={(e) =>
                      setEditingOffer({ ...editingOffer, payout_text: e.target.value })
                    }
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold">Valor CPC (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="2.25"
                    value={editingOffer.payout_cpc ?? 2.0}
                    onChange={(e) =>
                      setEditingOffer({
                        ...editingOffer,
                        payout_cpc: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold">Limite de Ganhos</label>
                  <Input
                    placeholder="Ganhos ilimitados"
                    value={editingOffer.earnings_cap_text || ''}
                    onChange={(e) =>
                      setEditingOffer({ ...editingOffer, earnings_cap_text: e.target.value })
                    }
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold">Etiqueta / Badge</label>
                  <Input
                    placeholder="ex: Mais rentável"
                    value={editingOffer.badge_text || ''}
                    onChange={(e) =>
                      setEditingOffer({ ...editingOffer, badge_text: e.target.value })
                    }
                    className="h-9 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold">Link de Destino / Tracking</label>
                <Input
                  placeholder="https://..."
                  value={editingOffer.target_url || ''}
                  onChange={(e) => setEditingOffer({ ...editingOffer, target_url: e.target.value })}
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            </div>
          )}

          <DialogFooter className="pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl text-xs"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveOffer}
              disabled={saving}
              className="min-h-[44px] rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white"
            >
              {saving ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1" />
              ) : (
                <Save className="h-3.5 w-3.5 mr-1" />
              )}
              Salvar Oferta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CentralBeehiivLayout>
  )
}
