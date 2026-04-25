'use client'

import { useCallback, useMemo, useState } from 'react'
import { XPBar } from '@/components/dashboard/XPBar'
import { DailyProgressBar } from '@/components/dashboard/DailyProgressBar'
import { StatsCards } from '@/components/dashboard/StatsCards'
import { TaskList } from '@/components/tasks/TaskList'
import { TaskForm } from '@/components/tasks/TaskForm'
import { AchievementsPanel } from '@/components/gamification/AchievementsPanel'
import { RewardsPanel } from '@/components/gamification/RewardsPanel'
import { PomodoroTimer } from '@/components/gamification/PomodoroTimer'
import { WeeklyHeatmap } from '@/components/gamification/WeeklyHeatmap'
import { TodaysQuests } from '@/components/dashboard/TodaysQuests'
import { LevelUpModal } from '@/components/gamification/LevelUpModal'
import { BottomNav, Sidebar, Tab } from '@/components/dashboard/Nav'
import { WeeklyGrid } from '@/components/schedule/WeeklyGrid'
import { WeeklyStatsCards } from '@/components/schedule/WeeklyStatsCards'
import { WeeklyCompletionChart } from '@/components/schedule/WeeklyCompletionChart'
import { WeeklyProgressBar } from '@/components/schedule/WeeklyProgressBar'
import { MonthlyView } from '@/components/schedule/MonthlyView'
import { HabitForm } from '@/components/schedule/HabitForm'
import { Button } from '@/components/ui/Button'
import { useTasks } from '@/hooks/useTasks'
import { useUserStats } from '@/hooks/useUserStats'
import { useAchievements } from '@/hooks/useAchievements'
import { useRewards } from '@/hooks/useRewards'
import { useHabits, currentWeekDates, weekDatesForOffset } from '@/hooks/useHabits'
import { useToast } from '@/hooks/useToast'
import { useConfetti } from '@/hooks/useConfetti'
import type { Habit, Reward, Task } from '@/types'

