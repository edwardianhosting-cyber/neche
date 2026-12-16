import { useEffect, useState } from 'react';
import { Camera, Save, Power } from 'lucide-react';
import { authApi, uploadsApi } from '../../../../lib/api';
import { useAuth } from '../../../../lib/AuthContext';

export function RiderProfilePage({ flash }: { flash: (m: string) => void }) {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [online, setOnline] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    authApi.me().then((res) => {
      if (cancelled) return;
      setName(res.user.name || '');
      setPhone(res.user.phone || '');
      setOnline(Boolean(res.user.online_status));
    }).catch(() => { /* keep form usable with stored user */ });
    if (user) { setName(user.name || ''); setPhone(user.phone || ''); setOnline(Boolean(user.online_status)); }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await authApi.updateMe({ name, phone });
      await refreshUser();
      flash('Profile saved.');
    } catch (err) {
      flash('Could not save profile: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setSaving(false);
    }
  };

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

  const changePassword = async () => {
    if (newPassword.length < 8) { flash('New password must be at least 8 characters.'); return; }
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword(''); setNewPassword('');
      flash('Password changed successfully.');
    } catch (err) {
      flash('Could not change password: ' + (err instanceof Error ? err.message : 'network error'));
    }
  };

  const uploadAvatar = async (file: File | null) => {
    if (!file) return;
    try {
      const res = await uploadsApi.profileImage(file);
      setAvatarUrl(res.url);
      flash('Profile image uploaded.');
    } catch (err) {
      flash('Upload failed: ' + (err instanceof Error ? err.message : 'network error'));
    }
  };

  return (
    <div className="page-content">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · PROFILE</span><h2>Profile & settings</h2><p>Your rider account, availability and security.</p></div>
        <button className={`rider-online ${online ? 'is-online' : ''}`} onClick={() => void toggleOnline()}><i /> {online ? 'Online' : 'Go online'} <Power size={15} /></button>
      </div>
      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-heading"><div><h3>Rider profile</h3><p>Role: {user?.role || 'dispatch'} · Outlet: {user?.outlet_name || 'All outlets'}</p></div></div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="customer-avatar" style={{ width: 72, height: 72, overflow: 'hidden' }}>
            {avatarUrl ? <img src={avatarUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (user?.name || 'NK').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
          </div>
          <label className="outline-btn" style={{ cursor: 'pointer' }}>
            <Camera size={15} /> Upload profile image
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void uploadAvatar(e.target.files?.[0] || null)} />
          </label>
        </div>
        <div className="campaign-fields" style={{ marginTop: 16 }}>
          <label><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label><span>Phone</span><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0800 000 0000" /></label>
          <label><span>Email</span><input value={user?.email || ''} disabled /></label>
        </div>
        <button className="primary-btn" onClick={() => void saveProfile()} disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save profile'}</button>
      </section>
      <section className="panel">
        <div className="panel-heading"><div><h3>Change password</h3><p>Use a strong password you do not reuse elsewhere.</p></div></div>
        <div className="campaign-fields">
          <label><span>Current password</span><input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
          <label><span>New password</span><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" /></label>
        </div>
        <button className="outline-btn" onClick={() => void changePassword()}>Change password</button>
      </section>
    </div>
  );
}
