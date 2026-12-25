// Locations — the source of truth for every destination.
// Edit this file (or use the in-app Dev portal) to add / change locations.
// Loaded BEFORE journeys.jsx; the app reads window.LOCATIONS for defaults.
//
// Open `locations.html` in a browser to inspect this list with map previews.
//
// Each entry:
//   id        — stable unique key
//   label     — long name shown on the journey page
//   short     — short name shown on cards
//   miles     — distance in miles. The list is sorted by this. Try to keep each
//               entry within ~40x of the one before so the trips stay countable.
//   mapId     — which scene to draw (see scenes.jsx):
//               'steps' | 'indoor' | 'measure' | 'geo' | 'sky' | 'earth'
//               'space' | 'star' | 'galaxy' | 'cosmos'
//   mode      — 'walk' | 'drive' | 'fly' | 'rocket'
//   from, to  — [lat, lon] (geo entries)
//   greatCircle — true for long-distance flights
//   body      — body id for space/star/galaxy/cosmos maps
//   color     — accent color;  blurb — a few words shown under the name
//   photo     — optional image shown on arrival (otherwise the drawing in art.jsx)
//   stops     — [{miles, label}, …]  things you pass on the way
//   fact      — single-sentence fun fact shown on arrival
//   links     — [{label, url}, …]  for the arrival "learn more" section

// The public start is Los Angeles City Hall. This file is public, so it never holds
// where anyone lives. A family's own places come from the family database after sign-in
// (Grown-ups, bottom of the panel) and are kept only in this browser.
window.HOME = [34.0537, -118.2427];

