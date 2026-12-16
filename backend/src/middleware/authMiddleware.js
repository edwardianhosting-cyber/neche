import { verifyToken } from '../utils/authCrypto.js';
import { auditModel } from '../models/settingsModel.js';
import { userModel } from '../models/userModel.js';
import { unauthorized, forbidden } from '../utils/errors.js';

// Resolve the token subject against the database so a deactivated or
// deleted account (or a changed role) takes effect immediately instead
// of waiting for the JWT to expire.
async function resolveActiveUser(payload) {
  if (!payload?.sub) return null;
  const user = await userModel.findById(payload.sub);
  if (!user || user.active === false) return null;
  return { ...payload, role: user.role, name: user.name, outlet_name: user.outlet_name || '' };
}

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = token ? verifyToken(token) : null;
  if (!payload) return next(unauthorized());
  try {
    req.user = await resolveActiveUser(payload);
  } catch (err) {
    return next(err);
  }
  if (!req.user) return next(unauthorized('This account is no longer active'));
  return next();
}

// Optional auth: attaches req.user if a valid token for an active account
// is present, never blocks.
export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = verifyToken(header.slice(7));
      req.user = payload ? await resolveActiveUser(payload) : null;
    } catch {
      req.user = null;
    }
  }
  return next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (req.user.role === 'super-admin') return next();
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
}

// Append-only audit trail. Must never break the request it records.
export async function audit(req, action, entity = '', entityId = '') {
  try {
    await auditModel.insert({
      actorId: req.user?.sub || null,
      actorRole: req.user?.role || '',
      action,
      entity,
      entityId: String(entityId || ''),
      meta: { path: req.originalUrl, method: req.method },
    });
  } catch { /* audit must never break the request */ }
}
