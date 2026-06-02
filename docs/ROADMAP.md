# SocioGenesis — Roadmap

## Current Status (as of 2026-06-01)

### Done
- [x] Project planning + architecture docs (`docs/`)
- [x] Backend simulation engine — fully implemented and tested
  - Agent model: needs, state machine, trait mutation on reproduction
  - World: tick loop, resource management, disaster system
  - Social rules: capitalism (keep) vs socialism (share 30% surplus)
  - FastAPI + WebSocket broadcast at 20fps
  - `pyproject.toml` + `uv` setup, `pytest` test suite

### In Progress
- [ ] Frontend UI design — `docs/UI_DESIGN_BRIEF.md` sent to designer

### Blocked Until Design Is Done
- [ ] Frontend React + Canvas implementation (Tasks #6, #7 in session task list)
- [ ] Deployment config (Task #8)

### Picking Up Frontend After Design
When the design is ready, implement in this order:
1. Frontend scaffold: `frontend/package.json`, Vite config, `src/types.ts` matching backend WebSocket payload
2. `useWebSocket.ts` hook (auto-reconnect, parses JSON state)
3. `WorldCanvas.tsx` — Canvas renderer; agents are 4px dots colored by state, resources are sized circles
4. `StatsPanel.tsx` — population count, avg generation, canvas line chart from `population_history[]`
5. `ControlPanel.tsx` — speed slider (1–50x), pause/resume, reset, disaster buttons per world
6. `App.tsx` — two-world side-by-side layout
7. `render.yaml` + Vercel env var setup

Key integration detail: backend sends `worlds.capitalism` and `worlds.socialism` each tick.
Agent states are: `seeking_food`, `seeking_water`, `seeking_mate`, `resting`, `wandering`.
Disaster commands: `{ type: "trigger_disaster", world: "capitalism", disaster: "famine" }`.
See `docs/ARCHITECTURE.md` for full WebSocket protocol.

---

## Phase 1 — Skeleton (current)

**Goal**: A working, playable simulation in the browser. Two societies run side-by-side. Agents live, die, reproduce. Users can intervene with disasters and control speed.

**Deliverables**:
- Backend: FastAPI + WebSocket simulation engine
- Frontend: React + Canvas rendering
- Two worlds: Capitalism vs Socialism
- Agents with needs (hunger, thirst, energy, reproduction)
- Death, reproduction, and simple trait inheritance with mutation
- Resources: food + water (depletable, respawning)
- Disaster system: famine, drought, wildfire, flood
- Speed control (1x–50x), pause/resume, reset
- Population history chart per world
- Deployed: Render.com + Vercel

### Phase 1 Backend Tasks
- [ ] `simulation/types.py` — enums and type definitions
- [ ] `simulation/resource.py` — Resource class
- [ ] `simulation/agent.py` — Agent class with needs, state machine, trait mutation
- [ ] `simulation/world.py` — World class: agent + resource management, disaster triggers, social rules
- [ ] `simulation/engine.py` — SimulationEngine: async tick loop, WebSocket broadcast
- [ ] `main.py` — FastAPI app, `/ws` endpoint, startup
- [ ] `requirements.txt`

### Phase 1 Frontend Tasks
- [ ] `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`
- [ ] `src/types.ts` — TypeScript interfaces for all WebSocket payloads
- [ ] `src/hooks/useWebSocket.ts` — WS connection with auto-reconnect
- [ ] `src/components/WorldCanvas.tsx` — Canvas renderer (agents, resources, disaster overlay)
- [ ] `src/components/StatsPanel.tsx` — Population count, avg generation, population history chart
- [ ] `src/components/ControlPanel.tsx` — Speed slider, pause, reset, disaster buttons
- [ ] `src/App.tsx` — Layout: two-world comparison view
- [ ] `src/index.css` — Dark theme styling

### Phase 1 Deployment Tasks
- [ ] `render.yaml` — Render.com service config for backend
- [ ] `vercel.json` (if needed) — Vercel config for frontend
- [ ] Env var setup: `VITE_WS_URL` for frontend, `CORS_ORIGINS` for backend

---

## Phase 2 — Genetic Algorithm

**Goal**: Replace naive trait averaging with a proper GA. Add visible evolution metrics that show traits changing across generations.

**New features**:
- Fitness function: survival_ticks × resources_consumed × offspring_count
- Tournament selection for reproduction candidates
- Uniform crossover across trait vectors
- Adaptive mutation rate (decreases as population stabilizes)
- Trait distribution histogram UI (speed, vision, hunger tolerance)
- Generation leaderboard: show fittest agent traits
- New traits: cooperation_affinity, risk_tolerance

**Tasks**:
- [ ] Implement fitness tracking per agent
- [ ] Tournament selection in `world.py`
- [ ] Uniform crossover in `agent.py`
- [ ] Adaptive mutation rate
- [ ] Stats: trait histograms
- [ ] UI: generation panel, trait distributions

---

## Phase 3 — NEAT (NeuroEvolution of Augmenting Topologies)

**Goal**: Replace the rule-based state machine with evolved neural networks. Agents develop their own behaviors — expect surprising emergent strategies.

**New features**:
- `neat-python` library integration
- Neural network per agent (inputs: sensory data, outputs: actions)
- Speciation — agents with similar network topology form protected groups
- Network visualization: show an agent's neural net in the UI
- Side-by-side: NEAT agents vs rule-based agents (optional)

**Inputs** (8):
- hunger, thirst, energy, reproduction_urge
- nearest_food_dist, nearest_food_angle
- nearest_water_dist, nearest_water_angle

**Outputs** (4):
- move_x (−1 to 1), move_y (−1 to 1)
- eat (0 or 1), reproduce (0 or 1)

**Tasks**:
- [ ] Add neat-python to requirements
- [ ] `simulation/neat_agent.py` — agent with genome + network evaluation
- [ ] Integrate NEAT population into `world.py`
- [ ] Serialize network to JSON for frontend
- [ ] UI: network topology visualizer
- [ ] UI: NEAT vs rule-based mode toggle

---

## Phase 4 — Reinforcement Learning

**Goal**: Train agents using RL (PPO). Pre-train and deploy weights — users can compare "evolved" NEAT agents vs "trained" RL agents.

**Considerations**:
- Training requires significant compute (not suitable for free tier)
- Workflow: train offline → save weights → deploy to backend → serve pre-trained agents
- Multi-agent RL (MAPPO) if individual agent control is desired

**Tasks**:
- [ ] Wrap World as `gymnasium.Env`
- [ ] Define reward function
- [ ] Training script (offline, GPU)
- [ ] Weight serialization + serving
- [ ] UI: RL mode toggle

---

## Phase 5 — Polish & Multi-User

**Goal**: Make the experiment shareable and configurable by any user.

**New features**:
- Configurable starting parameters (population, resources, social rules, disaster probability)
- Experiment presets (e.g. "Ice Age", "Plenty", "Post-Apocalypse")
- Save/share experiment state (URL-encoded or DB-backed)
- User-defined social rules (custom share percentages, alliances)
- Optional: multiple concurrent rooms (isolated simulations per user)
- Mobile-responsive layout

---

## Non-Goals (V1)

- Persistent user accounts
- Saved experiment history
- 3D visualization
- Sound/music
- Actual AI opponents (the agents ARE the AI)
