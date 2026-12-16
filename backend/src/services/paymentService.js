import crypto from 'node:crypto';
import { config, paystackEnabled, testPaymentsEnabled } from '../config/index.js';

// Paystack integration — ALL verification happens server-side here.
// Secret keys live only in backend env (PAYSTACK_SECRET_KEY).
const API = 'https://api.paystack.co';

export function paymentConfig() {
  if (testPaymentsEnabled()) return { enabled: true, provider: 'test' };
  return { enabled: paystackEnabled(), provider: paystackEnabled() ? 'paystack' : null };
}

export async function initializePaystack({ email, amountKobo, reference, metadata, callbackUrl }) {
  const res = await fetch(`${API}/transaction/initialize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.payments.paystackSecretKey}` },
    body: JSON.stringify({ email, amount: amountKobo, reference, metadata, ...(callbackUrl ? { callback_url: callbackUrl } : {}) }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status !== true) {
    const err = new Error('Payment provider rejected the request');
    err.status = 502;
    err.cause = data?.message;
    throw err;
  }
  return data.data; // { authorization_url, access_code, reference }
}

export async function verifyPaystackTransaction(reference) {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${config.payments.paystackSecretKey}` },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status !== true) {
    const err = new Error('Could not verify with payment provider');
    err.status = 502;
    throw err;
  }
  return data.data; // transaction object incl. status, reference, amount
}

export async function refundPaystackTransaction(reference, { amountKobo, reason } = {}) {
  const res = await fetch(`${API}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.payments.paystackSecretKey}` },
    body: JSON.stringify({
      transaction: reference,
      ...(amountKobo ? { amount: Math.round(Number(amountKobo)) } : {}),
      ...(reason ? { reason: String(reason).slice(0, 200) } : {}),
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status !== true) {
    const err = new Error('Payment provider rejected the refund');
    err.status = 502;
    err.cause = data?.message;
    throw err;
  }
  return data.data; // refund record incl. status/reference
}

// Verify Paystack webhook signature: HMAC-SHA512(rawBody, secret).
export function verifyPaystackSignature(rawBody, signature) {
  if (!config.payments.paystackSecretKey || !signature) return false;
  const expected = crypto.createHmac('sha512', config.payments.paystackSecretKey).update(rawBody).digest('hex');
  const a = Buffer.from(String(signature));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
