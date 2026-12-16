import { config, bizkluxEnabled } from '../config/index.js';

// Bizklux WhatsApp / SMS / email messaging client.
// Configure with env (never in frontend code):
//   BIZKLUX_BASE_URL, BIZKLUX_API_KEY, BIZKLUX_SENDER (optional),
//   BIZKLUX_SEND_PATH (optional, default '/messages/send'),
//   BIZKLUX_CUSTOMER_CHANNEL ('sms' | 'whatsapp', default 'sms')
// If not configured, messages are skipped gracefully and campaigns stay queued.
export async function sendBizkluxMessage({ channel, to, message, subject }) {
  if (!bizkluxEnabled()) return { skipped: true };
  if (!to || !message) return { skipped: true, error: 'to and message are required' };
  const path = config.bizklux.sendPath;
  try {
    const res = await fetch(`${config.bizklux.baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.bizklux.apiKey}`,
        'x-api-key': config.bizklux.apiKey,
      },
      body: JSON.stringify({
        channel: String(channel || 'sms').toLowerCase(),
        to,
        message: String(message).slice(0, 4096),
        ...(subject ? { subject: String(subject).slice(0, 300) } : {}),
        sender: config.bizklux.sender || undefined,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error(`[bizklux] send failed (${res.status}) channel=${channel} to=${to}`);
      // Only explicit provider rejections (429/5xx) are safe to retry once;
      // network errors are ambiguous and are not retried automatically.
      return { sent: false, status: res.status, retryable: res.status === 429 || res.status >= 500, data };
    }
    return { sent: true, data };
  } catch (err) {
    console.error('[bizklux] request failed:', err.message);
    return { sent: false, error: err.message };
  }
}

// Fire-and-forget customer SMS/WhatsApp for order updates.
export function notifyOrderPhone(order, message) {
  if (!order?.customer_phone) return;
  void sendBizkluxMessage({ channel: config.bizklux.customerChannel, to: order.customer_phone, message });
}
