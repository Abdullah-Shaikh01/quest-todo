'use client'

import { clsx } from 'clsx'

interface DailyProgressBarProps {
  completed: number
  total: number
}

export function DailyProgressBar({ completed, total }: DailyProgressBarProps) {
  const percentage = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0
  const targetPercentage = 80
  const targetMet = total > 0 && percentage >= targetPercentage

  return (
    <div className="rounded-2xl border border-bg-border bg-bg-card p-4 shadow-lg shadow-xp-400/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Daily Completion
          </p>
          <h2 className="mt-1 font-display text-lg font-black text-white">
            {percentage}% today
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {completed}/{total} today-ready quests completed
          </p>
        </div>
        <div className={clsx(
          'rounded-full border px-3 py-1 text-xs font-semibold',
          targetMet
            ? 'border-done-400/30 bg-done-400/10 text-done-300'
            : 'border-xp-400/20 bg-xp-400/10 text-xp-300'
        )}>
          {targetMet ? '80% target reached' : 'Target: 80%'}
        </div>
      </div>

      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-bg-elevated">
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-500',
            targetMet
              ? 'bg-gradient-to-r from-done-500 to-done-300'
              : 'bg-gradient-to-r from-xp-500 to-streak-400'
          )}
          style={{ width: `${percentage}%` }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-white/70"
          style={{ left: `${targetPercentage}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
        <span>0%</span>
        <span>80%</span>
        <span>100%</span>
      </div>
    </div>
  )
}
