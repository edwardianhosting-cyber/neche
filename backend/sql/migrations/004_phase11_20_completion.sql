-- Phase 11-20 completion: outlet email/archive, rider online status, password
-- reset, order idempotency, user-specific notifications with links, email
-- queue/logs, and upload metadata. Idempotent; safe on existing databases.

ALTER TABLE outlets ADD COLUMN IF NOT EXISTS email TEXT DEFAULT '';
ALTER TABLE outlets ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE users ADD COLUMN IF NOT EXISTS online_status BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_token TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_expires TIMESTAMPTZ;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_idx ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS recipient_user_id UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS link TEXT DEFAULT '';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_type TEXT DEFAULT '';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS entity_id TEXT DEFAULT '';
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications(recipient_user_id, read_at);

CREATE TABLE IF NOT EXISTS email_jobs(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  to_addr TEXT NOT NULL, template TEXT NOT NULL DEFAULT 'custom', subject TEXT DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed')),
  attempts INT NOT NULL DEFAULT 0, last_error TEXT DEFAULT '',
  sent_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS email_jobs_status_idx ON email_jobs(status, created_at);

CREATE TABLE IF NOT EXISTS email_logs(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES email_jobs(id) ON DELETE SET NULL,
  to_addr TEXT NOT NULL DEFAULT '', template TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'sent', error TEXT DEFAULT '', provider_id TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS uploads(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'menu-image',
  filename TEXT NOT NULL DEFAULT '', mime_type TEXT NOT NULL DEFAULT '',
  size_bytes INT NOT NULL DEFAULT 0, url TEXT NOT NULL DEFAULT '',
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
