// Editorial page loader.
// Animates progress until fonts/window load (capped by maxWait), then reveals the page.

import gsap from 'gsap';

export function initLoader(selector = '.loader', { maxWait = 1200 } = {}) {
  const loader = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!loader) return Promise.resolve();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    loader.remove();
    return Promise.resolve();
  }

  const progress = loader.querySelector('.loader__progress');
  const inner = loader.querySelector('.loader__inner');

  document.documentElement.style.overflow = 'hidden';

  if (progress) {
    gsap.to(progress, { scaleX: 0.75, duration: 0.6, ease: 'power2.out' });
  }

  const ready = new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const timer = setTimeout(done, maxWait);
    const onReady = () => {
      clearTimeout(timer);
      done();
    };

    if (document.readyState === 'complete') {
      (document.fonts?.ready || Promise.resolve()).then(onReady);
    } else {
      window.addEventListener(
        'load',
        () => (document.fonts?.ready || Promise.resolve()).then(onReady),
        { once: true }
      );
    }
  });

  return ready.then(
    () =>
      new Promise((resolve) => {
        const tl = gsap.timeline({
          onComplete: () => {
            document.documentElement.style.overflow = '';
            loader.remove();
            resolve();
          },
        });

        if (progress) {
          tl.to(progress, { scaleX: 1, duration: 0.3, ease: 'power2.out' });
        }
        if (inner) {
          tl.to(inner, { y: -16, opacity: 0, duration: 0.35, ease: 'power2.in' }, '-=0.1');
        }
        tl.to(loader, { yPercent: -100, duration: 0.75, ease: 'expo.inOut' }, '-=0.15');
      })
  );
}
