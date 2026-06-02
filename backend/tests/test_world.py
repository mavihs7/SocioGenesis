import pytest

from simulation.types import DisasterType, ResourceType, SocialRule
from simulation.world import MAX_POPULATION, World


class TestWorldInit:
    def test_correct_agent_count(self):
        w = World(SocialRule.CAPITALISM, initial_agents=15, initial_resources=20)
        assert len(w.agents) == 15

    def test_correct_resource_count(self):
        w = World(SocialRule.CAPITALISM, initial_agents=5, initial_resources=20)
        assert len(w.resources) == 20

    def test_roughly_even_resource_split(self):
        w = World(SocialRule.CAPITALISM, initial_agents=5, initial_resources=20)
        food = sum(1 for r in w.resources if r.type == ResourceType.FOOD)
        water = sum(1 for r in w.resources if r.type == ResourceType.WATER)
        assert food > 0 and water > 0


class TestWorldStep:
    def test_tick_advances(self, small_world):
        small_world.step()
        assert small_world.tick_count == 1

    def test_multiple_steps(self, small_world):
        for _ in range(50):
            small_world.step()
        assert small_world.tick_count == 50

    def test_population_never_exceeds_cap(self, small_world):
        for _ in range(200):
            small_world.step()
        assert len(small_world.agents) <= MAX_POPULATION

    def test_history_recorded_every_10_ticks(self, small_world):
        for _ in range(30):
            small_world.step()
        assert len(small_world.population_history) == 3


class TestDisasters:
    def test_famine_reduces_food(self, small_world):
        food_before = sum(1 for r in small_world.resources if r.type == ResourceType.FOOD)
        small_world.trigger_disaster(DisasterType.FAMINE)
        food_after = sum(1 for r in small_world.resources if r.type == ResourceType.FOOD)
        assert food_after <= food_before

    def test_drought_reduces_water(self, small_world):
        water_before = sum(1 for r in small_world.resources if r.type == ResourceType.WATER)
        small_world.trigger_disaster(DisasterType.DROUGHT)
        water_after = sum(1 for r in small_world.resources if r.type == ResourceType.WATER)
        assert water_after <= water_before

    def test_disaster_sets_active_flag(self, small_world):
        small_world.trigger_disaster(DisasterType.FAMINE)
        assert small_world.active_disaster == DisasterType.FAMINE

    def test_disaster_expires_after_countdown(self, small_world):
        small_world.trigger_disaster(DisasterType.FAMINE)
        small_world.disaster_ticks_remaining = 1
        small_world.step()
        assert small_world.active_disaster is None

    def test_wildfire_kills_some_agents(self):
        # Large population so wildfire almost certainly hits someone
        w = World(SocialRule.CAPITALISM, initial_agents=100, initial_resources=30)
        alive_before = len(w.agents)
        w.trigger_disaster(DisasterType.WILDFIRE)
        alive_after = len([a for a in w.agents if a.alive])
        assert alive_after < alive_before

    def test_flood_kills_some_agents(self):
        w = World(SocialRule.CAPITALISM, initial_agents=100, initial_resources=30)
        alive_before = len(w.agents)
        w.trigger_disaster(DisasterType.FLOOD)
        alive_after = len([a for a in w.agents if a.alive])
        assert alive_after < alive_before


class TestSocialRules:
    def test_socialism_world_has_correct_rule(self, socialism_world):
        assert socialism_world.social_rule == SocialRule.SOCIALISM

    def test_capitalism_world_has_correct_rule(self, small_world):
        assert small_world.social_rule == SocialRule.CAPITALISM

    def test_child_inherits_social_rule(self, small_world):
        for _ in range(500):
            small_world.step()
        for agent in small_world.agents:
            assert agent.social_rule == SocialRule.CAPITALISM
