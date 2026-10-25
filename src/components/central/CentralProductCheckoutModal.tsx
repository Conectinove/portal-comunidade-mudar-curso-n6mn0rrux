import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { trackCentralPostEvent } from '@/services/centralAnalyticsService'
import {
  QrCode,
  CreditCard,
  Barcode,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  ShieldCheck,
  Plus,
  Minus,
  Loader2,
  Sparkles,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'

export interface ProductCheckoutItem {
  id?: string
  title: string
  description?: string
  price: number | string
  imageUrl?: string
  courseSlug?: string
  postId?: string
  blockId?: string
}

interface CentralProductCheckoutModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: ProductCheckoutItem | null
  postId?: string
}

type PaymentMethodType = 'PIX' | 'CARTAO' | 'BOLETO'

export function CentralProductCheckoutModal({
  open,
  onOpenChange,
  product,
  postId,
}: CentralProductCheckoutModalProps) {
  const { user } = useAuth()
  const [method, setMethod] = useState<PaymentMethodType>('PIX')
  const [quantity, setQuantity] = useState<number>(1)
  const [customerEmail, setCustomerEmail] = useState<string>('')
  const [customerName, setCustomerName] = useState<string>('')
  const [customerCpf, setCustomerCpf] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)

  // Resultado do checkout
  const [checkoutResult, setCheckoutResult] = useState<{
    configured: boolean
    status: string
    message?: string
    instructions?: string
    payment_id?: string
    invoice_url?: string
    bank_slip_url?: string
    bank_slip_code?: string
    pix_qr_code?: string
    pix_copy_paste?: string
    amount?: number
    due_date?: string
  } | null>(null)

  // Preencher email/nome padrão ao abrir
  React.useEffect(() => {
    if (open) {
      if (user) {
        setCustomerEmail(user.email || '')
        setCustomerName(user.name || '')
      }
      setQuantity(1)
      setCheckoutResult(null)
    }
  }, [open, user])

  if (!product) return null

  // Normalização do preço
  const parsePrice = (val: number | string | undefined): number => {
    if (typeof val === 'number') return val > 0 ? val : 497
    if (!val) return 497
    const clean = val.replace(/[^\d,.-]/g, '').replace(',', '.')
    const parsed = parseFloat(clean)
    return isNaN(parsed) || parsed <= 0 ? 497 : parsed
  }

  const unitPrice = parsePrice(product.price)
  const totalPrice = Math.round(unitPrice * quantity * 100) / 100

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(val)
  }

  const handleCopy = (text: string, label: string) => {
    if (!text) return
    navigator.clipboard.writeText(text)
    toast.success(`${label} copiado para a área de transferência!`)
  }

  const handleProcessCheckout = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!customerEmail || !customerEmail.includes('@')) {
      toast.error('Informe um e-mail válido para receber a confirmação.')
      return
    }

    try {
      setLoading(true)

      // Registrar métrica product_click no banco do post
      const targetPostId = postId || product.postId
      if (targetPostId) {
        try {
          await trackCentralPostEvent({
            postId: targetPostId,
            eventType: 'product_click',
            metadata: {
              product_title: product.title,
              product_price: unitPrice,
              quantity,
              total_price: totalPrice,
              method,
              user_id: user?.id,
            },
          })
        } catch (eventErr) {
          console.warn('Falha silenciosa ao registrar evento de produto:', eventErr)
        }
      }

      // Chamar endpoint server-side pb_hook
      const response = await pb.send('/backend/v1/central/product-checkout', {
        method: 'POST',
        body: {
          product_name: product.title,
          amount: unitPrice,
          quantity,
          payment_method: method,
          customer_email: customerEmail,
          customer_name: customerName || user?.name || 'Cliente MudarCurso',
          customer_cpf_cnpj: customerCpf,
          post_id: targetPostId || '',
          block_id: product.blockId || '',
        },
      })

      setCheckoutResult(response)

      if (response?.configured === false) {
        toast.info('Checkout em modo de configuração.')
      } else if (response?.status === 'success') {
        toast.success('Cobrança gerada com sucesso!')
        if (targetPostId) {
          void trackCentralPostEvent({
            postId: targetPostId,
            eventType: 'checkout_purchase',
            metadata: {
              product_title: product.title,
              product_price: unitPrice,
              total_price: totalPrice,
              quantity,
              payment_method: method,
              charge_id: response?.charge_id || response?.id,
            },
          })
        }
      }
    } catch (err: any) {
      console.error('Erro no checkout Asaas:', err)
      const errorMsg =
        err?.data?.error || err?.message || 'Falha ao processar o checkout do produto.'
      toast.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 gap-0 border-violet-200 dark:border-violet-900 bg-background shadow-2xl">
        {/* Cabeçalho Visual Identidade MudarCurso (Violeta) */}
        <div className="bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-800 text-white p-5 sm:p-6 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Badge className="bg-white/20 text-white hover:bg-white/20 border-white/30 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="h-3 w-3 mr-1" />
                Checkout Seguro • MudarCurso
              </Badge>
              <DialogTitle className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Finalizar Compra
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-violet-100/90 font-medium">
                Adquira o produto diretamente com entrega e acesso automático pelo portal.
              </DialogDescription>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20 shadow-md">
              <ShoppingBag className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        {/* Corpo do Checkout */}
        <div className="p-5 sm:p-6 space-y-6">
          {/* Card Resumo do Produto */}
          <div className="rounded-2xl border border-violet-100 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20 p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="h-24 w-24 sm:h-20 sm:w-20 rounded-xl overflow-hidden bg-white dark:bg-card border border-violet-200/80 dark:border-violet-800 shrink-0 shadow-xs flex items-center justify-center">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShoppingBag className="h-8 w-8 text-violet-500" />
              )}
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h4 className="font-black text-sm sm:text-base text-foreground truncate">
                  {product.title}
                </h4>
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300"
                >
                  Asaas Oficial
                </Badge>
              </div>
              {product.description && (
                <p className="text-xs text-muted-foreground line-clamp-2 font-medium">
                  {product.description}
                </p>
              )}
              <div className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                Valor unitário:{' '}
                <span className="font-black text-sm">{formatCurrency(unitPrice)}</span>
              </div>
            </div>

            {/* Controle de Quantidade */}
            <div className="flex items-center gap-2 border border-border rounded-xl bg-background px-2 py-1 shadow-2xs">
              <button
                type="button"
                disabled={quantity <= 1 || loading || checkoutResult !== null}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-7 w-7 rounded-lg hover:bg-muted text-muted-foreground disabled:opacity-30 flex items-center justify-center transition"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-bold text-xs min-w-[20px] text-center font-mono">
                {quantity}
              </span>
              <button
                type="button"
                disabled={loading || checkoutResult !== null}
                onClick={() => setQuantity((q) => q + 1)}
                className="h-7 w-7 rounded-lg hover:bg-muted text-muted-foreground disabled:opacity-30 flex items-center justify-center transition"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* ESTADO 1: FALLBACK ELEGANTE (ASAAS AINDA NÃO CONFIGURADO) */}
          {checkoutResult && checkoutResult.configured === false && (
            <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700/60 bg-gradient-to-br from-amber-50 to-orange-50/40 dark:from-amber-950/30 dark:to-orange-950/20 p-5 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Info className="h-5 w-5" />
                </div>
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <h5 className="font-black text-sm text-amber-900 dark:text-amber-200">
                      Checkout em Configuração
                    </h5>
                    <Badge className="bg-amber-500 text-white border-0 text-[10px] font-bold">
                      Aguardando Asaas
                    </Badge>
                  </div>
                  <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed font-medium">
                    {checkoutResult.message ||
                      'O administrador da plataforma ainda precisa cadastrar o segredo ASAAS_API_KEY no painel de segredos do Skip Cloud para habilitar a geração em tempo real da cobrança.'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white/70 dark:bg-card/70 border border-amber-200 dark:border-amber-800 p-3.5 text-xs text-muted-foreground space-y-2">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span>Simulação da Compra</span>
                  <span className="font-mono text-violet-700 dark:text-violet-300">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
                <div className="text-[11px] leading-relaxed">
                  ✓ Método selecionado:{' '}
                  <strong className="text-foreground font-semibold">{method}</strong> (PIX, Cartão
                  ou Boleto)
                  <br />✓ Post de origem:{' '}
                  <span className="font-mono">{postId || product.postId || 'Geral'}</span>
                  <br />✓ Status: Pronto para operar assim que a chave de produção for salva pelo
                  admin.
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCheckoutResult(null)}
                  className="text-xs font-bold rounded-xl"
                >
                  Voltar e tentar novamente
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl"
                >
                  Entendi
                </Button>
              </div>
            </div>
          )}

          {/* ESTADO 2: SUCESSO DO CHECKOUT COM ASAAS ATIVO */}
          {checkoutResult && checkoutResult.status === 'success' && (
            <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-700/60 bg-gradient-to-br from-emerald-50 to-teal-50/40 dark:from-emerald-950/30 dark:to-teal-950/20 p-5 space-y-5 animate-in fade-in zoom-in-95">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="space-y-1 flex-1">
                  <h5 className="font-black text-sm text-emerald-900 dark:text-emerald-200">
                    Cobrança Gerada com Sucesso!
                  </h5>
                  <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 font-medium">
                    Total:{' '}
                    <strong className="font-black">
                      {formatCurrency(checkoutResult.amount || totalPrice)}
                    </strong>{' '}
                    • Método: {method} • Vencimento: {checkoutResult.due_date || '3 dias'}
                  </p>
                </div>
              </div>

              {/* Se for PIX e tiver QR Code / Copia-e-Cola */}
              {method === 'PIX' && (
                <div className="space-y-4 rounded-xl bg-white dark:bg-card border border-emerald-200 dark:border-emerald-800 p-4">
                  {checkoutResult.pix_qr_code && (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="p-3 bg-white rounded-2xl border shadow-sm">
                        <img
                          src={checkoutResult.pix_qr_code}
                          alt="QR Code PIX"
                          className="h-44 w-44 object-contain"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-muted-foreground">
                        Escaneie com o app do seu banco
                      </span>
                    </div>
                  )}

                  {checkoutResult.pix_copy_paste && (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">Código PIX Copia e Cola:</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          readOnly
                          value={checkoutResult.pix_copy_paste}
                          className="font-mono text-xs bg-muted/30 truncate"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            handleCopy(checkoutResult.pix_copy_paste || '', 'Código PIX')
                          }
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 rounded-xl gap-1"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copiar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Se for Cartão ou Boleto: botão "Continuar para o pagamento" */}
              {(method === 'CARTAO' || method === 'BOLETO') && (
                <div className="rounded-xl bg-white dark:bg-card border border-emerald-200 dark:border-emerald-800 p-4 space-y-3 text-center sm:text-left">
                  <p className="text-xs text-muted-foreground font-medium">
                    Sua fatura oficial do Asaas está pronta. Clique no botão abaixo para concluir o
                    pagamento no ambiente seguro com proteção SSL.
                  </p>

                  {checkoutResult.bank_slip_code && (
                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Linha Digitável do Boleto:</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          readOnly
                          value={checkoutResult.bank_slip_code}
                          className="font-mono text-xs bg-muted/30 truncate"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleCopy(checkoutResult.bank_slip_code || '', 'Código do Boleto')
                          }
                          className="text-xs font-bold shrink-0 rounded-xl gap-1"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copiar
                        </Button>
                      </div>
                    </div>
                  )}

                  {checkoutResult.invoice_url && (
                    <div className="pt-2">
                      <a
                        href={checkoutResult.invoice_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md transition"
                      >
                        <span>Continuar para o Pagamento</span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  className="rounded-xl text-xs font-bold"
                >
                  Concluir e Fechar
                </Button>
              </div>
            </div>
          )}

          {/* FORMULÁRIO DE SELEÇÃO E DADOS (QUANDO AINDA NÃO GEROU RESULTADO) */}
          {(!checkoutResult ||
            (checkoutResult.configured !== false && checkoutResult.status !== 'success')) && (
            <form onSubmit={handleProcessCheckout} className="space-y-5">
              {/* Seleção do Método de Pagamento (PIX / Cartão / Boleto) */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Escolha o Método de Pagamento
                </Label>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {/* Opção PIX */}
                  <button
                    type="button"
                    onClick={() => setMethod('PIX')}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      method === 'PIX'
                        ? 'border-violet-600 bg-violet-600/10 text-violet-950 dark:text-violet-100 ring-2 ring-violet-500/30 shadow-xs'
                        : 'border-border bg-card hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <QrCode className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                      <Badge
                        variant="secondary"
                        className="text-[9px] font-black uppercase bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300"
                      >
                        Instantâneo
                      </Badge>
                    </div>
                    <div>
                      <div className="font-black text-xs sm:text-sm">PIX</div>
                      <div className="text-[10px] text-muted-foreground">QR / Copia e Cola</div>
                    </div>
                  </button>

                  {/* Opção Cartão */}
                  <button
                    type="button"
                    onClick={() => setMethod('CARTAO')}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      method === 'CARTAO'
                        ? 'border-violet-600 bg-violet-600/10 text-violet-950 dark:text-violet-100 ring-2 ring-violet-500/30 shadow-xs'
                        : 'border-border bg-card hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <CreditCard className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <Badge
                        variant="secondary"
                        className="text-[9px] font-black uppercase bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                      >
                        Até 12x
                      </Badge>
                    </div>
                    <div>
                      <div className="font-black text-xs sm:text-sm">Cartão</div>
                      <div className="text-[10px] text-muted-foreground">Crédito Seguro</div>
                    </div>
                  </button>

                  {/* Opção Boleto */}
                  <button
                    type="button"
                    onClick={() => setMethod('BOLETO')}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      method === 'BOLETO'
                        ? 'border-violet-600 bg-violet-600/10 text-violet-950 dark:text-violet-100 ring-2 ring-violet-500/30 shadow-xs'
                        : 'border-border bg-card hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <Barcode className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      <Badge
                        variant="secondary"
                        className="text-[9px] font-black uppercase bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                      >
                        Bancário
                      </Badge>
                    </div>
                    <div>
                      <div className="font-black text-xs sm:text-sm">Boleto</div>
                      <div className="text-[10px] text-muted-foreground">Compensa em 1 dia</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Dados do Comprador */}
              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="customer-email"
                    className="text-xs font-bold flex items-center justify-between"
                  >
                    <span>E-mail do Comprador (para envio do comprovante):</span>
                    {user && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        ✓ Usuário logado
                      </span>
                    )}
                  </Label>
                  <Input
                    id="customer-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="font-medium text-xs sm:text-sm bg-muted/20"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="customer-name" className="text-xs font-bold">
                      Nome Completo:
                    </Label>
                    <Input
                      id="customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nome para nota fiscal"
                      className="text-xs sm:text-sm bg-muted/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="customer-cpf" className="text-xs font-bold">
                      CPF / CNPJ (Opcional):
                    </Label>
                    <Input
                      id="customer-cpf"
                      type="text"
                      value={customerCpf}
                      onChange={(e) => setCustomerCpf(e.target.value)}
                      placeholder="000.000.000-00"
                      className="text-xs sm:text-sm bg-muted/20 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Totalizador & Garantia */}
              <div className="rounded-2xl border border-border/80 bg-muted/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">Total a pagar:</span>
                  <div className="text-right">
                    <span className="text-lg sm:text-xl font-black text-violet-700 dark:text-violet-300">
                      {formatCurrency(totalPrice)}
                    </span>
                    {quantity > 1 && (
                      <div className="text-[10px] text-muted-foreground">
                        {quantity} unidades × {formatCurrency(unitPrice)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    Ambiente criptografado 256 bits com liquidação bancária via gateway Asaas.
                  </span>
                </div>
              </div>

              {/* Ações */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                  className="rounded-xl text-xs font-bold"
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  disabled={loading || !customerEmail}
                  className="bg-violet-700 hover:bg-violet-800 text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Processando no Asaas...</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span>Gerar Cobrança ({formatCurrency(totalPrice)})</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default CentralProductCheckoutModal
