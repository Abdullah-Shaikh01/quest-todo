'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase, USER_ID } from '@/lib/supabase'
import { calcLevel } from '@/lib/gamification'
import type { TaskCompletionResult, UserStats } from '@/types'

const DEFAULT_STATS: UserStats = {
  id: '',
  user_id: USER_ID,
  total_xp: 0,
  level: 0,
  streak: 0,
  last_completed_date: undefined,
  last_daily_bonus_date: null,
  created_at: new Date().toISOString(),
}

export function useUserStats() {
  const [stats, setStats] = useState<UserStats>(DEFAULT_STATS)
  const [loading, setLoading] = useState(true)

  // Fetch initial stats
  const fetchStats = useCallback(async () => {
    const { data, error } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', USER_ID)
      .single()

    if (error) {
      console.error('Failed to fetch user stats:', error)
    } else if (data) {
      setStats(data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchStats()

    // Real-time subscription — re-fetch on any change for consistency
    // (payload.new from Supabase can be partial/stale in some configurations)
    const channel = supabase
      .channel('user_stats_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_stats', filter: `user_id=eq.${USER_ID}` },
        () => fetchStats()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetchStats])

  /** Award XP and update level, return new level (or null if no level-up) */
  const awardXP = useCallback(async (amount: number): Promise<number | null> => {
    const prevStats = stats  // capture for rollback
    const newXP = prevStats.total_xp + amount
    const oldLevel = prevStats.level
    const newLevel = calcLevel(newXP)

    setStats(s => ({ ...s, total_xp: newXP, level: newLevel })) // optimistic

    const { error } = await supabase
      .from('user_stats')
      .update({ total_xp: newXP, level: newLevel })
      .eq('user_id', USER_ID)

    if (error) {
      console.error('Failed to update XP:', error)
      setStats(prevStats) // rollback to captured value
      return null
    }

    return newLevel > oldLevel ? newLevel : null
  }, [stats])

  /** Deduct XP (for reward redemption), returns false if insufficient */
  const deductXP = useCallback(async (amount: number): Promise<boolean> => {
    const prevStats = stats  // capture for rollback
    if (prevStats.total_xp < amount) return false

    const newXP = prevStats.total_xp - amount
    const newLevel = calcLevel(newXP)

    setStats(s => ({ ...s, total_xp: newXP, level: newLevel })) // optimistic

    const { error } = await supabase
      .from('user_stats')
      .update({ total_xp: newXP, level: newLevel })
      .eq('user_id', USER_ID)

    if (error) {
      console.error('Failed to deduct XP:', error)
      setStats(prevStats) // rollback to captured value
      return false
    }
    return true
  }, [stats])

  /**
   * Update streak logic:
   * - If last_completed_date is today → no change
   * - If last_completed_date is yesterday → increment
   * - Otherwise → reset to 1
   * Returns the new streak value.
   */
  const updateStreak = useCallback(async (): Promise<number> => {
    const today = new Date().toISOString().split('T')[0]
    const last = stats.last_completed_date

    let newStreak = 1
    if (last === today) {
      return stats.streak // already counted today
    } else if (last) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
      newStreak = last === yesterday ? stats.streak + 1 : 1
    }

    const updated = { ...stats, streak: newStreak, last_completed_date: today }
    setStats(updated)

    await supabase
      .from('user_stats')
      .update({ streak: newStreak, last_completed_date: today })
      .eq('user_id', USER_ID)

    return newStreak
  }, [stats])

  const applyTaskCompletion = useCallback((result: TaskCompletionResult, today: string) => {
    setStats(prev => ({
      ...prev,
      total_xp: result.total_xp,
      level: result.level,
      streak: result.streak,
      last_completed_date: today,
      last_daily_bonus_date: result.bonus_awarded ? today : prev.last_daily_bonus_date ?? null,
    }))
  }, [])

  return {
    stats,
    loading,
    awardXP,
    deductXP,
    updateStreak,
    applyTaskCompletion,
    refetch: fetchStats,
  }
}
