# SocioGenesis

A real-time agent-based social simulation — play God over two societies evolving side-by-side under different rules (capitalism vs socialism). Agents live, die, reproduce, and evolve across generations. Trigger disasters. Watch emergent behavior unfold.

> **Status**: Backend complete. Frontend design in progress.

---

## How It Works

Two worlds run simultaneously. Each world has 40–300 agents with biological needs (hunger, thirst, energy). Agents seek resources, reproduce with trait inheritance + mutation, and die. The only difference between worlds is the **social rule**:

- **Capitalism** — agents keep everything they find
- **Socialism** — agents share 30% of consumed resources with nearby agents

You can trigger disasters (famine, drought, wildfire, flood) on either world independently and watch how each society responds.

---

## Tech Stack

| | |
|---|---|
| Backend | Python 3.13, FastAPI, WebSocket, uv |
| Frontend | React 18, TypeScript, Vite, Canvas API |
| Deployment | Render.com (backend) + Vercel (frontend) |

---

## Quick Start

### Prerequisites

- [uv](https://docs.astral.sh/uv/getting-started/installation/) — Python package manager
- Node.js 20+

### Backend

```bash
cd backend
cp .env.example .env
uv sync --group dev
uv run uvicorn main:app --reload --port 8000
```

Verify: `http://localhost:8000/health`

### Tests

```bash
cd backend
uv run pytest
uv run ruff check .
```

### Frontend *(not yet implemented — design in progress)*

```bash
cd frontend
npm install
npm run dev
# connects to ws://localhost:8000/ws by default
```

---

## Deployment

### Backend → Render.com (free tier)

1. Push repo to GitHub
2. New Web Service on [render.com](https://render.com)
3. Settings:
   - **Runtime**: Python
   - **Build command**: `cd backend && uv sync`
   - **Start command**: `cd backend && uv run uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add env var: `CORS_ORIGINS=https://your-app.vercel.app`

> Free tier sleeps after 15 min inactivity (~30s cold start on first visit).

### Frontend → Vercel (free tier)

1. Import repo on [vercel.com](https://vercel.com)
2. Set root directory to `frontend/`
3. Add env var: `VITE_WS_URL=wss://your-backend.onrender.com/ws`

---

## Docs

| | |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, WebSocket protocol, directory layout |
| [docs/SIMULATION_DESIGN.md](docs/SIMULATION_DESIGN.md) | Agent model, social rules, genetics, NEAT/RL roadmap |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phase breakdown, current status, what's next |
| [docs/UI_DESIGN_BRIEF.md](docs/UI_DESIGN_BRIEF.md) | Frontend design spec (for designer handoff) |

---

## Roadmap

- **Phase 1** (current) — Skeleton: working sim, basic needs, death, reproduction, disasters
- **Phase 2** — Genetic Algorithm: fitness function, tournament selection, trait histograms
- **Phase 3** — NEAT: evolved neural networks per agent via `neat-python`
- **Phase 4** — Reinforcement Learning: pre-trained agents via PPO/MAPPO

---

## License

MIT
