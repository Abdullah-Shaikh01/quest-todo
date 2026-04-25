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
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'achievements', filter: `user_id=eq.${USER_ID}` },
        () => fetchAchievements())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchAchievements])

  const achievementsRef = useRef(achievements)
  useEffect(() => { achievementsRef.current = achievements }, [achievements])

  /**
   * Check all achievement conditions. Call after any stat-changing action.
   * Extra optional context: habitStreaks (map of habitId -> streak length),
   * perfectWeeks (number of perfect weeks completed).
   */
  const checkAchievements = useCallback(async (
    stats: UserStats,
    context?: {
      habitStreaks?: Map<string, number>
      perfectWeeksCount?: number
    }
  ): Promise<Achievement[]> => {
    const locked = achievementsRef.current.filter(a => !a.unlocked)
    if (locked.length === 0) return []

    const newlyUnlocked: Achievement[] = []

    // Fetch task completion counts only if needed
    const needsTaskCount = locked.some(a =>
      a.condition_type === 'tasks_completed'
    )

    let totalTasksCompleted = 0
    if (needsTaskCount) {
      const [{ count: oneOff }, { count: recurring }] = await Promise.all([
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
      totalTasksCompleted = (oneOff ?? 0) + (recurring ?? 0)
    }

    // Max habit streak across all habits (if context provided)
    const maxHabitStreak = context?.habitStreaks
      ? Math.max(0, ...Array.from(context.habitStreaks.values()))
      : 0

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
        case 'habit_streak':
          // condition_value = N days — any single habit must have streak >= N
          conditionMet = maxHabitStreak >= achievement.condition_value
          break
        case 'habit_week_perfect':
          // condition_value = number of perfect weeks needed (usually 1)
          conditionMet = (context?.perfectWeeksCount ?? 0) >= achievement.condition_value
          break
      }

      if (conditionMet) {
        const now = new Date().toISOString()
        newlyUnlocked.push({ ...achievement, unlocked: true, unlocked_at: now })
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
  }, [])

  const unlockedCount = achievements.filter(a => a.unlocked).length

  return { achievements, loading, checkAchievements, unlockedCount, refetch: fetchAchievements }
}
