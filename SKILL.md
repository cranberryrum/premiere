---
name: premiere
description: Make polished, keynote-grade product launch and feature films — real iPhone 16 Pro mockups with the real iOS status bar on a flat #F5F5F5 canvas, one deliberate camera move at a time, shared-element continuity, no captions. Builds the film as a deterministic HTML timeline and renders it frame by frame to a 1080p/4K 60fps MP4 or MOV. Use when someone wants a launch video, release video, feature reel, product teaser, "what's new" film, app store preview, sizzle reel, an animated phone mockup, or a video "like Apple / Airbnb keynote feature videos", even if they never say "premiere".
---

# Premiere — product films that feel like a keynote

The look is restraint. A flat light canvas. A real phone. One thing moves at a
time, and it moves the way a camera on a dolly moves: it accelerates, it
travels, it settles, it holds. Nothing appears from nowhere — every element
either was already there, or arrives from somewhere it plausibly lives. No
titles, no captions, no explainer text, no music cues baked in. The product is
the only thing on screen.

This skill builds the film as an HTML page whose every frame is a pure function
of time, then renders it frame by frame. That is why it is buttery: there is no
dropped frame, no timer drift, no "it looked smoother in the browser".

## The non-negotiables

These are what separate this look from a generic mockup video. Check every film against them.

1. **Canvas `#F5F5F5`, flat.** No gradient, no vignette, no texture, no colour wash. Shadows are the only depth.
2. **Real device, real status bar.** iPhone 16 Pro (`assets/engine/iphone.*`): titanium band, black glass, Dynamic Island, side buttons, home indicator. Status bar reads **9:41**, full signal, full Wi-Fi, full battery, SF Pro semibold 17pt. Never a cartoon phone, never a status bar with a real time or a low battery.
3. **No text on the canvas.** No titles, no captions, no labels, no arrows, no callouts, no logos flying in. If the film needs words, the editor adds them later; the skill never does.
4. **One camera move at a time.** A move is 1.2–1.6 s, `inOut`. Then a hold of 0.8–2 s. Never two camera moves overlapping, never a move without a hold after it.
5. **Shared-element continuity.** An element that appears in two shots is the *same element*: the device materialises around a card that sits exactly in its real slot; a tile lifts out of the screen and later flies back into its real slot. Never cut between two copies that don't line up.
6. **Entrances are `out`, travels are `inOut`.** Things arriving: instant attack, long settle (`out`, 0.6–0.9 s). Things travelling across the frame and the camera: `inOut`, 1.2–1.6 s. Spring only for physical flourishes (a stack fanning, a sticker landing), bounce ≤ 0.2. **Never `ease-in`, never `linear`** (except constant marquees).
7. **Hold at the end.** Last 2–2.8 s is a still frame of the hero state, so the film can loop or cut cleanly.
8. **10–12 seconds.** One idea per film. If you have three features, make three films (and maybe an end-grid closer).
9. **Nothing scales from zero.** Arrivals start at `scale .96–.97` + `opacity 0` + a 20–40 px offset in the direction they come from.

The measured numbers behind these rules (timings, curves, framing, shadow values) are in [references/motion-language.md](references/motion-language.md). Read it before writing a timeline from scratch.

## Workflow

### 1. Pick the archetype

Every film in this style is one of four shapes, or a cut between them. Pick from what the feature *is*, not from what looks fun.

| The feature is… | Archetype | Template |
|---|---|---|
| one component with a smart detail (a card, a code, a live status, a widget) | **Hero → device** — the component alone, does its trick, the phone forms around it, camera explores | `assets/templates/hero-to-device.html` |
| a family of small things (suggestions, toasts, notifications, chips, widgets) | **Lineup** — one arrives big, siblings join, focus narrows to one, phone forms around it | `assets/templates/lineup.html` |
| "we sifted everything and chose the best" (search, recs, curation, AI ranking) | **Curation** — a tile lifts out, pull back to a wall of hundreds, most fall away, the chosen fly home | `assets/templates/curation.html` |
| everything at once / the closer of a launch | **End grid** — columns of phones gliding in alternating directions, resolving to one | `assets/templates/end-grid.html` |

If the request is vague ("make a launch video for my app"), pick Hero → device for the single most distinctive screen and say which you picked in one line. Don't present a menu.

### 2. Set up the film folder

```
<project>/films/
  engine/            ← copy of assets/engine (unchanged)
  scenes/<name>.html ← copy of the chosen template, then edit
  scenes/img/        ← screenshots and photos
```

Templates load `../engine/…`, so this layout works as is.

### 3. Put the product in

Two ways to fill the screen. Prefer the first when you have the code or a clear design; use the second for an app that already exists.

