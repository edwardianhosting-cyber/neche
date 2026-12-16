-- Saved customer delivery locations (powers custom autocomplete suggestions)
CREATE TABLE IF NOT EXISTS saved_locations(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  formatted TEXT NOT NULL,
  address_line TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'Nigeria',
  lat NUMERIC(10,7),
  lon NUMERIC(10,7),
  use_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS saved_locations_formatted_idx ON saved_locations (lower(formatted));
CREATE UNIQUE INDEX IF NOT EXISTS saved_locations_unique_idx ON saved_locations (lower(formatted));