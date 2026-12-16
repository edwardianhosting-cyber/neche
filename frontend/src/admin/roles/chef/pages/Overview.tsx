import { useCallback, useEffect, useState } from 'react';
import { Flame, Clock3, Printer, Activity, ChefHat, PackageCheck, ClipboardList } from 'lucide-react';
import type { Order } from '../../../../types/admin';
import { ordersApi } from '../../../../lib/api';
import { QrScannerModal } from '../../../../shared/QrScannerModal';

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const statusClass = (s?: string) => String(s || 'new').toLowerCase().replace(/ /g, '-');

type ActivityRow = Record<string, unknown>;

export function ChefPortal({ flash, orders = [], changeStatus = () => {}, onOrderConfirmed }: { flash: (msg: string) => void; orders?: Order[]; changeStatus?: (id: string, status: string) => void; onOrderConfirmed?: (id: string, status: string) => void }) {
  const active = orders.filter((o) => ['New', 'Preparing'].includes(o.status));
  const recent = orders.slice(0, 8);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [scanOrder, setScanOrder] = useState<Order | null>(null);
  const [scanError, setScanError] = useState('');

  const confirmPickup = useCallback(async (payload: string) => {
    if (!scanOrder) return;
    try {
      const result = await ordersApi.confirmQr(scanOrder.id, payload);
      if (!result.confirmed) throw new Error('The pickup QR code could not be validated.');
      onOrderConfirmed?.(result.order.id, result.order.status);
      flash(`Pickup confirmed for ${scanOrder.tracking_code || scanOrder.id}.`);
      setScanError('');
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Pickup could not be confirmed.');
    }
  }, [flash, onOrderConfirmed, scanOrder]);

  useEffect(() => {
    let cancelled = false;
    ordersApi.activity(12)
      .then((rows) => { if (!cancelled) setActivity(rows); })
      .catch(() => { /* activity panel stays empty offline */ });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="page-content chef-dashboard">
      <div className="chef-page-heading">
        <div>
          <span className="chef-kicker">CHEF · KITCHEN OPERATIONS</span>
          <h2>Kitchen overview</h2>
          <p>Accept orders, manage preparation and hand off ready meals.</p>
        </div>
        <button className="chef-secondary-action" onClick={() => window.print()}><Printer size={15} /> Print tickets</button>
      </div>

      <div className="chef-summary-grid">
        <div className="chef-summary-card chef-summary-new"><ClipboardList size={19} /><span>New orders</span><strong>{orders.filter(o => o.status === 'New').length}</strong><small>Awaiting acceptance</small></div>
        <div className="chef-summary-card chef-summary-preparing"><ChefHat size={19} /><span>Preparing</span><strong>{orders.filter(o => o.status === 'Preparing').length}</strong><small>Currently in the kitchen</small></div>
        <div className="chef-summary-card chef-summary-ready"><Flame size={19} /><span>Ready for dispatch</span><strong>{orders.filter(o => o.status === 'Ready' && o.fulfilment === 'Delivery').length}</strong><small>Waiting for a rider</small></div>
        <div className="chef-summary-card chef-summary-pickup"><PackageCheck size={19} /><span>Pickup orders</span><strong>{orders.filter(o => o.fulfilment === 'Pickup' && o.status === 'Ready').length}</strong><small>Ready for customer pickup</small></div>
      </div>

      <section className="chef-pickup-section">
        <div className="chef-panel-heading"><div><h3>Pickup orders</h3><p>Ready orders waiting for customer collection.</p></div><span>{orders.filter((order) => order.fulfilment === 'Pickup' && order.status === 'Ready').length} ready</span></div>
        <div className="chef-pickup-grid">
          {orders.filter((order) => order.fulfilment === 'Pickup' && order.status === 'Ready').map((order) => (
            <article className="chef-pickup-card" key={order.id}>
              <div><b>{order.tracking_code || order.id}</b><span>{order.customer}</span></div>
              <p>{order.items}</p>
              <div><span>{order.outlet}</span><strong>{money(order.total)}</strong></div>
              <button onClick={() => { setScanError(''); setScanOrder(order); }}><PackageCheck size={15} /> Confirm pickup</button>
            </article>
          ))}
          {orders.filter((order) => order.fulfilment === 'Pickup' && order.status === 'Ready').length === 0 && <p className="chef-panel-empty">No pickup orders are ready yet.</p>}
        </div>
      </section>

      <div className="chef-kanban">
        {['New', 'Preparing'].map((status) => (
          <section className={`chef-kanban-column chef-column-${statusClass(status)}`} key={status}>
            <div className="chef-kanban-heading"><div><span className={'chef-kanban-dot ' + statusClass(status)} /><b>{status}</b></div><em>{active.filter(o => o.status === status).length}</em></div>
            {active.filter(o => o.status === status).map((o) => (
              <article className="chef-order-card" key={o.id}>
                <div className="chef-order-card-head"><b>{o.tracking_code || o.id}</b><small><Clock3 size={12} /> {o.time}</small></div>
                <span className={`chef-fulfilment-badge ${(o.fulfilment || 'Pickup').toLowerCase()}`}>{(o.fulfilment || 'Pickup').toUpperCase()}</span>
                <h4>{o.customer}</h4>
                <p className="chef-order-items">{o.items}</p>
                {o.notes && <p className="chef-order-note"><b>Note:</b> {o.notes}</p>}
                <div className="chef-order-meta"><span>{o.outlet}</span><b>{money(o.total)}</b></div>
                {status === 'New' && <button className="chef-order-action" onClick={() => changeStatus(o.id, 'Preparing')}><ChefHat size={15} /> Accept & start preparing</button>}
                {status === 'Preparing' && <button className="chef-order-action" onClick={() => changeStatus(o.id, 'Ready')}><PackageCheck size={15} /> Mark ready for dispatch</button>}
                {status === 'Ready' && <div className="chef-ready-note"><Flame size={15} /> Ready for dispatch pickup.</div>}
              </article>
            ))}
            {active.filter(o => o.status === status).length === 0 && <div className="chef-empty-column">No {status.toLowerCase()} orders</div>}
          </section>
        ))}
      </div>

      <div className="chef-detail-grid chef-detail-grid-single">
        <section className="chef-panel">
          <div className="chef-panel-heading"><div><h3>Recent orders</h3><p>Latest activity across the kitchen.</p></div></div>
          {recent.length === 0 && <p className="chef-panel-empty">No orders yet.</p>}
          {recent.map((o) => (
            <div className="chef-recent-row" key={o.id}>
              <div><b>{o.tracking_code || o.id}</b><span>{o.customer}</span></div>
              <div><span className={'status ' + statusClass(o.status)}>{o.status}</span><strong>{money(o.total)}</strong></div>
              <small>{o.items} · {o.outlet} · {o.time}</small>
            </div>
          ))}
        </section>

        <section className="chef-panel">
          <div className="chef-panel-heading"><div><h3><Activity size={16} /> Kitchen activity</h3><p>Most recent status changes.</p></div></div>
          {activity.length === 0 && <p className="chef-panel-empty">No recent kitchen activity.</p>}
          {activity.map((a) => (
            <div className="chef-activity-row" key={String(a.event_id)}>
              <div><b>{String(a.tracking_code || a.order_id)}</b><span>{String(a.status)}</span></div>
              <small>{a.created_at ? new Date(String(a.created_at)).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' }) : ''}</small>
              <small>{String(a.actor_name || a.actor_role || '')}{a.note ? ` · ${String(a.note)}` : ''}</small>
            </div>
          ))}
        </section>
      </div>

      <section className="chef-panel chef-completed-panel">
        <div className="chef-panel-heading"><div><h3>Sent to dispatch</h3><p>Orders handed over to dispatch for delivery.</p></div></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>OUTLET</th><th>DATE</th><th>TOTAL</th><th>STATUS</th></tr></thead>
            <tbody>
              {orders.filter(o => o.status === 'Ready' && o.fulfilment === 'Delivery').map((o) => (
                <tr key={o.id}>
                  <td><b className="order-id">{o.tracking_code || o.id}</b></td>
                  <td><b>{o.customer}</b></td>
                  <td>{o.items}</td>
                  <td>{o.outlet}</td>
                  <td>{o.date || '—'}</td>
                  <td><b>{money(o.total)}</b></td>
                  <td><span className="status ready">Ready</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {orders.filter(o => o.status === 'Ready' && o.fulfilment === 'Delivery').length === 0 && <p className="chef-panel-empty">No orders sent to dispatch yet.</p>}
      </section>
      {scanOrder && (
        <QrScannerModal
          title="Confirm customer pickup"
          description={`Scan the QR code for ${scanOrder.tracking_code || scanOrder.id}.`}
          onClose={() => setScanOrder(null)}
          onScan={confirmPickup}
        />
      )}
      {scanError && <p className="qr-scanner-error" role="alert">{scanError}</p>}
    </div>
  );
}
