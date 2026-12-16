import { useMemo, useState } from 'react';
import { Plus, Trash2, Eye, EyeOff, Utensils, Pencil, Camera, Save, X, ImagePlus } from 'lucide-react';
import type { MenuItem } from '../../types/admin';
import { menuApi, mapMenuItemToAdmin, isUuid, uploadsApi } from '../../lib/api';

type KitchenProps = {
  menuItems: MenuItem[];
  setMenuItems: (items: MenuItem[]) => void;
  money: (n: number) => string;
  flash?: (msg: string) => void;
};

const STANDARD_CATEGORIES = ['Rice meals', 'Proteins', 'Sides', 'Drinks', 'Swallow', 'Small chops'];

export function KitchenPage({ menuItems, setMenuItems, money, flash }: KitchenProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Rice meals');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Rice meals');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const notify = flash || (() => {});

  const categories = useMemo(
    () => Array.from(new Set([...STANDARD_CATEGORIES, ...menuItems.map((m) => m.category).filter(Boolean)])),
    [menuItems]
  );
  const availableCount = menuItems.filter((m) => m.available !== false).length;
  const unavailableCount = menuItems.length - availableCount;

  const uploadImage = async (file: File | null, apply: (url: string) => void) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadsApi.menuImage(file);
      apply(res.url);
      notify('Image uploaded.');
    } catch (err) {
      notify('Image upload failed: ' + (err instanceof Error ? err.message : 'network error'));
    } finally {
      setUploading(false);
    }
  };

  const add = async () => {
    if (!name.trim() || !price || Number(price) <= 0) { notify('Enter a dish name and a valid price.'); return; }
    const draft: MenuItem = { name: name.trim(), category, price: Number(price), description: description.trim(), image_url: imageUrl, available: true };
    try {
      const created = await menuApi.create({ name: draft.name, category: draft.category, price: draft.price, description: draft.description, image_url: draft.image_url });
      setMenuItems([...menuItems, mapMenuItemToAdmin(created)]);
      notify(draft.name + ' added to the live menu.');
    } catch (err) {
      notify('Could not add menu item: ' + (err instanceof Error ? err.message : 'network error'));
      return;
    }
    setName(''); setPrice(''); setDescription(''); setImageUrl('');
  };

  const startEdit = (item: MenuItem) => {
    setEditingId(item.id || item.name);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditPrice(String(item.price));
    setEditDescription(item.description || '');
    setEditImageUrl(item.image_url || '');
  };

  const saveEdit = async (item: MenuItem) => {
    if (!editName.trim() || Number(editPrice) <= 0) { notify('Enter a name and valid price.'); return; }
    const body = {
      name: editName.trim(), category: editCategory,
      price: Number(editPrice), description: editDescription.trim(), image_url: editImageUrl,
    };
    if (item.id && isUuid(item.id)) {
      try {
        const updated = await menuApi.update(item.id, body);
        setMenuItems(menuItems.map((m) => (m.id === item.id ? mapMenuItemToAdmin(updated) : m)));
        notify(item.name + ' updated on the live menu.');
      } catch (err) {
        notify('Update failed: ' + (err instanceof Error ? err.message : 'network error'));
      }
    } else {
      notify('This menu item is not stored in the live database yet.');
      return;
    }
    setEditingId('');
  };

  const toggle = async (item: MenuItem) => {
    const nextAvailable = item.available === false;
    setMenuItems(menuItems.map((m) => ((m.id || m.name) === (item.id || item.name) ? { ...m, available: nextAvailable } : m)));
    if (item.id && isUuid(item.id)) {
      try {
        await menuApi.setAvailability(item.id, nextAvailable);
        notify(`${item.name} is now ${nextAvailable ? 'available' : 'unavailable'} for customers.`);
      } catch (err) {
        setMenuItems(menuItems.map((m) => ((m.id || m.name) === (item.id || item.name) ? { ...m, available: !nextAvailable } : m)));
        notify('Availability could not be saved: ' + (err instanceof Error ? err.message : 'network error'));
      }
    }
  };

  const remove = async (item: MenuItem) => {
    if (item.id && isUuid(item.id)) {
      try {
        await menuApi.remove(item.id);
      } catch (err) {
        notify(`Could not delete ${item.name}: ${err instanceof Error ? err.message : 'network error'}`);
        return;
      }
      setMenuItems(menuItems.filter((x) => x.id !== item.id));
      notify(item.name + ' removed from the menu.');
    } else {
      setMenuItems(menuItems.filter((x) => (x.id || x.name) !== (item.id || item.name)));
    }
  };

  return (
    <div className="page-content chef-menu-manager">
      <div className="chef-page-heading">
        <div><span className="chef-kicker">CHEF · MENU CONTROL</span><h2>Kitchen display</h2><p>Add, edit and manage the dishes customers can order.</p></div>
        <div className="chef-menu-counts"><span><b>{availableCount}</b> available</span><span><b>{unavailableCount}</b> hidden</span></div>
      </div>

      <section className="panel chef-add-menu">
        <div className="chef-add-menu-header">
          <div className="chef-add-menu-icon"><Utensils size={21} /></div>
          <div>
            <span className="chef-add-menu-eyebrow">LIVE MENU</span>
            <h3>Add a new menu item</h3>
            <p>Create a dish that customers can order from the storefront.</p>
          </div>
        </div>
        <div className="chef-add-menu-layout">
          <div className="chef-add-menu-fields">
            <label className="chef-menu-field chef-menu-field-wide">
              <span>Dish name <b>*</b></span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grilled fish" />
            </label>
            <label className="chef-menu-field">
              <span>Category <b>*</b></span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((x) => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="chef-menu-field">
              <span>Price <b>*</b></span>
              <div className="chef-price-input"><span>₦</span><input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="3500" /></div>
            </label>
            <label className="chef-menu-field chef-menu-field-wide">
              <span>Description</span>
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the dish, flavour and what is included..." />
            </label>
          </div>
          <div className="chef-image-upload">
            <span className="chef-image-upload-label">Dish photo</span>
            {imageUrl ? (
              <div className="chef-image-preview">
                <img src={imageUrl} alt="New menu item preview" />
                <button type="button" aria-label="Remove selected image" onClick={() => setImageUrl('')}><X size={14} /></button>
              </div>
            ) : (
              <label className="chef-image-dropzone">
                <ImagePlus size={25} />
                <strong>{uploading ? 'Uploading image...' : 'Add a photo'}</strong>
                <span>JPEG, PNG or WebP · up to 5 MB</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => void uploadImage(e.target.files?.[0] || null, setImageUrl)} />
              </label>
            )}
            {imageUrl && (
              <label className="chef-change-image"><Camera size={13} /> Change photo
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => void uploadImage(e.target.files?.[0] || null, setImageUrl)} />
              </label>
            )}
          </div>
        </div>
        <div className="chef-add-menu-footer">
          <small><span>●</span> Saved directly to the live menu</small>
          <button className="primary-btn" onClick={() => void add()} disabled={uploading || !name.trim() || !price}><Plus size={15} /> Add to menu</button>
        </div>
      </section>

      <section className="panel table-panel chef-menu-panel">
        <div className="chef-menu-panel-heading"><div><h3>Menu availability</h3><p>Unavailable products disappear from the storefront and cannot be ordered.</p></div><span>{menuItems.length} items</span></div>
        <div className="chef-menu-list">
          {menuItems.map((m) => {
            const key = m.id || m.name;
            const isOff = m.available === false;
            const editing = editingId === key;
            return (
              <div className="chef-menu-row" key={key}>
                {m.image_url
                  ? <img className="chef-menu-image" src={m.image_url} alt={m.name} />
                  : <div className="chef-menu-icon"><Utensils size={17} /></div>}
                <div className="chef-menu-copy">
                  <b>{m.name}</b>
                  <small>{m.category} · {m.description}</small>
                  {editing && (
                    <div className="chef-menu-edit">
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Dish name" />
                      <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>{categories.map((x) => <option key={x}>{x}</option>)}</select>
                      <input type="number" min="1" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} placeholder="Price (₦)" />
                      <input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder="Description" />
                      <label className="chef-menu-change-image">
                        <Camera size={14} /> Change image
                        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void uploadImage(e.target.files?.[0] || null, setEditImageUrl)} />
                      </label>
                      {editImageUrl && <small className="chef-menu-image-ready">Image ready</small>}
                      <div className="chef-menu-edit-actions">
                        <button className="primary-btn" onClick={() => void saveEdit(m)}><Save size={14} /> Save changes</button>
                        <button className="outline-btn" onClick={() => setEditingId('')}><X size={14} /> Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
                <strong className="chef-menu-price">{money(m.price)}</strong>
                <span className={'chef-menu-status ' + (isOff ? 'unavailable' : 'available')}>{isOff ? 'Hidden' : 'Live'}</span>
                {!editing && <>
                  <div className="chef-menu-actions">
                    <button className="outline-btn" onClick={() => toggle(m)}>{isOff ? <Eye size={15} /> : <EyeOff size={15} />} {isOff ? 'Show' : 'Hide'}</button>
                    <button className="outline-btn" onClick={() => startEdit(m)}><Pencil size={14} /> Edit</button>
                    <button className="chef-menu-delete" aria-label={'Delete ' + m.name} onClick={() => void remove(m)}><Trash2 size={16} /></button>
                  </div>
                </>}
              </div>
            );
          })}
          {menuItems.length === 0 && <p style={{ padding: 18 }}>No menu items yet. Add your first dish above.</p>}
        </div>
      </section>
    </div>
  );
}
