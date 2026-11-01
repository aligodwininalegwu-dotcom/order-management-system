import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Counts up to a number when it first appears; shows the final value at once for reduced motion. */
export default function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString(), duration = 900 }) {
  const target = Number(value) || 0;
  const [current, setCurrent] = useState(prefersReducedMotion() ? target : 0);
  const frame = useRef();

  useEffect(() => {
    if (prefersReducedMotion()) {
      setCurrent(target);
      return undefined;
    }
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out
      setCurrent(target * eased);
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration]);

  return <span aria-label={format(target)}>{format(current)}</span>;
}
