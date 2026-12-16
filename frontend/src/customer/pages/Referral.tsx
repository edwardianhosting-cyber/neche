import { useAuth } from '../../lib/AuthContext';

export function ReferralPage() {
  const { user } = useAuth();
  if (!user) return <p style={{ padding: 24 }}>Please log in.</p>;
  const code = user.id?.slice(0, 8) || '';
  const link = `${window.location.origin}/?ref=${code}`;
  return (
    <div style={{ padding: 24, maxWidth: 700, margin: '0 auto' }}>
      <h2>Refer a Friend</h2>
      <p>Your referral code: <b>{code}</b></p>
      <p>Link: {link}</p>
      <button className="primary-btn" onClick={() => navigator.clipboard.writeText(link)}>Copy link</button>
    </div>
  );
}
