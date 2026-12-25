// Dev portal — edit destinations, add custom, reset.

const { useState: OS, useEffect: OE, useRef: OR } = React;

function OptionsModal({ scale, onClose, onChange }) {
  const [overrides, setOverrides] = OS(() => loadOverrides());
  const [picker, setPicker] = OS(null);  // {pos, onPick, title}

  OE(() => {
    const onKey = e => { if (e.key === 'Escape') (picker ? setPicker(null) : onClose()); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picker, onClose]);

  function patch(p) {
    const next = { ...overrides, ...p };
    setOverrides(next);
    saveOverrides(next);
    onChange();
  }
  function editEntry(id, field, value) {
    const byId = { ...(overrides.byId || {}) };
    byId[id] = { ...(byId[id] || {}), [field]: value };
    // Auto-recalc miles if both from/to are present and a geo coord changed
    if (field === 'from' || field === 'to') {
      const def = DEFAULT_SCALE.find(s => s.id === id);
      if (def && def.mapId === 'geo') {
        const merged = { ...def, ...byId[id] };
        if (merged.from && merged.to) {
          byId[id].miles = haversineMi(merged.from, merged.to);
        }
      }
    }
    patch({ byId });
  }
  function addCustom() {
    const custom = [ ...(overrides.custom || []) ];
    const id = 'custom_' + Date.now();
    custom.push({
      id, label: 'New place', short: 'New', miles: 1, mapId: 'geo',
      from: HOME, to: [HOME[0] + 0.02, HOME[1] + 0.01],
      fromLabel: 'home', toLabel: 'New place',
      zoom: 13, photo: null, fact: '', mode: 'drive',
    });
    patch({ custom });
  }
  function removeCustom(id) {
    const custom = (overrides.custom || []).filter(c => c.id !== id);
    patch({ custom });
  }
  function resetAll() {
    if (confirm('Reset every destination and unlock state to defaults?')) {
      resetOverrides(); resetUnlocks(); setOverrides({}); onChange();
    }
  }
  function unlockAllNow() { unlockAll(scale); onChange(); }

  const customEntries = overrides.custom || [];

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18,
    }}>
      <div role="dialog" aria-modal="true" aria-label="Dev portal" onClick={e => e.stopPropagation()} style={{
        width: 'min(900px, 100%)', maxHeight: '92vh',
        background: '#f4ecd8', borderRadius: 22,
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
      }}>
        <div style={{ padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e0d3a8' }}>
          <div>
            <div style={{ fontFamily: "'Grandstander', sans-serif", fontWeight: 800, fontSize: 24, color: '#1d2447' }}>Dev portal</div>
            <div style={{ fontSize: 13, color: '#3e4675' }}>edit distances, coordinates, modes, photos · add your own</div>
          </div>
          <button onClick={onClose} style={{
            padding: '8px 14px', borderRadius: 999, fontSize: 14, fontWeight: 800,
            background: '#1d2447', color: '#fff',
          }}>Done</button>
        </div>

        <div style={{ padding: '10px 14px 8px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #e0d3a8' }}>
          <button onClick={addCustom}     style={btnPrimary}>+ Add destination</button>
          <button onClick={unlockAllNow}  style={btnSecondary}>🔓 Unlock all</button>
          <button onClick={resetAll}      style={btnDanger}>↺ Reset to defaults</button>
          <a href="locations.html" target="_blank" rel="noopener" style={{ marginLeft: 'auto', fontSize: 12, color: '#3e4675', textDecoration: 'underline' }}>
            view locations.html →
          </a>
        </div>

        <div style={{ overflow: 'auto', padding: '8px 14px 18px', flex: 1 }}>
          <FamilyPlaces />
          {DEFAULT_SCALE.map(def => {
            const live = scale.find(s => s.id === def.id) || def;
            const od = (overrides.byId && overrides.byId[def.id]) || {};
            return (
              <Row
                key={def.id} def={def} live={live} override={od}
                onEdit={(f, v) => editEntry(def.id, f, v)}
                onPick={(field, init) => setPicker({
                  pos: init, title: `Pick ${field.replace(/_/g, ' ')} for ${live.short}`,
                  onPick: (latlng) => { editEntry(def.id, field, latlng); setPicker(null); },
                })}
              />
            );
          })}
          {customEntries.length > 0 && (
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#3e4675', margin: '14px 0 4px' }}>
              custom additions
            </div>
          )}
          {customEntries.map((c, i) => (
            <Row
              key={c.id} def={c} live={c} override={c} custom
              onEdit={(f, v) => {
                const custom = [...(overrides.custom || [])];
                custom[i] = { ...custom[i], [f]: v };
                if ((f === 'from' || f === 'to') && custom[i].mapId === 'geo' && custom[i].from && custom[i].to) {
                  custom[i].miles = haversineMi(custom[i].from, custom[i].to);
                }
                patch({ custom });
              }}
              onPick={(field, init) => setPicker({
                pos: init, title: `Pick ${field} for ${c.short}`,
                onPick: (latlng) => {
                  const custom = [...(overrides.custom || [])];
                  custom[i] = { ...custom[i], [field]: latlng };
                  if (custom[i].mapId === 'geo' && custom[i].from && custom[i].to) {
                    custom[i].miles = haversineMi(custom[i].from, custom[i].to);
                  }
                  patch({ custom });
                  setPicker(null);
                },
              })}
              onRemove={() => removeCustom(c.id)}
            />
          ))}
        </div>
      </div>
      {picker && (
        <MapPicker
          initial={picker.pos}
          title={picker.title}
          onPick={picker.onPick}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

const btnPrimary   = { padding: '8px 14px', borderRadius: 999, fontSize: 14, fontWeight: 800, background: '#e96b4a', color: '#fff', whiteSpace: 'nowrap' };
const btnSecondary = { padding: '8px 14px', borderRadius: 999, fontSize: 14, fontWeight: 800, background: '#ebe0c4', color: '#1d2447', whiteSpace: 'nowrap' };
const btnDanger    = { padding: '8px 14px', borderRadius: 999, fontSize: 14, fontWeight: 800, background: 'transparent', color: '#a33024', border: '1.5px solid #a33024', whiteSpace: 'nowrap' };
const inputStyle   = {
  width: '100%', padding: '6px 8px', borderRadius: 8,
  border: '1.5px solid #d8c9a2', background: '#fff', fontSize: 13,
  fontFamily: 'inherit', color: '#1d2447',
};

// Text you can freely type in: only complete, valid values are saved, and leaving
// the field puts the last good value back.
function DraftInput({ value, parse, onCommit, ...rest }) {
  const [draft, setDraft] = OS(null);
  const bad = draft !== null && parse(draft) === undefined;
  return (
    <input
      {...rest} value={draft ?? value} aria-invalid={bad}
      style={{ ...rest.style, ...(bad ? { borderColor: '#a33024' } : null) }}
      onChange={e => {
        setDraft(e.target.value);
        const v = parse(e.target.value);
        if (v !== undefined) onCommit(v);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
const parseMiles = str => { const n = Number(str); return str.trim() && n > 0 && isFinite(n) ? n : undefined; };
const parseZoom = str => { const n = Number(str); return str.trim() && Number.isInteger(n) && n >= 1 && n <= 19 ? n : undefined; };
const parseLatLon = str => {
  const p = str.split(',').map(x => (x.trim() ? Number(x) : NaN));
  return p.length === 2 && p.every(isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 ? p : undefined;
};

function Row({ def, live, override, onEdit, onPick, custom, onRemove }) {
  const [open, setOpen] = OS(false);
  const mapId = live.mapId || def.mapId;
  const isGeo = mapId === 'geo';
  const mode = live.mode || def.mode || 'walk';

  return (
    <div style={{
      background: '#fff7e3', borderRadius: 14, padding: '10px 12px',
      marginTop: 8, border: custom ? '1.5px dashed #b86a8a' : '1px solid #e0d3a8',
    }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <input aria-label="long name" value={live.label || ''} onChange={e => onEdit('label', e.target.value)} style={{ ...inputStyle, fontWeight: 800, fontSize: 14 }} />
        </div>
        <input aria-label="short name" value={live.short || ''} onChange={e => onEdit('short', e.target.value)} placeholder="short" style={{ ...inputStyle, width: 110 }} />
        <DraftInput aria-label="miles" value={String(live.miles ?? '')} parse={parseMiles} onCommit={v => onEdit('miles', v)} style={{ ...inputStyle, width: 90 }} />
        <span style={{ fontSize: 11, color: '#3e4675', fontWeight: 700, width: 16 }}>mi</span>
        <select aria-label="travel mode" value={mode} onChange={e => onEdit('mode', e.target.value)} style={{
          ...inputStyle, width: 100, padding: '6px 8px',
        }}>
          {Object.keys(MODES).map(k => <option key={k} value={k}>{MODES[k].label}</option>)}
        </select>
        <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="more fields" style={{
          padding: '6px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800,
          background: '#ebe0c4', color: '#1d2447',
        }}>{open ? '−' : '⋯'}</button>
        {custom && (
          <button onClick={onRemove} aria-label="remove this place" style={{
            padding: '6px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800,
            background: 'transparent', color: '#a33024', border: '1px solid #a33024',
          }}>×</button>
        )}
      </div>

      {open && (
        <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          {isGeo && (
            <>
              <LatLonField
                label="from"
                value={live.from}
                onChange={v => onEdit('from', v)}
                onPick={() => onPick('from', live.from || HOME)}
              />
              <LatLonField
                label="to"
                value={live.to}
                onChange={v => onEdit('to', v)}
                onPick={() => onPick('to', live.to || HOME)}
              />
              <Labeled label="from label">
                <input value={live.fromLabel || ''} onChange={e => onEdit('fromLabel', e.target.value)} style={inputStyle} />
              </Labeled>
              <Labeled label="to label">
                <input value={live.toLabel || ''} onChange={e => onEdit('toLabel', e.target.value)} style={inputStyle} />
              </Labeled>
              <Labeled label="zoom">
                <DraftInput value={String(live.zoom ?? 12)} parse={parseZoom} onCommit={v => onEdit('zoom', v)} style={inputStyle} />
              </Labeled>
            </>
          )}
          <Labeled label="photo path">
            <input value={live.photo || ''} onChange={e => onEdit('photo', e.target.value)} style={inputStyle} placeholder="assets/…" />
          </Labeled>
          <Labeled label="fun fact">
            <input value={live.fact || ''} onChange={e => onEdit('fact', e.target.value)} style={inputStyle} />
          </Labeled>
        </div>
      )}
    </div>
  );
}

function LatLonField({ label, value, onChange, onPick }) {
  const v = (value || []).join(', ');
  return (
    <div>
      <div style={{ fontSize: 11, color: '#3e4675', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 3 }}>{label} lat, lon</div>
      <div style={{ display: 'flex', gap: 4 }}>
        <DraftInput aria-label={`${label} latitude, longitude`} value={v} parse={parseLatLon} onCommit={onChange} style={{ ...inputStyle, flex: 1 }} />
        <button onClick={onPick} title="pick on map" aria-label={`pick ${label} on map`} style={{
          padding: '6px 8px', borderRadius: 8, fontSize: 14,
          background: '#1d2447', color: '#fff', border: 'none', cursor: 'pointer',
        }}>📍</button>
      </div>
    </div>
  );
}

function Labeled({ label, children }) {
  return (
    <label style={{ display: 'block', fontSize: 11, color: '#3e4675', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
      <div style={{ marginBottom: 3 }}>{label}</div>
      {children}
    </label>
  );
}

// ─── Map picker popup ──────────────────────────────────────────────────────
function MapPicker({ initial, title, onPick, onClose }) {
  const ref = OR(null);
  const mapRef = OR(null);
  const markerRef = OR(null);
  const [pos, setPos] = OS(initial || HOME);

  OE(() => {
    if (!ref.current || !window.L) return;
    const L = window.L;
    const m = L.map(ref.current, {
      center: initial || HOME,
      zoom: 13,
    });
    m.attributionControl.setPrefix(false);
    L.tileLayer(TILES, { maxZoom: 19, attribution: TILE_CREDIT }).addTo(m);
    mapRef.current = m;
    const icon = L.divIcon({
      className: '', html: `<div style="
        width:22px; height:22px; border-radius:50%; background:#e96b4a;
        border:3px solid #fff; box-shadow:0 2px 6px rgba(0,0,0,0.4);
        transform:translate(-50%, -50%);
      "></div>`, iconSize: [0, 0],
    });
    markerRef.current = L.marker(initial || HOME, { icon, draggable: true }).addTo(m);
    markerRef.current.on('drag', e => {
      const ll = e.target.getLatLng(); setPos([ll.lat, ll.lng]);
    });
    m.on('click', e => {
      markerRef.current.setLatLng(e.latlng);
      setPos([e.latlng.lat, e.latlng.lng]);
    });
    return () => m.remove();
  }, []);

  return (
    <div onClick={e => { e.stopPropagation(); onClose(); }} style={{
      position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18,
    }}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()} style={{
        width: 'min(700px, 100%)', maxHeight: '92vh',
        background: '#fff', borderRadius: 18, overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 24px 60px rgba(0,0,0,0.4)',
      }}>
        <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #ddd' }}>
          <div>
            <div style={{ fontFamily: "'Grandstander', sans-serif", fontWeight: 800, fontSize: 18, color: '#1d2447' }}>{title}</div>
            <div style={{ fontSize: 12, color: '#3e4675' }}>click anywhere on the map · drag the pin to fine-tune</div>
          </div>
          <button onClick={onClose} style={{
            padding: '6px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700,
            background: '#ebe0c4', color: '#1d2447',
          }}>Cancel</button>
        </div>
        <div ref={ref} style={{ width: '100%', height: 420, background: '#dde3ea' }} />
        <div style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderTop: '1px solid #ddd' }}>
          <div className="mono" style={{ fontSize: 13, color: '#1d2447' }}>
            {pos[0].toFixed(5)}, {pos[1].toFixed(5)}
          </div>
          <button onClick={() => onPick(pos)} style={{
            padding: '10px 18px', borderRadius: 999, fontSize: 14, fontWeight: 800,
            background: '#e96b4a', color: '#fff',
          }}>Use this point</button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { OptionsModal });

// Family places: a grown-up signs in once per device. The page reloads to use them.
function FamilyPlaces() {
  const [msg, setMsg] = OS('');
  const have = window.familyPlaces.have();
  async function submit(e) {
    e.preventDefault();
    const f = e.target;
    setMsg('Loading…');
    try { await window.familyPlaces.load(f.email.value.trim(), f.password.value); location.reload(); }
    catch (err) { setMsg(err.message); }
  }
  const field = { ...inputStyle, flex: '1 1 180px', minHeight: 48, fontSize: 16 };
  const button = { ...btnSecondary, minHeight: 48 };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', background: '#fff7e3', border: '1px solid #e0d3a8', borderRadius: 14, padding: 12, marginTop: 8 }}>
      <div style={{ flex: '1 1 100%', fontWeight: 800, color: '#1d2447' }}>
        {have ? 'This device shows your family places.' : 'Family places: sign in to show your own home and town trips.'}
      </div>
      {have
        ? <button type="button" style={button} onClick={() => { window.familyPlaces.forget(); location.reload(); }}>Remove them from this device</button>
        : <>
            <input name="email" type="email" required autoComplete="username" aria-label="email" placeholder="email" style={field} />
            <input name="password" type="password" required autoComplete="current-password" aria-label="password" placeholder="password" style={field} />
            <button type="submit" style={button}>Sign in</button>
          </>}
      {msg && <div role="status" style={{ flex: '1 1 100%', fontSize: 13, color: '#a33024' }}>{msg}</div>}
    </form>
  );
}
