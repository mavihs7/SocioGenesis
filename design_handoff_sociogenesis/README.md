# Handoff: SocioGenesis — Dual-World Agent Simulation ("Mission Control")

## Overview
SocioGenesis is a real-time, agent-based simulation where the user plays "God" over **two societies running side-by-side under different social rules** (Capitalism vs Socialism). Hundreds of small creatures ("agents") move around a 2D world, seek food and water, mate, age, and die. The user observes emergent behavioral differences between the two worlds, triggers disasters, and controls simulation speed.

The intended feeling is **"mission control for a living experiment"** — dark, scientific, immersive, data-rich but alive. Not game-y, not a generic dashboard.

The signature payoff is **emergent divergence**: with identical starting conditions, the *socialism* world settles into a stable, higher population equilibrium while the *capitalism* world overshoots its carrying capacity and crashes to a lower, more volatile level. This is visible at a glance in the two population charts.

---

## About the Design Files
The files in this bundle are **design references created in HTML/CSS/JS** — a working prototype that demonstrates the intended look, motion, and behavior. **They are not production code to copy verbatim.**

The task is to **recreate this design in the target codebase's environment**, using its established patterns, component library, and conventions. If no front-end environment exists yet, pick the most appropriate stack (the prototype uses React 18 + a plain-JS simulation core + an HTML5 `<canvas>` renderer, which maps cleanly onto React/Vue/Svelte or a game loop in any framework).

Recommended architecture (validated in the prototype and strongly advised for production):
- **Simulation core = plain framework-agnostic JS** (`sim.js`). No framework objects per agent.
- **Rendering = a single `<canvas>` per world**, drawn imperatively in a `requestAnimationFrame` loop (`render.js`). **Do NOT render 100–250 agents as DOM/React nodes** — it will not hold 60fps.
- **UI chrome (header, stats, charts, buttons, legend) = framework components** that read throttled snapshots of sim state (~6×/sec), NOT every frame.

---

