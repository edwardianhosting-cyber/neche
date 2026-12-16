import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { config } from '../config/index.js';

const QR_VERSION = 'NKQR1';
const QR_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signingKey() {
  return config.jwtSecret;
}

function sign(orderId) {
  return crypto.createHmac('sha256', signingKey()).update(`${QR_VERSION}.${orderId}`).digest('base64url');
}

export function createOrderQrPayload(orderId) {
  return `${QR_VERSION}.${Buffer.from(String(orderId)).toString('base64url')}.${sign(orderId)}`;
}

export function hashOrderQrPayload(payload) {
  return crypto.createHash('sha256').update(String(payload)).digest('hex');
}

export function verifyOrderQrPayload(payload, orderId) {
  const parts = String(payload || '').split('.');
  if (parts.length !== 3 || parts[0] !== QR_VERSION) return false;
  let decodedId = '';
  try {
    decodedId = Buffer.from(parts[1], 'base64url').toString('utf8');
  } catch {
    return false;
  }
  if (decodedId !== String(orderId)) return false;
  const expected = sign(orderId);
  const actual = Buffer.from(parts[2]);
  const expectedBuffer = Buffer.from(expected);
  return actual.length === expectedBuffer.length && crypto.timingSafeEqual(actual, expectedBuffer);
}

export function qrExpiry() {
  return new Date(Date.now() + QR_TTL_MS);
}

export async function createOrderQrImage(orderId) {
  return QRCode.toDataURL(createOrderQrPayload(orderId), {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#174C35', light: '#FFFFFF' },
  });
}
