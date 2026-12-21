// IntersectionObserver helper. Returns an observe/unobserve/disconnect API
// supporting independent per-element callbacks.

export function createObserver({ root = null, rootMargin = '0px', threshold = 0.1, once = true } = {}) {
  let observer = null;
  const entries = new Map();

  const ensureObserver = () => {
    if (observer) return observer;
    observer = new IntersectionObserver(
      (obsEntries) => {
        obsEntries.forEach((entry) => {
          const el = entry.target;
          const record = entries.get(el);
          if (!record) return;

          const { isIntersecting } = entry;
          if (once && record.fired) return;

          record.isIntersecting = isIntersecting;
          record.cb(el, entry, isIntersecting);

          if (once && isIntersecting) {
            record.fired = true;
            observer.unobserve(el);
          }
        });
      },
      { root, rootMargin, threshold }
    );
    return observer;
  };

  return {
    observe(el, cb) {
      if (!el || typeof cb !== 'function') return;
      ensureObserver().observe(el);
      entries.set(el, { isIntersecting: false, fired: false, cb });
    },
    unobserve(el) {
      if (observer && el) observer.unobserve(el);
      entries.delete(el);
    },
    disconnect() {
      if (observer) observer.disconnect();
      observer = null;
      entries.clear();
    },
    takeRecords() {
      return observer ? observer.takeRecords() : [];
    },
  };
}
