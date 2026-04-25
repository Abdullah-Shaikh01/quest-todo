'use client'

import { weekDatesForOffset } from '@/hooks/useHabits'
import type { Habit } from '@/types'
import { clsx } from 'clsx'

interface MonthlyViewProps {
  habits: Habit[]
  isCompleted: (habitId: string, date: string) => boolean
}

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function weekLabel(dates: string[]): string {
  const start = new Date(dates[0] + 'T00:00:00')
  const end = new Date(dates[6] + 'T00:00:00')
  const startMonth = start.toLocaleDateString('en', { month: 'short' })
  const endMonth = end.toLocaleDateString('en', { month: 'short' })
  const startDay = start.getDate()
  const endDay = end.getDate()
  return startMonth === endMonth
    ? `${startMonth} ${startDay}–${endDay}`
    : `${startMonth} ${startDay} – ${endMonth} ${endDay}`
}

export function MonthlyView({ habits, isCompleted }: MonthlyViewProps) {
  const today = new Date().toISOString().split('T')[0]
  // Show current week + last 7 weeks (8 total), newest first
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const offset = -i   // 0 = current, -1 = last week, etc.
    const dates = weekDatesForOffset(offset)
    return { offset, dates, label: weekLabel(dates) }
  })

  if (habits.length === 0) {
    return (
      <div className="rounded-2xl border border-bg-border bg-bg-card p-10 text-center">
        <p className="text-4xl mb-3">📆</p>
        <p className="font-display font-bold text-white">No habits yet</p>
        <p className="text-sm text-slate-500 mt-1">Add habits to see your monthly history</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-white">Monthly History</h2>
        <span className="text-xs text-slate-500">Last 8 weeks</span>
      </div>

      {weeks.map(({ offset, dates, label }) => {
        const isCurrent = offset === 0
        // Per-habit: how many days completed this week
        const habitScores = habits.map(habit => {
          const validDates = dates.filter(d => d <= today)
          const done = validDates.filter(d => isCompleted(habit.id, d)).length
          const total = validDates.length
          return { habit, done, total, pct: total > 0 ? done / total : 0 }
        })

        const avgPct = habitScores.length > 0
          ? habitScores.reduce((s, h) => s + h.pct, 0) / habitScores.length
          : 0

        const weekStatus = avgPct >= 0.8
          ? 'great'
          : avgPct >= 0.5
            ? 'ok'
            : avgPct > 0
              ? 'low'
              : 'empty'

        const statusColor = {
          great: 'text-done-400 bg-done-400/10 border-done-400/20',
          ok: 'text-xp-400 bg-xp-400/10 border-xp-400/20',
          low: 'text-streak-400 bg-streak-400/10 border-streak-400/20',
          empty: 'text-slate-600 bg-bg-elevated border-bg-border',
        }[weekStatus]

        const statusLabel = {
          great: '🔥 Great',
          ok: '👍 Good',
          low: '⚠️ Low',
          empty: isCurrent ? '🎯 In progress' : '—',
        }[weekStatus]

        return (
          <div
            key={offset}
            className={clsx(
              'rounded-2xl border bg-bg-card overflow-hidden transition-all',
              isCurrent ? 'border-lvl-400/30' : 'border-bg-border'
            )}
          >
            {/* Week header */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-bg-border">
              <div className="flex items-center gap-2">
                {isCurrent && (
                  <span className="w-1.5 h-1.5 rounded-full bg-lvl-400 animate-pulse" />
                )}
                <span className={clsx(
                  'font-display font-semibold text-sm',
                  isCurrent ? 'text-lvl-400' : 'text-white'
                )}>
                  {isCurrent ? 'This week' : label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500">
                  {Math.round(avgPct * 100)}%
                </span>
                <span className={clsx('text-xs font-semibold px-2 py-0.5 rounded-full border', statusColor)}>
                  {statusLabel}
                </span>
              </div>
            </div>

            {/* Per-habit rows */}
            <div className="px-4 py-2 space-y-2">
              {habitScores.map(({ habit, done, total, pct }) => (
                <div key={habit.id} className="flex items-center gap-3">
                  {/* Habit label */}
                  <div className="flex items-center gap-1.5 w-28 flex-shrink-0">
                    <span className="text-xs">{habit.icon}</span>
                    <span className="text-xs text-slate-400 truncate">{habit.title}</span>
                  </div>

                  {/* Day dots */}
                  <div className="flex gap-1 flex-1">
                    {dates.map((date, i) => {
                      const isFuture = date > today
                      const done = isCompleted(habit.id, date)
                      return (
                        <div
                          key={date}
                          title={`${DAY_LETTERS[i]} ${date}`}
                          className={clsx(
                            'flex-1 h-4 rounded-sm transition-all',
                            isFuture
                              ? 'opacity-20 bg-bg-elevated'
                              : done
                                ? 'opacity-100'
                                : 'bg-bg-elevated opacity-60'
                          )}
                          style={done && !isFuture ? { background: habit.color } : {}}
                        />
                      )
                    })}
                  </div>

                  {/* Score */}
                  <span className="font-mono text-xs text-slate-500 w-8 text-right flex-shrink-0">
                    {done}/{total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
