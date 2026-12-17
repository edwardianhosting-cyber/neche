import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, CircleDollarSign, ClipboardList, PackageCheck, RotateCcw, Search } from 'lucide-react';
import { ordersApi, mapApiOrder } from '../../../../lib/api';

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');

export function RiderHistoryPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<ReturnType<typeof mapApiOrder>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ordersApi.riderStats({ from: from || undefined, to: to || undefined });
      setRows(res.history.map(mapApiOrder));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load delivery history');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { void load(); }, [load]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((o) => `${o.tracking_code} ${o.id} ${o.customer} ${o.outlet} ${o.status}`.toLowerCase().includes(q));
  }, [query, rows]);
  const completedRows = rows.filter((o) => ['completed', 'delivered'].includes(o.status.toLowerCase()));
  const summary = [
    { label: 'Deliveries in range', value: String(rows.length), icon: ClipboardList },
    { label: 'Completed', value: String(completedRows.length), icon: PackageCheck },
    { label: 'Delivery fees earned', value: money(completedRows.reduce((total, o) => total + o.delivery_fee, 0)), icon: CircleDollarSign },
  ];

  return (
    <div className="page-content rider-history-page">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · HISTORY</span><h2>Delivery history</h2><p>A clear record of your completed and cancelled deliveries.</p></div>
        <button className="outline-btn rider-history-reset" onClick={() => { setFrom(''); setTo(''); setQuery(''); }} disabled={!from && !to && !query}><RotateCcw size={15} /> Reset filters</button>
      </div>
      <div className="rider-history-summary">
        {summary.map(({ label, value, icon: Icon }) => (
          <div className="rider-history-stat" key={label}>
            <span className="rider-history-stat-icon"><Icon size={17} /></span>
            <div><small>{label}</small><strong>{value}</strong></div>
          </div>
        ))}
      </div>
      <section className="panel rider-history-panel">
        <div className="rider-history-toolbar">
          <div className="rider-history-toolbar-title">
            <span className="rider-history-stat-icon"><CalendarDays size={17} /></span>
            <div><h3>Find a delivery</h3><p>Choose a date range or search by customer, outlet or order number.</p></div>
          </div>
          <div className="rider-history-filters">
            <label><span>From</span><input aria-label="Start date" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
            <label><span>To</span><input aria-label="End date" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
            <label className="rider-history-search"><span>Search history</span><div><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Customer, outlet or order" /></div></label>
          </div>
        </div>
        <div className="rider-history-results">
          <div className="rider-history-results-heading">
            <div><h3>Recent deliveries</h3><p>{loading ? 'Updating your delivery history…' : `${filteredRows.length} ${filteredRows.length === 1 ? 'delivery' : 'deliveries'} shown`}</p></div>
            {loading && <span className="rider-history-loading"><span /> Loading</span>}
          </div>
          {error && <p className="form-notice rider-history-error">{error}</p>}
          {!loading && !error && filteredRows.length === 0 && (
            <div className="rider-history-empty">
              <span><Search size={20} /></span>
              <strong>{rows.length ? 'No matching deliveries' : 'No deliveries in this period'}</strong>
              <p>{rows.length ? 'Try another customer, outlet or order number.' : 'Completed and cancelled orders will appear here.'}</p>
            </div>
          )}
          {filteredRows.length > 0 && (
            <div className="table-wrap rider-history-table-wrap">
              <table>
                <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>OUTLET</th><th>DATE</th><th>STATUS</th><th>ORDER VALUE</th><th>DELIVERY FEE</th></tr></thead>
                <tbody>
                  {filteredRows.map((o) => (
                    <tr key={o.id}>
                      <td><b className="rider-history-order">{o.tracking_code || o.id}</b></td>
                      <td>{o.customer}</td>
                      <td>{o.outlet}</td>
                      <td>{o.date}</td>
                      <td><span className={'status ' + o.status.toLowerCase().replace(/ /g, '-')}>{o.status}</span></td>
                      <td><b>{money(o.total)}</b></td>
                      <td><b className="rider-history-fee">{money(o.delivery_fee)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="rider-history-note"><CheckCircle2 size={15} /><span>Earnings per completed delivery are based on the delivery fee charged on that order.</span></div>
        </div>
      </section>
    </div>
  );
}
