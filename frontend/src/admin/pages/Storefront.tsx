import { ArrowRight, Star, Bike, Check, Plus } from 'lucide-react';
import type { MenuItem } from '../../types/admin';

type StorefrontProps = {
  category: string;
  setCategory: (v: string) => void;
  menuItems: MenuItem[];
  money: (n: number) => string;
  cart: { item: MenuItem; qty: number }[];
  cartTotal: number;
  addToCart: (item: MenuItem) => void;
  setShowNewOrder: (v: boolean) => void;
};

export function StorefrontPage({ category, setCategory, menuItems, money, cart, cartTotal, addToCart, setShowNewOrder }: StorefrontProps) {
  return (
    <div className="storefront">
      <div className="storefront-hero">
        <div className="storefront-copy">
          <span className="eyebrow">MADE FRESH. SERVED WITH LOVE.</span>
          <h2>
            A little taste
            <br />
            of <em>home.</em>
          </h2>
          <p>Comforting Nigerian favourites, freshly prepared and delivered to your door around the University of Ibadan.</p>
          <button className="primary-btn" onClick={() => { }}>
            <span>→</span> Explore our menu
          </button>
          <div className="store-trust">
            <span><Check size={14} /> Freshly prepared</span>
            <span><Bike size={14} /> Local delivery</span>
          </div>
        </div>
        <div className="hero-food">
          <div className="hero-food-circle">🍛</div>
          <div className="food-note"><Star size={14} /> Customer favourite</div>
          <div className="hero-leaf">✳</div>
        </div>
      </div>
      <div className="store-menu-head" id="customer-menu">
        <div>
          <span className="eyebrow">FROM OUR KITCHEN</span>
          <h2>Find your favourite.</h2>
          <p>Good food, made fresh for you.</p>
        </div>
        <div className="category-pills">
          {['All', 'Rice meals', 'Proteins', 'Sides', 'Drinks', 'Swallow'].map(c => (
            <button key={c} className={category === c ? 'chosen' : ''} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="store-menu-grid">
        {menuItems.filter(m => category === 'All' || m.category === category).map((m, i) => (
          <div className="store-food-card" key={m.name}>
            <div className={'store-food-art emoji-' + i}>{['🍛', '🍚', '🥘', '🍗', '🍖', '🍌', '🥤', '🍲'][i]}{m.tag && <span>{m.tag}</span>}</div>
            <div>
              <small>{m.category}</small>
              <h3>{m.name}</h3>
              <p>{m.description}</p>
              <div className="store-food-bottom">
                <strong>{money(m.price)}</strong>
                <button onClick={() => addToCart(m)}>
                  <span>+</span> Add
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="store-checkout">
        <div>
          <b>Your basket</b>
          <small>{cart.reduce((n, x) => n + x.qty, 0)} items · {money(cartTotal)}</small>
        </div>
        <button className="primary-btn" onClick={() => setShowNewOrder(true)} disabled={!cart.length}>
          <span>→</span> Continue to checkout
        </button>
      </div>
    </div>
  );
}
