import { useState, useEffect } from 'react';
import { Search, Download, ChevronRight, X } from 'lucide-react';
import { customersApi, mapApiOrder } from '../../lib/api';
import type { ApiOrder } from '../../lib/api';
import { OrdersTable } from './OrdersTable';

type CustomersProps = { query: string; setQuery: (v: string) => void };
type Row = {
  id: string | null; name: string; email: string; phone: string;
  orders: number; spent: number; lastOrderDate: string | null; category: string; loyaltyPoints: number;
};

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'NK';
// Categories are computed from the total order count (never assigned):
// <3 New, 3–9 Regular, >=10 VIP. The backend computes the same values.
const categoryFor = (orders: number) => (orders >= 10 ? 'VIP Customer' : orders >= 3 ? 'Regular Customer' : 'New Customer');
const formatDate = (value: string | null) => {
  if (!value) return '—';
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};

const FALLBACK: Row[] = [
  { id: null, name: 'Tomi Adebayo', email: 'tomi.a@email.com', phone: '', orders: 12, spent: 48200, lastOrderDate: null, category: categoryFor(12), loyaltyPoints: 0 },
  { id: null, name: 'Damilola James', email: 'dami.j@email.com', phone: '', orders: 8, spent: 32600, lastOrderDate: null, category: categoryFor(8), loyaltyPoints: 0 },
  { id: null, name: 'Favour Okeke', email: 'favour.o@email.com', phone: '', orders: 6, spent: 27400, lastOrderDate: null, category: categoryFor(6), loyaltyPoints: 0 },
  { id: null, name: 'Chisom Nwosu', email: 'chisom.n@email.com', phone: '', orders: 4, spent: 18900, lastOrderDate: null, category: categoryFor(4), loyaltyPoints: 0 },
  { id: null, name: 'Kehinde Bello', email: 'kehinde.b@email.com', phone: '', orders: 11, spent: 41300, lastOrderDate: null, category: categoryFor(11), loyaltyPoints: 0 },
];

type ProfileState = {
  customer: Row;
  orders: ReturnType<typeof mapApiOrder>[];
} | null;

