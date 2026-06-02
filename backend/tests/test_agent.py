from simulation.agent import Agent, AgentTraits, _blend_traits
from simulation.types import AgentState, SocialRule


def make_agent(**kwargs) -> Agent:
    return Agent(x=100.0, y=100.0, social_rule=SocialRule.CAPITALISM, **kwargs)


class TestAgentCreation:
    def test_starts_alive(self):
        assert make_agent().alive

    def test_initial_needs_in_range(self):
        a = make_agent()
        assert 0.6 <= a.hunger <= 1.0
        assert 0.6 <= a.thirst <= 1.0
        assert 0.7 <= a.energy <= 1.0

    def test_default_state_is_wandering(self):
        assert make_agent().state == AgentState.WANDERING

    def test_generation_defaults_to_zero(self):
        assert make_agent().generation == 0


class TestAgentDecay:
    def test_hunger_decreases_each_tick(self):
        a = make_agent()
        a.hunger = 1.0
        before = a.hunger
        a._decay_needs()
        assert a.hunger < before

    def test_thirst_decreases_each_tick(self):
        a = make_agent()
        a.thirst = 1.0
        before = a.thirst
        a._decay_needs()
        assert a.thirst < before

    def test_energy_recovers_when_resting(self):
        a = make_agent()
        a.state = AgentState.RESTING
        a.energy = 0.5
        a._decay_needs()
        assert a.energy > 0.5

    def test_reproduction_cooldown_counts_down(self):
        a = make_agent()
        a.reproduction_cooldown = 5
        a._decay_needs()
        assert a.reproduction_cooldown == 4


class TestAgentDeath:
    def test_dies_of_starvation(self):
        a = make_agent()
        a.hunger = 0.0
        a._check_death()
        assert not a.alive

    def test_dies_of_dehydration(self):
        a = make_agent()
        a.thirst = 0.0
        a._check_death()
        assert not a.alive

    def test_dies_of_old_age(self):
        a = make_agent()
        a.age = 8001
        a._check_death()
        assert not a.alive

    def test_healthy_agent_survives(self):
        a = make_agent()
        a.hunger = 0.8
        a.thirst = 0.8
        a._check_death()
        assert a.alive


class TestAgentReproduction:
    def _ready_pair(self):
        a = make_agent()
        b = make_agent()
        a.reproduction_urge = 1.0
        b.reproduction_urge = 1.0
        return a, b

    def test_produces_child(self):
        a, b = self._ready_pair()
        child = a.reproduce_with(b)
        assert child is not None

    def test_child_generation_increments(self):
        a, b = self._ready_pair()
        child = a.reproduce_with(b)
        assert child.generation == 1

    def test_parents_enter_cooldown(self):
        a, b = self._ready_pair()
        a.reproduce_with(b)
        assert a.reproduction_cooldown == 200
        assert b.reproduction_cooldown == 200

    def test_parents_reset_urge(self):
        a, b = self._ready_pair()
        a.reproduce_with(b)
        assert a.reproduction_urge == 0.0
        assert b.reproduction_urge == 0.0

    def test_blocked_by_cooldown(self):
        a, b = self._ready_pair()
        a.reproduction_cooldown = 10
        assert a.reproduce_with(b) is None

    def test_child_traits_in_valid_range(self):
        a, b = self._ready_pair()
        child = a.reproduce_with(b)
        assert 0.5 <= child.traits.speed <= 3.5
        assert 30.0 <= child.traits.vision_range <= 200.0


class TestTraitMutation:
    def test_blend_stays_in_bounds_after_many_runs(self):
        ta = AgentTraits(speed=1.0, vision_range=100.0)
        tb = AgentTraits(speed=1.0, vision_range=100.0)
        for _ in range(100):
            result = _blend_traits(ta, tb)
            assert 0.5 <= result.speed <= 3.5
            assert 30.0 <= result.vision_range <= 200.0
            assert 0.0 <= result.aggression <= 1.0
