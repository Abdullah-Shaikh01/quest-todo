'use client'

import type { Achievement } from '@/types'
import { clsx } from 'clsx'

interface AchievementsPanelProps {
  achievements: Achievement[]
}

export function AchievementsPanel({ achievements }: AchievementsPanelProps) {
  const unlocked = achievements.filter(a => a.unlocked)
  const locked = achievements.filter(a => !a.unlocked)

  return (
    <div className="space-y-4">
      {unlocked.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-achieve-400 uppercase tracking-wider mb-3">
            Unlocked ({unlocked.length})
          </h3>
          <div className="space-y-2">
            {unlocked.map(a => (
              <AchievementRow key={a.id} achievement={a} />
            ))}
          </div>
        </div>
      )}

      {locked.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Locked ({locked.length})
          </h3>
          <div className="space-y-2">
            {locked.map(a => (
              <AchievementRow key={a.id} achievement={a} locked />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function AchievementRow({ achievement: a, locked }: { achievement: Achievement; locked?: boolean }) {
  return (
    <div className={clsx(
      'flex items-center gap-3 p-3 rounded-xl border transition-all',
      locked
        ? 'border-bg-border bg-bg-surface opacity-60'
        : 'border-achieve-400/20 bg-achieve-400/5 shadow-lg shadow-achieve-400/5 animate-scale-in'
    )}>
      <span className={clsx('text-2xl', locked && 'grayscale')}>{a.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className={clsx('font-display font-bold text-sm', locked ? 'text-slate-500' : 'text-white')}>
            {a.name}
          </p>
          {!locked && (
            <span className="text-xs text-achieve-400 bg-achieve-400/10 border border-achieve-400/20 px-2 py-0.5 rounded-full">
              Unlocked
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-0.5 truncate">{a.description}</p>
        {!locked && a.reward_text && (
          <p className="text-xs text-xp-400 mt-1">🎁 {a.reward_text}</p>
        )}
      </div>
      {locked && (
        <div className="text-slate-600 flex-shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 1C8.676 1 6 3.676 6 7v2H4v14h16V9h-2V7c0-3.324-2.676-6-6-6zm0 2c2.276 0 4 1.724 4 4v2H8V7c0-2.276 1.724-4 4-4zm0 10c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z"/>
          </svg>
        </div>
      )}
    </div>
  )
}
