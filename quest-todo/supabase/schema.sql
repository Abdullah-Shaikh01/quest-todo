-- ============================================================
-- QuestTodo - Supabase Schema
-- Run this in your Supabase SQL editor to set up or migrate.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- user_stats
CREATE TABLE IF NOT EXISTS user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT UNIQUE NOT NULL DEFAULT 'default',
  total_xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  last_completed_date DATE,
  last_daily_bonus_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO user_stats (user_id, total_xp, level, streak)
VALUES ('default', 0, 0, 0)
ON CONFLICT (user_id) DO NOTHING;

ALTER TABLE user_stats
ADD COLUMN IF NOT EXISTS last_daily_bonus_date DATE;

-- tasks
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  title TEXT NOT NULL,
  description TEXT,
  difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 10),
  xp_reward INTEGER NOT NULL DEFAULT 1,
  deadline TIMESTAMPTZ,
  planned_for DATE,
  status TEXT NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo', 'in-progress', 'done')),
  recurrence_type TEXT NOT NULL DEFAULT 'none'
    CHECK (recurrence_type IN ('none', 'daily', 'weekly')),
  weekly_target INTEGER CHECK (weekly_target IS NULL OR weekly_target > 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  last_completed_date DATE
);

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS planned_for DATE;

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS recurrence_type TEXT NOT NULL DEFAULT 'none';

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS weekly_target INTEGER;

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS last_completed_date DATE;

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS is_daily BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE tasks
SET recurrence_type = 'daily'
WHERE recurrence_type = 'none' AND is_daily = TRUE;

