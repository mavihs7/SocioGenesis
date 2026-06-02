import pytest

from simulation.types import SocialRule
from simulation.world import World


@pytest.fixture
def small_world():
    return World(SocialRule.CAPITALISM, initial_agents=10, initial_resources=20)


@pytest.fixture
def socialism_world():
    return World(SocialRule.SOCIALISM, initial_agents=10, initial_resources=20)
