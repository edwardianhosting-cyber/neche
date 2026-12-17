import { useEffect, useState } from 'react';
import { Camera, Save, Power, Mail, Phone, Lock, MapPin, ShieldCheck, UserRound, Check } from 'lucide-react';
import { authApi, uploadsApi, resolveImageUrl } from '../../../../lib/api';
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
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setOnline(Boolean(user.online_status));
    }
    authApi.me().then((res) => {
      if (cancelled) return;
      setName(res.user.name || '');
      setPhone(res.user.phone || '');
      setOnline(Boolean(res.user.online_status));
    }).catch(() => { /* keep form usable with stored user */ });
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

  const initials = (user?.name || 'NK').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const profileImage = avatarUrl || resolveImageUrl(user?.profile_image);

  return (
    <div className="page-content rider-profile-page">
      <div className="page-actions">
        <div><span className="eyebrow">DISPATCH · PROFILE</span><h2>Profile & settings</h2><p>Manage your rider details, availability and account security.</p></div>
        <button className={`rider-online ${online ? 'is-online' : ''}`} onClick={() => void toggleOnline()} aria-pressed={online}><Power size={15} /> {online ? 'Online · available for deliveries' : 'Go online'}</button>
      </div>

      <section className="panel rider-profile-identity">
        <div className="profile-header">
          <div className="profile-avatar">
            {profileImage ? <img src={profileImage} alt={`${user?.name || 'Rider'} profile`} /> : <div className="avatar-initials">{initials}</div>}
            <label className="avatar-upload">
              <Camera size={14} /> Change photo
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void uploadAvatar(e.target.files?.[0] || null)} />
            </label>
          </div>
          <div className="profile-info">
            <h3>{user?.name || 'Rider'}</h3>
            <p><Mail size={14} /> {user?.email || ''}</p>
            <p><Phone size={14} /> {user?.phone || 'No phone added'}</p>
            <p><MapPin size={14} /> {user?.outlet_name || 'All outlets'}</p>
          </div>
          <div className="profile-role">
            <span><ShieldCheck size={16} /> {user?.role || 'dispatch'} account</span>
            <span className={`rider-account-status ${online ? 'is-online' : ''}`}><i /> {online ? 'Available' : 'Offline'}</span>
          </div>
        </div>
      </section>

      <div className="rider-profile-grid">
        <section className="panel rider-profile-card">
          <div className="rider-profile-card-heading">
            <span className="rider-profile-icon"><UserRound size={18} /></span>
            <div><h3>Personal information</h3><p>Keep your contact details up to date.</p></div>
          </div>
          <div className="profile-fields">
            <label><span>Full name</span><input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></label>
            <label><span>Phone number</span><input autoComplete="tel" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0800 000 0000" /></label>
            <label className="rider-profile-email"><span>Email address</span><input autoComplete="email" type="email" value={user?.email || ''} disabled /><small>Email is managed by your account administrator.</small></label>
          </div>
          <div className="rider-profile-card-footer">
            <span><Check size={14} /> Changes are saved to your rider account</span>
            <button className="primary-btn" onClick={() => void saveProfile()} disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </section>

        <section className="panel rider-profile-card rider-security-card">
          <div className="rider-profile-card-heading">
            <span className="rider-profile-icon"><Lock size={18} /></span>
            <div><h3>Account security</h3><p>Choose a password you do not use elsewhere.</p></div>
          </div>
          <div className="profile-fields">
            <label><span>Current password</span><input autoComplete="current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Enter current password" /></label>
            <label><span>New password</span><input autoComplete="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" /></label>
          </div>
          <div className="rider-profile-card-footer">
            <span><ShieldCheck size={14} /> Your password is kept private</span>
            <button className="outline-btn" onClick={() => void changePassword()} disabled={!currentPassword || !newPassword}><Lock size={15} /> Update password</button>
          </div>
        </section>
      </div>
    </div>
  );
}
