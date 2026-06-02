// SocioGenesis — main app: engine loop, world panels, tweaks wiring.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "layout": "side",
  "bgStyle": "terrain",
  "statsTreatment": "instrument",
  "buttonStyle": "dangerous",
  "neon": 0.6,
  "agentSize": 4.5,
  "density": "balanced",
  "capColor": "#f39c12",
  "socColor": "#3498db",
  "mono": "'JetBrains Mono'"
}/*EDITMODE-END*/;

const DENSITY_CFG = {
  sparse:   { startPop: 50,  foodCount: 11, waterCount: 8 },
  balanced: { startPop: 80,  foodCount: 14, waterCount: 10 },
  dense:    { startPop: 120, foodCount: 18, waterCount: 13 },
};

// ---------- A single world panel (canvas + readings + controls) ----------
function WorldPanel({ side, name, world, accent, stats, optsRef, onReady, onInspect, statsTreatment, buttonStyle, mirror }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const r = new window.SocioRender.Renderer(canvasRef.current);
    rendererRef.current = r;
    r.resize();
    onReady(side, r);
    const ro = new ResizeObserver(() => r.resize());
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, []);

  const handleMove = (e) => {
    const r = rendererRef.current; if (!r) return;
    const { x, y } = r.toWorld(e.clientX, e.clientY);
    const a = r.pickAgent(world, x, y, 16);
    if (a) {
      onInspect(side, {
        id: a.id, state: a.state, energy: a.energy, hydration: a.hydration,
        generation: a.generation, age: a.age, speed: a.traits.speed, vision: a.traits.vision,
        color: window.SocioRender.AGENT_COLORS[a.state], sx: e.clientX + 14, sy: e.clientY + 12,
      }, false);
    } else {
      onInspect(side, null, false);
    }
  };
  const handleClick = (e) => {
    const r = rendererRef.current; if (!r) return;
    const { x, y } = r.toWorld(e.clientX, e.clientY);
    const a = r.pickAgent(world, x, y, 16);
    if (a) onInspect(side, { id: a.id }, true);
  };

  const disaster = stats.disaster;
  const stressed = !!disaster;

  return (
    <section
      className={'panel' + (mirror ? ' panel--mirror' : '') + (stressed ? ' panel--stressed' : '')}
      style={{ '--accent': accent }}
      data-screen-label={name + ' world'}
    >
      <div className="panel__top">
        <div className="panel__title">
          <span className="panel__tick" />
          <h2>{name}</h2>
        </div>
        <window.DisasterBadge disaster={disaster} />
      </div>

      <div className="canvas-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="world-canvas"
          onMouseMove={handleMove}
          onMouseLeave={() => onInspect(side, null, false)}
          onClick={handleClick}
        />
        <div className="canvas-frame" />
      </div>

      <div className="readout">
        <div className={'readout__stats readout__stats--' + statsTreatment}>
          <window.StatBlock label="Population" value={stats.pop} treatment={statsTreatment} />
          <window.StatBlock label="Avg Generation" value={stats.gen.toFixed(1)} treatment={statsTreatment} />
          <window.StatBlock label="Births" value={stats.births} treatment={statsTreatment} />
          <window.StatBlock label="Deaths" value={stats.deaths} treatment={statsTreatment} />
        </div>
        <window.PopChart history={stats.history} color={accent} />
      </div>

      <window.DisasterButtons style={buttonStyle} onTrigger={(type) => world.triggerDisaster(type)} />
    </section>
  );
}

