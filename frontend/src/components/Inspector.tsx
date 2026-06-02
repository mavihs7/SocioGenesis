import type { InspectorData } from '../types';

const STATE_LABELS: Record<string, string> = {
  food:  'Seeking food',
  water: 'Seeking water',
  mate:  'Mating',
  rest:  'Resting',
  wander:'Wandering',
};

interface InspectorProps {
  data: InspectorData;
  pinned: boolean;
  onClose?: () => void;
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="insp__bar">
      <span style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Inspector({ data, pinned, onClose }: InspectorProps) {
  const style = pinned ? undefined : { left: data.sx, top: data.sy };
  return (
    <div className={`insp${pinned ? ' insp--pinned' : ''}`} style={style}>
      <div className="insp__head">
        <span className="insp__id">AGENT #{String(data.id).padStart(4, '0').slice(-4)}</span>
        {pinned && <button className="insp__x" onClick={onClose}>✕</button>}
      </div>

      <div className="insp__state" style={{ color: data.color }}>
        ● {STATE_LABELS[data.state] ?? data.state}
      </div>

      <div className="insp__rows">
        <div className="insp__row">
          <span>Energy</span>
          <Bar value={data.energy} max={100} color="#FF8C42" />
          <em>{Math.round(data.energy)}</em>
        </div>
        <div className="insp__row">
          <span>Hydration</span>
          <Bar value={data.hydration} max={100} color="#4CC9F0" />
          <em>{Math.round(data.hydration)}</em>
        </div>
      </div>

      <div className="insp__meta">
        <div><span>Gen</span><strong>{data.generation}</strong></div>
        <div><span>Age</span><strong>{data.age}</strong></div>
        <div><span>Speed</span><strong>{data.speed.toFixed(1)}</strong></div>
        <div><span>Vision</span><strong>{data.vision.toFixed(0)}</strong></div>
      </div>
    </div>
  );
}
