// Observes page sections with IntersectionObserver.
// Toggles `.is-inview`, persists `.has-entered`, updates `body[data-active-section]`,
// and dispatches a `section:change` CustomEvent on document.

import { createObserver } from '../utils/observer.js';

export function initSectionObserver(
  selector = 'main > section, footer',
  { threshold = 0.15, rootMargin = '0px 0px -10% 0px' } = {}
) {
  const sections = [...document.querySelectorAll(selector)];
  if (!sections.length) return () => {};

  const observer = createObserver({ threshold, rootMargin, once: false });

  sections.forEach((section) => {
    observer.observe(section, (el, _entry, isIntersecting) => {
      el.classList.toggle('is-inview', isIntersecting);
      if (isIntersecting) {
        el.classList.add('has-entered');
        const name = el.id || el.className.split(/\s+/)[0] || el.tagName.toLowerCase();
        document.body.dataset.activeSection = name;
        document.dispatchEvent(new CustomEvent('section:change', { detail: { section: el, name } }));
      }
    });
  });

  return () => {
    observer.disconnect();
    sections.forEach((el) => el.classList.remove('is-inview', 'has-entered'));
    delete document.body.dataset.activeSection;
  };
}
