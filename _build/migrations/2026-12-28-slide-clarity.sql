-- Per-slide clarity feedback: the two tables the lesson player writes.
-- Branch: feat/slide-clarity-feedback
--
-- RUN THIS BEFORE MERGING THE BRANCH TO MASTER:
--
--   npx wrangler d1 execute r-stats-prod --remote \
--     --file _build/migrations/2026-12-28-slide-clarity.sql
--
-- Dev first, if you want to rehearse it:
--
--   npx wrangler d1 execute r-stats-dev --remote \
--     --file _build/migrations/2026-12-28-slide-clarity.sql
--
-- Verify afterwards:
--
--   npx wrangler d1 execute r-stats-prod --remote --json \
--     --command "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'slide_clarity%'"
--
-- Every statement is IF NOT EXISTS, so running it twice is a no-op and running
-- it against a database that already has the tables changes nothing. It is
-- also belt-and-braces: functions/api/slide-clarity.ts creates both tables on
-- first use, the same pattern intent_signals and traffic_daily already use, so
-- a forgotten migration degrades to a slightly slower first write rather than
-- to lost data. Running it up front keeps that first write cheap and lets
-- /admin/analytics.html show an empty queue instead of "waiting on migration".
--
-- These statements are duplicated in schema.sql, which stays the single source
-- of truth for the schema as a whole. This file exists so the change can be
-- reviewed and applied on its own rather than by re-running 692 lines.

CREATE TABLE IF NOT EXISTS slide_clarity_events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id      TEXT NOT NULL,
  user_id         TEXT,
  anon_id         TEXT,
  slug            TEXT NOT NULL,
  step_idx        INTEGER NOT NULL,
  step_heading    TEXT,
  step_count      INTEGER,
  unclear         INTEGER NOT NULL DEFAULT 0,
  reason          TEXT,
  undone          INTEGER NOT NULL DEFAULT 0,
  backtrack_count INTEGER NOT NULL DEFAULT 0,
  quiz_miss_next  INTEGER NOT NULL DEFAULT 0,
  dwell_ms        INTEGER,
  partial_beats   INTEGER NOT NULL DEFAULT 0,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  UNIQUE (session_id, slug, step_idx)
);

CREATE INDEX IF NOT EXISTS idx_sc_slug_step ON slide_clarity_events (slug, step_idx);
CREATE INDEX IF NOT EXISTS idx_sc_heading   ON slide_clarity_events (slug, step_heading);
CREATE INDEX IF NOT EXISTS idx_sc_created   ON slide_clarity_events (created_at);

CREATE TABLE IF NOT EXISTS slide_clarity_views (
  slug         TEXT NOT NULL,
  step_heading TEXT NOT NULL DEFAULT '',
  step_idx     INTEGER NOT NULL,
  step_count   INTEGER,
  views        INTEGER NOT NULL DEFAULT 0,
  updated_at   INTEGER,
  PRIMARY KEY (slug, step_heading, step_idx)
);
