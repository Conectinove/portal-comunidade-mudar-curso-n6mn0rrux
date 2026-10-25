import { useState, useCallback, useMemo, useRef } from 'react'
import {
  calculateComboMultiplier,
  recordKeyMistakes,
  getTopAchillesHeelKeys,
  type KeyMistakeStat,
} from '@/services/typingMechanicsService'
import type { TypingLabCustomizationConfig } from '@/services/typingLabCustomizationService'

export interface UseLabMechanicsProps {
  customizationConfig: TypingLabCustomizationConfig | null
  userId?: string
  onGameOver?: () => void
}

export function useLabMechanics({ customizationConfig, userId, onGameOver }: UseLabMechanicsProps) {
  // Extrai regras e toggles de mecânicos
  const mechConfig = customizationConfig?.mechanics

  const comboEnabled = mechConfig?.combo_multiplier_enabled ?? true
  const heartsEnabled = mechConfig?.accuracy_penalty_hearts_enabled ?? true
  const initialHearts = mechConfig?.initial_hearts_count ?? 5
  const rhythmEnabled = mechConfig?.rhythm_metronome_enabled ?? true
  const targetBpm = mechConfig?.rhythm_target_bpm ?? 60
  const zombiePressureEnabled = mechConfig?.zombie_pressure_enabled ?? true
  const achillesHeelEnabled = mechConfig?.achilles_heel_keys_enabled ?? true

  // Estados dinâmicos da sessão de treino
  const [streak, setStreak] = useState<number>(0)
  const [heartsRemaining, setHeartsRemaining] = useState<number>(initialHearts)
  const [isGameOver, setIsGameOver] = useState<boolean>(false)
  const [mistakesSinceLastHeart, setMistakesSinceLastHeart] = useState<number>(0)
  const [pressurePct, setPressurePct] = useState<number>(0)
  const [recentMistakesCount, setRecentMistakesCount] = useState<number>(0)

  // Mapas locais de teclas digitadas e erros na sessão atual
  const attemptsMapRef = useRef<Record<string, number>>({})
  const mistakesMapRef = useRef<Record<string, number>>({})

  // Multiplicador calculado
  const comboMultiplier = useMemo(() => {
    return calculateComboMultiplier(streak)
  }, [streak])

  /**
   * Reseta os mecânicos para uma nova sessão de treino
   */
  const resetMechanics = useCallback(
    (customHearts?: number) => {
      const startHearts = customHearts ?? mechConfig?.initial_hearts_count ?? 5
      setStreak(0)
      setHeartsRemaining(startHearts)
      setIsGameOver(false)
      setMistakesSinceLastHeart(0)
      setPressurePct(0)
      setRecentMistakesCount(0)
      attemptsMapRef.current = {}
      mistakesMapRef.current = {}
    },
    [mechConfig?.initial_hearts_count],
  )

  /**
   * Processa cada caractere digitado (chamado no handleInputChange)
   */
  const registerKeystroke = useCallback(
    (charTyped: string, expectedChar: string, isCorrect: boolean) => {
      if (isGameOver) return

      const keyId = expectedChar.toLowerCase()

      // Registra tentativa
      attemptsMapRef.current[keyId] = (attemptsMapRef.current[keyId] || 0) + 1

      if (isCorrect) {
        // Incrementa streak
        setStreak((prev) => prev + 1)

        // Alivia suavemente a barra de pressão ao acertar
        if (zombiePressureEnabled) {
          setPressurePct((prev) => Math.max(0, prev - 1.5))
        }
      } else {
        // Registra erro
        mistakesMapRef.current[keyId] = (mistakesMapRef.current[keyId] || 0) + 1

        // Erro reseta streak
        setStreak(0)
        setRecentMistakesCount((prev) => prev + 1)

        // Aumenta a barra de pressão (zombie pressure)
        if (zombiePressureEnabled) {
          setPressurePct((prev) => {
            const next = Math.min(100, prev + 12)
            if (next >= 100 && !isGameOver) {
              setIsGameOver(true)
              if (onGameOver) onGameOver()
            }
            return next
          })
        }

        // Penalidade de Vidas/Corações: a cada 2 erros perde 1 coração (ou 1 por erro se corações <= 3)
        if (heartsEnabled) {
          setMistakesSinceLastHeart((prev) => {
            const next = prev + 1
            const threshold = initialHearts <= 3 ? 1 : 2
            if (next >= threshold) {
              setHeartsRemaining((curHearts) => {
                const nextHearts = Math.max(0, curHearts - 1)
                if (nextHearts === 0 && !isGameOver) {
                  setIsGameOver(true)
                  if (onGameOver) onGameOver()
                }
                return nextHearts
              })
              return 0
            }
            return next
          })
        }
      }
    },
    [heartsEnabled, initialHearts, isGameOver, onGameOver, zombiePressureEnabled],
  )

  /**
   * Finaliza o registro de erros nas teclas calcanhares de Aquiles e retorna a lista consolidada
   */
  const finalizeSessionMistakes = useCallback((): KeyMistakeStat[] => {
    if (!achillesHeelEnabled) {
      return getTopAchillesHeelKeys(userId, 5)
    }

    try {
      const topKeys = recordKeyMistakes(mistakesMapRef.current, attemptsMapRef.current, userId)
      return topKeys
    } catch (err) {
      console.warn('[useLabMechanics] Erro ao gravar calcanhares de Aquiles:', err)
      return getTopAchillesHeelKeys(userId, 5)
    }
  }, [achillesHeelEnabled, userId])

  return {
    streak,
    comboMultiplier,
    comboEnabled,
    heartsRemaining,
    maxHearts: initialHearts,
    heartsEnabled,
    rhythmEnabled,
    targetBpm,
    zombiePressureEnabled,
    pressurePct,
    recentMistakesCount,
    isGameOver,
    achillesHeelEnabled,
    registerKeystroke,
    resetMechanics,
    finalizeSessionMistakes,
  }
}
