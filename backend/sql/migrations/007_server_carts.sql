CREATE TABLE IF NOT EXISTS customer_carts(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  session_id UUID UNIQUE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  outlet TEXT NOT NULL DEFAULT '',
  fulfilment TEXT NOT NULL DEFAULT 'Pickup',
  checkout JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT customer_carts_owner_check CHECK ((user_id IS NOT NULL) <> (session_id IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS customer_carts_updated_idx ON customer_carts(updated_at);
