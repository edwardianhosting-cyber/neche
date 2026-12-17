import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { settingsApi } from '../../lib/api';

type ReportsProps = { flash: (msg: string) => void };
const money = (n: unknown) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

type Preset = { label: string; range: () => { from: string; to: string } };
const PRESETS: Preset[] = [
  { label: 'Today', range: () => { const t = new Date(); return { from: iso(t), to: iso(t) }; } },
  { label: 'Last 7 days', range: () => ({ from: iso(new Date(Date.now() - 6 * 86400000)), to: iso(new Date()) }) },
  { label: 'Last 30 days', range: () => ({ from: iso(new Date(Date.now() - 29 * 86400000)), to: iso(new Date()) }) },
  { label: 'This month', range: () => { const t = new Date(); return { from: iso(new Date(t.getFullYear(), t.getMonth(), 1)), to: iso(t) }; } },
  { label: 'Last 12 months', range: () => ({ from: iso(new Date(Date.now() - 364 * 86400000)), to: iso(new Date()) }) },
];

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v) || 0;

export function ReportsPage({ flash }: ReportsProps) {
  const [presetIdx, setPresetIdx] = useState(2);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setData(null);
    const { from, to } = PRESETS[presetIdx].range();
    settingsApi.reports({ from, to })
      .then((report) => { if (!cancelled) setData(report); })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? `Could not load reports: ${err.message}` : 'Could not load reports from the server.');
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [presetIdx]);

  const metrics = (data?.metrics || {}) as Row;
  const byOutlet = ((data?.byOutlet || []) as Row[]);
  const trend = ((data?.trend || []) as Row[]);
  const trendWeekly = ((data?.trendWeekly || []) as Row[]);
  const trendMonthly = ((data?.trendMonthly || []) as Row[]);
  const paymentSummary = (data?.paymentSummary || {}) as Row;
  const payByStatus = ((paymentSummary.byStatus || []) as Row[]);
  const payByMethod = ((paymentSummary.byMethod || []) as Row[]);
  const bestSelling = ((data?.bestSelling || []) as Row[]);
  const customerStats = (data?.customerStats || {}) as Row;
  const range = (data?.range || {}) as Row;

  const cards = useMemo(() => [
    { label: 'Total sales', value: money(metrics.totalSales), note: 'Excludes cancelled orders' },
    { label: 'Total orders', value: String(num(metrics.totalOrders)), note: 'Including cancelled' },
    { label: 'Average order value', value: money(metrics.averageOrderValue), note: 'Per active order' },
    { label: 'Completed orders', value: String(num(metrics.completedOrders)), note: 'Delivered & completed' },
    { label: 'Cancelled orders', value: String(num(metrics.cancelledOrders)), note: 'Cancelled before completion' },
    { label: 'Paid revenue', value: money(paymentSummary.paidRevenue), note: 'Paid + refunded orders' },
    { label: 'Customers in period', value: String(num(customerStats.customers)), note: `${num(customerStats.repeat_customers)} repeat` },
    { label: 'VIP customers', value: String(num(customerStats.vip_customers)), note: '10+ orders (all time basis in range builder)' },
  ], [metrics, paymentSummary, customerStats]);

  const exportCsv = () => {
    if (!data) return;
    const lines: string[][] = [];
    lines.push(['Neche\'s Kitchen report', String(range.from || ''), String(range.to || '')]);
    lines.push(['Metric', 'Value']);
    for (const c of cards) lines.push([c.label, c.value.replace('₦', '')]);
    lines.push([]);
    lines.push(['Daily sales', 'Orders', 'Revenue']);
    for (const t of trend) lines.push([String(t.date), String(num(t.orders)), String(Math.round(num(t.revenue)))]);
    lines.push([]);
    lines.push(['Weekly sales', 'Orders', 'Revenue']);
    for (const t of trendWeekly) lines.push([String(t.period), String(num(t.orders)), String(Math.round(num(t.revenue)))]);
    lines.push([]);
    lines.push(['Monthly sales', 'Orders', 'Revenue']);
    for (const t of trendMonthly) lines.push([String(t.period), String(num(t.orders)), String(Math.round(num(t.revenue)))]);
    lines.push([]);
    lines.push(['Outlet comparison', 'Orders', 'Revenue', 'Completed', 'Cancelled']);
    for (const o of byOutlet) lines.push([String(o.outlet_name), String(num(o.orders)), String(Math.round(num(o.revenue))), String(num(o.completed_orders)), String(num(o.cancelled_orders))]);
    lines.push([]);
    lines.push(['Payment summary by status', 'Orders', 'Amount']);
    for (const p of payByStatus) lines.push([String(p.status), String(num(p.orders)), String(Math.round(num(p.amount)))]);
    lines.push([]);
    lines.push(['Paid orders by method', 'Orders', 'Amount']);
    for (const p of payByMethod) lines.push([String(p.method), String(num(p.orders)), String(Math.round(num(p.amount)))]);
    lines.push([]);
    lines.push(['Best-selling products', 'Qty sold', 'Revenue']);
    for (const p of bestSelling) lines.push([String(p.name), String(num(p.qty)), String(Math.round(num(p.revenue)))]);
    const csv = lines.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'neches-kitchen-report.csv'; a.click();
    URL.revokeObjectURL(url);
    flash('Report exported to CSV.');
  };

  const trendTable = (title: string, rows: Row[], keyName: string) => (
    <div className="table-wrap">
      <table>
        <thead><tr><th>{title.toUpperCase()}</th><th>ORDERS</th><th>REVENUE</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r[keyName])}><td><b>{String(r[keyName])}</b></td><td>{num(r.orders)}</td><td><b>{money(r.revenue)}</b></td></tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No sales in this period.</p>}
    </div>
  );

  return (
    <div className="page-content">
      <div className="page-actions">
        <div>
          <span className="eyebrow">REPORTS · ANALYTICS</span>
          <h2>Business reports</h2>
          <p>Daily, weekly and monthly sales, outlet comparison, payments, best-sellers and customer statistics. {range.from ? `${String(range.from)} → ${String(range.to)}` : ''}</p>
        </div>
        <button className="outline-btn" onClick={exportCsv} disabled={!data}><Download size={15} /> Export CSV</button>
      </div>

      <div className="category-pills" style={{ marginBottom: 16 }}>
        {PRESETS.map((p, i) => <button key={p.label} className={presetIdx === i ? 'chosen' : ''} onClick={() => setPresetIdx(i)}>{p.label}</button>)}
      </div>

      {loading && <p style={{ color: '#9aaa9f' }}>Loading report…</p>}
      {error && <p className="form-notice">{error}</p>}

      {data && <>
        <div className="stat-grid compact-stats">
          {cards.map((c) => <div className="stat-card" key={c.label}><span>{c.label}</span><strong>{c.value}</strong><small>{c.note}</small></div>)}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginTop: 20 }}>
          <section className="panel table-panel">
            <div className="panel-heading"><div><h3>Daily sales</h3></div></div>
            {trendTable('Date', trend, 'date')}
          </section>
          <section className="panel table-panel">
            <div className="panel-heading"><div><h3>Weekly sales</h3><p>Weeks starting Monday</p></div></div>
            {trendTable('Week of', trendWeekly, 'period')}
          </section>
          <section className="panel table-panel">
            <div className="panel-heading"><div><h3>Monthly sales</h3></div></div>
            {trendTable('Month', trendMonthly, 'period')}
          </section>
          <section className="panel table-panel">
            <div className="panel-heading"><div><h3>Outlet comparison</h3></div></div>
            <div className="table-wrap"><table>
              <thead><tr><th>OUTLET</th><th>ORDERS</th><th>REVENUE</th><th>COMPLETED</th><th>CANCELLED</th></tr></thead>
              <tbody>{byOutlet.map((o) => (<tr key={String(o.outlet_name)}><td><b>{String(o.outlet_name)}</b></td><td>{num(o.orders)}</td><td><b>{money(o.revenue)}</b></td><td>{num(o.completed_orders)}</td><td>{num(o.cancelled_orders)}</td></tr>))}</tbody>
            </table></div>
            {byOutlet.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No outlet sales in this period.</p>}
          </section>
          <section className="panel table-panel">
            <div className="panel-heading"><div><h3>Payment summaries</h3></div></div>
            <p style={{ padding: '0 20px', color: '#9aaa9f' }}>By payment status</p>
            <div className="table-wrap"><table>
              <thead><tr><th>STATUS</th><th>ORDERS</th><th>AMOUNT</th></tr></thead>
              <tbody>{payByStatus.map((p) => (<tr key={String(p.status)}><td><b>{String(p.status)}</b></td><td>{num(p.orders)}</td><td><b>{money(p.amount)}</b></td></tr>))}</tbody>
            </table></div>
            <p style={{ padding: '0 20px', color: '#9aaa9f' }}>Paid orders by method</p>
            <div className="table-wrap"><table>
              <thead><tr><th>METHOD</th><th>ORDERS</th><th>AMOUNT</th></tr></thead>
              <tbody>{payByMethod.map((p) => (<tr key={String(p.method)}><td><b>{String(p.method)}</b></td><td>{num(p.orders)}</td><td><b>{money(p.amount)}</b></td></tr>))}</tbody>
            </table></div>
            {payByStatus.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No payment data in this period.</p>}
          </section>
          <section className="panel table-panel">
            <div className="panel-heading"><div><h3>Best-selling products</h3><p>By quantity sold in period</p></div></div>
            <div className="table-wrap"><table>
              <thead><tr><th>PRODUCT</th><th>QTY</th><th>REVENUE</th></tr></thead>
              <tbody>{bestSelling.map((p) => (<tr key={String(p.name)}><td><b>{String(p.name)}</b></td><td>{num(p.qty)}</td><td><b>{money(p.revenue)}</b></td></tr>))}</tbody>
            </table></div>
            {bestSelling.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No product sales in this period.</p>}
          </section>
        </div>
      </>}
    </div>
  );
}
