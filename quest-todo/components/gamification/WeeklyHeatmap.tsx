'use client'

import { useMemo } from 'react'
import type { Task, TaskCompletion } from '@/types'
import { clsx } from 'clsx'

interface HeatmapProps {
  tasks: Task[]
  taskCompletions: TaskCompletion[]
}

export function WeeklyHeatmap({ tasks, taskCompletions }: HeatmapProps) {
  const weeks = 12

  const data = useMemo(() => {
    const map: Record<string, number> = {}

    for (const task of tasks) {
      if (task.recurrence_type === 'none' && task.status === 'done' && task.completed_at) {
        const date = task.completed_at.split('T')[0]
        map[date] = (map[date] ?? 0) + task.xp_reward
      }
    }

    const recurringTaskRewards = new Map(
      tasks
        .filter(task => task.recurrence_type !== 'none')
        .map(task => [task.id, task.xp_reward])
    )

    for (const completion of taskCompletions) {
      const reward = recurringTaskRewards.get(completion.task_id)
      if (!reward) continue
      map[completion.completed_on] = (map[completion.completed_on] ?? 0) + reward
    }

    return map
  }, [taskCompletions, tasks])

  const maxXP = Math.max(...Object.values(data), 1)

  const days = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const cells: Array<{ date: string; xp: number }> = []

    for (let i = weeks * 7 - 1; i >= 0; i -= 1) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      cells.push({ date: dateStr, xp: data[dateStr] ?? 0 })
    }

    return cells
  }, [data, weeks])

  const intensity = (xp: number): string => {
    if (xp === 0) return 'bg-bg-elevated border-bg-border'
    const pct = xp / maxXP
    if (pct < 0.25) return 'bg-xp-600/30 border-xp-600/40'
    if (pct < 0.5) return 'bg-xp-500/50 border-xp-500/60'
    if (pct < 0.75) return 'bg-xp-400/70 border-xp-400/80'
    return 'bg-xp-400 border-xp-400 shadow-sm shadow-xp-400/30'
  }

  const weekColumns = Array.from({ length: weeks }, (_, index) => days.slice(index * 7, index * 7 + 7))
  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
            Activity
          </h3>
          <p className="mt-1 font-display text-lg font-bold text-white">
            Last {weeks} weeks
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Less</span>
          {['bg-bg-elevated', 'bg-xp-600/30', 'bg-xp-500/50', 'bg-xp-400/70', 'bg-xp-400'].map(color => (
            <div key={color} className={`h-3 w-3 rounded-sm border border-white/5 ${color}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[560px] rounded-2xl border border-bg-border bg-bg-surface/70 p-4">
          <div className="grid grid-cols-[auto_1fr] gap-x-3">
            <div className="grid grid-rows-7 gap-1.5 pt-7">
              {dayLabels.map(label => (
                <div key={label} className="flex h-4 items-center justify-center text-[10px] font-mono text-slate-600">
                  {label}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-1.5 text-[10px] font-mono text-slate-600">
                {weekColumns.map((column, index) => {
                  const firstDate = column[0]?.date
                  const showMonth = index === 0 || firstDate?.endsWith('-01')

                  return (
                    <div key={index} className="text-center">
                      {showMonth && firstDate
                        ? new Date(`${firstDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short' })
                        : ''}
                    </div>
                  )
                })}
              </div>

              <div className="grid grid-cols-12 gap-1.5">
                {weekColumns.map((column, weekIndex) => (
                  <div key={weekIndex} className="grid grid-rows-7 gap-1.5">
                    {column.map(day => (
                      <div
                        key={day.date}
                        title={`${day.date}: ${day.xp} XP`}
                        className={clsx(
                          'h-4 w-full min-w-[14px] rounded-md border transition-all cursor-default',
                          intensity(day.xp)
                        )}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
