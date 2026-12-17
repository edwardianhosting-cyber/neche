import { outletModel } from '../models/outletModel.js';
import { audit } from '../middleware/authMiddleware.js';
import { badRequest, notFound, conflict } from '../utils/errors.js';
import { cleanString } from '../validators/primitives.js';
import { validateOutletCreate } from '../validators/requestValidators.js';

const cleanEmail = (value) => cleanString(String(value || '').trim().toLowerCase(), 160);

export async function listOutlets(_req, res) {
  return res.json(await outletModel.list());
}

export async function getOutletStats(req, res) {
  const stats = await outletModel.stats(req.params.id);
  if (!stats) throw notFound('Outlet not found');
  return res.json(stats);
}

export async function createOutlet(req, res) {
  const error = validateOutletCreate(req.body || {});
  if (error) throw badRequest(error);
  const { name, address, phone = '', email = '', hours = '8:00 AM – 10:00 PM', status = 'Operating', delivery_fee } = req.body;
  const existing = await outletModel.findByName(cleanString(name, 120));
  if (existing) throw conflict('An outlet with this name already exists');
  const outlet = await outletModel.create({
    name: cleanString(name, 120),
    address: cleanString(address, 300),
    phone: cleanString(phone, 30),
    email: cleanEmail(email),
    hours: cleanString(hours, 80),
    status: cleanString(status, 30),
    deliveryFee: delivery_fee === null ? null : delivery_fee !== undefined ? Number(delivery_fee) || 0 : undefined,
  });
  await audit(req, 'outlet.create', 'outlet', outlet.id);
  return res.status(201).json(outlet);
}

export async function updateOutlet(req, res) {
  const { name, address, phone, email, status, hours, delivery_fee } = req.body || {};
  if (delivery_fee !== undefined && delivery_fee !== null && (!Number.isFinite(Number(delivery_fee)) || Number(delivery_fee) < 0)) {
    throw badRequest('delivery_fee must be a non-negative number or null');
  }
  const outlet = await outletModel.update(req.params.id, {
    name: name ? cleanString(name, 120) : null,
    address: address ? cleanString(address, 300) : null,
    phone: phone !== undefined ? cleanString(phone, 30) : undefined,
    email: email !== undefined ? cleanEmail(email) : undefined,
    status: status ? cleanString(status, 30) : null,
    hours: hours ? cleanString(hours, 80) : null,
    deliveryFee: delivery_fee === null ? null : delivery_fee !== undefined ? Number(delivery_fee) || 0 : undefined,
  });
  if (!outlet) throw notFound('Outlet not found');
  await audit(req, 'outlet.update', 'outlet', req.params.id);
  return res.json(outlet);
}

export async function archiveOutlet(req, res) {
  const outlet = await outletModel.archive(req.params.id);
  if (!outlet) throw notFound('Outlet not found');
  await audit(req, 'outlet.archive', 'outlet', req.params.id);
  return res.json(outlet);
}

export async function restoreOutlet(req, res) {
  const outlet = await outletModel.restore(req.params.id);
  if (!outlet) throw notFound('Outlet not found');
  await audit(req, 'outlet.restore', 'outlet', req.params.id);
  return res.json(outlet);
}

export async function deleteOutlet(req, res) {
  const removed = await outletModel.remove(req.params.id);
  if (!removed) throw notFound('Outlet not found');
  await audit(req, 'outlet.delete', 'outlet', req.params.id);
  return res.status(204).end();
}
