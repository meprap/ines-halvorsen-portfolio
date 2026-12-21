// Reusable lagging custom cursor for fine-pointer devices.
// Scales on interactive elements and morphs into a Play/Pause pill over active video media.

import gsap from 'gsap';
import { throttle } from '../utils/performance.js';

export function initCustomCursor(
  cursorSelector = '.cursor',
  {
    interactiveSelector = 'a, button',
    mediaSelector = '.media[data-media-state]',
    duration = 0.35,
    hoverScale = 3.2,
  } = {}
) {
  if (!window.matchMedia('(pointer: fine)').matches) return () => {};

  const dot = document.querySelector(cursorSelector);
  if (!dot) return () => {};

  let label = dot.querySelector('.cursor__label');
  if (!label) {
    label = document.createElement('span');
    label.className = 'cursor__label';
    dot.appendChild(label);
  }

  document.body.classList.add('has-cursor');
  gsap.set(dot, { xPercent: -50, yPercent: -50 });

  const setX = gsap.quickTo(dot, 'x', { duration, ease: 'power3' });
  const setY = gsap.quickTo(dot, 'y', { duration, ease: 'power3' });

  const moveCursor = throttle((e) => {
    setX(e.clientX);
    setY(e.clientY);
  }, 16);

  window.addEventListener('mousemove', moveCursor, { passive: true });

  const onEnter = () => {
    if (!dot.classList.contains('cursor--media')) {
      gsap.to(dot, { scale: hoverScale, duration: 0.3 });
    }
  };
  const onLeave = () => {
    if (!dot.classList.contains('cursor--media')) {
      gsap.to(dot, { scale: 1, duration: 0.3 });
    }
  };

  const targets = [...document.querySelectorAll(interactiveSelector)];
  targets.forEach((el) => {
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
  });

  let activeMedia = null;
  const syncMediaLabel = () => {
    if (!activeMedia) return;
    label.textContent = activeMedia.dataset.mediaState === 'playing' ? 'Pause' : 'Play';
  };

  const mediaTargets = [...document.querySelectorAll(mediaSelector)];
  const mediaCleanups = mediaTargets.map((mediaEl) => {
    const onMediaEnter = () => {
      activeMedia = mediaEl;
      dot.classList.add('cursor--media');
      gsap.to(dot, { scale: 1, duration: 0.25 });
      syncMediaLabel();
    };

    const onMediaLeave = () => {
      if (activeMedia === mediaEl) activeMedia = null;
      dot.classList.remove('cursor--media');
      label.textContent = '';
    };

    const onMediaState = () => {
      if (activeMedia === mediaEl) syncMediaLabel();
    };

    mediaEl.addEventListener('mouseenter', onMediaEnter);
    mediaEl.addEventListener('mouseleave', onMediaLeave);
    mediaEl.addEventListener('media:state', onMediaState);

    return () => {
      mediaEl.removeEventListener('mouseenter', onMediaEnter);
      mediaEl.removeEventListener('mouseleave', onMediaLeave);
      mediaEl.removeEventListener('media:state', onMediaState);
    };
  });

  return () => {
    moveCursor.cancel();
    window.removeEventListener('mousemove', moveCursor);
    targets.forEach((el) => {
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
    });
    mediaCleanups.forEach((fn) => fn());
    dot.classList.remove('cursor--media');
    label.textContent = '';
    document.body.classList.remove('has-cursor');
  };
}
