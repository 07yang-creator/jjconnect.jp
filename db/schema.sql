-- jjconnect.jp members database (Neon Postgres, shared by www.jjconnect.jp and jp.jjconnect.jp).
-- Replaces the old Supabase / Auth0 setup. Re-runnable: only CREATE ... IF NOT EXISTS.
-- Apply:  psql "$DATABASE_URL" -f db/schema.sql

-- ── Auth.js tables (shape required by @auth/neon-adapter) ─────────────────────
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  "emailVerified" TIMESTAMPTZ,
  image TEXT,
  -- ours:
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounts (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL,
  provider VARCHAR(255) NOT NULL,
  "providerAccountId" VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  id_token TEXT,
  scope TEXT,
  session_state TEXT,
  token_type TEXT,
  UNIQUE (provider, "providerAccountId")
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires TIMESTAMPTZ NOT NULL,
  "sessionToken" VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS verification_token (
  identifier TEXT NOT NULL,
  expires TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- ── Member data ──────────────────────────────────────────────────────────────
-- Articles a member writes (the member's own posts; a later feature).
CREATE TABLE IF NOT EXISTS member_posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_posts_user_idx ON member_posts (user_id, updated_at DESC);

-- Pages a member has read (www and jp).
CREATE TABLE IF NOT EXISTS reading_history (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  site TEXT NOT NULL,           -- 'www' | 'jp'
  path TEXT NOT NULL,
  title TEXT,
  visited_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reading_history_user_idx ON reading_history (user_id, visited_at DESC);

-- Learning progress, one JSON document per (member, app, key) — e.g. ('jp', 'doushi/drill1').
CREATE TABLE IF NOT EXISTS study_progress (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  app TEXT NOT NULL,
  key TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, app, key)
);

-- ── Contact forms (feedback.html, About subscribe / logo) ───────────────────
-- Attachments live in the private Vercel Blob store; `attachments` holds their pathnames.
CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  form TEXT NOT NULL CHECK (form IN ('feedback', 'subscribe', 'logo')),
  user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  name TEXT,
  kind TEXT,
  message TEXT,
  email TEXT,
  phone TEXT,
  sns_url TEXT,
  may_contact BOOLEAN NOT NULL DEFAULT false,
  agreed BOOLEAN NOT NULL DEFAULT false,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  page_url TEXT,
  user_agent TEXT,
  notified BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'spam'))
);
CREATE INDEX IF NOT EXISTS contact_messages_created_idx ON contact_messages (created_at DESC);

-- ── Article comments (AIかつよ; app/api/comments, also created there on first use) ──
-- One thread per article (`page` = 'ai-katsuyo-01' …), shared by its ja / zh-tw / en versions.
-- Comments show at once; admins hide (status) or delete them.
CREATE TABLE IF NOT EXISTS article_comments (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  page TEXT NOT NULL,
  lang TEXT,
  user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
  name TEXT,                    -- NULL = anonymous
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  ip_hash TEXT                  -- salted hash, for the per-IP posting limit only
);
CREATE INDEX IF NOT EXISTS article_comments_page_idx ON article_comments (page, created_at);
