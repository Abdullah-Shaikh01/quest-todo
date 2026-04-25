'use client'

import { clsx } from 'clsx'
import type { Habit } from '@/types'
import { currentWeekDates } from '@/hooks/useHabits'

interface WeeklyProgressBarProps {
  habits: Habit[]
  isCompleted: (habitId: string, date: string) => boolean
  isWaived: (habit: Habit, date: string) => boolean
  isOfficeDay: (date: string) => boolean
}

export function WeeklyProgressBar({ habits, isCompleted, isWaived, isOfficeDay }: WeeklyProgressBarProps) {
  const dates = currentWeekDates()
  const today = new Date().toISOString().split('T')[0]
  const pastAndToday = dates.filter(d => d <= today)

  // Total possible checkboxes so far this week (excluding waived cells)
  let total = 0
  let completed = 0

  for (const date of pastAndToday) {
    for (const habit of habits) {
      if (isWaived(habit, date)) continue  // waived — skip from both counts
      total++
      if (isCompleted(habit.id, date)) completed++
    }
  }

  const percentage = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0
  const TARGET = 80
  const targetMet = total > 0 && percentage >= TARGET
  const officeDaysThisWeek = dates.filter(d => isOfficeDay(d)).length

  return (
    <div className="rounded-2xl border border-bg-border bg-bg-card p-4 shadow-lg shadow-xp-400/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Weekly Habit Progress
          </p>
          <h2 className="mt-1 font-display text-lg font-black text-white">
            {percentage}% this week
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {completed}/{total} habit-days completed
            {officeDaysThisWeek > 0 && (
              <span className="ml-1.5 text-amber-400/70">
                · {officeDaysThisWeek} office {officeDaysThisWeek === 1 ? 'day' : 'days'} waived
              </span>
            )}
          </p>
        </div>
        <div className={clsx(
          'rounded-full border px-3 py-1 text-xs font-semibold flex-shrink-0',
          targetMet
            ? 'border-done-400/30 bg-done-400/10 text-done-300'
            : 'border-xp-400/20 bg-xp-400/10 text-xp-300'
        )}>
          {targetMet ? '🎯 80% reached!' : 'Target: 80%'}
        </div>
      </div>

      {/* Bar */}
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
        {/* 80% marker */}
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-white/70"
          style={{ left: `${TARGET}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
        <span>0%</span>
        <span>80% target</span>
        <span>100%</span>
      </div>
    </div>
  )
}
