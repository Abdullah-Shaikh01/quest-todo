'use client'

import { difficultyColor, difficultyLabel } from '@/lib/gamification'
import type { Task } from '@/types'
import { clsx } from 'clsx'

interface TodaysQuestsProps {
  title: string
  subtitle: string
  emptyTitle: string
  emptyMessage: string
  tasks: Task[]
  onComplete: (task: Task) => Promise<void>
  completingTaskIds?: string[]
}

export function TodaysQuests({
  title,
  subtitle,
  emptyTitle,
  emptyMessage,
  tasks,
  onComplete,
  completingTaskIds = [],
}: TodaysQuestsProps) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-bg-border bg-bg-card p-5 text-center">
        <p className="text-2xl mb-2">*</p>
        <p className="font-display font-semibold text-white text-sm">{emptyTitle}</p>
        <p className="text-xs text-slate-500 mt-1">{emptyMessage}</p>
      </div>
    )
  }

  const totalXP = tasks.reduce((sum, task) => sum + task.xp_reward, 0)

  return (
    <div className="rounded-2xl border border-bg-border bg-bg-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-bg-border">
        <div>
          <h2 className="font-display font-bold text-white text-sm">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle} · {totalXP} XP available</p>
        </div>
        <span className="font-mono text-xs text-xp-400 font-bold bg-xp-400/10 border border-xp-400/20 px-2 py-1 rounded-full">
          {tasks.length} queued
        </span>
      </div>

      <div className="divide-y divide-bg-border">
        {tasks.map(task => (
          <div key={task.id} className="flex items-center gap-3 px-4 py-3 hover:bg-bg-elevated transition-colors group">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-display font-semibold text-sm text-white truncate">{task.title}</p>
                {task.recurrence_type === 'daily' && (
                  <span className="rounded-full border border-xp-400/20 bg-xp-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-xp-300">
                    Daily
                  </span>
                )}
                {task.recurrence_type === 'weekly' && (
                  <span className="rounded-full border border-lvl-400/20 bg-lvl-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-lvl-300">
                    {task.current_period_completions ?? 0}/{task.current_period_target ?? task.weekly_target ?? 1} this week
                  </span>
                )}
              </div>
              <p className={clsx('text-xs', difficultyColor(task.difficulty))}>
                {difficultyLabel(task.difficulty)}
              </p>
            </div>
            {(() => {
              const isCompleting = completingTaskIds.includes(task.id)
              return (
                <button
                  onClick={() => !isCompleting && onComplete(task)}
                  disabled={isCompleting}
                  className={clsx(
                    'flex-shrink-0 w-6 h-6 rounded-full border-2 transition-all flex items-center justify-center',
                    isCompleting
                      ? 'border-xp-400 text-xp-300'
                      : 'border-slate-600 hover:border-done-400 group-hover:scale-110'
                  )}
                >
                  {isCompleting && (
                    <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  )}
                </button>
              )
            })()}
            <span className="font-mono text-xs text-xp-400 font-bold flex-shrink-0">+{task.xp_reward}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
