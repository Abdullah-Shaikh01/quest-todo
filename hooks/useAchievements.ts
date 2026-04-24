'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, USER_ID } from '@/lib/supabase'
import type { Achievement, UserStats } from '@/types'

export function useAchievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAchievements = useCallback(async () => {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .eq('user_id', USER_ID)
      .order('condition_value', { ascending: true })

    if (error) {
      console.error('Failed to fetch achievements:', error)
    } else {
      setAchievements(data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAchievements()

    const channel = supabase
      .channel('achievements_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'achievements', filter: `user_id=eq.${USER_ID}` },
        () => fetchAchievements()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetchAchievements])

  // Keep achievements in a ref so checkAchievements always sees the latest list
  // without needing it in its dependency array (which would cause infinite loops)
  const achievementsRef = useRef(achievements)
  useEffect(() => { achievementsRef.current = achievements }, [achievements])

  /**
   * Check achievements against current stats and total tasks completed.
   * Returns list of newly unlocked achievements.
   */
  const checkAchievements = useCallback(async (
    stats: UserStats
  ): Promise<Achievement[]> => {
    const locked = achievementsRef.current.filter(a => !a.unlocked)
    const newlyUnlocked: Achievement[] = []
    const [{ count: completedOneOffTasks }, { count: completedDailyTasks }] = await Promise.all([
      supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', USER_ID)
        .eq('recurrence_type', 'none')
        .eq('status', 'done'),
      supabase
        .from('task_completions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', USER_ID),
    ])
    const totalTasksCompleted = (completedOneOffTasks ?? 0) + (completedDailyTasks ?? 0)

    for (const achievement of locked) {
      let conditionMet = false

      switch (achievement.condition_type) {
        case 'xp_reached':
          conditionMet = stats.total_xp >= achievement.condition_value
          break
        case 'tasks_completed':
          conditionMet = totalTasksCompleted >= achievement.condition_value
          break
        case 'streak_days':
          conditionMet = stats.streak >= achievement.condition_value
          break
        case 'level_reached':
          conditionMet = stats.level >= achievement.condition_value
          break
      }

      if (conditionMet) {
        const now = new Date().toISOString()
        const updated = { ...achievement, unlocked: true, unlocked_at: now }
        newlyUnlocked.push(updated)

        await supabase
          .from('achievements')
          .update({ unlocked: true, unlocked_at: now })
          .eq('id', achievement.id)
      }
    }

    if (newlyUnlocked.length > 0) {
      setAchievements(prev =>
        prev.map(a => newlyUnlocked.find(u => u.id === a.id) ?? a)
      )
    }

    return newlyUnlocked
  }, []) // stable — reads from ref, writes via setAchievements

  const unlockedCount = achievements.filter(a => a.unlocked).length

  return { achievements, loading, checkAchievements, unlockedCount, refetch: fetchAchievements }
}
