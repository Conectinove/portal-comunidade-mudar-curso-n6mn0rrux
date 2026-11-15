import React from 'react'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle } from 'lucide-react'
import { isPlaceholderValue } from '@/services/centralIntegracoesService'

interface PlaceholderValueBadgeProps {
  /** Valor salvo que pode ser um placeholder (ex.: https://api.exemplo-crm.com/v1/webhook) */
  value?: string | null
  /** Contexto opcional para o texto do badge (ex.: "nesta seção") */
  contextLabel?: string
  className?: string
}

/**
 * Badge visual exibido quando o valor salvo casa com um padrão de placeholder
 * (ex.: domínio exemplo-crm.com): "valor de exemplo — troque pelo real".
 */
export const PlaceholderValueBadge: React.FC<PlaceholderValueBadgeProps> = ({
  value,
  contextLabel,
  className = '',
}) => {
  if (!isPlaceholderValue(value)) return null

  return (
    <Badge
      variant="outline"
      title={value.trim()}
      className={`text-[10px] font-medium bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-700 gap-1 cursor-help ${className}`}
    >
      <AlertTriangle className="h-3 w-3 shrink-0" />
      valor de exemplo{contextLabel ? ` ${contextLabel}` : ''} — troque pelo real
    </Badge>
  )
}

export default PlaceholderValueBadge
