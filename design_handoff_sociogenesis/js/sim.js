// SocioGenesis — simulation engine (plain JS, framework-agnostic)
// A "convincing visual approximation": agents move with purpose, consume
// resources, mate, age and die. Capitalism vs Socialism differ in how
// resources are consumed, producing visibly different population dynamics.

(function () {
  const W = 800;
  const H = 500;

  const STATES = {
    FOOD: 'food',
    WATER: 'water',
    MATE: 'mate',
    REST: 'rest',
    WANDER: 'wander',
  };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  let AGENT_ID = 1;

  function makeAgent(opts) {
    const speed = opts.speed != null ? opts.speed : rand(28, 46);
    const vision = opts.vision != null ? opts.vision : rand(70, 150);
    const a = rand(0, Math.PI * 2);
    return {
      id: AGENT_ID++,
      x: opts.x, y: opts.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      energy: opts.energy != null ? opts.energy : rand(75, 100),
      hydration: opts.hydration != null ? opts.hydration : rand(75, 100),
      age: opts.age || 0,
      maxAge: rand(90, 150),           // sim-seconds lifespan
      generation: opts.generation || 1,
      state: STATES.WANDER,
      traits: { speed, vision },
      mateCd: rand(6, 14),             // time before first able to mate
      wanderAng: a,
      critical: false,
      born: performance.now(),
    };
  }

  function makeResource(type, opts) {
    const max = opts.max != null ? opts.max : rand(80, 150);
    return {
      type, // 'food' | 'water'
      x: opts.x, y: opts.y,
      amount: opts.amount != null ? opts.amount : max,
      max,
    };
  }

  class World {
    constructor(mode, cfg) {
      this.mode = mode; // 'capitalism' | 'socialism'
      this.cfg = Object.assign({ startPop: 80, foodCount: 14, waterCount: 10 }, cfg || {});
      this.W = W; this.H = H;
      this.reset();
    }

    reset() {
      this.time = 0;
      this.agents = [];
      this.foods = [];
      this.waters = [];
      this.popHistory = [];      // last N population samples
      this.histTimer = 0;
      this.generationsSum = 0;   // for avg generation
      this.births = 0;
      this.deaths = 0;
      this.peakPop = 0;
      this.activeDisaster = null; // { type, label, until }
      this.suppressFood = 0;
      this.suppressWater = 0;
      this.flashZones = [];      // transient disaster overlays
      this.deathFlashes = [];    // small fade markers where agents died

      const c = this.cfg;
      for (let i = 0; i < c.foodCount; i++) this.foods.push(makeResource('food', { x: rand(40, W - 40), y: rand(40, H - 40) }));
      for (let i = 0; i < c.waterCount; i++) this.waters.push(makeResource('water', { x: rand(40, W - 40), y: rand(40, H - 40) }));
      for (let i = 0; i < c.startPop; i++) {
        this.agents.push(makeAgent({ x: rand(30, W - 30), y: rand(30, H - 30), generation: 1, age: rand(0, 20) }));
      }
      // seed history with current pop
      for (let i = 0; i < 100; i++) this.popHistory.push(c.startPop);
    }

    setStartPop(n) { this.cfg.startPop = n; }

    get population() { return this.agents.length; }
    get avgGeneration() {
      if (!this.agents.length) return 0;
      let s = 0; for (const a of this.agents) s += a.generation;
      return s / this.agents.length;
    }

    triggerDisaster(type) {
      const now = this.time;
      if (type === 'famine') {
        for (const f of this.foods) f.amount = f.amount * 0.05;
        this.suppressFood = 15;
        this.activeDisaster = { type, label: 'FAMINE', until: now + 15 };
      } else if (type === 'drought') {
        for (const w of this.waters) w.amount = w.amount * 0.05;
        this.suppressWater = 15;
        this.activeDisaster = { type, label: 'DROUGHT', until: now + 15 };
      } else if (type === 'wildfire') {
        const cx = rand(120, W - 120), cy = rand(100, H - 100), r = rand(110, 160);
        const survivors = [];
        for (const a of this.agents) {
          if (dist2(a.x, a.y, cx, cy) < r * r) this.deathFlashes.push({ x: a.x, y: a.y, t: 1, color: '#ff7b3d' });
          else survivors.push(a);
        }
        this.agents = survivors;
        for (const f of this.foods) if (dist2(f.x, f.y, cx, cy) < r * r) f.amount = 0;
        this.flashZones.push({ kind: 'fire', cx, cy, r, t: 1 });
        this.activeDisaster = { type, label: 'WILDFIRE', until: now + 3 };
      } else if (type === 'flood') {
        const y0 = rand(60, H - 200), y1 = y0 + rand(110, 170);
        const survivors = [];
        for (const a of this.agents) {
          if (a.y > y0 && a.y < y1) this.deathFlashes.push({ x: a.x, y: a.y, t: 1, color: '#4cc9f0' });
          else survivors.push(a);
        }
        this.agents = survivors;
        this.flashZones.push({ kind: 'flood', y0, y1, t: 1 });
        this.activeDisaster = { type, label: 'FLOOD', until: now + 3 };
      }
    }

    nearestResource(list, x, y, vision, requireAmount) {
      let best = null, bestD = vision * vision;
      for (const r of list) {
        if (requireAmount && r.amount < 4) continue;
        const d = dist2(x, y, r.x, r.y);
        if (d < bestD) { bestD = d; best = r; }
      }
      // fall back to nearest regardless of vision if starving
      if (!best) {
        let bd = Infinity;
        for (const r of list) {
          if (requireAmount && r.amount < 4) continue;
          const d = dist2(x, y, r.x, r.y);
          if (d < bd) { bd = d; best = r; }
        }
      }
      return best;
    }

    step(dt) {
      const cap = this.mode === 'capitalism';
      this.time += dt;

      // ---- resource regrowth ----
      this.suppressFood = Math.max(0, this.suppressFood - dt);
      this.suppressWater = Math.max(0, this.suppressWater - dt);
      const foodGrow = (cap ? 14 : 17) * dt;   // socialism regrows a touch faster (steadier)
      const waterGrow = (cap ? 14 : 17) * dt;
      if (this.suppressFood <= 0) for (const f of this.foods) f.amount = Math.min(f.max, f.amount + foodGrow);
      if (this.suppressWater <= 0) for (const w of this.waters) w.amount = Math.min(w.max, w.amount + waterGrow);

      // occasionally relocate a depleted resource (keeps world fresh)
      if (Math.random() < dt * 0.25) {
        const pool = Math.random() < 0.5 ? this.foods : this.waters;
        const r = pool[(Math.random() * pool.length) | 0];
        if (r && r.amount < 6) { r.x = rand(40, W - 40); r.y = rand(40, H - 40); r.amount = r.max * 0.4; }
      }

      // ---- agents ----
      const popCap = 125;
      const newborns = [];
      const drainRate = cap ? 1.25 : 1.05;        // metabolic drain (capitalism a bit hungrier)
      const eatRate = cap ? 48 : 34;            // capitalism: greedy big bites; socialism: modest sips
      const energyMax = cap ? 120 : 100;        // capitalism can hoard surplus

      for (let i = this.agents.length - 1; i >= 0; i--) {
        const a = this.agents[i];
        a.age += dt;
        a.mateCd = Math.max(0, a.mateCd - dt);
        a.energy -= drainRate * dt;
        a.hydration -= drainRate * dt;

        // death: starvation, dehydration, old age
        if (a.energy <= 0 || a.hydration <= 0 || a.age > a.maxAge) {
          this.deathFlashes.push({ x: a.x, y: a.y, t: 1, color: a.age > a.maxAge ? '#8b949e' : '#e74c3c' });
          this.agents.splice(i, 1);
          this.deaths++;
          continue;
        }

        a.critical = a.energy < 18 || a.hydration < 18;

        // decide intent
        let target = null;
        const needFood = a.energy < 60;
        const needWater = a.hydration < 60;
        if (needFood || needWater) {
          // pursue the more urgent need
          if (a.energy <= a.hydration && needFood || (needFood && !needWater)) {
            a.state = STATES.FOOD;
            target = this.nearestResource(this.foods, a.x, a.y, a.traits.vision, true);
          } else {
            a.state = STATES.WATER;
            target = this.nearestResource(this.waters, a.x, a.y, a.traits.vision, true);
          }
        } else if (a.age > 10 && a.mateCd <= 0 && a.energy > 58 && a.hydration > 58 && this.agents.length < popCap) {
          a.state = STATES.MATE;
          // find nearest eligible mate
          let best = null, bd = 130 * 130;
          for (const b of this.agents) {
            if (b === a || b.mateCd > 0 || b.age <= 10 || b.energy <= 55 || b.hydration <= 55) continue;
            const d = dist2(a.x, a.y, b.x, b.y);
            if (d < bd) { bd = d; best = b; }
          }
          target = best;
        } else {
          a.state = (a.energy > 80 && a.hydration > 80) ? STATES.REST : STATES.WANDER;
        }

        // steering
        const sp = a.traits.speed * (a.state === STATES.REST ? 0.35 : 1);
        if (target) {
          const dx = target.x - a.x, dy = target.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const desiredX = (dx / len) * sp, desiredY = (dy / len) * sp;
          a.vx += (desiredX - a.vx) * Math.min(1, dt * 6);
          a.vy += (desiredY - a.vy) * Math.min(1, dt * 6);

          // interact when close
          if (a.state === STATES.FOOD && len < 17 && target.amount > 0) {
            const bite = Math.min(target.amount, eatRate * dt);
            target.amount -= bite;
            a.energy = Math.min(energyMax, a.energy + bite * (cap ? 1.0 : 1.15));
          } else if (a.state === STATES.WATER && len < 17 && target.amount > 0) {
            const sip = Math.min(target.amount, eatRate * dt);
            target.amount -= sip;
            a.hydration = Math.min(energyMax, a.hydration + sip * (cap ? 1.0 : 1.15));
          } else if (a.state === STATES.MATE && len < 16 && this.agents.length + newborns.length < popCap) {
            // reproduce
            a.mateCd = rand(7, 13); target.mateCd = rand(7, 13);
            a.energy -= 16; target.energy -= 16;
            const gen = Math.max(a.generation, target.generation) + 1;
            // inherit traits with mutation
            const speed = clamp((a.traits.speed + target.traits.speed) / 2 + rand(-4, 4), 18, 60);
            const vision = clamp((a.traits.vision + target.traits.vision) / 2 + rand(-12, 12), 50, 190);
            newborns.push(makeAgent({
              x: (a.x + target.x) / 2 + rand(-6, 6), y: (a.y + target.y) / 2 + rand(-6, 6),
              generation: gen, energy: 60, hydration: 60, speed, vision, age: 0,
            }));
          }
        } else {
          // wander: gentle heading drift
          a.wanderAng += rand(-1, 1) * dt * 2.2;
          a.vx += (Math.cos(a.wanderAng) * sp - a.vx) * Math.min(1, dt * 2);
          a.vy += (Math.sin(a.wanderAng) * sp - a.vy) * Math.min(1, dt * 2);
        }

        // integrate
        a.x += a.vx * dt;
        a.y += a.vy * dt;

        // bounce off edges
        if (a.x < 6) { a.x = 6; a.vx = Math.abs(a.vx); a.wanderAng = rand(-1, 1); }
        if (a.x > W - 6) { a.x = W - 6; a.vx = -Math.abs(a.vx); a.wanderAng = Math.PI + rand(-1, 1); }
        if (a.y < 6) { a.y = 6; a.vy = Math.abs(a.vy); a.wanderAng = rand(0, Math.PI); }
        if (a.y > H - 6) { a.y = H - 6; a.vy = -Math.abs(a.vy); a.wanderAng = -rand(0, Math.PI); }
      }

      for (const n of newborns) { this.agents.push(n); this.births++; }
      this.peakPop = Math.max(this.peakPop, this.agents.length);

      // ---- decay disaster overlays ----
      for (let i = this.flashZones.length - 1; i >= 0; i--) {
        this.flashZones[i].t -= dt * (this.flashZones[i].kind === 'fire' ? 0.5 : 0.5);
        if (this.flashZones[i].t <= 0) this.flashZones.splice(i, 1);
      }
      for (let i = this.deathFlashes.length - 1; i >= 0; i--) {
        this.deathFlashes[i].t -= dt * 2;
        if (this.deathFlashes[i].t <= 0) this.deathFlashes.splice(i, 1);
      }
      if (this.activeDisaster && this.time > this.activeDisaster.until) this.activeDisaster = null;

      // ---- population history sampling ----
      this.histTimer += dt;
      if (this.histTimer >= 0.5) {
        this.histTimer = 0;
        this.popHistory.push(this.agents.length);
        if (this.popHistory.length > 100) this.popHistory.shift();
      }

      // ---- extinction safeguard: reseed a couple if everyone dies ----
      if (this.agents.length === 0) {
        for (let i = 0; i < 6; i++) this.agents.push(makeAgent({ x: rand(30, W - 30), y: rand(30, H - 30), generation: 1 }));
      }
    }
  }

  window.SocioSim = { World, STATES, WORLD_W: W, WORLD_H: H };
})();
