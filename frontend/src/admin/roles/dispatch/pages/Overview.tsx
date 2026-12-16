import { Bike, MapPin, Clock3, Navigation, Phone, CheckCircle2, ChevronRight, PackageCheck, Power, Timer, ArrowUpRight, TrendingUp, Scan } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Order } from '../../../../types/admin';
import { authApi, ordersApi, outletsApi, isUuid } from '../../../../lib/api';
import { useAuth } from '../../../../lib/AuthContext';
import { QrScannerModal } from '../../../../shared/QrScannerModal';

const money = (n: number) => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');

export function DispatchPortal({ flash, orders = [], changeStatus }: { flash: (msg: string) => void; orders?: Order[]; changeStatus?: (id: string, status: string) => void }) {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [online, setOnline] = useState(Boolean(user?.online_status));
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [outletPhones, setOutletPhones] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState('');
  const [scanOrder, setScanOrder] = useState<Order | null>(null);

  useEffect(() => {
    setOnline(Boolean(user?.online_status));
  }, [user?.online_status]);

  useEffect(() => {
    let cancelled = false;
    ordersApi.riderStats()
      .then((res) => { if (!cancelled) setStats(res.summary); })
      .catch(() => { /* stats stay empty until API is reachable */ });
    outletsApi.list()
      .then((rows) => {
        if (cancelled) return;
        const map: Record<string, string> = {};
        for (const o of rows) if (o.phone) map[o.name] = o.phone;
        setOutletPhones(map);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const mine = useMemo(
    () => orders.filter((o) => isUuid(o.id) && String(o.rider_id || '') === String(user?.id || '')),
    [orders, user?.id]
  );
  const active = mine.filter((o) => ['Assigned', 'Picked up', 'Out for delivery'].includes(o.status));
  const current = active.find((o) => o.id === selected) ?? active[0];
  const availableCount = orders.filter((o) => o.status === 'Ready' && o.fulfilment === 'Delivery').length;
  const completedToday = Number(stats?.completed_today) || 0;
  const earningsToday = Number(stats?.earnings_today) || 0;
  const firstName = (user?.name || 'Rider').split(/\s+/)[0];

  const toggleOnline = async () => {
    const next = !online;
    setOnline(next);
    try {
      await authApi.setOnline(next);
      await refreshUser();
      flash(next ? 'You are now online and available for deliveries.' : 'You are now offline.');
    } catch (err) {
      setOnline(!next);
      flash('Could not update status: ' + (err instanceof Error ? err.message : 'network error'));
    }
  };

  const advance = (o: Order) => {
    const next = o.status === 'Assigned' ? 'Picked up' : 'Out for delivery';
    changeStatus?.(o.id, next);
    flash(`Order ${o.tracking_code || o.id} marked ${next}.`);
  };

  const confirmDelivery = async (payload: string) => {
    if (!scanOrder || !isUuid(scanOrder.id)) return;
    try {
      const updated = await ordersApi.confirmQr(scanOrder.id, payload);
      if (!updated.confirmed) throw new Error('The delivery QR code could not be validated.');
      changeStatus?.(updated.order.id, updated.order.status);
      flash(`Delivery confirmed for ${scanOrder.tracking_code || scanOrder.id}.`);
      setScanOrder(null);
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Delivery could not be confirmed.');
    }
  };

  const goToReadyOrders = () => navigate('ready-orders');

  const navigateTo = (o: Order) => {
    const q = encodeURIComponent(`${o.address || o.customer} ${o.outlet} Ibadan`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, '_blank', 'noopener');
  };

  return (
    <div className="page-content rider-workspace">
      <div className="rider-welcome">
        <div><span className="rider-kicker">RIDER WORKSPACE · UI CAMPUS</span><h2>Good day, {firstName} <span>✦</span></h2><p>Stay safe out there. Your deliveries are below.</p></div>
        <button className={`rider-online ${online ? 'is-online' : ''}`} onClick={() => void toggleOnline()}><i /> {online ? 'Online' : 'Go online'} <Power size={15} /></button>
      </div>

      <div className="rider-summary">
        <div className="rider-summary-main">
          <div className="rider-summary-top"><span>Today's earnings (delivery fees)</span><span className="rider-live"><i /> LIVE</span></div>
          <strong>{money(earningsToday)}</strong>
          <div className="rider-summary-foot"><span><TrendingUp size={14} /> From {completedToday} completed today</span><span>Updated just now</span></div>
        </div>
        <div className="rider-summary-stat" onClick={goToReadyOrders} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') goToReadyOrders(); }} style={{ cursor: 'pointer' }} title="View available orders to accept"><span>Available orders</span><strong>{availableCount}</strong><small>Ready for pickup</small></div>
        <div className="rider-summary-stat"><span>Active deliveries</span><strong>{active.length}</strong><small>Assigned to you</small></div>
        <div className="rider-summary-stat"><span>Completed today</span><strong>{completedToday}</strong><small>Successful drop-offs</small></div>
       </div>

       <div className="rider-layout">
        <section className="rider-jobs">
          <div className="rider-section-head"><div><span className="rider-kicker">YOUR TASKS</span><h3>Delivery queue</h3><p>Only deliveries assigned to you are shown here.</p></div><span className="rider-count">{active.length} active</span></div>
          {active.map((o) => (
            <button key={o.id} className={`rider-job ${selected === o.id ? 'selected' : ''}`} onClick={() => setSelected(o.id)}>
              <div className="rider-job-icon"><PackageCheck size={19} /></div>
              <div className="rider-job-copy">
                <div><b>{o.tracking_code || o.id}</b><span className={`rider-status ${o.status.toLowerCase().replace(/ /g, '-')}`}>{o.status}</span></div>
                <strong>{o.customer}</strong>
                <small><MapPin size={12} /> {o.address || 'University of Ibadan'}</small>
                <small><Clock3 size={12} /> {o.time} · {o.item_count || 0} items · from {o.outlet}</small>
              </div>
              <div className="rider-job-price"><b>{money(o.total)}</b><ChevronRight size={17} /></div>
            </button>
          ))}
          {active.length === 0 && <div className="rider-empty"><CheckCircle2 size={26} /><b>All deliveries completed</b><span>Great work. You are all caught up.</span></div>}
        </section>

        <section className="rider-detail">
          <div className="rider-section-head"><div><span className="rider-kicker">DELIVERY DETAILS</span><h3>{current?.tracking_code || current?.id || 'Select a delivery'}</h3><p>Follow the steps and keep the customer updated.</p></div><span className="rider-order-time"><Timer size={14} /> {current?.time || '—'}</span></div>
          {current ? <>
            <div className="rider-map"><div className="map-road road-a" /><div className="map-road road-b" /><div className="map-road road-c" /><div className="map-park">UI CAMPUS</div><div className="map-route" /><div className="map-pin pickup"><span>NK</span></div><div className="map-pin drop"><MapPin size={18} /></div><div className="map-rider"><Bike size={18} /></div><div className="map-legend"><span><i className="pickup-dot" /> Restaurant</span><span><i className="drop-dot" /> Customer</span></div></div>
            <div className="rider-stops">
              <div className="rider-stop"><span className="stop-marker pickup-marker"><Bike size={14} /></span><div><small>PICKUP FROM</small><b>{current.outlet}</b><span>{current.items}</span></div>
                {outletPhones[current.outlet] ? <a href={`tel:${outletPhones[current.outlet]}`} aria-label="Call outlet"><button><Phone size={15} /></button></a> : null}
              </div>
              <div className="rider-stop"><span className="stop-marker drop-marker"><MapPin size={14} /></span><div><small>DELIVER TO</small><b>{current.customer}</b><span>{current.address || 'University of Ibadan'}</span></div>
                {current.phone ? <a href={`tel:${current.phone}`} aria-label="Call customer"><button><Phone size={15} /></button></a> : null}
              </div>
            </div>
            {current.notes && <p><b>Customer notes:</b> {current.notes}</p>}
            <div className="rider-detail-actions">
              <button className="rider-secondary" onClick={() => navigateTo(current)}><Navigation size={16} /> Navigate</button>
              {current.status === 'Out for delivery' ? (
                <button className="rider-primary" disabled={!online} onClick={() => setScanOrder(current)}><Scan size={16} /> Confirm delivery (scan QR) <ArrowUpRight size={16} /></button>
              ) : (
                <button className="rider-primary" disabled={!online} onClick={() => advance(current)}>
                  {current.status === 'Assigned' ? 'Confirm pickup' : 'Mark out for delivery'} <ArrowUpRight size={16} />
                </button>
              )}
            </div>
            {!online && <p className="rider-offline-note">Go online to update delivery progress.</p>}
          </> : <div className="rider-empty"><CheckCircle2 size={26} /><b>Delivery completed</b><span>Select another active delivery.</span></div>}
        </section>
      </div>
      {scanOrder && (
        <QrScannerModal
          title="Confirm delivery"
          description={`Scan the customer's QR code for ${scanOrder.tracking_code || scanOrder.id}.`}
          onClose={() => setScanOrder(null)}
          onScan={confirmDelivery}
        />
      )}
    </div>
  );
}
