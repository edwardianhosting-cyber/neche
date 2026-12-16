import { menuModel } from '../models/menuModel.js';
import { audit } from '../middleware/authMiddleware.js';
import { badRequest, notFound } from '../utils/errors.js';
import { cleanString, toNumber } from '../validators/primitives.js';
import { validateMenuItemCreate } from '../validators/requestValidators.js';

export async function listMenu(_req, res) {
  return res.json(await menuModel.list());
}

export async function getMenuItem(req, res) {
  const item = await menuModel.findById(req.params.id);
  if (!item) throw notFound('Menu item not found');
  return res.json(item);
}

export async function createMenuItem(req, res) {
  const error = validateMenuItemCreate(req.body || {});
  if (error) throw badRequest(error);
  const { name, category, price, description = '', image_url = '', tag = '', popular = false } = req.body;
  const item = await menuModel.create({
    name: cleanString(name, 160),
    category: cleanString(category, 80),
    price: toNumber(price),
    description: cleanString(description, 500),
    imageUrl: cleanString(image_url, 500),
    tag: cleanString(tag, 60),
    popular: Boolean(popular),
  });
  await audit(req, 'menu.create', 'menu_item', item.id);
  return res.status(201).json(item);
}

export async function updateMenuItem(req, res) {
  const { name, category, price, description, image_url, tag, popular, available } = req.body || {};
  const fields = {};
  if (name !== undefined) fields.name = cleanString(name, 160);
  if (category !== undefined) fields.category = cleanString(category, 80);
  if (price !== undefined) {
    const p = toNumber(price);
    if (!Number.isFinite(p) || p <= 0) throw badRequest('price must be positive');
    fields.price = p;
  }
  if (description !== undefined) fields.description = cleanString(description, 500);
  if (image_url !== undefined) fields.image_url = cleanString(image_url, 500);
  if (tag !== undefined) fields.tag = cleanString(tag, 60);
  if (popular !== undefined) fields.popular = Boolean(popular);
  if (available !== undefined) fields.available = Boolean(available);
  if (!Object.keys(fields).length) throw badRequest('No changes supplied');
  const item = await menuModel.update(req.params.id, fields);
  if (!item) throw notFound('Menu item not found');
  await audit(req, 'menu.update', 'menu_item', req.params.id);
  return res.json(item);
}

export async function setMenuAvailability(req, res) {
  const item = await menuModel.setAvailability(req.params.id, Boolean(req.body.available));
  if (!item) throw notFound('Menu item not found');
  await audit(req, 'menu.availability', 'menu_item', req.params.id);
  return res.json(item);
}

export async function deleteMenuItem(req, res) {
  const removed = await menuModel.remove(req.params.id);
  if (!removed) throw notFound('Menu item not found');
  await audit(req, 'menu.delete', 'menu_item', req.params.id);
  return res.status(204).end();
}
