import { useEffect, useMemo, useState } from 'react';
import { CircleDollarSign, Download } from 'lucide-react';
import { ordersApi } from '../../../../lib/api';

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');

export function RiderEarningsPage({ flash }: { flash: (m: string) => void }) {
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    ordersApi.riderStats()
      .then((res) => { if (!cancelled) setSummary(res.summary); })
      .catch(() => { if (!cancelled) setError('Could not load earnings from the server.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const num = (k: string) => Number(summary?.[k]) || 0;
  const exportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Completed deliveries (all time)', String(num('completed_deliveries'))],
      ['Completed today', String(num('completed_today'))],
      ['Delivery fees earned (today)', String(Math.round(num('earnings_today')))],
      ['Delivery fees earned (all time)', String(Math.round(num('earnings_delivery_fees')))],
      ['Value of completed orders', String(Math.round(num('completed_value')))],
      ['Cancelled deliveries', String(num('cancelled_deliveries'))],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'my-earnings.csv'; a.click();
    URL.revokeObjectURL(url);
    flash('Earnings summary downloaded.');
  };

  const cards = useMemo(() => [
    { label: "Today's delivery fees", value: money(num('earnings_today')), note: 'From deliveries completed today' },
    { label: 'Total delivery fees earned', value: money(num('earnings_delivery_fees')), note: 'All completed deliveries' },
    { label: 'Completed deliveries today', value: String(num('completed_today')), note: 'Successful drop-offs today' },
    { label: 'Completed deliveries (all time)', value: String(num('completed_deliveries')), note: 'Delivered and completed orders' },
    { label: 'Active deliveries', value: String(num('active_deliveries')), note: 'Assigned, picked up or out for delivery' },
    { label: 'Value of completed orders', value: money(num('completed_value')), note: 'Customer order totals you delivered' },
  ], [summary]);

  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · EARNINGS</span><h2>Earnings</h2><p>Computed live from your completed deliveries and their delivery fees.</p></div>
        <button className="outline-btn" onClick={exportCsv} disabled={!summary}><Download size={15} /> Download summary (CSV)</button>
      </div>
      {loading && <p style={{ color: '#9aaa9f' }}>Loading earnings…</p>}
      {error && <p className="form-notice">{error}</p>}
      {summary && (
        <div className="stat-grid compact-stats">
          {cards.map((c) => (
            <div className="stat-card" key={c.label}><span>{c.label}</span><strong>{c.value}</strong><small>{c.note}</small></div>
          ))}
        </div>
      )}
      <div className="rider-payout-note" style={{ marginTop: 20 }}>
        <CircleDollarSign size={20} />
        <span><b>How earnings are calculated</b><small>Each completed delivery earns the delivery fee charged on that order. Payouts are settled by management from this summary.</small></span>
      </div>
    </div>
  );
}
