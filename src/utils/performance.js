// Performance utilities: debounce, throttle, requestAnimationFrame helpers.

/* Invoke fn at most once every `wait` ms. Returns a cancel + flush wrapper. */
export function throttle(fn, wait) {
  let lastTime = 0;
  let timer;
  const wrapper = (...args) => {
    const now = performance.now();
    if (now - lastTime >= wait) {
      lastTime = now;
      fn(...args);
    } else {
      clearTimeout(timer);
      timer = setTimeout(() => {
        lastTime = performance.now();
        fn(...args);
      }, wait - (now - lastTime));
    }
  };
  wrapper.cancel = () => clearTimeout(timer);
  return wrapper;
}

/* Invoke fn once after `wait` ms of no calls. Returns cancel + flush wrapper. */
export function debounce(fn, wait) {
  let timer;
  let lastArgs = [];
  const wrapper = (...args) => {
    lastArgs = args;
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapper.cancel = () => clearTimeout(timer);
  wrapper.flush = () => {
    clearTimeout(timer);
    fn(...lastArgs);
  };
  return wrapper;
}

/* Run fn on the next animation frame; returns cancel. */
export function raf(fn) {
  let id = requestAnimationFrame(() => {
    id = null;
    fn();
  });
  return () => {
    if (id !== null) cancelAnimationFrame(id);
  };
}

/* Run fn once after the browser is idle. */
export function onIdle(fn, opts = {}) {
  if ('requestIdleCallback' in window) {
    return window.requestIdleCallback(fn, opts);
  }
  return setTimeout(fn, opts.timeout || 1);
}
