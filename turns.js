/* Whose turn it was and how long each one took. Nothing here draws or saves.
   Games with dice go by the rolls. Every other game has a timer with a button that passes to the next player.

   A game can have a player order. Each roll belongs to the player after the one before, unless someone said
   otherwise (`by` on the roll). So one fix, or a missed roll added later, puts the rolls after it right too.
   A turn runs from a player's roll to the next player's roll.
   The dice can also be passed before that. The pass ends the turn, and the next roll belongs to whoever got the dice.
   A pass keeps the roll it came after (`at`). If another phone logged the next player's roll in the meantime, that roll
   already moved the turn on, and the pass changes nothing.

   Each pass is saved by its number: `pass007` and the game's id, with who plays from then on (with dice, only when it isn't the next one in the order). When two
   phones pass at the same moment they save the same number, so nobody is skipped. An order can carry `max`, the most
   time for one turn. */
'use strict';
{
  const pauseId = (gid, n) => 'pause' + String(n).padStart(2, '0') + gid, MOST = 99, LONG = 15 * 60000;
  const passId = (gid, n) => 'pass' + String(n).padStart(3, '0') + gid, PASSES = 999;
  const time = x => typeof x === 'number' && Number.isFinite(x);

  /* The orders a game has had: [{ t, ids }], each one from its time on. An empty list of ids stops the tracking. */
  const orders = g => {
    const here = new Set(g.sides.flatMap(s => s.p));
    return (Array.isArray(g.orders) ? g.orders : []).filter(o => o && time(o.t) && Array.isArray(o.ids))
      .map(o => ({ t: o.t, ids: [...new Set(o.ids)].filter(id => here.has(id)), ...(time(o.max) && o.max > 0 && { max: o.max }) })).map(o => ({ ...o, ids: o.ids.length > 1 ? o.ids : [] })).sort((a, b) => a.t - b.t);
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

  /* The passes of a game, in order. A deleted one gives its time back to the turn before it. */
  const passes = (st, gid) => {
    const list = []; let n = 1, last = 0;
    for (; n <= PASSES; n++) { const id = passId(gid, n), p = st.set[id]; if (!p) break; if (p.gone || !time(p.t)) continue; last = n; list.push({ id, n, t: p.t, by: p.who, how: 'pass', skip: p.skip, ok: p.ok, at: p.at }); }
    for (let i = list.length - 2; i >= 0; i--) list[i].t = Math.min(list[i].t, list[i + 1].t); // phones' clocks can disagree
    return { list, next: last < PASSES ? last + 1 : null };
  };
  const timed = (st, g) => !(st.type[g.type] || {}).dice;

  const read = (st, gid, now) => {
    const g = st.game[gid], timer = timed(st, g), passed = passes(st, gid), events = timer ? passed.list : [...IGC.rolls(st, gid), ...passed.list].sort((a, b) => a.t - b.t), all = orders(g), here = new Set(g.sides.flatMap(s => s.p)), order = all.length ? all[all.length - 1].ids : [];
    const who = {}, turns = [], rolls = []; let last = null, cur = null, moved = 0; // when a roll last moved the turn on by itself
    events.forEach(r => {
      const o = all.filter(x => x.t <= r.t).pop(), pass = !timer && r.how === 'pass', open = !timer && cur && cur.waiting && o && o.ids.length;
      if (pass) {
        const from = st.roll[r.at]; if (!o || !o.ids.length || from && moved > from.t) return;
        if (!last) last = o.ids[0]; // the roll before it was deleted
      }
      rolls.push(r);
      const p = here.has(r.by) ? r.by : open && !pass ? cur.who : o && o.ids.length ? after(last, o.ids) : null;
      if (open && !pass && p !== cur.who && p) { // someone else picked up the dice than the pass said
        const before = turns[turns.length - 2]; who[cur.rolls[0]] = p;
        if (before && before.who === p && before.end === cur.start) { turns.pop(); before.rolls.push(...cur.rolls); before.end = null; cur = before; } else cur.who = p;
      }
      who[r.id] = last = p;
      if (cur && cur.who === p && !timer) { cur.rolls.push(r.id); if (!pass) cur.waiting = false; return; } // rolled again: still the same turn
      if (!pass && r.how !== 'late') moved = r.t;
      if (cur) { cur.end = r.t; if (r.how === 'late') cur.timed = false; }
      cur = p ? { who: p, start: r.t, end: null, rolls: [r.id], timed: r.how !== 'late', passed: pass, waiting: pass, skip: !!r.skip, ok: !!r.ok } : null; // a roll added later has no real time
      if (cur) turns.push(cur);
    });
    const stops = pauses(st, gid, rolls), over = !!(g.end || g.gone), stopped = time(g.done) ? g.done : g.end && !g.nodate && !g.notime ? g.end : null;
    if (timer) all.filter(o => !o.ids.length).forEach(o => turns.forEach(t => { if (o.t >= t.start && (t.end == null || o.t < t.end)) { t.end = o.t; t.off = true; } })); // the timer was turned off
    if (cur && cur.off) cur.open = false; else if (cur) { cur.open = !over; cur.end = over ? stopped : now; if (cur.end == null || cur.end < cur.start && over) cur.timed = false; }
    turns.forEach(t => { t.ms = t.timed ? Math.max(0, t.end - t.start - away(stops.list, t.start, t.end)) : null; t.counts = t.timed && !t.skip; t.long = t.counts && !t.ok && t.ms >= LONG;
      if (timer) { const o = all.filter(x => x.ids.length && x.t <= t.end).pop(); t.max = o && o.max || null; t.over = !!t.max && t.ms != null && t.ms > t.max; } });
    const people = [...new Set([...order, ...turns.map(t => t.who)])].map(id => {
      const mine = turns.filter(t => t.who === id && t.counts), full = mine.filter(t => !t.open), sum = full.reduce((a, t) => a + t.ms, 0); // the turn being played counts once it's over
      return { id, turns: turns.filter(t => t.who === id).length, timed: full.length, total: sum, average: full.length ? sum / full.length : null, longest: full.length ? Math.max(...full.map(t => t.ms)) : null, over: full.filter(t => t.over).length };
    });
    const paused = !over && cur && stops.list.find(p => p.to === Infinity) || null;
    return { on: order.length > 0, ever: all.some(o => o.ids.length), order, who, turns, people, rolls, next: !order.length ? null : cur && cur.waiting ? cur.who : after(last, order), now: cur && cur.open ? cur : null, paused, nextPause: stops.next,
      timer, max: order.length && all[all.length - 1].max || null, nextPass: passed.next };
  };
  /* Where a missed roll goes in after another one: into the turn that was passed on without a roll, if there is one. */
  const missed = (st, gid, id, now) => {
    const all = IGC.rolls(st, gid), i = all.findIndex(r => r.id === id), a = all[i], b = all[i + 1], to = b ? b.t : Infinity;
    const empty = timed(st, st.game[gid]) ? null : read(st, gid, now).rolls.find((r, k, l) => r.how === 'pass' && r.t > a.t && r.t < to && !(l[k + 1] && l[k + 1].how !== 'pass'));
    return empty ? empty.t + (b ? Math.min(1, (b.t - empty.t) / 2) : 1) : b ? (a.t + b.t) / 2 : a.t + 1;
  };
  const clock = ms => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60), two = x => String(x).padStart(2, '0'); return m >= 60 ? `${Math.floor(m / 60)}:${two(m % 60)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
  IGC.turns = { read, missed, orders, after, pauseId, passId, timed, clock, LONG };
}
