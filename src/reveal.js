// Reusable scroll-reveal system.
// Uses IntersectionObserver (via createObserver) for discrete reveals and
// GSAP ScrollTrigger for continuous scroll-scrubbed reveals (data-reveal-scrub="true").
//
// Apply `.reveal` + modifier classes to any element:
//   .reveal--fade / --slide-up / --slide-down / --slide-left / --slide-right / --scale
//   .reveal--words / --chars   (splits text into spans)
//   .reveal--stagger-children  (staggers direct children)
// Data attributes:
//   data-reveal-delay, data-reveal-duration, data-reveal-stagger,
//   data-reveal-start, data-reveal-end, data-reveal-threshold,
//   data-reveal-root-margin, data-reveal-once, data-reveal-scrub

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createObserver } from './utils/observer.js';

gsap.registerPlugin(ScrollTrigger);

const DEFAULTS = {
  selector: '.reveal',
  duration: 0.8,
  start: 'top 80%',
  end: undefined,
  rootMargin: '0px 0px -20% 0px',
  threshold: 0,
  ease: 'power3.out',
  once: false,
};

const DIRECTION_OFFSETS = [
  ['reveal--slide-up', { y: 40 }],
  ['reveal--slide-down', { y: -40 }],
  ['reveal--slide-left', { x: -40 }],
  ['reveal--slide-right', { x: 40 }],
  ['reveal--scale', { scale: 0.85 }],
];

function getNum(el, name, fallback) {
  const ds = el.dataset[`reveal${name.charAt(0).toUpperCase() + name.slice(1)}`];
  if (ds !== undefined && ds !== '') return parseFloat(ds);
  const css = getComputedStyle(el).getPropertyValue(`--reveal-${name}`);
  if (css.trim()) return parseFloat(css);
  return fallback;
}

function splitText(el, { mode, className }) {
  const text = el.textContent.trim();
  if (!el.getAttribute('aria-label')) {
    el.setAttribute('aria-label', text);
  }

  if (mode === 'words') {
    el.innerHTML = text
      .split(/\s+/)
      .map((w) => `<span class="${className}" aria-hidden="true">${w}</span>`)
      .join(' ');
  } else {
    el.innerHTML = [...text]
      .map((c) => (c === ' ' ? '&nbsp;' : `<span class="${className}" aria-hidden="true">${c}</span>`))
      .join('');
  }

  return [...el.querySelectorAll(`.${className}`)];
}

function resolveRevealSpec(el, stagger) {
  if (el.classList.contains('reveal--words')) {
    return {
      targets: splitText(el, { mode: 'words', className: 'reveal__word' }),
      from: { autoAlpha: 0, y: 10 },
      to: { autoAlpha: 1, y: 0 },
      stagger: stagger || 0.05,
    };
  }

  if (el.classList.contains('reveal--chars')) {
    return {
      targets: splitText(el, { mode: 'chars', className: 'reveal__char' }),
      from: { autoAlpha: 0, y: 10 },
      to: { autoAlpha: 1, y: 0 },
      stagger: stagger || 0.02,
    };
  }

  if (el.classList.contains('reveal--stagger-children')) {
    return {
      targets: [...el.children],
      from: { autoAlpha: 0, y: 20 },
      to: { autoAlpha: 1, y: 0 },
      stagger: stagger || 0.08,
    };
  }

  const from = { autoAlpha: 0 };
  const to = { autoAlpha: 1, y: 0, x: 0, scale: 1 };

  for (const [cls, offset] of DIRECTION_OFFSETS) {
    if (el.classList.contains(cls)) Object.assign(from, offset);
  }

  return { targets: el, from, to, stagger: 0 };
}

export function initReveals(opts = {}) {
  const options = { ...DEFAULTS, ...opts };
  const observerPool = new Map();
  const tweens = [];

  const getObserver = (rootMargin, threshold, once) => {
    const key = `${rootMargin}|${threshold}|${once}`;
    if (!observerPool.has(key)) {
      observerPool.set(key, createObserver({ rootMargin, threshold, once }));
    }
    return observerPool.get(key);
  };

  document.querySelectorAll(options.selector).forEach((el) => {
    const duration = getNum(el, 'duration', options.duration);
    const delay = getNum(el, 'delay', 0);
    const stagger = getNum(el, 'stagger', 0);
    const scrub = el.dataset.revealScrub === 'true';
    const once = el.dataset.revealOnce !== undefined
      ? el.dataset.revealOnce === 'true'
      : options.once;

    const { targets, from, to, stagger: resolvedStagger } = resolveRevealSpec(el, stagger);

    if (scrub) {
      const start = el.dataset.revealStart || options.start;
      const end = el.dataset.revealEnd || options.end || 'bottom 55%';
      const tween = gsap.fromTo(targets, from, {
        ...to,
        duration,
        ease: 'none',
        stagger: resolvedStagger,
        scrollTrigger: { trigger: el, start, end, scrub: true },
      });
      tweens.push(tween);
      return;
    }

    gsap.set(targets, from);
    const tween = gsap.to(targets, {
      ...to,
      duration,
      delay,
      ease: options.ease,
      stagger: resolvedStagger,
      paused: true,
    });
    tweens.push(tween);

    const threshold = getNum(el, 'threshold', options.threshold);
    const rootMargin = el.dataset.revealRootMargin || options.rootMargin;
    const observer = getObserver(rootMargin, threshold, once);

    observer.observe(el, (_target, _entry, isIntersecting) => {
      if (isIntersecting) tween.play();
      else if (!once) tween.reverse();
    });
  });

  return () => {
    observerPool.forEach((obs) => obs.disconnect());
    observerPool.clear();
    tweens.forEach((tw) => {
      tw.scrollTrigger?.kill();
      tw.kill();
    });
  };
}

export function refreshReveals() {
  ScrollTrigger.refresh();
}
