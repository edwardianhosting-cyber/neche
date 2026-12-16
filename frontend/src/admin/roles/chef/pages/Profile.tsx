import { useEffect, useState } from 'react';
import { Camera, Lock, Mail, MapPin, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import { authApi, uploadsApi } from '../../../../lib/api';
import { useAuth } from '../../../../lib/AuthContext';

export function ChefProfilePage({ flash }: { flash: (m: string) => void }) {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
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
      setAvatarUrl(res.user.profile_image || '');
    }).catch(() => { /* keep form usable with stored user */ });
    if (user) { setName(user.name || ''); setPhone(user.phone || ''); setAvatarUrl(user.profile_image || ''); }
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
      await authApi.updateMe({ profile_image: res.url });
      await refreshUser();
      flash('Profile image uploaded.');
    } catch (err) {
      flash('Upload failed: ' + (err instanceof Error ? err.message : 'network error'));
    }
  };

  return (
    <div className="page-content chef-profile-page">
      <div className="chef-page-heading">
        <div><span className="chef-kicker">CHEF · PROFILE</span><h2>Profile & settings</h2><p>Manage your account and assigned outlet.</p></div>
      </div>
      <div className="chef-profile-layout">
        <section className="chef-profile-card">
          <div className="chef-profile-identity">
            <div className="chef-profile-avatar">
              {avatarUrl ? <img src={avatarUrl} alt="Chef profile" /> : (user?.name || 'NK').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
            </div>
            <div><span>CHEF ACCOUNT</span><h3>{user?.name || 'Chef'}</h3><p>{user?.email || ''}</p></div>
          </div>
          <label className="chef-profile-upload"><Camera size={15} /> Change profile photo
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void uploadAvatar(e.target.files?.[0] || null)} />
          </label>
          <div className="chef-profile-outlet"><MapPin size={18} /><div><span>ASSIGNED OUTLET</span><b>{user?.outlet_name || 'Not assigned'}</b><small>Assigned by your boss. Contact them if this needs to change.</small></div></div>
        </section>

        <section className="chef-profile-card chef-profile-form">
          <div className="chef-profile-section-heading"><span><UserIcon size={17} /></span><div><h3>Personal details</h3><p>Keep your contact information current.</p></div></div>
          <label><span>Full name</span><div><UserIcon size={15} /><input value={name} onChange={(e) => setName(e.target.value)} /></div></label>
          <label><span>Phone number</span><div><ShieldCheck size={15} /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0800 000 0000" /></div></label>
          <label><span>Email address</span><div><Mail size={15} /><input value={user?.email || ''} disabled /></div></label>
          <button className="chef-profile-save" onClick={() => void saveProfile()} disabled={saving}><Save size={15} /> {saving ? 'Saving…' : 'Save profile'}</button>
        </section>

        <section className="chef-profile-card chef-profile-form">
          <div className="chef-profile-section-heading"><span><Lock size={17} /></span><div><h3>Password & security</h3><p>Use at least 8 characters.</p></div></div>
          <label><span>Current password</span><div><Lock size={15} /><input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></div></label>
          <label><span>New password</span><div><Lock size={15} /><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" /></div></label>
          <button className="chef-profile-password" onClick={() => void changePassword()}><ShieldCheck size={15} /> Change password</button>
        </section>
      </div>
    </div>
  );
}
