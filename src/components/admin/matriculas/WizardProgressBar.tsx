import React from 'react'
import { User, MapPin, GraduationCap, CreditCard, FileCheck2, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface WizardProgressBarProps {
  currentStep: number // 1 a 6
  onStepClick?: (step: number) => void
}

export const WIZARD_STEPS = [
  { step: 1, label: 'Dados Pessoais', icon: User },
  { step: 2, label: 'Endereço', icon: MapPin },
  { step: 3, label: 'Curso', icon: GraduationCap },
  { step: 4, label: 'Pagamento', icon: CreditCard },
  { step: 5, label: 'Contrato', icon: FileCheck2 },
  { step: 6, label: 'Revisão Final', icon: CheckCircle2 },
]

export function WizardProgressBar({ currentStep, onStepClick }: WizardProgressBarProps) {
  // Conforme o print, Passo 1 exibe 17% (1/6 = ~17%, 2/6 = 33%, etc.)
  const progressPercent = Math.min(100, Math.round((currentStep / 6) * 100))

  return (
    <div className="space-y-4 rounded-3xl border border-violet-100/80 bg-white/90 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90">
      {/* Barra de Progresso com % */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-black tracking-wide">
          <span className="text-foreground/90 font-extrabold">Progresso da matrícula</span>
          <span className="text-violet-600 dark:text-violet-400 font-black">
            {progressPercent}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100/80 dark:bg-violet-950/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Ícones Circulares dos Passos */}
      <div className="flex items-center justify-between gap-1 overflow-x-auto py-2">
        {WIZARD_STEPS.map((s, idx) => {
          const Icon = s.icon
          const isActive = currentStep === s.step
          const isDone = currentStep > s.step

          return (
            <div key={s.step} className="flex flex-1 flex-col items-center min-w-[70px]">
              <button
                type="button"
                onClick={() => onStepClick?.(s.step)}
                className={cn(
                  'flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all duration-200 shadow-xs',
                  isActive
                    ? 'border-violet-600 bg-white text-violet-600 shadow-md ring-4 ring-violet-500/20 dark:bg-card dark:text-violet-300'
                    : isDone
                      ? 'border-emerald-500 bg-emerald-500 text-white dark:bg-emerald-600'
                      : 'border-muted-foreground/30 bg-muted/40 text-muted-foreground hover:border-violet-300 hover:text-foreground',
                )}
              >
                <Icon className="h-5 w-5" />
              </button>
              <span
                className={cn(
                  'mt-2 text-center text-[11px] font-bold tracking-tight line-clamp-1',
                  isActive
                    ? 'text-violet-700 dark:text-violet-300 font-black'
                    : isDone
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-muted-foreground',
                )}
              >
                {s.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
