import math
import random
import uuid
from dataclasses import dataclass
from typing import TYPE_CHECKING, List, Optional

from .types import AgentState, ResourceType, SocialRule

if TYPE_CHECKING:
    from .resource import Resource


@dataclass
class AgentTraits:
    speed: float = 1.5
    vision_range: float = 100.0
    hunger_decay: float = 0.0015
    thirst_decay: float = 0.002
    energy_decay: float = 0.001
    reproduction_threshold: float = 0.7
    aggression: float = 0.3


def _mutate(value: float, min_val: float, max_val: float) -> float:
    delta = random.gauss(0, 0.1 * abs(value))
    return max(min_val, min(max_val, value + delta))


def _blend_traits(a: AgentTraits, b: AgentTraits) -> AgentTraits:
    avg = lambda x, y: (x + y) / 2
    return AgentTraits(
        speed=_mutate(avg(a.speed, b.speed), 0.5, 3.5),
        vision_range=_mutate(avg(a.vision_range, b.vision_range), 30.0, 200.0),
        hunger_decay=_mutate(avg(a.hunger_decay, b.hunger_decay), 0.0005, 0.01),
        thirst_decay=_mutate(avg(a.thirst_decay, b.thirst_decay), 0.0005, 0.01),
        energy_decay=_mutate(avg(a.energy_decay, b.energy_decay), 0.0001, 0.005),
        reproduction_threshold=_mutate(avg(a.reproduction_threshold, b.reproduction_threshold), 0.3, 0.95),
        aggression=_mutate(avg(a.aggression, b.aggression), 0.0, 1.0),
    )


