# SocioGenesis — Simulation Design

## World

- **Dimensions**: 800 × 500 units (continuous 2D space, not grid-based)
- **Instances**: Two independent worlds run in parallel — one per social rule
- **Boundary**: agents bounce off walls
- **Tick**: discrete time unit; simulation speed = N ticks per real-time frame

---

## Agent Model

Each agent is an autonomous entity with physical needs and heritable traits.

### Needs (dynamic, 0–1 scale)

| Need | Description | Critical threshold | Seeking threshold |
|---|---|---|---|
| `hunger` | 1 = full, 0 = starving | 0.3 | 0.6 |
| `thirst` | 1 = hydrated, 0 = dying | 0.3 | 0.6 |
| `energy` | 1 = rested, 0 = exhausted | 0.3 | — (rests in place) |
| `reproduction_urge` | builds when needs are met | — | trait-dependent |

- Hunger and thirst decay every tick at rates defined by the agent's traits
- Energy decays when active, recovers when resting
- Reproduction urge builds passively when hunger > 0.5 and thirst > 0.5
- Death occurs when hunger ≤ 0 OR thirst ≤ 0 OR age > max_age

### Traits (heritable, mutate on reproduction)

| Trait | Description | Range |
|---|---|---|
| `speed` | movement speed (units/tick) | 0.5 – 3.5 |
| `vision_range` | radius for detecting resources/mates | 30 – 200 |
| `hunger_decay` | how fast hunger decreases per tick | 0.0005 – 0.01 |
| `thirst_decay` | how fast thirst decreases per tick | 0.0005 – 0.01 |
| `energy_decay` | how fast energy decreases when moving | 0.0001 – 0.005 |
| `reproduction_threshold` | min reproduction_urge to seek mate | 0.3 – 0.95 |
| `aggression` | future: affects resource competition | 0.0 – 1.0 |

### State Machine

```
              ┌─────────────────────────────────────────────┐
              │       Priority decision each tick            │
              └──────────────────┬──────────────────────────┘
                                 │
          ┌──────────────────────▼──────────────────────────┐
          │ thirst < 0.3 or thirst < 0.6?  → SEEKING_WATER  │
          │ hunger < 0.3 or hunger < 0.6?  → SEEKING_FOOD   │
          │ energy < 0.3?                  → RESTING         │
          │ repro conditions met?          → SEEKING_MATE    │
          │ else                           → WANDERING       │
          └──────────────────────┬──────────────────────────┘
                                 │
   ┌─────────────┬───────────────┼───────────────┬─────────────┐
   ▼             ▼               ▼               ▼             ▼
SEEKING_FOOD  SEEKING_WATER  SEEKING_MATE    RESTING       WANDERING
move to       move to        move to         stay,         random walk
nearest food  nearest water  nearest mate    recover       with drift
consume       consume        reproduce       energy
              (share if      (if adjacent)
               socialism)
```

### Agent Colors (canvas rendering)

| State | Color |
|---|---|
| seeking_food | `#FF8C42` (orange) |
| seeking_water | `#4CC9F0` (cyan) |
| seeking_mate | `#F72585` (hot pink) |
| resting | `#7B8B6F` (sage) |
| wandering | `#C8B8DB` (lavender) |

---

## Resource System

### Resource Types

| Type | Color | Effect |
|---|---|---|
| Food | `#2ecc71` green | Restores hunger |
| Water | `#3498db` blue | Restores thirst |

### Resource Mechanics

- Each resource has `amount` (0–100) and replenishes at `replenish_rate` per tick
- Agents consume 10 units per interaction
- Depleted resources respawn at random locations
- Minimum floor maintained (15 food + 15 water per world) to prevent total collapse

---

## Social Rules

### Capitalism
- Agent keeps all resources it consumes for itself
- No redistribution mechanism
- Faster, more efficient individual survival for high-trait agents
- Low-trait agents starve without recourse

### Socialism
- When an agent consumes a resource, it shares **30%** of the consumed amount with nearby agents (within 60 units)
- High-trait agents are slightly less efficient individually
- Low-trait agents survive longer due to redistribution
- Expected outcome: slower extinction events, lower peak performance, more population stability

---

## Reproduction & Genetics (Phase 1)

- Two agents reproduce when:
  1. Both have `reproduction_urge > reproduction_threshold`
  2. Both have `reproduction_cooldown == 0`
  3. They are within 15 units of each other
  4. World population < 300 (cap)

- Child traits = **average of both parents + Gaussian mutation** (σ = 10% of trait value)
- Child spawns at parent location with full hunger/thirst
- Both parents enter cooldown (200 ticks) and reset reproduction_urge to 0

### Mutation Formula
```python
mutated = clamp(parent_avg + gauss(0, 0.1 * parent_avg), min_val, max_val)
```

This creates trait drift over generations — natural selection favors agents that survive longer and reproduce more.

---

## Disaster System

| Disaster | Effect | Duration |
|---|---|---|
| Famine | Removes 85% of food resources, suppresses food replenishment | 300 ticks |
| Drought | Removes 85% of water resources, suppresses water replenishment | 300 ticks |
| Wildfire | Kills agents within radius 150 of a random epicenter; destroys nearby food | Instant |
| Flood | Kills agents in a horizontal strip (height 80) of the world; removes resources in zone | Instant |

- Disasters can be triggered independently per world
- Duration disasters (famine/drought) restore normal behavior after ticks expire
- Instant disasters (wildfire/flood) have immediate one-time effects

---

## Phase 2 — Genetic Algorithm (planned)

Full GA on top of the simple trait-inheritance skeleton:

- **Fitness function**: survival duration × resources consumed × offspring count
- **Selection**: tournament selection for reproduction candidates
- **Crossover**: uniform crossover across trait vectors
- **Mutation**: adaptive mutation rate (decreases as population stabilizes)
- **Population dynamics**: generational stats panel, trait distribution histograms
- **New traits**: cooperation_affinity, risk_tolerance, memory_strength

---

## Phase 3 — NEAT (planned)

Replace rule-based state machine with evolved neural networks:

- Library: `neat-python`
- **Inputs** (~8): hunger, thirst, energy, repro_urge, nearest_food_distance, nearest_food_angle, nearest_water_distance, nearest_water_angle
- **Outputs** (~4): move_x, move_y, eat (boolean), reproduce (boolean)
- **Evolution**: NEAT grows network topology over generations — no fixed architecture
- **Speciation**: agents with similar network topologies form species; diversity is protected
- Network weights stored per agent, serialized in WebSocket payload

---

## Phase 4 — Reinforcement Learning (planned)

- Wrap the World as a `gymnasium.Env`
- Each agent is a separate actor (multi-agent RL)
- Algorithms: PPO (stable-baselines3) or MAPPO for multi-agent
- Reward signal: +hunger_delta, +thirst_delta, +1 per successful reproduction, −1 on death
- Requires: Python backend with GPU or significant CPU; pre-train models, deploy weights
- Likely needs paid compute tier

---

## Parameters (configurable by user in UI)

Phase 1 exposes:
- Initial population per world (10–200)
- Initial resources (20–100)
- Simulation speed (1x–50x)
- Disaster triggers (per world)

Phase 2+ will expose:
- Starting trait distributions
- Social rule parameters (share %, cooperation radius)
- Mutation rate
- Max population cap
