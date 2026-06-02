import uuid
from dataclasses import dataclass, field

from .types import ResourceType


@dataclass
class Resource:
    x: float
    y: float
    type: ResourceType
    amount: float = 100.0
    max_amount: float = 100.0
    replenish_rate: float = 0.5
    id: str = field(default_factory=lambda: str(uuid.uuid4())[:8])

    @property
    def depleted(self) -> bool:
        return self.amount <= 0

    def replenish(self):
        self.amount = min(self.max_amount, self.amount + self.replenish_rate)

    def consume(self, amount: float) -> float:
        consumed = min(self.amount, amount)
        self.amount -= consumed
        return consumed

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "x": round(self.x, 1),
            "y": round(self.y, 1),
            "type": self.type.value,
            "amount": round(self.amount, 1),
            "max_amount": self.max_amount,
        }
