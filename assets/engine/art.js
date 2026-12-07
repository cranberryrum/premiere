/*
 * Premiere.art(seed) — a stand-in "photo" for templates, as a CSS background.
 * Soft, warm, photographic colour fields so a demo reads as real content.
 * Replace with real images (<img src>) in an actual film.
 */
(function () {
  'use strict';
  const PALETTES = [
    ['#e8b4a0', '#c8553d', '#f3d9b1', '#5e3023'],   // terracotta
    ['#c9d6b8', '#6b8f71', '#eef0e2', '#2f4538'],   // sage
    ['#a8d0e6', '#2f6690', '#f2efe9', '#16324f'],   // coast
    ['#f6c28b', '#e76f51', '#fbe7c6', '#6d2e46'],   // dusk
    ['#f4e285', '#f4a259', '#fdf6e3', '#5b8e7d'],   // citrus
    ['#d7c4e9', '#7b5ea7', '#f5effa', '#2e1f47'],   // lilac
    ['#e9d8c4', '#a47551', '#fbf6ef', '#3c2a21'],   // walnut
    ['#bfe3dc', '#3aa59a', '#f1faf8', '#1b4d47'],   // lagoon
  ];
  function rng(seed) {
    // FNV-1a hash of the seed, then mulberry32: distinct seeds, distinct looks.
    let h = 2166136261 >>> 0;
    for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    let a = h;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function art(seed, palette) {
    const r = rng(seed);
    const p = palette || PALETTES[Math.floor(r() * PALETTES.length)];
    const blob = c => `radial-gradient(${40 + r() * 50}% ${40 + r() * 50}% at ${Math.round(r() * 100)}% ${Math.round(r() * 100)}%, ${c} 0%, transparent 70%)`;
    const horizon = 35 + r() * 35;
    return [
      blob(p[2]), blob(p[0]), blob(p[1]), blob(p[3] + 'cc'),
      `linear-gradient(${170 + r() * 20}deg, ${p[2]} 0%, ${p[0]} ${horizon}%, ${p[1]} ${horizon + 20}%, ${p[3]} 100%)`,
    ].join(',');
  }
  function paint(root = document) {
    root.querySelectorAll('[data-art]').forEach(el => { el.style.background = art(el.dataset.art); el.style.backgroundSize = 'cover'; });
  }
  window.Premiere = window.Premiere || {};
  Object.assign(window.Premiere, { art, paintArt: paint, PALETTES });
})();
