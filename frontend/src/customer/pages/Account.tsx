import { useEffect, useState } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { authApi } from '../../lib/api';
import { Lock, Mail, ShieldCheck, User, Phone } from 'lucide-react';

export function AccountPage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    try {
      await authApi.changePassword(curPw, newPw);
      setPwMsg('Password changed.');
      setCurPw(''); setNewPw('');
    } catch (err) { setPwMsg(err instanceof Error ? err.message : 'Failed.'); }
  };

  useEffect(() => {
    if (user) { setName(user.name || ''); setPhone(user.phone || ''); }
  }, [user]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setMsg('');
    try {
      await authApi.updateMe({ name, phone });
      await refreshUser();
      setMsg('Profile updated.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally { setSaving(false); }
  };

  if (!user) return <p style={{ padding: 24 }}>Please log in.</p>;

  return (
    <section className="customer-account-page">
      <header className="customer-account-heading"><span>ACCOUNT SETTINGS</span><h1>My profile</h1><p>Keep your contact details and account security up to date.</p></header>
      <div className="customer-account-grid">
        <form className="customer-account-panel customer-account-form" onSubmit={save}>
          <div className="customer-account-form-heading"><span><User size={18} /></span><div><h2>Personal details</h2><p>Used for order updates and checkout.</p></div></div>
          <label><span>Full name</span><div><User size={15} /><input value={name} onChange={e => setName(e.target.value)} required autoComplete="name" /></div></label>
          <label><span>Phone number</span><div><Phone size={15} /><input value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" placeholder="0800 000 0000" /></div></label>
          <label><span>Email address</span><div><Mail size={15} /><input value={user.email} disabled /></div></label>
          <button className="primary-btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile changes'}</button>
          {msg && <p className="customer-account-message" role="status">{msg}</p>}
        </form>
        <form className="customer-account-panel customer-account-form" onSubmit={changePw}>
          <div className="customer-account-form-heading"><span><ShieldCheck size={18} /></span><div><h2>Password & security</h2><p>Use at least 8 characters.</p></div></div>
          <label><span>Current password</span><div><Lock size={15} /><input type="password" value={curPw} onChange={e => setCurPw(e.target.value)} required autoComplete="current-password" /></div></label>
          <label><span>New password</span><div><Lock size={15} /><input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} required minLength={8} autoComplete="new-password" /></div></label>
          <button className="primary-btn" type="submit">Update password</button>
          {pwMsg && <p className="customer-account-message" role="status">{pwMsg}</p>}
        </form>
      </div>
    </section>
  );
}
