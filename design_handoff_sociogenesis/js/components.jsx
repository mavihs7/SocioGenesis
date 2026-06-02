// SocioGenesis — React UI components (chrome around the canvases).
// Shared to window for other babel scripts.

const { useState, useEffect, useRef, useCallback } = React;

// ---------- Connection status (decorative; flickers to "reconnecting" rarely) ----------
function ConnectionStatus() {
  const [connected, setConnected] = useState(true);
  useEffect(() => {
    let to;
    const loop = () => {
      // occasionally simulate a brief reconnect
      to = setTimeout(() => {
        if (Math.random() < 0.12) {
          setConnected(false);
          setTimeout(() => setConnected(true), 1400);
        }
        loop();
      }, 9000 + Math.random() * 8000);
    };
    loop();
    return () => clearTimeout(to);
  }, []);
  return (
    <div className={'conn ' + (connected ? 'conn--ok' : 'conn--bad')}>
      <span className="conn__dot"></span>
      <span className="conn__label">{connected ? 'Connected' : 'Reconnecting…'}</span>
    </div>
  );
}

// ---------- Header ----------
function Header({ speed, setSpeed, paused, setPaused, onReset }) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const t = setTimeout(() => setConfirm(false), 2600);
    return () => clearTimeout(t);
  }, [confirm]);

  return (
    <header className="hdr">
      <div className="hdr__brand">
        <span className="hdr__logo" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <circle cx="8" cy="12" r="5.2" stroke="var(--cap)" strokeWidth="1.6"/>
            <circle cx="16" cy="12" r="5.2" stroke="var(--soc)" strokeWidth="1.6"/>
          </svg>
        </span>
        <h1 className="hdr__title">SocioGenesis</h1>
        <ConnectionStatus />
      </div>

      <div className="hdr__controls">
        <div className="speed">
          <span className="speed__label">SPEED</span>
          <input
            className="speed__range"
            type="range" min="1" max="50" step="1"
            value={speed}
            onChange={(e) => setSpeed(+e.target.value)}
          />
          <span className="speed__val">{speed}×</span>
        </div>
        <button className={'ctrl ' + (paused ? 'ctrl--accent' : '')} onClick={() => setPaused(!paused)}>
          {paused ? '▶' : '⏸'}<span className="ctrl__txt">{paused ? 'Resume' : 'Pause'}</span>
        </button>
        <button
          className={'ctrl ctrl--danger ' + (confirm ? 'is-armed' : '')}
          onClick={() => { if (confirm) { onReset(); setConfirm(false); } else setConfirm(true); }}
        >
          ↺<span className="ctrl__txt">{confirm ? 'Confirm reset?' : 'Reset'}</span>
        </button>
      </div>
    </header>
  );
}

