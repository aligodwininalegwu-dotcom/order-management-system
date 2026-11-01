import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import useFocusTrap from '../hooks/useFocusTrap';
import { formatNaira } from '../utils/format';
import Icon from './Icon';

function DrawerPanel({ onClose }) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(false);
  const { items, totalAmount, itemCount, updateQuantity, removeFromCart } = useCart();

  const close = () => {
    setClosing(true);
    setTimeout(onClose, 200); // let the exit animation play
  };
  useFocusTrap(ref, close);

  return (
    <div className={`overlay overlay-drawer${closing ? ' is-closing' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <aside ref={ref} className="drawer glass-strong" role="dialog" aria-modal="true" aria-label="Shopping cart" tabIndex={-1}>
        <header className="drawer-head">
          <h2>
            Your cart <span className="drawer-count">{itemCount}</span>
          </h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close cart">
            <Icon name="close" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="drawer-empty">
            <Icon name="cart" size={40} />
            <p>Your cart is empty.</p>
            <Link to="/" className="btn-link" onClick={close}>
              Browse the collection
            </Link>
          </div>
        ) : (
          <>
            <ul className="drawer-items">
              {items.map((item) => (
                <li key={item.product} className="drawer-item">
                  <div className="drawer-thumb">{item.imageUrl ? <img src={item.imageUrl} alt="" /> : item.name.charAt(0)}</div>
                  <div className="drawer-info">
                    <Link to={`/products/${item.product}`} onClick={close}>
                      {item.name}
                    </Link>
                    <span>{formatNaira(item.price)}</span>
                    <div className="stepper" role="group" aria-label={`Quantity of ${item.name}`}>
                      <button
                        type="button"
                        onClick={() => (item.quantity > 1 ? updateQuantity(item.product, item.quantity - 1) : removeFromCart(item.product))}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <output aria-live="polite">{item.quantity}</output>
                      <button type="button" onClick={() => updateQuantity(item.product, item.quantity + 1)} aria-label="Increase quantity">
                        +
                      </button>
                    </div>
                  </div>
                  <button type="button" className="btn-link drawer-remove" onClick={() => removeFromCart(item.product)} aria-label={`Remove ${item.name}`}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <footer className="drawer-foot">
              <div className="summary-row summary-total">
                <span>Subtotal</span>
                <span>{formatNaira(totalAmount)}</span>
              </div>
              <Link to="/checkout" className="drawer-cta" onClick={close}>
                Checkout
              </Link>
              <Link to="/cart" className="btn-link drawer-viewcart" onClick={close}>
                View full cart
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

export default function CartDrawer() {
  const { cartOpen, closeCart } = useUI();
  // Close when the browser's back or forward button changes the page underneath it.
  useEffect(() => {
    const onPop = () => closeCart();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [closeCart]);
  return cartOpen ? <DrawerPanel onClose={closeCart} /> : null;
}
