import { locationModel } from '../models/locationModel.js';
import { cleanString } from '../validators/primitives.js';

export async function searchLocations(req, res) {
  const text = cleanString(req.query.q || '', 200);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const rows = await locationModel.search(text, limit);
  return res.json(rows.map((r) => ({
    formatted: r.formatted,
    addressLine: r.address_line,
    city: r.city,
    state: r.state,
    country: r.country,
    lat: r.lat != null ? Number(r.lat) : null,
    lon: r.lon != null ? Number(r.lon) : null,
    useCount: r.use_count,
  })));
}

export async function saveLocation(req, res) {
  const body = req.body || {};
  const formatted = cleanString(body.formatted || body.address || '', 500);
  if (!formatted) return res.status(400).json({ error: 'formatted address is required' });
  const row = await locationModel.upsert({
    formatted,
    addressLine: cleanString(body.addressLine || body.address_line || '', 500),
    city: cleanString(body.city || '', 120),
    state: cleanString(body.state || '', 120),
    country: cleanString(body.country || 'Nigeria', 80),
    lat: body.lat != null ? Number(body.lat) : null,
    lon: body.lon != null ? Number(body.lon) : null,
  });
  return res.status(201).json(row);
}

export async function listLocations(_req, res) {
  const rows = await locationModel.list(50);
  return res.json(rows.map((r) => ({
    formatted: r.formatted,
    addressLine: r.address_line,
    city: r.city,
    state: r.state,
    country: r.country,
    lat: r.lat != null ? Number(r.lat) : null,
    lon: r.lon != null ? Number(r.lon) : null,
    useCount: r.use_count,
  })));
}