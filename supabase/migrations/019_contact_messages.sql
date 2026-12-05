-- Contact messages from the public site (replaces the old WordPress Forminator /
-- Kadence / User Submitted Posts forms).
--   form = 'feedback'  : feedback.html (Drop a Message, AIかつよ ご相談)
--   form = 'subscribe' : About「メールアドレスをお教えいただけますか」
--   form = 'logo'      : About「会社のロゴをお送りいただけますか」
-- Written only by the server (service role) via /api/contact; no public access.
--
-- Additive and re-runnable: no drops.

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  form text NOT NULL CHECK (form IN ('feedback', 'subscribe', 'logo')),
  name text,
  kind text,
  message text,
  email text,
  phone text,
  sns_url text,
  may_contact boolean NOT NULL DEFAULT false,
  agreed boolean NOT NULL DEFAULT false,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  page_url text,
  user_agent text,
  notified boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'spam'))
);

CREATE INDEX IF NOT EXISTS contact_messages_created_at_idx
  ON public.contact_messages (created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
-- No policies: anon / authenticated users cannot read or write. The service role bypasses RLS.

-- Private bucket for attachments (photos / videos / logos). Uploads go through
-- signed upload URLs issued by /api/contact/upload-url; reads through signed URLs.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('contact-uploads', 'contact-uploads', false, 52428800)
ON CONFLICT (id) DO NOTHING;
