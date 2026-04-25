export type TaskStatus = 'todo' | 'in-progress' | 'done'
export type TaskRecurrenceType = 'none' | 'daily' | 'weekly'

export interface Task {
  id: string
  user_id: string
  title: string
  description?: string
  difficulty: number // 1-10
  xp_reward: number  // = difficulty
  deadline?: string
  status: TaskStatus
  recurrence_type: TaskRecurrenceType
  weekly_target?: number | null
  planned_for?: string | null
  sort_order: number
  created_at: string
  completed_at?: string | null
  last_completed_date?: string | null
  current_period_completions?: number
  current_period_target?: number
  is_complete_for_period?: boolean
  is_important_today?: boolean
}

export interface UserStats {
  id: string
  user_id: string
  total_xp: number
  level: number
  streak: number
  last_completed_date?: string
  last_daily_bonus_date?: string | null
  created_at: string
}

export interface TaskCompletion {
  id: string
  task_id: string
  user_id: string
  completed_on: string
  idempotency_key?: string | null
  created_at: string
}

export type AchievementCondition =
  | 'xp_reached'
  | 'tasks_completed'
  | 'streak_days'
  | 'level_reached'
  | 'habit_week_perfect'
  | 'habit_streak'

export interface Habit {
  id: string
  user_id: string
  title: string
  description?: string
  color: string
  icon: string
  xp_reward: number
  sort_order: number
  is_active: boolean
  skip_on_office_day: boolean   // if true, waived automatically on office days
  created_at: string
}

export interface HabitCompletion {
  id: string
  habit_id: string
  user_id: string
  completed_on: string   // 'YYYY-MM-DD'
  created_at: string
}

export interface OfficeDay {
  id: string
  user_id: string
  date: string           // 'YYYY-MM-DD'
  created_at: string
}

export interface Achievement {
  id: string
  user_id: string
  name: string
  description: string
  condition_type: AchievementCondition
  condition_value: number
  reward_text: string
  unlocked: boolean
  unlocked_at?: string
  icon: string
}

export interface Reward {
  id: string
  user_id: string
  name: string
  xp_cost: number
  description?: string
  created_at: string
}

export interface ToastMessage {
  id: string
  type: 'success' | 'info' | 'warning' | 'levelup' | 'achievement'
  title: string
  message?: string
  duration?: number
}

export interface DailyProgress {
  date: string
  xp_earned: number
  tasks_completed: number
}

export interface TaskCompletionResult {
  task_id: string
  task_xp: number
  bonus_xp: number
  bonus_awarded: boolean
  total_xp: number
  level: number
  streak: number
  total_tasks_today: number
  completed_tasks_today: number
  weekly_completions?: number
}