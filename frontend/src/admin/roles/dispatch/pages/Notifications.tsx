import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationsApi } from '../../../../lib/api';
import type { ApiNotification } from '../../../../lib/api';

export function RiderNotificationsPage({ flash }: { flash: (m: string) => void }) {
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await notificationsApi.list());
      setError('');
    } catch {
      setError('Could not load notifications from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const markAll = async () => {
    try {
      await notificationsApi.markAllRead();
      await load();
      flash('All notifications marked as read.');
    } catch {
      flash('Could not mark notifications as read.');
    }
  };

  const open = async (n: ApiNotification) => {
    if (!n.read_at) {
      try { await notificationsApi.markRead(n.id); } catch { /* noop */ }
      setItems((old) => old.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    }
  };

  const unread = items.filter((n) => !n.read_at).length;
  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · NOTIFICATIONS</span><h2>Notifications</h2><p>New ready orders, assignments and delivery updates for riders.</p></div>
        <button className="outline-btn" onClick={() => void markAll()} disabled={unread === 0}><CheckCheck size={15} /> Mark all read ({unread})</button>
      </div>
      <section className="panel table-panel">
        {loading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Loading notifications…</p>}
        {error && <p className="form-notice" style={{ margin: '0 20px 18px' }}>{error}</p>}
        {!loading && items.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No notifications yet. New ready orders will appear here.</p>}
        {items.map((n) => (
          <button key={n.id} className="customer-row customer-row--link" style={{ width: '100%', textAlign: 'left' }} onClick={() => void open(n)}>
            <div className="customer-avatar"><Bell size={16} /></div>
            <div className="customer-name">
              <b>{n.title}</b>
              <small>{n.message}</small>
            </div>
            <span>{n.created_at ? new Date(n.created_at).toLocaleString('en-NG') : ''}</span>
            <span className="loyalty-tag">{n.read_at ? 'Read' : 'Unread'}</span>
          </button>
        ))}
      </section>
    </div>
  );
}
