import { useState, useEffect, useRef, useCallback } from 'react';
import type { SimMessage, Stats, InspectorData, WorldSide } from './types';
import { WorldAdapter } from './sim/WorldAdapter';
import { Renderer, AGENT_COLORS } from './sim/Renderer';
import { useWebSocket } from './hooks/useWebSocket';
import { Header } from './components/Header';
import { WorldPanel } from './components/WorldPanel';
import { Legend } from './components/Legend';
import { Inspector } from './components/Inspector';

const CAP_COLOR = '#f39c12';
const SOC_COLOR = '#3498db';
const WS_URL = (import.meta.env.VITE_WS_URL as string | undefined) ?? 'ws://localhost:8000/ws';

const EMPTY_STATS: Stats = { pop: 0, gen: 0, births: 0, deaths: 0, history: [], disaster: null };

export default function App() {
  // ---------------------------------------------------------------------------
  // WebSocket
  // ---------------------------------------------------------------------------
  const latestMsg = useRef<SimMessage | null>(null);

  const handleMessage = useCallback((raw: unknown) => {
    const msg = raw as SimMessage;
    if (msg.type !== 'tick') return;
    adapters.current.cap.update(msg.worlds.capitalism);
    adapters.current.soc.update(msg.worlds.socialism);
    latestMsg.current = msg;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { connected, send } = useWebSocket(WS_URL, handleMessage);

  // ---------------------------------------------------------------------------
  // Sim control UI state
  // ---------------------------------------------------------------------------
  const [speed, setSpeed]   = useState(6);
  const [paused, setPaused] = useState(false);

  const [stats, setStats] = useState({ cap: EMPTY_STATS, soc: EMPTY_STATS });

  // ---------------------------------------------------------------------------
  // Inspector state
  // ---------------------------------------------------------------------------
  const [hover, setHover]           = useState<InspectorData | null>(null);
  const [pinned, setPinned]         = useState<{ side: WorldSide; id: string } | null>(null);
  const [pinnedData, setPinnedData] = useState<InspectorData | null>(null);

  // ---------------------------------------------------------------------------
  // Refs for the rAF loop (not state — no re-renders)
  // ---------------------------------------------------------------------------
  const adapters    = useRef({ cap: new WorldAdapter(), soc: new WorldAdapter() });
  const renderers   = useRef<{ cap: Renderer | null; soc: Renderer | null }>({ cap: null, soc: null });
  const inspectIds  = useRef<{ cap: string | null; soc: string | null }>({ cap: null, soc: null });
  const lastStats   = useRef(0);
  const lastFrame   = useRef(performance.now());
  const pinnedRef   = useRef(pinned);
  pinnedRef.current = pinned;

  // ---------------------------------------------------------------------------
  // rAF loop: render canvases + throttle React UI updates
  // ---------------------------------------------------------------------------
  useEffect(() => {
    let raf: number;

    const frame = (now: number) => {
      const dt = Math.min((now - lastFrame.current) / 1000, 0.1);
      lastFrame.current = now;

      // Decay transient overlays at display frame rate
      adapters.current.cap.decayOverlays(dt);
      adapters.current.soc.decayOverlays(dt);

      // Render both worlds from latest adapter state every frame
      for (const side of ['cap', 'soc'] as const) {
        const r = renderers.current[side];
        if (r) {
          r.draw(adapters.current[side].world, {
            bgStyle:     'terrain',
            neon:        0.6,
            agentSize:   4.5,
            accent:      side === 'cap' ? CAP_COLOR : SOC_COLOR,
            time:        now / 1000,
            highlightId: inspectIds.current[side],
          });
        }
      }

      // Throttle React UI updates (~6fps)
      if (now - lastStats.current > 150 && latestMsg.current) {
        const msg = latestMsg.current;
        setStats({
          cap: {
            pop:     msg.worlds.capitalism.population,
            gen:     msg.worlds.capitalism.avg_generation,
            births:  msg.worlds.capitalism.births,
            deaths:  msg.worlds.capitalism.deaths,
            history: msg.worlds.capitalism.population_history,
            disaster:msg.worlds.capitalism.active_disaster,
          },
          soc: {
            pop:     msg.worlds.socialism.population,
            gen:     msg.worlds.socialism.avg_generation,
            births:  msg.worlds.socialism.births,
            deaths:  msg.worlds.socialism.deaths,
            history: msg.worlds.socialism.population_history,
            disaster:msg.worlds.socialism.active_disaster,
          },
        });

        // Live-update pinned inspector
        const pin = pinnedRef.current;
        if (pin) {
          const a = adapters.current[pin.side].world.agents.find(ag => ag.id === pin.id);
          if (a) {
            setPinnedData({
              id: a.id,
              state: a.state,
              energy: a.energy,
              hydration: a.hydration,
              generation: a.generation,
              age: a.age,
              speed: a.traits.speed,
              vision: a.traits.vision,
              color: AGENT_COLORS[a.state] ?? '#C8B8DB',
            });
          } else {
            // Agent died — auto-close pinned inspector
            setPinned(null);
            setPinnedData(null);
            inspectIds.current[pin.side] = null;
          }
        }

        lastStats.current = now;
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------------------
  // Renderer ready callback
  // ---------------------------------------------------------------------------
  const onReady = useCallback((side: WorldSide, r: Renderer) => {
    renderers.current[side] = r;
  }, []);

  // ---------------------------------------------------------------------------
  // Inspector callbacks
  // ---------------------------------------------------------------------------
  const onInspect = useCallback((side: WorldSide, data: InspectorData | null, isPin: boolean) => {
    if (isPin && data) {
      setPinned({ side, id: data.id });
      inspectIds.current[side] = data.id;
      return;
    }
    if (data) {
      setHover({ ...data });
      if (!pinnedRef.current || pinnedRef.current.side !== side) {
        inspectIds.current[side] = data.id;
      }
    } else {
      setHover(null);
      if (!pinnedRef.current || pinnedRef.current.side !== side) {
        inspectIds.current[side] = null;
      }
    }
  }, []);

  const closePin = useCallback(() => {
    const pin = pinnedRef.current;
    if (pin) inspectIds.current[pin.side] = null;
    setPinned(null);
    setPinnedData(null);
  }, []);

  // ---------------------------------------------------------------------------
  // Control handlers — send commands to backend
  // ---------------------------------------------------------------------------
  const handleSpeedChange = (v: number) => {
    setSpeed(v);
    send({ type: 'set_speed', value: v });
  };

  const handlePauseToggle = () => {
    const next = !paused;
    setPaused(next);
    send({ type: next ? 'pause' : 'resume' });
  };

  const handleReset = () => {
    send({ type: 'reset' });
    adapters.current.cap.reset();
    adapters.current.soc.reset();
    setPinned(null);
    setPinnedData(null);
    inspectIds.current = { cap: null, soc: null };
  };

  const handleDisaster = (side: WorldSide, disaster: string) => {
    send({
      type: 'trigger_disaster',
      world: side === 'cap' ? 'capitalism' : 'socialism',
      disaster,
    });
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="app">
      <Header
        connected={connected}
        speed={speed}
        setSpeed={handleSpeedChange}
        paused={paused}
        onPauseToggle={handlePauseToggle}
        onReset={handleReset}
      />

      <main className="worlds">
        <WorldPanel
          side="cap"
          name="Capitalism"
          accent={CAP_COLOR}
          stats={stats.cap}
          adapter={adapters.current.cap}
          onReady={(r) => onReady('cap', r)}
          onInspect={(data, pin) => onInspect('cap', data, pin)}
          onDisaster={(d) => handleDisaster('cap', d)}
        />
        <WorldPanel
          side="soc"
          name="Socialism"
          accent={SOC_COLOR}
          stats={stats.soc}
          adapter={adapters.current.soc}
          onReady={(r) => onReady('soc', r)}
          onInspect={(data, pin) => onInspect('soc', data, pin)}
          onDisaster={(d) => handleDisaster('soc', d)}
        />
      </main>

      <Legend />

      {/* Floating hover tooltip */}
      {hover && (!pinned || pinned.id !== hover.id) && (
        <Inspector data={hover} pinned={false} />
      )}

      {/* Docked pinned inspector */}
      {pinnedData && pinned && (
        <div className={`pin-dock pin-dock--${pinned.side}`}>
          <Inspector data={pinnedData} pinned={true} onClose={closePin} />
        </div>
      )}
    </div>
  );
}
