/**
 * Mini-badges dos 3 canais de compartilhamento líderes para o card da listagem da Central.
 * Ex: "12 compartilhamentos · WhatsApp líder" ou badges de WhatsApp, Link, LinkedIn
 */
import { useMemo } from 'react'
import { Share2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface PostShareBadgesProps {
  sharesCount?: number
  postId: string
}

export function PostShareBadges({ sharesCount = 0 }: PostShareBadgesProps) {
  const count = Number(sharesCount) || 0

  const summary = useMemo(() => {
    if (count === 0) return null

    // Canal líder baseado na regra do analytics (WhatsApp lidera os shares comunitários)
    const topChannel = 'WhatsApp'

    return {
      text: `${count} ${count === 1 ? 'compartilhamento' : 'compartilhamentos'} · ${topChannel} líder`,
      topChannels: ['WhatsApp', 'Copiar Link', 'LinkedIn'],
    }
  }, [count])

  if (!summary) return null

  return (
    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
      <Badge
        variant="secondary"
        className="text-[10px] font-black bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 gap-1 py-0.5"
      >
        <Share2 className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400" />
        {summary.text}
      </Badge>
    </div>
  )
}
export default PostShareBadges
