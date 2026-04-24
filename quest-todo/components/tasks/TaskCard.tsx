'use client'

import { useState } from 'react'
import { difficultyBg, difficultyColor, difficultyLabel, formatDeadline } from '@/lib/gamification'
import type { Task } from '@/types'
import { clsx } from 'clsx'

interface TaskCardProps {
  task: Task
  onComplete: (task: Task) => Promise<void>
  onUndo?: (task: Task) => Promise<void>
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStatusChange: (task: Task, status: Task['status']) => void
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement> & { 'data-rbd-drag-handle-draggable-id'?: string; 'data-rbd-drag-handle-context-id'?: string; role?: string; tabIndex?: number; draggable?: boolean; onDragStart?: React.DragEventHandler<HTMLDivElement> }
  isDragging?: boolean
  isCompleting?: boolean
}

export function TaskCard({
  task,
  onComplete,
  onUndo,
  onEdit,
  onDelete,
  onStatusChange,
  dragHandleProps,
  isDragging,
  isCompleting,
}: TaskCardProps) {
  const [showActions, setShowActions] = useState(false)
  const isDone = task.status === 'done'
  const isInProgress = task.status === 'in-progress'
  const isRecurring = task.recurrence_type !== 'none'
  const isCompleteForPeriod = Boolean(task.is_complete_for_period)
  const isCardDone = task.recurrence_type === 'none' ? isDone : isCompleteForPeriod
  const isBusy = Boolean(isCompleting)

  const deadline = task.deadline ? formatDeadline(task.deadline) : null

  return (
    <div
      className={clsx(
        'group relative rounded-2xl border transition-all duration-200',
        'bg-bg-card hover:bg-bg-elevated',
        isDragging
          ? 'border-xp-500/50 shadow-xl shadow-xp-500/20 scale-[1.02] rotate-1'
          : 'border-bg-border hover:border-bg-border/80',
        isCardDone && 'opacity-60'
      )}
    >
      <div className="flex items-start gap-3 p-4">
        {/* Drag handle */}
        <div
          {...dragHandleProps}
          className="mt-1 cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-400 transition-colors touch-none"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="5" cy="4" r="1.5" />
            <circle cx="11" cy="4" r="1.5" />
            <circle cx="5" cy="8" r="1.5" />
            <circle cx="11" cy="8" r="1.5" />
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="11" cy="12" r="1.5" />
          </svg>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={clsx(
              'font-display font-semibold text-sm leading-snug',
              isCardDone ? 'line-through text-slate-500' : 'text-white'
            )}>
              {task.title}
            </p>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* XP badge */}
              <span className="font-mono text-xs font-bold text-xp-400 bg-xp-400/10 border border-xp-400/20 px-2 py-0.5 rounded-full">
                +{task.xp_reward}
              </span>
              {/* More button */}
              <button
                onClick={() => setShowActions(!showActions)}
                className="w-6 h-6 flex items-center justify-center text-slate-500 hover:text-white rounded-lg hover:bg-bg-elevated transition-colors"
              >
                ⋯
              </button>
            </div>
          </div>

          {task.description && (
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{task.description}</p>
          )}

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {task.recurrence_type === 'daily' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-xp-300 bg-xp-400/10 border border-xp-400/20">
                Daily
              </span>
            )}

            {task.recurrence_type === 'weekly' && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-lvl-300 bg-lvl-400/10 border border-lvl-400/20">
                Weekly {task.current_period_completions ?? 0}/{task.current_period_target ?? task.weekly_target ?? 1}
              </span>
            )}

            {/* Difficulty badge */}
            <span className={clsx(
              'text-xs font-semibold px-2 py-0.5 rounded-full',
              difficultyColor(task.difficulty),
              difficultyBg(task.difficulty)
            )}>
              D{task.difficulty} · {difficultyLabel(task.difficulty)}
            </span>

            {/* Status badge */}
            {isInProgress && (
              <span className="text-xs text-lvl-400 bg-lvl-400/10 border border-lvl-400/20 px-2 py-0.5 rounded-full font-semibold">
                In Progress
              </span>
            )}

            {/* Deadline */}
            {deadline && (
              <span className={clsx(
                'text-xs px-2 py-0.5 rounded-full font-semibold',
                deadline.urgent
                  ? 'text-streak-400 bg-streak-400/10 border border-streak-400/20'
                  : 'text-slate-400 bg-bg-elevated border border-bg-border'
              )}>
                📅 {deadline.label}
              </span>
            )}
          </div>

          {/* Action panel */}
          {showActions && (
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-bg-border animate-fade-in">
              {isCardDone && onUndo && (
                <>
                  <button
                    onClick={() => { !isBusy && onUndo(task); setShowActions(false) }}
                    className="text-xs font-semibold text-xp-300 hover:text-xp-200 transition-colors"
                  >
                    Undo
                  </button>
                  <span className="text-slate-700">·</span>
                </>
              )}
              {!isCardDone && !isRecurring && (
                <>
                  <button
                    onClick={() => { onStatusChange(task, isInProgress ? 'todo' : 'in-progress'); setShowActions(false) }}
                    className="text-xs font-semibold text-lvl-400 hover:text-lvl-300 transition-colors"
                  >
                    {isInProgress ? '⏸ Pause' : '▶ Start'}
                  </button>
                  <span className="text-slate-700">·</span>
                </>
              )}
              <button
                onClick={() => { onEdit(task); setShowActions(false) }}
                className="text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                ✏️ Edit
              </button>
              <span className="text-slate-700">·</span>
              <button
                onClick={() => { onDelete(task); setShowActions(false) }}
                className="text-xs font-semibold text-red-400 hover:text-red-300 transition-colors"
              >
                🗑 Delete
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            if (isBusy) return
            if (isCardDone && onUndo) {
              void onUndo(task)
              return
            }
            if (!isCardDone) {
              void onComplete(task)
            }
          }}
          disabled={isBusy}
          className={clsx(
            'mt-0.5 flex-shrink-0 w-6 h-6 rounded-full border-2 transition-all duration-200',
            'flex items-center justify-center',
            isBusy
              ? 'border-xp-400 text-xp-300'
              : isCardDone
                ? 'bg-done-500 border-done-500 text-white'
                : 'border-slate-600 hover:border-done-400 hover:scale-110'
          )}
          title={isCardDone ? 'Undo completion' : 'Complete quest'}
        >
          {isBusy ? (
            <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
          ) : isCardDone ? (
            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
              <path d="M1 4L3.5 6.5L9 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </button>
      </div>
    </div>
  )
}