export function CustomersPage({ query, setQuery }: CustomersProps) {
  const [rows, setRows] = useState<Row[]>(FALLBACK);
  const [live, setLive] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);
  const [profile, setProfile] = useState<ProfileState>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let cancelled = false;
    customersApi.list().then((res) => {
      if (cancelled) return;
      const directory = (res.customers || []) as Record<string, unknown>[];
      const mapped: Row[] = directory.map((c) => {
        const orders = Number(c.total_orders ?? c.orders_count) || 0;
        return {
          id: (c.id as string) || null,
          name: String(c.name || 'Customer'),
          email: String(c.email || ''),
          phone: String(c.phone || ''),
          orders,
          spent: Number(c.total_spent) || 0,
          lastOrderDate: (c.last_order_date as string) || null,
          category: String(c.category || categoryFor(orders)),
          loyaltyPoints: Number(c.loyalty_points) || 0,
        };
      });
      if (mapped.length) setRows(mapped);
      setLive(true);
    }).catch(() => { /* offline demo rows remain until the API is reachable */ });
    return () => { cancelled = true; };
  }, []);

  const openProfile = async (row: Row) => {
    setSelected(row);
    setProfile(null);
    setProfileError('');
    if (!row.id) {
      setProfileError('This directory entry has no customer record to open yet. New orders placed with a phone number create one automatically.');
      return;
    }
    setProfileLoading(true);
    try {
      const res = await customersApi.profile(row.id);
      const c = res.customer;
      const ordersCount = Number(c.total_orders ?? c.orders_count) || 0;
      setProfile({
        customer: {
          id: row.id,
          name: String(c.name || row.name),
          email: String(c.email || ''),
          phone: String(c.phone || ''),
          orders: ordersCount,
          spent: Number(c.total_spent) || 0,
          lastOrderDate: (c.last_order_date as string) || null,
          category: String(c.category || categoryFor(ordersCount)),
          loyaltyPoints: Number(c.loyalty_points) || 0,
        },
        orders: (res.orders as ApiOrder[]).map(mapApiOrder),
      });
    } catch {
      setProfileError('Could not load this customer profile from the server.');
    } finally {
      setProfileLoading(false);
    }
  };

  const exportCsv = () => {
    const header = ['Customer', 'Phone', 'Email', 'Total orders', 'Total spent', 'Last order date', 'Category', 'Loyalty points'];
    const data = rows.map((r) => [r.name, r.phone, r.email, String(r.orders), String(Math.round(r.spent)), r.lastOrderDate || '', r.category, String(r.loyaltyPoints)]);
    const csv = [header, ...data].map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neches-kitchen-customers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalSpent = rows.reduce((sum, r) => sum + r.spent, 0);
  const vipCount = rows.filter((r) => r.category === 'VIP Customer').length;
  const regularCount = rows.filter((r) => r.category === 'Regular Customer').length;

  return (
    <div className="page-content">
      <div className="stat-grid compact-stats">
        <div className="stat-card"><span>Total customers</span><strong>{rows.length.toLocaleString('en-NG')}</strong><small>{live ? 'Live from the database' : 'Demo preview until the API connects'}</small></div>
        <div className="stat-card"><span>VIP customers</span><strong>{vipCount.toLocaleString('en-NG')}</strong><small>10+ orders, calculated automatically</small></div>
        <div className="stat-card"><span>Regular customers</span><strong>{regularCount.toLocaleString('en-NG')}</strong><small>3–9 orders</small></div>
        <div className="stat-card"><span>Average lifetime spend</span><strong>{rows.length ? money(totalSpent / rows.length) : money(0)}</strong><small>Across all listed customers</small></div>
      </div>

      {selected && (
        <section className="panel customer-profile-panel">
          <div className="panel-heading">
            <div>
              <h3>{selected.name}</h3>
              <p>Customer profile and order history</p>
            </div>
            <button type="button" className="outline-btn" onClick={() => { setSelected(null); setProfile(null); setProfileError(''); }}><X size={15} /> Close profile</button>
          </div>
          <div className="customer-profile-meta">
            <span>Phone <b>{profile?.customer.phone || selected.phone || '—'}</b></span>
            <span>Email <b>{profile?.customer.email || selected.email || '—'}</b></span>
            <span>Total orders <b>{profile?.customer.orders ?? selected.orders}</b></span>
            <span>Total spent <b>{money(profile?.customer.spent ?? selected.spent)}</b></span>
            <span>Last order <b>{formatDate(profile?.customer.lastOrderDate ?? selected.lastOrderDate)}</b></span>
            <span>Category <b>{profile?.customer.category || selected.category}</b></span>
            <span>Loyalty points <b>{profile?.customer.loyaltyPoints ?? selected.loyaltyPoints}</b></span>
          </div>
          {profileLoading && <p style={{ color: '#9aaa9f' }}>Loading order history…</p>}
          {profileError && <p className="form-notice">{profileError}</p>}
          {profile && <OrdersTable orders={profile.orders} readOnly />}
        </section>
      )}

      <section className="panel table-panel">
        <div className="panel-heading">
          <div><h3>Customer directory</h3><p>Categories are calculated automatically from each customer’s total orders. Select a customer to view their history.</p></div>
          <button type="button" className="outline-btn" onClick={exportCsv}><Download size={15} /> Export customers</button>
        </div>
        <div className="searchbox menu-search">
          <Search size={16} />
          <input placeholder="Search name, phone or email..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="customer-list">
          {rows
            .filter((r) => `${r.name} ${r.phone} ${r.email} ${r.category}`.toLowerCase().includes(query.toLowerCase()))
            .map((r) => (
              <div
                className="customer-row customer-row--link"
                key={r.id || `${r.name}-${r.phone}-${r.email}`}
                onClick={() => void openProfile(r)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') void openProfile(r); }}
              >
                <div className="customer-avatar">{initials(r.name)}</div>
                <div className="customer-name">
                  <b>{r.name}</b>
                  <small>{r.phone || r.email || '—'} · Last order {formatDate(r.lastOrderDate)}</small>
                </div>
                <span>{r.orders} orders</span>
                <strong>{money(r.spent)}</strong>
                <span className="loyalty-tag">{r.category}{r.loyaltyPoints > 0 ? ` · ${r.loyaltyPoints} pts` : ''}</span>
                <button type="button" className="dots-btn" aria-label={'Open profile for ' + r.name} onClick={(e) => { e.stopPropagation(); void openProfile(r); }}>
                  <ChevronRight size={18} />
                </button>
              </div>
            ))}
          {rows.length === 0 && <p style={{ padding: 18 }}>No customers yet — completed orders will appear here automatically.</p>}
        </div>
      </section>
    </div>
  );
}
