import { useCallback, useEffect, useState } from 'react';
import { Store, Plus, ArrowLeft, Trash2, MapPin, Phone, Clock3, Save, Mail, Archive, RotateCcw, Users } from 'lucide-react';
import { authApi, outletsApi, isUuid } from '../../lib/api';
import type { ApiOrder, ApiOutlet } from '../../lib/api';

type OutletsProps = { setOutlet: (v: string) => void; flash: (msg: string) => void };
type Outlet = { id?: string; name: string; address: string; phone: string; email: string; hours: string; status: string; archived_at?: string | null; delivery_fee?: number | null };
const seed: Outlet[] = [
  { name: 'UI Main Gate', address: 'University of Ibadan, Ibadan, Oyo State', phone: '08000000001', email: '', hours: '8:00 AM – 10:00 PM', status: 'Operating' },
  { name: 'UI Second Gate', address: 'University of Ibadan, Ibadan, Oyo State', phone: '08000000002', email: '', hours: '8:00 AM – 10:00 PM', status: 'Operating' },
];
const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const toOutlet = (o: ApiOutlet): Outlet => ({
  id: o.id, name: o.name, address: o.address, phone: o.phone || '', email: o.email || '',
  hours: o.hours || '8:00 AM – 10:00 PM',
  status: o.archived_at ? 'Archived' : (o.status === 'Closed' ? 'Closed' : 'Operating'),
  archived_at: o.archived_at || null,
});

