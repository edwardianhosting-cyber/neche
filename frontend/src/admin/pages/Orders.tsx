import { useEffect, useMemo, useState } from 'react';
import { Search, Download, X } from 'lucide-react';
import { OrdersTable } from './OrdersTable';
import { mapApiOrder, ordersApi } from '../../lib/api';
import type { ApiOrder, OrderEvent } from '../../lib/api';
import { OutletSelect } from '../components/OutletSelect';
import { DateRangePicker } from '../components/DateRangePicker';
import type { DateRange } from '../components/DateRangePicker';
import type { Order } from '../../types/admin';

type OrdersProps = {
  orders: Order[]; visibleOrders: Order[]; query: string; setQuery: (v: string) => void;
  filter: string; setFilter: (v: string) => void; outlet: string; setOutlet: (v: string) => void;
  outletNames?: string[];
  changeStatus: (id: string, status: string) => void; navigate: (to: string) => void;
  ordersDate: string; setOrdersDate: (v: string) => void;
};

const csvCell = (v: unknown) => '"' + String(v ?? '').replaceAll('"', '""') + '"';

const exportCsv = (orders: Order[], range: DateRange) => {
  const rows = [
    ['Order number', 'Customer', 'Phone', 'Email', 'Outlet', 'Items', 'Total', 'Payment status', 'Payment method', 'Status', 'Date', 'Time', 'Channel'],
    ...orders.map((o) => [o.tracking_code || o.id, o.customer, o.phone || '', o.email || '', o.outlet, o.items, String(o.total), o.payment_status || 'unpaid', o.payment_method || '', o.status, o.date || '', o.time, o.channel]),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `neches-kitchen-orders-${range ? `${range.from}-to-${range.to}` : 'all-dates'}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

export function OrdersPage({ orders, query, setQuery, filter, setFilter, outlet, setOutlet, outletNames = ['UI Main Gate', 'UI Second Gate'] }: OrdersProps) {
  const statuses = ['All', 'New', 'Preparing', 'Ready', 'Assigned', 'Picked up', 'Out for delivery', 'Delivered', 'Completed', 'Cancelled'];
  const [range, setRange] = useState<DateRange>(null);
  const [fetched, setFetched] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<(ApiOrder & { payment_method?: string }) | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<OrderEvent[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const inspect = async (order: Order) => {
    setDetailLoading(true);
    setDetailError('');
    setSelected(null);
    setSelectedEvents([]);
    try {
      const res = await ordersApi.get(order.id);
      setSelected(res);
      setSelectedEvents(res.events || []);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Could not load order details.');
    } finally {
      setDetailLoading(false);
    }
  };

  // Refetch from the API whenever the date range or outlet changes so
  // previous days/weeks/months are available, not just the first page loaded.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    ordersApi.list({
      from: range?.from || undefined,
      to: range?.to || undefined,
      outlet: outlet === 'All outlets' ? undefined : outlet,
    })
      .then((res) => { if (!cancelled) setFetched(res.map(mapApiOrder)); })
      .catch(() => { if (!cancelled) setFetched(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [range, outlet]);

  const visible = useMemo(() => {
    const base = fetched ?? orders;
    const q = query.trim().toLowerCase();
    return base.filter((o) => {
      if (range && o.date && (o.date < range.from || o.date > range.to)) return false;
      if (outlet !== 'All outlets' && o.outlet !== outlet) return false;
      if (filter !== 'All' && o.status !== filter) return false;
      if (q && !`${o.tracking_code || o.id} ${o.id} ${o.customer} ${o.phone || ''} ${o.email || ''} ${o.items} ${o.outlet}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fetched, orders, range, outlet, filter, query]);

  const groups = useMemo(() => {
    const byDate = new Map<string, Order[]>();
    for (const o of visible) {
      const key = o.date || 'Unknown date';
      byDate.set(key, [...(byDate.get(key) || []), o]);
    }
    return Array.from(byDate.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [visible]);

  const rangeLabel = !range
    ? 'All dates'
    : range.from === range.to
      ? new Date(`${range.from}T00:00:00`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      : `${range.from} to ${range.to}`;

  return (
    <div className="page-content boss-orders-page">
      <section className="panel order-date-panel">
        <div>
          <span className="eyebrow">ORDER ARCHIVE</span>
          <h3>View orders</h3>
          <p>Read-only order history. Pick a day or a date range to review previous days, weeks and months.</p>
        </div>
        <DateRangePicker value={range} onApply={setRange} allowSingle showPresets placeholder="All dates" />
        <OutletSelect value={outlet} onChange={setOutlet} outlets={outletNames} label="OUTLET" />
      </section>
      <div className="page-actions order-filters-row">
        <div className="filter-tabs">{statuses.map((s) => <button key={s} type="button" className={filter === s ? 'chosen' : ''} onClick={() => setFilter(s)}>{s}</button>)}</div>
      </div>
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="searchbox"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search order number, customer, phone or item..." /></div>
          <span style={{ color: '#9aaa9f', fontSize: 12 }}>{loading ? 'Loading…' : rangeLabel}</span>
          <button type="button" className="outline-btn" onClick={() => exportCsv(visible, range)}><Download size={15} /> Export CSV</button>
        </div>
        {groups.map(([date, groupOrders]) => (
          <div className="order-date-group" key={date}>
            <h4>
              {date === 'Unknown date' ? date : new Date(`${date}T00:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              <small>{groupOrders.length} order{groupOrders.length === 1 ? '' : 's'}</small>
            </h4>
            <OrdersTable orders={groupOrders} readOnly onSelect={(o) => void inspect(o)} />
          </div>
        ))}
        {groups.length === 0 && <OrdersTable orders={[]} readOnly />}
        <div className="table-footer">Showing {visible.length} of {(fetched ?? orders).length} orders <span>{rangeLabel}</span></div>
      </section>
      {(detailLoading || detailError || selected) && (
        <section className="panel" style={{ marginTop: 20 }}>
          <div className="panel-heading">
            <div><h3>Order inspection</h3><p>Live record from the backend — click any order row to inspect it.</p></div>
            <button className="outline-btn" onClick={() => { setSelected(null); setSelectedEvents([]); setDetailError(''); }}><X size={15} /> Close</button>
          </div>
          {detailLoading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Loading order details…</p>}
          {detailError && <p className="form-notice" style={{ margin: '0 20px 18px' }}>{detailError}</p>}
          {selected && (
            <div style={{ padding: '0 20px 20px', display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, color: '#cfe3d4', fontSize: 14 }}>
                <span><b>{selected.tracking_code || selected.id}</b></span>
                <span>{selected.customer_name}</span>
                <span>{selected.customer_phone || '—'}</span>
                <span>{selected.customer_email || '—'}</span>
                <span>{selected.outlet_name}</span>
                <span className={'status ' + selected.status.toLowerCase().replaceAll(' ', '-')}>{selected.status}</span>
                <span>Payment: {selected.payment_status || 'unpaid'}{selected.payment_method ? ` · ${selected.payment_method}` : ''}</span>
              </div>
              <div className="table-wrap"><table>
                <thead><tr><th>ITEM</th><th>QTY</th><th>UNIT PRICE</th><th>LINE TOTAL</th></tr></thead>
                <tbody>
                  {(Array.isArray(selected.items) ? (selected.items as { name: string; qty?: number; quantity?: number; price: number }[]) : []).map((it, i) => {
                    const qty = Number(it.qty ?? it.quantity) || 1;
                    return (
                    <tr key={i}><td><b>{it.name}</b></td><td>{qty}</td><td>₦{Number(it.price).toLocaleString('en-NG')}</td><td><b>₦{(Number(it.price) * qty).toLocaleString('en-NG')}</b></td></tr>
                    );
                  })}
                </tbody>
              </table></div>
              <div style={{ color: '#cfe3d4', fontSize: 14, display: 'grid', gap: 4 }}>
                <span>Subtotal: ₦{Number(selected.subtotal || 0).toLocaleString('en-NG')}</span>
                <span>Delivery fee: ₦{Number(selected.delivery_fee || 0).toLocaleString('en-NG')}</span>
                <span>Discount: −₦{Number(selected.discount || 0).toLocaleString('en-NG')}</span>
                <span><b>Total: ₦{Number(selected.total).toLocaleString('en-NG')}</b></span>
                {selected.notes && <span>Customer notes: {selected.notes}</span>}
                {selected.customer_address && <span>Delivery address: {selected.customer_address}</span>}
                {selected.rider_name && <span>Rider: {selected.rider_name}</span>}
              </div>
              <div>
                <h4 style={{ margin: '4px 0 8px' }}>Status history</h4>
                {selectedEvents.length === 0 ? <p style={{ color: '#9aaa9f' }}>No recorded events.</p> : (
                  <div className="table-wrap"><table>
                    <thead><tr><th>WHEN</th><th>FROM</th><th>TO</th><th>BY</th><th>NOTE</th></tr></thead>
                    <tbody>{selectedEvents.map((e) => (
                      <tr key={e.id}><td>{new Date(e.created_at).toLocaleString('en-NG')}</td><td>{e.previous_status || '—'}</td><td><b>{e.status}</b></td><td>{e.actor_name || e.actor_role || '—'}</td><td>{e.note || '—'}</td></tr>
                    ))}</tbody>
                  </table></div>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
