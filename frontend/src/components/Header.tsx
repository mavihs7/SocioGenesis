import { useState, useEffect } from 'react';

interface HeaderProps {
  connected: boolean;
  speed: number;
  setSpeed: (v: number) => void;
  paused: boolean;
  onPauseToggle: () => void;
  onReset: () => void;
}

function ConnectionStatus({ connected }: { connected: boolean }) {
  return (
    <div className={`conn ${connected ? 'conn--ok' : 'conn--bad'}`}>
      <span className="conn__dot" />
      <span className="conn__label">{connected ? 'Connected' : 'Reconnecting…'}</span>
    </div>
  );
}

export function Header({ connected, speed, setSpeed, paused, onPauseToggle, onReset }: HeaderProps) {
  const [armed, setArmed] = useState(false);

  // Auto-disarm reset button after 2.6s
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 2600);
    return () => clearTimeout(t);
  }, [armed]);

  const handleReset = () => {
    if (armed) { onReset(); setArmed(false); }
    else setArmed(true);
  };

  return (
    <header className="hdr">
      <div className="hdr__brand">
        <span className="hdr__logo" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <circle cx="8"  cy="12" r="5.2" stroke="var(--cap)" strokeWidth="1.6" />
            <circle cx="16" cy="12" r="5.2" stroke="var(--soc)" strokeWidth="1.6" />
          </svg>
        </span>
        <h1 className="hdr__title">SocioGenesis</h1>
        <ConnectionStatus connected={connected} />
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

        <button
          className={`ctrl ${paused ? 'ctrl--accent' : ''}`}
          onClick={onPauseToggle}
        >
          {paused ? '▶' : '⏸'}<span className="ctrl__txt">{paused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          className={`ctrl ctrl--danger ${armed ? 'is-armed' : ''}`}
          onClick={handleReset}
        >
          ↺<span className="ctrl__txt">{armed ? 'Confirm reset?' : 'Reset'}</span>
        </button>
      </div>
    </header>
  );
}
