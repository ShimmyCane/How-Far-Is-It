// A trip: the big scene, how many smaller trips fit inside it, and the controls.

const { useState: JS, useEffect: JE, useRef: JR, useMemo: JM } = React;

const PACES = [
  { label: 'Slow', stretch: 2.2 },
  { label: 'Medium', stretch: 1 },
  { label: 'Fast', stretch: 0.4 },
];
// The little one-trip loop never runs faster than this, however many trips fit.
// Thousands of loops a second would only flicker.
const MAX_LOOPS_PER_SEC = 0.7;
const MAX_DOTS = 100;

// Whole numbers of trips per dot: 1, 2, 5, 10, 20, 50 …
function tripsPerDot(total) {
  if (total <= MAX_DOTS) return 1;
  for (let p = 1; ; p *= 10) for (const m of [1, 2, 5]) if (total / (p * m) <= MAX_DOTS) return p * m;
}

const Dots = React.memo(function Dots({ count, on, size }) {
  return <div className="dots" aria-hidden="true" style={{ '--d': `${size}px` }}>{Array.from({ length: count }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</div>;
});

function JourneyView({ journey, scale, nextJourney, onGo, onBack, onArrived }) {
  const total = journey.miles;
  const [miles, setMiles] = JS(0);
  const [loop, setLoop] = JS(0);
  const [running, setRunning] = JS(() => !reducedMotion());
  const [paceIx, setPaceIx] = JS(1);
  const [unitIdx, setUnitIdx] = JS(journey.defaultUnitIdx);
  const [arrival, setArrival] = JS(false);
  const at = JR(0);         // the true position; state mirrors it for drawing
  const arrived = JR(false);

  const unit = scale[Math.min(unitIdx, journey.idx - 1)] || scale[0];
  const trips = total / unit.miles;
  const word = n => (unit.id === 'steps' ? (n === 1 ? 'step' : 'steps') : (n === 1 ? 'trip' : 'trips'));
  const seconds = Math.max(7, Math.min(16, total / scale[journey.defaultUnitIdx].miles * 1.6)) * PACES[paceIx].stretch;
  const loopsPerSec = trips / seconds;
  const synced = loopsPerSec <= MAX_LOOPS_PER_SEC;
  const done = miles >= total;

  function moveTo(m) {
    at.current = Math.max(0, Math.min(total, m));
    setMiles(at.current);
    if (at.current >= total) {
      setRunning(false);
      if (!arrived.current) { arrived.current = true; setArrival(true); onArrived(); }
    } else arrived.current = false;
  }
  const move = JR(moveTo);
  move.current = moveTo;

  JE(() => {
    if (!running) return;
    let raf, last;
    const tick = now => {
      // a tab in the background comes back with a huge gap; don't leap
      const dt = last === undefined ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!synced) setLoop(l => (l + dt * MAX_LOOPS_PER_SEC) % 1);
      move.current(at.current + total * dt / seconds);
      if (at.current < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, seconds, synced, total]);

  function again() { setArrival(false); moveTo(0); setRunning(!reducedMotion()); }
  function oneMore() {
    // The 1e-6 keeps rounding from landing on the trip we are already at. A last sliver
    // of a trip (6.04 steps) counts as already there.
    setRunning(false);
    const next = Math.floor(at.current / unit.miles + 1e-6) + 1;
    moveTo(next >= trips - 0.05 ? total : next * unit.miles);
  }

  const overall = miles / total;
  const tripsDone = done ? trips : Math.floor(miles / unit.miles + 1e-6);
  const perDot = tripsPerDot(trips);
  const dotCount = Math.max(1, Math.ceil(trips / perDot - 0.05));
  const phase = done ? 1 : (miles / unit.miles) % 1;

  const stops = JM(() => stopsFor(journey, scale), [journey, scale]);
  const passing = [...stops].reverse().find(s => overall >= s.at && overall < s.at + 0.13);
  const times = JM(() => realTimes(total), [total]);
  const countText = fmtTrips(tripsDone);

  return (
    <div className={`trip ${journey.zone.dark ? 'dark' : ''}`} style={{ '--sky': journey.zone.sky, '--accent': journey.color }}>
      <header className="trip-head">
        <button className="btn" onClick={onBack}>← Map</button>
        <div>
          <h1>{journey.label}</h1>
          <p>{fmtMiles(total)}{fmtLightYears(total) ? `, or ${fmtLightYears(total)}` : ''}</p>
        </div>
      </header>

      <div className="stage">
        <TripScene journey={journey} progress={overall} />
        {passing && !done && <div className="passing" key={passing.label}>{passing.label[0].toUpperCase() + passing.label.slice(1)}</div>}
      </div>

      <aside className="ledger">
        <div>
          <div className={`big-count ${countText.length > 6 ? 'long' : ''}`}>{countText}</div>
          <div className="of">of {fmtTrips(trips)} {unit.id === 'steps' ? 'steps' : `× ${unit.short}`}</div>
          <Dots count={dotCount} on={done ? dotCount : Math.floor(tripsDone / perDot)} size={dotCount > 60 ? 13 : dotCount > 24 ? 17 : 24} />
          <div className="dots-key">Each dot is {perDot === 1 ? `one ${word(1)}` : `${fmt(perDot)} ${word(2)}`}.</div>
        </div>

        <div className="unit">
          <div className="unit-row">
            <button className="round" aria-label="Count with something smaller" disabled={unitIdx <= 0} onClick={() => setUnitIdx(unitIdx - 1)}>−</button>
            <div><strong>{unit.short}</strong><span>one {word(1)} is {fmtMiles(unit.miles)}</span></div>
            <button className="round" aria-label="Count with something bigger" disabled={unitIdx >= journey.idx - 1} onClick={() => setUnitIdx(unitIdx + 1)}>+</button>
          </div>
          <div className="loop"><TripScene journey={unit} progress={synced ? phase : loop} mini /></div>
          <div className="unit-note">{synced ? `This is one ${word(1)}.` : `Going so fast we pass about ${fmtTrips(loopsPerSec)} ${word(Number(fmtTrips(loopsPerSec)))} every second!`}</div>
        </div>

        <div className="real">
          <h2>For real, it would take</h2>
          <dl>{times.map(s => <React.Fragment key={s.id}><dt>{s.label}</dt><dd>{fmtDuration(s.hours)}</dd></React.Fragment>)}</dl>
        </div>
      </aside>

      <div className="controls">
        <button className="btn go play" onClick={() => (done ? again() : setRunning(r => !r))}>{done ? 'Again' : running ? 'Pause' : 'Play'}</button>
        <button className="btn" onClick={oneMore} disabled={done}>+1 {word(1)}</button>
        <div className="track">
          <input type="range" min="0" max="1000" value={Math.round(overall * 1000)} aria-label="Move along the trip" style={{ '--p': `${overall * 100}%` }}
            aria-valuetext={`${fmtMiles(miles)} of ${fmtMiles(total)}`}
            onChange={e => { setRunning(false); moveTo(e.target.value / 1000 * total); }} />
          {stops.map(s => <b key={s.label} style={{ left: `calc(14px + ${s.at} * (100% - 28px))` }} title={s.label} />)}
        </div>
        <div className="speeds" role="group" aria-label="Speed">
          {PACES.map((p, i) => <button key={p.label} aria-pressed={i === paceIx} onClick={() => setPaceIx(i)}>{p.label}</button>)}
        </div>
      </div>

      {arrival && <ArrivalOverlay journey={journey} unit={unit} trips={trips} nextJourney={nextJourney}
        onClose={() => setArrival(false)} onAgain={again} onMap={onBack} onNext={() => onGo(nextJourney.id)} />}
    </div>
  );
}

Object.assign(window, { JourneyView });
