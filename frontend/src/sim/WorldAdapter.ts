// Adapts backend WebSocket payloads into the format the Renderer expects.
// Also manages client-side transient effects (death flashes, disaster overlays)
// that are decayed every rAF frame independent of server tick rate.

import type {
  WorldPayload,
  RendererWorld,
  RendererAgent,
  FlashZone,
  DeathFlash,
  DisasterType,
} from '../types';

const STATE_MAP: Record<string, string> = {
  seeking_food:  'food',
  seeking_water: 'water',
  seeking_mate:  'mate',
  resting:       'rest',
  wandering:     'wander',
};

export class WorldAdapter {
  readonly world: RendererWorld = {
    agents:       [],
    foods:        [],
    waters:       [],
    flashZones:   [],
    deathFlashes: [],
  };

  private prevPositions = new Map<string, { x: number; y: number }>();
  private prevDisaster: DisasterType | null = null;

  update(data: WorldPayload): void {
    // Detect agents that disappeared since the last snapshot → death flashes
    const currIds = new Set(data.agents.map(a => a.id));
    for (const [id, pos] of this.prevPositions) {
      if (!currIds.has(id)) {
        this.world.deathFlashes.push({ x: pos.x, y: pos.y, t: 1, color: '#e74c3c' });
      }
    }

    // Adapt agents: normalize backend 0-1 needs → 0-100 display values
    this.world.agents = data.agents.map((a): RendererAgent => ({
      id: a.id,
      x: a.x,
      y: a.y,
      energy:    a.hunger * 100,
      hydration: a.thirst  * 100,
      state:     (STATE_MAP[a.state] ?? 'wander') as RendererAgent['state'],
      age:       a.age,
      generation: a.generation,
      critical:  a.hunger < 0.18 || a.thirst < 0.18,
      traits: { speed: a.speed, vision: a.vision },
    }));

    // Track positions for next diff
    this.prevPositions.clear();
    for (const a of data.agents) {
      this.prevPositions.set(a.id, { x: a.x, y: a.y });
    }

    // Split resources by type
    this.world.foods  = data.resources
      .filter(r => r.type === 'food')
      .map(r => ({ x: r.x, y: r.y, amount: r.amount, max: r.max_amount }));
    this.world.waters = data.resources
      .filter(r => r.type === 'water')
      .map(r => ({ x: r.x, y: r.y, amount: r.amount, max: r.max_amount }));

    // Trigger disaster overlay when a new disaster starts (the backend sends zone coords)
    if (data.active_disaster && data.active_disaster !== this.prevDisaster && data.disaster_zone) {
      const zone = data.disaster_zone;
      const flash: FlashZone = { kind: zone.kind, t: 1 };
      if (zone.kind === 'fire') {
        flash.cx = zone.cx; flash.cy = zone.cy; flash.r = zone.r;
      } else {
        flash.y0 = zone.y0; flash.y1 = zone.y1;
      }
      this.world.flashZones.push(flash);
    }
    this.prevDisaster = data.active_disaster;
  }

  // Called every rAF frame so overlays fade smoothly at display frame rate
  decayOverlays(dt: number): void {
    for (let i = this.world.flashZones.length - 1; i >= 0; i--) {
      (this.world.flashZones[i] as FlashZone).t -= dt * 0.5;
      if ((this.world.flashZones[i] as FlashZone).t <= 0) this.world.flashZones.splice(i, 1);
    }
    for (let i = this.world.deathFlashes.length - 1; i >= 0; i--) {
      (this.world.deathFlashes[i] as DeathFlash).t -= dt * 2;
      if ((this.world.deathFlashes[i] as DeathFlash).t <= 0) this.world.deathFlashes.splice(i, 1);
    }
  }

  reset(): void {
    this.world.agents       = [];
    this.world.foods        = [];
    this.world.waters       = [];
    this.world.flashZones   = [];
    this.world.deathFlashes = [];
    this.prevPositions.clear();
    this.prevDisaster = null;
  }
}
