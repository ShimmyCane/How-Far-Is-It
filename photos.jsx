// Arrival card shown when a trip finishes.

const { useState: PS, useEffect: PE, useRef: PR } = React;

function drawArrival(c, w, h, t, journey) {
  const m = Math.min(w, h);
  if (journey.zone.dark) starfield(c, w, h, 0, t, 61);
  else for (let i = 0; i < 16; i++) { // sunburst
    const a = i / 16 * TAU + t * 0.05;
    poly(c, [[w / 2, h / 2], [w / 2 + Math.cos(a) * w, h / 2 + Math.sin(a) * w], [w / 2 + Math.cos(a + 0.2) * w, h / 2 + Math.sin(a + 0.2) * w]], 'rgba(255,255,255,0.28)');
  }
  drawArt(c, journey, w / 2, h / 2, m * (artFor(journey).framed ? 0.43 : 0.36), t);
  const r = seeded(12);
  for (let i = 0; i < 26; i++) { // slow confetti
    const x = r() * w, y = ((r() + t * (0.05 + r() * 0.06)) % 1.1) * h;
    c.save(); c.translate(x + Math.sin(t + i) * 8, y); c.rotate(t * (r() - 0.5) * 3 + i); box(c, -4, -2.5, 8, 5, ['#ffd34d', '#d83a26', '#5cb8ea', '#6fbf73', '#fff'][i % 5], 1); c.restore();
  }
}

function ArrivalOverlay({ journey, unit, trips, nextJourney, onClose, onAgain, onMap, onNext }) {
  const [photoOk, setPhotoOk] = PS(true);
  const card = PR(null);
  PE(() => {
    const before = document.activeElement;
    card.current.querySelector('.go').focus({ preventScroll: true });
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') { // keep focus inside the card
        const all = [...card.current.querySelectorAll('button, a')], first = all[0], last = all[all.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (before && before.focus) before.focus(); };
  }, []);

  return (
    <div className="arrive" onClick={onClose}>
      <div className="arrive-card" ref={card} role="dialog" aria-modal="true" aria-labelledby="arrive-title" onClick={e => e.stopPropagation()}>
        <div className="arrive-art">
          {journey.photo && photoOk
            ? <img src={journey.photo} alt={journey.label} onError={() => setPhotoOk(false)} />
            : <Canvas draw={drawArrival} data={journey} />}
        </div>
        <div className="arrive-body">
          <h2 id="arrive-title">We made it! {journey.short[0].toUpperCase() + journey.short.slice(1)}</h2>
          <p className="tally">That was {fmtTrips(trips)} {unit.id === 'steps' ? 'steps' : `× ${unit.short}`}.</p>
          <p>{journey.fact || journey.blurb}</p>
          {journey.links && journey.links.length > 0 && (
            <div className="links">{journey.links.map(l => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</div>
          )}
          {!nextJourney && <p className="tally">There is nothing farther that anyone can see. Tell Baba what else we should map!</p>}
          <div className="arrive-btns">
            {nextJourney ? <button className="btn go" onClick={onNext}>Next stop: {nextJourney.short}</button>
              : <button className="btn go" onClick={onMap}>Look back at the whole climb</button>}
            <button className="btn" onClick={onAgain}>Go again</button>
            {nextJourney && <button className="btn" onClick={onMap}>Map</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ArrivalOverlay });
