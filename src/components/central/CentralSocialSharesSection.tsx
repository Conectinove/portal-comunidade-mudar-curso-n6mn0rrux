/**
 * Componente de Seção de Compartilhamento por Canal Social.
 * Exibe estatísticas de compartilhamento no Relatório de Engajamento do Post:
 * - Total de compartilhamentos e taxa de cliques retornados
 * - Barras de progresso e percentuais por canal (WhatsApp, Facebook, Threads, X, LinkedIn, Telegram, Copiar link)
 * - Cores fiéis a cada rede social e padrão violeta do portal
 */
import { Share2, ExternalLink, TrendingUp, MessageCircle, Copy, Send, Sparkles } from 'lucide-react'
import type { SocialChannelShareData } from '@/services/centralAnalyticsService'

interface CentralSocialSharesSectionProps {
  socialShares?: {
    total: number
    returnedClicks: number
    returnRatePercent: number
    topChannel?: string
    channels: SocialChannelShareData[]
  }
}

export function CentralSocialSharesSection({ socialShares }: CentralSocialSharesSectionProps) {
  if (!socialShares) return null

  const { total, returnedClicks, returnRatePercent, topChannel, channels } = socialShares

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'whatsapp':
        return <MessageCircle className="h-4 w-4 text-emerald-500" />
      case 'whatsapp_business':
        return <MessageCircle className="h-4 w-4 text-teal-600" />
      case 'telegram':
        return <Send className="h-4 w-4 text-sky-500" />
      case 'copy_link':
        return <Copy className="h-4 w-4 text-violet-500" />
      case 'reddit':
        return <span className="text-xs font-black text-[#FF4500]">r/</span>
      case 'pinterest':
        return <span className="text-xs font-black text-[#E60023]">P</span>
      case 'instagram':
        return <span className="text-xs font-black text-[#E1306C]">IG</span>
      case 'tiktok':
        return <span className="text-xs font-black text-foreground">TT</span>
      case 'snapchat':
        return <span className="text-xs font-black text-amber-500">👻 SC</span>
      case 'tumblr':
        return <span className="text-xs font-black text-[#36465D] dark:text-sky-300">t</span>
      case 'bluesky':
        return <span className="text-xs font-black text-[#0085FF]">🦋 BS</span>
      case 'mastodon':
        return <span className="text-xs font-black text-[#6364FF]">🦣 MD</span>
      default:
        return <Share2 className="h-4 w-4 text-blue-500" />
    }
  }

  return (
    <div className="rounded-2xl border border-violet-200/80 dark:border-violet-800/60 bg-gradient-to-br from-violet-500/[0.03] to-purple-500/[0.05] p-5 space-y-5">
      {/* Header com KPIs rápidos */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
            <Share2 className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-foreground flex items-center gap-1.5">
              Compartilhamento por Canal
              {topChannel && total > 0 && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" />
                  {topChannel} líder
                </span>
              )}
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Distribuição do alcance orgânico nas redes e canais diretos
            </p>
          </div>
        </div>

        {/* Resumo numérico */}
        <div className="flex items-center gap-4 bg-background/80 dark:bg-background/40 px-3.5 py-1.5 rounded-xl border border-border/60">
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
              Total Shares
            </span>
            <span className="text-sm font-black text-foreground">{total}</span>
          </div>
          <div className="w-px h-6 bg-border/80" />
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
              Cliques Retornados
            </span>
            <span className="text-sm font-black text-violet-700 dark:text-violet-300 flex items-center gap-1">
              {returnedClicks}
              <ExternalLink className="h-3 w-3" />
            </span>
          </div>
          <div className="w-px h-6 bg-border/80" />
          <div>
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
              Retorno
            </span>
            <span className="text-sm font-black text-emerald-600 flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" />
              {returnRatePercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Lista de Barras de Progresso por Canal */}
      <div className="space-y-3">
        {channels.map((item) => (
          <div key={item.channel} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-bold text-foreground">
                {getChannelIcon(item.channel)}
                {item.label}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground font-medium text-[11px]">
                  {item.count} {item.count === 1 ? 'share' : 'shares'}
                </span>
                <span className="font-black text-foreground w-10 text-right">
                  {item.percentage}%
                </span>
              </div>
            </div>

            {/* Barra de progresso customizada */}
            <div className="h-2 w-full bg-muted/60 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${Math.max(item.percentage > 0 ? 3 : 0, item.percentage)}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {total === 0 && (
        <div className="text-center py-2 text-xs text-muted-foreground font-medium">
          Nenhum compartilhamento registrado ainda. Divulgue seu post nas redes para começar a
          medir!
        </div>
      )}
    </div>
  )
}
