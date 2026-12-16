import type { Order } from '../../types/admin';
type OrdersTableProps = { orders: Order[]; onStatus?: (id: string, status: string) => void; readOnly?: boolean; onSelect?: (order: Order) => void; };
const money = (n: number) => '₦' + n.toLocaleString('en-NG');
const statusClass = (s: string) => s.toLowerCase().replaceAll(' ', '-');
const formatDate = (value?: string) => {
  if (!value) return '—';
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};
export function OrdersTable({ orders, onSelect }: OrdersTableProps) {
 return <div className="table-wrap"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PHONE</th><th>ITEMS</th><th>OUTLET</th><th>TOTAL</th><th>PAYMENT</th><th>DATE &amp; TIME</th><th>STATUS</th></tr></thead>
 <tbody>{orders.map(o=><tr key={o.id} onClick={onSelect ? () => onSelect(o) : undefined} style={onSelect ? { cursor: 'pointer' } : undefined} title={onSelect ? 'Click to inspect order' : undefined}><td><b className="order-id">{o.tracking_code || o.id}</b><small className="channel">{o.channel}</small></td><td><b className="order-customer-name">{o.customer}</b>{o.email && <small className="channel">{o.email}</small>}</td><td>{o.phone || '—'}</td><td className="items-cell">{o.items}</td><td>{o.outlet}</td><td><b>{money(o.total)}</b></td><td>{o.payment_status || 'unpaid'}{o.payment_method && <small className="channel">{o.payment_method}</small>}</td><td>{formatDate(o.date)}<small className="channel">{o.time}</small></td><td><span className={'status '+statusClass(o.status)}>{o.status}</span></td></tr>)}</tbody></table>
 {orders.length===0&&<div className="empty-table">No orders match these filters.</div>}</div>;
}
