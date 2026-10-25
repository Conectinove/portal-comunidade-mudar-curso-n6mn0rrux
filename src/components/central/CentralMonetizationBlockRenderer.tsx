import React, { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  Sparkles,
  ExternalLink,
  ShoppingBag,
  Tag,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Package,
} from 'lucide-react'
import { trackCentralPostEvent } from '@/services/centralAnalyticsService'
import { CentralProductCheckoutModal, ProductCheckoutItem } from './CentralProductCheckoutModal'

export interface MonetizationBlockData {
  id?: string
  type: 'ad_network' | 'products' | 'money_tags' | string
  content?: string
  meta?: {
    partnerName?: string
    headline?: string
    description?: string
    targetUrl?: string
    ctaText?: string
    badgeText?: string
    accentColor?: string
    productTitle?: string
    productDescription?: string
    productPrice?: string | number
    productImage?: string
    plan?: string
    value?: string
    label?: string
    [key: string]: any
  }
}

interface CentralMonetizationBlockRendererProps {
  block: MonetizationBlockData
  isEditing?: boolean
  postId?: string
  onUpdateBlock?: (patch: any) => void
  onCheckoutProduct?: (item: ProductCheckoutItem) => void
}

export function CentralMonetizationBlockRenderer({
  block,
  isEditing = false,
  postId,
  onUpdateBlock,
  onCheckoutProduct,
}: CentralMonetizationBlockRendererProps) {
  const [internalCheckoutOpen, setInternalCheckoutOpen] = useState(false)
  const [activeCheckoutItem, setActiveCheckoutItem] = useState<ProductCheckoutItem | null>(null)

  // --------------------------------------------------------------------------
  // 1. BANNER DE REDE DE ANÚNCIOS PATROCINADO (ad_network)
  // --------------------------------------------------------------------------
  if (block.type === 'ad_network') {
    const meta = block.meta || {}
    const partnerName = meta.partnerName || 'Parceiro MudarCurso'
    const headline = meta.headline || block.content || 'Anuncie para nossa audiência qualificada'
    const description =
      meta.description ||
      'Conecte sua marca a milhares de estudantes e profissionais em busca de evolução contínua.'
    const targetUrl = meta.targetUrl || 'https://mudarcurso.com.br/anuncie'
    const ctaText = meta.ctaText || 'Saiba Mais'
    const badgeText = meta.badgeText || 'Patrocinado'
    const accentColor = meta.accentColor || '#7c3aed'

    const handleAdClick = async (e: React.MouseEvent) => {
      if (isEditing) {
        e.preventDefault()
        return
      }
      if (postId) {
        try {
          await trackCentralPostEvent({
            postId,
            eventType: 'ad_click',
            metadata: {
              partner_name: partnerName,
              target_url: targetUrl,
              headline,
              block_id: block.id,
            },
          })
        } catch (err) {
          console.warn('Erro ao registrar clique de anúncio:', err)
        }
      }
    }

    return (
      <div className="my-5 rounded-2xl border-2 border-dashed border-violet-300 dark:border-violet-800 bg-gradient-to-br from-violet-50/80 via-white to-purple-50/50 dark:from-violet-950/20 dark:via-card dark:to-purple-950/10 p-5 sm:p-6 shadow-sm transition-all hover:shadow-md relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-violet-500/5 blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Badge
              className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-0 shadow-xs"
              style={{ backgroundColor: accentColor, color: '#ffffff' }}
            >
              {badgeText}
            </Badge>
            <span className="text-xs font-bold text-muted-foreground">{partnerName}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
            <TrendingUp className="h-3 w-3" />
            <span>Rede de Anúncios</span>
          </div>
        </div>

        {isEditing ? (
          <div className="space-y-2 mb-3">
            <Input
              value={headline}
              onChange={(e) =>
                onUpdateBlock?.({
                  content: e.target.value,
                  meta: { ...meta, headline: e.target.value },
                })
              }
              placeholder="Headline do anúncio patrocinado..."
              className="font-bold text-sm bg-white dark:bg-card"
            />
            <Input
              value={description}
              onChange={(e) =>
                onUpdateBlock?.({
                  meta: { ...meta, description: e.target.value },
                })
              }
              placeholder="Descrição do anúncio..."
              className="text-xs text-muted-foreground bg-white dark:bg-card"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <Input
                value={targetUrl}
                onChange={(e) =>
                  onUpdateBlock?.({
                    meta: { ...meta, targetUrl: e.target.value },
                  })
                }
                placeholder="https://link-de-destino.com"
                className="text-xs font-mono bg-white dark:bg-card"
              />
              <Input
                value={ctaText}
                onChange={(e) =>
                  onUpdateBlock?.({
                    meta: { ...meta, ctaText: e.target.value },
                  })
                }
                placeholder="Texto do botão CTA..."
                className="text-xs bg-white dark:bg-card"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1.5 mb-4">
            <h4 className="text-base sm:text-lg font-black text-foreground tracking-tight group-hover:text-violet-700 dark:group-hover:text-violet-300 transition-colors">
              {headline}
            </h4>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed">
              {description}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-violet-100 dark:border-violet-900/40">
          <span className="text-[11px] text-muted-foreground">
            {isEditing ? 'Visualização da oferta patrocinada' : 'Parceria oficial verificada'}
          </span>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleAdClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition transform active:scale-95 hover:opacity-95"
            style={{ backgroundColor: accentColor }}
          >
            <span>{ctaText}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    )
  }

  // --------------------------------------------------------------------------
  // 2. CARD DE PRODUTO RECOMENDADO COM CHECKOUT ASAAS (products)
  // --------------------------------------------------------------------------
  if (block.type === 'products') {
    const meta = block.meta || {}
    const title = meta.productTitle || block.content || 'Curso Completo MudarCurso'
    const description =
      meta.productDescription ||
      'Aprenda com metodologia passo a passo, suporte ao vivo, certificado oficial e comunidade exclusiva.'
    const price = meta.productPrice !== undefined ? meta.productPrice : '497'
    const imageUrl =
      meta.productImage || 'https://img.usecurling.com/p/600/400?q=education%20study&color=purple'
    const courseSlug = meta.courseSlug || 'domine-informatica'

    const handleOpenCheckout = () => {
      const item: ProductCheckoutItem = {
        id: block.id,
        title,
        description,
        price,
        imageUrl,
        courseSlug,
        postId,
        blockId: block.id,
      }

      if (postId) {
        const numPrice =
          typeof price === 'number'
            ? price
            : parseFloat(
                String(price)
                  .replace(/[^\d.,]/g, '')
                  .replace(',', '.'),
              ) || 0
        void trackCentralPostEvent({
          postId,
          eventType: 'checkout_open',
          metadata: {
            product_title: title,
            product_price: numPrice,
            block_id: block.id,
          },
        })
      }

      if (onCheckoutProduct) {
        onCheckoutProduct(item)
      } else {
        setActiveCheckoutItem(item)
        setInternalCheckoutOpen(true)
      }
    }

    return (
      <>
        <div className="my-6 rounded-2xl border border-violet-200 dark:border-violet-800 bg-card p-5 sm:p-6 shadow-md transition-all hover:border-violet-400 dark:hover:border-violet-700 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-violet-600/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Package className="h-4 w-4" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Produto Recomendado
              </span>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] font-bold border-violet-200 dark:border-violet-800 text-violet-600 dark:text-violet-400"
            >
              PIX • Cartão • Boleto
            </Badge>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="h-32 w-full sm:h-28 sm:w-36 rounded-xl overflow-hidden bg-muted border border-border shrink-0 shadow-xs">
              <img
                src={imageUrl}
                alt={title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
              {isEditing ? (
                <div className="space-y-2">
                  <Input
                    value={title}
                    onChange={(e) =>
                      onUpdateBlock?.({
                        content: e.target.value,
                        meta: { ...meta, productTitle: e.target.value },
                      })
                    }
                    placeholder="Título do produto..."
                    className="font-bold text-sm bg-white dark:bg-card"
                  />
                  <Input
                    value={description}
                    onChange={(e) =>
                      onUpdateBlock?.({
                        meta: { ...meta, productDescription: e.target.value },
                      })
                    }
                    placeholder="Descrição do produto..."
                    className="text-xs text-muted-foreground bg-white dark:bg-card"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={price}
                      onChange={(e) =>
                        onUpdateBlock?.({
                          meta: { ...meta, productPrice: e.target.value },
                        })
                      }
                      placeholder="Preço (ex: 497,00)"
                      className="text-xs font-mono font-bold bg-white dark:bg-card"
                    />
                    <Input
                      value={imageUrl}
                      onChange={(e) =>
                        onUpdateBlock?.({
                          meta: { ...meta, productImage: e.target.value },
                        })
                      }
                      placeholder="URL da Imagem..."
                      className="text-xs font-mono bg-white dark:bg-card"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <h4 className="text-base sm:text-lg font-black text-foreground tracking-tight">
                    {title}
                  </h4>
                  <p className="text-xs text-muted-foreground line-clamp-2 font-medium">
                    {description}
                  </p>
                </>
              )}

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                <div className="text-left">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Investimento
                  </span>
                  <span className="text-lg sm:text-xl font-black text-violet-700 dark:text-violet-300">
                    R$ {typeof price === 'number' ? price.toFixed(2).replace('.', ',') : price}
                  </span>
                </div>

                <div className="h-6 w-px bg-border hidden sm:block" />

                <div className="text-[11px] text-muted-foreground text-left hidden sm:block">
                  <span>Acesso vitalício</span>
                  <span className="block text-emerald-600 dark:text-emerald-400 font-bold">
                    Garantia de 7 dias
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[11px] text-muted-foreground">
              Pagamento processado em ambiente seguro via <strong>Asaas</strong>
            </span>
            <Button
              type="button"
              onClick={handleOpenCheckout}
              className="w-full sm:w-auto bg-violet-700 hover:bg-violet-800 text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md gap-2"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Comprar Agora</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Modal interno caso não haja handler superior */}
        <CentralProductCheckoutModal
          open={internalCheckoutOpen}
          onOpenChange={setInternalCheckoutOpen}
          product={activeCheckoutItem}
          postId={postId}
        />
      </>
    )
  }

  // --------------------------------------------------------------------------
  // 3. TAG DE PREÇO / VALOR INLINE (money_tags)
  // --------------------------------------------------------------------------
  if (block.type === 'money_tags') {
    const meta = block.meta || {}
    const plan = meta.plan || 'Acesso VIP'
    const value = meta.value || block.content || 'R$ 197,00'
    const label = meta.label || 'Pagamento Único'

    const handleOpenCheckout = () => {
      const item: ProductCheckoutItem = {
        id: block.id,
        title: `Plano ${plan}`,
        description: `Inscrição e acesso completo ao plano ${plan}.`,
        price: value,
        postId,
        blockId: block.id,
      }

      if (postId) {
        const numVal =
          parseFloat(
            String(value)
              .replace(/[^\d.,]/g, '')
              .replace(',', '.'),
          ) || 0
        void trackCentralPostEvent({
          postId,
          eventType: 'checkout_open',
          metadata: {
            product_title: `Plano ${plan}`,
            product_price: numVal,
            block_id: block.id,
          },
        })
      }

      if (onCheckoutProduct) {
        onCheckoutProduct(item)
      } else {
        setActiveCheckoutItem(item)
        setInternalCheckoutOpen(true)
      }
    }

    return (
      <>
        <div className="my-4 inline-flex flex-wrap items-center gap-3 p-3 sm:p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/20 backdrop-blur-sm shadow-xs">
          <div className="h-9 w-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Tag className="h-5 w-5" />
          </div>

          <div className="space-y-0.5">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <Input
                  value={plan}
                  onChange={(e) =>
                    onUpdateBlock?.({
                      meta: { ...meta, plan: e.target.value },
                    })
                  }
                  placeholder="Nome do plano"
                  className="h-7 text-xs font-bold w-32 bg-white dark:bg-card"
                />
                <Input
                  value={value}
                  onChange={(e) =>
                    onUpdateBlock?.({
                      content: e.target.value,
                      meta: { ...meta, value: e.target.value },
                    })
                  }
                  placeholder="R$ 197,00"
                  className="h-7 text-xs font-mono font-black w-28 bg-white dark:bg-card"
                />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase text-violet-800 dark:text-violet-200">
                    {plan}
                  </span>
                  <Badge className="bg-emerald-600 text-white border-0 text-[10px] font-bold">
                    {label}
                  </Badge>
                </div>
                <div className="text-lg font-black text-foreground font-mono">{value}</div>
              </>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleOpenCheckout}
            className="ml-auto bg-violet-700 hover:bg-violet-800 text-white font-bold text-xs rounded-xl shadow-xs gap-1.5"
          >
            <DollarSign className="h-3.5 w-3.5" />
            <span>Adquirir</span>
          </Button>
        </div>

        <CentralProductCheckoutModal
          open={internalCheckoutOpen}
          onOpenChange={setInternalCheckoutOpen}
          product={activeCheckoutItem}
          postId={postId}
        />
      </>
    )
  }

  return null
}

export default CentralMonetizationBlockRenderer
