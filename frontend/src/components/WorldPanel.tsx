import { useEffect, useRef } from 'react';
import type { Stats, InspectorData, WorldSide } from '../types';
import { Renderer, AGENT_COLORS } from '../sim/Renderer';
import type { WorldAdapter } from '../sim/WorldAdapter';
import { PopChart } from './PopChart';
import { DisasterButtons } from './DisasterButtons';

interface WorldPanelProps {
  side: WorldSide;
  name: string;
  accent: string;
  stats: Stats;
  adapter: WorldAdapter;
  onReady: (renderer: Renderer) => void;
  onInspect: (data: InspectorData | null, pin: boolean) => void;
  onDisaster: (type: string) => void;
}

function StatBlock({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="stat stat--instrument">
      <div className="stat__label">{label}</div>
      <div className="stat__value">
        {value}
        {sub && <span className="stat__sub">{sub}</span>}
      </div>
    </div>
  );
}

function DisasterBadge({ disaster }: { disaster: string | null }) {
  if (!disaster) return null;
  const isBlue = disaster === 'flood' || disaster === 'drought';
  return (
    <div className={`badge${isBlue ? ' badge--flood' : ''}`}>
      ● {disaster.toUpperCase()} ACTIVE
    </div>
  );
}

export function WorldPanel({
  side, name, accent, stats, adapter, onReady, onInspect, onDisaster,
}: WorldPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const renderer = new Renderer(canvas);
    renderer.resize();
    rendererRef.current = renderer;
    onReady(renderer);

    const ro = new ResizeObserver(() => renderer.resize());
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMove = (e: React.MouseEvent) => {
    const r = rendererRef.current;
    if (!r) return;
    const { x, y } = r.toWorld(e.clientX, e.clientY);
    const a = r.pickAgent(adapter.world, x, y);
    if (a) {
      onInspect({
        id: a.id,
        state: a.state,
        energy: a.energy,
        hydration: a.hydration,
        generation: a.generation,
        age: a.age,
        speed: a.traits.speed,
        vision: a.traits.vision,
        color: AGENT_COLORS[a.state] ?? '#C8B8DB',
        sx: e.clientX + 14,
        sy: e.clientY + 12,
      }, false);
    } else {
      onInspect(null, false);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    const r = rendererRef.current;
    if (!r) return;
    const { x, y } = r.toWorld(e.clientX, e.clientY);
    const a = r.pickAgent(adapter.world, x, y);
    if (a) {
      onInspect({
        id: a.id,
        state: a.state,
        energy: a.energy,
        hydration: a.hydration,
        generation: a.generation,
        age: a.age,
        speed: a.traits.speed,
        vision: a.traits.vision,
        color: AGENT_COLORS[a.state] ?? '#C8B8DB',
      }, true);
    }
  };

  return (
    <section
      className={`panel${stats.disaster ? ' panel--stressed' : ''}`}
      style={{ '--accent': accent } as React.CSSProperties}
    >
      <div className="panel__top">
        <div className="panel__title">
          <span className="panel__tick" />
          <h2>{name}</h2>
        </div>
        <DisasterBadge disaster={stats.disaster} />
      </div>

      <div className="canvas-wrap">
        <canvas
          ref={canvasRef}
          className="world-canvas"
          onMouseMove={handleMove}
          onMouseLeave={() => onInspect(null, false)}
          onClick={handleClick}
        />
        <div className="canvas-frame" />
      </div>

      <div className="readout">
        <div className="readout__stats readout__stats--instrument">
          <StatBlock label="Population"    value={stats.pop} />
          <StatBlock label="Avg Generation" value={stats.gen.toFixed(1)} />
          <StatBlock label="Births"         value={stats.births} />
          <StatBlock label="Deaths"         value={stats.deaths} />
        </div>
        <PopChart history={stats.history} color={accent} />
      </div>

      <DisasterButtons onTrigger={onDisaster} />
    </section>
  );
}
