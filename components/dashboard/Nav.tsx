'use client'

import { clsx } from 'clsx'

export type Tab = 'schedule' | 'monthly' | 'quests' | 'achievements' | 'rewards' | 'focus'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'schedule', label: 'Schedule', icon: '📅' },
  { id: 'monthly', label: 'Monthly', icon: '📆' },
  { id: 'quests', label: 'Quests', icon: '⚔️' },
  { id: 'achievements', label: 'Trophies', icon: '🏆' },
  { id: 'rewards', label: 'Rewards', icon: '🎁' },
  { id: 'focus', label: 'Focus', icon: '🎯' },
]

const MOBILE_TABS: Tab[] = ['schedule', 'monthly', 'quests', 'achievements', 'focus']

interface NavProps {
  active: Tab
  onChange: (tab: Tab) => void
  unlockedAchievements?: number
  totalAchievements?: number
}

export function BottomNav({ active, onChange, unlockedAchievements = 0 }: NavProps) {
  const mobileTabs = TABS.filter(t => MOBILE_TABS.includes(t.id))
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 sm:hidden bg-bg-card/95 backdrop-blur-xl border-t border-bg-border safe-area-inset-bottom">
      <div className="flex">
        {mobileTabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={clsx(
              'flex-1 flex flex-col items-center gap-0.5 py-3 transition-all',
              active === tab.id ? 'text-xp-400' : 'text-slate-600'
            )}
          >
            <span className="text-xl leading-none relative">
              {tab.icon}
              {tab.id === 'achievements' && unlockedAchievements > 0 && (
                <span className="absolute -top-1 -right-2 w-4 h-4 flex items-center justify-center bg-achieve-500 text-white text-[9px] font-bold rounded-full">
                  {unlockedAchievements}
                </span>
              )}
            </span>
            <span className="text-[10px] font-semibold font-display">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

export function Sidebar({ active, onChange, unlockedAchievements = 0 }: NavProps) {
  return (
    <aside className="hidden sm:flex flex-col w-56 bg-bg-surface border-r border-bg-border p-4 gap-1 flex-shrink-0">
      <div className="mb-4">
        <h1 className="font-display font-black text-xl text-white">Quest<span className="text-xp-400">Log</span></h1>
        <p className="text-xs text-slate-500">Your adventure awaits</p>
      </div>

      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-3 mb-1 mt-1">Schedule</p>
      {TABS.filter(t => t.id === 'schedule' || t.id === 'monthly').map(tab => (
        <SidebarBtn key={tab.id} tab={tab} active={active} onChange={onChange} />
      ))}

      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-3 mb-1 mt-3">Gamification</p>
      {TABS.filter(t => !['schedule', 'monthly'].includes(t.id)).map(tab => (
        <SidebarBtn
          key={tab.id} tab={tab} active={active} onChange={onChange}
          badge={tab.id === 'achievements' && unlockedAchievements > 0 ? unlockedAchievements : undefined}
        />
      ))}
    </aside>
  )
}

function SidebarBtn({
  tab, active, onChange, badge,
}: { tab: { id: Tab; label: string; icon: string }; active: Tab; onChange: (t: Tab) => void; badge?: number }) {
  return (
    <button
      onClick={() => onChange(tab.id)}
      className={clsx(
        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-display font-semibold transition-all',
        active === tab.id
          ? 'bg-xp-400/10 text-xp-400 border border-xp-400/20'
          : 'text-slate-400 hover:text-white hover:bg-bg-elevated'
      )}
    >
      <span className="text-lg">{tab.icon}</span>
      <span className="flex-1 text-left">{tab.label}</span>
      {badge !== undefined && (
        <span className="w-5 h-5 flex items-center justify-center bg-achieve-500 text-white text-[10px] font-bold rounded-full">
          {badge}
        </span>
      )}
    </button>
  )
}