class Agent:
    def __init__(
        self,
        x: float,
        y: float,
        social_rule: SocialRule,
        traits: Optional[AgentTraits] = None,
        generation: int = 0,
    ):
        self.id = str(uuid.uuid4())[:8]
        self.x = x
        self.y = y
        self.vx = random.uniform(-1, 1)
        self.vy = random.uniform(-1, 1)

        self.hunger = random.uniform(0.6, 1.0)
        self.thirst = random.uniform(0.6, 1.0)
        self.energy = random.uniform(0.7, 1.0)
        self.reproduction_urge = 0.0

        self.traits = traits or AgentTraits(
            speed=random.uniform(1.0, 2.0),
            vision_range=random.uniform(60.0, 140.0),
            hunger_decay=random.uniform(0.001, 0.002),
            thirst_decay=random.uniform(0.0015, 0.003),
            energy_decay=random.uniform(0.0005, 0.0015),
            reproduction_threshold=random.uniform(0.55, 0.85),
            aggression=random.uniform(0.0, 0.6),
        )

        self.age = 0
        self.alive = True
        self.social_rule = social_rule
        self.state = AgentState.WANDERING
        self.reproduction_cooldown = 0
        self.generation = generation

    # ------------------------------------------------------------------
    # Per-tick update
    # ------------------------------------------------------------------

    def tick(self, world_w: float, world_h: float, resources: List["Resource"], nearby: List["Agent"]):
        self._decay_needs()
        self._decide_state(nearby)
        self._act(world_w, world_h, resources, nearby)
        self._check_death()

    def _decay_needs(self):
        self.hunger = max(0.0, self.hunger - self.traits.hunger_decay)
        self.thirst = max(0.0, self.thirst - self.traits.thirst_decay)

        if self.state == AgentState.RESTING:
            self.energy = min(1.0, self.energy + 0.01)
        else:
            self.energy = max(0.0, self.energy - self.traits.energy_decay)

        if self.hunger > 0.5 and self.thirst > 0.5 and self.energy > 0.4:
            self.reproduction_urge = min(1.0, self.reproduction_urge + 0.001)
        else:
            self.reproduction_urge = max(0.0, self.reproduction_urge - 0.005)

        if self.reproduction_cooldown > 0:
            self.reproduction_cooldown -= 1

        self.age += 1

    def _decide_state(self, nearby: List["Agent"]):
        if self.thirst < 0.3:
            self.state = AgentState.SEEKING_WATER
        elif self.hunger < 0.3:
            self.state = AgentState.SEEKING_FOOD
        elif self.thirst < 0.6:
            self.state = AgentState.SEEKING_WATER
        elif self.hunger < 0.6:
            self.state = AgentState.SEEKING_FOOD
        elif self.energy < 0.3:
            self.state = AgentState.RESTING
        elif (
            self.reproduction_urge >= self.traits.reproduction_threshold
            and self.reproduction_cooldown == 0
            and any(
                a for a in nearby
                if a.reproduction_urge >= a.traits.reproduction_threshold
                and a.reproduction_cooldown == 0
            )
        ):
            self.state = AgentState.SEEKING_MATE
        else:
            self.state = AgentState.WANDERING

    def _act(self, world_w: float, world_h: float, resources: List["Resource"], nearby: List["Agent"]):
        if self.state in (AgentState.SEEKING_FOOD, AgentState.SEEKING_WATER):
            need_type = ResourceType.FOOD if self.state == AgentState.SEEKING_FOOD else ResourceType.WATER
            target = self._nearest_resource(resources, need_type)
            if target:
                if math.hypot(target.x - self.x, target.y - self.y) < 12:
                    consumed = self._consume(target)
                    if self.social_rule == SocialRule.SOCIALISM and consumed > 0:
                        self._share(consumed, target.type, nearby)
                else:
                    self._move_toward(target.x, target.y, world_w, world_h)
            else:
                self._wander(world_w, world_h)

        elif self.state == AgentState.SEEKING_MATE:
            self._wander(world_w, world_h)  # mating handled by World

        elif self.state == AgentState.RESTING:
            pass  # energy recovery in _decay_needs

        else:
            self._wander(world_w, world_h)

    # ------------------------------------------------------------------
    # Movement
    # ------------------------------------------------------------------

    def _move_toward(self, tx: float, ty: float, world_w: float, world_h: float):
        dx, dy = tx - self.x, ty - self.y
        dist = math.hypot(dx, dy)
        if dist > 0:
            self.vx = (dx / dist) * self.traits.speed
            self.vy = (dy / dist) * self.traits.speed
        self._apply_velocity(world_w, world_h)

    def _wander(self, world_w: float, world_h: float):
        self.vx += random.gauss(0, 0.3)
        self.vy += random.gauss(0, 0.3)
        spd = math.hypot(self.vx, self.vy)
        if spd > self.traits.speed:
            self.vx = (self.vx / spd) * self.traits.speed
            self.vy = (self.vy / spd) * self.traits.speed
        self._apply_velocity(world_w, world_h)

    def _apply_velocity(self, world_w: float, world_h: float):
        self.x = max(5.0, min(world_w - 5.0, self.x + self.vx))
        self.y = max(5.0, min(world_h - 5.0, self.y + self.vy))
        if self.x <= 5.0 or self.x >= world_w - 5.0:
            self.vx *= -1
        if self.y <= 5.0 or self.y >= world_h - 5.0:
            self.vy *= -1

    # ------------------------------------------------------------------
    # Resource interaction
    # ------------------------------------------------------------------

    def _nearest_resource(self, resources: List["Resource"], rtype: ResourceType) -> Optional["Resource"]:
        best, best_dist = None, self.traits.vision_range
        for r in resources:
            if r.type != rtype or r.depleted:
                continue
            d = math.hypot(r.x - self.x, r.y - self.y)
            if d < best_dist:
                best_dist, best = d, r
        return best

    def _consume(self, resource: "Resource") -> float:
        consumed = resource.consume(10.0)
        if resource.type == ResourceType.FOOD:
            self.hunger = min(1.0, self.hunger + consumed * 0.05)
        else:
            self.thirst = min(1.0, self.thirst + consumed * 0.05)
        return consumed

    def _share(self, amount: float, rtype: ResourceType, nearby: List["Agent"]):
        if not nearby:
            return
        share = (amount * 0.3) / len(nearby)
        for a in nearby:
            if rtype == ResourceType.FOOD:
                a.hunger = min(1.0, a.hunger + share * 0.05)
            else:
                a.thirst = min(1.0, a.thirst + share * 0.05)

    # ------------------------------------------------------------------
    # Reproduction
    # ------------------------------------------------------------------

    def reproduce_with(self, partner: "Agent") -> Optional["Agent"]:
        if self.reproduction_cooldown > 0 or partner.reproduction_cooldown > 0:
            return None
        child_traits = _blend_traits(self.traits, partner.traits)
        child = Agent(
            x=self.x + random.uniform(-10, 10),
            y=self.y + random.uniform(-10, 10),
            social_rule=self.social_rule,
            traits=child_traits,
            generation=max(self.generation, partner.generation) + 1,
        )
        child.hunger = 0.8
        child.thirst = 0.8
        self.reproduction_urge = 0.0
        partner.reproduction_urge = 0.0
        self.reproduction_cooldown = 200
        partner.reproduction_cooldown = 200
        return child

    # ------------------------------------------------------------------
    # Death
    # ------------------------------------------------------------------

    def _check_death(self):
        if self.hunger <= 0 or self.thirst <= 0 or self.age > 8000:
            self.alive = False

    # ------------------------------------------------------------------
    # Serialization
    # ------------------------------------------------------------------

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "x": round(self.x, 1),
            "y": round(self.y, 1),
            "hunger": round(self.hunger, 2),
            "thirst": round(self.thirst, 2),
            "energy": round(self.energy, 2),
            "state": self.state.value,
            "age": self.age,
            "generation": self.generation,
            "speed": round(self.traits.speed, 2),
            "vision": round(self.traits.vision_range, 1),
        }
