import math
import random
from typing import List, Optional

from .agent import Agent
from .resource import Resource
from .types import AgentState, DisasterType, ResourceType, SocialRule

WORLD_W = 800.0
WORLD_H = 500.0
MIN_FOOD = 15
MIN_WATER = 15
MAX_POPULATION = 300


class World:
    def __init__(
        self,
        social_rule: SocialRule,
        initial_agents: int = 40,
        initial_resources: int = 50,
    ):
        self.social_rule = social_rule
        self.width = WORLD_W
        self.height = WORLD_H
        self.tick_count = 0

        self.agents: List[Agent] = []
        self.resources: List[Resource] = []

        self.active_disaster: Optional[DisasterType] = None
        self.disaster_ticks_remaining: int = 0
        self.disaster_zone: Optional[dict] = None  # sent to frontend for visual overlay

        self.births: int = 0
        self.deaths: int = 0

        self.population_history: List[int] = []
        self.avg_generation_history: List[float] = []

        self._spawn_agents(initial_agents)
        self._spawn_resources(initial_resources)

    # ------------------------------------------------------------------
    # Initialization helpers
    # ------------------------------------------------------------------

    def _spawn_agents(self, count: int):
        for _ in range(count):
            self.agents.append(Agent(
                x=random.uniform(50, self.width - 50),
                y=random.uniform(50, self.height - 50),
                social_rule=self.social_rule,
            ))

    def _spawn_resources(self, count: int):
        for _ in range(count // 2):
            self._add_resource(ResourceType.FOOD)
        for _ in range(count - count // 2):
            self._add_resource(ResourceType.WATER)

    def _add_resource(self, rtype: ResourceType, amount: Optional[float] = None):
        self.resources.append(Resource(
            x=random.uniform(20, self.width - 20),
            y=random.uniform(20, self.height - 20),
            type=rtype,
            amount=amount if amount is not None else random.uniform(50, 100),
        ))

    # ------------------------------------------------------------------
    # Disaster triggers
    # ------------------------------------------------------------------

    def trigger_disaster(self, disaster: DisasterType):
        self.active_disaster = disaster
        self.disaster_ticks_remaining = 300

        if disaster == DisasterType.FAMINE:
            self.resources = [
                r for r in self.resources
                if r.type != ResourceType.FOOD or random.random() < 0.15
            ]
            self.disaster_zone = None  # no spatial zone for famine

        elif disaster == DisasterType.DROUGHT:
            self.resources = [
                r for r in self.resources
                if r.type != ResourceType.WATER or random.random() < 0.15
            ]
            self.disaster_zone = None

        elif disaster == DisasterType.WILDFIRE:
            cx = random.uniform(150, self.width - 150)
            cy = random.uniform(150, self.height - 150)
            radius = 150.0
            for a in self.agents:
                if math.hypot(a.x - cx, a.y - cy) < radius:
                    a.alive = False
            self.resources = [
                r for r in self.resources
                if not (r.type == ResourceType.FOOD and math.hypot(r.x - cx, r.y - cy) < radius)
            ]
            self.disaster_zone = {"kind": "fire", "cx": cx, "cy": cy, "r": radius}

        elif disaster == DisasterType.FLOOD:
            fy = random.uniform(120, self.height - 120)
            y0, y1 = fy - 80, fy + 80
            for a in self.agents:
                if y0 < a.y < y1:
                    a.alive = False
            self.resources = [r for r in self.resources if not (y0 < r.y < y1)]
            self.disaster_zone = {"kind": "flood", "y0": y0, "y1": y1}

    # ------------------------------------------------------------------
    # Tick
    # ------------------------------------------------------------------

    def step(self):
        self.tick_count += 1

        alive = [a for a in self.agents if a.alive]

        # Replenish resources (suppressed during famine/drought)
        for r in self.resources:
            if self.active_disaster == DisasterType.FAMINE and r.type == ResourceType.FOOD:
                continue
            if self.active_disaster == DisasterType.DROUGHT and r.type == ResourceType.WATER:
                continue
            r.replenish()

        # Maintain resource floor
        food_active = sum(1 for r in self.resources if r.type == ResourceType.FOOD and not r.depleted)
        water_active = sum(1 for r in self.resources if r.type == ResourceType.WATER and not r.depleted)

        if food_active < MIN_FOOD and self.active_disaster != DisasterType.FAMINE:
            self._add_resource(ResourceType.FOOD)
        if water_active < MIN_WATER and self.active_disaster != DisasterType.DROUGHT:
            self._add_resource(ResourceType.WATER)

        # Update each agent
        new_agents: List[Agent] = []
        already_mated: set = set()

        for agent in alive:
            nearby = [
                a for a in alive
                if a.id != agent.id
                and math.hypot(a.x - agent.x, a.y - agent.y) < agent.traits.vision_range
            ]
            agent.tick(self.width, self.height, self.resources, nearby)

            if not agent.alive:
                self.deaths += 1

            # Handle mating — find a willing partner within close range
            if (
                agent.alive
                and agent.state == AgentState.SEEKING_MATE
                and agent.id not in already_mated
                and len(alive) + len(new_agents) < MAX_POPULATION
            ):
                for candidate in nearby:
                    if (
                        candidate.id != agent.id
                        and candidate.id not in already_mated
                        and candidate.state == AgentState.SEEKING_MATE
                        and math.hypot(candidate.x - agent.x, candidate.y - agent.y) < 15
                    ):
                        child = agent.reproduce_with(candidate)
                        if child:
                            new_agents.append(child)
                            already_mated.add(agent.id)
                            already_mated.add(candidate.id)
                            self.births += 1
                        break

        self.agents = [a for a in self.agents if a.alive] + new_agents

        # Disaster countdown
        if self.disaster_ticks_remaining > 0:
            self.disaster_ticks_remaining -= 1
            if self.disaster_ticks_remaining == 0:
                self.active_disaster = None
                self.disaster_zone = None

        # Record history every 10 ticks
        if self.tick_count % 10 == 0:
            pop = len(self.agents)
            self.population_history.append(pop)
            avg_gen = (
                round(sum(a.generation for a in self.agents) / pop, 1) if pop else 0.0
            )
            self.avg_generation_history.append(avg_gen)
            self.population_history = self.population_history[-100:]
            self.avg_generation_history = self.avg_generation_history[-100:]

    # ------------------------------------------------------------------
    # Serialization
    # ------------------------------------------------------------------

    def to_dict(self) -> dict:
        alive = self.agents
        avg_gen = (
            round(sum(a.generation for a in alive) / len(alive), 1) if alive else 0.0
        )
        return {
            "social_rule": self.social_rule.value,
            "tick": self.tick_count,
            "agents": [a.to_dict() for a in alive],
            "resources": [r.to_dict() for r in self.resources if not r.depleted],
            "population": len(alive),
            "population_history": self.population_history,
            "avg_generation": avg_gen,
            "avg_generation_history": self.avg_generation_history,
            "births": self.births,
            "deaths": self.deaths,
            "active_disaster": self.active_disaster.value if self.active_disaster else None,
            "disaster_ticks_remaining": self.disaster_ticks_remaining,
            "disaster_zone": self.disaster_zone,
        }
