import { useState } from 'react'
import { Calendar as CalendarIcon, Check, Filter } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export type PeriodOption = '7d' | '30d' | '90d' | 'custom'

export interface DateFilterValue {
  type: PeriodOption
  startDate?: string // YYYY-MM-DD
  endDate?: string // YYYY-MM-DD
  label: string
  daysCount: number
}

interface FeedDateFilterProps {
  value: DateFilterValue
  onChange: (val: DateFilterValue) => void
}

export function FeedDateFilter({ value, onChange }: FeedDateFilterProps) {
  const [openCustom, setOpenCustom] = useState(false)
  const [customStart, setCustomStart] = useState(value.startDate || '')
  const [customEnd, setCustomEnd] = useState(value.endDate || '')

  const handleSelectPredefined = (type: '7d' | '30d' | '90d') => {
    let daysCount = 7
    let label = 'Últimos 7 dias'
    if (type === '30d') {
      daysCount = 30
      label = 'Últimos 30 dias'
    } else if (type === '90d') {
      daysCount = 90
      label = 'Últimos 90 dias'
    }

    const d = new Date()
    d.setDate(d.getDate() - daysCount)
    d.setHours(0, 0, 0, 0)
    const startDate = d.toISOString().split('T')[0]
    const endDate = new Date().toISOString().split('T')[0]

    onChange({
      type,
      daysCount,
      startDate,
      endDate,
      label,
    })
  }

  const handleApplyCustom = () => {
    if (!customStart || !customEnd) return
    const start = new Date(customStart)
    const end = new Date(customEnd)
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return

    const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
    const labelStart = `${customStart.split('-')[2]}/${customStart.split('-')[1]}`
    const labelEnd = `${customEnd.split('-')[2]}/${customEnd.split('-')[1]}`

    onChange({
      type: 'custom',
      daysCount: diffDays,
      startDate: customStart,
      endDate: customEnd,
      label: `${labelStart} até ${labelEnd} (${diffDays}d)`,
    })
    setOpenCustom(false)
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-violet-200/80 bg-violet-50/50 p-1 dark:border-violet-800/60 dark:bg-violet-950/30">
      <div className="flex items-center gap-1 px-2 text-violet-700 dark:text-violet-300">
        <Filter className="h-3.5 w-3.5" />
        <span className="text-[11px] font-bold uppercase tracking-wider hidden sm:inline">
          Período:
        </span>
      </div>

      <button
        type="button"
        onClick={() => handleSelectPredefined('7d')}
        className={cn(
          'rounded-lg px-2.5 py-1 text-xs font-bold transition',
          value.type === '7d'
            ? 'bg-violet-600 text-white shadow-xs'
            : 'text-muted-foreground hover:bg-violet-100 hover:text-foreground dark:hover:bg-violet-900/50',
        )}
      >
        7 dias
      </button>

      <button
        type="button"
        onClick={() => handleSelectPredefined('30d')}
        className={cn(
          'rounded-lg px-2.5 py-1 text-xs font-bold transition',
          value.type === '30d'
            ? 'bg-violet-600 text-white shadow-xs'
            : 'text-muted-foreground hover:bg-violet-100 hover:text-foreground dark:hover:bg-violet-900/50',
        )}
      >
        30 dias
      </button>

      <button
        type="button"
        onClick={() => handleSelectPredefined('90d')}
        className={cn(
          'rounded-lg px-2.5 py-1 text-xs font-bold transition',
          value.type === '90d'
            ? 'bg-violet-600 text-white shadow-xs'
            : 'text-muted-foreground hover:bg-violet-100 hover:text-foreground dark:hover:bg-violet-900/50',
        )}
      >
        90 dias
      </button>

      <Popover open={openCustom} onOpenChange={setOpenCustom}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition',
              value.type === 'custom'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:bg-violet-100 hover:text-foreground dark:hover:bg-violet-900/50',
            )}
          >
            <CalendarIcon className="h-3 w-3" />
            <span>{value.type === 'custom' ? value.label : 'Personalizado'}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-72 p-3 space-y-3 rounded-2xl border-violet-200 dark:border-violet-800 shadow-lg"
        >
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-foreground">Definir Período Customizado</h4>
            <p className="text-[11px] text-muted-foreground">
              Escolha a data inicial e final para filtrar todos os dados
            </p>
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <Label htmlFor="custom-start" className="text-[11px] text-muted-foreground">
                Data Inicial
              </Label>
              <Input
                id="custom-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 text-xs rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="custom-end" className="text-[11px] text-muted-foreground">
                Data Final
              </Label>
              <Input
                id="custom-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 text-xs rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1 border-t border-border/50">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpenCustom(false)}
              className="h-7 text-xs rounded-lg"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApplyCustom}
              disabled={!customStart || !customEnd}
              className="h-7 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-lg"
            >
              <Check className="h-3 w-3 mr-1" /> Aplicar
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
export default FeedDateFilter
