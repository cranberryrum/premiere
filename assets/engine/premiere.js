/*
 * Premiere — a deterministic timeline for product films.
 *
 * Every frame is a pure function of time t. There are no CSS transitions,
 * no requestAnimationFrame state, no timers: seek(t) puts every element
 * exactly where it belongs at t. That is what lets the renderer capture
 * 60 perfect frames a second and what lets the preview scrub.
 *
 *   const film = Premiere.film({ duration: 11 });
 *   film.set(card, { opacity: 0, y: 40 });
 *   film.to(card, 0.4, 0.8, { opacity: 1, y: 0 }, 'out');
 *   film.shot(2.0, 1.4, { cx: 960, cy: 540, scale: 0.6 });   // camera
 *   film.start();
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- easing
  // Curves are the ones the `animate` skill sanctions, plus a spring.
  // Measured against the reference films: entrances and lifts have an
  // instant attack and a long tail (ease-out); camera moves accelerate
  // and settle roughly symmetrically (ease-in-out).
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t;
    const sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x, d = dx(t);
        if (Math.abs(e) < 1e-6) return sy(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-6) break;
        if (x > v) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return sy(t);
    };
  }

  // Apple-style spring: perceptual duration + bounce (0 = critically damped).
  function spring({ duration = 0.5, bounce = 0 } = {}) {
    const w = (2 * Math.PI) / duration;
    const z = 1 - Math.max(0, Math.min(0.9, bounce));
    const raw = s => {
      if (z >= 1) return 1 - Math.exp(-w * s) * (1 + w * s);
      const wd = w * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w * s) * (Math.cos(wd * s) + (z * w / wd) * Math.sin(wd * s));
    };
    // A spring tween is given its own length; map p in [0,1] onto ~1.6x the
    // perceptual duration (where it has visually settled) and pin the end.
    const span = duration * 1.6;
    const end = raw(span);
    const f = p => (p >= 1 ? 1 : raw(p * span) / end);
    f.isSpring = true;
    return f;
  }

  const EASE = {
    linear: p => p,
    out: bezier(0.23, 1, 0.32, 1),        // entrances, lifts, things arriving
    inOut: bezier(0.77, 0, 0.175, 1),     // camera moves, things travelling on screen
    drawer: bezier(0.32, 0.72, 0, 1),     // iOS sheet / drawer
    soft: bezier(0.45, 0, 0.55, 1),       // gentle in-out for long scrolls and drifts
  };
  function ease(e) {
    if (typeof e === 'function') return e;
    if (e == null) return EASE.inOut;
    if (EASE[e]) return EASE[e];
    if (Array.isArray(e)) return bezier.apply(null, e);
    throw new Error('Unknown ease: ' + e);
  }

  // -------------------------------------------------------------- helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const DEFAULTS = { x: 0, y: 0, z: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, rotateX: 0, rotateY: 0, opacity: 1, blur: 0 };
  const TRANSFORM = ['x', 'y', 'z', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY'];

  function applyElement(el, v) {
    const s = el.style;
    let tf = '';
    if (v.x || v.y || v.z) tf += `translate3d(${v.x || 0}px,${v.y || 0}px,${v.z || 0}px) `;
    if (v.rotateX) tf += `rotateX(${v.rotateX}deg) `;
    if (v.rotateY) tf += `rotateY(${v.rotateY}deg) `;
    if (v.rotate) tf += `rotate(${v.rotate}deg) `;
    const sc = v.scale == null ? 1 : v.scale;
    const sx = sc * (v.scaleX == null ? 1 : v.scaleX), sy = sc * (v.scaleY == null ? 1 : v.scaleY);
    if (sx !== 1 || sy !== 1) tf += sx === sy ? `scale(${sx}) ` : `scale(${sx},${sy}) `;
    s.transform = tf.trim();
    if ('opacity' in v) {
      s.opacity = clamp(v.opacity, 0, 1);
      s.visibility = v.opacity <= 0.001 ? 'hidden' : '';
    }
    if ('blur' in v) s.filter = v.blur > 0.01 ? `blur(${v.blur}px)` : '';
    for (const k in v) if (k.startsWith('--')) s.setProperty(k, v[k]);
  }

  // ------------------------------------------------------------------ film
  function film(opts = {}) {
    const W = opts.width || 1920, H = opts.height || 1080;
    const stage = opts.stage || document.querySelector('.stage');
    const cameraEl = opts.camera || stage.querySelector('.camera');
    const tracks = new Map();        // target -> { base:{}, segs:{prop:[...]}, apply }
    const everys = [];
    let duration = opts.duration || 10;
    let built = false;

    function track(target) {
      let tr = tracks.get(target);
      if (!tr) {
        tr = { base: {}, segs: {}, apply: target instanceof Element ? v => applyElement(target, v) : null };
        tracks.set(target, tr);
      }
      return tr;
    }
    function targets(t) {
      if (typeof t === 'string') return Array.from(stage.querySelectorAll(t));
      if (t instanceof Element || !t.length) return [t];
      return Array.from(t);
    }

    const api = {
      W, H, stage, EASE,
      get duration() { return duration; },
      set duration(d) { duration = d; },

      /** Set starting values (t = 0). */
      set(target, props) {
        for (const el of targets(target)) Object.assign(track(el).base, props);
        return api;
      },

      /**
       * Tween props from whatever they are at t0 to `props`, over dur seconds.
       * ease: 'out' | 'inOut' | 'drawer' | 'soft' | 'linear' | [x1,y1,x2,y2] | fn
       * Each target can be an element, a selector, a list, or a plain object.
       */
      to(target, t0, dur, props, e, stagger = 0) {
        targets(target).forEach((el, i) => {
          const tr = track(el), start = t0 + i * stagger;
          for (const k in props) {
            (tr.segs[k] = tr.segs[k] || []).push({ t0: start, t1: start + Math.max(dur, 1e-4), to: props[k], ease: ease(e) });
          }
        });
        return api;
      },

      /** Instant change at time t. */
      cut(target, t, props) { return api.to(target, t, 1e-4, props, 'linear'); },

      /** Run fn(t) every frame (after tweens). Use for counters, scroll-linked UI, anything custom. */
      every(fn) { everys.push(fn); return api; },

      /**
       * Move the camera. The camera looks at world point (cx, cy) at a given
       * scale; the point always lands at the centre of the frame. Scale is
       * interpolated geometrically so zooms feel even.
       */
      shot(t0, dur, { cx, cy, scale }, e = 'inOut') {
        const p = {};
        if (cx != null) p.cx = cx;
        if (cy != null) p.cy = cy;
        if (scale != null) p.logScale = Math.log(scale);
        return api.to(camera, t0, dur, p, e);
      },
      frame(cx, cy, scale) { Object.assign(track(camera).base, { cx, cy, logScale: Math.log(scale) }); return api; },

      /** World rect of an element at its natural layout (call in setup, before start). */
      rect(el) {
        const c = cameraEl.getBoundingClientRect(), r = el.getBoundingClientRect();
        const k = c.width / cameraEl.offsetWidth || 1;
        const x = (r.left - c.left) / k, y = (r.top - c.top) / k, w = r.width / k, h = r.height / k;
        return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
      },

      /** Value of a property of a target at time t (handy for chaining custom motion). */
      value(target, prop, t) { return evalProp(track(target), prop, t); },

      seek(t) {
        if (!built) build();
        t = clamp(t, 0, duration);
        for (const [target, tr] of tracks) {
          const v = {};
          const props = new Set([...Object.keys(tr.base), ...Object.keys(tr.segs)]);
          for (const k of props) v[k] = evalProp(tr, k, t);
          if (tr.apply) tr.apply(v); else if (target !== camera) Object.assign(target, v);
        }
        for (const fn of everys) fn(t);
        api.time = t;
      },

      start() { build(); boot(api); return api; },
      time: 0,
    };

    // The camera is a virtual target: (cx, cy, scale) -> a transform on .camera
    const camera = { };
    track(camera).base = { cx: W / 2, cy: H / 2, logScale: 0 };
    track(camera).apply = v => {
      const s = Math.exp(v.logScale);
      cameraEl.style.transform = `translate(${W / 2 - v.cx * s}px, ${H / 2 - v.cy * s}px) scale(${s})`;
    };
    api.camera = camera;

    function build() {
      if (built) return;
      for (const tr of tracks.values()) {
        for (const k in tr.segs) {
          const segs = tr.segs[k].sort((a, b) => a.t0 - b.t0);
          let cur = k in tr.base ? tr.base[k] : (k in DEFAULTS ? DEFAULTS[k] : 0);
          for (const s of segs) { s.from = cur; cur = s.to; }
        }
      }
      built = true;
    }
    function evalProp(tr, k, t) {
      const segs = tr.segs[k];
      let v = k in tr.base ? tr.base[k] : (k in DEFAULTS ? DEFAULTS[k] : 0);
      if (!segs) return v;
      for (const s of segs) {
        if (t < s.t0) break;
        if (t >= s.t1) { v = s.to; continue; }
        const p = s.ease((t - s.t0) / (s.t1 - s.t0));
        return typeof s.from === 'number' ? lerp(s.from, s.to, p) : (p < 0.5 ? s.from : s.to);
      }
      return v;
    }
    return api;
  }

  // ----------------------------------------------------- odometer counter
  /**
   * Turn el into rolling digit columns. Returns roll(film, t0, toString, opts).
   * Digits roll by place value, staggered left to right, like a door code or price.
   */
  function counter(el, initial) {
    el.classList.add('pm-counter');
    el.innerHTML = '';
    const cols = [];
    for (const ch of String(initial)) {
      const cell = document.createElement('span');
      cell.className = 'pm-digit';
      if (/\d/.test(ch)) {
        const strip = document.createElement('span');
        strip.className = 'pm-strip';
        strip.innerHTML = Array.from({ length: 11 }, (_, i) => `<span>${i % 10}</span>`).join('');
        cell.appendChild(strip);
        strip.style.transform = `translateY(${(-+ch * 100) / 11}%)`;
        cols.push({ strip, value: +ch });
      } else { cell.textContent = ch; cols.push(null); }
      el.appendChild(cell);
    }
    return {
      roll(f, t0, to, { dur = 0.9, stagger = 0.08, spins = 1, ease: e = 'out' } = {}) {
        String(to).split('').forEach((ch, i) => {
          const c = cols[i];
          if (!c || !/\d/.test(ch)) return;
          const target = +ch + spins * 10 * (+ch === c.value ? 0 : 1);
          if (!c.state) { c.state = { pos: c.value }; f.set(c.state, { pos: c.value }); }
          const state = c.state;
          f.to(state, t0 + i * stagger, dur, { pos: target }, e);
          c.value = +ch;
          if (!c.bound) {
            c.bound = true;
            f.every(() => {
              const p = ((state.pos % 10) + 10) % 10;
              // 11 cells (0-9 then 0 again) so 9 -> 0 rolls on without a jump
              c.strip.style.transform = `translateY(${(-p * 100) / 11}%)`;
            });
          }
        });
      },
    };
  }

  // ----------------------------------------------------- boot / preview
  function boot(f) {
    const params = new URLSearchParams(location.search);
    const render = params.has('render');
    document.documentElement.classList.toggle('pm-render', render);
    const ready = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      ...Array.from(document.images).map(img => (img.complete ? Promise.resolve() : img.decode().catch(() => {}))),
    ]);
    window.__premiere = {
      duration: f.duration,
      fps: 60,
      width: f.W,
      height: f.H,
      ready,
      seek: t => { f.seek(t); },
    };
    f.seek(+params.get('t') || 0);
    if (render) return;

    // Preview: fit the stage to the window, loop, space to pause, scrub bar.
    const fit = () => {
      const k = Math.min(innerWidth / f.W, (innerHeight - 44) / f.H);
      f.stage.style.transform = `scale(${k})`;
      f.stage.parentElement.style.height = f.H * k + 'px';
      f.stage.parentElement.style.width = f.W * k + 'px';
    };
    fit(); addEventListener('resize', fit);
    const bar = document.createElement('div');
    bar.className = 'pm-bar';
    bar.innerHTML = '<button aria-label="Play or pause">❚❚</button><input type="range" min="0" max="1000" value="0" aria-label="Scrub"><span>0.00s</span><select aria-label="Speed"><option value="1">1×</option><option value="0.5">0.5×</option><option value="0.25">0.25×</option></select>';
    document.body.appendChild(bar);
    const [btn, range, label, speed] = bar.children;
    let playing = true, t = +params.get('t') || 0, last = performance.now();
    const show = () => { range.value = (t / f.duration) * 1000; label.textContent = t.toFixed(2) + 's'; };
    btn.onclick = () => { playing = !playing; btn.textContent = playing ? '❚❚' : '▶'; last = performance.now(); };
    range.oninput = () => { playing = false; btn.textContent = '▶'; t = (range.value / 1000) * f.duration; f.seek(t); show(); };
    addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); btn.onclick(); } });
    ready.then(() => {
      (function loop(now) {
        if (playing) {
          t += ((now - last) / 1000) * +speed.value;
          if (t > f.duration + 0.6) t = 0;
          f.seek(t); show();
        }
        last = now;
        requestAnimationFrame(loop);
      })(performance.now());
    });
  }

  window.Premiere = { film, spring, bezier, EASE, counter };
})();
