'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, USER_ID } from '@/lib/supabase'
import { calcLevel } from '@/lib/gamification'
import type { Task, TaskCompletion, TaskCompletionResult, TaskStatus } from '@/types'

function getTodayKey() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekWindow(today: string) {
  const date = new Date(`${today}T00:00:00`)
  const dayOfWeek = date.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const weekStart = new Date(date)
  weekStart.setDate(date.getDate() + diffToMonday)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 7)

  return {
    weekStart: weekStart.toISOString().split('T')[0],
    weekEnd: weekEnd.toISOString().split('T')[0],
  }
}

function isDueToday(task: Task, today: string) {
  const deadlineDate = task.deadline?.split('T')[0]
  return task.planned_for === today || (deadlineDate ? deadlineDate <= today : false)
}

function deriveTaskState(
  task: Task,
  today: string,
  weekCounts: Map<string, number>
): Task {
  const weeklyCount = weekCounts.get(task.id) ?? 0

  if (task.recurrence_type === 'daily') {
    const completedToday = task.last_completed_date === today
    return {
      ...task,
      current_period_completions: completedToday ? 1 : 0,
      current_period_target: 1,
      is_complete_for_period: completedToday,
    }
  }

  if (task.recurrence_type === 'weekly') {
    const target = task.weekly_target ?? 1
    return {
      ...task,
      current_period_completions: weeklyCount,
      current_period_target: target,
      is_complete_for_period: weeklyCount >= target,
    }
  }

  return {
    ...task,
    current_period_completions: task.status === 'done' ? 1 : 0,
    current_period_target: 1,
    is_complete_for_period: task.status === 'done',
    is_important_today: task.status !== 'done' && isDueToday(task, today),
  }
}

function toTaskRecord(task: Partial<Task>) {
  const {
    current_period_completions,
    current_period_target,
    is_complete_for_period,
    is_important_today,
    ...persisted
  } = task

  return persisted
}

