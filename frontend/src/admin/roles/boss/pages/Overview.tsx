import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { mapApiOrder, outletsApi, settingsApi } from '../../../../lib/api';
import type { ApiOrder } from '../../../../lib/api';
import { OutletSelect } from '../../../../admin/components/OutletSelect';
import { DateRangePicker } from '../../../../admin/components/DateRangePicker';
import type { DateRange } from '../../../../admin/components/DateRangePicker';
import { OrdersTable } from '../../../../admin/pages/OrdersTable';

type BossPortalProps = { flash: (msg: string) => void };

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayOffset = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return isoDay(d);
};
const lastDays = (days: number): DateRange => ({ from: dayOffset(-(days - 1)), to: dayOffset(0) });
const thisMonth = (): DateRange => {
  const now = new Date();
  return { from: isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: isoDay(now) };
};

type OutletPerf = { outlet_name: string; orders: number; total_orders?: number; revenue: number | string; avg_order?: number | string; completed_orders?: number; cancelled_orders?: number };
type TrendRow = { date: string; orders: number; revenue: number | string; completed_orders?: number; cancelled_orders?: number };
type Report = {
  metrics?: { totalSales?: number; totalOrders?: number; averageOrderValue?: number; completedOrders?: number; cancelledOrders?: number };
  byOutlet?: OutletPerf[];
  trend?: TrendRow[];
  customerStats?: { customers?: number; repeat_customers?: number; new_customers?: number; regular_customers?: number; vip_customers?: number };
  recentOrders?: ApiOrder[];
};

