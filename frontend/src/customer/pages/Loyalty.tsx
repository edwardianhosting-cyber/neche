import { useEffect, useState } from 'react';
import { customersApi } from '../../lib/api';
import { Gift, Sparkles } from 'lucide-react';

export function LoyaltyPage() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { customersApi.me().then(setData).catch(() => {}); }, []);
  const customer = data?.customer || {};
  const pointsRaw = Number(customer.loyalty_points) || 0;
  const points = 'Coming soon';
  const tier = 'Coming soon';
  return (
    <section className="customer-account-page">
      <header className="customer-account-heading"><span>LOYALTY & REWARDS</span><h1>Your foodie rewards</h1><p>Earn points with every paid order and unlock your next tier.</p></header>
        <div className="customer-loyalty-hero"><div><Sparkles size={22} /><span>CURRENT BALANCE</span><strong>{points}</strong><small>loyalty points</small></div><div className="customer-loyalty-tier"><Gift size={20} /><span>CURRENT TIER</span><strong>{tier}</strong></div></div>
      <div className="customer-account-panel customer-loyalty-progress">
        <h2>How rewards work</h2>
        <p>You earn 1 loyalty point for every ₦100 spent on completed, non-cancelled orders.</p>
        <div className="customer-tier-list">
          <div className={pointsRaw < 500 ? 'active' : ''}><b>Foodie</b><span>0–499 points</span></div>
          <div className={pointsRaw >= 500 && pointsRaw < 1500 ? 'active' : ''}><b>Regular</b><span>500–1,499 points</span></div>
          <div className={pointsRaw >= 1500 ? 'active' : ''}><b>VIP Foodie</b><span>1,500+ points</span></div>
        </div>
      </div>
    </section>
  );
}
