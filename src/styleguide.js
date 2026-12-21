// Entry point for styleguide.html.
// Initializes reusable reveal, marquee, magnetic, and cursor modules.

import './styles/main.scss';
import { initReveals } from './reveal.js';
import { initMedia } from './components/media.js';
import { initMarquee } from './effects/marquee.js';
import { initMagnetic } from './effects/magnetic.js';
import { initCustomCursor } from './effects/cursor.js';
import { initNav } from './effects/nav.js';
import { initSmoothScroll } from './effects/smooth-scroll.js';

document.body.classList.remove('no-js');
initSmoothScroll();
initMedia();
initNav('.nav');

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  initReveals();
  initMarquee('.marquee__inner');
  initMagnetic('.contact__magnetic, [data-magnetic]');
  initCustomCursor('.cursor');
}
