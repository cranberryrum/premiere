# Engine reference

Files in `assets/engine/`:

| File | What |
|---|---|
| `premiere.js` | timeline, camera, easing, spring, odometer, preview player, render hook |
| `premiere.css` | stage (1920×1080), camera, `#F5F5F5`, preview bar |
| `iphone.js` / `iphone.css` | iPhone 16 Pro with real status bar |
| `art.js` | placeholder "photos" (`data-art="seed"`) for drafts; replace with real images |

## Page skeleton

```html
<link rel="stylesheet" href="../engine/premiere.css">
<link rel="stylesheet" href="../engine/iphone.css">
<div class="viewport"><div class="stage"><div class="camera">
  <!-- world: everything absolutely positioned, in points -->
  <div class="iphone" id="phone" style="left:748px; top:92px">
    <div class="app"> …screen… </div>
  </div>
</div></div></div>
<script src="../engine/premiere.js"></script>
<script src="../engine/iphone.js"></script>
<script>
  const phone = Premiere.iphone('#phone');
  const f = Premiere.film({ duration: 10.5 });
  // …timeline…
  f.start();
</script>
```

A device placed at `left:748px; top:92px` is centred in the 1920×1080 world (424×896 outer).

## `Premiere.film(opts)`

`opts`: `duration` (s), `width`/`height` (default 1920×1080).

| Method | |
|---|---|
| `f.set(target, props)` | values at t = 0 |
| `f.to(target, t0, dur, props, ease?, stagger?)` | tween from the value at t0 to `props`. Tweens on the same property chain in time order. |
| `f.cut(target, t, props)` | instant change at t |
| `f.shot(t0, dur, {cx, cy, scale}, ease='inOut')` | camera: world point (cx, cy) goes to frame centre; any subset |
| `f.frame(cx, cy, scale)` | camera at t = 0 |
| `f.rect(el)` | `{x, y, w, h, cx, cy}` in world units, at natural layout. Call before `start()`. |
| `f.every(fn)` | `fn(t)` every frame, after tweens |
| `f.value(target, prop, t)` | a tweened value at any t |
| `f.start()` | build, wire the preview player and the render hook |

`target`: an element, a selector string, a NodeList/array, or a plain object (whose properties are then just numbers you can read in `every`).

Properties on elements: `x y z` (px), `scale scaleX scaleY`, `rotate rotateX rotateY` (deg), `opacity` (0 also sets `visibility:hidden`), `blur` (px), and CSS variables (`'--lift'`, `'--bleed'`, anything your CSS reads).

Eases: `'out'`, `'inOut'`, `'drawer'`, `'soft'`, `'linear'`, `[x1,y1,x2,y2]`, a function, or `Premiere.spring({duration, bounce})`.

## `Premiere.iphone(el, opts)`

`opts`: `time` ('9:41'), `finish` (`'natural'` default, `'black'`, `'white'`, `'desert'`), `dark` (white status bar), `statusbar` (false for screenshots that include one), `home`, `battery` (0–1), `screenBg`.

Returns the element with `el.parts = { body, buttons, screen, bg, statusbar, island, home }` for staged reveals.

CSS variables on `.iphone`: `--bleed` (px the screen clip extends, so a lifted shadow isn't cut), `--screen-bg`.

## `Premiere.counter(el, initial)`

Turns text into rolling digit columns. `.roll(f, t0, to, {dur, stagger, spins, ease})` rolls each changed digit forward (wrapping past 9) to the new value.

## Rendering

`scripts/render.mjs` opens the page with `?render`, waits for fonts and images, then for each frame calls `__premiere.seek(t)` and screenshots — 60 exact frames per second, piped to ffmpeg (BT.709 tagged so `#F5F5F5` survives). Add `?t=4.2` to a preview URL to open paused at a time.

Speed: roughly 8–20 frames per second of render time at 1080p on an M-series Mac; a dense wall of 700 tiles is slower. 4K (`--scale 2`) takes ~3× as long.
