ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_token_hash TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_expires_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_confirmed_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS qr_confirmed_by UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS orders_qr_token_hash_idx
  ON orders(qr_token_hash) WHERE qr_token_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS orders_qr_confirmation_idx
  ON orders(qr_confirmed_at, qr_expires_at);
