// Small in-memory rate limiter (per IP). Good enough for a single-instance
// API; swap for Redis/shared store in multi-instance deployments.
export function rateLimit({ windowMs = 60000, max = 120, key = 'default' } = {}) {
  const buckets = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const id = `${key}:${req.ip || 'unknown'}`;
    const bucket = buckets.get(id);
    if (!bucket || now - bucket.start > windowMs) {
      buckets.set(id, { start: now, count: 1 });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((windowMs - (now - bucket.start)) / 1000)));
      return res.status(429).json({ error: 'Too many requests, please try again shortly' });
    }
    return next();
  };
}
