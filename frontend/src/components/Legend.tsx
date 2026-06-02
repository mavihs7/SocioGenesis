const AGENT_ITEMS = [
  { c: '#FF8C42', l: 'Seeking food' },
  { c: '#4CC9F0', l: 'Seeking water' },
  { c: '#F72585', l: 'Mating' },
  { c: '#7B8B6F', l: 'Resting' },
  { c: '#C8B8DB', l: 'Wandering' },
];

export function Legend() {
  return (
    <div className="legend">
      <div className="legend__group">
        {AGENT_ITEMS.map((it) => (
          <span className="legend__item" key={it.l}>
            <span className="legend__dot" style={{ background: it.c, boxShadow: `0 0 7px ${it.c}` }} />
            {it.l}
          </span>
        ))}
      </div>
      <div className="legend__sep" />
      <div className="legend__group">
        <span className="legend__item">
          <span className="legend__ring" style={{ borderColor: '#2ecc71' }} />Food
        </span>
        <span className="legend__item">
          <span className="legend__ring" style={{ borderColor: '#3aa0e0' }} />Water
        </span>
        <span className="legend__item">
          <span className="legend__ring legend__ring--crit" />Critical
        </span>
      </div>
    </div>
  );
}
