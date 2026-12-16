// Primitive input validators shared by all request validators.
export const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
export const cleanString = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};
export const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v) => typeof v === 'string' && /^[+0-9][0-9\s-]{6,19}$/.test(v.trim());
export const VALID_ROLES = ['super-admin', 'boss', 'chef', 'dispatch', 'customer'];
export const ORDER_STATUSES = ['New', 'Preparing', 'Ready', 'Assigned', 'Picked up', 'Out for delivery', 'Delivered', 'Completed', 'Cancelled'];
export function parsePaging(req, maxLimit = 200) {
  const limit = Math.min(Math.max(parseInt(req.query.limit || '100', 10) || 100, 1), maxLimit);
  const offset = Math.max(parseInt(req.query.offset || '0', 10) || 0, 0);
  return { limit, offset };
}
