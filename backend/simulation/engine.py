import asyncio
import json
from typing import Set

from fastapi import WebSocket

from .types import DisasterType, SocialRule
from .world import World


class SimulationEngine:
    def __init__(self):
        self.worlds: dict[str, World] = {
            "capitalism": World(SocialRule.CAPITALISM),
            "socialism": World(SocialRule.SOCIALISM),
        }
        self.speed: int = 1
        self.paused: bool = False
        self.clients: Set[WebSocket] = set()

    def reset(self):
        self.worlds = {
            "capitalism": World(SocialRule.CAPITALISM),
            "socialism": World(SocialRule.SOCIALISM),
        }

    def handle_command(self, command: dict):
        match command.get("type"):
            case "set_speed":
                self.speed = max(1, min(50, int(command.get("value", 1))))
            case "pause":
                self.paused = True
            case "resume":
                self.paused = False
            case "reset":
                self.reset()
            case "trigger_disaster":
                world_key = command.get("world")
                disaster_str = command.get("disaster")
                if world_key in self.worlds and disaster_str:
                    try:
                        self.worlds[world_key].trigger_disaster(DisasterType(disaster_str))
                    except ValueError:
                        pass

    def _build_state(self) -> str:
        return json.dumps({
            "type": "tick",
            "speed": self.speed,
            "paused": self.paused,
            "worlds": {k: w.to_dict() for k, w in self.worlds.items()},
        })

    async def run_loop(self):
        while True:
            if not self.paused and self.clients:
                for _ in range(self.speed):
                    for world in self.worlds.values():
                        world.step()

                payload = self._build_state()
                dead: Set[WebSocket] = set()
                for ws in self.clients:
                    try:
                        await ws.send_text(payload)
                    except Exception:
                        dead.add(ws)
                self.clients -= dead

            await asyncio.sleep(1 / 20)  # 20 broadcast ticks per second