export function BossPortal({ flash }: BossPortalProps) {
  const [selectedOutlet, setSelectedOutlet] = useState('All outlets');
  const [outletNames, setOutletNames] = useState<string[]>(['UI Main Gate', 'UI Second Gate']);
  const [range, setRange] = useState<DateRange>(() => lastDays(7));
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    outletsApi.list()
      .then((res) => {
        if (cancelled) return;
        const names = (res as { name: string }[]).map((o) => o.name).filter(Boolean);
        if (names.length) setOutletNames(names);
      })
      .catch(() => { /* keep the two known outlets; analytics below still load live */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!range) return;
    let cancelled = false;
    setLoading(true);
    settingsApi.reports({
      from: range.from,
      to: range.to,
      outlet: selectedOutlet === 'All outlets' ? undefined : selectedOutlet,
    })
      .then((res) => {
        if (cancelled) return;
        setReport(res as Report);
        setLoadError('');
      })
      .catch(() => {
        if (cancelled) return;
        setReport(null);
        setLoadError('Live analytics are unavailable right now. Showing zeroed figures for the selected filters.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [range, selectedOutlet]);

  const metrics = report?.metrics || {};
  const totalSales = Number(metrics.totalSales) || 0;
  const totalOrders = Number(metrics.totalOrders) || 0;
  const avgOrder = Number(metrics.averageOrderValue) || 0;
  const completed = Number(metrics.completedOrders) || 0;
  const cancelledOrders = Number(metrics.cancelledOrders) || 0;
  const outlets = report?.byOutlet || [];
  const maxOutletRevenue = Math.max(1, ...outlets.map((o) => Number(o.revenue) || 0));
  const trend = (report?.trend || []).slice(-31);
  const maxTrendRevenue = Math.max(1, ...trend.map((t) => Number(t.revenue) || 0));
  const customerStats = report?.customerStats || {};
  const recentOrders = useMemo(() => (report?.recentOrders || []).map(mapApiOrder), [report]);

  const presets: { label: string; range: DateRange }[] = [
    { label: 'Today', range: lastDays(1) },
    { label: 'Last 7 days', range: lastDays(7) },
    { label: 'Last 30 days', range: lastDays(30) },
    { label: 'This month', range: thisMonth() },
  ];
  const activePreset = presets.find((p) => p.range?.from === range?.from && p.range?.to === range?.to)?.label;

  const exportReport = () => {
    const rows: (string | number)[][] = [
      ['Neche\'s Kitchen business report'],
      ['Outlet filter', selectedOutlet],
      ['Date from', range?.from || ''],
      ['Date to', range?.to || ''],
      [],
      ['Metric', 'Value'],
      ['Total sales', totalSales],
      ['Total orders', totalOrders],
      ['Average order value', Math.round(avgOrder)],
      ['Completed orders', completed],
      ['Cancelled orders', cancelledOrders],
      [],
      ['Outlet', 'Orders', 'Sales', 'Avg order', 'Completed', 'Cancelled'],
      ...outlets.map((o) => [o.outlet_name, Number(o.orders) || 0, Number(o.revenue) || 0, Math.round(Number(o.avg_order) || 0), Number(o.completed_orders) || 0, Number(o.cancelled_orders) || 0]),
    ];
    const csv = rows.map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `neches-kitchen-report-${range?.from || 'all'}-to-${range?.to || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash('Business report exported for the selected filters.');
  };

  return (
    <div className="page-content">
      <div className="page-actions">
        <div>
          <span className="eyebrow">BOSS · BUSINESS MANAGEMENT</span>
          <h2>Business Overview</h2>
          <p>Real performance from your orders, by outlet and date range.</p>
        </div>
        <button className="primary-btn" onClick={exportReport}>
          <Download size={15} /> Export report
        </button>
      </div>

      <div className="boss-filter-row">
        <OutletSelect value={selectedOutlet} onChange={setSelectedOutlet} outlets={outletNames} />
        <DateRangePicker value={range} onApply={setRange} showPresets placeholder="Select date range" />
        <div className="boss-preset-row">
          {presets.map((p) => (
            <button key={p.label} type="button" className={activePreset === p.label ? 'active' : ''} onClick={() => setRange(p.range)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      {loadError && <p className="form-notice">{loadError}</p>}
      {loading && <p style={{ color: '#9aaa9f' }}>Loading live figures…</p>}

      <div className="stat-grid">
        <div className="stat-card"><span>Total sales</span><strong>{money(totalSales)}</strong><small>Non-cancelled orders in range</small></div>
        <div className="stat-card"><span>Total orders</span><strong>{totalOrders.toLocaleString('en-NG')}</strong><small>All statuses in range</small></div>
        <div className="stat-card"><span>Average order value</span><strong>{money(avgOrder)}</strong><small>Per non-cancelled order</small></div>
        <div className="stat-card"><span>Completed orders</span><strong>{completed.toLocaleString('en-NG')}</strong><small>Delivered and completed</small></div>
        <div className="stat-card"><span>Cancelled orders</span><strong>{cancelledOrders.toLocaleString('en-NG')}</strong><small>Cancelled in range</small></div>
      </div>

      <div className="stat-grid compact-stats" style={{ marginTop: 16 }}>
        <div className="stat-card"><span>Customers in period</span><strong>{Number(customerStats.customers) || 0}</strong><small>Distinct ordering customers</small></div>
        <div className="stat-card"><span>Repeat customers</span><strong>{Number(customerStats.repeat_customers) || 0}</strong><small>More than one order in range</small></div>
        <div className="stat-card"><span>Regular (3–9 orders)</span><strong>{Number(customerStats.regular_customers) || 0}</strong><small>In this period</small></div>
        <div className="stat-card"><span>VIP (10+ orders)</span><strong>{Number(customerStats.vip_customers) || 0}</strong><small>In this period</small></div>
      </div>

      <section className="panel" style={{ marginTop: 20 }}>
        <div className="panel-heading">
          <div><h3>Sales trend</h3><p>Daily sales for the selected outlet and date range.</p></div>
        </div>
        {trend.length ? (
          <div className="boss-trend">
            {trend.map((t) => {
              const revenue = Number(t.revenue) || 0;
              return (
                <div className="boss-trend__col" key={String(t.date)}>
                  <b>{money(revenue)}</b>
                  <div className="boss-trend__bar" style={{ height: `${Math.max(3, Math.round((revenue / maxTrendRevenue) * 120))}px` }} />
                  <small>{String(t.date).slice(5)}</small>
                </div>
              );
            })}
          </div>
        ) : <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No sales recorded for these filters yet.</p>}
      </section>

      <section className="panel table-panel" style={{ marginTop: 20 }}>
        <div className="panel-heading">
          <div>
            <h3>Outlet Performance</h3>
            <p>Sales and order comparison by location for the selected range.</p>
          </div>
          <button className="outline-btn" onClick={exportReport}>
            <Download size={15} /> Download
          </button>
        </div>
        <div className="report-bars">
          {outlets.map((o) => (
            <div key={o.outlet_name} className="report-row">
              <div className="report-info">
                <div>
                  <b>{o.outlet_name}</b>
                  <small>{Number(o.completed_orders) || 0} completed · {Number(o.cancelled_orders) || 0} cancelled</small>
                </div>
                <div className="mini-bar">
                  <i style={{ width: `${Math.round(((Number(o.revenue) || 0) / maxOutletRevenue) * 100)}%` }} />
                </div>
              </div>
              <div className="report-metrics">
                <div><small>Orders</small><strong>{Number(o.orders) || 0}</strong></div>
                <div><small>Sales</small><strong>{money(Number(o.revenue) || 0)}</strong></div>
                <div><small>Avg order</small><strong>{money(Number(o.avg_order) || 0)}</strong></div>
              </div>
            </div>
          ))}
          {outlets.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No outlet sales for these filters yet.</p>}
        </div>
      </section>

      <section className="panel table-panel" style={{ marginTop: 20 }}>
        <div className="panel-heading">
          <div><h3>Recent orders</h3><p>Latest orders in the selected outlet and date range.</p></div>
        </div>
        <OrdersTable orders={recentOrders} readOnly />
      </section>
    </div>
  );
}
