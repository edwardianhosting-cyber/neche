import { useEffect, useState } from 'react';
import { ArrowRight, PackageCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { customersApi } from '../../lib/api';

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    if (user?.id) customersApi.me().then(setData).catch(() => {});
  }, [user?.id]);
  if (!user) return <p style={{ padding: 24 }}>Please log in.</p>;
  const orders = data?.orders || [];
  const customer = data?.customer || {};
  return (
    <section className="customer-account-page">
      <header className="customer-account-hero">
        <div>
          <span>YOUR KITCHEN ACCOUNT</span>
          <h1>Welcome back, {user.name.split(' ')[0]}.</h1>
          <p>Everything about your orders, rewards and account details in one place.</p>
        </div>
        <div className="customer-account-avatar">{user.name.charAt(0).toUpperCase()}</div>
      </header>
      <div className="customer-account-stats">
        <article><ShoppingBag size={19} /><span>Total orders</span><strong>{Number(customer.orders_count) || orders.length}</strong></article>
        <article><PackageCheck size={19} /><span>Active orders</span><strong>{Number(customer.active_orders) || 0}</strong></article>
        <article><Sparkles size={19} /><span>Loyalty points</span><strong>Coming soon</strong></article>
      </div>
      <div className="customer-account-panel">
        <div className="customer-account-panel-head">
          <div className="customer-account-panel-copy">
            <h2>Recent orders</h2>
            <p>Your latest orders and their current status.</p>
          </div>
          <Link className="customer-view-all" to="/orders">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {orders.length === 0 ? (
          <div className="customer-account-empty">
            <ShoppingBag size={28} />
            <h3>No orders yet</h3>
            <p>Your first delicious order will appear here.</p>
            <Link className="primary-btn" to="/menu">
              View menu <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {orders.slice(0, 5).map((o: any) => (
              <Link className="customer-order-row" to={`/tracking?code=${o.tracking_code || o.id}`} key={o.id}>
                <span className="customer-order-icon"><ShoppingBag size={16} /></span>
                <span><b>{o.tracking_code || o.id}</b><small>{o.fulfilment} · {o.outlet_name}</small></span>
                <span className={`customer-order-status status-${String(o.status).toLowerCase().replaceAll(' ', '-')}`}>{o.status}</span>
                <strong>₦{Number(o.total).toLocaleString('en-NG')}</strong>
                <ArrowRight size={15} />
              </Link>
            ))}
          </>
        )}
      </div>
      {orders.length > 0 && (
        <Link className="primary-btn" to="/menu" style={{ display: 'block', margin: '20px auto', maxWidth: 'fit-content', textDecoration: 'none' }}>View Menu <ArrowRight size={15} /></Link>
      )}
    </section>
  );
}