// ---------- Population sparkline chart ----------
function PopChart({ history, color, w = 300, h = 46 }) {
  if (!history || history.length < 2) return <svg className="chart" width="100%" height={h} />;
  let max = 1, min = Infinity;
  for (const v of history) { if (v > max) max = v; if (v < min) min = v; }
  min = Math.max(0, Math.min(min, max - 4));
  const range = Math.max(1, max - min);
  const n = history.length;
  const pts = history.map((v, i) => {
    const x = (i / (n - 1)) * w;
    const y = h - 4 - ((v - min) / range) * (h - 8);
    return [x, y];
  });
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ` L${w} ${h} L0 ${h} Z`;
  const gid = 'g' + color.replace(/[^a-z0-9]/gi, '');
  return (
    <svg className="chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" width="100%" height={h}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// ---------- Stats ----------
function StatBlock({ label, value, sub, treatment }) {
  return (
    <div className={'stat stat--' + treatment}>
      <div className="stat__label">{label}</div>
      <div className="stat__value">{value}<span className="stat__sub">{sub}</span></div>
    </div>
  );
}

function DisasterBadge({ disaster }) {
  if (!disaster) return null;
  return <div className={'badge badge--' + disaster.type}>● {disaster.label} ACTIVE</div>;
}

// ---------- Disaster buttons ----------
const DISASTERS = [
  { type: 'famine', icon: '🌾', label: 'Famine' },
  { type: 'drought', icon: '💧', label: 'Drought' },
  { type: 'wildfire', icon: '🔥', label: 'Wildfire' },
  { type: 'flood', icon: '🌊', label: 'Flood' },
];

function DisasterButtons({ onTrigger, style }) {
  const [cooldowns, setCooldowns] = useState({});
  const fire = (type) => {
    if (cooldowns[type]) return;
    onTrigger(type);
    setCooldowns((c) => ({ ...c, [type]: true }));
    setTimeout(() => setCooldowns((c) => ({ ...c, [type]: false })), 1300);
  };
  return (
    <div className={'disasters disasters--' + style}>
      {DISASTERS.map((d) => (
        <button
          key={d.type}
          className={'dbtn dbtn--' + d.type + (cooldowns[d.type] ? ' is-cooling' : '')}
          onClick={() => fire(d.type)}
          disabled={!!cooldowns[d.type]}
        >
          <span className="dbtn__icon">{d.icon}</span>
          <span className="dbtn__label">{d.label}</span>
          {cooldowns[d.type] && <span className="dbtn__sweep" />}
        </button>
      ))}
    </div>
  );
}

// ---------- Agent inspector tooltip ----------
function Inspector({ data, pinned, onClose }) {
  if (!data) return null;
  const stateNames = {
    food: 'Seeking food', water: 'Seeking water', mate: 'Mating',
    rest: 'Resting', wander: 'Wandering',
  };
  const bar = (v, max, col) => (
    <div className="insp__bar"><span style={{ width: Math.max(0, Math.min(100, (v / max) * 100)) + '%', background: col }} /></div>
  );
  return (
    <div className={'insp' + (pinned ? ' insp--pinned' : '')} style={{ left: data.sx, top: data.sy }}>
      <div className="insp__head">
        <span className="insp__id">AGENT #{String(data.id).padStart(4, '0')}</span>
        {pinned && <button className="insp__x" onClick={onClose}>✕</button>}
      </div>
      <div className="insp__state" style={{ color: data.color }}>● {stateNames[data.state]}</div>
      <div className="insp__rows">
        <div className="insp__row"><span>Energy</span>{bar(data.energy, 130, '#FF8C42')}<em>{Math.round(data.energy)}</em></div>
        <div className="insp__row"><span>Hydration</span>{bar(data.hydration, 130, '#4CC9F0')}<em>{Math.round(data.hydration)}</em></div>
      </div>
      <div className="insp__meta">
        <div><span>Gen</span><strong>{data.generation}</strong></div>
        <div><span>Age</span><strong>{data.age.toFixed(0)}s</strong></div>
        <div><span>Speed</span><strong>{data.speed.toFixed(0)}</strong></div>
        <div><span>Vision</span><strong>{data.vision.toFixed(0)}</strong></div>
      </div>
    </div>
  );
}

// ---------- Legend ----------
const LEGEND_ITEMS = [
  { c: '#FF8C42', l: 'Seeking food' },
  { c: '#4CC9F0', l: 'Seeking water' },
  { c: '#F72585', l: 'Mating' },
  { c: '#7B8B6F', l: 'Resting' },
  { c: '#C8B8DB', l: 'Wandering' },
];
function Legend() {
  return (
    <div className="legend">
      <div className="legend__group">
        {LEGEND_ITEMS.map((it) => (
          <span className="legend__item" key={it.l}>
            <span className="legend__dot" style={{ background: it.c, boxShadow: `0 0 7px ${it.c}` }} />{it.l}
          </span>
        ))}
      </div>
      <div className="legend__sep" />
      <div className="legend__group">
        <span className="legend__item"><span className="legend__ring" style={{ borderColor: '#2ecc71' }} />Food</span>
        <span className="legend__item"><span className="legend__ring" style={{ borderColor: '#3aa0e0' }} />Water</span>
        <span className="legend__item"><span className="legend__ring legend__ring--crit" />Critical</span>
      </div>
    </div>
  );
}

Object.assign(window, {
  Header, PopChart, StatBlock, DisasterBadge, DisasterButtons, Inspector, Legend,
  DISASTERS,
});
