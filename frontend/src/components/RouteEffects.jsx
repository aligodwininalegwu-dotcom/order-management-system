import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const TITLES = [
  [/^\/$/, 'Online Store'],
  [/^\/cart/, 'Your cart · Online Store'],
  [/^\/checkout/, 'Checkout · Online Store'],
  [/^\/orders\/[^/]+\/receipt/, 'Receipt · Online Store'],
  [/^\/orders\/[^/]+/, 'Order tracking · Online Store'],
  [/^\/orders/, 'My orders · Online Store'],
  [/^\/account/, 'My account · Online Store'],
  [/^\/login/, 'Log in · Online Store'],
  [/^\/register/, 'Create account · Online Store'],
  [/^\/forgot-password/, 'Forgot password · Online Store'],
  [/^\/reset-password/, 'Reset password · Online Store'],
  [/^\/payment/, 'Payment · Online Store'],
  [/^\/admin/, 'Admin · Online Store'],
];

// On every page change: scroll to the top, move keyboard focus to the content, and set the tab title.
export default function RouteEffects() {
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    const match = TITLES.find(([re]) => re.test(pathname));
    if (match && !/^\/products\//.test(pathname)) document.title = match[1];

    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}
