# SocioGenesis — Architecture

## Overview

SocioGenesis is a browser-playable agent-based social simulation. Users observe two societies running under different rules side-by-side (e.g. capitalism vs socialism) and can intervene with disasters, tweak parameters, and watch evolution unfold in real time.

---

## Tech Stack

| Layer                 | Technology             | Reason                                                                             |
| --------------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| Simulation engine     | Python 3.13            | Rich ML/science ecosystem (numpy, neat-python, PyTorch, stable-baselines3)         |
| Backend API           | FastAPI                | Async-native, WebSocket support built-in, minimal overhead                         |
| Real-time transport   | WebSocket              | Low-latency bidirectional; backend pushes state each tick, frontend sends commands |
| Frontend              | React 18 + TypeScript  | Component model fits the UI well; Vite for fast dev                                |
| Rendering             | HTML5 Canvas API       | No extra dependencies; sufficient performance for 500 agents                       |
| Deployment — backend  | Render.com (free tier) | Supports Python, WebSockets, 750 hrs/month free                                    |
| Deployment — frontend | Vercel (free tier)     | Static hosting, instant deploys, always-on                                         |

---

## System Design

```
┌─────────────────────────────────────────┐
│                 BROWSER                 │
│                                         │
│  React App                              │
│  ┌────────────┐   ┌──────────────────┐  │
│  │ WorldCanvas│   │  ControlPanel    │  │
│  │ (Canvas)   │   │  StatsPanel      │  │
│  └─────┬──────┘   └────────┬─────────┘  │
│        │   useWebSocket hook│            │
│        └──────────┬─────────┘            │
│               WebSocket                 │
└───────────────────┼─────────────────────┘
                    │
        ┌───────────▼───────────┐
        │   FastAPI (Python)    │
        │                       │
        │  /ws  WebSocket route │
        │                       │
        │  SimulationEngine     │
        │  ┌─────────────────┐  │
        │  │  World: Capitalism│ │
        │  │  World: Socialism │ │
        │  └─────────────────┘  │
        │  asyncio tick loop    │
        └───────────────────────┘
```

---

## WebSocket Protocol

### Server → Client (every tick)

```json
{
  "type": "tick",
  "speed": 5,
  "paused": false,
  "worlds": {
    "capitalism": {
      "social_rule": "capitalism",
      "tick": 1234,
      "agents": [
        { "id": "a1b2", "x": 320.5, "y": 180.2, "hunger": 0.72, "thirst": 0.55,
          "energy": 0.88, "state": "seeking_food", "age": 450, "generation": 3,
          "speed": 1.8, "vision": 95.0 }
      ],
      "resources": [
        { "id": "r1", "x": 200.0, "y": 150.0, "type": "food", "amount": 75.5, "max_amount": 100 }
      ],
      "population": 87,
      "population_history": [30, 34, 41, ...],
      "avg_generation": 2.4,
      "active_disaster": null,
      "disaster_ticks_remaining": 0
    },
    "socialism": { ... }
  }
}
```

### Client → Server (on user action)

```json
{ "type": "set_speed", "value": 10 }
{ "type": "pause" }
{ "type": "resume" }
{ "type": "reset" }
{ "type": "trigger_disaster", "world": "capitalism", "disaster": "famine" }
```

---

## Directory Structure

```
SocioGenesis/
├── backend/
│   ├── main.py                  # FastAPI app, WebSocket endpoint
│   ├── requirements.txt
│   ├── simulation/
│   │   ├── __init__.py
│   │   ├── types.py             # Enums: SocialRule, ResourceType, DisasterType, AgentState
│   │   ├── resource.py          # Resource dataclass
│   │   ├── agent.py             # Agent class + trait mutation
│   │   ├── world.py             # World: manages agents, resources, disasters
│   │   └── engine.py            # SimulationEngine: tick loop, WS broadcast
│   └── .env                     # CORS_ORIGINS etc.
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── types.ts             # TypeScript interfaces matching backend payloads
│       ├── index.css
│       ├── hooks/
│       │   └── useWebSocket.ts  # WS connection + reconnect logic
│       └── components/
│           ├── WorldCanvas.tsx  # Canvas renderer for one world
│           ├── StatsPanel.tsx   # Population chart + stats display
│           └── ControlPanel.tsx # Speed slider, pause, reset, disasters
│
├── ARCHITECTURE.md              # This file
├── SIMULATION_DESIGN.md         # Agent model, world mechanics, genetics
├── ROADMAP.md                   # Phases and task breakdown
└── plan.md                      # Original concept brief
```

---

## Deployment

### Backend (Render.com free tier)

- Web Service running Python/uvicorn
- `render.yaml` defines the service
- **Limitation**: sleeps after 15 min inactivity, ~30s cold start
- For production/heavy use: upgrade to paid ($7/month)

### Frontend (Vercel)

- Static build via `vite build`
- `VITE_WS_URL` env var points to Render backend URL
- Always-on, global CDN

### Local dev

```bash
# Backend (requires uv — install via: curl -LsSf https://astral.sh/uv/install.sh | sh)
cd backend
uv sync --group dev        # installs all deps including dev/test
cp .env.example .env
uv run uvicorn main:app --reload --port 8000

# Run tests
uv run pytest

# Lint
uv run ruff check .

# Frontend
cd frontend && npm install && npm run dev
# Vite dev server at http://localhost:5173
# WS connects to ws://localhost:8000/ws by default
```

---

## Performance Notes

- Backend sends full world state each tick (not delta)
- At 500 agents × 2 worlds × ~100 bytes/agent = ~100KB/tick
- Tick rate: 20 ticks/second in real time (independent of simulation speed)
- Simulation speed multiplies ticks per real-time tick (not the send rate)
- **Future optimization**: send delta updates, compress with msgpack
