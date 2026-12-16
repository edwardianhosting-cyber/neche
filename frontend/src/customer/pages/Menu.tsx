import { Search, ChevronDown, Map } from 'lucide-react';
import type { Food, OutletOption } from '../types';
import type { SiteContent } from '../../shared/siteContent';

type MenuPageProps = {
  foods: Food[];
  category: string;
  setCategory: (c: string) => void;
  query: string;
  setQuery: (v: string) => void;
  outlet: string;
  setOutlet: (o: string) => void;
  outletMenu: boolean;
  setOutletMenu: (m: boolean) => void;
  onAddToCart: (food: Food) => void;
  onSetNotice: (msg: string) => void;
  outlets?: OutletOption[];
  content?: SiteContent;
};

const money = (n: number) => '₦' + n.toLocaleString('en-NG');

export function MenuPage({
  foods,
  category,
  setCategory,
  query,
  setQuery,
  outlet,
  setOutlet,
  outletMenu,
  setOutletMenu,
  onAddToCart,
  onSetNotice,
  outlets,
  content,
}: MenuPageProps) {
  const categories = ['All', ...Array.from(new Set(foods.map((f) => f.category)))];
  const outletNames = outlets && outlets.length ? outlets.map((o) => o.name) : ['UI Main Gate', 'UI Second Gate'];
  const filtered = foods.filter(
    food =>
      (category === 'All' || food.category === category) &&
      (food.name.toLowerCase().includes(query.toLowerCase()) ||
        food.description.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <section className="menu-section section-wrap" id="menu">
      <div className="section-heading">
        <div>
          <div className="eyebrow">
            <span></span> THE GOOD STUFF
          </div>
          <h2>
            {content?.menuTitle || "What's cooking"}<span>?</span>
          </h2>
          <p>{content?.menuDescription || 'Made fresh, packed with flavour, and ready for your table.'}</p>
        </div>
        <div className="menu-search">
          <Search size={18} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search dishes..."
            aria-label="Search menu"
          />
        </div>
      </div>
      <div className="menu-toolbar">
        <div className="category-tabs">
          {categories.map(item => (
            <button
              key={item}
              className={category === item ? 'category active' : 'category'}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="outlet-picker-wrap">
          <button
            className="outlet-picker"
            onClick={() => setOutletMenu(!outletMenu)}
          >
            <Map size={16} />
            <span>{outlet || 'Select your outlet'}</span>
            <ChevronDown size={15} />
          </button>
          {outletMenu && (
            <div className="outlet-dropdown">
              {outletNames.map((name) => (
                <button key={name} onClick={() => { setOutlet(name); setOutletMenu(false); }}>
                  {name} <small>University of Ibadan</small>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="food-grid">
        {filtered.map(food => (
          <article className="food-card" key={food.id}>
            <div className="food-image">
              <img src={food.image} alt={food.name} />
              {food.tag && <span className="food-tag">{food.tag}</span>}
              <button
                className="quick-add"
                onClick={() => {
                  onAddToCart(food);
                  onSetNotice(food.name + ' added to your order.');
                }}
                aria-label={'Add ' + food.name}
              >
                <span>+</span>
              </button>
            </div>
            <div className="food-info">
              <div>
                <h3>{food.name}</h3>
                <p>{food.description}</p>
              </div>
              <div className="food-bottom">
                <strong>{money(food.price)}</strong>
                <button
                  onClick={() => {
                    onAddToCart(food);
                    onSetNotice(food.name + ' added to your order.');
                  }}
                >
                  Add to order <span>+</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="empty-menu">
          <Search size={28} />
          <h3>No dishes found</h3>
          <p>Try another search or choose a different category.</p>
          <button
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <div className="menu-footnote">
        <span>
          <span>🍃</span> Prepared fresh daily
        </span>
        <span>Menu and prices may vary by outlet.</span>
      </div>
    </section>
  );
}
