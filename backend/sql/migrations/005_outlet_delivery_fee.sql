-- Phase: per-outlet delivery fee (reserved for future Google Maps distance pricing)
ALTER TABLE outlets ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12,2) DEFAULT NULL;