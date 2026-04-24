'use client'

import { calcLevel, getLevelTitle, levelProgress, xpToNextLevel } from '@/lib/gamification'
import { clsx } from 'clsx'

interface XPBarProps {
  totalXP: number
  animated?: boolean
}

export function XPBar({ totalXP, animated = true }: XPBarProps) {
  const level = calcLevel(totalXP)
  const progress = levelProgress(totalXP)
  const toNext = xpToNextLevel(totalXP)
  const title = getLevelTitle(level)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-display font-black text-2xl text-xp-400">{level}</span>
          <div>
            <p className="font-display font-bold text-sm text-white leading-none">{title}</p>
            <p className="text-xs text-slate-500 leading-none mt-0.5">Level {level}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm font-bold text-xp-400">{totalXP.toLocaleString()} XP</p>
          <p className="text-xs text-slate-500">{toNext} to next level</p>
        </div>
      </div>

      {/* Bar */}
      <div className="relative h-3 bg-bg-elevated rounded-full overflow-hidden border border-bg-border">
        <div
          className={clsx(
            'h-full rounded-full relative overflow-hidden',
            'bg-gradient-to-r from-xp-600 via-xp-400 to-xp-500',
            animated && 'transition-all duration-1000 ease-out'
          )}
          style={{ width: `${progress}%` }}
        >
          {/* Shimmer overlay */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            style={{
              backgroundSize: '200% 100%',
              animation: 'shimmer 2s linear infinite',
            }}
          />
        </div>
        {/* Glow at bar end */}
        {progress > 3 && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-xp-300 shadow-lg shadow-xp-400/80"
            style={{ left: `calc(${progress}% - 4px)` }}
          />
        )}
      </div>
      <div className="flex justify-between text-xs text-slate-600 font-mono">
        <span>Lv {level}</span>
        <span>{Math.round(progress)}%</span>
        <span>Lv {level + 1}</span>
      </div>
    </div>
  )
}
