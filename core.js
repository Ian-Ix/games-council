/* Ix Games Council: the parts that both versions share. Scores, saving, dice maths. */
'use strict';
const IGC = {};
{
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  IGC.uid = uid;

  /* ---- Games and what each is worth. Change these in the app, under Rules. ---- */
  IGC.TYPES = {
    catan: { name: 'Catan', points: 5, dice: true, pieces: true },
    spacebase: { name: 'Space Base', points: 4, dice: true, pair: true },
    mayi: { name: 'May I', points: 5, low: true, tally: true },
    sequence: { name: 'Sequence', points: 2, teams: true },
    bohnanza: { name: 'Bohnanza', points: 2 },
    splendor: { name: 'Splendor', points: 3 },
    tickettoride: { name: 'Ticket to Ride', points: 3, ride: 'usa' }
  };
  /* shares: percent of a game's points for 1st, 2nd and 3rd place */
  IGC.RULES = { shares: [100, 0, 0], rankAway: false };

  /* ---- Colors ----
     The first six are the ones in a Catan box. Each player has a usual color, and can have
     others for one kind of game, best first: { catan: ['red', 'green'] } is red, or green when
     someone else in that game has red. All of it is saved with the player, none of it is here. */
  const COLORS = IGC.COLORS = { orange: '#f5821f', blue: '#1f6fd6', white: '#ffffff', red: '#d3202a', brown: '#7a4a21', green: '#1f9a4c',
    black: '#17131c', purple: '#8b3fd1', yellow: '#f7d21e', pink: '#e0529c', teal: '#0f9db0', gray: '#7b8290' };
  const known = IGC.isColor = c => typeof c === 'string' && Object.prototype.hasOwnProperty.call(COLORS, c);
  IGC.usualColor = (st, id) => { // the player's own, else one that nobody has picked
    const own = k => st.player[k] && known(st.player[k].color) ? st.player[k].color : null;
    if (own(id)) return own(id);
    const ids = Object.keys(st.player).sort(), used = new Set(ids.map(own)), free = Object.keys(COLORS).filter(x => !used.has(x)), all = free.length ? free : Object.keys(COLORS);
    return all[Math.max(0, ids.filter(k => !own(k)).indexOf(id)) % all.length];
  };
  IGC.wishes = (st, id, type) => { const w = st.player[id] && st.player[id].colors && st.player[id].colors[type]; return Array.isArray(w) ? w.filter(known) : []; };
  /* Everyone's color in one game. First what was set in that game, then colors for this kind of game
     (whoever has no second choice goes first), then usual colors, then any that nobody has. */
  IGC.colorsFor = (st, type, ids, set) => {
    const out = {}, used = new Set(), give = (id, x) => { out[id] = x; used.add(x); }, left = () => ids.filter(id => !out[id]).sort();
    ids.forEach(id => { if (set && known(set[id])) give(id, set[id]); });
    const wish = id => IGC.wishes(st, id, type);
    left().filter(id => wish(id).length).sort((a, b) => wish(a).length - wish(b).length).forEach(id => { const x = wish(id).find(y => !used.has(y)); if (x) give(id, x); });
    left().forEach(id => { const x = IGC.usualColor(st, id); if (!used.has(x)) give(id, x); });
    const box = Object.keys(st.player).sort().flatMap(wish); // colors that this kind of game is known to have
    left().forEach(id => give(id, [...box, ...Object.keys(COLORS)].find(x => !used.has(x)) || 'gray'));
    return out;
  };

  /* ---- Seasons ----
     Fall is October and November, winter is December and January, the off season is the rest.
     January belongs to the winter that began the month before. Months go by New York time,
     so every phone agrees. A key is the year and the season's order in it: '2026-2'. */
  const NY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric' });
  const ymd = t => { const p = {}; NY.formatToParts(t).forEach(x => { p[x.type] = Number(x.value); }); return [p.year, p.month, p.day]; };
  const START = [1, 9, 11]; // February, October, December
  IGC.dateOf = t => ymd(t).map((x, i) => String(x).padStart(i ? 2 : 4, '0')).join('-');
  IGC.season = key => {
    const [y, k] = key.split('-').map(Number), name = `${['Off season', 'Fall', 'Winter'][k]} ${y}`;
    return { key, name, said: k ? name : `the ${y} off season`, start: Date.UTC(y, START[k], 1, 6), // just after midnight in New York
      months: [`February to September ${y}`, `October and November ${y}`, `December ${y} and January ${y + 1}`][k] };
  };
  IGC.seasonOf = t => { const [y, m] = ymd(t); return IGC.season(m === 1 ? `${y - 1}-2` : `${y}-${m === 12 ? 2 : m > 9 ? 1 : 0}`); };
  /* Every season from the current one back to a year, newest first. */
  IGC.seasonsSince = (year, now) => {
    const out = [], last = IGC.seasonOf(now).key;
    for (let y = Number(last.slice(0, 4)); y >= year; y--) for (const k of [2, 1, 0]) if (`${y}-${k}` <= last) out.push(IGC.season(`${y}-${k}`));
    return out;
  };
  /* When a past game was played. `nodate`: only its season is known, and t is a stand-in time in that season.
     `notime`: the day is known and the hour isn't. */
  IGC.playedOn = (g, date, now) => {
    const { nodate, notime, ...rest } = g, [y, m, d] = date.split('-').map(Number), t = Math.min(Date.UTC(y, m - 1, d, 17), now);
    return !nodate && g.t && IGC.dateOf(g.t) === date ? g : { ...rest, t, notime: true, end: g.end ? t : 0 };
  };
  IGC.playedIn = (g, key, st) => {
    if (g.nodate && IGC.seasonOf(g.t).key === key) return g;
    const { notime, ...rest } = g, start = IGC.season(key).start;
    const others = Object.values(st.game).filter(x => x.nodate && !x.gone && IGC.seasonOf(x.t).key === key).map(x => x.t);
    const t = others.length ? Math.max(...others) + 60000 : start; // later entries sort after earlier ones
    return { ...rest, t, nodate: true, end: g.end ? t : 0 };
  };

  /* ---- Dice ---- */
  IGC.SUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const P = IGC.SUMS.map(s => (6 - Math.abs(7 - s)) / 36);
  IGC.CHANCE = P;
  const oddity = (counts, n) => counts.reduce((a, c, i) => a + (c - n * P[i]) ** 2 / (n * P[i]), 0);
  const fair = new Map(); // rolls so far -> sorted oddity of 4,000 fair games that long
  function fairGames(n) {
    if (fair.has(n)) return fair.get(n);
    let seed = 1234567 + n;
    const rnd = () => { // small repeatable random source, so the score never jitters
      seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const out = new Float64Array(4000);
    for (let g = 0; g < out.length; g++) {
      const c = new Array(11).fill(0);
      for (let i = 0; i < n; i++) c[(rnd() * 6 | 0) + (rnd() * 6 | 0)]++;
      out[g] = oddity(c, n);
    }
    out.sort();
    if (fair.size > 40) fair.clear();
    fair.set(n, out);
    return out;
  }
  /* How strange is this set of rolls? percent = share of fair games that look more ordinary. */
  IGC.dice = values => {
    const counts = IGC.SUMS.map(s => values.filter(v => v === s).length);
    const n = values.length, expected = P.map(p => p * n);
    const r = { n, counts, expected, percent: null, word: 'Too early to tell', hot: null };
    if (!n) return r;
    let best = 0;
    counts.forEach((c, i) => {
      const z = (c - expected[i]) / Math.sqrt(n * P[i] * (1 - P[i]));
      if (Math.abs(z) > Math.abs(best)) { best = z; r.hot = { sum: IGC.SUMS[i], count: c, expected: expected[i], z }; }
    });
    if (n < 8) return r;
    const f = fairGames(n), x = oddity(counts, n) - 1e-9;
    let lo = 0, hi = f.length;
    while (lo < hi) { const m = lo + hi >> 1; f[m] < x ? lo = m + 1 : hi = m; }
    r.percent = Math.min(99.9, lo / f.length * 100);
    r.word = r.percent < 60 ? 'Ordinary dice' : r.percent < 85 ? 'A little streaky'
      : r.percent < 95 ? 'Strange' : r.percent < 99 ? 'Very strange' : 'One for the council';
    return r;
  };

  /* ---- Scoring ---- */
  /* Places for each side: winners first, then by score when everyone has one. */
  IGC.places = (game, type) => {
    const s = game.sides || [], scored = s.every(x => typeof x.score === 'number');
    if (!s.some(x => x.won)) return null;
    const first = s.filter(x => x.won).length, dir = type.low ? 1 : -1;
    const rest = s.filter(x => !x.won).map(x => x.score);
    return s.map(x => x.won ? 1 : scored ? first + 1 + rest.filter(y => (y - x.score) * dir < 0).length : first + 1);
  };
  /* Points per player. Tied sides pool the places they cover; partners split evenly. */
  IGC.award = (game, type, rules) => {
    const places = IGC.places(game, type), out = {};
    if (!places) return out;
    game.sides.forEach((side, i) => {
      const tied = places.filter(p => p === places[i]).length;
      let share = 0;
      for (let k = 0; k < tied; k++) share += (rules.shares[places[i] - 1 + k] || 0) / 100;
      side.p.forEach(id => { out[id] = type.points * share / tied / side.p.length; });
    });
    return out;
  };
  /* All time, or one season when its key is given. */
  IGC.standings = (st, season) => {
    const t = {};
    Object.keys(st.player).forEach(id => { t[id] = { id, points: 0, wins: 0, games: 0, fair: 0 }; });
    Object.values(st.game).forEach(g => {
      const type = st.type[g.type];
      if (g.gone || !g.end || !type || season && IGC.seasonOf(g.t).key !== season) return;
      const pts = IGC.award(g, type, st.rules);
      const fair = Object.values(pts).reduce((a, b) => a + b, 0) / g.sides.flatMap(s => s.p).length; // what an average player gets from this game
      g.sides.forEach(s => s.p.forEach(id => {
        if (!t[id]) return;
        t[id].games++; t[id].fair += fair; t[id].points += pts[id] || 0; if (s.won) t[id].wins++;
      }));
    });
    return Object.values(t).filter(x => !st.player[x.id].gone || x.games)
      .sort((a, b) => b.points - a.points || b.wins - a.wins || st.player[a.id].name.localeCompare(st.player[b.id].name));
  };
  /* The rating: points against a fair share of the same games. 100 is average, and the extra
     points on both sides keep it near 100 until someone has played a good number of games.
     Nobody is ranked before playing a third of the finished games; `short` is how many are missing. */
  const EXTRA = 10;
  IGC.ratings = (st, season) => {
    const total = Object.values(st.game).filter(g => !g.gone && g.end && st.type[g.type] && (!season || IGC.seasonOf(g.t).key === season)).length;
    const need = Math.max(1, Math.ceil(total / 3));
    const list = IGC.standings(st, season).map(x => ({ ...x, rating: Math.round((x.points + EXTRA) / (x.fair + EXTRA) * 100), exact: (x.points + EXTRA) / (x.fair + EXTRA), short: Math.max(0, need - x.games) }))
      .sort((a, b) => b.exact - a.exact); // the sort is stable, so equal ratings keep the order of the standings
    return { total, need, ranked: list.filter(x => !x.short), waiting: list.filter(x => x.short && !st.player[x.id].gone) };
  };
  IGC.rolls = (st, gid) => Object.entries(st.roll).filter(([, r]) => r.g === gid && !r.gone)
    .map(([id, r]) => ({ id, ...r })).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  IGC.num = x => String(Math.round(x * 100) / 100);

  /* ---- Saving ----
     Every change is one new row at the end of the sheet's Log tab: op, kind, id, data...
     The newest row for an id is the one that counts, so nobody can overwrite another
     person's row, and a row that was sent twice counts once (same op). */
  const KINDS = ['player', 'type', 'game', 'roll', 'set'];
  IGC.Store = class {
    constructor(name, backend) {
      this.name = 'igc-' + name; this.backend = backend;
      this.reset(); this.pending = []; this.status = 'idle'; this.error = null; this.on = () => {};
      try {
        const c = JSON.parse(localStorage.getItem(this.name) || 'null');
        if (c && c.f === 1) { this.base = c.base; this.from = c.from; this.last = c.last; this.ops = new Set(c.ops); this.pending = c.pending; }
      } catch (e) { /* no storage: start from the sheet */ }
      this.loaded = this.from > 0;
    }
    reset() { this.base = Object.fromEntries(KINDS.map(k => [k, {}])); this.ops = new Set(); this.from = 0; this.last = ''; }
    keep() {
      try { localStorage.setItem(this.name, JSON.stringify({ f: 1, base: this.base, from: this.from, last: this.last, ops: [...this.ops], pending: this.pending })); } catch (e) { /* full or blocked */ }
    }
    get state() {
      const st = Object.fromEntries(KINDS.map(k => [k, { ...this.base[k] }]));
      this.pending.forEach(r => { st[r[1]][r[2]] = JSON.parse(r[3]); });
      st.type = { ...Object.fromEntries(Object.entries(IGC.TYPES).map(([k, v]) => [k, { ...v, ...st.type[k] }])),
        ...Object.fromEntries(Object.entries(st.type).filter(([k]) => !IGC.TYPES[k])) };
      st.rules = { ...IGC.RULES, ...st.set.rules };
      if (IGC.ride) IGC.ride.fill(st);
      if (IGC.tally) IGC.tally.fill(st);
      if (IGC.catan) IGC.catan.fill(st);
      return st;
    }
    /* Shows at once, saves in the background. */
    put(kind, id, data, what) {
      const when = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
      const plain = s => String(s || '').replace(/^[\s=+\-@']+/, '').slice(0, 300);
      this.pending.push([uid('o'), kind, id, JSON.stringify(data), plain(what), when, plain(this.me)]);
      this.keep(); this.on(); this.sync();
    }
    async sync() {
      if (this.busy) { this.again = true; return this.busy; }
      this.busy = this.round().finally(() => {
        this.busy = null;
        if (this.again) { this.again = false; if (!this.error) this.sync(); }
      });
      return this.busy;
    }
    async round() {
      this.status = this.pending.length ? 'saving' : this.status === 'idle' ? 'loading' : this.status;
      this.on(true);
      try {
        const send = this.pending.slice(0, 50);
        const got = await this.backend.sync(send, this.from, this.last, this.ops);
        if (got.from < this.from) this.reset();
        for (const [op, kind, id, data] of got.rows) {
          this.from++; this.last = String(op);
          if (this.ops.has(this.last) || !this.base[kind]) continue;
          this.ops.add(this.last);
          try { this.base[kind][id] = JSON.parse(data); } catch (e) { /* a row edited by hand: skip it */ }
        }
        const left = this.pending.length;
        this.pending = this.pending.filter(r => !this.ops.has(r[0]));
        this.error = null; this.loaded = true; this.tries = 0; this.at = Date.now();
        this.status = this.pending.length ? 'saving' : 'saved';
        this.keep(); this.on(!got.rows.length && left === this.pending.length);
        if (this.pending.length) this.again = true;
      } catch (e) {
        this.error = e && e.code || 'offline'; this.status = 'waiting';
        this.on();
        clearTimeout(this.timer);
        if (this.error === 'offline') {
          this.timer = setTimeout(() => { this.tries = (this.tries || 0) + 1; this.sync(); }, Math.min(20000, 3000 * ((this.tries || 0) + 1)));
        }
      }
    }
  };
}
if (typeof module !== 'undefined') module.exports = IGC;
