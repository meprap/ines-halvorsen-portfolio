// Reusable Media Component.
// Supports: image, video, youtube, vimeo.
//
// Usage (declarative):
//   <div class="media media--fullscreen"
//        data-media-type="youtube"
//        data-media-src="https://www.youtube.com/watch?v=..."
//        data-media-autoplay="true"
//        data-media-loop="true"
//        data-media-muted="true"
//        data-media-controls="false"
//        data-media-poster="/images/poster.jpg"
//        data-media-alt="Description">
//   </div>
//
// Automatically pauses video/YouTube/Vimeo when scrolled off-screen or when tab is hidden.

import { createObserver } from '../utils/observer.js';

const YOUTUBE_RE = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const VIMEO_RE = /(?:vimeo\.com\/(?:video\/)?|player\.vimeo\.com\/video\/)(\d+)/;

export function parseMediaSource(type, src = '') {
  const cleanSrc = src.trim();
  if (!cleanSrc) return { type, id: '', src: '' };

  if (type === 'youtube' || (!type && YOUTUBE_RE.test(cleanSrc))) {
    const match = cleanSrc.match(YOUTUBE_RE);
    const id = match ? match[1] : cleanSrc;
    return { type: 'youtube', id, src: cleanSrc };
  }

  if (type === 'vimeo' || (!type && VIMEO_RE.test(cleanSrc))) {
    const match = cleanSrc.match(VIMEO_RE);
    const id = match ? match[1] : cleanSrc;
    return { type: 'vimeo', id, src: cleanSrc };
  }

  if (type === 'video' || /\.(mp4|webm|ogg)(\?.*)?$/i.test(cleanSrc)) {
    return { type: 'video', id: '', src: cleanSrc };
  }

  return { type: 'image', id: '', src: cleanSrc };
}

