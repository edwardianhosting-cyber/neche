import { Bike, Activity, ArrowRight } from 'lucide-react';
import type { Order } from '../../types/admin';

type DeliveryProps = {
  orders: Order[];
  changeStatus: (id: string, status: string) => void;
  money: (n: number) => string;
  statusClass: (s: string) => string;
};

export function DeliveryPage({ orders, changeStatus, money, statusClass }: DeliveryProps) {
  return (
    <div className="page-content">
      <div className="stat-grid compact-stats">
        <div className="stat-card"><span>Awaiting dispatch</span><strong>3</strong><small>Ready for pickup</small></div>
        <div className="stat-card"><span>On the way</span><strong>7</strong><small>Across both outlets</small></div>
        <div className="stat-card"><span>Delivered today</span><strong>28</strong><small>Successful handovers</small></div>
        <div className="stat-card"><span>Average delivery</span><strong>32 min</strong><small>From dispatch to customer</small></div>
      </div>
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Dispatch board</h3>
            <p>Orders that need a delivery update</p>
          </div>
          <button className="outline-btn" onClick={() => { }}>
            <Activity size={15} /> Refresh
          </button>
        </div>
        <div className="dispatch-list">
          {orders.filter(o => ['Ready', 'Assigned', 'Picked up', 'Out for delivery'].includes(o.status)).map(o => {
            const next = o.status === 'Assigned' ? 'Picked up' : o.status === 'Picked up' ? 'Out for delivery' : 'Delivered';
            const label = o.status === 'Ready' ? 'Awaiting rider claim' : o.status === 'Assigned' ? 'Confirm pickup' : o.status === 'Picked up' ? 'Start delivery' : 'Mark delivered';
            return (
            <div className="dispatch-row" key={o.id}>
              <div className="dispatch-icon"><Bike size={19} /></div>
              <div className="dispatch-main"><b>{o.id} · {o.customer}</b><small>{o.items} · {o.outlet}</small></div>
              <span className={'status ' + statusClass(o.status)}>{o.status}</span>
              <strong>{money(o.total)}</strong>
              {o.status === 'Ready'
                ? <button className="outline-btn" disabled title="A dispatch rider claims ready orders from the Dispatch portal">{label}</button>
                : <button className="outline-btn" onClick={() => changeStatus(o.id, next)}>{label}</button>}
            </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
