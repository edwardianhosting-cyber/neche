import crypto from 'node:crypto';
import { cartModel } from '../models/cartModel.js';
import { badRequest } from '../utils/errors.js';

function cartOwner(req) {
  if (req.user?.sub) return { userId: req.user.sub, sessionId: null };
  const supplied = String(req.headers['x-cart-session'] || '').trim();
  const sessionId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(supplied)
    ? supplied
    : crypto.randomUUID();
  return { userId: null, sessionId };
}

function serializeCart(row, sessionId) {
  return {
    sessionId: sessionId || null,
    items: Array.isArray(row?.items) ? row.items : [],
    outlet: row?.outlet || '',
    fulfilment: row?.fulfilment === 'Delivery' ? 'Delivery' : 'Pickup',
    checkout: row?.checkout && typeof row.checkout === 'object' ? row.checkout : {},
  };
}

export async function getCart(req, res) {
  const owner = cartOwner(req);
  let row = await cartModel.find(owner.userId, owner.sessionId);
  if (owner.userId && !row) row = await cartModel.adoptSession(owner.userId, owner.sessionId);
  return res.json(serializeCart(row, owner.sessionId));
}

export async function putCart(req, res) {
  const owner = cartOwner(req);
  const body = req.body || {};
  if (!Array.isArray(body.items)) throw badRequest('items must be an array');
  const row = await cartModel.upsert({
    ...owner,
    items: body.items,
    outlet: String(body.outlet || '').slice(0, 120),
    fulfilment: body.fulfilment === 'Delivery' ? 'Delivery' : 'Pickup',
    checkout: body.checkout && typeof body.checkout === 'object' ? body.checkout : {},
  });
  return res.json(serializeCart(row, owner.sessionId));
}

export async function clearCart(req, res) {
  const owner = cartOwner(req);
  await cartModel.clear(owner.userId, owner.sessionId);
  return res.status(204).end();
}
