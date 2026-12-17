import { customerModel, customerCategory, feedbackModel } from '../models/customerModel.js';
import { orderModel } from '../models/orderModel.js';
import { audit } from '../middleware/authMiddleware.js';
import { badRequest, notFound } from '../utils/errors.js';
import { cleanString, parsePaging } from '../validators/primitives.js';
import { validateCustomerCreate, validateFeedbackCreate } from '../validators/requestValidators.js';
import { createOrderQrImage } from '../services/orderQrService.js';

export async function listCustomers(_req, res) {
  const [customers, rawAggregates] = await Promise.all([
    customerModel.list(500, 0),
    customerModel.orderAggregates(500),
  ]);
  const orderAggregates = rawAggregates.map((a) => ({ ...a, category: customerCategory(a.total_orders) }));
  const identityKey = (r) => String(r.phone || '').trim() || String(r.email || '').trim().toLowerCase() || String(r.name || '').trim().toLowerCase();
  const byIdentity = new Map();
  const directory = orderAggregates.map((a) => {
    const row = {
      id: null,
      name: a.name,
      email: a.email || '',
      phone: a.phone || '',
      orders_count: Number(a.total_orders) || 0,
      total_orders: Number(a.total_orders) || 0,
      total_spent: Number(a.total_spent) || 0,
      last_order_date: a.last_order_date,
      loyalty_points: 0,
      category: a.category,
    };
    byIdentity.set(identityKey(row), row);
    return row;
  });
  for (const c of customers) {
    const existing = byIdentity.get(identityKey(c));
    if (existing) {
      existing.id = c.id;
      existing.loyalty_points = Number(c.loyalty_points) || 0;
      existing.email = existing.email || c.email || '';
      existing.phone = existing.phone || c.phone || '';
    } else {
      directory.push({
        id: c.id,
        name: c.name,
        email: c.email || '',
        phone: c.phone || '',
        orders_count: Number(c.orders_count) || 0,
        total_orders: Number(c.orders_count) || 0,
        total_spent: Number(c.total_spent) || 0,
        last_order_date: null,
        loyalty_points: Number(c.loyalty_points) || 0,
        category: customerCategory(c.orders_count),
      });
    }
  }
  directory.sort((a, b) => Number(b.total_spent) - Number(a.total_spent));
  return res.json({ customers: directory, orderAggregates });
}

export async function getCustomerProfile(req, res) {
  const customer = await customerModel.findById(req.params.id);
  if (!customer) throw notFound('Customer not found');
  const identity = { phone: customer.phone || '', email: customer.email || '', name: customer.name };
  const [orders, stats] = await Promise.all([
    customerModel.ordersForCustomer(identity),
    customerModel.orderStatsForCustomer(identity),
  ]);
  return res.json({
    customer: {
      ...customer,
      total_orders: Number(stats.total_orders) || 0,
      total_spent: Number(stats.total_spent) || 0,
      last_order_date: stats.last_order_date,
      category: customerCategory(stats.total_orders),
    },
    orders,
  });
}

export async function getMyCustomerProfile(req, res) {
  const user = await customerModel.findByUserId(req.user.sub);
  const [rawOrders, stats] = await Promise.all([
    customerModel.ordersForUser(req.user.sub),
    customerModel.statsForUser(req.user.sub),
  ]);
  const orders = await Promise.all(rawOrders.map(async (order) => {
    const {
      qr_token_hash: _qrTokenHash,
      qr_confirmed_by: _qrConfirmedBy,
      ...publicOrder
    } = order;
    return {
      ...publicOrder,
      qr_code: order.qr_token_hash ? await createOrderQrImage(order.id) : '',
      qr_expires_at: order.qr_expires_at || null,
      qr_confirmed_at: order.qr_confirmed_at || null,
    };
  }));
  return res.json({
    customer: {
      id: user?.id || null,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone || user?.phone || '',
      loyalty_points: Number(user?.loyalty_points) || 0,
      orders_count: Number(stats.total_orders) || 0,
      total_spent: Number(stats.total_spent) || 0,
      active_orders: Number(stats.active_orders) || 0,
      last_order_date: stats.last_order_date,
      category: customerCategory(stats.total_orders),
    },
    orders,
  });
}

export async function createCustomer(req, res) {
  const error = validateCustomerCreate(req.body || {});
  if (error) throw badRequest(error);
  const { name, email = '', phone = '' } = req.body;
  const customer = await customerModel.create({
    name: cleanString(name, 120),
    email: cleanString(email, 160),
    phone: cleanString(phone, 30),
  });
  await audit(req, 'customer.create', 'customer', customer.id);
  return res.status(201).json(customer);
}

export async function adjustLoyalty(req, res) {
  const points = Math.trunc(Number(req.body.points));
  if (!Number.isFinite(points)) throw badRequest('points must be a number');
  const updated = await customerModel.adjustLoyalty(req.params.id, points, cleanString(req.body.reason, 200));
  if (!updated) throw notFound('Customer not found');
  await audit(req, 'customer.loyalty.adjust', 'customer', req.params.id);
  return res.json(updated);
}

export async function listFeedback(_req, res) {
  const [feedback, stats] = await Promise.all([feedbackModel.list(), feedbackModel.stats()]);
  return res.json({ feedback, stats });
}

export async function createFeedback(req, res) {
  const error = validateFeedbackCreate(req.body || {});
  if (error) throw badRequest(error);
  const { customer_name = '', phone = '', order_id = null, tracking_code = '', rating, comment = '' } = req.body;
  let resolvedOrderId = order_id || null;
  if (!resolvedOrderId && tracking_code) {
    const order = await orderModel.findByTrackingCodeOrId(cleanString(tracking_code, 40));
    resolvedOrderId = order?.id || null;
  }
  const feedback = await feedbackModel.create({
    customerName: cleanString(customer_name, 120),
    phone: cleanString(phone, 30),
    orderId: resolvedOrderId,
    rating: Math.trunc(Number(rating)),
    comment: cleanString(comment, 1000),
  });
  return res.status(201).json(feedback);
}

export async function updateFeedback(req, res) {
  const feedback = await feedbackModel.updateStatus(req.params.id, cleanString(req.body.status, 40) || 'reviewed');
  if (!feedback) throw notFound('Feedback not found');
  return res.json(feedback);
}

export async function loyaltyOverview(_req, res) {
  const { stats, tiers } = await customerModel.loyaltyStats();
  return res.json({ stats, tiers });
}
