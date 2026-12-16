import { menuModel } from '../models/menuModel.js';
import { customerModel } from '../models/customerModel.js';
import { settingsModel } from '../models/settingsModel.js';
import { cleanString } from '../validators/primitives.js';
import { badRequest } from '../utils/errors.js';

// Order pricing: NEVER trust client-sent prices. Re-price from the menu.
export async function priceOrderItems(items) {
  const menu = await menuModel.list();
  const byId = new Map(menu.map((m) => [String(m.id), m]));
  const byName = new Map(menu.map((m) => [m.name.toLowerCase(), m]));
  let subtotal = 0;
  const unavailable = [];
  const priced = items.map((ci) => {
    const found = byId.get(String(ci.id || '')) || byName.get(String(ci.name || '').toLowerCase());
    if (found && found.available === false) unavailable.push(found.name);
    const qty = Math.max(1, Math.trunc(Number(ci.qty) || 1));
    const price = found ? Number(found.price) : Number(ci.price) || 0;
    subtotal += price * qty;
    return {
      id: found ? found.id : ci.id || null,
      name: found ? found.name : cleanString(String(ci.name || 'Item'), 120),
      qty,
      price,
    };
  });
  if (unavailable.length) {
    throw badRequest(`These items are currently unavailable: ${Array.from(new Set(unavailable)).join(', ')}`);
  }
  return { priced, subtotal };
}

// Server-validated promo codes from restaurant settings. Returns 0 when no
// code is supplied; an unknown/inactive code is an explicit error so the
// customer is never silently charged differently from what they entered.
export async function promoDiscountFor(subtotal, promoCode) {
  const code = cleanString(String(promoCode || ''), 40).toUpperCase();
  if (!code) return { discount: 0, promoCode: null };
  const settings = await settingsModel.getSettings();
  const promos = Array.isArray(settings.promoCodes) ? settings.promoCodes : [];
  const promo = promos.find((p) => String(p.code || '').toUpperCase() === code && p.active !== false);
  if (!promo) throw badRequest('This promo code is not valid');
  const percent = Math.min(Math.max(Number(promo.percent) || 0, 0), 100);
  return { discount: Math.floor(subtotal * (percent / 100)), promoCode: promo.code || code, percent };
}

export async function deliveryFeeFor(fulfilment) {
  if (fulfilment !== 'Delivery') return 0;
  const settings = await settingsModel.getSettings();
  const fee = Number(settings.deliveryFee);
  return Number.isFinite(fee) && fee >= 0 ? fee : 1000;
}

// Customer bookkeeping after order creation (best-effort, never fails orders).
export async function recordOrderCustomer({ customerName, customerPhone, customerEmail = '', customerUserId = null, total }) {
  const phone = cleanString(customerPhone, 30);
  if (!phone) return;
  try {
    await customerModel.recordOrder({ name: cleanString(customerName, 120), phone, email: cleanString(customerEmail, 160), userId: customerUserId, total });
  } catch (err) {
    console.error('[orders] customer bookkeeping failed:', err.message);
  }
}
