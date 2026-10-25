/**
 * Seção de Detalhamento de Interações por Tipo do Post da Central.
 * Exibe gráficos de barras proporcionais para curtidas, comentários, compartilhamentos e cliques.
 */
import { Heart, MessageCircle, Share2, MousePointerClick, Zap } from 'lucide-react'

interface CentralInteractionsBreakdownSectionProps {
  interactions: {
    likes: number
    comments: number
    shares: number
    monetizationClicks: number
    total: number
  }
}

export function CentralInteractionsBreakdownSection({
  interactions,
}: CentralInteractionsBreakdownSectionProps) {
  const { likes, comments, shares, monetizationClicks, total } = interactions
  const safeTotal = Math.max(1, total)

  const items = [
    {
      label: 'Curtidas',
      count: likes,
      percent: Math.round((likes / safeTotal) * 100),
      color: 'bg-rose-500',
      icon: <Heart className="h-4 w-4 text-rose-500 fill-rose-500/20" />,
    },
    {
      label: 'Comentários',
      count: comments,
      percent: Math.round((comments / safeTotal) * 100),
      color: 'bg-amber-500',
      icon: <MessageCircle className="h-4 w-4 text-amber-500" />,
    },
    {
      label: 'Compartilhamentos',
      count: shares,
      percent: Math.round((shares / safeTotal) * 100),
      color: 'bg-violet-600',
      icon: <Share2 className="h-4 w-4 text-violet-600" />,
    },
    {
      label: 'Cliques em Ofertas/Anúncios',
      count: monetizationClicks,
      percent: Math.round((monetizationClicks / safeTotal) * 100),
      color: 'bg-emerald-600',
      icon: <MousePointerClick className="h-4 w-4 text-emerald-600" />,
    },
  ]

  return (
    <div className="rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-violet-500/[0.03] to-purple-500/[0.04] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-foreground">Interações por Tipo</h4>
            <p className="text-[11px] text-muted-foreground">
              Composição das ações do público ({total} interações totais)
            </p>
          </div>
        </div>
      </div>

      {/* Barras de distribuição */}
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                {item.icon}
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-foreground">{item.count}</span>
                <span className="text-[10px] text-muted-foreground font-mono w-10 text-right">
                  {item.percent}%
                </span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                style={{ width: `${Math.max(item.percent > 0 ? 3 : 0, item.percent)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export default CentralInteractionsBreakdownSection
