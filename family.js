// Family sign-in: copies the family's own places from the family database into this browser.
// The email and password are sent once and never stored; no session is kept.
// The key is the publishable one and is public by design. Database rules decide who may read.
(function () {
  const URL = 'https://twvqvutrcobedvuhnzxq.supabase.co';
  const KEY = 'sb_publishable_eqUo8HEdEB1hMQM4CpSVqA_9i6b0qCo';
  const STORE = 'shimmy.places.v1';

  async function call(path, opts) {
    const r = await fetch(URL + path, opts);
    const d = await r.json().catch(() => null);
    if (!r.ok) throw new Error((d && (d.error_description || d.msg || d.message)) || 'HTTP ' + r.status);
    return d;
  }

  window.familyPlaces = {
    have: () => !!localStorage.getItem(STORE),
    async load(email, password) {
      const s = await call('/auth/v1/token?grant_type=password', {
        method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      });
      const rows = await call('/rest/v1/hfi_places?select=id,data&order=sort', {
        headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token },
      });
      const home = rows.find(r => r.id === 'home');
      if (!home) throw new Error('This sign-in has no family places.');
      localStorage.setItem(STORE, JSON.stringify({ home: home.data.home, places: rows.filter(r => r.id !== 'home').map(r => r.data) }));
    },
    forget() {
      localStorage.removeItem(STORE);
      // saved street routes hold the same places
      Object.keys(localStorage).filter(k => k.startsWith('shimmy.osrm.')).forEach(k => localStorage.removeItem(k));
    },
  };
})();
