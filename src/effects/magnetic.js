// Reusable magnetic hover effect for fine-pointer devices.

import gsap from 'gsap';
import { throttle } from '../utils/performance.js';

export function initMagnetic(
  selector = '.contact__magnetic',
  { strength = 0.3, duration = 0.4, returnDuration = 0.9 } = {}
) {
  if (!window.matchMedia('(pointer: fine)').matches) return () => {};

  const elements = [...document.querySelectorAll(selector)];
  const cleanups = elements.map((el) => {
    const onMove = throttle((e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * strength;
      const y = (e.clientY - (r.top + r.height / 2)) * strength;
      gsap.to(el, { x, y, duration, ease: 'power3.out' });
    }, 16);

    const onLeave = () => {
      onMove.cancel();
      gsap.to(el, { x: 0, y: 0, duration: returnDuration, ease: 'elastic.out(1, 0.4)' });
    };

    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', onLeave);

    return () => {
      onMove.cancel();
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  });

  return () => cleanups.forEach((fn) => fn());
}
