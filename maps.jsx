// Street maps for walking and driving trips, via Leaflet. Flights and everything
// off the ground are drawn in scenes.jsx.

const { useEffect: ME, useRef: MR, useState: MS } = React;

// ─── OSRM routing — walking and driving along streets ──────────────────────
const OSRM_BASE = 'https://routing.openstreetmap.de';
async function fetchRoute(mode, from, to) {
  const cacheKey = `shimmy.osrm.${mode}:${from[0].toFixed(5)},${from[1].toFixed(5)}:${to[0].toFixed(5)},${to[1].toFixed(5)}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (e) {}
  const profile = mode === 'walk' ? 'foot' : 'car';
  const routePath = mode === 'walk' ? 'routed-foot' : 'routed-car';
  const url = `${OSRM_BASE}/${routePath}/route/v1/${profile}/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    if (!j.routes || !j.routes[0]) return null;
    const route = {
      coords: j.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distance: j.routes[0].distance,
    };
    try { localStorage.setItem(cacheKey, JSON.stringify(route)); } catch (e) {}
    return route;
  } catch (e) {
    return null;
  }
}

// ─── great-circle sampling (used for long flights) ──────────────────────────
// Unwraps longitudes so polylines crossing the antimeridian don't shoot across.
function unwrapLngs(pts) {
  if (!pts.length) return pts;
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length; i++) {
    let cur = pts[i][1];
    const prev = out[i - 1][1];
    while (cur - prev >  180) cur -= 360;
    while (cur - prev < -180) cur += 360;
    out.push([pts[i][0], cur]);
  }
  return out;
}

function greatCircle(from, to, n = 96) {
  const [lat1, lon1] = from.map(d => d * Math.PI / 180);
  const [lat2, lon2] = to.map(d => d * Math.PI / 180);
  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
  ));
  if (Math.abs(Math.sin(d)) < 1e-9) return [from, to];  // same or exactly opposite points
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = Math.atan2(z, Math.sqrt(x*x + y*y));
    const lon = Math.atan2(y, x);
    pts.push([lat * 180 / Math.PI, lon * 180 / Math.PI]);
  }
  return unwrapLngs(pts);
}

// A path measured by distance, so the traveler moves evenly however the route's
// points are spaced. at(f) gives the position; until(f) the part already covered.
function measured(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + haversineMi(pts[i - 1], pts[i]));
  const total = cum[cum.length - 1];
  const locate = f => {
    const d = Math.max(0, Math.min(1, f)) * total;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < d) i++;
    const k = cum[i] > cum[i - 1] ? (d - cum[i - 1]) / (cum[i] - cum[i - 1]) : 1;
    return [i, [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]];
  };
  return { at: f => locate(f)[1], until: f => { const [i, p] = locate(f); return [...pts.slice(0, i), p]; } };
}

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_CREDIT = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// divIcon takes raw HTML, and labels can be typed in the Dev portal
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

function StreetMap({ journey, progress, compact }) {
  const ref = MR(null);
  const layers = MR(null);
  const [pts, setPts] = MS([journey.from, journey.to]);

  ME(() => {
    let alive = true;
    fetchRoute(journey.mode === 'walk' ? 'walk' : 'drive', journey.from, journey.to).then(route => {
      if (alive && route && route.coords.length > 1) setPts(route.coords);
    });
    return () => { alive = false; };
  }, []);

  ME(() => {
    const L = window.L, el = ref.current;
    const map = L.map(el, {
      zoomControl: !compact, attributionControl: !compact, zoomSnap: 0.25,
      dragging: !compact, scrollWheelZoom: false, doubleClickZoom: !compact,
      touchZoom: !compact, boxZoom: false, keyboard: !compact,
    });
    // needs a view before markers exist in the page
    map.setView(pts[0], journey.zoom ?? 12, { animate: false });
    if (!compact) map.attributionControl.setPrefix(false);
    L.tileLayer(TILES, { maxZoom: 19, attribution: TILE_CREDIT }).addTo(map);
    const icon = html => L.divIcon({ className: '', html, iconSize: [0, 0] });
    const line = L.polyline(pts, { color: '#fff', weight: compact ? 6 : 10, opacity: 0.95 }).addTo(map);
    L.polyline(pts, { color: '#241c46', weight: 3, opacity: 0.55, dashArray: '1 9' }).addTo(map);
    const done = L.polyline([pts[0]], { color: '#e2402c', weight: compact ? 4 : 6 }).addTo(map);
    [[pts[0], journey.fromLabel], [pts[pts.length - 1], journey.toLabel]].forEach(([p, name]) =>
      L.marker(p, { interactive: false, keyboard: false, icon: icon(`<i class="map-dot"></i>${compact ? '' : `<b class="map-pin">${escapeHtml(name)}</b>`}`) }).addTo(map));
    const who = L.marker(pts[0], { interactive: false, keyboard: false, zIndexOffset: 1000, icon: icon('<canvas class="map-traveler" width="96" height="96"></canvas>') }).addTo(map);
    const cv = who.getElement().querySelector('canvas'), c = cv.getContext('2d');
    c.translate(48, journey.mode === 'walk' ? 90 : 72); c.scale(journey.mode === 'walk' ? 42 : 44, journey.mode === 'walk' ? 42 : 44);
    (TRAVELER[journey.mode] || TRAVELER.drive)(c, 0.02, 0);

    const fit = () => {
      map.invalidateSize({ animate: false });
      const pad = Math.min(compact ? 16 : 56, el.clientWidth * 0.2, el.clientHeight * 0.2);
      if (el.clientWidth > 20 && el.clientHeight > 20) map.fitBounds(line.getBounds(), { padding: [pad, pad], animate: false });
    };
    fit();
    layers.current = { who, done, path: measured(pts) };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => { ro.disconnect(); layers.current = null; map.remove(); };
  }, [pts]);

  ME(() => {
    const l = layers.current;
    if (!l) return;
    l.who.setLatLng(l.path.at(progress));
    l.done.setLatLngs(l.path.until(progress));
  }, [progress, pts]);

  return <div ref={ref} className="street-map" role={compact ? undefined : 'img'} aria-label={compact ? undefined : `Map of the trip: ${journey.label}`} />;
}

Object.assign(window, { greatCircle, StreetMap, TILES, TILE_CREDIT });
