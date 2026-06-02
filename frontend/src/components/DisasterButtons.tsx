import { useState } from 'react';

const DISASTERS = [
  { type: 'famine',   icon: '🌾', label: 'Famine'   },
  { type: 'drought',  icon: '💧', label: 'Drought'  },
  { type: 'wildfire', icon: '🔥', label: 'Wildfire' },
  { type: 'flood',    icon: '🌊', label: 'Flood'    },
] as const;

interface DisasterButtonsProps {
  onTrigger: (type: string) => void;
}

export function DisasterButtons({ onTrigger }: DisasterButtonsProps) {
  const [cooldowns, setCooldowns] = useState<Record<string, boolean>>({});

  const fire = (type: string) => {
    if (cooldowns[type]) return;
    onTrigger(type);
    setCooldowns((c) => ({ ...c, [type]: true }));
    setTimeout(() => setCooldowns((c) => ({ ...c, [type]: false })), 1300);
  };

  return (
    <div className="disasters disasters--dangerous">
      {DISASTERS.map((d) => (
        <button
          key={d.type}
          className={`dbtn dbtn--${d.type}${cooldowns[d.type] ? ' is-cooling' : ''}`}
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
