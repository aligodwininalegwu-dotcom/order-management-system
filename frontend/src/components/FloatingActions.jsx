import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import Icon from './Icon';

// Floating cart button (opens the drawer) and a back-to-top button that appears after scrolling.
export default function FloatingActions() {
  const { itemCount } = useCart();
  const { openCart, cartOpen } = useUI();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 600);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hideCart = cartOpen || pathname.startsWith('/cart') || pathname.startsWith('/checkout') || pathname.startsWith('/admin');

  return (
    <div className="fab-stack">
      <button
        type="button"
        className={`fab fab-top glass${scrolled ? ' is-visible' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        tabIndex={scrolled ? 0 : -1}
      >
        <Icon name="up" />
      </button>
      {!hideCart && (
        <button type="button" className="fab fab-cart" onClick={openCart} aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}>
          <Icon name="cart" size={24} />
          {itemCount > 0 && (
            <span key={itemCount} className="fab-badge">
              {itemCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
