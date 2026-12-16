import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.JWT_SECRET = 'unit-test-secret';
process.env.PAYSTACK_SECRET_KEY = 'sk_test_unit_secret';
process.env.PAYMENT_PROVIDER = 'paystack';

const { hashPassword, verifyPassword, signToken, verifyToken, newTrackingCode, isUuid } = await import('../src/utils/authCrypto.js');
const { validateImageFile, MAX_IMAGE_BYTES } = await import('../src/middleware/upload.js');
const { verifyPaystackSignature, paymentConfig, initializePaystack } = await import('../src/services/paymentService.js');
const { validateLogin, validateOrderCreate, validateOrderStatus, validateFeedbackCreate } = await import('../src/validators/requestValidators.js');

test('password hashing verifies correct and rejects wrong passwords', () => {
  const stored = hashPassword('correct horse battery');
  assert.match(stored, /^scrypt:/);
  assert.equal(verifyPassword('correct horse battery', stored), true);
  assert.equal(verifyPassword('wrong password', stored), false);
  assert.equal(verifyPassword('anything', 'not-a-real-hash'), false);
  assert.equal(verifyPassword('anything', ''), false);
});

test('JWT sign/verify round-trips and rejects tampering/expiry', () => {
  const token = signToken({ sub: 'user-1', role: 'boss' }, 60);
  const payload = verifyToken(token);
  assert.equal(payload.sub, 'user-1');
  assert.equal(payload.role, 'boss');
  assert.equal(verifyToken(`${token}x`), null);
  assert.equal(verifyToken('not.a.token'), null);
  const expired = signToken({ sub: 'user-1' }, -10);
  assert.equal(verifyToken(expired), null);
});

test('tracking codes and uuid helper', () => {
  assert.match(newTrackingCode(), /^NK-[0-9A-F]{8}$/);
  assert.equal(isUuid('123e4567-e89b-42d3-a456-426614174000'), true);
  assert.equal(isUuid('nope'), false);
});

test('image upload validation enforces type and 5MB size', () => {
  assert.equal(validateImageFile({ mimetype: 'image/png', size: 1024 }), null);
  assert.equal(validateImageFile({ mimetype: 'image/jpeg', size: MAX_IMAGE_BYTES }), null);
  assert.match(validateImageFile({ mimetype: 'text/plain', size: 10 }), /JPEG/);
  assert.match(validateImageFile({ mimetype: 'image/png', size: MAX_IMAGE_BYTES + 1 }), /5MB/);
});

test('Paystack HMAC-SHA512 signature verification is server-side exact', () => {
  const raw = Buffer.from(JSON.stringify({ event: 'charge.success' }));
  const good = crypto.createHmac('sha512', 'sk_test_unit_secret').update(raw).digest('hex');
  assert.equal(verifyPaystackSignature(raw, good), true);
  assert.equal(verifyPaystackSignature(raw, 'deadbeef'), false);
  assert.equal(verifyPaystackSignature(raw, ''), false);
  assert.deepEqual(paymentConfig(), { enabled: true, provider: 'paystack' });
});

test('Paystack initialize sends callback_url so the storefront can verify on return', async () => {
  const originalFetch = globalThis.fetch;
  let sentBody = null;
  globalThis.fetch = async (_url, opts) => {
    sentBody = JSON.parse(opts.body);
    return { ok: true, json: async () => ({ status: true, data: { authorization_url: 'https://checkout.paystack.example/abc', reference: sentBody.reference } }) };
  };
  try {
    const data = await initializePaystack({
      email: 'ada@example.com',
      amountKobo: 940000,
      reference: 'NK-ABC123-1',
      metadata: { order_id: 'order-1' },
      callbackUrl: 'http://localhost:5173/checkout?reference=NK-ABC123-1',
    });
    assert.equal(data.authorization_url, 'https://checkout.paystack.example/abc');
    assert.equal(sentBody.callback_url, 'http://localhost:5173/checkout?reference=NK-ABC123-1');
    assert.equal(sentBody.amount, 940000);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('request validators return messages only for invalid payloads', () => {
  assert.equal(validateLogin({ email: 'a@b.com', password: 'x' }), null);
  assert.match(validateLogin({ email: '' }), /required/);
  assert.equal(validateOrderCreate({ customer_name: 'Ada', items: [{ id: '1' }] }), null);
  assert.match(validateOrderCreate({ customer_name: 'Ada', items: [], fulfilment: 'Delivery' }), /items/);
  assert.match(validateOrderCreate({ customer_name: 'Ada', items: [{}], fulfilment: 'Delivery' }), /address/);
  assert.equal(validateFeedbackCreate({ rating: 5 }), null);
  assert.match(validateFeedbackCreate({ rating: 9 }), /between 1 and 5/);
  assert.equal(validateOrderStatus({ status: 'Picked up' }), null);
  assert.match(validateOrderStatus({ status: 'Completed' }), /automatically/);
  assert.match(validateOrderStatus({ status: 'Cancelled' }), /cancellation reason/);
  assert.equal(validateOrderStatus({ status: 'Cancelled', reason: 'Customer asked' }), null);
});
