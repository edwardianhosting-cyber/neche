ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_user_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS orders_customer_user_idx ON orders(customer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS customers_user_idx ON customers(user_id);

UPDATE customers c
SET user_id = u.id
FROM users u
WHERE c.user_id IS NULL
  AND u.role = 'customer'
  AND (
    (NULLIF(TRIM(c.email),'') IS NOT NULL AND LOWER(TRIM(c.email)) = LOWER(TRIM(u.email)))
    OR (NULLIF(TRIM(c.phone),'') IS NOT NULL AND TRIM(c.phone) = TRIM(u.phone))
  );

UPDATE orders o
SET customer_user_id = u.id
FROM users u
WHERE o.customer_user_id IS NULL
  AND u.role = 'customer'
  AND (
    (NULLIF(TRIM(o.customer_email),'') IS NOT NULL AND LOWER(TRIM(o.customer_email)) = LOWER(TRIM(u.email)))
    OR (NULLIF(TRIM(o.customer_phone),'') IS NOT NULL AND TRIM(o.customer_phone) = TRIM(u.phone))
  );
