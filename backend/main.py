import asyncio
import json
import os

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from simulation.engine import SimulationEngine

load_dotenv()

app = FastAPI(title="SocioGenesis")

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = SimulationEngine()


@app.on_event("startup")
async def startup():
    asyncio.create_task(engine.run_loop())


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    engine.clients.add(websocket)
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                command = json.loads(raw)
                engine.handle_command(command)
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        engine.clients.discard(websocket)
    except Exception:
        engine.clients.discard(websocket)


@app.get("/health")
async def health():
    return {"status": "ok", "clients": len(engine.clients)}
