import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { settingsApi } from '../../lib/api';

type SettingsProps = { flash: (msg: string) => void };

type Promo = { code: string; percent: number; active: boolean };

export function SettingsPage({ flash }: SettingsProps) {
  const [form, setForm] = useState({ businessName: "Neche's Kitchen", email: 'hello@necheskitchen.com.ng', phone: '+234 800 000 0000', website: 'necheskitchen.com.ng', deliveryFee: 1000 as number | string });
  const [promos, setPromos] = useState<Promo[]>([
    { code: 'WELCOME10', percent: 10, active: true },
    { code: 'STUDENT5', percent: 5, active: true },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    settingsApi.get().then((res) => {
      if (cancelled) return;
      const s = res.settings as Record<string, unknown>;
      setForm((prev) => ({
        businessName: String(s.businessName ?? prev.businessName),
        email: String(s.email ?? prev.email),
        phone: String(s.phone ?? prev.phone),
        website: String(s.website ?? prev.website),
        deliveryFee: (s.deliveryFee as number | string) ?? prev.deliveryFee,
      }));
      const stored = s.promoCodes as Promo[] | undefined;
      if (Array.isArray(stored) && stored.length) {
        setPromos(stored.map((p) => ({ code: String(p.code || ''), percent: Number(p.percent) || 0, active: p.active !== false })));
      }
    }).catch(() => { /* defaults remain */ });
    return () => { cancelled = true; };
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const cleanPromos = promos
        .map((p) => ({ code: p.code.trim().toUpperCase(), percent: Math.min(100, Math.max(0, Number(p.percent) || 0)), active: p.active !== false }))
        .filter((p) => p.code);
      await settingsApi.update({ ...form, deliveryFee: Number(form.deliveryFee) || 0, promoCodes: cleanPromos });
      flash('Restaurant profile saved to the backend.');
    } catch (err) {
      flash('Profile saved in this preview only: ' + (err instanceof Error ? err.message : 'network error'));
    } finally { setSaving(false); }
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="page-content">
      <section className="panel settings-panel">
        <div className="panel-heading">
          <div><h3>Restaurant profile</h3><p>Core details used across your customer experience</p></div>
          <button className="outline-btn" onClick={() => void save()} disabled={saving}>
            <Check size={15} /> {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
        <div className="settings-fields">
          <label><span>Business name</span><input value={form.businessName} onChange={set('businessName')} /></label>
          <label><span>Business email</span><input value={form.email} onChange={set('email')} /></label>
          <label><span>Primary phone</span><input value={form.phone} onChange={set('phone')} /></label>
          <label><span>Website</span><input value={form.website} onChange={set('website')} /></label>
          <label><span>Delivery fee (₦)</span><input type="number" min="0" value={form.deliveryFee} onChange={set('deliveryFee')} /></label>
        </div>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading">
          <div><h3>Promo codes</h3><p>Customer checkout discounts (percentage off subtotal), validated by the backend on every order</p></div>
          <button className="outline-btn" onClick={() => setPromos((prev) => [...prev, { code: '', percent: 10, active: true }])}>Add promo code</button>
        </div>
        {promos.length === 0 && <p style={{ color: '#9aaa9f' }}>No promo codes configured.</p>}
        {promos.map((p, i) => (
          <div className="settings-fields" key={i} style={{ alignItems: 'end' }}>
            <label><span>Code</span><input value={p.code} placeholder="e.g. WELCOME10" onChange={(e) => setPromos((prev) => prev.map((x, j) => j === i ? { ...x, code: e.target.value } : x))} /></label>
            <label><span>Discount %</span><input type="number" min="0" max="100" value={p.percent} onChange={(e) => setPromos((prev) => prev.map((x, j) => j === i ? { ...x, percent: Number(e.target.value) } : x))} /></label>
            <label><span>Active</span><input type="checkbox" checked={p.active} onChange={(e) => setPromos((prev) => prev.map((x, j) => j === i ? { ...x, active: e.target.checked } : x))} /></label>
            <button className="outline-btn" onClick={() => setPromos((prev) => prev.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
        <p style={{ color: '#9aaa9f', fontSize: 12 }}>Save changes above to apply. Inactive or unknown codes are rejected at checkout; codes never change the delivery fee.</p>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading">
          <div><h3>Platform connections</h3><p>Wired services for this deployment</p></div>
        </div>
        {[
          ['Frontend hosting', 'Vercel / Docker', 'Website and installable web app'],
          ['Backend API', 'Render / Docker', 'Authentication, orders and business logic'],
          ['Database', 'Neon PostgreSQL', 'Persistent restaurant data'],
          ['Email service', 'Fly.io (planned)', 'Custom transactional email application'],
          ['Communication', 'Bizklux (configure keys)', 'WhatsApp, SMS and supported email automation'],
          ['Payments', 'Manual / gateway (configure)', 'Server-side payment verification endpoint ready'],
        ].map((x) => (
          <div className="connection-row" key={x[0]}>
            <div><b>{x[0]}</b><small>{x[2]}</small></div>
            <span className="connection-provider">{x[1]}</span>
            <span className="connection-pending">See DEPLOYMENT.md</span>
          </div>
        ))}
      </section>
    </div>
  );
}
