/**
 * Level formula: level = floor(sqrt(totalXP / 10))
 * This means:
 *   Level 0: 0 XP
 *   Level 1: 10 XP
 *   Level 2: 40 XP
 *   Level 3: 90 XP
 *   Level 4: 160 XP
 *   etc.
 */

export const calcLevel = (totalXP: number): number =>
  Math.floor(Math.sqrt(totalXP / 10))

/** Total XP needed to *start* a given level */
export const xpForLevel = (level: number): number =>
  Math.pow(level, 2) * 10

/** XP progress percentage within the current level (0–100) */
export const levelProgress = (totalXP: number): number => {
  const level = calcLevel(totalXP)
  const currentLevelXP = xpForLevel(level)
  const nextLevelXP = xpForLevel(level + 1)
  const range = nextLevelXP - currentLevelXP
  return Math.min(100, ((totalXP - currentLevelXP) / range) * 100)
}

/** XP remaining to next level */
export const xpToNextLevel = (totalXP: number): number => {
  const level = calcLevel(totalXP)
  return xpForLevel(level + 1) - totalXP
}

/** Level title/rank names */
export const getLevelTitle = (level: number): string => {
  const titles = [
    'Novice', 'Apprentice', 'Journeyman', 'Adventurer',
    'Warrior', 'Champion', 'Hero', 'Legend',
    'Mythic', 'Immortal', 'Ascendant', 'Godlike',
  ]
  return titles[Math.min(level, titles.length - 1)]
}

/** Difficulty label */
export const difficultyLabel = (d: number): string => {
  if (d <= 2) return 'Trivial'
  if (d <= 4) return 'Easy'
  if (d <= 6) return 'Medium'
  if (d <= 8) return 'Hard'
  return 'Legendary'
}

/** Difficulty color class */
export const difficultyColor = (d: number): string => {
  if (d <= 2) return 'text-slate-400'
  if (d <= 4) return 'text-done-400'
  if (d <= 6) return 'text-xp-400'
  if (d <= 8) return 'text-streak-400'
  return 'text-achieve-400'
}

export const difficultyBg = (d: number): string => {
  if (d <= 2) return 'bg-slate-700/40'
  if (d <= 4) return 'bg-done-500/20'
  if (d <= 6) return 'bg-xp-500/20'
  if (d <= 8) return 'bg-streak-500/20'
  return 'bg-achieve-500/20'
}

/** Format deadline relative to now */
export const formatDeadline = (deadline: string): { label: string; urgent: boolean } => {
  const now = new Date()
  const due = new Date(deadline)
  const diff = due.getTime() - now.getTime()
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24))

  if (diff < 0) return { label: 'Overdue', urgent: true }
  if (days === 0) return { label: 'Due today', urgent: true }
  if (days === 1) return { label: 'Due tomorrow', urgent: true }
  if (days <= 3) return { label: `${days}d left`, urgent: true }
  return { label: `${days}d left`, urgent: false }
}

/** Default achievements config */
export const DEFAULT_ACHIEVEMENTS = [
  {
    name: 'First Quest',
    description: 'Complete your very first task',
    condition_type: 'tasks_completed' as const,
    condition_value: 1,
    reward_text: 'Bonus 5 XP · Unlocks task streak tracking',
    icon: '⚔️',
  },
  {
    name: 'Initiate',
    description: 'Reach Level 1',
    condition_type: 'level_reached' as const,
    condition_value: 1,
    reward_text: 'Title: "Apprentice" · Profile border',
    icon: '🌟',
  },
  {
    name: 'Centurion',
    description: 'Earn 100 total XP',
    condition_type: 'xp_reached' as const,
    condition_value: 100,
    reward_text: 'Bonus 10 XP · Gold accent color',
    icon: '🏆',
  },
  {
    name: 'On Fire',
    description: 'Maintain a 3-day completion streak',
    condition_type: 'streak_days' as const,
    condition_value: 3,
    reward_text: 'Bonus 15 XP · Flame badge',
    icon: '🔥',
  },
  {
    name: 'Task Master',
    description: 'Complete 10 tasks',
    condition_type: 'tasks_completed' as const,
    condition_value: 10,
    reward_text: 'Bonus 20 XP · Silver badge',
    icon: '🗡️',
  },
  {
    name: 'Veteran',
    description: 'Reach Level 3',
    condition_type: 'level_reached' as const,
    condition_value: 3,
    reward_text: 'Title: "Warrior" · Purple glow effect',
    icon: '🛡️',
  },
  {
    name: 'Thousand XP',
    description: 'Earn 1000 total XP',
    condition_type: 'xp_reached' as const,
    condition_value: 1000,
    reward_text: 'Bonus 100 XP · Diamond badge',
    icon: '💎',
  },
  {
    name: 'Unstoppable',
    description: 'Reach a 7-day streak',
    condition_type: 'streak_days' as const,
    condition_value: 7,
    reward_text: 'Bonus 50 XP · Weekly warrior title',
    icon: '⚡',
  },
]