## Fidelity
**High-fidelity (hifi).** Final colors, typography, spacing, layout, motion, and interaction states are specified below and should be reproduced closely. The simulation tuning constants are also production-ready (the prototype's balance was tuned until the two worlds diverged correctly without going extinct).

---

## Files in this bundle
| File | Role |
|---|---|
| `SocioGenesis.html` | App shell + **all CSS** (design tokens, layout, every component style). The single source of truth for visual styling. |
| `js/sim.js` | Simulation engine — `World` class, agent/resource model, disasters, the Capitalism/Socialism rule differences. Framework-agnostic, copy the *logic* directly. |
| `js/render.js` | Canvas renderer — `Renderer` class. Background styles, agents, resources, disaster overlays, agent-pick/hit-testing. |
| `js/components.jsx` | React UI components (Header, PopChart, StatBlock, DisasterButtons, Inspector, Legend). |
| `js/app.jsx` | Top-level app: the rAF loop wiring, WorldPanel, Tweaks panel, state management. |
| `js/tweaks-panel.jsx` | A demo-only "Tweaks" control panel (lets a viewer toggle layout/visual options live). **This is a prototyping affordance — it is NOT part of the product** and should be omitted from production unless you want a settings panel. |
| `reference/*.png` | Rendered reference frames (normal worlds; wildfire + flood disasters). |

---

## Layout — Main View

Full-viewport, **desktop-first** (this pass targets desktop only). Vertical flex column, `padding: 14px 18px 12px; gap: 12px`:

```
┌──────────────────────────────────────────────────────────────────┐
│ HEADER  (logo + "SocioGenesis" + ● Connected)   [SPEED ▭] [⏸][↺] │
├──────────────────────────────────────────────────────────────────┤
│ WORLDS  — CSS grid, 2 columns (1fr 1fr), 16px gap, flex:1         │
│ ┌───────────────────────────┐  ┌───────────────────────────┐     │
│ │ CAPITALISM  [badge]       │  │ SOCIALISM  [badge]        │     │
│ │ ┌───────────────────────┐ │  │ ┌───────────────────────┐ │     │
│ │ │  CANVAS  (aspect 8/5) │ │  │ │  CANVAS  (aspect 8/5) │ │     │
│ │ └───────────────────────┘ │  │ └───────────────────────┘ │     │
│ │ Pop  Gen  Births  Deaths  │  │ Pop  Gen  Births  Deaths  │     │
│ │ [population sparkline]    │  │ [population sparkline]    │     │
│ │ [🌾][💧]  [🔥][🌊]         │  │ [🌾][💧]  [🔥][🌊]         │     │
│ └───────────────────────────┘  └───────────────────────────┘     │
├──────────────────────────────────────────────────────────────────┤
│ LEGEND  (centered row of color swatches + resource keys)          │
└──────────────────────────────────────────────────────────────────┘
```

Each **World Panel** is a flex column (`gap: 10px`): title row → canvas → readout (stats grid + chart) → 2×2 disaster button grid.

Responsive note (low priority for this pass): below 980px the two-column grid collapses to a single column.

---

## Design Tokens

All defined as CSS custom properties on `:root` in `SocioGenesis.html`.

### Colors
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0d1117` | App background (also the canvas background) |
| `--surface` | `#161b22` | Panel/card backgrounds |
| `--elevated` | `#21262d` | Buttons, inputs, stat cards |
| `--border` | `#30363d` | All panel/control borders |
| `--text` | `#e6edf3` | Primary text |
| `--muted` | `#8b949e` | Secondary/label text |
| `--faint` | `#6b7280` | Tertiary labels (inspector micro-labels) |
| `--cap` | `#f39c12` | **Capitalism** accent (amber/gold) |
| `--soc` | `#3498db` | **Socialism** accent (blue) |
| `--danger` | `#e74c3c` | Disaster buttons, deaths, reset |
| `--success` | `#2ecc71` | Connected status |

App background is layered: `radial-gradient(1200px 700px at 50% -10%, #11161f 0%, #0d1117 55%)` over `#0d1117`.

### Agent state colors (canvas dots)
| State | Hex | Meaning |
|---|---|---|
| Seeking food | `#FF8C42` (orange) | energy low, heading to nearest food |
| Seeking water | `#4CC9F0` (cyan) | hydration low, heading to nearest water |
| Mating | `#F72585` (hot pink) | well-fed adult seeking a mate |
| Resting | `#7B8B6F` (sage) | needs fully satisfied, slow drift |
| Wandering | `#C8B8DB` (lavender) | default exploratory motion |

### Resource colors (canvas)
| Resource | Hex | Notes |
|---|---|---|
| Food | `#2ecc71` (green) | radius scales 4→12px with remaining amount |
| Water | `#3aa0e0` (blue) | radius scales 4→12px with remaining amount |

### Critical-state ring
When an agent's energy or hydration `< 18`, draw a **pulsing ring** around its dot: red `#e74c3c` if energy is the lower need, cyan `#4cc9f0` if hydration. Ring radius oscillates with a sine pulse.

### Typography
Loaded from Google Fonts. Two roles:
- **Monospace (stats, numbers, controls, technical labels):** `--mono`, default **JetBrains Mono** (weights 400/500/600/700). Alternatives offered in prototype: IBM Plex Mono, Space Mono. Use `font-variant-numeric: tabular-nums` on all live-updating numbers.
- **Sans (UI body / labels):** **IBM Plex Sans** (weights 400/500/600/700).

Key type sizes:
| Element | Family | Size | Weight | Tracking |
|---|---|---|---|---|
| App title "SocioGenesis" | mono | 20px | 700 | 0.5px; gradient text cap→white→soc |
| World title (CAPITALISM/SOCIALISM) | sans | 15px | 700 | 1.6px, uppercase, colored by world accent, text-shadow glow |
| Stat label | mono | 9.5px | 400 | 1.4px, uppercase, `--muted` |
| Stat value | mono | 24px | 600 | tabular-nums |
| Stat sub (the `.0` etc) | mono | 11px | 400 | `--muted` |
| Disaster button label | mono | 12.5px | 500 | — |
| Legend item | mono | 11px | 400 | 0.3px, `--muted` |
| Connection label | mono | 11px | — | 0.4px |
| Active-disaster badge | mono | 10.5px | 600 | 1px, uppercase |

### Radius / spacing / shadow
- Radii: header & panels `12–14px`; canvas & controls `9–11px`; pills/badges `999px`.
- Panel inner gap `10px`; worlds grid gap `16px`; app gap `12px`.
- Panel background: `linear-gradient(180deg, rgba(22,27,34,.9), rgba(13,17,23,.9))`, `1px solid var(--border)`.
- Panel top edge gets an accent-tinted inset highlight: `inset 0 1px 0 color-mix(in oklab, var(--accent) 35%, transparent)`.
- Canvas frame overlay: `1px solid color-mix(in oklab, var(--accent) 22%, var(--border))` + `inset 0 0 40px rgba(0,0,0,.5)` vignette.

### `--neon` (0–1, default 0.6)
A global "glow intensity" multiplier. Drives `shadowBlur` on canvas dots/resources and `text-shadow` on world titles. At 0 the look is flat/clinical; at 1 it's a vivid neon lab.

---

## Components

### 1. Header (`.hdr`)
Rounded bar, `backdrop-filter: blur(6px)`, gradient surface.
- **Brand (left):** a 22×22 SVG logo = two overlapping circles (one `--cap`-stroked, one `--soc`-stroked) with a gold drop-shadow; the title "SocioGenesis" as **gradient text** (`linear-gradient(90deg, var(--cap), #fff 45%, var(--soc))`, `-webkit-background-clip:text`).
- **Connection status pill:** green dot + "Connected" by default. Dot pulses via a keyframe (`box-shadow` ripple, 2s). Occasionally (prototype: random) flips to red "Reconnecting…" with a fast blink for ~1.4s. In production, wire this to the real socket/connection state.
- **Controls (right):**
  - **Speed control:** label "SPEED" + range input (`min=1 max=50 step=1`, default **6**) + value readout "`N×`". The range track is a `linear-gradient(90deg, var(--soc), var(--cap))`; thumb is a 14px white circle with a glow. Changing speed multiplies how much sim-time advances per real frame.
  - **Pause/Resume button:** icon-first (`⏸` / `▶`) + label. When paused, the button takes an accent (blue) border + glow.
  - **Reset button:** destructive style (`--danger` text/hover). **Two-step confirm:** first click arms it ("Confirm reset?" + red fill + blink), second click within ~2.6s resets both worlds; otherwise it disarms.

### 2. World Panel (`.panel`, ×2)
- `--accent` is set per panel (cap = `--cap`, soc = `--soc`) and drives the title color, top highlight, canvas frame tint, and chart color.
- **Title row:** a small pulsing square "tick" + the world name. A live **disaster badge** appears on the right when a disaster is active.
- **Stressed state:** while a disaster is active on that world, the panel runs a 1.6s `stress` keyframe — a red inner glow pulse (`inset 0 0 60px rgba(231,76,60,.16)`), making the affected world feel visually "under duress."

### 3. World Canvas (`.canvas-wrap` / `.world-canvas`)
- Coordinate space **800×500 world units**, mapped onto the backing store. The wrap enforces `aspect-ratio: 8/5` so the mapping stays uniform (no distortion). Cursor: `crosshair`.
- Backing store uses `devicePixelRatio` (capped at 2). The renderer sets a transform mapping world units → device px.
- **Background styles** (selectable; prototype default = `terrain`):
  - `flat`: solid `#0d1117`.
  - `grid`: faint 40px grid (`rgba(120,140,170,.07)`).
  - `noise`: a tiled procedural noise texture at ~0.35 alpha (feels like terrain grain).
  - `terrain`: noise + grid + soft accent-tinted radial "elevation" blobs (~0.10 alpha, colored by world accent).
- **Draw order each frame:** background → disaster zone overlays → resources → death-flash rings → agents → inspected-agent highlight.
- **Agents:** filled circles, radius `--agentSize` (default 4.5px, range 3–7). With neon on, drawn with `shadowBlur = 4 + neon*9` in the agent's state color.
- **Resources:** a soft glowing halo (radius scales with fullness, alpha `0.18 + fullness*0.22`) plus a brighter solid core.
- **Disaster overlays:**
  - *Wildfire:* a radial red/orange gradient at a random circle, fading out over ~2s.
  - *Flood:* a translucent blue horizontal strip with bright top/bottom edges, fading over ~2s.
  - *Death flashes:* small expanding fading rings where agents died (orange for fire, cyan for flood, red for starvation, gray for old age).

### 4. Stats Readout (`.readout`)
Four readings per world, in a 4-column grid, with a population sparkline below.
- Readings: **Population**, **Avg Generation** (1 decimal), **Births**, **Deaths**.
- Two visual treatments (prototype default = `instrument`):
  - `instrument`: bare label-over-number, dashed bottom rule under the row — reads like instrument gauges.
  - `cards`: each reading in an `--elevated` bordered card.
- **Population chart (`PopChart`):** an SVG sparkline of the last ~100 population samples (sampled every 0.5 sim-sec). Auto-scaled Y, no axes. Line stroke = world accent (`vectorEffect="non-scaling-stroke"`, 1.6px) with a matching low-opacity gradient area fill beneath. "The shape is the story."
- **Active-disaster badge (`.badge`):** a blinking pill, e.g. "● FAMINE ACTIVE". Red for famine/wildfire, blue for drought/flood.

### 5. Disaster Buttons (`.disasters`, 2×2 grid)
Four per world: **Famine 🌾**, **Drought 💧**, **Wildfire 🔥**, **Flood 🌊**. Icon + label, monospace.
- After a click, the button **disables for ~1.3s** with a cooldown "sweep" bar animation (scaleX 1→0) and dims — prevents rapid-fire spam.
- Three style treatments (prototype default = `dangerous`):
  - `subtle`: elevated surface, red text/border on hover.
  - `dangerous`: faint red gradient fill, red border, on hover deepens + red glow + lifts 1px (`translateY(-1px)`), presses down on `:active`. **Feels slightly hazardous to press.**
  - `glow`: dark fill, neon red border + text-shadow, intense glow on hover.

### Disaster effects (gameplay)
| Button | Effect on the sim |
|---|---|
| Famine 🌾 | Cuts existing food to ~5% and suppresses food regrowth for ~15 sim-sec. Badge for 15s. |
| Drought 💧 | Same as famine, for water. |
| Wildfire 🔥 | Kills all agents inside a random circle (radius ~110–160) and burns food there. Red overlay + death rings (~3s badge). |
| Flood 🌊 | Kills all agents inside a random horizontal strip (height ~110–170). Blue overlay (~3s badge). |

### 6. Legend (`.legend`)
A centered, single row in a rounded bar: the five agent-state swatches (glowing dots + labels), a thin separator, then resource keys (Food ring, Water ring, Critical pulsing ring).

### 7. Agent Inspector (`Inspector`)
- **Hover:** moving the cursor near an agent (within ~16 world-units; use `Renderer.toWorld()` + `pickAgent()`) shows a floating tooltip at the cursor with: agent id, current state (colored), **Energy** and **Hydration** bars, and a 2×2 micro-grid of **Gen / Age / Speed / Vision** traits.
- **Click to pin:** clicking an agent docks the inspector to the top corner of that world (`.pin-dock`), where it **live-updates** that agent's readings each tick and shows a ✕ close button. If the pinned agent dies, the dock auto-closes. The pinned agent also gets a white crosshair highlight ring on the canvas.

---

## Interactions & Behavior

### Core loop (one `requestAnimationFrame` driver)
1. Compute real elapsed seconds (clamp to ≤0.1 to survive tab-away).
2. If not paused, advance sim time by `realElapsed × speed`, run in **fixed sub-steps of ≤0.05 sim-sec** (guard cap ~300 steps/frame) so high speeds stay stable. Step **both** worlds each sub-step.
3. Draw both canvases every frame.
4. Throttle UI state updates to ~every 150ms (don't re-render React/the chrome every frame).

> ⚠️ `requestAnimationFrame` is paused by browsers when the tab/iframe is hidden — this is correct behavior; the sim resumes when visible. Keep playback position/seed if you need resumability.

### Speed control
Drag 1×→50× → sim visibly speeds up (more sub-steps per frame) and charts fill faster. Default 6×.

### Pause / Resume
Pause freezes stepping (rendering continues so the frozen state is inspectable). Resume continues.

### Reset
Two-step confirm (see Header). Reseeds both worlds from config, clears charts/counters and any pinned inspector.

### Disasters
Click → effect applies immediately to that world → "… ACTIVE" badge appears → panel enters stressed glow → population dips, then recovers → badge clears when the disaster window ends. Buttons cool down ~1.3s.

---

## State Management

### Per-world simulation state (`World` in `sim.js`)
- `agents[]` — each: `{ id, x, y, vx, vy, energy, hydration, age, maxAge, generation, state, traits:{speed,vision}, mateCd, critical }`
- `foods[]`, `waters[]` — each: `{ type, x, y, amount, max }`
- `time`, `popHistory[]` (last 100), `births`, `deaths`, `peakPop`
- `activeDisaster` `{ type, label, until }` or null; `suppressFood`, `suppressWater` timers
- `flashZones[]`, `deathFlashes[]` — transient render overlays
- Derived getters: `population`, `avgGeneration`

### App/UI state (framework layer)
- `speed` (number), `paused` (bool)
- Throttled `stats` snapshot per world: `{ pop, gen, births, deaths, history[], disaster }`
- `hover` (floating inspector data) and `pinned` `{ side, id }` + live `pinnedData`
- Sim instances + renderer refs held outside render state (refs), driven by the rAF loop — **never store the agent array in reactive state.**

### Data fetching
None in the prototype (self-contained client sim). In production, the connection indicator implies a possible server/worker source — if the sim runs server-side or in a Web Worker, stream throttled snapshots to the UI and treat the canvas as a pure renderer of the latest snapshot.

---

## Simulation Model & Tuning (the heart of the design)

Agents drain energy & hydration over time; when either drops below a threshold they seek the nearest matching resource (steering toward it, consuming when close). Well-fed adults seek mates; pairing produces offspring with inherited+mutated `speed`/`vision` and an incremented `generation`. Agents die from starvation, dehydration, old age, or disasters. Resources regrow over time (suppressed during famine/drought) and occasionally relocate when depleted.

**The Capitalism vs Socialism difference** (this is the whole point — keep it):
| Aspect | Capitalism | Socialism |
|---|---|---|
| Eating rate (`eatRate`) | **48** — greedy big bites; depletes a resource fast | **34** — modest sips; resources last longer |
| Energy/hydration cap (`energyMax`) | **120** — can hoard a surplus | **100** — no hoarding |
| Metabolic drain | **1.25**/s | **1.05**/s |
| Resource regrowth | a touch slower (×14) | a touch faster (×17) |
| Consume→store efficiency | ×1.0 | ×1.15 (shared/efficient) |

**Validated emergent outcome** (start pop 80, identical otherwise): both boom to the population cap (~125); **socialism holds a stable equilibrium ~65–80**; **capitalism overshoots, overconsumes, and crashes to ~25–30**, then stays volatile. Generations advance into double digits within a couple minutes of sim time. Neither goes extinct (there's an extinction safeguard that reseeds 6 agents if a world hits zero).

Other key constants: seek threshold `<60`; mate eligibility `age>10`, both partners energy & hydration `>58`, mate cooldown `7–13s`, reproduction energy cost `16`; population cap `125`; lifespan `90–150s`; agent base speed `28–46`, vision `70–150`. Density presets (start pop / food / water): sparse `50/11/8`, balanced `80/14/10`, dense `120/18/13`.

---

## Assets
- **Fonts:** Google Fonts — JetBrains Mono, IBM Plex Mono, Space Mono, IBM Plex Sans. Self-host in production.
- **Icons:** the four disaster icons are plain emoji (🌾💧🔥🌊). Replace with your icon set if you have one; otherwise emoji are acceptable and on-brief.
- **Logo:** inline SVG (two overlapping accent-stroked circles) — see header markup. No raster assets.
- **No images** are required; everything is canvas-drawn or CSS.

---

## What to drop in production
- The **Tweaks panel** (`tweaks-panel.jsx`, `TweaksUI` in `app.jsx`) is a design-exploration tool, not product UI. Either remove it or repurpose it as a legitimate "Experiment config" panel (start population, resource density, mutation rate, etc.).
- The simulated "Reconnecting…" flicker is a prototype affordance — wire the connection indicator to real transport state.

---

## Reference renders
- `reference/02-worlds-render.png` — both worlds populated and foraging (terrain background, neon on).
- `reference/03-disasters.png` — left: wildfire (radial heat glow + death rings); right: flood strip.
