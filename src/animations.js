// All GSAP motion lives here. Each block is independent so you can delete
// or reorder effects without breaking the rest.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* Split a hero word into per-letter spans, keeping the <em> styling intact. */
function splitWord(wordEl) {
  const target = wordEl.querySelector('em') || wordEl;
  target.innerHTML = [...target.textContent]
    .map((c) => `<span class="ch" aria-hidden="true">${c}</span>`)
    .join('');
  return [...target.querySelectorAll('.ch')];
}

/* 1. Hero intro: one orchestrated moment. */
function heroIntro() {
  const letters = [...document.querySelectorAll('.hero-name .word')].flatMap(splitWord);
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });

  intro
    .from('.sun', { scale: 0, rotation: -90, duration: 1.4, ease: 'expo.out' })
    .from(letters, { yPercent: 115, rotate: 5, duration: 1.2, stagger: 0.035 }, '-=1.0')
    .from('.hero-lede, .hero-sub span', { y: 24, opacity: 0, duration: 0.9, stagger: 0.1 }, '-=0.8')
    .from('.nav', { opacity: 0, duration: 0.8 }, '-=0.9');

  /* Sun drifts as you scroll away from the hero */
  gsap.to('.sun', {
    yPercent: 60,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });
}

/* 2. Marquee speeds up with scroll velocity, then eases back. */
function velocityMarquee() {
  const marquee = gsap.to('.marquee-inner', {
    xPercent: -50,
    ease: 'none',
    duration: 24,
    repeat: -1
  });

  let settle;
  ScrollTrigger.create({
    onUpdate(self) {
      const v = Math.abs(self.getVelocity());
      marquee.timeScale(1 + Math.min(v / 600, 5));
      clearTimeout(settle);
      settle = setTimeout(() => {
        gsap.to(marquee, { timeScale: 1, duration: 0.8, ease: 'power2.out' });
      }, 120);
    }
  });
}

/* 3. Pinned horizontal case studies on larger viewports.
      On small screens the track stacks vertically instead. */
function horizontalWork() {
  const track = document.querySelector('.track');
  const work = document.querySelector('.work');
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
        invalidateOnRefresh: true
      }
    });

    /* Shapes inside each visual scale up as the project slides into view */
    document.querySelectorAll('.project-visual').forEach((vis) => {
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
            scrub: true
          }
        }
      );
    });
  });

  mm.add('(max-width: 720px)', () => {
    gsap.utils.toArray('.project').forEach((p) => {
      gsap.from(p, {
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: p, start: 'top 88%' }
      });
    });
  });
}

/* 4. About: words light up as you read. */
function aboutReveal() {
  const aboutP = document.querySelector('.about-text');
  aboutP.innerHTML = aboutP.textContent
    .trim()
    .split(/\s+/)
    .map((w) => `<span class="w">${w}</span>`)
    .join(' ');

  gsap.to('.about .w', {
    opacity: 1,
    stagger: 0.1,
    ease: 'none',
    scrollTrigger: { trigger: '.about', start: 'top 70%', end: 'bottom 60%', scrub: true }
  });

  gsap.from('.about-facts', {
    y: 40,
    opacity: 0,
    duration: 1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.about-facts', start: 'top 90%' }
  });
}

/* 5. Contact link drifts in as the section arrives. */
function contactReveal() {
  gsap.from('.contact-link', {
    xPercent: -4,
    opacity: 0,
    duration: 1.1,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 60%' }
  });
}

/* 6. Magnetic buttons and a lagging custom cursor on fine-pointer devices. */
function pointerEffects() {
  const canHover = window.matchMedia('(pointer: fine)').matches;
  if (!canHover) return;

  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * 0.3;
      const y = (e.clientY - (r.top + r.height / 2)) * 0.3;
      gsap.to(el, { x, y, duration: 0.4, ease: 'power3.out' });
    });
    el.addEventListener('mouseleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
    });
  });

  document.body.classList.add('has-cursor');
  const dot = document.querySelector('.cursor');
  const setX = gsap.quickTo(dot, 'x', { duration: 0.35, ease: 'power3' });
  const setY = gsap.quickTo(dot, 'y', { duration: 0.35, ease: 'power3' });

  window.addEventListener('mousemove', (e) => {
    setX(e.clientX);
    setY(e.clientY);
  });

  document.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => gsap.to(dot, { scale: 3.2, duration: 0.3 }));
    el.addEventListener('mouseleave', () => gsap.to(dot, { scale: 1, duration: 0.3 }));
  });
}

export function initAnimations() {
  document.body.classList.remove('no-js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  heroIntro();
  velocityMarquee();
  horizontalWork();
  aboutReveal();
  contactReveal();
  pointerEffects();

  /* Re-measure once fonts and images have settled. */
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
