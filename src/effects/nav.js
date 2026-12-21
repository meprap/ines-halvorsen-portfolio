// Reusable smart navigation bar.
// Hides smoothly on scroll down, reveals on scroll up, and adds a scrolled background state.

import { throttle } from '../utils/performance.js';

export function initNav(
  selector = '.nav',
  { scrollThreshold = 24, hideThreshold = 80, delta = 6 } = {}
) {
  const nav = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!nav) return () => {};

  let lastY = Math.max(0, window.scrollY);
  let ticking = false;

  const update = () => {
    const y = Math.max(0, window.scrollY);

    nav.classList.toggle('nav--scrolled', y > scrollThreshold);

    if (y <= hideThreshold) {
      nav.classList.remove('nav--hidden');
      lastY = y;
    } else if (y - lastY > delta) {
      nav.classList.add('nav--hidden');
      lastY = y;
    } else if (lastY - y > delta) {
      nav.classList.remove('nav--hidden');
      lastY = y;
    }

    ticking = false;
  };

  const onScroll = throttle(() => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, 16);

  update();
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    onScroll.cancel();
    window.removeEventListener('scroll', onScroll);
    nav.classList.remove('nav--scrolled', 'nav--hidden');
  };
}
