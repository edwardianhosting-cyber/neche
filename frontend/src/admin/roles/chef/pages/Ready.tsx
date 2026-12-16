import { ArrowRight, Clock3, Flame, PackageCheck } from 'lucide-react';
import type { Order } from '../../../../types/admin';

const money = (value: number) => `₦${Math.round(Number(value) || 0).toLocaleString('en-NG')}`;

export function ChefReadyPage({ orders }: { orders: Order[] }) {
  const readyOrders = orders.filter((order) => order.status === 'Ready' && order.fulfilment === 'Delivery');
  return (
    <div className="page-content chef-ready-page">
      <div className="chef-page-heading">
        <div><span className="chef-kicker">CHEF · DISPATCH HANDOFF</span><h2>Ready for dispatch</h2><p>Review orders that are prepared and waiting for a rider.</p></div>
        <span className="chef-ready-count"><Flame size={15} /> {readyOrders.length} ready</span>
      </div>
      {readyOrders.length === 0 ? (
        <section className="chef-ready-empty"><PackageCheck size={34} /><h3>No orders waiting</h3><p>Orders marked ready from the kitchen overview will appear here.</p></section>
      ) : (
        <div className="chef-ready-grid">
          {readyOrders.map((order) => (
            <article className="chef-ready-card" key={order.id}>
              <div className="chef-ready-card-head"><b>{order.tracking_code || order.id}</b><span><Clock3 size={12} /> {order.time}</span></div>
              <h3>{order.customer}</h3>
              <p>{order.items}</p>
              {order.notes && <div className="chef-order-note"><b>Note:</b> {order.notes}</div>}
              <div className="chef-ready-card-foot"><span>{order.outlet}</span><strong>{money(order.total)}</strong></div>
              <div className="chef-ready-status"><PackageCheck size={15} /> Sent to dispatch <ArrowRight size={14} /></div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
