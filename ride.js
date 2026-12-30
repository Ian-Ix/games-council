/* Ticket to Ride: the map as plain data, and the scoring. No drawing here.
   Cities, connections, lengths and ticket values are facts of the game. The city positions are our own. */
'use strict';
{
  const MAPS = {
    usa: {
      name: 'North America', trains: 45, longest: 10, points: [0, 1, 2, 4, 7, 10, 15], few: 3, // with this many players or fewer, only one track of a double route can be used
      cities: {
        VAN: ['Vancouver', 49, 79, 'n'], SEA: ['Seattle', 77, 143, 'ne'], POR: ['Portland', 56, 197, 'n'],
        SFO: ['San Francisco', 64, 383, 'e'], LAX: ['Los Angeles', 152, 497, 'sw'], LAS: ['Las Vegas', 207, 424, 'nw'],
        SLC: ['Salt Lake City', 264, 309, 'ne'], CAL: ['Calgary', 215, 56, 'n'], HEL: ['Helena', 272, 167, 'sw'],
        PHX: ['Phoenix', 265, 471, 'nw'], DEN: ['Denver', 389, 335, 'n'], SAF: ['Santa Fe', 370, 434, 'se'],
        ELP: ['El Paso', 360, 538, 'sw'], WIN: ['Winnipeg', 513, 64, 'n'], DUL: ['Duluth', 609, 172, 'n'],
        OMA: ['Omaha', 538, 291, 'se'], KAN: ['Kansas City', 561, 358, 'sw'], OKC: ['Oklahoma City', 513, 433, 'nw'],
        DAL: ['Dallas', 526, 508, 's'], HOU: ['Houston', 550, 585, 'sw'], SSM: ['Sault Ste. Marie', 735, 156, 'ne'],
        CHI: ['Chicago', 682, 280, 'nw'], STL: ['Saint Louis', 634, 361, 'se'], LIT: ['Little Rock', 602, 460, 'e'],
        NOL: ['New Orleans', 641, 577, 's'], TOR: ['Toronto', 815, 236, 'se'], MTL: ['Montreal', 913, 189, 'ne'],
        BOS: ['Boston', 959, 261, 'n'], NYC: ['New York', 903, 308, 'se'], WAS: ['Washington', 856, 364, 'se'],
        PIT: ['Pittsburgh', 804, 315, 'nw'], RAL: ['Raleigh', 829, 433, 'se'], NAS: ['Nashville', 693, 424, 'ne'],
        ATL: ['Atlanta', 732, 486, 'w'], CHA: ['Charleston', 815, 507, 'e'], MIA: ['Miami', 802, 681, 's']
      },
      routes: [
        'VAN CAL 3 gray', 'VAN SEA 1 gray gray', 'SEA CAL 4 gray', 'SEA HEL 6 yellow',
        'SEA POR 1 gray gray', 'POR SLC 6 blue', 'POR SFO 5 green pink', 'SFO SLC 5 orange white',
        'SFO LAX 3 yellow pink', 'LAX LAS 2 gray', 'LAX PHX 3 gray', 'LAX ELP 6 black',
        'LAS SLC 3 orange', 'SLC HEL 3 pink', 'SLC DEN 3 red yellow', 'CAL HEL 4 gray',
        'CAL WIN 6 white', 'HEL WIN 4 blue', 'HEL DUL 6 orange', 'HEL OMA 5 red',
        'HEL DEN 4 green', 'PHX DEN 5 white', 'PHX SAF 3 gray', 'PHX ELP 3 gray',
        'ELP SAF 2 gray', 'ELP OKC 5 yellow', 'ELP DAL 4 red', 'ELP HOU 6 green',
        'SAF DEN 2 gray', 'SAF OKC 3 blue', 'DEN OMA 4 pink', 'DEN KAN 4 black orange',
        'DEN OKC 4 red', 'WIN SSM 6 gray', 'WIN DUL 4 black', 'DUL SSM 3 gray',
        'DUL TOR 6 pink', 'DUL CHI 3 red', 'DUL OMA 2 gray gray', 'OMA CHI 4 blue',
        'OMA KAN 1 gray gray', 'KAN STL 2 blue pink', 'KAN OKC 2 gray gray', 'OKC LIT 2 gray',
        'OKC DAL 2 gray gray', 'DAL LIT 2 gray', 'DAL HOU 1 gray gray', 'HOU NOL 2 gray',
        'LIT NOL 3 green', 'LIT STL 2 gray', 'LIT NAS 3 white', 'STL CHI 2 green white',
        'STL NAS 2 gray', 'STL PIT 5 green', 'CHI TOR 4 white', 'CHI PIT 3 orange black',
        'SSM MTL 5 black', 'SSM TOR 2 gray', 'TOR MTL 3 gray', 'TOR PIT 2 gray',
        'MTL BOS 2 gray gray', 'MTL NYC 3 blue', 'BOS NYC 2 yellow red', 'NYC PIT 2 white green',
        'NYC WAS 2 orange black', 'WAS PIT 2 gray', 'WAS RAL 2 gray gray', 'PIT RAL 2 gray',
        'PIT NAS 4 yellow', 'NAS RAL 3 black', 'NAS ATL 1 gray', 'RAL ATL 2 gray gray',
        'RAL CHA 2 gray', 'ATL CHA 2 gray', 'ATL MIA 5 blue', 'ATL NOL 4 yellow orange',
        'CHA MIA 4 pink', 'NOL MIA 6 red'
      ],
      tickets: [
        'BOS MIA 12', 'CAL PHX 13', 'CAL SLC 7', 'CHI NOL 7', 'CHI SAF 9', 'DAL NYC 11', 'DEN ELP 4',
        'DEN PIT 11', 'DUL ELP 10', 'DUL HOU 8', 'HEL LAX 8', 'KAN HOU 5', 'LAX CHI 16', 'LAX MIA 20',
        'LAX NYC 21', 'MTL ATL 9', 'MTL NOL 13', 'NYC ATL 6', 'POR NAS 17', 'POR PHX 11', 'SFO ATL 17',
        'SSM NAS 8', 'SSM OKC 9', 'SEA LAX 9', 'SEA NYC 22', 'TOR MIA 10', 'VAN MTL 20', 'VAN SAF 13',
        'WIN HOU 12', 'WIN LIT 11', 'ATL WAS 4', 'OMA NOL 8', 'SFO WAS 21'
      ]
    }
  };
  for (const m of Object.values(MAPS)) { // 'AAA BBB 3 red blue' becomes one track, or two that share the same cities
    m.tracks = {};
    m.pairs = m.routes.map(r => {
      const [a, b, n, ...colors] = r.split(' '), tracks = colors.map((color, i) => a + b + (i ? 2 : ''));
      colors.forEach((color, i) => { m.tracks[tracks[i]] = { id: tracks[i], a, b, n: Number(n), color, side: colors.length > 1 ? i * 2 - 1 : 0, twin: colors.length > 1 ? tracks[1 - i] : null }; });
      return { id: a + b, a, b, n: Number(n), tracks };
    });
    m.cards = m.tickets.map(t => { const [a, b, v] = t.split(' '); return [a, b, Number(v)]; });
  }

  const others = (t, city) => t.a === city ? t.b : t.a;
  const around = tracks => { const at = {}; tracks.forEach(t => { (at[t.a] = at[t.a] || []).push(t); (at[t.b] = at[t.b] || []).push(t); }); return at; };

  /* The fewest trains between two cities along one player's own tracks: what satisfies a ticket. */
  const connect = (tracks, from, to) => {
    const at = around(tracks), far = { [from]: 0 }, came = {}, todo = [from];
    while (todo.length) {
      todo.sort((x, y) => far[x] - far[y]); const c = todo.shift();
      if (c === to) break;
      (at[c] || []).forEach(t => { const o = others(t, c), d = far[c] + t.n; if (far[o] === undefined || d < far[o]) { far[o] = d; came[o] = t; if (!todo.includes(o)) todo.push(o); } });
    }
    if (far[to] === undefined || from === to) return null;
    const path = []; for (let c = to; c !== from; c = others(came[c], c)) path.unshift(came[c].id);
    return path;
  };

  /* The longest continuous path: cities may repeat, a track may not. Exact.
     When some cities have an odd number of tracks, a longest path starts at one of them;
     when none has, the whole connected group is one loop. */
  const longest = tracks => {
    const at = around(tracks), seen = new Set(); let best = { n: 0, path: [] };
    for (const root of Object.keys(at)) {
      if (seen.has(root)) continue;
      const group = [], todo = [root]; seen.add(root);
      while (todo.length) { const c = todo.pop(); group.push(c); at[c].forEach(t => { const o = others(t, c); if (!seen.has(o)) { seen.add(o); todo.push(o); } }); }
      const mine = [...new Set(group.flatMap(c => at[c]))], total = mine.reduce((s, t) => s + t.n, 0);
      if (total <= best.n) continue;
      const bit = new Map(mine.map((t, i) => [t, 2 ** i])), used = new Set(), memo = {}; group.forEach(c => { memo[c] = new Map(); });
      const walk = (c, mask, rest) => { // the most trains that can still follow from here
        const k = memo[c].get(mask); if (k) return k;
        const r = { n: 0, t: null };
        for (const t of at[c]) {
          if (used.has(t)) continue;
          used.add(t); const n = t.n + walk(others(t, c), mask + bit.get(t), rest - t.n).n; used.delete(t);
          if (n > r.n) { r.n = n; r.t = t; }
          if (r.n === rest) break; // everything left is used
        }
        memo[c].set(mask, r); return r;
      };
      const odd = group.filter(c => at[c].length % 2);
      for (const s of odd.length ? odd : [group[0]]) {
        const r = walk(s, 0, total);
        if (r.n > best.n) { const path = []; let c = s, mask = 0, x = r; while (x.t) { path.push(x.t.id); mask += bit.get(x.t); c = others(x.t, c); x = memo[c].get(mask); } best = { n: r.n, path, from: s }; }
        if (best.n === total) break;
      }
    }
    return best;
  };

  /* own: track id -> which side has it. tickets: for each side, a list of [city, city, points]. */
  const score = (map, own, tickets, count) => {
    const m = MAPS[map], sides = [];
    for (let i = 0; i < count; i++) {
      const mine = Object.keys(own).filter(id => own[id] === i && m.tracks[id]).map(id => m.tracks[id]);
      const cards = (tickets[i] || []).map(([a, b, v]) => { const path = connect(mine, a, b); return { a, b, v, path }; });
      const long = longest(mine);
      sides.push({ trains: mine.reduce((s, t) => s + t.n, 0), routes: mine.reduce((s, t) => s + m.points[t.n], 0), cards, done: cards.filter(c => c.path).length,
        tickets: cards.reduce((s, c) => s + (c.path ? c.v : -c.v), 0), long, bonus: 0 });
    }
    const top = Math.max(0, ...sides.map(s => s.long.n));
    sides.forEach(s => { if (top && s.long.n === top) s.bonus = m.longest; s.total = s.routes + s.tickets + s.bonus; });
    return { sides, any: Object.keys(own).length > 0 };
  };
  /* Most points, then most finished tickets, then the longest path. More than one means they share it. */
  const winners = (sides, totals) => {
    let left = sides.map((s, i) => i);
    for (const f of [i => totals[i], i => sides[i].done, i => sides[i].bonus]) { const top = Math.max(...left.map(f)); left = left.filter(i => f(i) === top); }
    return left;
  };
  /* What can't be right, or deserves a second look. */
  const doubts = (map, own, tickets, count, names, marks = {}) => {
    const m = MAPS[map], out = [], r = score(map, own, tickets, count), city = c => m.cities[c] ? m.cities[c][0] : c;
    r.sides.forEach((s, i) => { if (s.trains > m.trains) out.push({ text: `${names[i]} has ${s.trains} trains on the board, and there are only ${m.trains}.`, side: i }); });
    m.pairs.forEach(p => {
      if (p.tracks.length < 2 || own[p.tracks[0]] === undefined || own[p.tracks[1]] === undefined) return;
      if (own[p.tracks[0]] === own[p.tracks[1]]) out.push({ text: `${names[own[p.tracks[0]]]} has both tracks from ${city(p.a)} to ${city(p.b)}. One player can only have one.`, pair: p.id });
      else if (count <= m.few) out.push({ text: `Both tracks from ${city(p.a)} to ${city(p.b)} are taken. With ${count} players only one can be.`, pair: p.id });
    });
    const held = {}; tickets.slice(0, count).forEach((list, i) => (list || []).forEach(([a, b]) => { const k = [a, b].sort().join(''); (held[k] = held[k] || []).push(i); }));
    Object.entries(held).forEach(([k, who]) => { if (who.length > 1) out.push({ text: `${city(k.slice(0, 3))} to ${city(k.slice(3))} is listed ${who.length} times, and the game has one of each ticket.`, side: who[1] }); });
    r.sides.forEach((s, i) => { const k = marks[i]; if (Number.isFinite(k) && k !== s.routes && k !== s.routes % 100) out.push({ text: `${names[i]}’s marker is on ${k}, and these routes give ${s.routes}. Check them, unless tickets were already counted.`, side: i }); });
    if (r.any && r.sides.every(s => m.trains - s.trains > 2)) out.push({ text: `Everyone still has more than 2 trains left, so some routes may be missing.` });
    return out;
  };

  /* Tickets that fit what someone types: any part of either city, in any order, "la ny" and "dc" too. Small slips are forgiven.
     The city that was typed comes first in each answer: [city, city, points]. */
  const NICK = { nyc: 'NYC', dc: 'WAS', okc: 'OKC', nola: 'NOL', soo: 'SSM', big: 'NYC' };
  const plain = x => String(x).toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, ' ').replace(/\bst\b(?=\s+l)/g, 'saint').replace(/\bst\b(?=\s+m)|\bsainte\b/g, 'ste').split(' ').filter(Boolean);
  const slips = (a, b) => { // how many letters apart
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
    return row[b.length];
  };
  const find = (m, text) => {
    const typed = plain(text).filter(w => w !== 'to' && w !== 'and'); if (!typed.length) return [];
    const words = {}, short = {}; Object.entries(m.cities).forEach(([c, [n]]) => { words[c] = plain(n); short[c] = words[c].length > 1 ? words[c].map(w => w[0]).join('') : ''; });
    const search = loose => {
      const fits = (c, w) => NICK[w] === c || short[c] === w ? 2 : words[c].some(x => x.startsWith(w)) ? 1 : loose && w.length > 3 && words[c].some(x => [w.length - 1, w.length, w.length + 1].some(n => slips(w, x.slice(0, n)) <= (w.length > 6 ? 2 : 1))) ? 1 : 0;
      return m.cards.map(c => {
        const hit = typed.map(w => /^\d+$/.test(w) ? (String(c[2]).startsWith(w) ? [0, 0, 1] : [0, 0, 0]) : [fits(c[0], w), fits(c[1], w), 0]);
        if (hit.some(x => !x[0] && !x[1] && !x[2])) return null;
        const first = hit.find(x => x[0] || x[1]) || [1, 0], turn = first[1] > first[0], a = turn ? c[1] : c[0], b = turn ? c[0] : c[1], lead = plain(m.cities[a][0]).join(' ');
        return { c: [a, b, c[2]], rank: hit.some(x => x[0] === 2 || x[1] === 2) || lead.startsWith(typed.join(' ')) || lead.startsWith(typed[0]) ? 0 : 1, name: lead + ' ' + m.cities[b][0] };
      }).filter(Boolean).sort((x, y) => x.rank - y.rank || (x.name < y.name ? -1 : 1)).map(x => x.c);
    };
    const exact = search(false); return exact.length ? exact : search(true);
  };

  /* ---- Saved with the game, as rows of kind 'set': one for the board, one for each side's tickets,
     so that people on different phones can fill in their own tickets at the same time. ---- */
  const boardId = gid => 'rideb' + gid, cardsId = (gid, i) => 'ridet' + 'abcdefghijklmnop'[i] + gid;
  const read = (st, gid) => {
    const g = st.game[gid], type = g && st.type[g.type], b = st.set[boardId(gid)] || {}, map = MAPS[b.map] ? b.map : type && MAPS[type.ride] ? type.ride : null;
    if (!map) return null;
    const m = MAPS[map], n = g.sides.length, own = {}, list = x => Array.isArray(x) ? x : [];
    Object.entries(b.own || {}).forEach(([id, i]) => { if (Object.prototype.hasOwnProperty.call(m.tracks, id) && Number.isInteger(i) && i >= 0 && i < n) own[id] = i; });
    const rows = g.sides.map((s, i) => st.set[cardsId(gid, i)] || {}), city = c => Object.prototype.hasOwnProperty.call(m.cities, c);
    const cards = rows.map(x => list(x.cards).filter(c => Array.isArray(c) && city(c[0]) && city(c[1]) && c[0] !== c[1] && Number.isFinite(c[2])).map(c => c.slice(0, 3)));
    return { map, m, own, cards, check: list(b.check).filter(x => m.pairs.some(p => p.id === x)), checkCards: rows.map(x => list(x.check).map(String)), notes: list(b.notes).map(String), marks: b.marks && typeof b.marks === 'object' ? b.marks : {},
      has: Object.keys(own).length > 0 || cards.some(c => c.length > 0) };
  };
  /* Every score that nobody typed is worked out from the board, on every phone alike. */
  const fill = st => Object.keys(st.game).forEach(gid => {
    if (!st.set[boardId(gid)] && !st.game[gid].sides.some((s, i) => st.set[cardsId(gid, i)])) return;
    const r = read(st, gid); if (!r || !r.has) return;
    const g = st.game[gid], s = score(r.map, r.own, r.cards, g.sides.length);
    st.game[gid] = { ...g, sides: g.sides.map((x, i) => x.typed ? x : { ...x, score: s.sides[i].total }) };
  });
  IGC.ride = { MAPS, connect, longest, score, winners, doubts, find, boardId, cardsId, read, fill };
}
