import { ArrowRight, Plus, Wallet, ShoppingBag, CreditCard, Heart, Clock3, MoreHorizontal, ArrowUpRight, Flame, Activity, ArrowDownRight } from 'lucide-react';
import { OrdersTable } from './OrdersTable';
import type { Order } from '../../types/admin';

type DashboardProps = {
  orders: Order[];
  activeTab: string;
  setActiveTab: (v: string) => void;
  changeStatus: (id: string, status: string) => void;
  navigate: (to: string) => void;
};

const money = (n: number) => '₦' + n.toLocaleString('en-NG');

const statCards = [
  { label: 'Total sales', value: '₦284,500', change: '+12.8%', note: 'vs. previous period', icon: Wallet, tone: 'orange' },
  { label: 'Orders received', value: '86', change: '+8.2%', note: 'vs. previous period', icon: ShoppingBag, tone: 'green' },
  { label: 'Average order value', value: '₦3,308', change: '+4.6%', note: 'vs. previous period', icon: CreditCard, tone: 'blue' },
  { label: 'Returning customers', value: '38.4%', change: '+6.1%', note: 'vs. previous period', icon: Heart, tone: 'rose' },
];

export function DashboardPage({ orders, activeTab, setActiveTab, changeStatus, navigate }: DashboardProps) {
  return (
    <div className="page-content">
      <div className="welcome-strip">
        <div>
          <span className="eyebrow">THURSDAY, 11 DECEMBER 2026</span>
          <h2>
            Good morning, Neche <span>✦</span>
          </h2>
          <p>Your kitchen is moving. Here’s your daily snapshot.</p>
        </div>
        <button className="primary-btn" onClick={() => { navigate('/admin/pos'); }}>
          <span>+</span> Create an order
        </button>
      </div>
      <div className="stat-grid">
        {statCards.map(s => {
          const Icon = s.icon;
          return (
            <div className="stat-card" key={s.label}>
              <div className="stat-top">
                <span>{s.label}</span>
                <div className={'stat-icon ' + s.tone}>
                  <Icon size={18} />
                </div>
              </div>
              <strong>{s.value}</strong>
              <div className="stat-foot">
                <span className="positive">
                  <ArrowUpRight size={14} />
                  {s.change}
                </span>
                <small>{s.note}</small>
              </div>
            </div>
          );
        })}
      </div>
      <div className="dashboard-grid">
        <section className="panel sales-panel">
          <div className="panel-heading">
            <div>
              <h3>Sales overview</h3>
              <p>Revenue across both outlets</p>
            </div>
            <select value={activeTab} onChange={e => setActiveTab(e.target.value)}>
              <option>Today</option>
              <option>This week</option>
              <option>This month</option>
            </select>
          </div>
          <div className="sales-total">
            <strong>₦284,500</strong>
            <span>
              <ArrowUpRight size={14} /> 12.8%
            </span>
          </div>
          <div className="chart">
            <div className="chart-y">
              <span>₦80k</span><span>₦60k</span><span>₦40k</span><span>₦20k</span><span>₦0</span>
            </div>
            <div className="chart-main">
              <div className="grid-lines">
                <i /><i /><i /><i /><i /><i />
              </div>
              <svg viewBox="0 0 620 180" preserveAspectRatio="none" role="img" aria-label="Sales trend chart">
                <defs>
                  <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#e66e3c" stopOpacity=".22" />
                    <stop offset="100%" stopColor="#e66e3c" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0 142 C35 134 48 108 88 118 S142 95 176 108 S228 78 264 91 S315 62 350 76 S402 38 438 64 S490 47 526 55 S584 22 620 28 L620 180 L0 180Z" fill="url(#fill)" />
                <path d="M0 142 C35 134 48 108 88 118 S142 95 176 108 S228 78 264 91 S315 62 350 76 S402 38 438 64 S490 47 526 55 S584 22 620 28" fill="none" stroke="#d96838" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <div className="chart-x">
                <span>8 AM</span><span>10 AM</span><span>12 PM</span><span>2 PM</span><span>4 PM</span><span>6 PM</span>
              </div>
            </div>
          </div>
          <div className="chart-legend">
            <span><i /> This period</span>
            <span><i /> Previous period</span>
          </div>
        </section>
        <section className="panel channel-panel">
          <div className="panel-heading">
            <div>
              <h3>Order channels</h3>
              <p>Where orders come from</p>
            </div>
            <button className="dots-btn" onClick={() => { }}>
              <MoreHorizontal size={18} />
            </button>
          </div>
          <div className="donut-wrap">
            <div className="donut">
              <div>
                <strong>86</strong>
                <small>Total orders</small>
              </div>
            </div>
          </div>
          <div className="channel-list">
            <div><i className="dot website" /><span>Website</span><b>48%</b><small>41 orders</small></div>
            <div><i className="dot walkin" /><span>Walk-in / POS</span><b>32%</b><small>27 orders</small></div>
            <div><i className="dot whatsapp" /><span>WhatsApp</span><b>20%</b><small>18 orders</small></div>
          </div>
        </section>
      </div>
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Recent orders</h3>
            <p>Stay on top of the latest activity</p>
          </div>
          <button className="text-btn" onClick={() => navigate('/admin/orders')}>
            View all orders <ArrowRight size={15} />
          </button>
        </div>
        <OrdersTable orders={orders.slice(0, 4)} onStatus={changeStatus} />
      </section>
      <div className="bottom-grid">
        <section className="panel outlet-performance">
          <div className="panel-heading">
            <div>
              <h3>Outlet performance</h3>
              <p>Today’s sales by location</p>
            </div>
            <button className="dots-btn" onClick={() => navigate('/admin/outlets')}>
              <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="outlet-row">
            <div className="outlet-badge">MG</div>
            <div className="outlet-info"><b>UI Main Gate</b><small>42 orders</small></div>
            <div className="mini-bar"><i style={{ width: '76%' }} /></div>
            <strong>₦168,200</strong>
          </div>
          <div className="outlet-row">
            <div className="outlet-badge alt">SG</div>
            <div className="outlet-info"><b>UI Second Gate</b><small>44 orders</small></div>
            <div className="mini-bar"><i style={{ width: '54%' }} /></div>
            <strong>₦116,300</strong>
          </div>
        </section>
        <section className="panel popular-panel">
          <div className="panel-heading">
            <div>
              <h3>Popular today</h3>
              <p>Your customers’ favourites</p>
            </div>
            <button className="dots-btn" onClick={() => navigate('/admin/menu')}>
              <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="popular-item">
            <div className="food-thumb rice">🍛</div>
            <div><b>Smoky party jollof</b><small>Rice meals · 32 sold</small></div>
            <strong>₦3,200</strong>
          </div>
          <div className="popular-item">
            <div className="food-thumb chicken">🍗</div>
            <div><b>Grilled chicken</b><small>Proteins · 24 sold</small></div>
            <strong>₦2,500</strong>
          </div>
        </section>
      </div>
    </div>
  );
}
