import { emailEnabled } from '../config/index.js';
import { emailModel } from '../models/emailModel.js';
import { deliverEmailJob } from '../services/emailService.js';

const MAX_ATTEMPTS = 3;
let timer = null;
let running = false;

// One pass of the email queue: claim the oldest queued job, attempt delivery
// through the email-service app, record the outcome in email_logs, and retry
// transient failures up to MAX_ATTEMPTS.
export async function processEmailQueueOnce() {
  if (!emailEnabled() || running) return { processed: 0 };
  running = true;
  try {
    const job = await emailModel.claimNext();
    if (!job) return { processed: 0 };
    try {
      const result = await deliverEmailJob(job);
      await emailModel.markSent(job.id);
      await emailModel.log({
        jobId: job.id, to: job.to_addr, template: job.template,
        status: 'sent', providerId: result?.id || '',
      });
      return { processed: 1, jobId: job.id, status: 'sent' };
    } catch (err) {
      const attempts = Number(job.attempts) || 1;
      const retryable = !err.status || err.status === 429 || err.status >= 500;
      if (retryable && attempts < MAX_ATTEMPTS) {
        await emailModel.markRetry(job.id, err.message);
        await emailModel.log({
          jobId: job.id, to: job.to_addr, template: job.template,
          status: 'retry', error: err.message,
        });
        return { processed: 1, jobId: job.id, status: 'queued' };
      }
      await emailModel.markFailed(job.id, err.message);
      await emailModel.log({
        jobId: job.id, to: job.to_addr, template: job.template,
        status: 'failed', error: err.message,
      });
      console.error(`[email-worker] job ${job.id} failed permanently:`, err.message);
      return { processed: 1, jobId: job.id, status: 'failed' };
    }
  } finally {
    running = false;
  }
}

export function startEmailWorker(intervalMs = 5000) {
  if (timer) return timer;
  timer = setInterval(() => {
    void processEmailQueueOnce().catch((err) => console.error('[email-worker]', err.message));
  }, intervalMs);
  timer.unref?.();
  console.log('[email-worker] started (polling email_jobs)');
  return timer;
}

export function stopEmailWorker() {
  if (timer) clearInterval(timer);
  timer = null;
}
