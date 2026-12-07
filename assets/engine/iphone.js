/*
 * Premiere.iphone(el, opts) — wraps el's children in an iPhone 16 Pro.
 *
 *   <div class="iphone" id="phone"> <div class="app">…your screen…</div> </div>
 *   Premiere.iphone('#phone', { time: '9:41', finish: 'natural' })
 *
 * The status bar is always the real one: 9:41, full signal, full Wi-Fi,
 * full battery. Set { statusbar: false } if your screenshot already has one
 * (e.g. a Simulator capture with `xcrun simctl status_bar override`).
 */
(function () {
  'use strict';

  // Annular sector, for the Wi-Fi glyph. Angles from vertical, in degrees.
  function sector(cx, cy, r0, r1, half) {
    const a = (half * Math.PI) / 180;
    const p = (r, s) => [cx + s * r * Math.sin(a), cy - r * Math.cos(a)];
    const [x1, y1] = p(r1, -1), [x2, y2] = p(r1, 1);
    if (r0 <= 0) return `M${cx},${cy} L${x1},${y1} A${r1},${r1} 0 0 1 ${x2},${y2} Z`;
    const [x3, y3] = p(r0, 1), [x4, y4] = p(r0, -1);
    return `M${x4},${y4} L${x1},${y1} A${r1},${r1} 0 0 1 ${x2},${y2} L${x3},${y3} A${r0},${r0} 0 0 0 ${x4},${y4} Z`;
  }

  const CELL = `<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
    <rect x="0"    y="7.6" width="3.2" height="4.4"  rx="1"/>
    <rect x="4.6"  y="5.3" width="3.2" height="6.7"  rx="1"/>
    <rect x="9.2"  y="2.8" width="3.2" height="9.2"  rx="1"/>
    <rect x="13.8" y="0.2" width="3.2" height="11.8" rx="1"/></svg>`;

  const WIFI = (() => {
    const cx = 8, cy = 11.6, h = 45;
    const d = [sector(cx, cy, 0, 3.9, h), sector(cx, cy, 5.5, 7.9, h), sector(cx, cy, 9.4, 11.8, h)].join(' ');
    return `<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
      <path d="${d}" stroke="currentColor" stroke-width="0.7" stroke-linejoin="round"/></svg>`;
  })();

  const BATTERY = (level = 1) => `<svg width="28" height="13" viewBox="0 0 28 13" aria-hidden="true">
    <rect x="0.5" y="0.5" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" stroke-opacity=".35"/>
    <rect x="2" y="2" width="${(21 * level).toFixed(2)}" height="9" rx="2.4"/>
    <path d="M26 4.6v3.8c.8-.3 1.4-1.1 1.4-1.9s-.6-1.6-1.4-1.9z" fill-opacity=".4"/></svg>`;

  function iphone(el, opts = {}) {
    el = typeof el === 'string' ? document.querySelector(el) : el;
    if (el.dataset.pmDevice) return el;
    const { time = '9:41', finish, dark = false, statusbar = true, home = true, battery = 1, screenBg } = opts;
    el.classList.add('iphone');
    if (finish) el.classList.add(finish);
    if (dark) el.classList.add('dark');
    if (screenBg) el.style.setProperty('--screen-bg', screenBg);

    const content = Array.from(el.childNodes);
    el.innerHTML = `
      <i class="pm-btn l action"></i><i class="pm-btn l volup"></i><i class="pm-btn l voldn"></i>
      <i class="pm-btn r power"></i><i class="pm-btn r camctl"></i>
      <div class="pm-body"><div class="pm-glass"></div></div>
      <div class="pm-screen">
        <div class="pm-screen-bg"></div>
        ${statusbar ? `<div class="pm-statusbar"><span class="time">${time}</span><span class="icons">${CELL}${WIFI}${BATTERY(battery)}</span></div>` : ''}
        <div class="pm-island"></div>
        ${home ? '<div class="pm-home"></div>' : ''}
      </div>`;
    const screen = el.querySelector('.pm-screen');
    const anchor = screen.querySelector('.pm-statusbar') || screen.querySelector('.pm-island');
    content.forEach(n => screen.insertBefore(n, anchor));
    // Handles for films: fade the hardware and the screen chrome independently.
    el.parts = {
      body: el.querySelector('.pm-body'),
      buttons: el.querySelectorAll('.pm-btn'),
      screen,
      bg: screen.querySelector('.pm-screen-bg'),
      statusbar: screen.querySelector('.pm-statusbar'),
      island: screen.querySelector('.pm-island'),
      home: screen.querySelector('.pm-home'),
    };
    el.dataset.pmDevice = '1';
    el.screen = screen;
    return el;
  }

  window.Premiere = window.Premiere || {};
  window.Premiere.iphone = iphone;
  // Device geometry, in points, for layout maths in films.
  window.Premiere.IPHONE = { screenW: 402, screenH: 874, outerW: 424, outerH: 896, inset: 11, statusBar: 54, homeArea: 34 };
})();
