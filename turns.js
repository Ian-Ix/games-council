/* Whose roll it was and how long each turn took, for games with dice. Nothing here draws or saves.

   A game can have a player order. Each roll belongs to the player after the one before, unless someone said
   otherwise (`by` on the roll). So one fix, or a missed roll added later, puts the rolls after it right too.
   A turn runs from a player's roll to the next player's roll. */
'use strict';
{
  const pauseId = (gid, n) => 'pause' + String(n).padStart(2, '0') + gid, MOST = 99, LONG = 15 * 60000;
  const time = x => typeof x === 'number' && Number.isFinite(x);

  /* The orders a game has had: [{ t, ids }], each one from its time on. An empty list of ids stops the tracking. */
  const orders = g => {
    const here = new Set(g.sides.flatMap(s => s.p));
    return (Array.isArray(g.orders) ? g.orders : []).filter(o => o && time(o.t) && Array.isArray(o.ids))
      .map(o => ({ t: o.t, ids: [...new Set(o.ids)].filter(id => here.has(id)) })).map(o => ({ ...o, ids: o.ids.length > 1 ? o.ids : [] })).sort((a, b) => a.t - b.t);
  };
  const after = (who, ids) => ids.length ? ids[(ids.indexOf(who) + 1) % ids.length] : null; // someone not in the order: the first one is next

  /* A pause lasts until Resume, or until the next roll if everyone forgot. */
  const pauses = (st, gid, rolls) => {
    const out = []; let n = 1;
    for (; n <= MOST; n++) {
      const p = st.set[pauseId(gid, n)]; if (!p) break; if (p.gone || !time(p.from)) continue;
      const next = rolls.find(r => r.how !== 'late' && r.t > p.from), to = Math.min(time(p.to) ? p.to : Infinity, next ? next.t : Infinity);
      out.push({ n, from: p.from, to: Math.max(p.from, to) });
    }
    return { list: out, next: n <= MOST ? n : null };
  };
  const away = (list, a, b) => { // paused time between a and b, counting overlaps once
    let sum = 0, at = a;
    list.slice().sort((x, y) => x.from - y.from).forEach(p => { const from = Math.max(at, p.from), to = Math.min(b, p.to); if (to > from) { sum += to - from; at = to; } });
    return sum;
  };

  const read = (st, gid, now) => {
    const g = st.game[gid], rolls = IGC.rolls(st, gid), all = orders(g), here = new Set(g.sides.flatMap(s => s.p)), order = all.length ? all[all.length - 1].ids : [];
    const who = {}, turns = []; let last = null, cur = null;
    rolls.forEach(r => {
      const o = all.filter(x => x.t <= r.t).pop(), p = here.has(r.by) ? r.by : o && o.ids.length ? after(last, o.ids) : null;
      who[r.id] = last = p;
      if (cur && cur.who === p) { cur.rolls.push(r.id); return; } // rolled again: still the same turn
      if (cur) { cur.end = r.t; if (r.how === 'late') cur.timed = false; }
      cur = p ? { who: p, start: r.t, end: null, rolls: [r.id], timed: r.how !== 'late', skip: !!r.skip, ok: !!r.ok } : null; // a roll added later has no real time
      if (cur) turns.push(cur);
    });
    const stops = pauses(st, gid, rolls), over = !!(g.end || g.gone), stopped = time(g.done) ? g.done : g.end && !g.nodate && !g.notime ? g.end : null;
    if (cur) { cur.open = !over; cur.end = over ? stopped : now; if (cur.end == null || cur.end < cur.start && over) cur.timed = false; }
    turns.forEach(t => { t.ms = t.timed ? Math.max(0, t.end - t.start - away(stops.list, t.start, t.end)) : null; t.counts = t.timed && !t.skip; t.long = t.counts && !t.ok && t.ms >= LONG; });
    const people = [...new Set([...order, ...turns.map(t => t.who)])].map(id => {
      const mine = turns.filter(t => t.who === id && t.counts), full = mine.filter(t => !t.open), sum = full.reduce((a, t) => a + t.ms, 0); // the turn being played counts once it's over
      return { id, turns: turns.filter(t => t.who === id).length, timed: full.length, total: sum, average: full.length ? sum / full.length : null, longest: full.length ? Math.max(...full.map(t => t.ms)) : null };
    });
    const paused = !over && cur && stops.list.find(p => p.to === Infinity) || null;
    return { on: order.length > 0, ever: all.some(o => o.ids.length), order, who, turns, people, rolls, next: order.length ? after(last, order) : null, now: cur && cur.open ? cur : null, paused, nextPause: stops.next };
  };
  const clock = ms => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60), two = x => String(x).padStart(2, '0'); return m >= 60 ? `${Math.floor(m / 60)}:${two(m % 60)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
  IGC.turns = { read, orders, after, pauseId, clock, LONG };
}
