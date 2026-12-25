// Main app: the climb (home) and the router to trips.
//
// Home is one tall sky. It starts in the hallway at the bottom of the page and
// ends at the edge of the universe at the top; every place is a stop on the way up.

const { useState: AS, useMemo: AM, useEffect: AE, useLayoutEffect: AL, useCallback: AC, useRef: AR } = React;

const STEP_H = 148;      // height of one stop
const ZONE_H = 104;      // extra room for a chapter name
const GROUND_H = 400;    // the house and title at the very bottom
const TOP_H = 150;

function layoutClimb(journeys, width) {
  const amp = Math.min(width * 0.23, 230);
  const total = GROUND_H + TOP_H + journeys.length * STEP_H + new Set(journeys.map(j => j.zone.id)).size * ZONE_H;
  let y = total - GROUND_H, zone = null;
  const stops = [], zones = [];
  journeys.forEach((j, i) => {
    if (j.zone !== zone) { zone = j.zone; y -= ZONE_H; zones.push({ zone, y: y + ZONE_H / 2 }); }
    const x = width / 2 + Math.sin(i * 1.05 + 0.5) * amp;
    stops.push({ j, x, y: y - STEP_H / 2, side: x < width / 2 ? 'right' : 'left' });
    y -= STEP_H;
  });
  return { stops, zones, total };
}

function skyGradient({ zones, total }) {
  // hold each zone's own color through its middle and blend near the chapter names,
  // so the light or dark text there always has enough contrast
  const pc = y => `${(y / total * 100).toFixed(2)}%`;
  const pts = zones.map((z, i) => {
    const top = zones[i + 1] ? zones[i + 1].y : 0;
    return `${z.zone.sky} ${pc(top + 60)}, ${z.zone.sky} ${pc(z.y - 60)}`;
  });
  return `linear-gradient(to bottom, ${pts.reverse().join(', ')})`;
}

// Stars, clouds and the ground. One still SVG: a canvas this tall would be too big for phones.
function ClimbScenery({ layout, width }) {
  const { zones, total } = layout;
  const topOf = id => { const z = zones.find(q => q.zone.id === id); return z ? z.y : null; };
  const stars = AM(() => {
    const r = seeded(4), from = topOf('near') ?? topOf('solar') ?? 0, out = [];
    for (let i = 0; i < 420; i++) {
      const y = r() * (from + 250), near = Math.max(0, 1 - y / (from + 250));
      out.push(<circle key={i} cx={r() * width} cy={y} r={0.7 + r() * 1.5} fill={i % 6 ? '#fff6e0' : '#a9c6ff'} opacity={(0.25 + r() * 0.65) * Math.min(1, near * 5)} />);
    }
    return out;
  }, [width, total]);
  const clouds = AM(() => {
    const lo = topOf('town') ?? total - GROUND_H, hi = topOf('near') ?? 0, r = seeded(8);
    return Array.from({ length: 11 }, (_, i) => {
      const y = hi + 160 + (i + r() * 0.6) / 11 * Math.max(0, lo - hi - 160), x = (i % 2 ? 0.06 + r() * 0.16 : 0.8 + r() * 0.18) * width, s = 34 + r() * 44;
      return <g key={i} fill="#fff" opacity="0.55"><ellipse cx={x} cy={y} rx={s * 1.5} ry={s * 0.36} /><circle cx={x - s * 0.5} cy={y - s * 0.2} r={s * 0.42} /><circle cx={x + s * 0.35} cy={y - s * 0.3} r={s * 0.56} /></g>;
    });
  }, [width, total]);
  const g = total, w = width, c = w / 2;
  return (
    <svg className="climb-layer" width={w} height={total} aria-hidden="true">
      {stars}{clouds}
      <path d={`M0 ${g - 250} Q ${w * 0.25} ${g - 330} ${w * 0.5} ${g - 262} T ${w} ${g - 285} V ${g} H 0Z`} fill="#86c274" />
      <g transform={`translate(${c} ${g - 232}) scale(1.15)`}>
        <rect x="-62" y="-70" width="124" height="76" fill="#fff5e2" /><path d="M-82 -64 L0 -124 L82 -64Z" fill="#3f8f8c" />
        <rect x="-14" y="-38" width="28" height="44" rx="3" fill="#c8452f" /><circle cx="8" cy="-15" r="2.4" fill="#ffd34d" />
        <rect x="-50" y="-48" width="24" height="22" rx="2" fill="#ffd977" /><rect x="26" y="-48" width="24" height="22" rx="2" fill="#ffd977" />
        <circle cx="0" cy="-86" r="9" fill="#ffd977" />
      </g>
      <path d={`M0 ${g - 205} Q ${w * 0.3} ${g - 245} ${w * 0.55} ${g - 212} T ${w} ${g - 215} V ${g} H 0Z`} fill="#4f9d62" />
    </svg>
  );
}

