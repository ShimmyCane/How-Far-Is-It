// Scale chain — built from window.LOCATIONS (see locations.js).
// HOME = window.HOME. Edit locations.js (or use the Dev portal) to customize.

const HOME = window.HOME || [34.0537, -118.2427];

// Travel modes — which little traveler is drawn.
const MODES = {
  walk:   { label: 'walk' },
  drive:  { label: 'drive' },
  fly:    { label: 'fly' },
  rocket: { label: 'rocket' },
};

const DEFAULT_SCALE = window.LOCATIONS || [];


// ─── load / save user overrides ────────────────────────────────────────────
const STORAGE_KEY = 'shimmy.scale.v3';
const UNLOCK_KEY = 'shimmy.unlocked.v3';

function loadOverrides() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}
function saveOverrides(o) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(o));
}
function resetOverrides() {
  localStorage.removeItem(STORAGE_KEY);
}

function haversineMi(a, b) {
  const R = 3959;
  const lat1 = a[0] * Math.PI / 180, lat2 = b[0] * Math.PI / 180;
  const dLat = lat2 - lat1;
  const dLon = (b[1] - a[1]) * Math.PI / 180;
  const x = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// Build the live SCALE from defaults + overrides + custom additions.
// overrides shape: { byId: {id: {...fields}}, custom: [scaleEntries], removed: [ids] }
function buildScale(overrides = loadOverrides()) {
  const byId = overrides.byId || {};
  const custom = overrides.custom || [];
  const removed = overrides.removed || [];
  let arr = DEFAULT_SCALE
    .filter(s => !removed.includes(s.id))
    .map(s => {
      const merged = { ...s, ...(byId[s.id] || {}) };
      // For geo entries, recalc miles from straight-line distance if endpoints look edited
      // and the entry didn't carry a miles override.
      if (merged.mapId === 'geo' && merged.from && merged.to && !(byId[s.id] && 'miles' in byId[s.id])) {
        const wasEdited = byId[s.id] && (byId[s.id].from || byId[s.id].to);
        if (wasEdited) merged.miles = haversineMi(merged.from, merged.to);
      }
      return merged;
    })
    .concat(custom.map(s => ({ ...s, custom: true })))
    // a blank or zero distance (easy to type in the Dev portal) would divide by zero
    .map(s => (s.miles > 0 && isFinite(s.miles) ? s
      : { ...s, miles: DEFAULT_SCALE.find(d => d.id === s.id)?.miles || 1 }));
  arr.sort((a, b) => a.miles - b.miles);
  return arr;
}

// The first smaller place that fits at least twice. Its neighbor is often almost
// the same size ("1.1 trips to the park"), which is not a useful comparison.
function bestUnitIdx(scale, idx) {
  for (let i = idx - 1; i >= 0; i--) if (scale[idx].miles / scale[i].miles >= 2) return i;
  return Math.max(0, idx - 1);
}

function deriveJourneys(scale) {
  return scale
    .map((s, idx) => ({
      ...s,
      idx,
      defaultUnitIdx: bestUnitIdx(scale, idx),
      color: s.color || '#3a6fb8',
      blurb: s.blurb || '',
      zone: zoneFor(s.miles),
    }))
    .filter(s => s.id !== 'steps');
}

// ─── zones — the chapters of the climb, by distance ────────────────────────
// `sky` is the background color of the climb there; `dark` flips text to light.
const ZONES = [
  { id: 'home',     below: 0.1,     name: 'Around the house',  sky: '#ffc06a' },
  { id: 'town',     below: 40,      name: 'Around town',       sky: '#a9dcc0' },
  { id: 'world',    below: 1e5,     name: 'Around the world',  sky: '#5cb8ea' },
  { id: 'near',     below: 1e7,     name: 'Off the planet',    sky: '#2458b8', dark: true },
  { id: 'solar',    below: 1e11,    name: 'The solar system',  sky: '#26246f', dark: true },
  { id: 'stars',    below: 5e16,    name: 'The stars',         sky: '#160f40', dark: true },
  { id: 'galaxy',   below: 1e20,    name: 'The galaxies',      sky: '#35124f', dark: true },
  { id: 'universe', below: Infinity, name: 'The whole universe', sky: '#4a1030', dark: true },
];
function zoneFor(miles) { return ZONES.find(z => miles < z.below) || ZONES[ZONES.length - 1]; }

// ─── things you pass on the way ────────────────────────────────────────────
// Hand-written `stops`, topped up with smaller places from the list
// ("as far as the Moon"), so custom destinations get stops too.
function stopsFor(journey, scale) {
  const own = (journey.stops || []).map(s => ({ at: s.miles / journey.miles, miles: s.miles, label: s.label }));
  const out = own.filter(s => s.at > 0 && s.at < 1);
  if (!own.length) {
    for (let i = scale.length - 1; i > 0 && out.length < 3; i--) {
      const at = scale[i].miles / journey.miles;
      if (at > 0.03 && at < 0.93 && !out.some(o => Math.abs(o.at - at) < 0.08)) {
        out.push({ at, miles: scale[i].miles, label: `as far as: ${scale[i].short}` });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

// ─── how long would it really take? ────────────────────────────────────────
const LIGHT_YEAR_MI = 5.878625e12;
const REAL_SPEEDS = [
  { id: 'snail', label: 'a snail',      mph: 0.03,  min: 0,    max: 1 },
  { id: 'walk',  label: 'walking',      mph: 3,     min: 0,    max: 3e4 },
  { id: 'run',   label: 'running',      mph: 7,     min: 0,    max: 1 },
  { id: 'bike',  label: 'biking',       mph: 10,    min: 1,    max: 100 },
  { id: 'car',   label: 'a car',        mph: 60,    min: 1,    max: 1e8 },
  { id: 'jet',   label: 'a jet',        mph: 550,   min: 100,  max: 1e10 },
  { id: 'probe', label: 'the Voyager probe', mph: 38000, min: 1e5, max: Infinity },
  { id: 'light', label: 'light',        mph: 186282.4 * 3600, min: 2e4, max: Infinity },
];
function realTimes(miles) {
  return REAL_SPEEDS.filter(s => miles >= s.min && miles < s.max)
    .map(s => ({ ...s, hours: miles / s.mph }));
}
function fmtDuration(hours) {
  const sec = hours * 3600;
  const say = (n, u) => {
    const r = n < 10 ? Math.round(n * 10) / 10 : sigfig(n);
    return `${fmt(r)} ${u}${r === 1 ? '' : 's'}`;
  };
  if (sec < 1) return 'less than a second';
  if (sec < 90) return say(Math.round(sec), 'second');
  if (sec < 5400) return say(Math.round(sec / 60), 'minute');
  if (hours < 36) return say(hours, 'hour');
  if (hours < 24 * 60) return say(Math.round(hours / 24), 'day');
  if (hours < 24 * 365.25) return say(Math.round(hours / 24 / 30.44), 'month');
  return say(hours / 24 / 365.25, 'year');
}

// ─── unlock + visited state ────────────────────────────────────────────────
// Storage keeps only the ids that were opened. Everything smaller than the
// farthest one is open too, so adding a new place in the middle of the list
// never locks someone out of a trip they had already reached.
// The first town trip is open from the start, whichever list is in use.
const FIRST_UNLOCKS = ['bedroom', 'attic', 'grand_park', (window.OWN_PLACES || [])[0]].filter(Boolean);
const VISITED_KEY = 'shimmy.visited.v1';
// the list as it was before visits were recorded; used once, to carry progress over
const PRE_VISITED_IDS = ['bedroom', 'attic', ...(window.OWN_PLACES || []), 'sequoia',
  'hawaii', 'dalian', 'earth_loop', 'moon', 'sun', 'mars', 'jupiter', 'saturn', 'pluto',
  'proxima', 'galaxy', 'andromeda'];

function readList(key) {
  try {
    const u = JSON.parse(localStorage.getItem(key));
    return Array.isArray(u) ? u : null;
  } catch { return null; }
}
function writeList(key, arr) {
  try { localStorage.setItem(key, JSON.stringify(arr)); } catch {}
}
function storedUnlocks() {
  const u = readList(UNLOCK_KEY);
  return u && u.length ? u : FIRST_UNLOCKS;
}
function farthestIdx(scale) {
  const ids = storedUnlocks();
  return scale.reduce((max, s, i) => (!s.custom && ids.includes(s.id) ? i : max), 0);
}
function loadUnlocked(scale) {
  const max = farthestIdx(scale);
  return scale.filter((s, i) => s.id !== 'steps' && (s.custom || i <= max)).map(s => s.id);
}
function loadVisited(scale) {
  const v = readList(VISITED_KEY);
  if (v) return v;
  if (!readList(UNLOCK_KEY)) return [];
  const max = farthestIdx(scale);
  const carried = PRE_VISITED_IDS.filter(id => {
    const i = scale.findIndex(s => s.id === id);
    return i >= 0 && i < max;
  });
  writeList(VISITED_KEY, carried);
  return carried;
}
// Record a finished trip and open the next place up.
function completeTrip(scale, id) {
  const visited = loadVisited(scale);
  if (!visited.includes(id)) writeList(VISITED_KEY, [...visited, id]);
  const ix = scale.findIndex(s => s.id === id);
  const next = ix < 0 ? null : scale.slice(ix + 1).find(s => !s.custom);
  const ids = storedUnlocks();
  if (next && !ids.includes(next.id)) writeList(UNLOCK_KEY, [...ids, next.id]);
}
function unlockAll(scale) {
  loadVisited(scale);  // settle carried-over visits before everything counts as open
  if (!readList(VISITED_KEY)) writeList(VISITED_KEY, []);
  writeList(UNLOCK_KEY, scale.map(s => s.id));
}
function resetUnlocks() {
  localStorage.removeItem(UNLOCK_KEY);
  localStorage.removeItem(VISITED_KEY);
}

// ─── formatting ────────────────────────────────────────────────────────────
// 3 significant figures; from a million up, numbers get short-scale words.

function sigfig(n, sig = 3) {
  if (!isFinite(n) || n === 0) return n;
  const mag = Math.floor(Math.log10(Math.abs(n)));
  const factor = Math.pow(10, sig - 1 - mag);
  return Math.round(n * factor) / factor;
}

const BIG_UNITS = [
  [1e30, 'nonillion'],
  [1e27, 'octillion'],
  [1e24, 'septillion'],
  [1e21, 'sextillion'],
  [1e18, 'quintillion'],
  [1e15, 'quadrillion'],
  [1e12, 'trillion'],
  [1e9,  'billion'],
  [1e6,  'million'],
];

function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return String(sigfig(n));
  if (n < 1e6) return Math.round(n < 1e4 ? n : sigfig(n)).toLocaleString('en-US');
  const r = sigfig(n);  // round first so 999,999,999 becomes "1 billion"
  const [value, name] = BIG_UNITS.find(([v]) => r >= v);
  return `${sigfig(r / value)} ${name}`;
}

function fmtMiles(m) {
  if (m <= 0) return '0 mi';
  if (m < 0.1) {
    const feet = m * 5280;
    return `${feet < 10 ? Math.round(feet * 10) / 10 : Math.round(feet)} ft`;
  }
  return `${fmt(m)} mi`;
}

// A second way to say very big distances. null when miles are enough.
function fmtLightYears(m) {
  const ly = m / LIGHT_YEAR_MI;
  if (ly < 0.5) return null;
  const n = fmt(ly);
  return `${n} light-year${n === '1' ? '' : 's'}`;
}

// How many trips: keep one decimal while numbers are small enough to matter.
function fmtTrips(n) {
  return n < 10 ? String(Math.round(n * 10) / 10) : fmt(Math.round(n));
}

Object.assign(window, {
  HOME, DEFAULT_SCALE, MODES, ZONES, LIGHT_YEAR_MI,
  loadOverrides, saveOverrides, resetOverrides, buildScale, deriveJourneys, bestUnitIdx,
  haversineMi, stopsFor, realTimes, fmtDuration, zoneFor,
  loadUnlocked, loadVisited, completeTrip, unlockAll, resetUnlocks,
  fmt, fmtMiles, fmtLightYears, fmtTrips, sigfig,
});
