'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { difficultyColor, difficultyLabel } from '@/lib/gamification'
import type { Task, TaskRecurrenceType } from '@/types'
import { clsx } from 'clsx'

interface TaskFormProps {
  open: boolean
  onClose: () => void
  onSave: (data: Omit<Task, 'id' | 'user_id' | 'created_at' | 'sort_order'>) => Promise<void>
  initial?: Task | null
}

const DEFAULT_FORM = {
  title: '',
  description: '',
  difficulty: 5,
  deadline: '',
  planned_for: '',
  status: 'todo' as Task['status'],
  recurrence_type: 'none' as TaskRecurrenceType,
  weekly_target: 2,
}

export function TaskForm({ open, onClose, onSave, initial }: TaskFormProps) {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title,
        description: initial.description ?? '',
        difficulty: initial.difficulty,
        deadline: initial.deadline ? initial.deadline.slice(0, 10) : '',
        planned_for: initial.planned_for ?? '',
        status: initial.status,
        recurrence_type: initial.recurrence_type,
        weekly_target: initial.weekly_target ?? 2,
      })
    } else {
      setForm(DEFAULT_FORM)
    }
  }, [initial, open])

  const handleSubmit = async () => {
    if (!form.title.trim()) return

    setSaving(true)
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        difficulty: form.difficulty,
        xp_reward: form.difficulty,
        deadline: form.deadline || undefined,
        planned_for: form.recurrence_type === 'none' ? (form.planned_for || null) : null,
        status: form.status,
        recurrence_type: form.recurrence_type,
        weekly_target: form.recurrence_type === 'weekly' ? Math.max(1, form.weekly_target) : null,
        last_completed_date: initial?.last_completed_date ?? null,
        completed_at: initial?.completed_at ?? null,
        current_period_completions: initial?.current_period_completions,
        current_period_target: initial?.current_period_target,
        is_complete_for_period: initial?.is_complete_for_period,
        is_important_today: initial?.is_important_today,
      })
      onClose()
    } catch (error) {
      console.error('Failed to save task:', error)
    } finally {
      setSaving(false)
    }
  }

  const recurrenceLabel = (() => {
    if (form.recurrence_type === 'daily') return 'Daily'
    if (form.recurrence_type === 'weekly') return `${form.weekly_target}x / week`
    return 'One-off'
  })()

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Quest' : 'New Quest'}>
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
            Quest Title *
          </label>
          <input
            autoFocus
            value={form.title}
            onChange={event => setForm(current => ({ ...current, title: event.target.value }))}
            onKeyDown={event => event.key === 'Enter' && handleSubmit()}
            placeholder="What needs to be done?"
            className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
            Description
          </label>
          <textarea
            value={form.description}
            onChange={event => setForm(current => ({ ...current, description: event.target.value }))}
            placeholder="Optional details..."
            rows={2}
            className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm resize-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Difficulty
            </label>
            <div className="flex items-center gap-2">
              <span className={clsx('text-sm font-bold', difficultyColor(form.difficulty))}>
                {difficultyLabel(form.difficulty)}
              </span>
              <span className="font-mono text-xs text-xp-400 bg-xp-400/10 border border-xp-400/20 px-2 py-0.5 rounded-full">
                +{form.difficulty} XP
              </span>
            </div>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={form.difficulty}
            onChange={event => setForm(current => ({ ...current, difficulty: Number(event.target.value) }))}
            className="w-full h-2 bg-bg-elevated rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-xp-400 [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-xp-400/30"
          />
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Recurrence
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: 'none', label: 'One-off' },
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
            ].map(option => (
              <button
                key={option.value}
                type="button"
                onClick={() => setForm(current => ({ ...current, recurrence_type: option.value as TaskRecurrenceType }))}
                className={clsx(
                  'rounded-xl border px-3 py-2 text-sm font-semibold transition-colors',
                  form.recurrence_type === option.value
                    ? 'border-xp-400/30 bg-xp-400/10 text-white'
                    : 'border-bg-border bg-bg-elevated text-slate-400'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-bg-border bg-bg-elevated px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm font-semibold text-white">Current setup</p>
                <p className="text-xs text-slate-500 mt-1">
                  {form.recurrence_type === 'weekly'
                    ? 'Track progress against a weekly target without creating duplicate tasks.'
                    : form.recurrence_type === 'daily'
                      ? 'Resets each new day and shows up in the Daily Quests section.'
                      : 'Shows up in Important Today when planned for today or due today.'}
                </p>
              </div>
              <span className="rounded-full border border-xp-400/20 bg-xp-400/10 px-2.5 py-1 text-xs font-semibold text-xp-300">
                {recurrenceLabel}
              </span>
            </div>
          </div>
        </div>

        {form.recurrence_type === 'weekly' && (
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Weekly Target
            </label>
            <input
              type="number"
              min={1}
              max={14}
              value={form.weekly_target}
              onChange={event => setForm(current => ({ ...current, weekly_target: Number(event.target.value) || 1 }))}
              className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm"
            />
          </div>
        )}

        {form.recurrence_type === 'none' && (
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Planned For
            </label>
            <input
              type="date"
              value={form.planned_for}
              onChange={event => setForm(current => ({ ...current, planned_for: event.target.value }))}
              className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm [color-scheme:dark]"
            />
          </div>
        )}

        {form.recurrence_type === 'none' && (
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Deadline (optional)
            </label>
            <input
              type="date"
              value={form.deadline}
              onChange={event => setForm(current => ({ ...current, deadline: event.target.value }))}
              className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm [color-scheme:dark]"
            />
          </div>
        )}

        <div className="flex gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            loading={saving}
            disabled={!form.title.trim()}
            className="flex-1"
          >
            {initial ? 'Save Changes' : 'Add Quest'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
