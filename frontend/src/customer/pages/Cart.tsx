import { ArrowRight, Minus, Plus, ShoppingBag, X, MapPin } from 'lucide-react';
import type { CartLine } from '../types';

type CartPageProps = {
  cart: CartLine[];
  count: number;
  subtotal: number;
  delivery: number;
  outlet: string;
  fulfilment: 'Pickup' | 'Delivery';
  onChangeQty: (id: string | number, delta: number) => void;
  onRemove: (id: string | number) => void;
  onCheckout: () => void;
  onClose: () => void;
  onExploreMenu: () => void;
  onSetFulfilment: (f: 'Pickup' | 'Delivery') => void;
};

export function CartPage({
  cart,
  count,
  subtotal,
  delivery,
  outlet,
  fulfilment,
  onChangeQty,
  onRemove,
  onCheckout,
  onClose,
  onExploreMenu,
  onSetFulfilment,
}: CartPageProps) {
  const money = (n: number) => '₦' + n.toLocaleString('en-NG');

  return (
    <div className="overlay" onMouseDown={e => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <aside className="side-panel">
        <div className="panel-head">
          <div>
            <span className="eyebrow">YOUR SELECTION</span>
            <h2>
              Your order <span>({count})</span>
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X />
          </button>
        </div>
        {cart.length === 0 ? (
          <div className="cart-empty">
            <ShoppingBag size={38} />
            <h3>Your basket is waiting</h3>
            <p>Add something delicious from our menu.</p>
            <button className="primary-btn" onClick={onExploreMenu}>
              Explore menu <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="cart-outlet">
              <MapPin size={16} />
              <span>
                Ordering from <b>{outlet}</b>
              </span>
            </div>
            <div className="cart-lines">
              {cart.map(line => (
                <div className="cart-line" key={line.food.id}>
                  <img src={line.food.image} alt="" />
                  <div className="line-detail">
                    <b>{line.food.name}</b>
                    <strong>{money(line.food.price * line.qty)}</strong>
                    <div className="qty-control">
                      <button onClick={() => onChangeQty(line.food.id, -1)}>
                        <Minus size={13} />
                      </button>
                      <span>{line.qty}</span>
                      <button onClick={() => onChangeQty(line.food.id, 1)}>
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <button
                    className="remove-line"
                    onClick={() => onRemove(line.food.id)}
                    aria-label="Remove item"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <div>
                <span>Subtotal</span>
                <b>{money(subtotal)}</b>
              </div>
              <div>
                <span>Delivery</span>
                <b>
                  {fulfilment === 'Delivery'
                    ? money(delivery)
                    : 'Calculated at checkout'}
                </b>
              </div>
              <div className="total-row">
                <span>Total before final confirmation</span>
                <b>{money(subtotal + delivery)}</b>
              </div>
              <button
                className="primary-btn checkout-btn"
                onClick={onCheckout}
              >
                Continue to checkout <ArrowRight size={17} />
              </button>
              <small className="demo-note">
                Prices and availability are confirmed by the selected
                outlet.
              </small>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
