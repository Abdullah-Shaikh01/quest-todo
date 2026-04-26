'use client'

import { useEffect, useRef, useState } from 'react'
import { currentWeekDates } from '@/hooks/useHabits'
import type { Habit } from '@/types'
import { clsx } from 'clsx'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface WeeklyGridProps {
  habits: Habit[]
  isCompleted: (habitId: string, date: string) => boolean
  isWaived: (habit: Habit, date: string) => boolean
  isOfficeDay: (date: string) => boolean
  officeDaysThisWeek: number   // how many already marked (max 2)
  togglingKey: string | null
  togglingOfficeDay: string | null
  onToggle: (habitId: string, date: string) => void
  onToggleOfficeDay: (date: string) => void
  onEdit: (habit: Habit) => void
  onDelete: (habit: Habit) => void
  habitStreak: (habitId: string) => number
}

export function WeeklyGrid({
  habits,
  isCompleted,
  isWaived,
  isOfficeDay,
  officeDaysThisWeek,
  togglingKey,
  togglingOfficeDay,
  onToggle,
  onToggleOfficeDay,
  onEdit,
  onDelete,
  habitStreak,
}: WeeklyGridProps) {
  const dates = currentWeekDates()
  const today = new Date().toISOString().split('T')[0]
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [tooltip, setTooltip] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  if (habits.length === 0) {
    return (
      <div className="rounded-2xl border border-bg-border bg-bg-card p-10 text-center">
        <p className="text-4xl mb-3">📅</p>
        <p className="font-display font-bold text-white">No habits yet</p>
        <p className="text-sm text-slate-500 mt-1">Add your first habit to start tracking</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-bg-border bg-bg-card overflow-visible">
      {/* Horizontal scroll wrapper — prevents squishing on mobile */}
      <div className="overflow-x-auto">
        <div style={{ minWidth: '640px' }}>

      {/* ── Header row ── */}
      <div
        className="grid border-b border-bg-border bg-bg-surface rounded-t-2xl"
        style={{ gridTemplateColumns: '160px repeat(7, 1fr) 56px' }}
      >
        <div className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Habit
        </div>

        {dates.map((date, i) => {
          const isToday = date === today
          const officeDay = isOfficeDay(date)
          const isFuture = date > today
          const toggling = togglingOfficeDay === date
          // Can mark as office day if: not future, not yet 2 AND not already an office day (can always un-toggle)
          const canToggle = !isFuture && (officeDay || officeDaysThisWeek < 2)

          return (
            <div
              key={date}
              className={clsx(
                'flex flex-col items-center justify-center py-2 gap-0.5',
                isToday && 'bg-lvl-400/5',
                officeDay && 'bg-amber-400/5'
              )}
            >
              <span className={clsx(
                'text-[10px] font-semibold',
                isToday ? 'text-lvl-400' : officeDay ? 'text-amber-400' : 'text-slate-500'
              )}>
                {DAY_LABELS[i]}
              </span>
              <span className={clsx(
                'text-xs font-bold',
                isToday ? 'text-lvl-400' : officeDay ? 'text-amber-400' : 'text-slate-400'
              )}>
                {new Date(date + 'T00:00:00').getDate()}
              </span>

              {/* Office day toggle button */}
              <button
                onClick={() => canToggle && !toggling && onToggleOfficeDay(date)}
                disabled={!canToggle || toggling}
                title={
                  isFuture ? 'Cannot mark future days'
                  : officeDay ? 'Click to un-mark office day'
                  : officeDaysThisWeek >= 2 ? 'Max 2 office days per week'
                  : 'Mark as office day'
                }
                className={clsx(
                  'w-5 h-5 rounded-md flex items-center justify-center transition-all text-[10px]',
                  toggling && 'animate-pulse',
                  officeDay
                    ? 'bg-amber-400/20 border border-amber-400/50 text-amber-400'
                    : isFuture || officeDaysThisWeek >= 2
                      ? 'border border-bg-border text-slate-700 cursor-not-allowed opacity-40'
                      : 'border border-bg-border text-slate-600 hover:border-amber-400/40 hover:text-amber-400/60 hover:bg-amber-400/5'
                )}
              >
                🏢
              </button>
            </div>
          )
        })}

        <div className="px-2 py-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider text-center">
          Streak
        </div>
      </div>

      {/* Legend hint */}
      <div className="px-3 py-1.5 border-b border-bg-border bg-bg-surface/50 flex items-center gap-3 text-[10px] text-slate-600 flex-wrap">
        <span className="flex items-center gap-1">
          <span className="text-amber-400">🏢</span> Tap to mark office day (max 2/week)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-sm bg-amber-400/20 border border-amber-400/30 inline-block" /> waived
        </span>
      </div>

      {/* ── Habit rows ── */}
      <div className="divide-y divide-bg-border [&>*:last-child]:rounded-b-2xl">
        {habits.map(habit => {
          const streak = habitStreak(habit.id)
          const weekCount = dates.filter(d => isCompleted(habit.id, d)).length
          const waivedCount = dates.filter(d => isWaived(habit, d)).length
          const effectiveDays = 7 - waivedCount
          const pct = effectiveDays > 0 ? Math.round((weekCount / effectiveDays) * 100) : 100

          return (
            <div
              key={habit.id}
              className="grid hover:bg-bg-elevated/40 transition-colors group"
              style={{ gridTemplateColumns: '160px repeat(7, 1fr) 56px' }}
            >
              {/* ── Habit info cell ── */}
              <div className="flex items-center gap-2.5 px-4 py-3 min-w-0 relative">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-base flex-shrink-0"
                  style={{ background: habit.color + '25', border: `1.5px solid ${habit.color}50` }}
                >
                  <span className="text-sm">{habit.icon}</span>
                </div>

                <div className="min-w-0 flex-1">
                  {/* Title with hover tooltip */}
                  <div className="relative inline-block max-w-full">
                    <p
                      className="font-display font-semibold text-sm text-white truncate cursor-default"
                      onMouseEnter={() => habit.description ? setTooltip(habit.id) : null}
                      onMouseLeave={() => setTooltip(null)}
                    >
                      {habit.title}
                      {habit.description && (
                        <span className="ml-1 text-slate-600 text-[10px]">ⓘ</span>
                      )}
                    </p>

                    {/* Tooltip */}
                    {tooltip === habit.id && habit.description && (
                      <div className="absolute left-0 top-full mt-1.5 z-50 bg-bg-card border border-bg-border rounded-xl px-3 py-2 shadow-xl min-w-[160px] max-w-[260px] pointer-events-none">
                        <p className="text-xs text-slate-300 leading-relaxed">{habit.description}</p>
                        {habit.skip_on_office_day && (
                          <p className="text-[10px] text-amber-400 mt-1.5 flex items-center gap-1">
                            🏢 Waived on office days
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[10px]" style={{ color: habit.color }}>
                      +{habit.xp_reward} XP/day
                    </span>
                    {habit.skip_on_office_day && (
                      <span className="text-[9px] text-amber-400/60">🏢 waiver on</span>
                    )}
                    {/* Weekly mini progress bar — hidden on small screens */}
                    <div className="hidden sm:flex items-center gap-1">
                      <div className="w-14 h-1.5 bg-bg-elevated rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, background: habit.color }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-600 font-mono">
                        {weekCount}/{effectiveDays}
                      </span>
                    </div>
                    {/* Compact count on mobile */}
                    <span className="sm:hidden text-[10px] text-slate-600 font-mono">{weekCount}/{effectiveDays}</span>
                  </div>
                </div>

                {/* ⋯ menu */}
                <div
                  ref={menuOpen === habit.id ? menuRef : null}
                  className="relative flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <button
                    onClick={() => setMenuOpen(menuOpen === habit.id ? null : habit.id)}
                    className="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-white rounded-lg hover:bg-bg-elevated transition-colors"
                  >
                    ⋯
                  </button>
                  {menuOpen === habit.id && (
                    <div className="absolute left-0 bottom-full mb-1 z-50 bg-bg-card border border-bg-border rounded-xl shadow-xl py-1 min-w-[100px]">
                      <button
                        onClick={() => { onEdit(habit); setMenuOpen(null) }}
                        className="w-full text-left px-3 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-bg-elevated"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => { onDelete(habit); setMenuOpen(null) }}
                        className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-bg-elevated"
                      >
                        🗑 Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Checkbox cells ── */}
              {dates.map(date => {
                const key = `${habit.id}|${date}`
                const done = isCompleted(habit.id, date)
                const waived = isWaived(habit, date)
                const toggling = togglingKey === key
                const isToday = date === today
                const isFuture = date > today
                const officeDay = isOfficeDay(date)

                return (
                  <div
                    key={date}
                    className={clsx(
                      'flex items-center justify-center py-3',
                      isToday && !waived && 'bg-lvl-400/5',
                      waived && 'bg-amber-400/5',
                      officeDay && !waived && 'bg-amber-400/3'
                    )}
                  >
                    {waived ? (
                      /* Waived cell — strikethrough dashes */
                      <div
                        title="Waived — office day"
                        className="w-6 h-6 rounded-lg border border-dashed border-amber-400/30 flex items-center justify-center"
                      >
                        <span className="text-[9px] text-amber-400/50">—</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => !toggling && !isFuture && onToggle(habit.id, date)}
                        disabled={toggling || isFuture}
                        className={clsx(
                          'w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-150',
                          isFuture
                            ? 'border-bg-border opacity-30 cursor-not-allowed'
                            : toggling
                              ? 'border-slate-500 animate-pulse'
                              : done
                                ? 'border-transparent'
                                : 'border-bg-border hover:border-slate-400 hover:scale-110'
                        )}
                        style={done && !isFuture ? { background: habit.color, borderColor: habit.color } : {}}
                      >
                        {done && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                )
              })}

              {/* Streak badge */}
              <div className="flex items-center justify-center px-2 py-3">
                {streak > 0 ? (
                  <span
                    className="font-mono text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{ color: habit.color, background: habit.color + '20' }}
                  >
                    {streak}🔥
                  </span>
                ) : (
                  <span className="text-xs text-slate-700">—</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

        </div>{/* end min-width wrapper */}
      </div>{/* end overflow-x-auto */}
    </div>
  )
}