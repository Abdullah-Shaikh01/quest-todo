'use client'

import { calcLevel, getLevelTitle } from '@/lib/gamification'
import type { UserStats } from '@/types'

interface StatsCardsProps {
  stats: UserStats
  tasksCompleted: number
}

export function StatsCards({ stats, tasksCompleted }: StatsCardsProps) {
  const level = calcLevel(stats.total_xp)
  const title = getLevelTitle(level)

  const cards = [
    {
      label: 'Level',
      value: level,
      sub: title,
      icon: '⚔️',
      color: 'text-lvl-400',
      border: 'border-lvl-400/20',
      glow: 'shadow-lvl-400/10',
      bg: 'bg-lvl-400/5',
    },
    {
      label: 'Total XP',
      value: stats.total_xp.toLocaleString(),
      sub: 'experience',
      icon: '✨',
      color: 'text-xp-400',
      border: 'border-xp-400/20',
      glow: 'shadow-xp-400/10',
      bg: 'bg-xp-400/5',
    },
    {
      label: 'Streak',
      value: stats.streak,
      sub: stats.streak === 1 ? 'day' : 'days',
      icon: '🔥',
      color: 'text-streak-400',
      border: 'border-streak-400/20',
      glow: 'shadow-streak-400/10',
      bg: 'bg-streak-400/5',
    },
    {
      label: 'Completed',
      value: tasksCompleted,
      sub: tasksCompleted === 1 ? 'quest' : 'quests',
      icon: '🗡️',
      color: 'text-done-400',
      border: 'border-done-400/20',
      glow: 'shadow-done-400/10',
      bg: 'bg-done-400/5',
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
            <span className="text-xl">{card.icon}</span>
            <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">{card.label}</span>
          </div>
          <p className={`font-display font-black text-2xl ${card.color} leading-none`}>
            {card.value}
          </p>
          <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
        </div>
      ))}
    </div>
  )
}
