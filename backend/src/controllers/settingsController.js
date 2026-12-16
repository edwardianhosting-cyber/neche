import { settingsModel, reportModel, auditModel, DEFAULT_SETTINGS, DEFAULT_SITE_CONTENT } from '../models/settingsModel.js';
import { emailModel } from '../models/emailModel.js';
import { audit } from '../middleware/authMiddleware.js';
import { cleanString } from '../validators/primitives.js';

export async function getSettings(_req, res) {
  return res.json({ settings: await settingsModel.getSettings() });
}

export async function updateSettings(req, res) {
  const body = req.body?.settings || req.body || {};
  const merged = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (body[k] === undefined) continue;
    if (k === 'promoCodes' && Array.isArray(body[k])) {
      merged[k] = body[k].slice(0, 50).map((p) => ({
        code: cleanString(String(p?.code || ''), 40).toUpperCase(),
        percent: Math.min(Math.max(Number(p?.percent) || 0, 0), 100),
        active: p?.active !== false,
      })).filter((p) => p.code && p.percent > 0);
    } else {
      merged[k] = typeof body[k] === 'number' ? body[k] : cleanString(String(body[k]), 300);
    }
  }
  await settingsModel.setSettings(merged);
  await audit(req, 'settings.update', 'settings', 'restaurant');
  return res.json({ settings: merged });
}

export async function getContent(_req, res) {
  return res.json({ content: await settingsModel.getContent() });
}

export async function updateContent(req, res) {
  const body = req.body?.content || req.body || {};
  const merged = { ...DEFAULT_SITE_CONTENT };
  for (const k of Object.keys(DEFAULT_SITE_CONTENT)) {
    if (body[k] !== undefined) merged[k] = cleanString(String(body[k]), 2000);
  }
  await settingsModel.setContent(merged);
  await audit(req, 'content.update', 'site_content', '1');
  return res.json({ content: merged });
}

import { badRequest } from '../utils/errors.js';

const isoDate = (d) => d.toISOString().slice(0, 10);
function parseIsoDate(value) {
  if (!value) return null;
  const text = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00Z`))) {
    throw badRequest(`Invalid date: ${value}`);
  }
  return text;
}

export async function getReports(req, res) {
  const days = Math.min(Math.max(parseInt(req.query.days || '1', 10) || 1, 1), 366);
  let from = parseIsoDate(req.query.from || req.query.start || '');
  let to = parseIsoDate(req.query.to || req.query.end || '');
  if (!from && !to) {
    to = isoDate(new Date());
    from = isoDate(new Date(Date.now() - (days - 1) * 86400000));
  } else if (!from) {
    from = to;
  } else if (!to) {
    to = isoDate(new Date());
  }
  if (from > to) throw badRequest('The start date must be on or before the end date');
  const requestedOutlet = cleanString(req.query.outlet || '', 120);
  const outlet = requestedOutlet && requestedOutlet !== 'All outlets' ? requestedOutlet : null;
  const overview = await reportModel.overview({ from, to, outlet });
  return res.json({ days, range: { from, to }, outlet, ...overview });
}

export async function listAuditLogs(req, res) {
  const limit = Math.min(Math.max(parseInt(req.query.limit || '100', 10) || 100, 1), 500);
  const offset = Math.max(parseInt(req.query.offset || '0', 10) || 0, 0);
  const result = await auditModel.list({
    limit,
    offset,
    action: cleanString(req.query.action || '', 80) || null,
    actorRole: cleanString(req.query.actor_role || '', 40) || null,
    from: parseIsoDate(req.query.from || ''),
    to: parseIsoDate(req.query.to || ''),
  });
  return res.json({ logs: result.rows, total: result.total, limit, offset });
}

export async function listEmailLogs(_req, res) {
  const [logs, jobs] = await Promise.all([emailModel.listLogs(100), emailModel.listJobs(100)]);
  return res.json({ logs, jobs });
}
