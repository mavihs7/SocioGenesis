// ---------------------------------------------------------------------------
// Backend WebSocket payload types
// ---------------------------------------------------------------------------

export type AgentState =
  | 'seeking_food'
  | 'seeking_water'
  | 'seeking_mate'
  | 'resting'
  | 'wandering';

export interface BackendAgent {
  id: string;
  x: number;
  y: number;
  hunger: number;   // 0–1 (1 = full)
  thirst: number;   // 0–1 (1 = hydrated)
  energy: number;   // 0–1 (1 = rested)
  state: AgentState;
  age: number;      // simulation ticks
  generation: number;
  speed: number;
  vision: number;
}

export interface BackendResource {
  id: string;
  x: number;
  y: number;
  type: 'food' | 'water';
  amount: number;
  max_amount: number;
}

export type DisasterType = 'famine' | 'drought' | 'wildfire' | 'flood';

export interface DisasterZone {
  kind: 'fire' | 'flood';
  // fire
  cx?: number;
  cy?: number;
  r?: number;
  // flood
  y0?: number;
  y1?: number;
}

export interface WorldPayload {
  social_rule: 'capitalism' | 'socialism';
  tick: number;
  agents: BackendAgent[];
  resources: BackendResource[];
  population: number;
  population_history: number[];
  avg_generation: number;
  births: number;
  deaths: number;
  active_disaster: DisasterType | null;
  disaster_ticks_remaining: number;
  disaster_zone: DisasterZone | null;
}

export interface SimMessage {
  type: 'tick';
  speed: number;
  paused: boolean;
  worlds: {
    capitalism: WorldPayload;
    socialism: WorldPayload;
  };
}

export type WorldSide = 'cap' | 'soc';

// ---------------------------------------------------------------------------
// Renderer-layer types (what Renderer.ts and WorldAdapter.ts share)
// ---------------------------------------------------------------------------

export type RendererState = 'food' | 'water' | 'mate' | 'rest' | 'wander';

export interface RendererAgent {
  id: string;
  x: number;
  y: number;
  energy: number;     // 0–100
  hydration: number;  // 0–100
  state: RendererState;
  age: number;        // approximate seconds
  generation: number;
  critical: boolean;
  traits: { speed: number; vision: number };
}

export interface RendererResource {
  x: number;
  y: number;
  amount: number;
  max: number;
}

export interface FlashZone {
  kind: 'fire' | 'flood';
  cx?: number; cy?: number; r?: number;
  y0?: number; y1?: number;
  t: number;  // 0–1, fades toward 0
}

export interface DeathFlash {
  x: number;
  y: number;
  t: number;
  color: string;
}

export interface RendererWorld {
  agents: RendererAgent[];
  foods: RendererResource[];
  waters: RendererResource[];
  flashZones: FlashZone[];
  deathFlashes: DeathFlash[];
}

export interface RenderOpts {
  bgStyle: 'flat' | 'grid' | 'noise' | 'terrain';
  neon: number;
  agentSize: number;
  accent: string;
  time: number;
  highlightId?: string | null;
}

// ---------------------------------------------------------------------------
// UI state types
// ---------------------------------------------------------------------------

export interface Stats {
  pop: number;
  gen: number;
  births: number;
  deaths: number;
  history: number[];
  disaster: DisasterType | null;
}

export interface InspectorData {
  id: string;
  state: RendererState;
  energy: number;
  hydration: number;
  generation: number;
  age: number;
  speed: number;
  vision: number;
  color: string;
  // floating position (viewport coords); absent when pinned
  sx?: number;
  sy?: number;
}
