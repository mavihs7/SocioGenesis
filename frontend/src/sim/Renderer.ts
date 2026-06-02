// Canvas renderer — TypeScript port of the design handoff's render.js.
// Draws a RendererWorld onto a 2D canvas context using world-unit coordinates (800×500).

import type { RendererWorld, RenderOpts } from '../types';

export const WORLD_W = 800;
export const WORLD_H = 500;

export const AGENT_COLORS: Record<string, string> = {
  food:  '#FF8C42',
  water: '#4CC9F0',
  mate:  '#F72585',
  rest:  '#7B8B6F',
  wander:'#C8B8DB',
};

// Module-level noise tile shared across all Renderer instances
let sharedNoiseTile: HTMLCanvasElement | null = null;

function getNoiseTile(): HTMLCanvasElement {
  if (sharedNoiseTile) return sharedNoiseTile;
  const s = 140;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const cx = c.getContext('2d')!;
  const img = cx.createImageData(s, s);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 26) | 0;
    img.data[i] = v; img.data[i + 1] = v + 4; img.data[i + 2] = v + 10; img.data[i + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  sharedNoiseTile = c;
  return c;
}

interface Blob { x: number; y: number; r: number; }

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  cssW = 0;
  cssH = 0;
  private noisePat: CanvasPattern | null = null;
  private blobs: Blob[] | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    this.cssW = rect.width;
    this.cssH = rect.height;
    this.canvas.width  = Math.round(rect.width  * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.noisePat = null; // invalidate pattern after backing store resize
  }

  private setup(): void {
    const sx = (this.cssW * this.dpr) / WORLD_W;
    const sy = (this.cssH * this.dpr) / WORLD_H;
    this.ctx.setTransform(sx, 0, 0, sy, 0, 0);
  }

  private drawBackground(opts: RenderOpts): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    if (opts.bgStyle === 'noise' || opts.bgStyle === 'terrain') {
      if (!this.noisePat) {
        const tile = getNoiseTile();
        this.noisePat = ctx.createPattern(tile, 'repeat');
      }
      if (this.noisePat) {
        ctx.save();
        ctx.globalAlpha = opts.bgStyle === 'terrain' ? 0.5 : 0.35;
        ctx.fillStyle = this.noisePat;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.restore();
      }
    }

    if (opts.bgStyle === 'terrain') {
      if (!this.blobs) {
        this.blobs = Array.from({ length: 5 }, () => ({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          r: 90 + Math.random() * 120,
        }));
      }
      ctx.save();
      ctx.globalAlpha = 0.10;
      for (const b of this.blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, opts.accent);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    if (opts.bgStyle === 'grid' || opts.bgStyle === 'terrain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(120,140,170,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 40; x < WORLD_W; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); }
      for (let y = 40; y < WORLD_H; y += 40) { ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); }
      ctx.stroke();
      ctx.restore();
    }
  }

  draw(world: RendererWorld, opts: RenderOpts): void {
    if (!this.cssW) this.resize();
    if (!this.cssW) return;
    const ctx = this.ctx;
    const { neon, agentSize, time } = opts;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.setup();
    this.drawBackground(opts);

    // Disaster zone overlays
    for (const z of world.flashZones) {
      ctx.save();
      if (z.kind === 'fire' && z.cx !== undefined) {
        const g = ctx.createRadialGradient(z.cx, z.cy!, 0, z.cx, z.cy!, z.r!);
        g.addColorStop(0,   `rgba(255,90,40,${0.42 * z.t})`);
        g.addColorStop(0.7, `rgba(231,76,60,${0.22 * z.t})`);
        g.addColorStop(1,   'rgba(231,76,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(z.cx, z.cy!, z.r!, 0, Math.PI * 2); ctx.fill();
      } else if (z.kind === 'flood' && z.y0 !== undefined) {
        ctx.fillStyle = `rgba(52,152,219,${0.3 * z.t})`;
        ctx.fillRect(0, z.y0, WORLD_W, z.y1! - z.y0);
        ctx.strokeStyle = `rgba(76,201,240,${0.5 * z.t})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, z.y0);  ctx.lineTo(WORLD_W, z.y0);
        ctx.moveTo(0, z.y1!); ctx.lineTo(WORLD_W, z.y1!);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Resources
    ctx.save();
    for (const f of world.foods) {
      const r = 4 + (f.amount / f.max) * 8;
      drawResource(ctx, f.x, f.y, r, '#2ecc71', neon, f.amount / f.max);
    }
    for (const w of world.waters) {
      const r = 4 + (w.amount / w.max) * 8;
      drawResource(ctx, w.x, w.y, r, '#3aa0e0', neon, w.amount / w.max);
    }
    ctx.restore();

    // Death flashes
    for (const d of world.deathFlashes) {
      ctx.save();
      ctx.globalAlpha = d.t * 0.8;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(d.x, d.y, (1 - d.t) * 10 + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Agents
    for (const a of world.agents) {
      const col = AGENT_COLORS[a.state] ?? '#C8B8DB';

      // Critical pulsing ring
      if (a.critical) {
        const idHash = a.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
        const pulse = 0.5 + 0.5 * Math.sin(time * 6 + idHash);
        const ringCol = a.energy < a.hydration ? '#e74c3c' : '#4cc9f0';
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.45 * pulse;
        ctx.strokeStyle = ringCol;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(a.x, a.y, agentSize + 2.5 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      if (neon > 0.02) {
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 4 + neon * 9;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(a.x, a.y, agentSize, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(a.x, a.y, agentSize, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Highlight inspected agent
    if (opts.highlightId != null) {
      const a = world.agents.find(g => g.id === opts.highlightId);
      if (a) {
        ctx.save();
        ctx.strokeStyle = '#e6edf3';
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(a.x, a.y, agentSize + 6, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(a.x - agentSize - 11, a.y); ctx.lineTo(a.x - agentSize - 4, a.y);
        ctx.moveTo(a.x + agentSize + 4, a.y);  ctx.lineTo(a.x + agentSize + 11, a.y);
        ctx.moveTo(a.x, a.y - agentSize - 11); ctx.lineTo(a.x, a.y - agentSize - 4);
        ctx.moveTo(a.x, a.y + agentSize + 4);  ctx.lineTo(a.x, a.y + agentSize + 11);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Convert viewport-space cursor position to world coordinates
  toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width)  * WORLD_W,
      y: ((clientY - rect.top)  / rect.height) * WORLD_H,
    };
  }

  // Return the closest agent within `radius` world units, or null
  pickAgent(world: RendererWorld, wx: number, wy: number, radius = 16) {
    let best = null;
    let bestD = radius * radius;
    for (const a of world.agents) {
      const dx = a.x - wx, dy = a.y - wy;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = a; }
    }
    return best;
  }
}

function drawResource(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, r: number,
  color: string, neon: number, fullness: number,
): void {
  ctx.save();
  if (neon > 0.02) { ctx.shadowColor = color; ctx.shadowBlur = 6 + neon * 10; }
  ctx.globalAlpha = 0.18 + fullness * 0.22;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // solid core
  ctx.save();
  ctx.globalAlpha = 0.55 + fullness * 0.4;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, r * 0.45), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
