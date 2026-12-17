import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Undo2, Search } from 'lucide-react';
import { paymentsApi } from '../../lib/api';

type Payment = { id: string; order_id?: string | null; provider?: string; reference?: string | null; amount?: number | string; status?: string; created_at?: string };

const money = (n: number | string | undefined) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const FILTERS = ['All', 'pending', 'paid', 'failed', 'refunded'];

export function PaymentsPage({ flash }: { flash: (m: string) => void }) {
  const [rows, setRows] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [refundingId, setRefundingId] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setRows(await paymentsApi.list() as Payment[]);
    } catch (err) {
      setRows([]);
      setLoadError(err instanceof Error ? err.message : 'Could not load payment records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const mark = async (p: Payment, status: string) => {
    setBusy(true);
    try {
      await paymentsApi.markStatus(p.id, status);
      flash(`Payment ${p.reference || p.id} marked ${status}.`);
      await load();
    } catch (err) {
      flash('Could not update payment: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setBusy(false);
    }
  };

  const refund = async (p: Payment) => {
    const amount = refundAmount.trim() === '' ? undefined : Number(refundAmount);
    if (amount !== undefined && (!Number.isFinite(amount) || amount <= 0 || amount > Number(p.amount))) {
      flash('Refund amount must be greater than zero and no more than the payment total.');
      return;
    }
    setBusy(true);
    try {
      const res = await paymentsApi.refund(p.id, {
        amount,
        reason: refundReason || undefined,
      });
      flash(res.status === 'refunded' ? 'Refund recorded successfully.' : 'Refund processed.');
      setRefundingId(''); setRefundAmount(''); setRefundReason('');
      await load();
    } catch (err) {
      flash('Refund failed: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setBusy(false);
    }
  };

  const reconcile = async () => {
    setBusy(true);
    try {
      const res = await paymentsApi.reconcile();
      flash(`Reconciliation complete: ${res.checked} checked, ${res.paid} paid, ${res.failed} failed, ${res.still_pending} still pending.`);
      await load();
    } catch (err) {
      flash('Reconciliation failed: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setBusy(false);
    }
  };

  const visible = rows.filter((p) =>
    (filter === 'All' || p.status === filter) &&
    `${p.reference || ''} ${p.provider || ''} ${p.order_id || ''} ${p.status || ''}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">PAYMENTS</span><h2>Payment records</h2><p>Transactions from Paystack and manual/POS payments. Statuses come from server-side verification.</p></div>
        <button className="outline-btn" onClick={() => void reconcile()} disabled={busy}><RefreshCw size={15} /> Reconcile pending</button>
      </div>
      <section className="panel table-panel">
        <div className="panel-heading">
          <div><h3>Transactions</h3><p>{rows.length} records</p></div>
          <div className="category-pills">
            {FILTERS.map((f) => <button key={f} className={filter === f ? 'chosen' : ''} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        <div className="searchbox menu-search"><Search size={16} /><input placeholder="Search reference, provider or order..." value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        {loading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Loading payments…</p>}
        {!loading && loadError && <p className="form-notice" style={{ margin: '0 20px 18px' }}>Could not load payment records: {loadError} <button type="button" className="text-btn" onClick={() => void load()}>Try again</button></p>}
        {!loading && !loadError && visible.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No payment records match. Online payments appear here after checkout initializes them.</p>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>REFERENCE</th><th>PROVIDER</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.reference || p.id}</b></td>
                  <td>{p.provider || 'manual'}</td>
                  <td><b>{money(p.amount)}</b></td>
                  <td><span className={'status ' + (p.status === 'paid' ? 'completed' : p.status === 'failed' ? 'cancelled' : 'preparing')}>{p.status || 'pending'}</span></td>
                  <td>{p.created_at ? new Date(p.created_at).toLocaleString('en-NG') : '—'}</td>
                  <td>
                    {p.status === 'pending' && <>
                      <button className="outline-btn" disabled={busy} onClick={() => void mark(p, 'paid')}>Mark paid</button>{' '}
                      <button className="outline-btn" disabled={busy} onClick={() => void mark(p, 'failed')}>Mark failed</button>
                    </>}
                    {p.status === 'paid' && <button className="outline-btn danger-action" disabled={busy} onClick={() => setRefundingId(refundingId === p.id ? '' : p.id)}><Undo2 size={14} /> Refund</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {refundingId && (
          <div className="campaign-fields" style={{ padding: '0 20px 18px' }}>
            <label><span>Refund amount (₦, blank = full)</span><input type="number" min="1" max={Number(rows.find((x) => x.id === refundingId)?.amount) || undefined} step="1" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></label>
            <label><span>Reason</span><input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="e.g. Customer cancelled" /></label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'end' }}>
              <button className="primary-btn" disabled={busy || (refundAmount.trim() !== '' && (!Number.isFinite(Number(refundAmount)) || Number(refundAmount) <= 0 || Number(refundAmount) > (Number(rows.find((x) => x.id === refundingId)?.amount) || 0)))} onClick={() => { const p = rows.find((x) => x.id === refundingId); if (p) void refund(p); }}>Confirm refund</button>
              <button className="outline-btn" disabled={busy} onClick={() => setRefundingId('')}>Cancel</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