export function OutletsPage({ setOutlet, flash }: OutletsProps) {
  const [outlets, setOutlets] = useState<Outlet[]>(seed);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [hours, setHours] = useState('8:00 AM – 10:00 PM');
  const [deliveryFee, setDeliveryFee] = useState('');
  // Edit form
  const [editName, setEditName] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editHours, setEditHours] = useState('');
  const [editDeliveryFee, setEditDeliveryFee] = useState('');
  const [editStatus, setEditStatus] = useState('Operating');
  // Stats
  const [stats, setStats] = useState<{ orders: Record<string, unknown>; staff: Record<string, unknown>[]; recent_orders: ApiOrder[] } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [staff, setStaff] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    let cancelled = false;
    outletsApi.list()
      .then((rows) => { if (!cancelled && rows.length) setOutlets(rows.map(toOutlet)); })
      .catch(() => { /* offline seed remains */ });
    authApi.staff().then(setStaff).catch(() => setStaff([]));
    return () => { cancelled = true; };
  }, []);

  const active = outlets.find((o) => o.name === selected);
  const outletChefs = staff.filter((member) => member.role === 'chef');

  const assignChef = async (staffId: string, outletName: string) => {
    try {
      await authApi.assignStaffOutlet(staffId, outletName);
      setStaff((current) => current.map((member) => member.id === staffId ? { ...member, outlet_name: outletName } : member));
      flash('Chef outlet assignment updated.');
    } catch (err) {
      flash('Could not assign outlet: ' + (err instanceof Error ? err.message : 'network error'));
    }
  };

  const loadStats = useCallback(async (outlet: Outlet) => {
    if (!outlet.id || !isUuid(outlet.id)) { setStats(null); return; }
    setStatsLoading(true);
    try {
      const res = await outletsApi.stats(outlet.id);
      setStats(res);
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const openOutlet = (outlet: Outlet) => {
    setSelected(outlet.name);
    setEditName(outlet.name); setEditAddress(outlet.address); setEditPhone(outlet.phone);
    setEditEmail(outlet.email); setEditHours(outlet.hours); setEditStatus(outlet.status); setEditDeliveryFee(outlet.delivery_fee != null ? String(outlet.delivery_fee) : '');
    void loadStats(outlet);
  };

  const add = async () => {
    if (!name.trim() || !address.trim()) { flash('Enter an outlet name and address.'); return; }
    const draft: Outlet = { name: name.trim(), address: address.trim(), phone: phone.trim(), email: email.trim(), hours: hours.trim() || '8:00 AM – 10:00 PM', status: 'Operating' };
    try {
      const created = await outletsApi.create({ name: draft.name, address: draft.address, phone: draft.phone, email: draft.email, hours: draft.hours, delivery_fee: deliveryFee.trim() === '' ? null : Number(deliveryFee) });
      setOutlets((v) => [...v, toOutlet(created)]);
      flash('Outlet added to the backend.');
    } catch (err) {
      setOutlets((v) => [...v, draft]);
      flash('Saved on this device (offline): ' + (err instanceof Error ? err.message : 'network error'));
    }
    setName(''); setAddress(''); setPhone(''); setEmail(''); setHours('8:00 AM – 10:00 PM'); setAdding(false);
  };

  const saveDetails = async (outlet: Outlet) => {
    const body = {
      name: editName.trim() || outlet.name,
      address: editAddress.trim() || outlet.address,
      phone: editPhone.trim(),
      email: editEmail.trim(),
      hours: editHours.trim() || outlet.hours,
      delivery_fee: editDeliveryFee.trim() === '' ? null : Number(editDeliveryFee),
      status: editStatus === 'Archived' ? outlet.status : editStatus,
    };
    if (outlet.id && isUuid(outlet.id)) {
      try {
        const updated = await outletsApi.update(outlet.id, body);
        const mapped = toOutlet(updated);
        setOutlets((v) => v.map((o) => (o.name === outlet.name ? mapped : o)));
        setSelected(mapped.name);
        flash('Outlet information updated.');
        return;
      } catch (err) {
        flash('Update failed: ' + (err instanceof Error ? err.message : 'network error'));
        return;
      }
    }
    setOutlets((v) => v.map((o) => (o.name === outlet.name ? { ...o, ...body } : o)));
    flash('Outlet updated on this device (offline).');
  };

  const archive = async (outlet: Outlet) => {
    if (outlet.id && isUuid(outlet.id)) {
      try {
        const updated = await outletsApi.archive(outlet.id);
        setOutlets((v) => v.map((o) => (o.name === outlet.name ? toOutlet(updated) : o)));
        flash('Outlet archived. Historical orders and sales are preserved.');
        return;
      } catch (err) {
        flash('Archive failed: ' + (err instanceof Error ? err.message : 'network error'));
        return;
      }
    }
    setOutlets((v) => v.map((o) => (o.name === outlet.name ? { ...o, status: 'Archived', archived_at: new Date().toISOString() } : o)));
    flash('Outlet archived on this device (offline).');
  };

  const restore = async (outlet: Outlet) => {
    if (outlet.id && isUuid(outlet.id)) {
      try {
        const updated = await outletsApi.restore(outlet.id);
        setOutlets((v) => v.map((o) => (o.name === outlet.name ? toOutlet(updated) : o)));
        flash('Outlet restored and operating again.');
        return;
      } catch (err) {
        flash('Restore failed: ' + (err instanceof Error ? err.message : 'network error'));
        return;
      }
    }
    setOutlets((v) => v.map((o) => (o.name === outlet.name ? { ...o, status: 'Operating', archived_at: null } : o)));
  };

  const remove = async (outlet: Outlet) => {
    if (outlet.id && isUuid(outlet.id)) {
      try {
        await outletsApi.remove(outlet.id);
      } catch (err) {
        flash('Delete failed: ' + (err instanceof Error ? err.message : 'network error'));
        return;
      }
    }
    setOutlets((v) => v.filter((o) => o.name !== outlet.name));
    setSelected(null);
    flash('Outlet permanently deleted.');
  };

  if (active) return (
    <div className="page-content">
      <button className="outline-btn" onClick={() => setSelected(null)}><ArrowLeft size={15} /> Back to outlets</button>
      <section className="panel outlet-detail-panel">
        <span className="eyebrow">OUTLET MANAGEMENT</span><h2>{active.name}</h2>
        <p>Manage outlet information and operational status. Archiving preserves all historical orders and sales.</p>
        <div className="outlet-detail-grid">
          <div><MapPin /><small>Address</small><b>{active.address}</b></div>
          <div><Phone /><small>Contact number</small><b>{active.phone || 'Not provided'}</b></div>
          <div><Mail /><small>Email</small><b>{active.email || 'Not provided'}</b></div>
          <div><Clock3 /><small>Opening hours</small><b>{active.hours}</b></div>
          <div><Store /><small>Status</small><b>{active.status}{active.archived_at ? ` (since ${new Date(active.archived_at).toLocaleDateString('en-NG')})` : ''}</b></div>
        </div>

        <h3 style={{ marginTop: 20 }}>Edit outlet information</h3>
        <div className="campaign-fields">
          <label><span>Outlet name</span><input value={editName} onChange={(e) => setEditName(e.target.value)} /></label>
          <label><span>Address</span><input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} /></label>
          <label><span>Phone</span><input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} /></label>
          <label><span>Email</span><input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="outlet@…" /></label>
          <label><span>Opening hours</span><input value={editHours} onChange={(e) => setEditHours(e.target.value)} /></label>
          <label><span>Delivery fee (₦, placeholder for Google Maps distance pricing)</span><input type="number" min="0" value={editDeliveryFee} onChange={(e) => setEditDeliveryFee(e.target.value)} placeholder="Leave blank to use global setting" /></label>
          <label><span>Operating status</span>
            <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
              <option>Operating</option><option>Closed</option><option>Archived</option>
            </select>
          </label>
        </div>
        <div className="outlet-detail-actions">
          <button className="primary-btn" onClick={() => void saveDetails(active)}><Save size={15} /> Save changes</button>
          {!active.archived_at
            ? <button className="outline-btn" onClick={() => void archive(active)}><Archive size={15} /> Archive outlet</button>
            : <button className="outline-btn" onClick={() => void restore(active)}><RotateCcw size={15} /> Restore outlet</button>}
          <button className="outline-btn danger-action" onClick={() => void remove(active)}><Trash2 size={15} /> Delete permanently</button>
        </div>

        <section className="outlet-chef-assignment">
          <div><h3>Chef outlet assignments</h3><p>Choose the outlet each chef manages. Orders are automatically isolated by this assignment.</p></div>
          {outletChefs.length === 0 ? <p>No chef accounts are available yet.</p> : outletChefs.map((chef) => (
            <div className="outlet-chef-row" key={String(chef.id)}>
              <div><b>{String(chef.name || 'Chef')}</b><small>{String(chef.email || '')}</small></div>
              <select value={String(chef.outlet_name || '')} onChange={(event) => void assignChef(String(chef.id), event.target.value)}>
                <option value="">Not assigned</option>
                {outlets.filter((outlet) => !outlet.archived_at).map((outlet) => <option key={outlet.name}>{outlet.name}</option>)}
              </select>
            </div>
          ))}
        </section>
      </section>

      <section className="panel table-panel" style={{ marginTop: 20 }}>
        <div className="panel-heading"><div><h3>Outlet performance</h3><p>Live totals for {active.name}</p></div></div>
        {statsLoading && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Loading outlet performance…</p>}
        {stats && (
          <>
            <div className="stat-grid compact-stats" style={{ padding: '0 20px' }}>
              <div className="stat-card"><span>Number of orders</span><strong>{Number(stats.orders.total_orders) || 0}</strong><small>{Number(stats.orders.completed_orders) || 0} completed · {Number(stats.orders.cancelled_orders) || 0} cancelled</small></div>
              <div className="stat-card"><span>Total sales</span><strong>{money(Number(stats.orders.total_sales) || 0)}</strong><small>Excludes cancelled orders</small></div>
              <div className="stat-card"><span>Staff assigned</span><strong>{stats.staff.length}</strong><small>{stats.staff.filter((s) => s.active !== false).length} active</small></div>
            </div>
            {stats.staff.length > 0 && (
              <p style={{ padding: '0 20px', color: '#9aaa9f', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <Users size={15} />
                {stats.staff.map((s) => `${String(s.name)} (${String(s.role)})`).join(' · ')}
              </p>
            )}
            <div className="panel-heading" style={{ marginTop: 12 }}><div><h3>Recent orders</h3></div></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th></tr></thead>
                <tbody>
                  {stats.recent_orders.map((o) => (
                    <tr key={o.id}>
                      <td><b>{o.tracking_code || o.id}</b></td>
                      <td>{o.customer_name}</td>
                      <td>{Array.isArray(o.items) ? (o.items as Record<string, unknown>[]).map((i) => `${i.qty ?? 1}× ${String(i.name ?? 'Item')}`).join(', ') : String(o.items || '')}</td>
                      <td><b>{money(Number(o.total) || 0)}</b></td>
                      <td><span className={'status ' + String(o.status).toLowerCase().replace(/ /g, '-')}>{o.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {stats.recent_orders.length === 0 && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>No orders for this outlet yet.</p>}
          </>
        )}
        {!statsLoading && !stats && <p style={{ padding: '0 20px 18px', color: '#9aaa9f' }}>Performance loads from the server for saved outlets.</p>}
      </section>
    </div>
  );

  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">LOCATIONS</span><h2>Manage outlets</h2><p>Add locations, update outlet information, archive outlets and control operating status.</p></div>
        <button className="primary-btn" onClick={() => setAdding((v) => !v)}><Plus size={16} /> Add outlet</button>
      </div>
      {adding && (
        <section className="panel outlet-add-form">
          <h3>New outlet</h3>
          <div className="campaign-fields">
            <label><span>Outlet name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. UI Third Gate" /></label>
            <label><span>Address</span><input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full outlet address" /></label>
            <label><span>Phone</span><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact number" /></label>
            <label><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="outlet email" /></label>
            <label><span>Opening hours</span><input value={hours} onChange={(e) => setHours(e.target.value)} /></label>
          <label><span>Delivery fee (₦, optional)</span><input type="number" min="0" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} placeholder="Leave blank for global default" /></label>
          </div>
          <button className="primary-btn" onClick={() => void add()}>Save outlet</button>
        </section>
      )}
      <div className="outlet-cards">
        {outlets.map((o, i) => (
          <div className="outlet-card" key={o.id || o.name}>
            <div className={'outlet-photo ' + (i % 2 ? 'photo-two' : 'photo-one')}><Store size={30} /><span>{String(i + 1).padStart(2, '0')}</span></div>
            <div className="outlet-card-copy">
              <span className="live-pill"><span>●</span> {o.status}</span><h3>{o.name}</h3><p>{o.address}</p>
              <div className="outlet-metrics">
                <div><small>Contact</small><b>{o.phone || 'Not set'}</b></div>
                <div><small>Email</small><b>{o.email || 'Not set'}</b></div>
                <div><small>Opening hours</small><b>{o.hours}</b></div>
              </div>
              <button className="outline-btn" onClick={() => openOutlet(o)}>Manage outlet <span>→</span></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
