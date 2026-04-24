'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import type { Reward, UserStats } from '@/types'
import { clsx } from 'clsx'

interface RewardsPanelProps {
  rewards: Reward[]
  stats: UserStats
  onRedeem: (reward: Reward) => Promise<void>
  onAdd: (data: Pick<Reward, 'name' | 'xp_cost' | 'description'>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function RewardsPanel({ rewards, stats, onRedeem, onAdd, onDelete }: RewardsPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', xp_cost: 10, description: '' })
  const [saving, setSaving] = useState(false)

  const handleAdd = async () => {
    if (!form.name.trim() || form.xp_cost <= 0) return
    setSaving(true)
    await onAdd({ name: form.name.trim(), xp_cost: form.xp_cost, description: form.description.trim() })
    setForm({ name: '', xp_cost: 10, description: '' })
    setShowForm(false)
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          Balance: <span className="text-xp-400 font-bold font-mono">{stats.total_xp} XP</span>
        </p>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ New Reward'}
        </Button>
      </div>

      {/* Add reward form */}
      {showForm && (
        <div className="bg-bg-elevated border border-bg-border rounded-xl p-4 space-y-3 animate-slide-down">
          <input
            autoFocus
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            placeholder="Reward name..."
            className="w-full bg-bg-surface border border-bg-border rounded-xl px-3 py-2 text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-xp-500/50"
          />
          <input
            value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="Description (optional)"
            className="w-full bg-bg-surface border border-bg-border rounded-xl px-3 py-2 text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-xp-500/50"
          />
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-xs text-slate-500 mb-1 block">XP Cost</label>
              <input
                type="number"
                min={1}
                value={form.xp_cost}
                onChange={e => setForm(p => ({ ...p, xp_cost: +e.target.value }))}
                className="w-full bg-bg-surface border border-bg-border rounded-xl px-3 py-2 text-xp-400 font-mono text-sm focus:outline-none focus:border-xp-500/50"
              />
            </div>
            <Button onClick={handleAdd} loading={saving} disabled={!form.name.trim()} className="mt-5">
              Add
            </Button>
          </div>
        </div>
      )}

      {/* Rewards list */}
      {rewards.length === 0 ? (
        <p className="text-center text-slate-500 text-sm py-8">No rewards yet. Add one above!</p>
      ) : (
        <div className="space-y-2">
          {rewards.map(reward => {
            const canAfford = stats.total_xp >= reward.xp_cost
            return (
              <div
                key={reward.id}
                className={clsx(
                  'flex items-center gap-3 p-4 rounded-xl border transition-all',
                  canAfford
                    ? 'border-xp-400/20 bg-xp-400/5'
                    : 'border-bg-border bg-bg-surface opacity-60'
                )}
              >
                <span className="text-2xl">🎁</span>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-sm text-white">{reward.name}</p>
                  {reward.description && (
                    <p className="text-xs text-slate-500 mt-0.5">{reward.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="font-mono text-sm font-bold text-xp-400">{reward.xp_cost} XP</span>
                  <Button
                    size="sm"
                    variant={canAfford ? 'primary' : 'secondary'}
                    onClick={() => canAfford && onRedeem(reward)}
                    disabled={!canAfford}
                  >
                    {canAfford ? 'Redeem' : 'Locked'}
                  </Button>
                  <button
                    onClick={() => onDelete(reward.id)}
                    className="text-xs text-red-400/50 hover:text-red-400 transition-colors ml-1"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
