-- Phase 7: Boss campaigns — names, scheduling, honest delivery tracking,
-- idempotency, and opt-in customer marketing consent. Additive and
-- non-destructive; safe to run repeatedly over existing databases.

ALTER TABLE customers ADD COLUMN IF NOT EXISTS marketing_sms_consent BOOLEAN;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS marketing_whatsapp_consent BOOLEAN;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS marketing_email_consent BOOLEAN;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS consent_updated_at TIMESTAMPTZ;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS consent_source TEXT DEFAULT '';

ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS name TEXT DEFAULT '';
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT '';
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS recipient_count INT NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sent_count INT NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS failed_count INT NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS attempts INT NOT NULL DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS last_error TEXT DEFAULT '';
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS provider_response JSONB DEFAULT '{}'::jsonb;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE campaigns SET name = COALESCE(NULLIF(TRIM(name), ''), NULLIF(TRIM(subject), ''), 'Untitled campaign');

CREATE UNIQUE INDEX IF NOT EXISTS campaigns_idempotency_idx ON campaigns(idempotency_key) WHERE idempotency_key IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'campaigns_status_check' AND conrelid = 'campaigns'::regclass) THEN
    ALTER TABLE campaigns ADD CONSTRAINT campaigns_status_check
      CHECK (status IN ('draft','queued','scheduled','sending','sent','partial','failed','cancelled'));
  END IF;
END $$;