ALTER TABLE tasks
DROP COLUMN IF EXISTS is_daily;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'tasks_recurrence_type_check'
  ) THEN
    ALTER TABLE tasks
    ADD CONSTRAINT tasks_recurrence_type_check
    CHECK (recurrence_type IN ('none', 'daily', 'weekly'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS tasks_user_id_idx ON tasks (user_id);
CREATE INDEX IF NOT EXISTS tasks_status_idx ON tasks (status);
CREATE INDEX IF NOT EXISTS tasks_recurrence_type_idx ON tasks (recurrence_type);
CREATE INDEX IF NOT EXISTS tasks_planned_for_idx ON tasks (planned_for);

-- task completion log for recurring quests and weekly progress
CREATE TABLE IF NOT EXISTS task_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL DEFAULT 'default',
  completed_on DATE NOT NULL,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE task_completions
ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS task_completions_idempotency_key_idx
ON task_completions (idempotency_key)
WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS task_completions_user_id_idx ON task_completions (user_id);
CREATE INDEX IF NOT EXISTS task_completions_task_id_idx ON task_completions (task_id);
CREATE INDEX IF NOT EXISTS task_completions_completed_on_idx ON task_completions (completed_on);

CREATE OR REPLACE FUNCTION complete_task_occurrence(
  p_task_id UUID,
  p_user_id TEXT DEFAULT 'default',
  p_today DATE DEFAULT CURRENT_DATE,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_task tasks%ROWTYPE;
  v_stats user_stats%ROWTYPE;
  v_new_streak INTEGER;
  v_bonus_xp INTEGER := 0;
  v_bonus_awarded BOOLEAN := FALSE;
  v_task_xp INTEGER := 0;
  v_total_tasks_today INTEGER := 0;
  v_completed_tasks_today INTEGER := 0;
  v_total_xp INTEGER := 0;
  v_level INTEGER := 0;
  v_week_start DATE := date_trunc('week', p_today::timestamp)::date;
  v_weekly_completions INTEGER := 0;
  v_inserted_completion_id UUID;
BEGIN
  SELECT *
  INTO v_task
  FROM tasks
  WHERE id = p_task_id
    AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found for user %', p_user_id;
  END IF;

  SELECT *
  INTO v_stats
  FROM user_stats
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO user_stats (user_id, total_xp, level, streak)
    VALUES (p_user_id, 0, 0, 0)
    RETURNING * INTO v_stats;
  END IF;

  IF v_task.recurrence_type = 'none' AND v_task.status = 'done' THEN
    RETURN jsonb_build_object(
      'task_id', v_task.id,
      'task_xp', 0,
      'bonus_xp', 0,
      'bonus_awarded', FALSE,
      'total_xp', v_stats.total_xp,
      'level', v_stats.level,
      'streak', v_stats.streak,
      'total_tasks_today', 0,
      'completed_tasks_today', 0
    );
  END IF;

  IF v_task.recurrence_type = 'daily' AND v_task.last_completed_date = p_today THEN
    RETURN jsonb_build_object(
      'task_id', v_task.id,
      'task_xp', 0,
      'bonus_xp', 0,
      'bonus_awarded', FALSE,
      'total_xp', v_stats.total_xp,
      'level', v_stats.level,
      'streak', v_stats.streak,
      'total_tasks_today', 0,
      'completed_tasks_today', 0
    );
  END IF;

  IF v_task.recurrence_type = 'weekly' THEN
    IF p_idempotency_key IS NOT NULL THEN
      INSERT INTO task_completions (task_id, user_id, completed_on, idempotency_key)
      VALUES (p_task_id, p_user_id, p_today, p_idempotency_key)
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id INTO v_inserted_completion_id;

      IF v_inserted_completion_id IS NULL THEN
        RETURN jsonb_build_object(
          'task_id', v_task.id,
          'task_xp', 0,
          'bonus_xp', 0,
          'bonus_awarded', FALSE,
          'total_xp', v_stats.total_xp,
          'level', v_stats.level,
          'streak', v_stats.streak,
          'total_tasks_today', 0,
          'completed_tasks_today', 0
        );
      END IF;
    ELSE
      INSERT INTO task_completions (task_id, user_id, completed_on)
      VALUES (p_task_id, p_user_id, p_today)
      RETURNING id INTO v_inserted_completion_id;
    END IF;
  ELSIF v_task.recurrence_type = 'daily' THEN
    INSERT INTO task_completions (task_id, user_id, completed_on, idempotency_key)
    VALUES (p_task_id, p_user_id, p_today, p_idempotency_key)
    ON CONFLICT (idempotency_key) DO NOTHING;
  END IF;

  IF v_task.recurrence_type = 'none' THEN
    UPDATE tasks
    SET status = 'done',
        completed_at = NOW(),
        last_completed_date = p_today
    WHERE id = p_task_id;
  ELSE
    UPDATE tasks
    SET completed_at = NOW(),
        last_completed_date = p_today
    WHERE id = p_task_id;
  END IF;

  v_task_xp := v_task.xp_reward;

  IF v_stats.last_completed_date = p_today THEN
    v_new_streak := v_stats.streak;
  ELSIF v_stats.last_completed_date = p_today - 1 THEN
    v_new_streak := v_stats.streak + 1;
  ELSE
    v_new_streak := 1;
  END IF;

  SELECT COUNT(*)
  INTO v_total_tasks_today
  FROM tasks t
  WHERE t.user_id = p_user_id
    AND (
      t.recurrence_type = 'daily'
      OR (
        t.recurrence_type = 'none'
        AND (
          t.planned_for = p_today
          OR (t.deadline IS NOT NULL AND t.deadline::date <= p_today)
        )
      )
    );

  SELECT COUNT(*)
  INTO v_completed_tasks_today
  FROM tasks t
  WHERE t.user_id = p_user_id
    AND (
      (t.recurrence_type = 'daily' AND t.last_completed_date = p_today)
      OR (
        t.recurrence_type = 'none'
        AND t.status = 'done'
        AND t.last_completed_date = p_today
        AND (
          t.planned_for = p_today
          OR (t.deadline IS NOT NULL AND t.deadline::date <= p_today)
        )
      )
    );

  IF v_total_tasks_today > 0
     AND v_completed_tasks_today * 100 >= v_total_tasks_today * 80
     AND v_stats.last_daily_bonus_date IS DISTINCT FROM p_today THEN
    v_bonus_xp := 10;
    v_bonus_awarded := TRUE;
  END IF;

  v_total_xp := v_stats.total_xp + v_task_xp + v_bonus_xp;
  v_level := FLOOR(SQRT(v_total_xp::NUMERIC / 10))::INTEGER;

  UPDATE user_stats
  SET total_xp = v_total_xp,
      level = v_level,
      streak = v_new_streak,
      last_completed_date = p_today,
      last_daily_bonus_date = CASE
        WHEN v_bonus_awarded THEN p_today
        ELSE last_daily_bonus_date
      END
  WHERE user_id = p_user_id;

  SELECT COUNT(*)
  INTO v_weekly_completions
  FROM task_completions tc
  WHERE tc.task_id = p_task_id
    AND tc.completed_on >= v_week_start
    AND tc.completed_on < v_week_start + 7;

  RETURN jsonb_build_object(
    'task_id', v_task.id,
    'task_xp', v_task_xp,
    'bonus_xp', v_bonus_xp,
    'bonus_awarded', v_bonus_awarded,
    'total_xp', v_total_xp,
    'level', v_level,
    'streak', v_new_streak,
    'total_tasks_today', v_total_tasks_today,
    'completed_tasks_today', v_completed_tasks_today,
    'weekly_completions', v_weekly_completions
  );
END;
$$;

-- achievements
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  name TEXT NOT NULL,
  description TEXT,
  condition_type TEXT NOT NULL
    CHECK (condition_type IN ('xp_reached', 'tasks_completed', 'streak_days', 'level_reached')),
  condition_value INTEGER NOT NULL,
  reward_text TEXT NOT NULL DEFAULT '',
  unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  unlocked_at TIMESTAMPTZ,
  icon TEXT NOT NULL DEFAULT 'Trophy'
);

INSERT INTO achievements
  (user_id, name, description, condition_type, condition_value, reward_text, icon)
VALUES
  ('default', 'First Quest', 'Complete your very first task', 'tasks_completed', 1, 'Bonus 5 XP · Unlocks task streak tracking', '⚔️'),
  ('default', 'Initiate', 'Reach Level 1', 'level_reached', 1, 'Title: "Apprentice" · Profile border', '🌟'),
  ('default', 'Centurion', 'Earn 100 total XP', 'xp_reached', 100, 'Bonus 10 XP · Gold accent color', '🏆'),
  ('default', 'On Fire', 'Maintain a 3-day completion streak', 'streak_days', 3, 'Bonus 15 XP · Flame badge', '🔥'),
  ('default', 'Task Master', 'Complete 10 tasks', 'tasks_completed', 10, 'Bonus 20 XP · Silver badge', '🗡️'),
  ('default', 'Veteran', 'Reach Level 3', 'level_reached', 3, 'Title: "Warrior" · Purple glow effect', '🛡️'),
  ('default', 'Thousand XP', 'Earn 1000 total XP', 'xp_reached', 1000, 'Bonus 100 XP · Diamond badge', '💎'),
  ('default', 'Unstoppable', 'Reach a 7-day streak', 'streak_days', 7, 'Bonus 50 XP · Weekly warrior title', '⚡')
ON CONFLICT DO NOTHING;

-- rewards
CREATE TABLE IF NOT EXISTS rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  name TEXT NOT NULL,
  xp_cost INTEGER NOT NULL CHECK (xp_cost > 0),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO rewards (user_id, name, xp_cost, description)
VALUES
  ('default', 'Coffee Break', 10, 'Treat yourself to a coffee'),
  ('default', '30-min Gaming Session', 25, 'Guilt-free gaming time'),
  ('default', 'Movie Night', 50, 'Pick any movie you want')
ON CONFLICT DO NOTHING;

ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE user_stats;
ALTER PUBLICATION supabase_realtime ADD TABLE achievements;
ALTER PUBLICATION supabase_realtime ADD TABLE rewards;
ALTER PUBLICATION supabase_realtime ADD TABLE task_completions;
