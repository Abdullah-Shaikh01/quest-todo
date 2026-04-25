'use client'

import { currentWeekDates } from '@/hooks/useHabits'
import type { Habit } from '@/types'
import { clsx } from 'clsx'

interface WeeklyCompletionChartProps {
  habits: Habit[]
  isCompleted: (habitId: string, date: string) => boolean
}

export function WeeklyCompletionChart({ habits, isCompleted }: WeeklyCompletionChartProps) {
  const dates = currentWeekDates()
  const today = new Date().toISOString().split('T')[0]
  // Only count days up to today for the denominator
  const daysElapsed = Math.max(1, dates.filter(d => d <= today).length)

  const data = habits.map(habit => {
    const completed = dates.filter(d => d <= today && isCompleted(habit.id, d)).length
    const pct = Math.round((completed / daysElapsed) * 100)
    return { habit, completed, pct }
  })

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-bg-border bg-bg-card p-6 text-center">
        <p className="text-slate-500 text-sm">Add habits to see your weekly chart</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-bg-border bg-bg-card p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-white text-sm">Weekly Completion</h3>
        <span className="text-xs text-slate-500 font-mono">Day {daysElapsed}/7</span>
      </div>

      <div className="space-y-3">
        {data.map(({ habit, completed, pct }) => (
          <div key={habit.id} className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm">{habit.icon}</span>
                <span className="text-xs font-semibold text-slate-300">{habit.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-mono">{completed}/{daysElapsed}</span>
                <span
                  className="text-xs font-bold font-mono w-9 text-right"
                  style={{ color: habit.color }}
                >
                  {pct}%
                </span>
              </div>
            </div>
            <div className="h-2 bg-bg-elevated rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  background: habit.color,
                  boxShadow: pct > 0 ? `0 0 6px ${habit.color}60` : 'none',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Average */}
      {data.length > 0 && (
        <div className="mt-4 pt-3 border-t border-bg-border flex items-center justify-between">
          <span className="text-xs text-slate-500">Average this week</span>
          <span className="text-sm font-bold font-mono text-xp-400">
            {Math.round(data.reduce((s, d) => s + d.pct, 0) / data.length)}%
          </span>
        </div>
      )}
    </div>
  )
}
