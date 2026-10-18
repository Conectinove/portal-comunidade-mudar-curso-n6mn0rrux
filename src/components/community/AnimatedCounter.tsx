import { useEffect, useRef, useState } from 'react'

export interface AnimatedCounterProps {
  value: number
  durationMs?: number
  formatter?: (val: number) => string
  className?: string
}

/**
 * Animated counter that counts up to `value` smoothly over `durationMs`.
 * Respects `prefers-reduced-motion` and handles viewport intersection (lazy-start).
 */
export function AnimatedCounter({
  value,
  durationMs = 800,
  formatter = (v) => v.toLocaleString('pt-BR'),
  className,
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState<number>(() => {
    // Check if user prefers reduced motion
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return value
    }
    return 0
  })

  const elementRef = useRef<HTMLSpanElement | null>(null)
  const hasAnimatedRef = useRef<boolean>(false)

  useEffect(() => {
    // If reduced motion is preferred, jump straight to the target value
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(value)
      return
    }

    const element = elementRef.current
    if (!element) return

    let animationFrameId: number | null = null

    const startAnimation = () => {
      if (hasAnimatedRef.current) {
        setDisplayValue(value)
        return
      }
      hasAnimatedRef.current = true

      const startTime = performance.now()
      const startVal = 0
      const endVal = value

      if (endVal === 0) {
        setDisplayValue(0)
        return
      }

      const step = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const progress = Math.min(1, elapsed / durationMs)
        // Ease-out cubic for smooth deceleration
        const easeOut = 1 - Math.pow(1 - progress, 3)
        const current = Math.round(startVal + (endVal - startVal) * easeOut)

        setDisplayValue(current)

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(step)
        } else {
          setDisplayValue(endVal)
        }
      }

      animationFrameId = requestAnimationFrame(step)
    }

    // Use IntersectionObserver to start counting when visible
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          const [entry] = entries
          if (entry.isIntersecting) {
            startAnimation()
            observer.disconnect()
          }
        },
        { threshold: 0.2 },
      )
      observer.observe(element)

      return () => {
        observer.disconnect()
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId)
        }
      }
    } else {
      startAnimation()
      return () => {
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId)
        }
      }
    }
  }, [value, durationMs])

  return (
    <span ref={elementRef} className={className}>
      {formatter(displayValue)}
    </span>
  )
}
