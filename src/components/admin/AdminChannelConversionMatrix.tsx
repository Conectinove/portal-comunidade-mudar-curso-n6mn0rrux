/**
 * Componente de Matriz de Conversão por Canal de Origem.
 * Apresenta qual rede social ou canal direto (WhatsApp, Instagram, Bluesky, Mastodon, etc.)
 * gera mais visitantes que alcançam o checkout.
 */
import React from 'react'
import { Surface } from '@/components/community/CommunityUI'
import { Badge } from '@/components/ui/badge'
import { Share2, TrendingUp, ExternalLink, ShoppingCart, CreditCard, Sparkles } from 'lucide-react'
import type { ChannelConversionItem } from '@/services/salesFunnelService'

interface AdminChannelConversionMatrixProps {
  channelMatrix: ChannelConversionItem[]
}

export function AdminChannelConversionMatrix({ channelMatrix }: AdminChannelConversionMatrixProps) {
  const topChannel = channelMatrix.find((c) => c.checkoutOpens > 0 || c.views > 0)
  const totalCheckoutFromChannels = channelMatrix.reduce((acc, c) => acc + c.checkoutOpens, 0)

  return (
    <Surface className="p-6 rounded-2xl border-border/80 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-foreground flex items-center gap-2">
              <span>Matriz de Conversão por Canal de Origem</span>
              {topChannel && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" />
                  {topChannel.label} líder
                </span>
              )}
            </h3>
            <p className="text-xs text-muted-foreground">
              Qual canal social ou direto traz mais visitantes qualificados até a abertura do
              checkout
            </p>
          </div>
        </div>

        <Badge variant="outline" className="text-xs font-bold self-start sm:self-auto">
          {totalCheckoutFromChannels} checkouts via canais
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border/80 text-muted-foreground font-bold uppercase text-[10px]">
              <th className="pb-3 pl-2">Canal de Origem</th>
              <th className="pb-3 text-center">Compartilhamentos</th>
              <th className="pb-3 text-center">Visualizações</th>
              <th className="pb-3 text-center">Cliques Oferta</th>
              <th className="pb-3 text-center">Abertura Checkout</th>
              <th className="pb-3 text-center">Compras</th>
              <th className="pb-3 pr-2 text-right">Conv. para Checkout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {channelMatrix.map((item) => {
              const hasActivity =
                item.shares > 0 ||
                item.views > 0 ||
                item.productClicks > 0 ||
                item.checkoutOpens > 0

              return (
                <tr
                  key={item.channel}
                  className={`hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-colors ${
                    !hasActivity ? 'opacity-60' : ''
                  }`}
                >
                  <td className="py-3 pl-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full shrink-0 shadow-2xs"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-bold text-foreground">{item.label}</span>
                    </div>
                  </td>
                  <td className="py-3 text-center font-semibold text-muted-foreground">
                    {item.shares}
                  </td>
                  <td className="py-3 text-center font-semibold text-foreground">{item.views}</td>
                  <td className="py-3 text-center font-bold text-pink-600 dark:text-pink-400">
                    {item.productClicks}
                  </td>
                  <td className="py-3 text-center font-black text-indigo-600 dark:text-indigo-400">
                    {item.checkoutOpens}
                  </td>
                  <td className="py-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                    {item.purchases}
                  </td>
                  <td className="py-3 pr-2 text-right">
                    <span
                      className={`inline-flex items-center gap-1 font-black px-2 py-0.5 rounded-md text-[11px] ${
                        item.checkoutConversionRate > 0
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {item.checkoutConversionRate > 0 && <TrendingUp className="h-3 w-3" />}
                      {item.checkoutConversionRate}%
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Surface>
  )
}
export default AdminChannelConversionMatrix
