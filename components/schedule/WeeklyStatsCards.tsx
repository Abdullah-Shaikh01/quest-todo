'use client'

import type { Habit } from '@/types'

interface WeeklyStatsCardsProps {
  habits: Habit[]
  todayRequiredHabits: Habit[]   // habits not waived today
  weekXP: number
  todayCompletedCount: number
  bestHabitThisWeek: { habit: Habit; count: number } | null
}

export function WeeklyStatsCards({
  habits,
  todayRequiredHabits,
  weekXP,
  todayCompletedCount,
  bestHabitThisWeek,
}: WeeklyStatsCardsProps) {
  const required = todayRequiredHabits.length
  const waived = habits.length - required
  const todayPct = required > 0 ? Math.round((todayCompletedCount / required) * 100) : 100

  const cards = [
    {
      label: 'Today',
      value: `${todayCompletedCount}/${required}`,
      sub: waived > 0
        ? `${todayPct}% · ${waived} waived today`
        : `${todayPct}% done`,
      icon: '📅',
      color: 'text-lvl-400',
      border: 'border-lvl-400/20',
      glow: 'shadow-lvl-400/10',
      bg: 'bg-lvl-400/5',
    },
    {
      label: 'Week XP',
      value: weekXP,
      sub: 'from habits',
      icon: '✨',
      color: 'text-xp-400',
      border: 'border-xp-400/20',
      glow: 'shadow-xp-400/10',
      bg: 'bg-xp-400/5',
    },
    {
      label: 'Best Habit',
      value: bestHabitThisWeek ? bestHabitThisWeek.habit.icon : '—',
      sub: bestHabitThisWeek
        ? `${bestHabitThisWeek.habit.title} · ${bestHabitThisWeek.count}/7`
        : 'No data yet',
      icon: null,
      color: 'text-done-400',
      border: 'border-done-400/20',
      glow: 'shadow-done-400/10',
      bg: 'bg-done-400/5',
    },
    {
      label: 'Habits',
      value: habits.length,
      sub: habits.length === 1 ? 'active habit' : 'active habits',
      icon: '🎯',
      color: 'text-achieve-400',
      border: 'border-achieve-400/20',
      glow: 'shadow-achieve-400/10',
      bg: 'bg-achieve-400/5',
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map(card => (
        <div
          key={card.label}
          className={`rounded-2xl border ${card.border} ${card.bg} p-4 shadow-lg ${card.glow} backdrop-blur-sm`}
        >
          <div className="flex items-start justify-between mb-2">
            <span className="text-xl">{card.icon ?? card.value}</span>
            <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">{card.label}</span>
          </div>
          <p className={`font-display font-black text-2xl ${card.color} leading-none`}>
            {card.icon ? card.value : ''}
          </p>
          <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
        </div>
      ))}
    </div>
  )
}