function buildYouTubeUrl(id, { muted, loop, controls }) {
  const params = new URLSearchParams({
    enablejsapi: '1',
    playsinline: '1',
    rel: '0',
    autoplay: '0',
    mute: muted ? '1' : '0',
    controls: controls ? '1' : '0',
  });
  if (loop) {
    params.set('loop', '1');
    params.set('playlist', id);
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

function buildVimeoUrl(id, { muted, loop, controls }, originalSrc = '') {
  const params = new URLSearchParams({
    dnt: '1',
    autopause: '0',
    playsinline: '1',
    autoplay: '0',
    muted: muted ? '1' : '0',
    loop: loop ? '1' : '0',
    controls: controls ? '1' : '0',
  });
  const queryIndex = originalSrc.indexOf('?');
  if (queryIndex !== -1) {
    const extra = new URLSearchParams(originalSrc.slice(queryIndex + 1));
    if (extra.has('app_id')) params.set('app_id', extra.get('app_id'));
    if (extra.has('player_id')) params.set('player_id', extra.get('player_id'));
  }
  return `https://player.vimeo.com/video/${id}?${params.toString()}`;
}

function sendEmbedCommand(iframe, type, action) {
  if (!iframe?.contentWindow) return;
  if (type === 'youtube') {
    const func = action === 'play' ? 'playVideo' : 'pauseVideo';
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
  } else if (type === 'vimeo') {
    iframe.contentWindow.postMessage(JSON.stringify({ method: action }), '*');
  }
}

export function createMediaElement(config) {
  const {
    type: rawType,
    src,
    alt = '',
    title = 'Embedded media',
    poster = '',
    autoplay = false,
    muted = true,
    loop = true,
    controls = false,
    lazy = false,
  } = config;

  const parsed = parseMediaSource(rawType, src);

  if (parsed.type === 'image') {
    const img = document.createElement('img');
    img.className = 'media__item media__item--image';
    img.alt = alt;
    img.decoding = 'async';
    img.loading = lazy ? 'lazy' : 'eager';
    img.src = parsed.src;
    return { node: img, type: 'image' };
  }

  if (parsed.type === 'video') {
    const video = document.createElement('video');
    video.className = 'media__item media__item--video';
    video.playsInline = true;
    video.muted = muted;
    video.loop = loop;
    video.controls = controls;
    video.preload = lazy ? 'none' : 'metadata';
    if (poster) video.poster = poster;
    video.src = parsed.src;
    return { node: video, type: 'video' };
  }

  const iframe = document.createElement('iframe');
  iframe.className = `media__item media__item--${parsed.type}`;
  iframe.title = title;
  iframe.loading = lazy ? 'lazy' : 'eager';
  iframe.allow = 'autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';

  const url =
    parsed.type === 'youtube'
      ? buildYouTubeUrl(parsed.id, { muted, loop, controls })
      : buildVimeoUrl(parsed.id, { muted, loop, controls }, parsed.src);

  if (!controls) {
    iframe.setAttribute('tabindex', '-1');
    iframe.classList.add('media__item--bg');
  }

  iframe.src = url;
  return { node: iframe, type: parsed.type };
}

function readConfig(el) {
  const ds = el.dataset;
  return {
    type: ds.mediaType || '',
    src: ds.mediaSrc || '',
    alt: ds.mediaAlt ?? '',
    title: ds.mediaTitle || 'Embedded media',
    poster: ds.mediaPoster || '',
    autoplay: ds.mediaAutoplay === 'true',
    muted: ds.mediaMuted !== 'false',
    loop: ds.mediaLoop !== 'false',
    controls: ds.mediaControls === 'true',
    lazy: ds.mediaLazy === 'true',
  };
}

export function initMedia(selector = '.media[data-media-src]') {
  const elements = [...document.querySelectorAll(selector)];
  if (!elements.length) return () => {};

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const observer = createObserver({ threshold: 0, rootMargin: '0px', once: false });
  const instances = [];

  elements.forEach((container) => {
    const config = readConfig(container);
    if (!config.src) return;
    if (reduceMotion) config.autoplay = false;

    const { node, type } = createMediaElement(config);
    container.prepend(node);

    if (type === 'image') return;

    let isVisible = false;
    let isReady = type === 'video';
    let isPlaying = false;
    let userPaused = false;

    const canToggle = !config.controls && container.getAttribute('aria-hidden') !== 'true';

    const setMediaState = (playing) => {
      isPlaying = playing;
      if (canToggle) {
        container.dataset.mediaState = playing ? 'playing' : 'paused';
        container.dispatchEvent(new CustomEvent('media:state', { detail: { playing } }));
      }
    };

    const controlPlayback = (action) => {
      if (type === 'video') {
        if (action === 'play') {
          node.play().then(() => setMediaState(true)).catch(() => setMediaState(false));
        } else {
          node.pause();
          setMediaState(false);
        }
      } else {
        if (isReady) sendEmbedCommand(node, type, action);
        setMediaState(action === 'play');
      }
    };

    setMediaState(false);

    if (canToggle) {
      container.addEventListener('click', () => {
        if (isPlaying) {
          userPaused = true;
          controlPlayback('pause');
        } else {
          userPaused = false;
          controlPlayback('play');
        }
      });
    }

    if (type !== 'video') {
      node.addEventListener('load', () => {
        isReady = true;
        if (isVisible && config.autoplay && !userPaused && !document.hidden) {
          controlPlayback('play');
        } else {
          controlPlayback('pause');
        }
      });
    }

    observer.observe(container, (_target, _entry, intersecting) => {
      isVisible = intersecting;
      if (intersecting && config.autoplay && !userPaused && !document.hidden) {
        controlPlayback('play');
      } else if (!intersecting) {
        controlPlayback('pause');
      }
    });

    instances.push({
      container,
      node,
      config,
      controlPlayback,
      isVisible: () => isVisible,
      isUserPaused: () => userPaused,
    });
  });

  const onVisibilityChange = () => {
    instances.forEach((inst) => {
      if (document.hidden) inst.controlPlayback('pause');
      else if (inst.isVisible() && inst.config.autoplay && !inst.isUserPaused()) {
        inst.controlPlayback('play');
      }
    });
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    observer.disconnect();
    instances.forEach(({ node }) => node.remove());
  };
}
