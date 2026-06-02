// SocioGenesis — canvas renderer. Draws a World onto a 2D context.
// World coordinate space is 800x500; we map it onto the backing store.

(function () {
  const { WORLD_W, WORLD_H, STATES } = window.SocioSim;

  const AGENT_COLORS = {
    [STATES.FOOD]: '#FF8C42',
    [STATES.WATER]: '#4CC9F0',
    [STATES.MATE]: '#F72585',
    [STATES.REST]: '#7B8B6F',
    [STATES.WANDER]: '#C8B8DB',
  };

  // build a reusable noise tile
  let noiseTile = null;
  function getNoiseTile() {
    if (noiseTile) return noiseTile;
    const s = 140;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const cx = c.getContext('2d');
    const img = cx.createImageData(s, s);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (Math.random() * 26) | 0;
      img.data[i] = v; img.data[i + 1] = v + 4; img.data[i + 2] = v + 10; img.data[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    noiseTile = c;
    return c;
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cssW = 0; this.cssH = 0;
      this._noisePat = null;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      this.cssW = rect.width;
      this.cssH = rect.height;
      this.canvas.width = Math.round(rect.width * this.dpr);
      this.canvas.height = Math.round(rect.height * this.dpr);
    }

    // map world coords -> device px; returns scale factors
    _setup() {
      const ctx = this.ctx;
      const sx = (this.cssW * this.dpr) / WORLD_W;
      const sy = (this.cssH * this.dpr) / WORLD_H;
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      return Math.min(sx, sy);
    }

    drawBackground(opts) {
      const ctx = this.ctx;
      ctx.fillStyle = '#0d1117';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      if (opts.bgStyle === 'noise' || opts.bgStyle === 'terrain') {
        if (!this._noisePat) this._noisePat = ctx.createPattern(getNoiseTile(), 'repeat');
        ctx.save();
        ctx.globalAlpha = opts.bgStyle === 'terrain' ? 0.5 : 0.35;
        ctx.fillStyle = this._noisePat;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        ctx.restore();
      }
      if (opts.bgStyle === 'terrain') {
        // soft elevation blobs tinted with the world accent
        ctx.save();
        ctx.globalAlpha = 0.10;
        const a = opts.accent;
        const blobs = opts._blobs || (opts._blobs = makeBlobs());
        for (const b of blobs) {
          const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
          g.addColorStop(0, a);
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
        const step = 40;
        ctx.beginPath();
        for (let x = step; x < WORLD_W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); }
        for (let y = step; y < WORLD_H; y += step) { ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); }
        ctx.stroke();
        ctx.restore();
      }
    }

    draw(world, opts) {
      if (!this.cssW) this.resize();
      if (!this.cssW) return;
      const ctx = this.ctx;
      const neon = opts.neon != null ? opts.neon : 0.6;
      const aSize = opts.agentSize != null ? opts.agentSize : 4.5;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this._setup();
      this.drawBackground(opts);

      // ---- disaster zone overlays (under agents) ----
      for (const z of world.flashZones) {
        ctx.save();
        if (z.kind === 'fire') {
          const g = ctx.createRadialGradient(z.cx, z.cy, 0, z.cx, z.cy, z.r);
          g.addColorStop(0, `rgba(255,90,40,${0.42 * z.t})`);
          g.addColorStop(0.7, `rgba(231,76,60,${0.22 * z.t})`);
          g.addColorStop(1, 'rgba(231,76,60,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(z.cx, z.cy, z.r, 0, Math.PI * 2); ctx.fill();
        } else if (z.kind === 'flood') {
          ctx.fillStyle = `rgba(52,152,219,${0.3 * z.t})`;
          ctx.fillRect(0, z.y0, WORLD_W, z.y1 - z.y0);
          ctx.strokeStyle = `rgba(76,201,240,${0.5 * z.t})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(0, z.y0); ctx.lineTo(WORLD_W, z.y0);
          ctx.moveTo(0, z.y1); ctx.lineTo(WORLD_W, z.y1); ctx.stroke();
        }
        ctx.restore();
      }

      // ---- resources ----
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

      // ---- death flashes ----
      for (const d of world.deathFlashes) {
        ctx.save();
        ctx.globalAlpha = d.t * 0.8;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(d.x, d.y, (1 - d.t) * 10 + 3, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // ---- agents ----
      const t = opts.time || 0;
      for (const a of world.agents) {
        const col = AGENT_COLORS[a.state] || '#C8B8DB';
        // critical pulsing ring
        if (a.critical) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 6 + a.id);
          const ringCol = a.energy < a.hydration ? '#e74c3c' : '#4cc9f0';
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.45 * pulse;
          ctx.strokeStyle = ringCol;
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(a.x, a.y, aSize + 2.5 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        if (neon > 0.02) {
          ctx.save();
          ctx.shadowColor = col;
          ctx.shadowBlur = 4 + neon * 9;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(a.x, a.y, aSize, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(a.x, a.y, aSize, 0, Math.PI * 2); ctx.fill();
        }
      }

      // ---- highlight inspected agent ----
      const hi = opts.highlightId;
      if (hi != null) {
        const a = world.agents.find((g) => g.id === hi);
        if (a) {
          ctx.save();
          ctx.strokeStyle = '#e6edf3';
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.arc(a.x, a.y, aSize + 6, 0, Math.PI * 2); ctx.stroke();
          // crosshair ticks
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.moveTo(a.x - aSize - 11, a.y); ctx.lineTo(a.x - aSize - 4, a.y);
          ctx.moveTo(a.x + aSize + 4, a.y); ctx.lineTo(a.x + aSize + 11, a.y);
          ctx.moveTo(a.x, a.y - aSize - 11); ctx.lineTo(a.x, a.y - aSize - 4);
          ctx.moveTo(a.x, a.y + aSize + 4); ctx.lineTo(a.x, a.y + aSize + 11);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // convert a CSS-space point (relative to canvas) to world coords
    toWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * WORLD_W;
      const y = ((clientY - rect.top) / rect.height) * WORLD_H;
      return { x, y };
    }

    pickAgent(world, wx, wy, radius) {
      let best = null, bd = (radius || 16) * (radius || 16);
      for (const a of world.agents) {
        const dx = a.x - wx, dy = a.y - wy, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = a; }
      }
      return best;
    }
  }

  function drawResource(ctx, x, y, r, color, neon, fullness) {
    ctx.save();
    if (neon > 0.02) { ctx.shadowColor = color; ctx.shadowBlur = 6 + neon * 10; }
    ctx.globalAlpha = 0.18 + fullness * 0.22;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // core
    ctx.save();
    ctx.globalAlpha = 0.55 + fullness * 0.4;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, r * 0.45), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function makeBlobs() {
    const out = [];
    for (let i = 0; i < 5; i++) out.push({ x: Math.random() * WORLD_W, y: Math.random() * WORLD_H, r: 90 + Math.random() * 120 });
    return out;
  }

  window.SocioRender = { Renderer, AGENT_COLORS };
})();
