// Interactive WebGL shader background for the footer.
// Renders flowing editorial contours in the site's palette and pauses off-screen.

import { createObserver } from '../utils/observer.js';
import { debounce, throttle } from '../utils/performance.js';

const VERT_SRC = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float gridLine(vec2 p, float scale, float px, float width) {
    vec2 g = abs(fract(p * scale - 0.5) - 0.5) / (px * scale);
    float d = min(g.x, g.y);
    return 1.0 - smoothstep(0.0, width, d);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float aspect = u_res.x / max(u_res.y, 1.0);
    float px = 1.0 / max(min(u_res.x, u_res.y), 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

    // Subtle pointer lens warp
    vec2 m = vec2((u_mouse.x - 0.5) * aspect, (1.0 - u_mouse.y) - 0.5);
    float dist = length(p - m);
    vec2 warped = p + normalize(p - m + 1e-4) * exp(-dist * 3.0) * 0.035;

    // Multi-scale tech coordinate grid
    float major = gridLine(warped, 6.0, px, 1.35);
    float minor = gridLine(warped, 24.0, px, 1.1);

    // Grid cell intersection nodes
    vec2 cellId = floor(warped * 6.0 + 0.5);
    vec2 cellLocal = fract(warped * 6.0 + 0.5) - 0.5;
    float nodeDist = length(cellLocal);
    float node = 1.0 - smoothstep(0.035, 0.075, nodeDist);
    float nodeBlink = 0.4 + 0.6 * sin(u_time * 1.8 + hash(cellId) * 6.2831);

    // Travelling data pulses along grid tracks
    float trackX = exp(-abs(cellLocal.y) * 28.0);
    float trackY = exp(-abs(cellLocal.x) * 28.0);
    float pulseH = smoothstep(0.92, 1.0, sin(warped.x * 4.5 - u_time * 2.2 + hash(vec2(cellId.y, 1.0)) * 6.28));
    float pulseV = smoothstep(0.94, 1.0, sin(warped.y * 4.5 + u_time * 1.7 + hash(vec2(cellId.x, 2.0)) * 6.28));
    float dataPulse = trackX * pulseH + trackY * pulseV;

    // Subtle horizontal scan sweep
    float scan = exp(-abs(fract(uv.y - u_time * 0.08) - 0.5) * 18.0) * 0.14;

    // Palette: deep ink/sea base with crisp sand/signal tech accents
    vec3 ink     = vec3(0.075, 0.095, 0.105);
    vec3 sea     = vec3(0.184, 0.365, 0.384);
    vec3 sand    = vec3(0.839, 0.788, 0.690);
    vec3 signal  = vec3(0.910, 0.275, 0.165);

    vec3 col = mix(ink, sea, 0.45 + 0.35 * (1.0 - uv.y));
    col = mix(col, sea * 1.35, minor * 0.22);
    col = mix(col, sand, major * 0.14);
    col = mix(col, sand, node * nodeBlink * 0.35);
    col = mix(col, signal, dataPulse * 0.45);
    col += sea * scan;

    // Interactive cursor spotlight & signal node highlight
    float spotlight = exp(-dist * 3.2);
    col = mix(col, signal, spotlight * (0.14 + node * 0.45 + major * 0.25));

    // Fine digital grain
    col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.018;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function initContactWebGL(selector = '.contact') {
  const container = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!container) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'contact__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) {
    canvas.remove();
    return () => {};
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    canvas.remove();
    return () => {};
  }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.remove();
    return () => {};
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'u_res');
  const uTime = gl.getUniformLocation(program, 'u_time');
  const uMouse = gl.getUniformLocation(program, 'u_mouse');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = null;
  let isVisible = false;
  let startTime = performance.now();
  let elapsed = 0;
  const targetMouse = { x: 0.5, y: 0.5 };
  const currentMouse = { x: 0.5, y: 0.5 };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(container.clientWidth * dpr));
    const height = Math.max(1, Math.floor(container.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  };

  const renderFrame = (now) => {
    if (!reduceMotion) {
      elapsed = (now - startTime) * 0.001;
    }
    currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
    currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uMouse, currentMouse.x, currentMouse.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const loop = (now) => {
    if (!isVisible || document.hidden || reduceMotion) {
      rafId = null;
      return;
    }
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  };

  const startLoop = () => {
    if (reduceMotion) {
      resize();
      renderFrame(performance.now());
      return;
    }
    if (rafId !== null || document.hidden) return;
    startTime = performance.now() - elapsed * 1000;
    rafId = requestAnimationFrame(loop);
  };

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const onMouseMove = throttle((e) => {
    const r = container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    targetMouse.x = (e.clientX - r.left) / r.width;
    targetMouse.y = (e.clientY - r.top) / r.height;
  }, 16);

  const onResize = debounce(() => {
    resize();
    if (isVisible) renderFrame(performance.now());
  }, 150);

  const onVisibilityChange = () => {
    if (document.hidden) stopLoop();
    else if (isVisible) startLoop();
  };

  resize();
  const observer = createObserver({ threshold: 0, rootMargin: '0px', once: false });
  observer.observe(container, (_target, _entry, intersecting) => {
    isVisible = intersecting;
    if (intersecting) startLoop();
    else stopLoop();
  });

  container.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    stopLoop();
    observer.disconnect();
    onMouseMove.cancel();
    onResize.cancel();
    container.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    canvas.remove();
  };
}