// ---------- App ----------
function App() {
  const [t, setTweak] = window.useTweaks(TWEAK_DEFAULTS);
  const [speed, setSpeed] = useState(6);
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState({
    cap: { pop: 0, gen: 0, births: 0, deaths: 0, history: [], disaster: null },
    soc: { pop: 0, gen: 0, births: 0, deaths: 0, history: [], disaster: null },
  });
  const [hover, setHover] = useState(null);          // floating tooltip
  const [pinned, setPinned] = useState(null);        // { side, id }
  const [pinnedData, setPinnedData] = useState(null);

  const engines = useRef(null);
  if (!engines.current) {
    const cfg = DENSITY_CFG[t.density] || DENSITY_CFG.balanced;
    engines.current = {
      cap: { world: new window.SocioSim.World('capitalism', { ...cfg }), renderer: null },
      soc: { world: new window.SocioSim.World('socialism', { ...cfg }), renderer: null },
    };
  }

  const speedRef = useRef(speed); speedRef.current = speed;
  const pausedRef = useRef(paused); pausedRef.current = paused;
  const tRef = useRef(t); tRef.current = t;
  const inspectRef = useRef({ cap: null, soc: null }); // highlight ids
  const pinnedRef = useRef(null); pinnedRef.current = pinned;

  const onReady = useCallback((side, r) => { engines.current[side].renderer = r; }, []);

  const onInspect = useCallback((side, data, isPin) => {
    if (isPin && data) {
      setPinned({ side, id: data.id });
      inspectRef.current[side] = data.id;
      return;
    }
    // hover
    if (data) {
      setHover({ side, ...data });
      if (!pinnedRef.current || pinnedRef.current.side !== side) inspectRef.current[side] = data.id;
    } else {
      setHover(null);
      if (!pinnedRef.current || pinnedRef.current.side !== side) inspectRef.current[side] = null;
    }
  }, []);

  // density change -> reset worlds
  useEffect(() => {
    const cfg = DENSITY_CFG[t.density] || DENSITY_CFG.balanced;
    engines.current.cap.world.cfg = { ...cfg };
    engines.current.soc.world.cfg = { ...cfg };
    engines.current.cap.world.reset();
    engines.current.soc.world.reset();
  }, [t.density]);

  // push accent + font + neon-ambient to CSS
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--cap', t.capColor);
    root.style.setProperty('--soc', t.socColor);
    root.style.setProperty('--mono', t.mono + ", ui-monospace, monospace");
    root.style.setProperty('--neon', String(t.neon));
  }, [t.capColor, t.socColor, t.mono, t.neon]);

  // main loop
  useEffect(() => {
    let raf, last = performance.now(), lastStats = 0;
    const frame = (now) => {
      const real = Math.min((now - last) / 1000, 0.1);
      last = now;
      const E = engines.current;
      if (!pausedRef.current) {
        let remaining = real * speedRef.current;
        const maxStep = 0.05; let guard = 0;
        while (remaining > 0 && guard < 300) {
          const s = Math.min(maxStep, remaining);
          E.cap.world.step(s); E.soc.world.step(s);
          remaining -= s; guard++;
        }
      }
      const tw = tRef.current;
      const time = now / 1000;
      for (const side of ['cap', 'soc']) {
        const e = E[side];
        if (e.renderer) {
          e.renderer.draw(e.world, {
            bgStyle: tw.bgStyle,
            neon: tw.neon,
            agentSize: tw.agentSize,
            accent: side === 'cap' ? tw.capColor : tw.socColor,
            time,
            highlightId: inspectRef.current[side],
          });
        }
      }
      if (now - lastStats > 150) {
        lastStats = now;
        const c = E.cap.world, s = E.soc.world;
        setStats({
          cap: { pop: c.population, gen: c.avgGeneration, births: c.births, deaths: c.deaths, history: c.popHistory.slice(), disaster: c.activeDisaster },
          soc: { pop: s.population, gen: s.avgGeneration, births: s.births, deaths: s.deaths, history: s.popHistory.slice(), disaster: s.activeDisaster },
        });
        // pinned inspector live data
        const pin = pinnedRef.current;
        if (pin) {
          const w = E[pin.side].world;
          const a = w.agents.find((g) => g.id === pin.id);
          if (a) {
            setPinnedData({
              side: pin.side, id: a.id, state: a.state, energy: a.energy, hydration: a.hydration,
              generation: a.generation, age: a.age, speed: a.traits.speed, vision: a.traits.vision,
              color: window.SocioRender.AGENT_COLORS[a.state],
            });
          } else { setPinned(null); setPinnedData(null); inspectRef.current[pin.side] = null; }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onReset = () => {
    engines.current.cap.world.reset();
    engines.current.soc.world.reset();
    setPinned(null); setPinnedData(null);
    inspectRef.current = { cap: null, soc: null };
  };

  const closePin = (side) => {
    setPinned(null); setPinnedData(null);
    if (side) inspectRef.current[side] = null;
  };

  return (
    <div className={'app app--' + t.layout}>
      <window.Header speed={speed} setSpeed={setSpeed} paused={paused} setPaused={setPaused} onReset={onReset} />

      <main className="worlds">
        <WorldPanel
          side="cap" name="Capitalism" world={engines.current.cap.world} accent={t.capColor}
          stats={stats.cap} onReady={onReady} onInspect={onInspect}
          statsTreatment={t.statsTreatment} buttonStyle={t.buttonStyle} mirror={false}
        />
        <WorldPanel
          side="soc" name="Socialism" world={engines.current.soc.world} accent={t.socColor}
          stats={stats.soc} onReady={onReady} onInspect={onInspect}
          statsTreatment={t.statsTreatment} buttonStyle={t.buttonStyle}
          mirror={t.layout === 'mirror'}
        />
      </main>

      <window.Legend />

      {/* floating hover tooltip (only when not the pinned agent) */}
      {hover && (!pinned || pinned.id !== hover.id) && (
        <window.Inspector data={hover} pinned={false} />
      )}
      {/* docked pinned inspector */}
      {pinnedData && (
        <div className={'pin-dock pin-dock--' + pinnedData.side}>
          <window.Inspector data={pinnedData} pinned={true} onClose={() => closePin(pinnedData.side)} />
        </div>
      )}

      <TweaksUI t={t} setTweak={setTweak} />
    </div>
  );
}

// ---------- Tweaks panel ----------
function TweaksUI({ t, setTweak }) {
  const { TweaksPanel, TweakSection, TweakRadio, TweakSelect, TweakSlider, TweakColor } = window;
  return (
    <TweaksPanel>
      <TweakSection label="Layout" />
      <TweakRadio label="Arrangement" value={t.layout} options={['side', 'stacked', 'mirror']}
        onChange={(v) => setTweak('layout', v)} />
      <TweakSelect label="Canvas style" value={t.bgStyle} options={['flat', 'grid', 'noise', 'terrain']}
        onChange={(v) => setTweak('bgStyle', v)} />

      <TweakSection label="Instruments" />
      <TweakRadio label="Stats panel" value={t.statsTreatment} options={['instrument', 'cards']}
        onChange={(v) => setTweak('statsTreatment', v)} />
      <TweakRadio label="Disaster buttons" value={t.buttonStyle} options={['subtle', 'dangerous', 'glow']}
        onChange={(v) => setTweak('buttonStyle', v)} />

      <TweakSection label="Visuals" />
      <TweakSlider label="Neon glow" value={t.neon} min={0} max={1} step={0.05}
        onChange={(v) => setTweak('neon', v)} />
      <TweakSlider label="Agent size" value={t.agentSize} min={3} max={7} step={0.5} unit="px"
        onChange={(v) => setTweak('agentSize', v)} />
      <TweakSelect label="Mono font" value={t.mono}
        options={["'JetBrains Mono'", "'IBM Plex Mono'", "'Space Mono'"]}
        onChange={(v) => setTweak('mono', v)} />

      <TweakSection label="World accents" />
      <TweakColor label="Capitalism" value={t.capColor}
        options={['#f39c12', '#e8a33d', '#d4a017', '#ff7849', '#f1c40f']}
        onChange={(v) => setTweak('capColor', v)} />
      <TweakColor label="Socialism" value={t.socColor}
        options={['#3498db', '#5b8def', '#2a6fdb', '#16a3a3', '#9b6dff']}
        onChange={(v) => setTweak('socColor', v)} />

      <TweakSection label="Simulation" />
      <TweakRadio label="Density" value={t.density} options={['sparse', 'balanced', 'dense']}
        onChange={(v) => setTweak('density', v)} />
    </TweaksPanel>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
