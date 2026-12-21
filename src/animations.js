// Page animation orchestrator.
// Delegates reusable behaviors to ./reveal.js and ./effects/*.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { initReveals } from './reveal.js';
import { initMedia } from './components/media.js';
import { initLoader } from './components/loader.js';
import { initMarquee } from './effects/marquee.js';
import { initMagnetic } from './effects/magnetic.js';
import { initCustomCursor } from './effects/cursor.js';
import { initNav } from './effects/nav.js';
import { initContactWebGL } from './effects/footer-webgl.js';
import { initSmoothScroll } from './effects/smooth-scroll.js';
import { initSectionObserver } from './effects/section-observer.js';
import { debounce } from './utils/performance.js';

gsap.registerPlugin(ScrollTrigger);

/* Split a hero word into per-letter spans, keeping <em> styling intact. */
function splitHeroWord(wordEl) {
  const target = wordEl.querySelector('em') || wordEl;
  target.innerHTML = [...target.textContent]
    .map((c) => `<span class="hero__char" aria-hidden="true">${c}</span>`)
    .join('');
  return [...target.querySelectorAll('.hero__char')];
}

/* 1. Hero intro: one orchestrated moment. */
function heroIntro() {
  const letters = [...document.querySelectorAll('.hero__name .hero__word')].flatMap(splitHeroWord);
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });

  intro
    .from('.hero__sun', { scale: 0, rotation: -90, duration: 1.4, ease: 'expo.out' })
    .from(letters, { yPercent: 115, rotate: 5, duration: 1.2, stagger: 0.035 }, '-=1.0')
    .from('.hero__lede, .hero__sub span', { y: 24, opacity: 0, duration: 0.9, stagger: 0.1 }, '-=0.8')
    .from('.nav', { opacity: 0, duration: 0.8 }, '-=0.9');

  gsap.to('.hero__sun', {
    yPercent: 60,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* 2. Pinned horizontal case studies on larger viewports. */
function horizontalWork() {
  const track = document.querySelector('.work__track');
  const work = document.querySelector('.work');
  if (!track || !work) return;

  const mm = gsap.matchMedia();

  mm.add('(min-width: 721px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

    const slide = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: work,
        pin: true,
        scrub: 1,
        start: 'top top',
        end: () => `+=${distance()}`,
        invalidateOnRefresh: true,
      },
    });

    document.querySelectorAll('.work__visual').forEach((vis) => {
      gsap.fromTo(
        vis.children,
        { scale: 0.82 },
        {
          scale: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: {
            containerAnimation: slide,
            trigger: vis,
            start: 'left 90%',
            end: 'left 40%',
            scrub: true,
          },
        }
      );
    });
  });

  mm.add('(max-width: 720px)', () => {
    gsap.utils.toArray('.work__project').forEach((p) => {
      gsap.from(p, {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: p, start: 'top 88%' },
      });
    });
  });
}

/* 3. Contact link drifts in as the section arrives. */
function contactReveal() {
  gsap.from('.contact__link', {
    xPercent: -4,
    opacity: 0,
    duration: 1.1,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 60%' },
  });
}

export function initAnimations() {
  document.body.classList.remove('no-js');

  const cleanups = [];
  cleanups.push(initSmoothScroll());
  cleanups.push(initMedia());
  cleanups.push(initNav('.nav'));
  cleanups.push(initSectionObserver('main > section, footer'));
  cleanups.push(initContactWebGL('.contact'));

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    initLoader('.loader');
    return () => cleanups.forEach((fn) => fn());
  }

  let destroyed = false;
  const ctx = gsap.context(() => {
    cleanups.push(initMarquee('.marquee__inner'));
    horizontalWork();
    cleanups.push(initReveals());
    contactReveal();
    cleanups.push(initMagnetic('.contact__magnetic'));
    cleanups.push(initCustomCursor('.cursor'));
  });

  initLoader('.loader').then(() => {
    if (!destroyed) ctx.add(() => heroIntro());
  });

  const onLoad = () => ScrollTrigger.refresh();
  const onResize = debounce(() => ScrollTrigger.refresh(), 200);

  window.addEventListener('load', onLoad);
  window.addEventListener('resize', onResize, { passive: true });

  return () => {
    destroyed = true;
    onResize.cancel();
    window.removeEventListener('load', onLoad);
    window.removeEventListener('resize', onResize);
    cleanups.forEach((fn) => fn());
    ctx.revert();
  };
}
