import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { MenuItem } from '../../types/admin';
import { menuApi, mapMenuItemToAdmin } from '../../lib/api';

type MenuProps = {
  menuItems: MenuItem[];
  setMenuItems?: (items: MenuItem[]) => void;
  category: string;
  setCategory: (v: string) => void;
  money: (n: number) => string;
  flash: (msg: string) => void;
  readOnly?: boolean;
};

export function MenuPage({ menuItems, setMenuItems, category, setCategory, money, flash, readOnly = false }: MenuProps) {
  const categories = ['All', ...Array.from(new Set(menuItems.map((m) => m.category)))];
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [cat, setCat] = useState('Rice meals');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');

  const add = async () => {
    if (!name.trim() || !price || Number(price) <= 0) { flash('Give the dish a name and a positive price.'); return; }
    try {
      const created = await menuApi.create({ name: name.trim(), category: cat, price: Number(price), description: description.trim() });
      if (setMenuItems) setMenuItems([...menuItems, mapMenuItemToAdmin(created)]);
      flash(name.trim() + ' added to the live menu.');
    } catch (err) {
      if (setMenuItems) setMenuItems([...menuItems, { name: name.trim(), category: cat, price: Number(price), description: description.trim() }]);
      flash('Saved on this device (offline): ' + (err instanceof Error ? err.message : 'network error'));
    }
    setAdding(false); setName(''); setPrice(''); setDescription('');
  };

  return (
    <div className="page-content">
      <div className="page-actions">
        <div className="category-pills">
          {categories.map((c) => (
            <button key={c} className={category === c ? 'chosen' : ''} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        {!readOnly && (
          <button className="primary-btn" onClick={() => setAdding((v) => !v)}>
            <span>+</span> Add menu item
          </button>
        )}
      </div>
      {!readOnly && adding && (
        <section className="panel" style={{ marginBottom: 18 }}>
          <div className="panel-heading"><div><h3>New menu item</h3><p>Appears on the customer menu immediately when saved.</p></div></div>
          <div className="campaign-fields">
            <label><span>Dish name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grilled fish" /></label>
            <label><span>Category</span><select value={cat} onChange={(e) => setCat(e.target.value)}>
              {['Rice meals', 'Proteins', 'Sides', 'Drinks', 'Swallow'].map((x) => <option key={x}>{x}</option>)}
            </select></label>
            <label><span>Price (₦)</span><input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="3500" /></label>
            <label><span>Description</span><input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" /></label>
          </div>
          <button className="primary-btn" onClick={() => void add()}><Plus size={15} /> Save to menu</button>
        </section>
      )}
      <div className="catalog-grid">
        {menuItems.filter((m) => category === 'All' || m.category === category).map((m, i) => (
          <div className="catalog-card" key={m.id || m.name}>
            <div className={'catalog-art emoji-' + i}>{['🍛', '🍚', '🥘', '🍗', '🍖', '🍌', '🥤', '🍲'][i % 8]}</div>
            <div className="catalog-info">
              <small>{m.category}</small>
              <b>{m.name}</b>
              <p>{m.description}</p>
              <div>
                <strong>{money(m.price)}</strong>
                <span className="live-pill"><span>●</span> {m.available === false ? 'Unavailable' : 'Available'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
