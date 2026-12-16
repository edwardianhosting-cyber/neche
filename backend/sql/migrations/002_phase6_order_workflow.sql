-- Phase 6: complete order workflow (additive, non-destructive, idempotent).
-- Adds Picked Up stage support, assigned-rider fields, cancellation audit,
-- discount, unique order numbers (tracking_code), and full transition history.
-- Safe to run over existing v2 databases; no tables or data are dropped.

ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_name TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_by UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_reason TEXT DEFAULT '';

ALTER TABLE order_events ADD COLUMN IF NOT EXISTS previous_status TEXT;
ALTER TABLE order_events ADD COLUMN IF NOT EXISTS actor_name TEXT DEFAULT '';
ALTER TABLE order_events ADD COLUMN IF NOT EXISTS note TEXT DEFAULT '';

-- Backfill transition history: previous status from the preceding event.
UPDATE order_events e
SET previous_status = p.prev
FROM (
  SELECT id, LAG(status) OVER (PARTITION BY order_id ORDER BY created_at, id) AS prev
  FROM order_events
) p
WHERE e.id = p.id AND e.previous_status IS NULL;

-- Backfill workflow timestamps/audit fields from existing events.
UPDATE orders o SET
  claimed_at = COALESCE(o.claimed_at, ev.first_assigned_at),
  delivered_at = COALESCE(o.delivered_at, ev.first_delivered_at),
  completed_at = COALESCE(o.completed_at, ev.first_completed_at),
  cancelled_at = COALESCE(o.cancelled_at, ev.first_cancelled_at)
FROM (
  SELECT order_id,
    MIN(created_at) FILTER (WHERE status = 'Assigned') AS first_assigned_at,
    MIN(created_at) FILTER (WHERE status = 'Delivered') AS first_delivered_at,
    MIN(created_at) FILTER (WHERE status = 'Completed') AS first_completed_at,
    MIN(created_at) FILTER (WHERE status = 'Cancelled') AS first_cancelled_at
  FROM order_events
  GROUP BY order_id
) ev
WHERE ev.order_id = o.id;

UPDATE orders o SET cancelled_by = ev.actor_id
FROM (
  SELECT DISTINCT ON (order_id) order_id, actor_id
  FROM order_events
  WHERE status = 'Cancelled' AND actor_id IS NOT NULL
  ORDER BY order_id, created_at
) ev
WHERE ev.order_id = o.id AND o.cancelled_by IS NULL;

UPDATE orders o SET rider_name = u.name
FROM users u
WHERE u.id = o.rider_id AND (o.rider_name IS NULL OR o.rider_name = '');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_status_check' AND conrelid = 'orders'::regclass) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_status_check
      CHECK (status IN ('New','Preparing','Ready','Assigned','Picked up','Out for delivery','Delivered','Completed','Cancelled'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_discount_check' AND conrelid = 'orders'::regclass) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_discount_check CHECK (discount >= 0 AND subtotal >= 0 AND delivery_fee >= 0 AND total >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_events_status_check' AND conrelid = 'order_events'::regclass) THEN
    ALTER TABLE order_events ADD CONSTRAINT order_events_status_check
      CHECK (status IN ('New','Preparing','Ready','Assigned','Picked up','Out for delivery','Delivered','Completed','Cancelled'));
  END IF;
END $$;

DROP INDEX IF EXISTS orders_tracking_idx;
CREATE UNIQUE INDEX orders_tracking_idx ON orders(tracking_code);
CREATE INDEX IF NOT EXISTS orders_rider_idx ON orders(rider_id);
CREATE INDEX IF NOT EXISTS order_events_order_idx ON order_events(order_id, created_at);