function getTodayKey() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('schedule')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [levelUpLevel, setLevelUpLevel] = useState<number | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [processingTaskIds, setProcessingTaskIds] = useState<string[]>([])
  const [togglingHabitKey, setTogglingHabitKey] = useState<string | null>(null)
  const [togglingOfficeDay, setTogglingOfficeDay] = useState<string | null>(null)

  // ── Hooks ────────────────────────────────────────────────────
  const {
    tasks, taskCompletions,
    importantTodayTasks, dailyTasks, weeklyTasks,
    activeTasks, doneTasks, allTimeCompletedCount,
    loading: tasksLoading,
    addTask, updateTask, deleteTask,
    completeTask, uncompleteTask,
    reorderTasks, changeStatus,
  } = useTasks()

  const { stats, loading: statsLoading, awardXP, deductXP, applyTaskCompletion } = useUserStats()
  const { achievements, unlockedCount, checkAchievements } = useAchievements()
  const { rewards, addReward, deleteReward } = useRewards()
  const {
    habits, completions, officeDays, loading: habitsLoading,
    isCompleted, isOfficeDay, isWaived, habitStreak,
    todayRequiredHabits, todayCompletedCount, weekXP, bestHabitThisWeek,
    toggleHabit, toggleOfficeDay, addHabit, updateHabit, deleteHabit,
  } = useHabits()
  const { toast } = useToast()
  const { fire: fireConfetti } = useConfetti()

  // ── Helpers ───────────────────────────────────────────────────

  /** Build a Map<habitId, streak> for achievement checks */
  const habitStreaks = useMemo(() => {
    const map = new Map<string, number>()
    for (const habit of habits) map.set(habit.id, habitStreak(habit.id))
    return map
  }, [habits, habitStreak])

  /** Count fully completed past weeks (all habits done every day Mon–Sun) */
  const perfectWeeksCount = useMemo(() => {
    if (habits.length === 0) return 0
    let count = 0
    // Check last 12 past complete weeks (not the current one)
    for (let w = -1; w >= -12; w--) {
      const dates = weekDatesForOffset(w)
      const today = getTodayKey()
      // Only count weeks that are fully in the past
      if (dates[6] >= today) continue
      const allDone = habits.every(h => dates.every(d => isCompleted(h.id, d)))
      if (allDone) count++
    }
    return count
  }, [habits, isCompleted])

  const fireAchievements = useCallback(async (updatedStats: typeof stats) => {
    const newAchievements = await checkAchievements(updatedStats, {
      habitStreaks,
      perfectWeeksCount,
    })
    for (const a of newAchievements) {
      fireConfetti({ type: 'achievement' })
      toast({
        type: 'achievement',
        title: `Achievement Unlocked: ${a.name} ${a.icon}`,
        message: a.reward_text,
        duration: 6000,
      })
    }
    return newAchievements
  }, [checkAchievements, fireConfetti, habitStreaks, perfectWeeksCount, toast])

  // ── Habit toggle ──────────────────────────────────────────────
  const handleToggleHabit = useCallback(async (habitId: string, date: string) => {
    const key = `${habitId}|${date}`
    if (togglingHabitKey === key) return
    setTogglingHabitKey(key)

    try {
      const result = await toggleHabit(habitId, date, awardXP)
      const habit = habits.find(h => h.id === habitId)

      if (result === 'checked' && habit) {
        const today = getTodayKey()
        if (date === today) {
          fireConfetti({ type: 'task' })
          toast({ type: 'success', title: `${habit.icon} ${habit.title} done! +${habit.xp_reward} XP` })

          const updatedStats = { ...stats, total_xp: stats.total_xp + habit.xp_reward }
          await fireAchievements(updatedStats)
        }
      } else if (result === 'unchecked' && habit) {
        toast({ type: 'info', title: `${habit.icon} ${habit.title} unchecked` })
      }
    } finally {
      setTogglingHabitKey(null)
    }
  }, [togglingHabitKey, toggleHabit, awardXP, habits, fireConfetti, toast, stats, fireAchievements])

  // ── Task handlers ─────────────────────────────────────────────
  const handleCompleteTask = useCallback(async (task: Task) => {
    if (task.recurrence_type === 'none' && task.status === 'done') return
    if (task.recurrence_type !== 'none' && task.is_complete_for_period && task.recurrence_type !== 'weekly') return
    if (processingTaskIds.includes(task.id)) return

    setProcessingTaskIds(prev => [...prev, task.id])
    try {
      const today = getTodayKey()
      const result = await completeTask(task)
      if (!result || result.task_xp === 0) return

      const previousLevel = stats.level
      applyTaskCompletion(result, today)

      if (result.level > previousLevel) {
        fireConfetti({ type: 'levelup' })
        setLevelUpLevel(result.level)
        toast({ type: 'levelup', title: `Level Up! → Level ${result.level}`, message: `You reached level ${result.level}!` })
      } else {
        fireConfetti({ type: 'task' })
        toast({ type: 'success', title: `Quest Complete! +${result.task_xp} XP`, message: task.title })
      }

      if (result.streak > 1 && result.streak > stats.streak) {
        toast({ type: 'info', title: `${result.streak}-day streak!`, message: 'Keep the momentum going' })
      }

      if (result.bonus_awarded && result.bonus_xp > 0) {
        fireConfetti({ type: 'achievement' })
        toast({
          type: 'achievement',
          title: `80% Daily Bonus! +${result.bonus_xp} XP`,
          message: `${result.completed_tasks_today}/${result.total_tasks_today} quests completed today`,
          duration: 6000,
        })
      }

      const updatedStats = {
        ...stats,
        total_xp: result.total_xp,
        level: result.level,
        streak: result.streak,
        last_completed_date: today,
        last_daily_bonus_date: result.bonus_awarded ? today : stats.last_daily_bonus_date,
      }
      await fireAchievements(updatedStats)
    } finally {
      setProcessingTaskIds(prev => prev.filter(id => id !== task.id))
    }
  }, [applyTaskCompletion, completeTask, fireAchievements, fireConfetti, processingTaskIds, stats, toast])

  const handleUndoTask = useCallback(async (task: Task) => {
    if (processingTaskIds.includes(task.id)) return
    setProcessingTaskIds(prev => [...prev, task.id])
    try {
      const ok = await uncompleteTask(task)
      if (!ok) { toast({ type: 'warning', title: 'Could not undo quest' }); return }
      const deducted = await deductXP(task.xp_reward)
      toast({
        type: 'info',
        title: 'Quest reopened',
        message: deducted ? `-${task.xp_reward} XP` : 'XP kept (may already be spent)',
      })
    } finally {
      setProcessingTaskIds(prev => prev.filter(id => id !== task.id))
    }
  }, [deductXP, processingTaskIds, toast, uncompleteTask])

  const handleAddTask = async (data: Omit<Task, 'id' | 'user_id' | 'created_at' | 'sort_order'>) => {
    const task = await addTask(data)
    if (task) toast({ type: 'success', title: 'Quest added!', message: task.title })
  }

  const handleUpdateTask = async (data: Omit<Task, 'id' | 'user_id' | 'created_at' | 'sort_order'>) => {
    if (!editingTask) return
    await updateTask(editingTask.id, { ...data, xp_reward: data.difficulty })
    toast({ type: 'info', title: 'Quest updated' })
  }

  const handleDeleteTask = async (task: Task) => {
    if (!confirm(`Delete "${task.title}"?`)) return
    await deleteTask(task.id)
    toast({ type: 'warning', title: 'Quest removed' })
  }

  // ── Office day toggle ─────────────────────────────────────────
  const handleToggleOfficeDay = useCallback(async (date: string) => {
    if (togglingOfficeDay === date) return
    setTogglingOfficeDay(date)
    try {
      const isNowOffice = await toggleOfficeDay(date)
      const waivedHabits = habits.filter(h => h.skip_on_office_day)
      if (isNowOffice) {
        toast({
          type: 'info',
          title: `🏢 Office day marked`,
          message: waivedHabits.length > 0
            ? `${waivedHabits.length} habit${waivedHabits.length > 1 ? 's' : ''} waived for this day`
            : 'No habits are set to skip on office days',
        })
      } else {
        toast({ type: 'info', title: `🏠 Office day removed` })
      }
    } finally {
      setTogglingOfficeDay(null)
    }
  }, [togglingOfficeDay, toggleOfficeDay, habits, toast])

  // ── Habit handlers ────────────────────────────────────────────
  const handleAddHabit = async (data: Pick<Habit, 'title' | 'description' | 'color' | 'icon' | 'xp_reward' | 'skip_on_office_day'>) => {
    const habit = await addHabit(data)
    if (habit) toast({ type: 'success', title: `${habit.icon} ${habit.title} added!` })
  }

  const handleUpdateHabit = async (data: Pick<Habit, 'title' | 'description' | 'color' | 'icon' | 'xp_reward' | 'skip_on_office_day'>) => {
    if (!editingHabit) return
    await updateHabit(editingHabit.id, data)
    toast({ type: 'info', title: 'Habit updated' })
  }

  const handleDeleteHabit = async (habit: Habit) => {
    if (!confirm(`Delete "${habit.title}"?`)) return
    await deleteHabit(habit.id)
    toast({ type: 'warning', title: `${habit.icon} ${habit.title} removed` })
  }

  // ── Rewards / Pomodoro ────────────────────────────────────────
  const handleRedeemReward = async (reward: Reward) => {
    const ok = await deductXP(reward.xp_cost)
    if (!ok) {
      toast({ type: 'warning', title: 'Not enough XP!', message: `You need ${reward.xp_cost} XP` })
      return
    }
    fireConfetti({ type: 'task' })
    toast({ type: 'success', title: `Reward redeemed: ${reward.name}`, message: `-${reward.xp_cost} XP` })
  }

  const handlePomodoroComplete = async (minutes: number) => {
    await awardXP(minutes)
    fireConfetti({ type: 'task' })
    toast({ type: 'success', title: `Focus session complete! +${minutes} XP`, message: `${minutes} minutes of deep work` })
  }

  // ── Derived ───────────────────────────────────────────────────
  const loading = tasksLoading || statsLoading || habitsLoading
  const todayKey = getTodayKey()

  const todaysRequiredTotal = importantTodayTasks.length + dailyTasks.length + doneTasks.filter(task => {
    if (task.recurrence_type === 'daily') return true
    if (task.recurrence_type !== 'none') return false
    const deadlineDate = task.deadline?.split('T')[0]
    return task.planned_for === todayKey || (deadlineDate ? deadlineDate <= todayKey : false)
  }).length

  const todaysCompletedCount = doneTasks.filter(task => {
    if (task.recurrence_type === 'daily') return task.last_completed_date === todayKey
    if (task.recurrence_type !== 'none') return false
    if (task.last_completed_date !== todayKey) return false
    const deadlineDate = task.deadline?.split('T')[0]
    return task.planned_for === todayKey || (deadlineDate ? deadlineDate <= todayKey : false)
  }).length

  const isScheduleTab = activeTab === 'schedule' || activeTab === 'monthly'

  return (
    <div className="min-h-screen bg-bg-deep text-white flex flex-col sm:flex-row">
      <Sidebar active={activeTab} onChange={setActiveTab} unlockedAchievements={unlockedCount} totalAchievements={achievements.length} />

      <main className="flex-1 flex flex-col min-h-screen pb-20 sm:pb-0 overflow-x-hidden">
        {/* Top bar */}
        <div className="sticky top-0 z-20 bg-bg-deep/90 backdrop-blur-xl border-b border-bg-border px-4 sm:px-6 py-4">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="hidden sm:flex items-center justify-between">
              <div>
                <h1 className="font-display font-black text-2xl text-white">
                  Quest<span className="text-xp-400">Log</span>
                </h1>
                <p className="text-xs text-slate-500">
                  {isScheduleTab ? 'Track your weekly habits' : 'Plan the week, clear today, keep the streak alive'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:hidden">
              <div>
                <h1 className="font-display font-black text-xl text-white">
                  Quest<span className="text-xp-400">Log</span>
                </h1>
                <p className="text-xs text-slate-500">Level {stats.level} Adventurer</p>
              </div>
              {activeTab === 'schedule' ? (
                <Button size="sm" onClick={() => { setEditingHabit(null); setShowHabitForm(true) }}>
                  + Habit
                </Button>
              ) : (
                <Button size="sm" onClick={() => { setEditingTask(null); setShowTaskForm(true) }}>
                  New Quest
                </Button>
              )}
            </div>

            {!loading && <XPBar totalXP={stats.total_xp} />}
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 px-4 sm:px-6 py-6 max-w-4xl mx-auto w-full space-y-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 rounded-2xl bg-bg-card animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {/* ── SCHEDULE TAB ──────────────────────────── */}
              {activeTab === 'schedule' && (
                <div className="space-y-6">
                  <WeeklyStatsCards
                    habits={habits}
                    todayRequiredHabits={todayRequiredHabits}
                    weekXP={weekXP}
                    todayCompletedCount={todayCompletedCount}
                    bestHabitThisWeek={bestHabitThisWeek}
                  />

                  <WeeklyProgressBar
                    habits={habits}
                    isCompleted={isCompleted}
                    isWaived={isWaived}
                    isOfficeDay={isOfficeDay}
                  />

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h2 className="font-display font-bold text-white">This Week</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Hover a habit name to see its note · Click 🏢 to mark office days
                        </p>
                      </div>
                      <Button
                        size="sm"
                        className="hidden sm:flex"
                        onClick={() => { setEditingHabit(null); setShowHabitForm(true) }}
                      >
                        + Add Habit
                      </Button>
                    </div>

                    <WeeklyGrid
                      habits={habits}
                      isCompleted={isCompleted}
                      isWaived={isWaived}
                      isOfficeDay={isOfficeDay}
                      officeDaysThisWeek={officeDays.filter(o => {
                        const weekDates = currentWeekDates()
                        return weekDates.includes(o.date)
                      }).length}
                      togglingKey={togglingHabitKey}
                      togglingOfficeDay={togglingOfficeDay}
                      onToggle={handleToggleHabit}
                      onToggleOfficeDay={handleToggleOfficeDay}
                      onEdit={habit => { setEditingHabit(habit); setShowHabitForm(true) }}
                      onDelete={handleDeleteHabit}
                      habitStreak={habitStreak}
                    />
                  </div>

                  <WeeklyCompletionChart habits={habits} isCompleted={isCompleted} />
                </div>
              )}

              {/* ── MONTHLY TAB ───────────────────────────── */}
              {activeTab === 'monthly' && (
                <MonthlyView habits={habits} isCompleted={isCompleted} />
              )}

              {/* ── QUESTS TAB ────────────────────────────── */}
              {activeTab === 'quests' && (
                <div className="space-y-6">
                  <DailyProgressBar completed={todaysCompletedCount} total={todaysRequiredTotal} />
                  <StatsCards stats={stats} tasksCompleted={allTimeCompletedCount} />

                  <TodaysQuests
                    title="Important Today"
                    subtitle="Due today, overdue, or planned for today"
                    emptyTitle="Nothing urgent right now"
                    emptyMessage="Your important one-off work for today is under control."
                    tasks={importantTodayTasks}
                    onComplete={handleCompleteTask}
                    completingTaskIds={processingTaskIds}
                  />
                  <TodaysQuests
                    title="Daily Quests"
                    subtitle="Repeat every day"
                    emptyTitle="Daily quests cleared"
                    emptyMessage="Your recurring daily quests are complete for today."
                    tasks={dailyTasks}
                    onComplete={handleCompleteTask}
                    completingTaskIds={processingTaskIds}
                  />
                  <TodaysQuests
                    title="Weekly Quests"
                    subtitle="Progress builds across the week"
                    emptyTitle="Weekly targets on track"
                    emptyMessage="You have no weekly quests left to progress right now."
                    tasks={weeklyTasks}
                    onComplete={handleCompleteTask}
                    completingTaskIds={processingTaskIds}
                  />

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-display font-bold text-white">All Quests</h2>
                      <Button size="sm" className="hidden sm:flex" onClick={() => { setEditingTask(null); setShowTaskForm(true) }}>
                        ⚔️ New Quest
                      </Button>
                    </div>
                    <TaskList
                      tasks={activeTasks}
                      onComplete={handleCompleteTask}
                      onUndo={handleUndoTask}
                      onEdit={task => { setEditingTask(task); setShowTaskForm(true) }}
                      onDelete={handleDeleteTask}
                      onStatusChange={(task, status) => changeStatus(task.id, status)}
                      onReorder={reorderTasks}
                      completingTaskIds={processingTaskIds}
                    />
                  </div>

                  {doneTasks.length > 0 && (
                    <div>
                      <button
                        onClick={() => setShowDone(s => !s)}
                        className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-300 transition-colors mb-3"
                      >
                        <span className={`transition-transform ${showDone ? 'rotate-90' : ''}`}>▶</span>
                        Completed ({doneTasks.length})
                      </button>
                      {showDone && (
                        <div className="space-y-2 opacity-60">
                          {doneTasks.slice(0, 10).map(task => (
                            <div key={task.id} className="flex items-center gap-3 px-4 py-3 rounded-xl border border-bg-border bg-bg-surface">
                              <span className="text-done-400 text-lg">✓</span>
                              <p className="flex-1 font-display text-sm text-slate-400 line-through truncate">{task.title}</p>
                              <span className="font-mono text-xs text-slate-600">+{task.xp_reward}</span>
                              <button
                                onClick={() => void handleUndoTask(task)}
                                disabled={processingTaskIds.includes(task.id)}
                                className="ml-2 rounded-full border border-xp-400/20 bg-xp-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-xp-300 disabled:opacity-60"
                              >
                                {processingTaskIds.includes(task.id) ? 'Undoing…' : 'Undo'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="rounded-2xl border border-bg-border bg-bg-card p-4">
                    <WeeklyHeatmap tasks={tasks} taskCompletions={taskCompletions} />
                  </div>
                </div>
              )}

              {/* ── ACHIEVEMENTS TAB ──────────────────────── */}
              {activeTab === 'achievements' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display font-bold text-white">Achievements</h2>
                    <span className="text-xs text-achieve-400 font-mono">{unlockedCount}/{achievements.length}</span>
                  </div>
                  <AchievementsPanel achievements={achievements} />
                </div>
              )}

              {/* ── REWARDS TAB ───────────────────────────── */}
              {activeTab === 'rewards' && (
                <div>
                  <h2 className="font-display font-bold text-white mb-4">Rewards</h2>
                  <RewardsPanel
                    rewards={rewards}
                    stats={stats}
                    onRedeem={handleRedeemReward}
                    onAdd={async (data) => { await addReward(data); }}
                    onDelete={async (id) => { await deleteReward(id); }}
                  />
                </div>
              )}

              {/* ── FOCUS TAB ─────────────────────────────── */}
              {activeTab === 'focus' && (
                <div>
                  <h2 className="font-display font-bold text-white mb-4">Focus Mode</h2>
                  <div className="rounded-2xl border border-bg-border bg-bg-card p-6">
                    <p className="text-xs text-slate-500 text-center mb-4">
                      Complete a Pomodoro session to earn XP equal to the minutes worked
                    </p>
                    <PomodoroTimer onComplete={handlePomodoroComplete} />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <BottomNav active={activeTab} onChange={setActiveTab} unlockedAchievements={unlockedCount} totalAchievements={achievements.length} />

      {/* Floating action button */}
      <div className="fixed right-4 bottom-24 sm:bottom-6 z-30">
        {activeTab === 'schedule' ? (
          <Button onClick={() => { setEditingHabit(null); setShowHabitForm(true) }}>
            + Habit
          </Button>
        ) : activeTab === 'quests' ? (
          <Button onClick={() => { setEditingTask(null); setShowTaskForm(true) }}>
            ⚔️ New Quest
          </Button>
        ) : null}
      </div>

      {/* Modals */}
      <HabitForm
        open={showHabitForm}
        onClose={() => { setShowHabitForm(false); setEditingHabit(null) }}
        onSave={editingHabit ? handleUpdateHabit : handleAddHabit}
        initial={editingHabit}
      />
      <TaskForm
        open={showTaskForm}
        onClose={() => { setShowTaskForm(false); setEditingTask(null) }}
        onSave={editingTask ? handleUpdateTask : handleAddTask}
        initial={editingTask}
      />
      <LevelUpModal level={levelUpLevel} onClose={() => setLevelUpLevel(null)} />
    </div>
  )
}