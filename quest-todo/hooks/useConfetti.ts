'use client'

import { useCallback } from 'react'

export function useConfetti() {
  const fire = useCallback(async (opts?: { type?: 'task' | 'levelup' | 'achievement' }) => {
    // Dynamic import to avoid SSR issues
    const confetti = (await import('canvas-confetti')).default

    const type = opts?.type ?? 'task'

    if (type === 'levelup') {
      // Fancy burst for level up
      const count = 200
      const defaults = { origin: { y: 0.7 } }
      const fire = (particleRatio: number, opts: object) => {
        confetti({
          ...defaults,
          ...opts,
          particleCount: Math.floor(count * particleRatio),
        })
      }
      fire(0.25, { spread: 26, startVelocity: 55, colors: ['#f59e0b', '#fbbf24', '#fde68a'] })
      fire(0.2, { spread: 60, colors: ['#38bdf8', '#7dd3fc', '#bae6fd'] })
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, colors: ['#a78bfa', '#c4b5fd'] })
      fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2, colors: ['#34d399'] })
      fire(0.1, { spread: 120, startVelocity: 45 })
    } else if (type === 'achievement') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#a78bfa', '#c4b5fd', '#f59e0b', '#fbbf24'],
        shapes: ['star'],
      })
    } else {
      // Regular task completion
      confetti({
        particleCount: 60,
        spread: 55,
        origin: { y: 0.65 },
        colors: ['#34d399', '#6ee7b7', '#f59e0b', '#fbbf24'],
        gravity: 1.2,
      })
    }
  }, [])

  return { fire }
}
