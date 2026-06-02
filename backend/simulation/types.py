from enum import Enum


class SocialRule(str, Enum):
    CAPITALISM = "capitalism"
    SOCIALISM = "socialism"


class ResourceType(str, Enum):
    FOOD = "food"
    WATER = "water"


class AgentState(str, Enum):
    SEEKING_FOOD = "seeking_food"
    SEEKING_WATER = "seeking_water"
    SEEKING_MATE = "seeking_mate"
    RESTING = "resting"
    WANDERING = "wandering"


class DisasterType(str, Enum):
    FAMINE = "famine"
    DROUGHT = "drought"
    WILDFIRE = "wildfire"
    FLOOD = "flood"
