'use client'

import { getLevelTitle } from '@/lib/gamification'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'

interface LevelUpModalProps {
  level: number | null
  onClose: () => void
}

export function LevelUpModal({ level, onClose }: LevelUpModalProps) {
  if (level === null) return null

  const title = getLevelTitle(level)

  return (
    <Modal open={level !== null} onClose={onClose} title="" size="sm">
      <div className="text-center py-4 space-y-4">
        <div className="relative inline-block">
          <div className="w-24 h-24 rounded-full bg-xp-400/20 border-2 border-xp-400/40 flex items-center justify-center mx-auto animate-bounce-in">
            <span className="text-5xl">⬆️</span>
          </div>
          <div className="absolute -top-1 -right-1 w-8 h-8 bg-xp-400 rounded-full flex items-center justify-center text-bg-deep font-black text-sm border-2 border-bg-card">
            {level}
          </div>
        </div>
        <div>
          <p className="text-xs text-xp-400 font-semibold uppercase tracking-widest mb-1">Level Up!</p>
          <h2 className="font-display font-black text-3xl text-white">Level {level}</h2>
          <p className="text-lg text-xp-400 font-semibold mt-1">{title}</p>
        </div>
        <p className="text-sm text-slate-400">
          You&apos;ve grown stronger. Keep pushing forward, adventurer.
        </p>
        <Button onClick={onClose} size="lg" className="w-full">
          Continue Journey ⚔️
        </Button>
      </div>
    </Modal>
  )
}
