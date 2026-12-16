import { config, bizkluxEnabled } from '../config/index.js';
import { campaignModel } from '../models/campaignModel.js';
import { customerModel } from '../models/customerModel.js';
import { sendBizkluxMessage } from '../services/bizkluxService.js';

// Campaign delivery job. A campaign is sent only after being atomically
// claimed (queued/scheduled -> sending), so retries and concurrent runs
// cannot send it twice. Only customers who opted in to marketing messages
// on the chosen channel are recipients. Delivery status is written from
// actual provider responses — never assumed.

function personalise(text, person) {
  const firstName = String(person.name || '').trim().split(/\s+/)[0] || 'there';
  return String(text || '')
    .replaceAll('{{first_name}}', firstName)
    .replaceAll('{{name}}', String(person.name || '').trim());
}

function summariseProviderResponse(result) {
  const raw = result?.data && typeof result.data === 'object' ? result.data : {};
  const text = JSON.stringify(raw).slice(0, 1500);
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

export async function deliverCampaign(campaign) {
  if (!bizkluxEnabled()) return { skipped: true };
  const claimed = await campaignModel.claim(campaign.id);
  if (!claimed) return { skipped: true, reason: 'not-claimable' };

  const { channel } = claimed;
  const people = await customerModel.campaignRecipients(claimed.audience, channel);
  let sent = 0;
  let lastError = '';
  let providerResponse = { provider: 'bizklux', channel };
  for (const person of people) {
    const to = channel === 'Email' ? person.email : person.phone;
    if (!to) continue;
    const message = personalise(claimed.message, person);
    const subject = claimed.subject ? personalise(claimed.subject, person) : undefined;
    let result = await sendBizkluxMessage({ channel, to, message, subject });
    if (!result.sent && result.retryable) {
      result = await sendBizkluxMessage({ channel, to, message, subject });
    }
    if (result.sent) {
      sent += 1;
      providerResponse = summariseProviderResponse(result);
    } else {
      lastError = result.error || `Provider rejected the message (${result.status || 'network error'})`;
      providerResponse = summariseProviderResponse(result);
    }
  }

  const recipientCount = people.length;
  const failedCount = Math.max(recipientCount - sent, 0);
  let status = 'sent';
  if (recipientCount === 0) {
    status = 'failed';
    lastError = 'No consented recipients with contact details for this audience and channel';
  } else if (sent === 0) {
    status = 'failed';
  } else if (failedCount > 0) {
    status = 'partial';
  }
  await campaignModel.recordDelivery(claimed.id, {
    status, recipientCount, sentCount: sent, failedCount, lastError, providerResponse,
  });
  console.log(`[campaign-worker] campaign ${claimed.id} -> ${status} (${sent}/${recipientCount} sent)`);
  return { sent, recipientCount, status };
}

export async function runQueuedCampaigns(limit = 20) {
  if (!bizkluxEnabled()) return;
  const due = await campaignModel.findQueued(limit);
  for (const campaign of due) {
    try {
      await deliverCampaign(campaign);
    } catch (err) {
      console.error('[campaign-worker] delivery failed:', err.message);
      await campaignModel.recordDelivery(campaign.id, {
        status: 'failed', recipientCount: 0, sentCount: 0, failedCount: 0,
        lastError: err.message, providerResponse: { provider: 'bizklux', error: err.message },
      }).catch(() => {});
    }
  }
}

export function startCampaignWorker(intervalMs = 60000) {
  if (!config.campaignWorkerEnabled) return null;
  console.log('[campaign-worker] polling for queued campaigns');
  const timer = setInterval(() => { void runQueuedCampaigns(); }, intervalMs);
  timer.unref?.();
  return timer;
}