function pathThrough(stops, startX, startY) {
  let d = `M ${startX} ${startY}`, px = startX, py = startY;
  for (const s of stops) { const m = (py + s.y) / 2; d += ` C ${px} ${m}, ${s.x} ${m}, ${s.x} ${s.y}`; px = s.x; py = s.y; }
  return d;
}

function Stop({ s, scale, open, visited, next, onPick, medal, textW }) {
  const { j } = s, unit = scale[j.defaultUnitIdx];
  const dark = j.zone.dark;
  return (
    <button
      id={`stop-${j.id}`} disabled={!open} onClick={() => onPick(j.id)}
      className={`stop ${s.side} ${dark ? 'dark' : ''} ${next ? 'next' : ''}`}
      style={{ left: s.x, top: s.y, '--m': `${medal}px`, '--tw': `${textW(s)}px` }}
      aria-label={open ? `${j.label}, ${fmtMiles(j.miles)}${visited ? ', visited' : ''}` : 'A place you have not reached yet'}
    >
      <span className="medal">
        {open ? <Medal journey={j} still={!next} /> : <span className="lock">?</span>}
        {visited && <span className="stamp"><svg width="16" height="13" viewBox="0 0 16 13"><path d="M2 7l4 4 8-9" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
      </span>
      <span className="words">
        {next && <span className="here">Go here next!</span>}
        {open ? <>
          <span className="name">{j.short}</span>
          <span className="dist">{fmtLightYears(j.miles) || fmtMiles(j.miles)}</span>
          <span className="trips">{fmtTrips(j.miles / unit.miles)} × {unit.short}</span>
        </> : null}
      </span>
    </button>
  );
}

function Climb({ journeys, unlocked, visited, scale, focusId, onPick, onOpenOptions }) {
  const ref = AR(null);
  const [width, setWidth] = AS(() => window.innerWidth);
  const layout = AM(() => layoutClimb(journeys, width), [journeys, width]);
  const next = journeys.find(j => unlocked.includes(j.id) && !visited.includes(j.id));
  const medal = width < 520 ? 88 : 112;
  const textW = s => Math.min(230, (s.side === 'right' ? width - s.x : s.x) - medal / 2 - 22);
  const nameW = name => name.length * Math.max(26, Math.min(44, width * 0.044)) * 0.6 + 34;
  const reached = layout.stops.filter(s => unlocked.includes(s.j.id));

  AE(() => {
    const ro = new ResizeObserver(() => setWidth(ref.current.clientWidth));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const scrollTo = AC((id, smooth) => {
    const s = layout.stops.find(q => q.j.id === id), el = ref.current;
    el.scrollTo({ top: s ? s.y - el.clientHeight * 0.55 : layout.total, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
  }, [layout]);
  // Open at the bottom the first time, then wherever the last trip was.
  AL(() => { scrollTo(focusId || (visited.length && next ? next.id : null)); }, [width]);

  return (
    <div className="climb" ref={ref}>
      <div className="climb-bar">
        <div className="count">{visited.filter(id => journeys.some(j => j.id === id)).length} of {journeys.length} places</div>
        <div className="spacer" />
        {next && <button className="btn" onClick={() => scrollTo(next.id, true)}>Next stop</button>}
        <button className="btn" onClick={onOpenOptions}>Grown-ups</button>
      </div>
      <div className="climb-sky" style={{ height: layout.total, background: skyGradient(layout) }}>
        <ClimbScenery layout={layout} width={width} />
        <svg className="climb-layer" width={width} height={layout.total} aria-hidden="true">
          {/* the path stops short of chapter names and of see-through drawings */}
          <mask id="gaps" maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={layout.total}>
            <rect width={width} height={layout.total} fill="#fff" />
            {layout.stops.map(s => <circle key={s.j.id} cx={s.x} cy={s.y} r={medal * (artFor(s.j).framed ? 0.4 : 0.52)} />)}
            {layout.zones.map(z => <rect key={z.zone.id} x={width / 2 - nameW(z.zone.name) / 2} y={z.y - 30} width={nameW(z.zone.name)} height="58" rx="20" />)}
          </mask>
          <g mask="url(#gaps)">
          <path d={pathThrough(layout.stops, width / 2, layout.total - 376)} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeDasharray="1 14" strokeLinecap="round" />
          <path d={pathThrough(reached, width / 2, layout.total - 376)} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
          </g>
        </svg>
        {layout.zones.map(({ zone, y }) => (
          <div key={zone.id} className={`zone-name ${zone.dark ? 'dark' : ''}`} style={{ top: y - 24 }}><h2>{zone.name}</h2></div>
        ))}
        {layout.stops.map(s => (
          <Stop key={s.j.id} s={s} scale={scale} medal={medal} textW={textW} onPick={onPick}
            open={unlocked.includes(s.j.id)} visited={visited.includes(s.j.id)} next={next?.id === s.j.id} />
        ))}
        <div className="ground">
          <h1>How far is it, Athena?</h1>
          <p>Start at home. Climb to the edge of everything.</p>
          {next && <button className="btn go" onClick={() => onPick(next.id)}>Go to: {next.short}</button>}
        </div>
      </div>
    </div>
  );
}

// ─── router — trips live at #/id so the browser's back button works ────────
const idFromHash = () => { try { return decodeURIComponent(location.hash.replace(/^#\/?/, '')) || null; } catch { return null; } };

function App() {
  const [version, setVersion] = AS(0);
  const refresh = AC(() => setVersion(v => v + 1), []);
  const scale = AM(() => buildScale(), [version]);
  const journeys = AM(() => deriveJourneys(scale), [scale]);
  const unlocked = AM(() => loadUnlocked(scale), [scale, version]);
  const visited = AM(() => loadVisited(scale), [scale, version]);
  const [pick, setPick] = AS(idFromHash);
  const [optionsOpen, setOptionsOpen] = AS(false);
  const last = AR(null);

  AE(() => {
    const onHash = () => setPick(idFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = id => { location.hash = id ? `/${encodeURIComponent(id)}` : '/'; };

  const journey = pick && unlocked.includes(pick) ? journeys.find(j => j.id === pick) : null;
  if (journey) last.current = journey.id;

  return (
    <>
      {journey
        ? <JourneyView
            key={journey.id} journey={journey} scale={scale}
            nextJourney={journeys[journeys.indexOf(journey) + 1] || null}
            onGo={go} onBack={() => go(null)}
            onArrived={() => { completeTrip(scale, journey.id); refresh(); }}
          />
        : <Climb journeys={journeys} scale={scale} unlocked={unlocked} visited={visited}
            focusId={last.current} onPick={go} onOpenOptions={() => setOptionsOpen(true)} />}
      {optionsOpen && <OptionsModal scale={scale} onClose={() => setOptionsOpen(false)} onChange={refresh} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
