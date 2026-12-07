# premiere

Keynote-grade product films for your app — the kind big product teams ship on launch day.

A real iPhone 16 Pro with the real iOS status bar, on a flat `#F5F5F5` canvas. One deliberate camera move at a time. Components that lift out of the screen and land back in their real slot. No captions, no titles, no explainer text: just the product, moving beautifully.

It's a [Claude skill](https://docs.claude.com/en/docs/claude-code/skills). Ask Claude for "a launch video for our new trips tab" or "a feature film for the smart suggestions", and it builds the film as a deterministic HTML timeline and renders it frame by frame to a 60 fps MP4 / MOV (1080p or 4K).

**Watch the demo films:** [Releases → demo films](https://github.com/cranberryrum/premiere/releases/tag/demos)

## Made with premiere

Real apps, real screens:

- **[Sinced: widgets](https://github.com/cranberryrum/premiere/releases/download/demos/sinced-widgets.mp4)**: one widget ticks over, pulls back to a wall of every design, and four fly home to a Home Screen. Curation shape.
- **[Headout: wishlist](https://github.com/cranberryrum/premiere/releases/download/demos/wishlist.mp4)**: an experience card is saved, the phone forms around it, and the camera follows it into the Wishlist tab. Hero → device shape.

## Install

Claude Code:

```bash
git clone https://github.com/cranberryrum/premiere ~/.claude/skills/premiere
cd ~/.claude/skills/premiere/scripts && npm install && npx playwright install chromium-headless-shell
```

Needs Node 18+ and `ffmpeg` (`brew install ffmpeg`).

Then ask for a launch video, or type `/premiere`.

## The four shapes

| | | |
|---|---|---|
| **Hero → device** | one component alone does its trick; the phone forms around it; the camera explores | `assets/templates/hero-to-device.html` |
| **Lineup** | one card arrives big, its siblings join, focus narrows, the phone forms around the chosen one | `assets/templates/lineup.html` |
| **Curation** | a tile lifts out, pull back to a wall of hundreds, most fall away, the chosen fly home | `assets/templates/curation.html` |
| **End grid** | columns of phones gliding in alternating directions, resolving to one | `assets/templates/end-grid.html` |

## Use it without Claude

```bash
open assets/templates/hero-to-device.html            # preview: loops, scrub bar, space to pause
node scripts/render.mjs assets/templates/lineup.html # → lineup.mp4, 1920×1080 @ 60 fps
node scripts/render.mjs scene.html --scale 2         # 4K
node scripts/render.mjs scene.html --codec hevc      # .mov, HEVC
node scripts/render.mjs scene.html --sheet           # contact sheet for reviewing timing
```

The timeline API is ~10 functions; see [`references/engine.md`](references/engine.md). The style rules and the numbers behind them — durations, curves, holds, framing — are in [`references/motion-language.md`](references/motion-language.md).

## How it stays buttery

Every frame is a pure function of time. No CSS transitions, no timers, no `requestAnimationFrame` state: the renderer seeks to `t = n/60`, screenshots, and pipes the frame to ffmpeg. Nothing can drop a frame, and the browser preview is exactly what renders.

## Credits

Motion language studied from the feature films Airbnb made for its 2025 summer release (not affiliated; none of their footage or UI is included). Curves follow [Emil Kowalski](https://emilkowal.ski)'s animation guidance. Device drawn from scratch in CSS/SVG; no Apple artwork is included. MIT; see `LICENSE`.
