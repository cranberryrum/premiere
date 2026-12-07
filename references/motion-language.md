# Motion language — the measured numbers

Derived from frame-by-frame study of four keynote feature films (1920×1080,
60 fps, 10–12 s each): per-frame motion energy (mean absolute difference
between frames), contact sheets at 2–10 fps, and pixel sampling.

## Canvas

| | |
|---|---|
| Background | `#F5F5F5` (sampled: rgb 245,245,245), perfectly flat |
| Format | 1920×1080, 60 fps; files 10.2–12.0 s |
| Text on canvas | none, ever |
| Colour | all colour comes from the product (photos, accent) |

## Rhythm

Motion energy over time is a series of separated humps with dead-flat valleys:

```
move  ▁▃▆█▇▅▃▂▁        hold ▁▁▁▁▁▁▁▁        move ▁▃▇█▆▄▂▁        hold ▁▁▁▁▁▁▁▁▁▁▁▁ (end)
      ~1.2–1.6 s            ~0.8–2.0 s           ~1.2–1.6 s            ~2.0–2.8 s
```

- 3–4 moves per film. Never two at once.
- The opening frame holds for 0.4–1.0 s before anything moves (the first frame is a poster frame).
- The final 2–2.8 s are completely still.
- Within a move, the energy peaks about 40–50% of the way through for camera moves (symmetric ease-in-out) and in the first 15–25% for arrivals and lifts (ease-out: instant attack, long settle).

## Curves

| Use | Curve | Duration |
|---|---|---|
| Camera moves, things travelling across the frame, column glides, scroll | `inOut` = `cubic-bezier(0.77, 0, 0.175, 1)` | 1.2–1.6 s |
| Arrivals, lifts, fades in, the device materialising | `out` = `cubic-bezier(0.23, 1, 0.32, 1)` | 0.6–0.9 s |
| Things stepping back / fading away | `out` | 0.5–0.7 s |
| Slow drift while holding on a wide shot | `soft` = `cubic-bezier(0.45, 0, 0.55, 1)` | 1.2–2 s |
| Physical flourish (stack fans, sticker lands) | spring, duration 0.6–0.8, bounce 0.15–0.2 | ~0.9 s |
| Odometer digits | `out`, left-to-right stagger 0.08 s | 0.9–1.0 s |

Never `ease-in`. Never `linear` except a constant marquee.

## Stagger

| | |
|---|---|
| Siblings arriving one by one (lineup) | 0.4–0.5 s apart — slow enough to read each |
| Tiles flying into a row | 0.06–0.08 s apart |
| Wall appearing | by distance from the hero, ~0.05 s per ring |
| Filtering (most items fading) | random within 0.5 s, so it reads as a dissolve, not a sweep |
| Columns gliding | 0.04 s per column away from centre |

## Framing (camera scale, at 1 pt = 1 world px, device 424×896)

| Shot | Scale | Notes |
|---|---|---|
| Isolated component | 1.4–2.5 | component ~30–45% of frame width, centred |
| Close on part of the screen | 1.7–1.9 | phone fills height, top/bottom cropped |
| End frame, whole phone | 1.06–1.12 | top margin ~60–110 px, bottom just kissing the edge |
| Lineup row | 1.3–1.5 | row of 3 cards spans ~80% width |
| Wall of tiles | 0.35–0.45 | tiles ~50–60 px on screen; edges never visible |
| Grid of phones | 0.6–0.95 | 3 full columns + parts of 2 |

## Depth

- Isolated cards: `0 10px 30px rgba(0,0,0,.08), 0 2px 6px rgba(0,0,0,.05)`. Shadow fades to the in-app shadow as the device appears.
- Phones: no drop shadow at all. The titanium band's highlight is the only edge.
- No blur effects, no depth of field, no glow.

## Device

iPhone 16 Pro, natural titanium. Screen 402×874 pt, display corner radius 62 pt, black border 7 pt, titanium band 4 pt. Dynamic Island 126×37 pt at 11 pt from the top. Status bar 54 pt: `9:41` SF Pro Semibold 17 pt centred over x≈79; cellular (4 bars), Wi-Fi (3 arcs), battery (full, outline at 35%). Home indicator 139×5 pt, 8 pt from the bottom.

## Patterns seen

- **Device materialises around the component.** The component never moves; the screen, then the hardware, then the chrome fade in around it while the camera starts its move in the same instant.
- **Odometer.** A code or price rolls into place by digit, left to right.
- **Fan-out.** A thumbnail reveals it is a stack: the cards behind rotate ±8–11° with a small spring.
- **Page turn.** A calendar's day number rolls to the new date when its card gets focus.
- **Lift out, wall, filter, gather, return.** The full curation arc in ~7 s, then hold.
- **Alternating columns.** In a grid of phones, odd and even columns glide in opposite directions by half a row; the hero column lands last on the hero phone.
