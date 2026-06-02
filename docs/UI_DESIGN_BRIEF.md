# SocioGenesis — UI Design Brief

## What Is This?

SocioGenesis is a real-time agent-based simulation where users play "God" over two societies evolving side-by-side under different social rules (e.g. capitalism vs socialism). Agents (creatures) move around a 2D world, eat, drink, reproduce, and die. Users observe the emergent behavior, trigger disasters, and control simulation speed.

**The core experience**: two worlds running simultaneously, visually comparable at a glance. Think "mission control for a living experiment."

---

## Aesthetic Direction

- **Dark, scientific, immersive** — like a lab monitoring system or a space mission control
- **Not game-y, not dashboard-y** — somewhere in between: data-rich but alive
- Primary background: near-black (`#0d1117` or similar)
- Accent colors: vivid neons against dark backgrounds
- Typography: monospace or semi-monospace for stats/numbers; clean sans-serif for labels
- Subtle grid or noise texture on world backgrounds (optional — makes it feel like terrain)

---

## Layout — Main View

```
┌────────────────────────────────────────────────────────────────┐
│  HEADER: "SocioGenesis"  [● Connected]        [Speed] [⏸] [↺] │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────┐  ┌──────────────────────────┐   │
│  │  CAPITALISM              │  │  SOCIALISM               │   │
│  │  ┌────────────────────┐  │  │  ┌────────────────────┐  │   │
│  │  │                    │  │  │  │                    │  │   │
│  │  │   WORLD CANVAS     │  │  │  │   WORLD CANVAS     │  │   │
│  │  │   (agents moving)  │  │  │  │   (agents moving)  │  │   │
│  │  │                    │  │  │  │                    │  │   │
│  │  └────────────────────┘  │  │  └────────────────────┘  │   │
│  │                          │  │                          │   │
│  │  Pop: 87  Gen: 2.4       │  │  Pop: 103  Gen: 1.9      │   │
│  │  [population chart ▁▃▅▇] │  │  [population chart ▁▂▄▆] │   │
│  │                          │  │                          │   │
│  │  [🌾 Famine] [💧 Drought] │  │  [🌾 Famine] [💧 Drought] │   │
│  │  [🔥 Wildfire] [🌊 Flood] │  │  [🔥 Wildfire] [🌊 Flood] │   │
│  └──────────────────────────┘  └──────────────────────────┘   │
│                                                                │
│  LEGEND: ● Seeking Food  ● Seeking Water  ● Mating  ● Resting │
└────────────────────────────────────────────────────────────────┘
```

---

## Components

### 1. Header Bar
- App name "SocioGenesis" — stylized, glowing or subtle gradient text
- Connection status indicator: green pulsing dot + "Connected" / red "Reconnecting…"
- Global controls (right-aligned):
  - **Speed slider**: 1x → 50x, with label showing current value
  - **Pause/Resume button**: toggle, icon-first (⏸ / ▶)
  - **Reset button**: destructive action, should feel intentional (maybe requires confirm or has a red tint)

### 2. World Panel (×2, side by side)
Each world panel contains:
- **World label** — "Capitalism" or "Socialism" — clear, prominent, color-coded
  - Suggest: Capitalism = amber/gold tone (`#f39c12`), Socialism = blue tone (`#3498db`)
- **World Canvas** — the main simulation view (see canvas section below)
- **Stats row** — population count + avg generation number
- **Population chart** — thin line graph showing population over last ~100 data points
- **Disaster buttons** — 4 buttons per world, triggerable at any time

### 3. World Canvas
The simulation rendering area. Coordinate space: 800×500 units (scales to fit container).

**Visual elements**:
| Element | Visual |
|---|---|
| Background | Dark (`#0d1117`), optional subtle grid or noise |
| Food resource | Green circle, size proportional to remaining amount |
| Water resource | Blue circle, size proportional to remaining amount |
| Agent — seeking food | Orange dot `#FF8C42` |
| Agent — seeking water | Cyan dot `#4CC9F0` |
| Agent — seeking mate | Hot pink dot `#F72585` |
| Agent — resting | Sage/muted green dot `#7B8B6F` |
| Agent — wandering | Lavender dot `#C8B8DB` |
| Agent — critical needs | Red or blue pulsing ring around dot |
| Disaster zone | Semi-transparent overlay (red for fire, blue for flood) during event |