window.LOCATIONS = [
  // — indoors & body —
  {
    id: 'steps', label: 'one step', short: 'step',
    miles: 2.5 / 5280, mapId: 'steps', mode: 'walk',
    fact: 'Each step ≈ 30 inches.',
    links: [],
  },
  {
    id: 'bedroom', label: 'bedroom → bathroom', short: 'bathroom',
    miles: 15 / 5280, mapId: 'indoor', mode: 'walk',
    fromLabel: 'bedroom', toLabel: 'bathroom',
    color: '#cf7a3a', blurb: 'across the hall',
    fact: 'About 15 feet across the upstairs hall.',
    links: [],
  },
  {
    id: 'attic', label: 'attic → front door', short: 'front door',
    miles: 50 / 5280, mapId: 'indoor', mode: 'walk',
    fromLabel: 'attic', toLabel: 'front door',
    color: '#a86a3c', blurb: 'down and out the door',
    fact: 'About 50 feet — out of the attic, down the stairs, out the door.',
    links: [],
  },
  {
    id: 'whale', label: 'nose → tail of a blue whale', short: 'blue whale',
    miles: 90 / 5280, mapId: 'measure', mode: 'walk',
    fromLabel: 'nose',
    toLabel: 'tail',
    color: '#3d7ea6', blurb: 'nose to tail',
    fact: 'The biggest animal that has ever lived. Longer than two school buses.',
    links: [
      { label: 'Blue whale', url: 'https://en.wikipedia.org/wiki/Blue_whale' },
    ],
  },
  {
    id: 'field', label: 'end to end of a football field', short: 'football field',
    miles: 300 / 5280, mapId: 'measure', mode: 'walk',
    fromLabel: 'start',
    toLabel: 'goal line',
    color: '#4f9a4a', blurb: 'goal line to goal line',
    fact: '100 yards. About 120 big steps.',
    links: [
      { label: 'Football field', url: 'https://en.wikipedia.org/wiki/American_football_field' },
    ],
  },

  // — neighborhood / city —
  {
    id: 'grand_park', art: 'park', label: 'City Hall → Grand Park', short: 'Grand Park',
    miles: 0.3, mapId: 'geo', mode: 'walk',
    from: window.HOME, to: [34.0564, -118.2468],
    fromLabel: 'City Hall', toLabel: 'Grand Park',
    zoom: 16,
    color: '#5c9b6e', blurb: 'a walk to the park',
    fact: 'A few minutes on foot to a park with a big fountain.',
    links: [{ label: 'Grand Park', url: 'https://en.wikipedia.org/wiki/Grand_Park' }],
  },
  {
    id: 'union_station', art: 'school', label: 'City Hall → Union Station', short: 'Union Station',
    miles: 0.6, mapId: 'geo', mode: 'walk',
    from: window.HOME, to: [34.0562, -118.2365],
    fromLabel: 'City Hall', toLabel: 'Union Station',
    zoom: 15,
    color: '#e96b4a', blurb: 'a walk to the trains',
    fact: 'Trains have left from here since 1939.',
    links: [{ label: 'Union Station', url: 'https://en.wikipedia.org/wiki/Union_Station_(Los_Angeles)' }],
  },
  {
    id: 'observatory', art: 'family_house', label: 'City Hall → Griffith Observatory', short: 'Observatory',
    miles: 6, mapId: 'geo', mode: 'drive',
    from: window.HOME, to: [34.1184, -118.3004],
    fromLabel: 'City Hall', toLabel: 'Observatory',
    zoom: 12,
    color: '#d97a2b', blurb: 'up to the telescopes',
    fact: 'A hill with telescopes for looking at the sky.',
    links: [{ label: 'Observatory', url: 'https://en.wikipedia.org/wiki/Griffith_Observatory' }],
  },
  {
    id: 'santa_monica', art: 'far_school', label: 'City Hall → Santa Monica Pier', short: 'Santa Monica',
    miles: 16, mapId: 'geo', mode: 'drive',
    from: window.HOME, to: [34.0094, -118.4973],
    fromLabel: 'City Hall', toLabel: 'Santa Monica',
    zoom: 11,
    color: '#b86a8a', blurb: 'across town to the sea',
    fact: 'The road ends where the ocean begins.',
    links: [{ label: 'Santa Monica', url: 'https://en.wikipedia.org/wiki/Santa_Monica_Pier' }],
  },
  {
    id: 'space_edge', label: 'straight up → the edge of space', short: 'edge of space',
    miles: 62, mapId: 'sky', mode: 'rocket',
    stops: [{ miles: 5.5, label: 'higher than Mount Everest' }, { miles: 7, label: 'where jets fly' }, { miles: 20, label: 'where weather balloons pop' }, { miles: 50, label: 'where shooting stars burn' }],
    color: '#4a86d8', blurb: 'a drive, if cars went up',
    fact: 'Space is only 62 miles up. If you could drive there, it would take about an hour.',
    links: [
      { label: 'The Karman line', url: 'https://en.wikipedia.org/wiki/K%C3%A1rm%C3%A1n_line' },
    ],
  },

  // — state / country —
  {
    id: 'sequoia', label: 'LA → Sequoia National Park', short: 'Sequoia Redwoods',
    miles: 220, mapId: 'geo', mode: 'drive',
    from: window.HOME, to: [36.4864, -118.5658],
    fromLabel: 'LA', toLabel: 'Sequoia NP',
    zoom: 7,
    color: '#3f7a4c', blurb: 'up to the giant trees',
    fact: 'Home of the General Sherman tree — the largest tree on Earth.',
    links: [
      { label: 'NPS · Sequoia National Park', url: 'https://www.nps.gov/seki/' },
      { label: 'General Sherman tree', url: 'https://en.wikipedia.org/wiki/General_Sherman_(tree)' },
    ],
  },
  {
    id: 'iss', label: 'straight up → the Space Station', short: 'Space Station',
    miles: 250, mapId: 'sky', mode: 'rocket',
    stops: [{ miles: 7, label: 'where jets fly' }, { miles: 62, label: 'the edge of space' }],
    color: '#6d8fc9', blurb: 'where astronauts live',
    fact: 'Astronauts here go around the whole Earth every 90 minutes.',
    links: [
      { label: 'NASA · Space Station', url: 'https://www.nasa.gov/international-space-station/' },
    ],
  },
  {
    id: 'canyon', label: 'LA → Grand Canyon', short: 'Grand Canyon',
    miles: 500, mapId: 'geo', mode: 'drive',
    from: window.HOME,
    to: [36.0579, -112.1431],
    fromLabel: 'LA',
    toLabel: 'Grand Canyon',
    zoom: 6,
    color: '#c8643c', blurb: 'a mile-deep crack in the desert',
    fact: 'A mile deep. The rocks at the bottom are almost 2 billion years old.',
    links: [
      { label: 'NPS · Grand Canyon', url: 'https://www.nps.gov/grca/' },
    ],
  },
  {
    id: 'hawaii', label: 'LA → Hawaii', short: 'Hawaii',
    miles: 2500, mapId: 'geo', mode: 'fly',
    from: window.HOME, to: [21.3099, -157.8581],
    fromLabel: 'LA', toLabel: 'Honolulu',
    zoom: 4, greatCircle: true,
    color: '#2a8fb4', blurb: 'across the Pacific',
    fact: 'Across the open Pacific — about a 6-hour flight.',
    links: [
      { label: 'About Hawaii', url: 'https://en.wikipedia.org/wiki/Hawaii' },
    ],
  },
  {
    id: 'dalian', label: 'LA → Dalian, China', short: 'Dalian, China',
    miles: 6300, mapId: 'geo', mode: 'fly',
    from: window.HOME, to: [38.9140, 121.6147],
    fromLabel: 'LA', toLabel: 'Dalian',
    zoom: 3, greatCircle: true,
    color: '#c44e6a', blurb: 'all the way to Dalian',
    fact: 'A quarter of the way around the world. Tomorrow already happens there.',
    links: [
      { label: 'Dalian, China', url: 'https://en.wikipedia.org/wiki/Dalian' },
    ],
  },
  {
    id: 'south_pole', label: 'LA → the South Pole', short: 'South Pole',
    miles: 8550, mapId: 'geo', mode: 'fly',
    from: window.HOME,
    to: [-90, -118.24],
    fromLabel: 'LA',
    toLabel: 'South Pole',
    greatCircle: true,
    stops: [{ miles: 2335, label: 'crossing the equator' }, { miles: 7430, label: 'over the ice of Antarctica' }],
    color: '#5aa9c4', blurb: 'the bottom of the world',
    fact: 'The sun rises only once a year here, and sets only once a year too.',
    links: [
      { label: 'South Pole', url: 'https://en.wikipedia.org/wiki/South_Pole' },
    ],
  },

  // — planet & beyond —
  {
    id: 'earth_loop', label: 'once around Earth', short: 'around Earth',
    miles: 24901, mapId: 'earth', mode: 'fly',
    stops: [
      { miles: 1940, label: 'the mouth of the Amazon' }, { miles: 6050, label: 'Africa' },
      { miles: 12380, label: 'Indonesia' }, { miles: 17850, label: 'the middle of the Pacific' },
    ],
    color: '#3a6fb8', blurb: 'a loop around the planet',
    fact: 'The whole equator. About 40,075 km.',
    links: [
      { label: 'Earth\'s circumference', url: 'https://en.wikipedia.org/wiki/Earth%27s_circumference' },
    ],
  },
  {
    id: 'moon', label: 'Earth → Moon', short: 'Moon',
    miles: 238855, mapId: 'space', mode: 'rocket',
    body: 'moon',
    stops: [
      { miles: 12550, label: 'GPS satellites' }, { miles: 22236, label: 'TV satellites' },
      { miles: 215000, label: "the Moon's pull beats Earth's" },
    ],
    color: '#a89870', blurb: 'leave the planet',
    fact: '~ 384,000 km. Apollo 11 took 3 days to get there.',
    links: [
      { label: 'NASA · Moon', url: 'https://moon.nasa.gov/' },
      { label: 'Apollo 11', url: 'https://en.wikipedia.org/wiki/Apollo_11' },
    ],
  },
  {
    id: 'webb', label: 'Earth → Webb Space Telescope', short: 'Webb telescope',
    miles: 930000, mapId: 'space', mode: 'rocket',
    body: 'webb',
    stops: [{ miles: 238855, label: 'as far as the Moon' }],
    color: '#d9a03c', blurb: 'a giant golden mirror',
    fact: 'Its gold mirror is as tall as a two-story house, and it sees the oldest galaxies.',
    links: [
      { label: 'NASA · Webb', url: 'https://science.nasa.gov/mission/webb/' },
    ],
  },
  {
    id: 'venus', label: 'Earth → Venus (when closest)', short: 'Venus',
    miles: 25000000, mapId: 'space', mode: 'rocket',
    body: 'venus',
    color: '#d9a55f', blurb: 'the closest planet gets',
    fact: 'The hottest planet: hot enough to melt lead.',
    links: [
      { label: 'NASA · Venus', url: 'https://science.nasa.gov/venus/' },
    ],
  },
  {
    id: 'sun', label: 'Earth → Sun', short: 'Sun',
    miles: 93000000, mapId: 'space', mode: 'rocket',
    body: 'sun',
    color: '#f2a72b', blurb: 'into the brightest thing',
    fact: 'One astronomical unit (AU). Light from the Sun takes 8 minutes.',
    links: [
      { label: 'NASA · The Sun', url: 'https://science.nasa.gov/sun/' },
    ],
  },
  {
    id: 'mars', label: 'Earth → Mars (avg)', short: 'Mars',
    miles: 140000000, mapId: 'space', mode: 'rocket',
    body: 'mars',
    color: '#c25839', blurb: 'visit the rovers',
    fact: 'Where the rovers Curiosity and Perseverance still drive around.',
    links: [
      { label: 'NASA · Mars Exploration', url: 'https://mars.nasa.gov/' },
      { label: 'Perseverance rover', url: 'https://mars.nasa.gov/mars2020/' },
    ],
  },
  {
    id: 'jupiter', label: 'Earth → Jupiter (avg)', short: 'Jupiter',
    miles: 484000000, mapId: 'space', mode: 'rocket',
    body: 'jupiter',
    color: '#caa37a', blurb: 'the biggest planet',
    fact: 'The biggest planet. 1,300 Earths could fit inside.',
    links: [
      { label: 'NASA · Jupiter', url: 'https://science.nasa.gov/jupiter/' },
    ],
  },
  {
    id: 'saturn', label: 'Earth → Saturn (avg)', short: 'Saturn',
    miles: 886000000, mapId: 'space', mode: 'rocket',
    body: 'saturn',
    color: '#d9b95f', blurb: 'planet with rings',
    fact: 'Famous rings — made mostly of ice chunks.',
    links: [
      { label: 'NASA · Saturn', url: 'https://science.nasa.gov/saturn/' },
    ],
  },
  {
    id: 'uranus', label: 'Earth → Uranus (avg)', short: 'Uranus',
    miles: 1784000000, mapId: 'space', mode: 'rocket',
    body: 'uranus',
    color: '#7fc4cc', blurb: 'the sideways planet',
    fact: 'It is tipped over and rolls around the Sun on its side.',
    links: [
      { label: 'NASA · Uranus', url: 'https://science.nasa.gov/uranus/' },
    ],
  },
  {
    id: 'neptune', label: 'Earth → Neptune (avg)', short: 'Neptune',
    miles: 2795000000, mapId: 'space', mode: 'rocket',
    body: 'neptune',
    color: '#4a6fd6', blurb: 'the last big planet',
    fact: 'The windiest planet. One trip around the Sun takes 165 years.',
    links: [
      { label: 'NASA · Neptune', url: 'https://science.nasa.gov/neptune/' },
    ],
  },
  {
    id: 'pluto', label: 'Earth → Pluto (avg)', short: 'Pluto',
    miles: 3670000000, mapId: 'space', mode: 'rocket',
    body: 'pluto',
    color: '#9bb0d4', blurb: 'edge of the planets',
    fact: 'Edge of the planet party. New Horizons flew past in 2015.',
    links: [
      { label: 'NASA · New Horizons', url: 'https://science.nasa.gov/mission/new-horizons/' },
    ],
  },
  {
    id: 'voyager', label: 'Earth → Voyager 1', short: 'Voyager 1',
    miles: 16100000000, mapId: 'space', mode: 'rocket',
    body: 'voyager',
    stops: [{ miles: 3670000000, label: 'as far as Pluto' }, { miles: 11300000000, label: "leaving the Sun's bubble" }],
    color: '#c9a45c', blurb: 'the farthest thing people ever sent',
    fact: 'Launched in 1977 and still going. Even light needs about a whole day to reach it.',
    links: [
      { label: 'NASA · Voyager', url: 'https://science.nasa.gov/mission/voyager/' },
    ],
  },
  {
    id: 'light_year', label: 'as far as light goes in one year', short: 'one light-year',
    miles: 5.879e12, mapId: 'star', mode: 'rocket',
    body: 'light_year',
    color: '#5fa8d8', blurb: '365 days of flying at light speed',
    fact: 'Light is the fastest thing there is, and this takes it a whole year. Icy comets drift out here.',
    links: [
      { label: 'Light-year', url: 'https://en.wikipedia.org/wiki/Light-year' },
      { label: 'Oort cloud', url: 'https://en.wikipedia.org/wiki/Oort_cloud' },
    ],
  },
  {
    id: 'proxima', label: 'Earth → Proxima Centauri', short: 'Proxima',
    miles: 24960000000000,
    mapId: 'star', mode: 'rocket',
    body: 'proxima',
    color: '#d35a8a', blurb: 'nearest star past the Sun',
    fact: 'The nearest star to the Sun. 4.24 light-years away.',
    links: [
      { label: 'Proxima Centauri', url: 'https://en.wikipedia.org/wiki/Proxima_Centauri' },
    ],
  },
  {
    id: 'trappist', label: 'Earth → the seven worlds of TRAPPIST-1', short: 'TRAPPIST-1',
    miles: 2.39e+14, mapId: 'star', mode: 'rocket',
    body: 'trappist',
    color: '#c4553f', blurb: 'seven planets, one tiny red sun',
    fact: 'Seven rocky planets about the size of Earth. The light we see left there about 41 years ago.',
    links: [
      { label: 'TRAPPIST-1', url: 'https://en.wikipedia.org/wiki/TRAPPIST-1' },
    ],
  },
  {
    id: 'pleiades', label: 'Earth → the Pleiades', short: 'Pleiades',
    miles: 2.61e+15, mapId: 'star', mode: 'rocket',
    body: 'pleiades',
    color: '#5f8be0', blurb: 'the Seven Sisters',
    fact: 'A family of young blue stars. You can see them from home on a winter night.',
    links: [
      { label: 'Pleiades', url: 'https://en.wikipedia.org/wiki/Pleiades' },
    ],
  },
  {
    id: 'orion', label: 'Earth → the Orion Nebula', short: 'Orion Nebula',
    miles: 7.9e+15, mapId: 'star', mode: 'rocket',
    body: 'orion',
    color: '#d4608f', blurb: 'where stars are born',
    fact: 'A glowing cloud where new stars are being made. Look for the fuzzy spot in Orion’s sword.',
    links: [
      { label: 'Orion Nebula', url: 'https://en.wikipedia.org/wiki/Orion_Nebula' },
    ],
  },
  {
    id: 'galaxy', label: 'Earth → center of the Milky Way', short: 'galaxy center',
    miles: 1.57e17,
    mapId: 'galaxy', mode: 'rocket',
    body: 'galaxy',
    color: '#7e62c4', blurb: 'the heart of the Milky Way',
    fact: 'There is a giant black hole in the middle. About 26,700 light-years away.',
    links: [
      { label: 'Milky Way', url: 'https://en.wikipedia.org/wiki/Milky_Way' },
      { label: 'Sagittarius A*', url: 'https://en.wikipedia.org/wiki/Sagittarius_A*' },
    ],
  },
  {
    id: 'lmc', label: 'Earth → the Large Magellanic Cloud', short: 'Magellanic Cloud',
    miles: 9.58e+17, mapId: 'galaxy', mode: 'rocket',
    body: 'lmc',
    color: '#a77bd0', blurb: 'a little galaxy next to ours',
    fact: 'A small galaxy that travels alongside ours. People in the south of the world can see it without a telescope.',
    links: [
      { label: 'Large Magellanic Cloud', url: 'https://en.wikipedia.org/wiki/Large_Magellanic_Cloud' },
    ],
  },
  {
    id: 'andromeda', label: 'Earth → Andromeda', short: 'Andromeda',
    miles: 1.49e19,
    mapId: 'galaxy', mode: 'rocket',
    body: 'andromeda',
    color: '#5b8fd1', blurb: 'the next big galaxy over',
    fact: 'The next galaxy over. In billions of years it may crash into ours.',
    links: [
      { label: 'Andromeda Galaxy', url: 'https://en.wikipedia.org/wiki/Andromeda_Galaxy' },
    ],
  },
  {
    id: 'm87', label: 'Earth → galaxy M87', short: 'M87',
    miles: 3.17e+20, mapId: 'cosmos', mode: 'rocket',
    body: 'm87',
    color: '#e08a3c', blurb: 'home of the first black hole photo',
    fact: 'In 2019 people saw a picture of a black hole for the first time. It was this one.',
    links: [
      { label: 'Messier 87', url: 'https://en.wikipedia.org/wiki/Messier_87' },
    ],
  },
  {
    id: 'coma', label: 'Earth → the Coma Cluster', short: 'Coma Cluster',
    miles: 1.88e+21, mapId: 'cosmos', mode: 'rocket',
    body: 'coma',
    color: '#d2a25a', blurb: 'a city of a thousand galaxies',
    fact: 'More than 1,000 galaxies, all living together. This light left before the dinosaurs.',
    links: [
      { label: 'Coma Cluster', url: 'https://en.wikipedia.org/wiki/Coma_Cluster' },
    ],
  },
  {
    id: 'great_wall', label: 'Earth → the Sloan Great Wall', short: 'Great Wall',
    miles: 5.88e+21, mapId: 'cosmos', mode: 'rocket',
    body: 'great_wall',
    color: '#a65fc0', blurb: 'a wall made of galaxies',
    fact: 'One of the biggest things ever found: a wall of galaxies more than a billion light-years long.',
    links: [
      { label: 'Sloan Great Wall', url: 'https://en.wikipedia.org/wiki/Sloan_Great_Wall' },
    ],
  },
  {
    id: 'first_galaxies', label: 'Earth → one of the first galaxies', short: 'first galaxies',
    miles: 1.987e+23, mapId: 'cosmos', mode: 'rocket',
    body: 'first_galaxies',
    color: '#d8483c', blurb: 'baby galaxies, long long ago',
    fact: 'Galaxy JADES-GS-z14-0. Webb saw it as it was when the universe was a baby.',
    links: [
      { label: 'JADES-GS-z14-0', url: 'https://en.wikipedia.org/wiki/JADES-GS-z14-0' },
    ],
  },
  {
    id: 'edge', label: 'Earth → the edge of what anyone can see', short: 'edge of everything',
    miles: 2.734e+23, mapId: 'cosmos', mode: 'rocket',
    body: 'edge',
    color: '#f08a4b', blurb: 'the edge of the observable universe',
    fact: 'Light from farther away has not had time to reach us. There is probably more out there. Nobody has seen it.',
    links: [
      { label: 'Observable universe', url: 'https://en.wikipedia.org/wiki/Observable_universe' },
    ],
  },
];

// This browser's own places, if a grown-up has signed in here.
(function () {
  let own = null;
  try { own = JSON.parse(localStorage.getItem('shimmy.places.v1')); } catch (e) {}
  if (!own || !own.home || !Array.isArray(own.places)) return;
  const PUBLIC_TOWN = ['grand_park', 'union_station', 'observatory', 'santa_monica'];
  const start = window.HOME;
  window.HOME = own.home;
  window.LOCATIONS = window.LOCATIONS
    .filter(l => !PUBLIC_TOWN.includes(l.id))
    .map(l => (l.from === start ? { ...l, from: own.home } : l))
    .concat(own.places);
  window.OWN_PLACES = own.places.map(l => l.id);
})();
