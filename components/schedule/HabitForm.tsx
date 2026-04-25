'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import type { Habit } from '@/types'
import { clsx } from 'clsx'

const COLORS = [
  '#1D9E75', '#378ADD', '#D85A30', '#7F77DD',
  '#BA7517', '#D4537E', '#639922', '#E24B4A',
]

const ICONS = ['⭐', '🏃', '📚', '📖', '💪', '🧘', '🎯', '💡', '🎨', '🎸', '🍎', '💊', '✍️', '🚴', '🛌']

interface HabitFormProps {
  open: boolean
  onClose: () => void
  onSave: (data: Pick<Habit, 'title' | 'description' | 'color' | 'icon' | 'xp_reward' | 'skip_on_office_day'>) => Promise<void>
  initial?: Habit | null
}

const DEFAULT = {
  title: '',
  description: '',
  color: '#1D9E75',
  icon: '⭐',
  xp_reward: 5,
  skip_on_office_day: false,
}

export function HabitForm({ open, onClose, onSave, initial }: HabitFormProps) {
  const [form, setForm] = useState(DEFAULT)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title,
        description: initial.description ?? '',
        color: initial.color,
        icon: initial.icon,
        xp_reward: initial.xp_reward,
        skip_on_office_day: initial.skip_on_office_day,
      })
    } else {
      setForm(DEFAULT)
    }
  }, [initial, open])

  const handleSubmit = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        color: form.color,
        icon: form.icon,
        xp_reward: form.xp_reward,
        skip_on_office_day: form.skip_on_office_day,
      })
      onClose()
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit Habit' : 'New Habit'}>
      <div className="space-y-5">

        {/* Live preview */}
        <div className="flex items-center gap-3 p-3 rounded-xl border border-bg-border bg-bg-elevated">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
            style={{ background: form.color + '30', border: `1.5px solid ${form.color}60` }}
          >
            {form.icon}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display font-semibold text-sm text-white truncate">
              {form.title || 'Habit name…'}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-xs" style={{ color: form.color }}>+{form.xp_reward} XP / day</p>
              {form.skip_on_office_day && (
                <span className="text-[10px] bg-amber-400/10 text-amber-400 border border-amber-400/20 px-1.5 py-0.5 rounded-full">
                  🏢 Skipped on office days
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Icon picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Icon</label>
          <div className="flex flex-wrap gap-2">
            {ICONS.map(icon => (
              <button
                key={icon}
                type="button"
                onClick={() => setForm(p => ({ ...p, icon }))}
                className={clsx(
                  'w-9 h-9 rounded-lg text-lg transition-all',
                  form.icon === icon
                    ? 'bg-xp-400/20 border-2 border-xp-400/60'
                    : 'bg-bg-elevated border border-bg-border hover:border-bg-border/60'
                )}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>

        {/* Color picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Color</label>
          <div className="flex gap-2 flex-wrap">
            {COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => setForm(p => ({ ...p, color }))}
                className={clsx(
                  'w-8 h-8 rounded-full transition-all',
                  form.color === color ? 'ring-2 ring-offset-2 ring-offset-bg-card ring-white/50 scale-110' : 'hover:scale-105'
                )}
                style={{ background: color }}
              />
            ))}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
            Habit Name *
          </label>
          <input
            autoFocus
            value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            placeholder="e.g. Morning Run"
            className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm"
          />
        </div>

        {/* Description / note */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
            Note <span className="normal-case text-slate-600">(shown on hover)</span>
          </label>
          <input
            value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="e.g. 30 min minimum, can split into 2 sessions"
            className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-xp-500/50 transition-colors font-display text-sm"
          />
        </div>

        {/* XP reward */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">XP per day</label>
            <span className="font-mono text-xs text-xp-400 bg-xp-400/10 border border-xp-400/20 px-2 py-0.5 rounded-full">
              +{form.xp_reward} XP
            </span>
          </div>
          <input
            type="range" min={1} max={20} value={form.xp_reward}
            onChange={e => setForm(p => ({ ...p, xp_reward: +e.target.value }))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-slate-600 mt-1 font-mono">
            <span>1 (easy)</span><span>10 (medium)</span><span>20 (hard)</span>
          </div>
        </div>

        {/* Office day waiver toggle */}
        <button
          type="button"
          onClick={() => setForm(p => ({ ...p, skip_on_office_day: !p.skip_on_office_day }))}
          className={clsx(
            'w-full flex items-center justify-between p-4 rounded-xl border transition-all text-left',
            form.skip_on_office_day
              ? 'border-amber-400/30 bg-amber-400/8'
              : 'border-bg-border bg-bg-elevated hover:border-bg-border/60'
          )}
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">🏢</span>
            <div>
              <p className="font-display font-semibold text-sm text-white">Office Day Waiver</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Skip this habit automatically on days you mark as office days
              </p>
            </div>
          </div>
          {/* Toggle pill */}
          <div className={clsx(
            'relative w-10 h-6 rounded-full transition-all flex-shrink-0 ml-3',
            form.skip_on_office_day ? 'bg-amber-400' : 'bg-bg-border'
          )}>
            <div className={clsx(
              'absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all duration-200',
              form.skip_on_office_day ? 'left-5' : 'left-1'
            )} />
          </div>
        </button>

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleSubmit} loading={saving} disabled={!form.title.trim()} className="flex-1">
            {initial ? '💾 Save Changes' : '✨ Add Habit'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}