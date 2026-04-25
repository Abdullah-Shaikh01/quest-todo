'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, USER_ID } from '@/lib/supabase'
import type { Habit, HabitCompletion, OfficeDay } from '@/types'

function todayKey() {
  return new Date().toISOString().split('T')[0]
}

function weekStart(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

function fmt(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function currentWeekDates(): string[] {
  const mon = weekStart(new Date())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon)
    d.setDate(mon.getDate() + i)
    return fmt(d)
  })
}

export function weekDatesForOffset(offset: number): string[] {
  const mon = weekStart(new Date())
  mon.setDate(mon.getDate() + offset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon)
    d.setDate(mon.getDate() + i)
    return fmt(d)
  })
}

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [completions, setCompletions] = useState<HabitCompletion[]>([])
  const [officeDays, setOfficeDays] = useState<OfficeDay[]>([])
  const [loading, setLoading] = useState(true)

  // ─── Fetch ────────────────────────────────────────────────
  const fetchHabits = useCallback(async () => {
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', USER_ID)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
    if (!error) setHabits(data ?? [])
    setLoading(false)
  }, [])

  const fetchCompletions = useCallback(async () => {
    const since = new Date()
    since.setDate(since.getDate() - 90)
    const { data, error } = await supabase
      .from('habit_completions')
      .select('*')
      .eq('user_id', USER_ID)
      .gte('completed_on', fmt(since))
      .order('completed_on', { ascending: false })
    if (!error) setCompletions(data ?? [])
  }, [])

  const fetchOfficeDays = useCallback(async () => {
    const since = new Date()
    since.setDate(since.getDate() - 90)
    const { data, error } = await supabase
      .from('office_days')
      .select('*')
      .eq('user_id', USER_ID)
      .gte('date', fmt(since))
    if (!error) setOfficeDays(data ?? [])
  }, [])

  useEffect(() => {
    Promise.all([fetchHabits(), fetchCompletions(), fetchOfficeDays()])

    const habitsChannel = supabase.channel('habits_ch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'habits', filter: `user_id=eq.${USER_ID}` }, () => fetchHabits())
      .subscribe()

    const completionsChannel = supabase.channel('habit_completions_ch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'habit_completions', filter: `user_id=eq.${USER_ID}` }, () => fetchCompletions())
      .subscribe()

    const officeDaysChannel = supabase.channel('office_days_ch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'office_days', filter: `user_id=eq.${USER_ID}` }, () => fetchOfficeDays())
      .subscribe()

    return () => {
      supabase.removeChannel(habitsChannel)
      supabase.removeChannel(completionsChannel)
      supabase.removeChannel(officeDaysChannel)
    }
  }, [fetchHabits, fetchCompletions, fetchOfficeDays])

  // ─── Office day toggle ────────────────────────────────────
  const toggleOfficeDay = useCallback(async (date: string): Promise<boolean> => {
    const existing = officeDays.find(o => o.date === date)
    if (existing) {
      setOfficeDays(prev => prev.filter(o => o.id !== existing.id))
      await supabase.from('office_days').delete().eq('id', existing.id)
      return false // now not an office day
    } else {
      const optimistic: OfficeDay = { id: `opt-${date}`, user_id: USER_ID, date, created_at: new Date().toISOString() }
      setOfficeDays(prev => [...prev, optimistic])
      const { data, error } = await supabase
        .from('office_days')
        .insert({ user_id: USER_ID, date })
        .select()
        .single()
      if (error) {
        setOfficeDays(prev => prev.filter(o => o.id !== optimistic.id))
        return false
      }
      setOfficeDays(prev => prev.map(o => o.id === optimistic.id ? data : o))
      return true // now an office day
    }
  }, [officeDays])

  // ─── Habit toggle ─────────────────────────────────────────
  const toggleHabit = useCallback(async (
    habitId: string,
    date: string,
    awardXP: (xp: number) => Promise<unknown>
  ): Promise<'checked' | 'unchecked'> => {
    const existing = completions.find(c => c.habit_id === habitId && c.completed_on === date)

    if (existing) {
      setCompletions(prev => prev.filter(c => c.id !== existing.id))
      await supabase.from('habit_completions').delete().eq('id', existing.id)
      return 'unchecked'
    } else {
      const optimistic: HabitCompletion = {
        id: `opt-${habitId}-${date}`,
        habit_id: habitId,
        user_id: USER_ID,
        completed_on: date,
        created_at: new Date().toISOString(),
      }
      setCompletions(prev => [optimistic, ...prev])

      const { data, error } = await supabase
        .from('habit_completions')
        .insert({ habit_id: habitId, user_id: USER_ID, completed_on: date })
        .select()
        .single()

      if (error) {
        setCompletions(prev => prev.filter(c => c.id !== optimistic.id))
        console.error('Failed to log habit completion:', error)
        return 'unchecked'
      }

      setCompletions(prev => prev.map(c => c.id === optimistic.id ? data : c))

      if (date === todayKey()) {
        const habit = habits.find(h => h.id === habitId)
        if (habit) await awardXP(habit.xp_reward)
      }

      return 'checked'
    }
  }, [completions, habits])

  // ─── CRUD ─────────────────────────────────────────────────
  const addHabit = useCallback(async (
    data: Pick<Habit, 'title' | 'description' | 'color' | 'icon' | 'xp_reward' | 'skip_on_office_day'>
  ): Promise<Habit | null> => {
    const maxOrder = habits.length > 0 ? Math.max(...habits.map(h => h.sort_order)) : -1
    const { data: row, error } = await supabase
      .from('habits')
      .insert({ ...data, user_id: USER_ID, sort_order: maxOrder + 1 })
      .select()
      .single()
    if (error) { console.error(error); return null }
    setHabits(prev => [...prev, row])
    return row
  }, [habits])

  const updateHabit = useCallback(async (
    id: string,
    updates: Partial<Pick<Habit, 'title' | 'description' | 'color' | 'icon' | 'xp_reward' | 'skip_on_office_day'>>
  ): Promise<boolean> => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, ...updates } : h))
    const { error } = await supabase.from('habits').update(updates).eq('id', id)
    if (error) { fetchHabits(); return false }
    return true
  }, [fetchHabits])

  const deleteHabit = useCallback(async (id: string): Promise<boolean> => {
    setHabits(prev => prev.filter(h => h.id !== id))
    const { error } = await supabase.from('habits').update({ is_active: false }).eq('id', id)
    if (error) { fetchHabits(); return false }
    return true
  }, [fetchHabits])

  // ─── Derived data ─────────────────────────────────────────
  const completionSet = useMemo(() =>
    new Set(completions.map(c => `${c.habit_id}|${c.completed_on}`)),
    [completions]
  )

  const officeDaySet = useMemo(() =>
    new Set(officeDays.map(o => o.date)),
    [officeDays]
  )

  const isCompleted = useCallback(
    (habitId: string, date: string) => completionSet.has(`${habitId}|${date}`),
    [completionSet]
  )

  const isOfficeDay = useCallback(
    (date: string) => officeDaySet.has(date),
    [officeDaySet]
  )

  /**
   * Whether a habit is waived for a given date.
   * A habit is waived if: the date is an office day AND the habit is marked skip_on_office_day.
   */
  const isWaived = useCallback(
    (habit: Habit, date: string) => habit.skip_on_office_day && officeDaySet.has(date),
    [officeDaySet]
  )

  const habitStreak = useCallback((habitId: string): number => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    let streak = 0
    let check = new Date(today)

    if (!completionSet.has(`${habitId}|${fmt(check)}`)) {
      check.setDate(check.getDate() - 1)
      if (!completionSet.has(`${habitId}|${fmt(check)}`)) return 0
    }

    while (completionSet.has(`${habitId}|${fmt(check)}`)) {
      streak++
      check.setDate(check.getDate() - 1)
    }
    return streak
  }, [completionSet])

  /** Required habits for today (excluding waived ones) */
  const todayRequiredHabits = useMemo(() => {
    const today = todayKey()
    return habits.filter(h => !isWaived(h, today))
  }, [habits, isWaived])

  /** Completed habits today (excluding waived) */
  const todayCompletedCount = useMemo(() => {
    const today = todayKey()
    return habits.filter(h => !isWaived(h, today) && completionSet.has(`${h.id}|${today}`)).length
  }, [habits, isWaived, completionSet])

  /** XP earned this week from habits */
  const weekXP = useMemo(() => {
    const dates = new Set(currentWeekDates())
    return completions
      .filter(c => dates.has(c.completed_on))
      .reduce((sum, c) => {
        const habit = habits.find(h => h.id === c.habit_id)
        return sum + (habit?.xp_reward ?? 0)
      }, 0)
  }, [completions, habits])

  /** Best performing habit this week */
  const bestHabitThisWeek = useMemo(() => {
    if (habits.length === 0) return null
    const dates = currentWeekDates()
    let best: { habit: Habit; count: number } | null = null
    for (const habit of habits) {
      const count = dates.filter(d => completionSet.has(`${habit.id}|${d}`)).length
      if (!best || count > best.count) best = { habit, count }
    }
    return best
  }, [habits, completionSet])

  return {
    habits,
    completions,
    officeDays,
    loading,
    isCompleted,
    isOfficeDay,
    isWaived,
    habitStreak,
    todayRequiredHabits,
    todayCompletedCount,
    weekXP,
    bestHabitThisWeek,
    toggleHabit,
    toggleOfficeDay,
    addHabit,
    updateHabit,
    deleteHabit,
    refetch: () => Promise.all([fetchHabits(), fetchCompletions(), fetchOfficeDays()]),
  }
}