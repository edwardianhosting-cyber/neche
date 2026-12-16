import { pool } from '../config/db.js';

export const emailModel = {
  async enqueue({ to, template = 'custom', subject = '', payload = {} }) {
    const q = await pool.query(
      `INSERT INTO email_jobs(to_addr,template,subject,payload)
       VALUES($1,$2,$3,$4) RETURNING *`,
      [to, template, subject, JSON.stringify(payload)]
    );
    return q.rows[0];
  },
  async claimNext() {
    const found = await pool.query(
      "SELECT * FROM email_jobs WHERE status='queued' ORDER BY created_at ASC LIMIT 1"
    );
    const job = found.rows[0];
    if (!job) return null;
    const q = await pool.query(
      `UPDATE email_jobs SET status='sending', attempts=attempts+1, updated_at=NOW()
       WHERE id=$1 AND status='queued' RETURNING *`,
      [job.id]
    );
    return q.rows[0] || null;
  },
  async markSent(id) {
    const q = await pool.query(
      "UPDATE email_jobs SET status='sent', sent_at=NOW(), last_error='', updated_at=NOW() WHERE id=$1 RETURNING *",
      [id]
    );
    return q.rows[0] || null;
  },
  async markRetry(id, error) {
    const q = await pool.query(
      "UPDATE email_jobs SET status='queued', last_error=$2, updated_at=NOW() WHERE id=$1 RETURNING *",
      [id, String(error || '').slice(0, 500)]
    );
    return q.rows[0] || null;
  },
  async markFailed(id, error) {
    const q = await pool.query(
      "UPDATE email_jobs SET status='failed', last_error=$2, updated_at=NOW() WHERE id=$1 RETURNING *",
      [id, String(error || '').slice(0, 500)]
    );
    return q.rows[0] || null;
  },
  async log({ jobId = null, to = '', template = '', status = 'sent', error = '', providerId = '' }) {
    await pool.query(
      'INSERT INTO email_logs(job_id,to_addr,template,status,error,provider_id) VALUES($1,$2,$3,$4,$5,$6)',
      [jobId, to, template, status, String(error || '').slice(0, 500), providerId]
    );
  },
  async listLogs(limit = 100) {
    const q = await pool.query('SELECT * FROM email_logs ORDER BY created_at DESC LIMIT $1', [limit]);
    return q.rows;
  },
  async listJobs(limit = 100) {
    const q = await pool.query('SELECT * FROM email_jobs ORDER BY created_at DESC LIMIT $1', [limit]);
    return q.rows;
  },
};