Agents are small (4–6px radius). Resources are larger (4–12px depending on fullness).

**Feel**: agents should feel alive — small, fast-moving dots with purpose. Resources are calm anchors on the canvas.

### 4. Stats Panel
Below each world canvas:
- **Population**: large number, updates in real time
- **Avg Generation**: shows how many generations have passed on average
- **Active Disaster badge**: appears only during a disaster (e.g. red "FAMINE ACTIVE" pill)
- **Population chart**: simple line graph
  - X axis: time (last 100 ticks recorded)
  - Y axis: population (auto-scaled)
  - Line color: matches world color (amber for capitalism, blue for socialism)
  - No axis labels needed — the shape is the story

### 5. Disaster Buttons
4 buttons per world panel:

| Button | Icon | Effect |
|---|---|---|
| Famine | 🌾 | Removes most food, suppresses regrowth for ~15 seconds |
| Drought | 💧 | Removes most water, suppresses regrowth for ~15 seconds |
| Wildfire | 🔥 | Kills agents + burns food in a random zone |
| Flood | 🌊 | Kills agents in a horizontal strip |

- Buttons should feel impactful — maybe a warning/destructive style (dark red tint, border glow on hover)
- Disable briefly after trigger to prevent rapid-fire spam

### 6. Legend
Fixed at the bottom:
- Color swatches + labels for each agent state
- Could also include resource icons (food / water)
- Keep it compact — one row

---

## Key Interaction Flows

### Watching the simulation
1. Page loads → simulation starts automatically
2. Two worlds animate in real-time
3. User observes behavioral differences between capitalism and socialism worlds

### Triggering a disaster
1. Click a disaster button on one world
2. Visual effect appears on that world's canvas
3. "FAMINE ACTIVE" badge appears in stats panel
4. Population drops, then (hopefully) recovers
5. Badge disappears after disaster ends

### Speed control
1. Drag the speed slider (1x → 50x)
2. Simulation visually speeds up (more agent movement per second)
3. Population charts update faster

### Pause / observe
1. Click pause — simulation freezes
2. User can inspect the current state
3. Click resume

---

## Color Palette

| Token | Hex | Use |
|---|---|---|
| bg-primary | `#0d1117` | App background |
| bg-surface | `#161b22` | Panel/card backgrounds |
| bg-elevated | `#21262d` | Buttons, inputs |
| border | `#30363d` | Panel borders |
| text-primary | `#e6edf3` | Main text |
| text-muted | `#8b949e` | Secondary/label text |
| capitalism | `#f39c12` | Capitalism world accent |
| socialism | `#3498db` | Socialism world accent |
| agent-food | `#FF8C42` | Seeking food |
| agent-water | `#4CC9F0` | Seeking water |
| agent-mate | `#F72585` | Seeking mate |
| agent-rest | `#7B8B6F` | Resting |
| agent-wander | `#C8B8DB` | Wandering |
| resource-food | `#2ecc71` | Food resource |
| resource-water | `#3498db` | Water resource |
| danger | `#e74c3c` | Disaster buttons, death |
| success | `#2ecc71` | Connected status |

---

## Responsive Considerations

- **Desktop (priority)**: two worlds side-by-side, full canvas visible
- **Tablet**: two worlds stacked vertically, canvases scaled down
- **Mobile**: single world view with tab toggle (Capitalism / Socialism)

---

## Possible Future UI Additions (for reference)

- Agent inspector: click an agent to see its traits, needs, lineage
- Trait histogram: bar chart showing distribution of speed/vision across population
- Neural network viewer (Phase 3): show an agent's NEAT network topology
- Experiment config panel: sliders for starting population, resource density, mutation rate
- Side-by-side stat comparison: direct head-to-head stats between both worlds

---

## Notes for the Designer

- The two worlds should feel **related but differentiated** — same layout, different accent color
- The canvas is the hero — don't crowd it with UI chrome
- Stats panels should feel like instrument readings, not a dashboard
- Disaster buttons should feel slightly dangerous to press
- When a disaster is active, the affected world should feel visually "stressed"