- **HTML screens** (crisp at any zoom, every element animatable): rebuild the screen in the template's `.app` with the app's real copy, colours, radii and type sizes in points (1 CSS px = 1 pt). Replace `data-art` placeholders with `<img src>` of real photography.
- **Screenshots**: capture from the Simulator with the status bar normalised, so it matches the real one exactly:
  ```bash
  xcrun simctl status_bar booted override --time "9:41" --dataNetwork wifi --wifiBars 3 --cellularBars 4 --batteryState charged --batteryLevel 100
  xcrun simctl io booted screenshot screens/home.png
  ```
  Place the image as `<img src="img/home.png" style="width:402px">` inside `.app`, and pass `{ statusbar: false }` to `Premiere.iphone()` so the device doesn't draw a second one. For the shared-element trick, cut the hero component out as its own image (or rebuild just that component in HTML) and position it over its spot.

Real content beats placeholder content. Use the app's real names, prices, dates. Never "Lorem ipsum", never "Title goes here".

### 4. Write the timeline

Every template has a commented beat sheet at the top and the timeline at the bottom. Edit the beats; keep the rhythm (move → hold → move → hold → end hold). API in brief:

```js
const f = Premiere.film({ duration: 10.5 });
const R = f.rect(el);                                 // world rect, measured at natural layout
f.frame(cx, cy, scale);                               // camera at t = 0
f.set(el, { opacity: 0, y: 30 });                     // starting values
f.to(el, t0, dur, { opacity: 1, y: 0 }, 'out');       // tween; selector, element, list or object
f.to(list, t0, dur, props, 'out', 0.45);              // ...with a stagger
f.cut(el, t, { opacity: 0 });                         // instant change
f.shot(t0, dur, { cx, cy, scale });                   // camera move ('inOut' default)
f.every(t => { /* anything custom, from t */ });
Premiere.counter(el, '0000').roll(f, t0, '0811');     // odometer digits
Premiere.spring({ duration: 0.7, bounce: 0.2 });      // an ease
f.start();
```

Properties: `x y z scale scaleX scaleY rotate rotateX rotateY opacity blur` and any CSS variable (`'--lift': 1`). Full reference: [references/engine.md](references/engine.md).

Device parts for reveals — `phone.parts.{body, buttons, bg, statusbar, island, home}`. To materialise a device: fade `bg` first (0.35 s), then `body`+`buttons` (0.8 s, +0.1 s), then status bar / island / app chrome (+0.15 s). Fading them all together goes grey. To dissolve a device, fade the whole `.iphone` element as one group instead.

### 5. Preview, then review the timing

Open the scene in a browser: it plays in a loop with a scrub bar (space = pause, 0.5×/0.25× speed). Then make a contact sheet and actually look at it:

```bash
cd <skill>/scripts && npm install && npx playwright install chromium-headless-shell   # once
node render.mjs <project>/films/scenes/<name>.html --sheet     # 4 frames/s, tiled
node render.mjs <project>/films/scenes/<name>.html --still 6.2 # one frame, full res
```

Read the sheet against the non-negotiables. Typical faults: two moves overlapping, a hold under 0.8 s, grey mud when a device fades, an element popping (a `cut` that should be a fade), text sitting under the status bar after a scroll, the end frame cropping the status bar.

### 6. Render

```bash
node render.mjs <scene>.html                         # 1920×1080, 60 fps, H.264 MP4
node render.mjs <scene>.html --scale 2               # 3840×2160
node render.mjs <scene>.html --codec hevc -o x.mov   # HEVC, plays everywhere on Apple
node render.mjs <scene>.html --codec prores          # ProRes 422 HQ for editing
```

Report the output path, duration and size. Don't describe the film beat by beat back to the user; they will watch it.

## Craft notes

- **Camera, not layout.** Zoom and pan with `f.shot`; don't scale the device itself. Scale is interpolated geometrically so zooms feel even.
- **The hero never jumps.** If something is going to sit in the device later, put it in the device now and hide everything around it. Measure with `f.rect` instead of hard-coding positions.
- **Lift = shadow.** An isolated component gets `--pm-lift`'s soft shadow (`.lift` + `--lift: 1`); it drops to 0 as the device arrives, because inside the screen it's flat UI again. Set the device's `--bleed` so the shadow isn't clipped while isolated; cut it to 0 when the device appears.
- **Scroll the content, not the screen.** Wrap the scrolling part in `.scroll` and tween its `y`. Keep a status bar backdrop and tab bar fixed above it.
- **Restraint in flourishes.** One micro-interaction per beat (digits roll, a stack fans, a calendar page turns, a heart fills). Make it the feature's own behaviour, not decoration.
- **Light only.** The style is light mode on `#F5F5F5`. A dark film is a different style; don't improvise one.
- Fonts: on macOS, `-apple-system` is SF Pro. On Linux/CI, install Inter and expect a close-but-not-identical status bar.

## Don't

- Don't add titles, captions, subtitles, logos, cursors, finger taps or arrows. (A tap can be implied by a press: `scale .97` for 120 ms on the button.)
- Don't use a tilted/3D-perspective phone, a hand holding a phone, a desk, or a gradient backdrop.
- Don't move the camera and the content in different directions in the same beat.
- Don't fill the film with motion. Holds are where people actually read the screen.
- Don't recreate another company's app or film shot for shot; the style is shareable, their product isn't.
