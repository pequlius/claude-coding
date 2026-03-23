-- Run this once in Supabase Dashboard > SQL Editor > New Query
-- It is idempotent — safe to run again.

CREATE TABLE IF NOT EXISTS animations (
  id           TEXT        PRIMARY KEY,
  name         TEXT,
  author_name  TEXT,
  current_code TEXT        NOT NULL DEFAULT '',
  prompt_count INTEGER     NOT NULL DEFAULT 0,
  published    BOOLEAN     NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL,
  updated_at   TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS prompts (
  id             TEXT        PRIMARY KEY,
  animation_id   TEXT        NOT NULL REFERENCES animations(id),
  prompt_text    TEXT        NOT NULL,
  resulting_code TEXT        NOT NULL,
  prompt_number  INTEGER     NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_prompts_animation_id
  ON prompts(animation_id);

CREATE INDEX IF NOT EXISTS idx_animations_published
  ON animations(published, published_at DESC);
