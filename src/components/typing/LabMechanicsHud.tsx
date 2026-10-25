import React, { useEffect, useState } from 'react'
import { Flame, Heart, Activity, AlertTriangle, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

export interface LabMechanicsHudProps {
  streak: number
  comboMultiplier: {
    multiplier: number
    label: string
    badgeColor: string
    isFrenzy: boolean
  }
  comboMultiplierEnabled: boolean

  // Vidas / Corações
  heartsRemaining: number
  maxHearts: number
  heartsEnabled: boolean

  // Metrônomo de Ritmo
  rhythmEnabled: boolean
  targetBpm: number
  currentWpm: number

  // Barra de Pressão (zombie pressure)
  zombiePressureEnabled: boolean
  pressurePct: number // 0 a 100

  // Teclas críticas recentes ou erros recentes
  recentMistakesCount?: number
  isGameOver?: boolean
}

export const LabMechanicsHud: React.FC<LabMechanicsHudProps> = ({
  streak,
  comboMultiplier,
  comboMultiplierEnabled,
  heartsRemaining,
  maxHearts,
  heartsEnabled,
  rhythmEnabled,
  targetBpm,
  currentWpm,
  zombiePressureEnabled,
  pressurePct,
  recentMistakesCount = 0,
  isGameOver = false,
}) => {
  // Pulso visual do metrônomo calibrado pelo targetBpm
  const [pulseState, setPulseState] = useState(false)

  useEffect(() => {
    if (!rhythmEnabled || targetBpm <= 0) return

    // Intervalo em ms baseado em BPM: 60000 / BPM
    const intervalMs = Math.max(250, Math.round(60000 / targetBpm))
    const timer = setInterval(() => {
      setPulseState((prev) => !prev)
    }, intervalMs)

    return () => clearInterval(timer)
  }, [rhythmEnabled, targetBpm])

  // Se nenhum mecânico estiver habilitado nos toggles da Edição Avançada, oculta o HUD
  const hasAnyActive =
    comboMultiplierEnabled || heartsEnabled || rhythmEnabled || zombiePressureEnabled

  if (!hasAnyActive) {
    return null
  }

  return (
    <div className="w-full rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/70 via-white to-pink-50/70 dark:from-neutral-900 dark:via-neutral-900/90 dark:to-neutral-900/80 p-3 sm:p-4 shadow-2xs space-y-3 transition-all animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Seção 1: COMBO / MULTIPLICADOR DE XP */}
        {comboMultiplierEnabled && (
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs shadow-2xs transition-all ${
                comboMultiplier.isFrenzy
                  ? 'bg-gradient-to-r from-rose-600 via-orange-600 to-amber-500 text-white animate-pulse ring-2 ring-rose-400'
                  : comboMultiplier.multiplier > 1.0
                    ? comboMultiplier.badgeColor
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <Flame
                className={`w-4 h-4 ${
                  comboMultiplier.isFrenzy
                    ? 'text-yellow-200 animate-bounce'
                    : comboMultiplier.multiplier > 1.0
                      ? 'text-white'
                      : 'text-neutral-400'
                }`}
              />
              <span className="tracking-wide">{comboMultiplier.label}</span>
              {streak > 0 && (
                <span className="text-[10px] opacity-90 font-mono ml-0.5">
                  ({streak} {streak === 1 ? 'acerto' : 'acertos'})
                </span>
              )}
            </div>

            {comboMultiplier.isFrenzy && (
              <Badge className="bg-rose-500 text-white font-extrabold text-[10px] uppercase tracking-wider py-0.5 px-2">
                FÚRIA ATIVA
              </Badge>
            )}
          </div>
        )}

        {/* Seção 2: VIDAS / CORAÇÕES (Modo Sobrevivência) */}
        {heartsEnabled && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-tight">
              Vidas:
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.max(1, maxHearts) }).map((_, idx) => {
                const isAlive = idx < heartsRemaining
                return (
                  <Heart
                    key={idx}
                    className={`w-4 h-4 transition-all duration-300 ${
                      isAlive
                        ? 'fill-rose-500 text-rose-500 scale-100 drop-shadow-xs'
                        : 'fill-neutral-300 text-neutral-300 dark:fill-neutral-700 dark:text-neutral-700 scale-90 opacity-40'
                    }`}
                  />
                )
              })}
            </div>
            {isGameOver && (
              <Badge
                variant="destructive"
                className="text-[10px] font-black uppercase animate-pulse"
              >
                Game Over
              </Badge>
            )}
          </div>
        )}

        {/* Seção 3: METRÔNOMO DE RITMO */}
        {rhythmEnabled && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-violet-100/60 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-900/60">
            <Activity
              className={`w-4 h-4 text-violet-600 dark:text-violet-400 transition-transform duration-150 ${
                pulseState ? 'scale-125 text-violet-700' : 'scale-95'
              }`}
            />
            <div className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
              <span>Metrônomo: </span>
              <span className="font-mono text-violet-700 dark:text-violet-300">
                {targetBpm} BPM
              </span>
              <span className="text-neutral-400 text-[10px] ml-1">({currentWpm} WPM atual)</span>
            </div>
          </div>
        )}
      </div>

      {/* Seção 4: BARRA DE PRESSÃO (Zombie / Risk Pressure) */}
      {zombiePressureEnabled && (
        <div className="space-y-1 pt-1 border-t border-violet-100/80 dark:border-neutral-800">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="flex items-center gap-1 text-neutral-600 dark:text-neutral-400">
              <AlertTriangle
                className={`w-3.5 h-3.5 ${
                  pressurePct > 70
                    ? 'text-rose-600 animate-bounce'
                    : pressurePct > 40
                      ? 'text-amber-500'
                      : 'text-neutral-400'
                }`}
              />
              Barra de Pressão (Risco de Derrota)
            </span>
            <span
              className={`font-mono ${
                pressurePct > 70
                  ? 'text-rose-600 font-black'
                  : pressurePct > 40
                    ? 'text-amber-600'
                    : 'text-neutral-500'
              }`}
            >
              {Math.min(100, Math.round(pressurePct))}%
              {recentMistakesCount > 0 && ` · ${recentMistakesCount} erros recentes`}
            </span>
          </div>

          <div className="relative w-full h-2 rounded-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                pressurePct > 70
                  ? 'bg-gradient-to-r from-amber-500 to-rose-600'
                  : pressurePct > 40
                    ? 'bg-gradient-to-r from-yellow-400 to-amber-500'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, pressurePct))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
