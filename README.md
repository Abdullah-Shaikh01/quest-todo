# QuestLog - Gamified Todo App

A dark-theme RPG-inspired productivity app built with Next.js 14, Supabase, and Tailwind CSS.

---

## Features

- **Task Management** - Add, edit, delete, drag-to-reorder tasks with difficulty 1-10
- **XP & Leveling** - Earn XP on completion; level up with animated progress bar
- **Streak System** - Daily streaks if you hit 80% of daily XP potential
- **Achievements** - 8 config-driven achievements that auto-unlock
- **Rewards** - Create custom rewards and redeem them with XP
- **Focus Mode** - Pomodoro timer that awards XP on completion
- **Heatmap** - GitHub-style 12-week activity heatmap
- **Real-time sync** - All data syncs across devices via Supabase Realtime
- **Confetti** - Celebrations on task completion, level-up, and achievements
- **Toast Notifications** - Non-intrusive feedback for all actions

---

## Quick Start

### 1. Clone & Install

```bash
git clone <repo-url>
cd quest-todo
npm install
```

### 2. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project (free tier is plenty)
3. Wait for your project to spin up (~60 seconds)

### 3. Run the Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **New query**
3. Run these two SQL files in order in your Supabase SQL Editor:
  1. `supabase/schema.sql` — core tables (tasks, user_stats, achievements, rewards)
  2. `supabase/habits-schema.sql` — habits & weekly schedule extension (optional, but adds nice habit-tracking features)
4. Click **Run**

This creates all tables, seeds default achievements and rewards, and enables Realtime.

### 4. Get Your API Keys

In your Supabase project:
- Go to **Connect** or **Settings -> API Keys**
- Copy **Project URL** and your public client key
- Prefer the newer **publishable key**; the older **anon key** also works with this app

### 5. Set Up Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key-here
```

If your Supabase project only shows the legacy public key, you can use this instead:

```env
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 6. Run the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```text
quest-todo/
|-- app/
|   |-- layout.tsx          # Root layout, fonts, providers
|   |-- page.tsx            # Main app orchestrator
|   `-- globals.css         # Global styles & animations
|
|-- components/
|   |-- ui/
|   |   |-- Button.tsx      # Reusable button
|   |   |-- Modal.tsx       # Modal dialog
|   |   `-- Toast.tsx       # Toast notification display
|   |-- dashboard/
|   |   |-- XPBar.tsx       # Animated XP progress bar
|   |   |-- StatsCards.tsx  # Level/XP/Streak/Done cards
|   |   |-- TodaysQuests.tsx # Quick-complete today's tasks
|   |   `-- Nav.tsx         # Sidebar (desktop) + BottomNav (mobile)
|   |-- tasks/
|   |   |-- TaskCard.tsx    # Individual task row with actions
|   |   |-- TaskForm.tsx    # Add/edit task modal
|   |   `-- TaskList.tsx    # Drag-and-drop task list
|   `-- gamification/
|       |-- AchievementsPanel.tsx
|       |-- RewardsPanel.tsx
|       |-- PomodoroTimer.tsx
|       |-- WeeklyHeatmap.tsx
|       `-- LevelUpModal.tsx
|
|-- hooks/
|   |-- useToast.tsx        # Toast context + hook
|   |-- useUserStats.ts     # XP/level/streak with Supabase sync
|   |-- useTasks.ts         # Tasks CRUD + realtime
|   |-- useAchievements.ts  # Achievement checking + sync
|   |-- useRewards.ts       # Rewards CRUD
|   `-- useConfetti.ts      # Canvas confetti helper
|
|-- lib/
|   |-- supabase.ts         # Supabase client
|   `-- gamification.ts     # Level math, labels, defaults
|
|-- types/
|   `-- index.ts            # All TypeScript types
|
`-- supabase/
    `-- schema.sql          # Full database schema + seeds
```

---

## Gamification Rules

| Mechanic | Formula |
|---|---|
| XP per task | = difficulty (1-10) |
| Level | `floor(sqrt(totalXP / 10))` |
| Streak increment | Complete >=80% of daily potential XP |
| Pomodoro XP | 1 XP per minute |

---

## Deploy to Vercel

```bash
npm i -g vercel
vercel --prod
```

Add your env vars in the Vercel dashboard under **Settings -> Environment Variables**.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Database | Supabase (PostgreSQL + Realtime) |
| Drag & Drop | @hello-pangea/dnd |
| Fonts | Outfit + JetBrains Mono |
| Confetti | canvas-confetti |
| Date utils | date-fns |
