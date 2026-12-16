import { useCallback, useEffect, useState } from 'react';
import { Search, ScrollText, Mail } from 'lucide-react';
import { auditApi } from '../../lib/api';

type LogRow = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined ? '—' : String(v));
const fmtDate = (v: unknown) => (v ? new Date(String(v)).toLocaleString('en-NG') : '—');

export function AuditPage({ flash }: { flash: (m: string) => void }) {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [action, setAction] = useState('');
  const [actorRole, setActorRole] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [emailData, setEmailData] = useState<{ logs: LogRow[]; jobs: LogRow[] } | null>(null);
  const LIMIT = 50;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditApi.list({
        limit: LIMIT, offset,
        action: action || undefined,
        actor_role: actorRole || undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setLogs(res.logs);
      setTotal(res.total);
    } catch {
      setLogs([]); setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [offset, action, actorRole, from, to]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    auditApi.emailLogs().then(setEmailData).catch(() => setEmailData(null));
  }, []);

  const exportCsv = () => {
    const header = ['Date', 'Actor role', 'Action', 'Entity', 'Entity ID'];
    const data = logs.map((l) => [fmtDate(l.created_at), str(l.actor_role), str(l.action), str(l.entity), str(l.entity_id)]);
    const csv = [header, ...data].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'audit-logs.csv'; a.click();
    URL.revokeObjectURL(url);
    flash('Audit logs exported.');
  };

  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">SUPER ADMIN · AUDIT</span><h2>Audit logs</h2><p>Important staff and administrator actions across the platform.</p></div>
        <button className="outline-btn" onClick={exportCsv}>Export CSV</button>
      </div>

      <section className="panel table-panel" style={{ marginBottom: 20 }}>
        <div className="panel-heading"><div><h3><ScrollText size={16} style={{ verticalAlign: 'middle' }} /> Activity log</h3><p>{total} entries</p></div></div>
        <div className="campaign-fields" style={{ padding: '0 20px' }}>
          <label><span>Search action</span><div className="searchbox" style={{ padding: 0 }}><Search size={14} /><input placeholder="e.g. order.cancel" value={action} onChange={(e) => { setAction(e.target.value); setOffset(0); }} /></div></label>
          <label><span>Actor role</span><select value={actorRole} onChange={(e) => { setActorRole(e.target.value); setOffset(0); }}>
            <option value="">All roles</option><option>super-admin</option><option>boss</option><option>chef</option><option>dispatch</option><option>customer</option><option>system</option>
          </select></label>
          <label><span>From</span><input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setOffset(0); }} /></label>
          <label><span>To</span><input type="date" value={to} onChange={(e) => { setTo(e.target.value); setOffset(0); }} /></label>
        </div>
        {loading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Loading audit logs…</p>}
        {!loading && logs.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No audit entries match these filters.</p>}
        <div className="table-wrap">
          <table>
            <thead><tr><th>DATE</th><th>ACTOR</th><th>ACTION</th><th>ENTITY</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={String(l.id)}>
                  <td>{fmtDate(l.created_at)}</td>
                  <td>{str(l.actor_role) || 'system'}</td>
                  <td><b>{str(l.action)}</b></td>
                  <td>{str(l.entity)} {str(l.entity_id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', gap: 8, padding: '0 20px 18px' }}>
          <button className="outline-btn" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - LIMIT))}>Previous</button>
          <button className="outline-btn" disabled={offset + LIMIT >= total} onClick={() => setOffset(offset + LIMIT)}>Next</button>
        </div>
      </section>

      <section className="panel table-panel">
        <div className="panel-heading"><div><h3><Mail size={16} style={{ verticalAlign: 'middle' }} /> Email delivery</h3><p>Queued jobs and delivery attempts from the email service.</p></div></div>
        {!emailData && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No email activity recorded yet.</p>}
        {emailData && <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>JOB STATUS</th><th>TO</th><th>TEMPLATE</th><th>ATTEMPTS</th><th>CREATED</th><th>LAST ERROR</th></tr></thead>
              <tbody>
                {emailData.jobs.slice(0, 20).map((j) => (
                  <tr key={String(j.id)}>
                    <td><span className="loyalty-tag">{str(j.status)}</span></td>
                    <td>{str(j.to_addr)}</td>
                    <td>{str(j.template)}</td>
                    <td>{str(j.attempts)}</td>
                    <td>{fmtDate(j.created_at)}</td>
                    <td>{str(j.last_error)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {emailData.jobs.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No email jobs queued yet.</p>}
        </>}
      </section>
    </div>
  );
}
