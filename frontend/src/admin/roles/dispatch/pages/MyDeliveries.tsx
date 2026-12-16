import { useCallback, useMemo, useState } from 'react';
import { Bike, CheckCircle2, MapPin, Clock3 } from 'lucide-react';
import type { Order } from '../../../../types/admin';
import { useAuth } from '../../../../lib/AuthContext';
import { ordersApi } from '../../../../lib/api';
import { QrScannerModal } from '../../../../shared/QrScannerModal';

type Props = { orders: Order[]; changeStatus: (id: string, status: string) => void; flash: (m: string) => void; onOrderConfirmed: (id: string, status: string) => void };
const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');

export function MyDeliveriesPage({ orders, changeStatus, flash, onOrderConfirmed }: Props) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [scanOrder, setScanOrder] = useState<Order | null>(null);
  const mine = useMemo(
    () => orders.filter((o) =>
      ['Assigned', 'Picked up', 'Out for delivery'].includes(o.status) &&
      String(o.rider_id || '') === String(user?.id || '') &&
      `${o.tracking_code} ${o.id} ${o.customer} ${o.outlet} ${o.items} ${o.address}`.toLowerCase().includes(query.toLowerCase())
    ),
    [orders, user?.id, query]
  );
  const progress = (o: Order) => {
    const next = o.status === 'Assigned' ? 'Picked up' : 'Out for delivery';
    changeStatus(o.id, next);
    flash(`Order ${o.tracking_code || o.id} marked ${next}.`);
  };
  const confirmDelivery = useCallback(async (payload: string) => {
    if (!scanOrder) return;
    try {
      const result = await ordersApi.confirmQr(scanOrder.id, payload);
      if (!result.confirmed) throw new Error('The delivery QR code could not be validated.');
      onOrderConfirmed(result.order.id, result.order.status);
      flash(`Delivery confirmed for ${scanOrder.tracking_code || scanOrder.id}.`);
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Delivery could not be confirmed.');
    }
  }, [flash, onOrderConfirmed, scanOrder]);
  return (
    <div className="page-content dispatch-ready-page">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · MY DELIVERIES</span><h2>My deliveries</h2><p>Orders claimed by you. Update each step as you move the food.</p></div>
        <span className="live-pill"><span>●</span> {mine.length} active</span>
      </div>
      <div className="searchbox menu-search">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your deliveries..." />
      </div>
      <div className="dispatch-ready-list">
        {mine.map((o) => (
          <article className="panel dispatch-ready-card" key={o.id}>
            <div className="dispatch-ready-top">
              <span className="rider-status assigned">{o.status.toUpperCase()}</span>
              <b>{o.tracking_code || o.id}</b>
            </div>
            <span className="chef-fulfilment-badge delivery">DELIVERY</span>
            <h3>{o.customer}</h3>
            <p>{o.items}</p>
            {o.notes && <p><b>Notes:</b> {o.notes}</p>}
            <div className="dispatch-ready-meta">
              <span><MapPin size={14} /> {o.address || 'University of Ibadan'}</span>
              <span><Clock3 size={14} /> {o.time}</span>
              <span>From {o.outlet}</span>
              <strong>{money(o.total)}</strong>
            </div>
            {o.status === 'Out for delivery'
              ? <button className="primary-btn" onClick={() => setScanOrder(o)}><CheckCircle2 size={16} /> Confirm delivery</button>
              : <button className="primary-btn" onClick={() => progress(o)}><Bike size={16} /> {o.status === 'Assigned' ? 'Confirm pickup' : 'Mark out for delivery'}</button>}
          </article>
        ))}
        {mine.length === 0 && (
          <div className="panel dispatch-no-ready">
            <CheckCircle2 size={25} /><b>No active deliveries assigned to you</b>
            <span>Claim a ready order from Ready orders and it will appear here.</span>
          </div>
        )}
      </div>
      {scanOrder && (
        <QrScannerModal
          title="Confirm delivery"
          description={`Scan the customer's QR code for ${scanOrder.tracking_code || scanOrder.id}.`}
          onClose={() => setScanOrder(null)}
          onScan={confirmDelivery}
        />
      )}
    </div>
  );
}
