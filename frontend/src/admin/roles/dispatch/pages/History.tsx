import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { ordersApi, mapApiOrder } from '../../../../lib/api';

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');

export function RiderHistoryPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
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

  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · HISTORY</span><h2>Delivery history</h2><p>Your completed and cancelled deliveries. Filter by date range.</p></div>
        <button className="outline-btn" onClick={() => { setFrom(''); setTo(''); }}>Clear dates</button>
      </div>
      <section className="panel table-panel">
        <div className="campaign-fields" style={{ padding: '0 20px' }}>
          <label><span>From</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label><span>To</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <label><span>Search</span><input placeholder="Customer or order (filters loaded rows)" onChange={(e) => {
            const q = e.target.value.toLowerCase();
            if (!q) { void load(); return; }
            setRows((old) => old.filter((o) => `${o.tracking_code} ${o.customer} ${o.outlet}`.toLowerCase().includes(q)));
          }} /></label>
        </div>
        {loading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}><Search size={14} /> Loading your history…</p>}
        {error && <p className="form-notice" style={{ margin: '0 20px 18px' }}>{error}</p>}
        {!loading && !error && rows.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No deliveries in this period yet.</p>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>OUTLET</th><th>DATE</th><th>STATUS</th><th>ORDER VALUE</th><th>DELIVERY FEE</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.tracking_code || o.id}</b></td>
                  <td>{o.customer}</td>
                  <td>{o.outlet}</td>
                  <td>{o.date}</td>
                  <td><span className={'status ' + o.status.toLowerCase().replace(/ /g, '-')}>{o.status}</span></td>
                  <td><b>{money(o.total)}</b></td>
                  <td>{money(o.delivery_fee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ padding: '0 20px 18px', color: '#9aaa9f', display: 'flex', gap: 8, alignItems: 'center' }}>
          <CheckCircle2 size={15} /> Earnings per completed delivery are based on the delivery fee charged on the order.
        </p>
      </section>
    </div>
  );
}