async function fallbackCompleteTask(task: Task, idempotencyKey: string, today: string) {
  const optimisticCompletedAt = new Date().toISOString()
  const { data: statsRow, error: statsError } = await supabase
    .from('user_stats')
    .select('*')
    .eq('user_id', USER_ID)
    .single()

  if (statsError || !statsRow) throw statsError

  if (task.recurrence_type === 'none') {
    const { error } = await supabase
      .from('tasks')
      .update({
        status: 'done',
        completed_at: optimisticCompletedAt,
        last_completed_date: today,
      })
      .eq('id', task.id)
      .eq('user_id', USER_ID)

    if (error) throw error
  } else {
    const { error: completionError } = await supabase
      .from('task_completions')
      .insert({
        task_id: task.id,
        user_id: USER_ID,
        completed_on: today,
        idempotency_key: idempotencyKey,
      })

    if (completionError) throw completionError

    const { error: taskError } = await supabase
      .from('tasks')
      .update({
        completed_at: optimisticCompletedAt,
        last_completed_date: today,
      })
      .eq('id', task.id)
      .eq('user_id', USER_ID)

    if (taskError) throw taskError
  }

  const taskXP = task.xp_reward
  const previousXP = statsRow.total_xp ?? 0
  const previousLevel = statsRow.level ?? 0
  const previousStreak = statsRow.streak ?? 0
  const lastCompletedDate = statsRow.last_completed_date ?? null

  let nextStreak = 1
  if (lastCompletedDate === today) {
    nextStreak = previousStreak
  } else {
    const yesterday = new Date(`${today}T00:00:00`)
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayKey = yesterday.toISOString().split('T')[0]
    nextStreak = lastCompletedDate === yesterdayKey ? previousStreak + 1 : 1
  }

  const nextXP = previousXP + taskXP
  const nextLevel = calcLevel(nextXP)

  const { error: userStatsUpdateError } = await supabase
    .from('user_stats')
    .update({
      total_xp: nextXP,
      level: nextLevel,
      streak: nextStreak,
      last_completed_date: today,
    })
    .eq('user_id', USER_ID)

  if (userStatsUpdateError) throw userStatsUpdateError

  return {
    task_id: task.id,
    task_xp: taskXP,
    bonus_xp: 0,
    bonus_awarded: false,
    total_xp: nextXP,
    level: nextLevel,
    streak: nextStreak,
    total_tasks_today: 0,
    completed_tasks_today: 0,
  } as TaskCompletionResult
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskCompletions, setTaskCompletions] = useState<TaskCompletion[]>([])
  const [loading, setLoading] = useState(true)

  const fetchTaskCompletions = useCallback(async () => {
    const { data, error } = await supabase
      .from('task_completions')
      .select('*')
      .eq('user_id', USER_ID)
      .order('completed_on', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Failed to fetch task completions:', error)
      return
    }

    setTaskCompletions(data ?? [])
  }, [])

  const fetchTasks = useCallback(async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', USER_ID)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Failed to fetch tasks:', error)
    } else {
      setTasks(data ?? [])
    }

    setLoading(false)
  }, [])

  const refetch = useCallback(async () => {
    await Promise.all([fetchTasks(), fetchTaskCompletions()])
  }, [fetchTaskCompletions, fetchTasks])

  useEffect(() => {
    refetch()

    const tasksChannel = supabase
      .channel('tasks_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${USER_ID}` },
        () => fetchTasks()
      )
      .subscribe()

    const completionsChannel = supabase
      .channel('task_completions_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'task_completions', filter: `user_id=eq.${USER_ID}` },
        () => fetchTaskCompletions()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(tasksChannel)
      supabase.removeChannel(completionsChannel)
    }
  }, [fetchTaskCompletions, fetchTasks, refetch])

  const addTask = useCallback(async (
    task: Omit<Task, 'id' | 'user_id' | 'created_at' | 'sort_order'>
  ): Promise<Task | null> => {
    const maxOrder = tasks.length > 0 ? Math.max(...tasks.map(existing => existing.sort_order)) : -1
    const newTask = toTaskRecord({
      ...task,
      user_id: USER_ID,
      sort_order: maxOrder + 1,
      xp_reward: task.difficulty,
      recurrence_type: task.recurrence_type ?? 'none',
      weekly_target: task.recurrence_type === 'weekly' ? task.weekly_target ?? 1 : null,
      planned_for: task.planned_for ?? null,
      last_completed_date: task.last_completed_date ?? null,
    })

    const { data, error } = await supabase
      .from('tasks')
      .insert(newTask)
      .select()
      .single()

    if (error) {
      console.error('Failed to add task:', error)
      return null
    }

    setTasks(prev => prev.some(existing => existing.id === data.id) ? prev : [...prev, data])
    return data
  }, [tasks])

  const updateTask = useCallback(async (id: string, updates: Partial<Task>): Promise<boolean> => {
    setTasks(prev => prev.map(task => task.id === id ? { ...task, ...updates } : task))

    const persistedUpdates = toTaskRecord(updates)

    const { error } = await supabase
      .from('tasks')
      .update(persistedUpdates)
      .eq('id', id)
      .eq('user_id', USER_ID)

    if (error) {
      console.error('Failed to update task:', error)
      fetchTasks()
      return false
    }

    return true
  }, [fetchTasks])

  const deleteTask = useCallback(async (id: string): Promise<boolean> => {
    setTasks(prev => prev.filter(task => task.id !== id))
    setTaskCompletions(prev => prev.filter(completion => completion.task_id !== id))

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', USER_ID)

    if (error) {
      console.error('Failed to delete task:', error)
      refetch()
      return false
    }

    return true
  }, [refetch])

  const completeTask = useCallback(async (task: Task): Promise<TaskCompletionResult | null> => {
    const today = getTodayKey()
    const idempotencyKey = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${task.id}-${today}-${Date.now()}`

    const { data, error } = await supabase.rpc('complete_task_occurrence', {
      p_task_id: task.id,
      p_user_id: USER_ID,
      p_today: today,
      p_idempotency_key: idempotencyKey,
    })

    let result = data as TaskCompletionResult | null

    if (error || !data) {
      console.error('Failed to complete task via RPC, trying fallback:', error)
      try {
        result = await fallbackCompleteTask(task, idempotencyKey, today)
      } catch (fallbackError) {
        console.error('Failed to complete task:', fallbackError)
        refetch()
        return null
      }
    }

    if (!result) {
      refetch()
      return null
    }

    const optimisticCompletedAt = new Date().toISOString()
    setTasks(prev => prev.map(current => {
      if (current.id !== task.id) return current

      if (current.recurrence_type === 'none') {
        return {
          ...current,
          status: 'done',
          completed_at: optimisticCompletedAt,
          last_completed_date: today,
        }
      }

      return {
        ...current,
        completed_at: optimisticCompletedAt,
        last_completed_date: today,
      }
    }))

    if (task.recurrence_type !== 'none' && result.task_xp > 0) {
      setTaskCompletions(prev => {
        if (prev.some(completion => completion.idempotency_key === idempotencyKey)) {
          return prev
        }

        return [
          {
            id: `optimistic-${idempotencyKey}`,
            task_id: task.id,
            user_id: USER_ID,
            completed_on: today,
            idempotency_key: idempotencyKey,
            created_at: optimisticCompletedAt,
          },
          ...prev,
        ]
      })
    }

    return result
  }, [refetch])

  const uncompleteTask = useCallback(async (task: Task): Promise<boolean> => {
    if (task.recurrence_type === 'none') {
      const ok = await updateTask(task.id, {
        status: 'todo',
        completed_at: null,
        last_completed_date: null,
      })
      return ok
    }

    const today = getTodayKey()
    const { weekStart, weekEnd } = getWeekWindow(today)
    const relevantCompletions = taskCompletions
      .filter(completion => {
        if (completion.task_id !== task.id) return false
        if (task.recurrence_type === 'daily') {
          return completion.completed_on === today
        }
        return completion.completed_on >= weekStart && completion.completed_on < weekEnd
      })
      .sort((a, b) => `${b.completed_on}${b.created_at}`.localeCompare(`${a.completed_on}${a.created_at}`))

    const latestCompletion = relevantCompletions[0]
    if (!latestCompletion) return false

    setTaskCompletions(prev => prev.filter(completion => completion.id !== latestCompletion.id))

    const { error: deleteError } = await supabase
      .from('task_completions')
      .delete()
      .eq('id', latestCompletion.id)
      .eq('user_id', USER_ID)

    if (deleteError) {
      console.error('Failed to undo recurring completion:', deleteError)
      fetchTaskCompletions()
      return false
    }

    const remainingTaskCompletions = taskCompletions
      .filter(completion => completion.task_id === task.id && completion.id !== latestCompletion.id)
      .sort((a, b) => `${b.completed_on}${b.created_at}`.localeCompare(`${a.completed_on}${a.created_at}`))

    const latestRemaining = remainingTaskCompletions[0]
    const taskUpdates: Partial<Task> = {
      completed_at: null,
      last_completed_date: latestRemaining?.completed_on ?? null,
    }

    const { error: taskError } = await supabase
      .from('tasks')
      .update(taskUpdates)
      .eq('id', task.id)
      .eq('user_id', USER_ID)

    if (taskError) {
      console.error('Failed to refresh recurring task after undo:', taskError)
      fetchTasks()
      return false
    }

    setTasks(prev => prev.map(current => (
      current.id === task.id
        ? {
            ...current,
            completed_at: null,
            last_completed_date: latestRemaining?.completed_on ?? null,
          }
        : current
    )))

    return true
  }, [fetchTaskCompletions, fetchTasks, taskCompletions, updateTask])

  const reorderTasks = useCallback(async (reordered: Task[]) => {
    setTasks(reordered)

    for (let index = 0; index < reordered.length; index += 1) {
      const task = reordered[index]
      await supabase
        .from('tasks')
        .update({ sort_order: index })
        .eq('id', task.id)
        .eq('user_id', USER_ID)
    }
  }, [])

  const changeStatus = useCallback(async (id: string, status: TaskStatus): Promise<boolean> => {
    const currentTask = tasks.find(task => task.id === id)
    if (!currentTask) return false

    const updates: Partial<Task> = { status }
    if (status === 'done') {
      updates.completed_at = new Date().toISOString()
      updates.last_completed_date = getTodayKey()
    } else {
      updates.completed_at = null
      if (currentTask.recurrence_type === 'none') {
        updates.last_completed_date = null
      }
    }

    return updateTask(id, updates)
  }, [tasks, updateTask])

  const today = getTodayKey()
  const { weekStart, weekEnd } = getWeekWindow(today)

  const weekCounts = useMemo(() => {
    const map = new Map<string, number>()

    for (const completion of taskCompletions) {
      if (completion.completed_on < weekStart || completion.completed_on >= weekEnd) continue
      map.set(completion.task_id, (map.get(completion.task_id) ?? 0) + 1)
    }

    return map
  }, [taskCompletions, weekEnd, weekStart])

  const derivedTasks = useMemo(
    () => tasks.map(task => deriveTaskState(task, today, weekCounts)),
    [tasks, today, weekCounts]
  )

  const importantTodayTasks = derivedTasks.filter(task =>
    task.recurrence_type === 'none' &&
    task.status !== 'done' &&
    isDueToday(task, today)
  )

  const dailyTasks = derivedTasks.filter(task =>
    task.recurrence_type === 'daily' &&
    !task.is_complete_for_period
  )

  const weeklyTasks = derivedTasks.filter(task =>
    task.recurrence_type === 'weekly' &&
    !task.is_complete_for_period
  )

  const activeTasks = derivedTasks.filter(task => {
    if (task.recurrence_type === 'none') return task.status !== 'done'
    return !task.is_complete_for_period
  })

  const doneTasks = derivedTasks.filter(task => {
    if (task.recurrence_type === 'none') return task.status === 'done'
    return Boolean(task.is_complete_for_period)
  })

  const allTimeCompletedCount =
    derivedTasks.filter(task => task.recurrence_type === 'none' && task.status === 'done').length +
    taskCompletions.length

  return {
    tasks: derivedTasks,
    rawTasks: tasks,
    taskCompletions,
    importantTodayTasks,
    dailyTasks,
    weeklyTasks,
    activeTasks,
    doneTasks,
    allTimeCompletedCount,
    loading,
    addTask,
    updateTask,
    deleteTask,
    completeTask,
    uncompleteTask,
    reorderTasks,
    changeStatus,
    refetch,
  }
}
