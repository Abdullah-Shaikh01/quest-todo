-- ============================================================
-- QuestLog – Habits & Weekly Schedule Extension
-- Run this in Supabase SQL Editor AFTER the main schema.sql
-- ============================================================

-- ─── habits ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS habits (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          TEXT NOT NULL DEFAULT 'default',
  title            TEXT NOT NULL,
  description      TEXT,
  color            TEXT NOT NULL DEFAULT '#1D9E75',
  icon             TEXT NOT NULL DEFAULT '⭐',
  xp_reward        INTEGER NOT NULL DEFAULT 5 CHECK (xp_reward BETWEEN 1 AND 20),
  sort_order       INTEGER NOT NULL DEFAULT 0,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  skip_on_office_day BOOLEAN NOT NULL DEFAULT FALSE,  -- waived automatically on office days
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS habits_user_id_idx ON habits (user_id);

-- Seed a few example habits for the default user
INSERT INTO habits (user_id, title, icon, color, xp_reward, sort_order, skip_on_office_day)
VALUES
  ('default', 'Morning Run',  '🏃', '#1D9E75', 5,  0, FALSE),
  ('default', 'Study 1hr',    '📚', '#378ADD', 8,  1, FALSE),
  ('default', 'Reading',      '📖', '#D85A30', 3,  2, FALSE),
  ('default', 'Gym',          '💪', '#7F77DD', 10, 3, FALSE),
  ('default', 'Meditate',     '🧘', '#BA7517', 4,  4, FALSE),
  ('default', 'Cook Dinner',  '🍳', '#D4537E', 3,  5, TRUE)   -- home-only habit
ON CONFLICT DO NOTHING;

-- ─── habit_completions ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS habit_completions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id     UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL DEFAULT 'default',
  completed_on DATE NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (habit_id, completed_on)          -- one completion per habit per day
);

CREATE INDEX IF NOT EXISTS habit_completions_habit_id_idx     ON habit_completions (habit_id);
CREATE INDEX IF NOT EXISTS habit_completions_user_id_idx      ON habit_completions (user_id);
CREATE INDEX IF NOT EXISTS habit_completions_completed_on_idx ON habit_completions (completed_on);

-- ─── Extend achievements with new condition types ─────────────
-- The existing check constraint must be replaced to add the new types.
ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_condition_type_check;

ALTER TABLE achievements ADD CONSTRAINT achievements_condition_type_check
  CHECK (condition_type IN (
    'xp_reached',
    'tasks_completed',
    'streak_days',
    'level_reached',
    'habit_week_perfect',   -- all habits done every day of a full week
    'habit_streak'          -- any single habit done N consecutive days
  ));

-- Seed new habit-specific achievements
INSERT INTO achievements
  (user_id, name, description, condition_type, condition_value, reward_text, icon)
VALUES
  ('default', 'Perfect Week',   'Complete every habit every day for a full week',
   'habit_week_perfect', 1,  'Bonus 50 XP · Weekly warrior badge', '🌟'),
  ('default', 'Habit Warrior',  'Keep any habit alive for 7 consecutive days',
   'habit_streak', 7,  'Bonus 25 XP · Streak flame badge', '🔥'),
  ('default', 'Iron Discipline','Maintain any habit for 30 days straight',
   'habit_streak', 30, 'Bonus 100 XP · Diamond discipline badge', '💎')
ON CONFLICT DO NOTHING;

-- ─── office_days ──────────────────────────────────────────────
-- Marks specific dates as office days — habits with skip_on_office_day=true
-- are automatically waived (not counted in progress) on these dates.
CREATE TABLE IF NOT EXISTS office_days (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT NOT NULL DEFAULT 'default',
  date       DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS office_days_user_id_idx ON office_days (user_id);
CREATE INDEX IF NOT EXISTS office_days_date_idx    ON office_days (date);

-- If you already ran this schema, add the new column to existing habits:
ALTER TABLE habits ADD COLUMN IF NOT EXISTS skip_on_office_day BOOLEAN NOT NULL DEFAULT FALSE;

-- ─── Realtime ─────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE habits;
ALTER PUBLICATION supabase_realtime ADD TABLE habit_completions;
ALTER PUBLICATION supabase_realtime ADD TABLE office_days;