// Reusable velocity-reactive marquee.
// Pauses animation, ScrollTrigger velocity listener, and active tweens when off-screen or hidden.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createObserver } from '../utils/observer.js';
import { debounce, throttle } from '../utils/performance.js';

gsap.registerPlugin(ScrollTrigger);

export function initMarquee(
  selector = '.marquee__inner',
  { duration = 24, maxBoost = 5, settleDelay = 120, settleDuration = 0.8 } = {}
) {
  const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!el) return () => {};

  let isVisible = false;

  const marquee = gsap.to(el, {
    xPercent: -50,
    ease: 'none',
    duration,
    repeat: -1,
    paused: true,
  });

  const settle = debounce(() => {
    if (!isVisible || document.hidden) return;
    gsap.to(marquee, { timeScale: 1, duration: settleDuration, ease: 'power2.out' });
  }, settleDelay);

  const onScrollUpdate = throttle((self) => {
    if (!isVisible || document.hidden) return;
    const v = Math.abs(self.getVelocity());
    marquee.timeScale(1 + Math.min(v / 600, maxBoost));
    settle();
  }, 16);

  const trigger = ScrollTrigger.create({
    onUpdate: onScrollUpdate,
  });
  trigger.disable();

  const pauseMarquee = () => {
    settle.cancel();
    onScrollUpdate.cancel();
    gsap.killTweensOf(marquee);
    trigger.disable();
    marquee.pause().timeScale(1);
  };

  const playMarquee = () => {
    if (document.hidden) return;
    trigger.enable();
    marquee.play();
  };

  const container = el.parentElement || el;
  const observer = createObserver({ threshold: 0.01, rootMargin: '0px', once: false });
  observer.observe(container, (_target, _entry, intersecting) => {
    isVisible = intersecting;
    if (intersecting) playMarquee();
    else pauseMarquee();
  });

  const onVisibilityChange = () => {
    if (document.hidden) pauseMarquee();
    else if (isVisible) playMarquee();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    observer.disconnect();
    pauseMarquee();
    trigger.kill();
    marquee.kill();
  };
}
