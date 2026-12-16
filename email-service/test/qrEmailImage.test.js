import assert from 'node:assert/strict';
import test from 'node:test';
import { createQrEmailImage } from '../src/qrEmailImage.js';

test('creates a CID reference and matching inline attachment for a QR PNG', () => {
  const bytes = Buffer.from('qr image bytes');
  const image = createQrEmailImage(`data:image/png;base64,${bytes.toString('base64')}`);

  assert.equal(image.src, `cid:${image.attachment.cid}`);
  assert.equal(image.attachment.filename, 'order-confirmation-qr.png');
  assert.equal(image.attachment.contentType, 'image/png');
  assert.deepEqual(image.attachment.content, bytes);
});

test('rejects invalid QR image data instead of creating a broken image', () => {
  assert.throws(() => createQrEmailImage('https://example.com/qr.png'), /PNG data URI/);
  assert.throws(() => createQrEmailImage('data:image/png;base64,not base64!'), /invalid base64/);
});
