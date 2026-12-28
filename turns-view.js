/* The player order, the turn clock with its pause, and turn times on screen. */
'use strict';
IGC.turnsView = ({ h, store, state, view, draw, say, icon, pawn, name, label, saveGame, saveRoll, open, close }) => {
  const T = IGC.turns, times = n => `${n} ${n === 1 ? 'turn' : 'turns'}`;
  const read = (gid, now = Date.now()) => T.read(state(), gid, now);
  const one = (id, g) => [pawn(id, g), icon(id, g)];
  const setPause = (gid, n, p, what) => store.put('set', T.pauseId(gid, n), { g: gid, ...p }, `${label(gid)}: ${what}`);

  /* Someone else rolls next: only this phone knows it until the roll is logged. */
  const chosen = r => { const u = view().up, last = r.rolls[r.rolls.length - 1]; return u && u.at === (last ? last.id : '') ? u.who : null; };
  const upNext = gid => { const r = read(gid); return r.on ? chosen(r) : null; }; // goes on the roll as `by`

  const saveOrder = (gid, ids, all) => {
    const g = state().game[gid], old = T.orders(g), t = all ? 0 : Date.now(); view().up = null;
    saveGame(gid, { ...g, orders: [...(all ? [] : old), { t, ids }] });
    say(ids.length ? `${name(read(gid).next)} rolls next.` : 'Turns aren’t tracked any more. The times so far stay.', () => { const { orders, ...rest } = state().game[gid]; saveGame(gid, old.length ? { ...rest, orders: old } : rest); });
  };

  /* Above the number pad: whose turn it is and how long it has been. */
  const part = (gid, g) => {
    const r = read(gid); if (g.end) return null;
    if (!r.on) return h('div.turn.off', {}, h('button', { id: 'set-order', onclick: () => openOrder(gid) }, r.ever ? 'Track turns again' : 'Set the player order and time turns'));
    const next = chosen(r) || r.next, cur = r.now, long = r.turns.find(t => t.long);
    return h('div.turn', {},
      cur ? h('div.now', {}, h('p.whose', {}, one(cur.who, g), h('b', {}, `${name(cur.who)}’s turn`), r.paused && h('small', {}, 'Paused')),
        h('strong', { id: 'clock', role: 'timer', class: r.paused ? 'still' : null }, T.clock(cur.timed ? cur.ms : 0)),
        r.paused ? h('button.go', { id: 'pause', onclick: () => { const p = state().set[T.pauseId(gid, r.paused.n)]; setPause(gid, r.paused.n, { from: p.from, to: Date.now() }, 'play goes on'); } }, 'Resume')
          : r.nextPause && h('button', { id: 'pause', onclick: () => setPause(gid, r.nextPause, { from: Date.now() }, 'paused') }, 'Pause'))
        : h('p', {}, 'The clock starts with the first roll.'),
      r.paused && h('p.soft', {}, 'The clock stands still. The next roll starts it again too.'),
      cur && !cur.timed && h('p.soft', {}, 'This turn isn’t timed, because its roll was added later.'),
      h('div.next', { role: 'group', 'aria-label': 'Who rolls next' }, h('span', {}, 'Next roll'), r.order.map(id => h('button.chip', { id: `next-${id}`, 'aria-pressed': String(id === next), onclick: () => { const last = r.rolls[r.rolls.length - 1]; view().up = id === r.next ? null : { who: id, at: last ? last.id : '' }; draw(); } }, icon(id, g), name(id)))),
      long && longNote(long));
  };
  const flag = (t, x) => { const id = t.rolls[0], { ...roll } = state().roll[id]; delete roll.skip; delete roll.ok; saveRoll(id, { ...roll, ...x }); };
  const longNote = t => h('p.long', { role: 'status' }, `${name(t.who)}’s turn ${t.open ? 'has been going' : 'lasted'} ${T.clock(t.ms)}. Was that a break? `,
    h('button.link', { id: 'leave-out', onclick: () => { flag(t, { skip: true }); say(`That turn isn’t counted in ${name(t.who)}’s times.`, () => flag(t, {})); } }, 'Yes, leave it out'), h('button.link', { id: 'it-counts', onclick: () => flag(t, { ok: true }) }, 'No, it counts'));

  /* Below the log: everyone's times. */
  const table = (gid, g) => {
    const r = read(gid); if (!r.ever || !r.turns.length) return null;
    const known = r.people.filter(p => p.average != null), slow = known.length > 1 ? Math.max(...known.map(p => p.average)) : 0, cell = x => x == null ? '–' : T.clock(x), long = !!g.end && r.turns.find(t => t.long);
    return h('div.times', {}, h('h3', {}, 'Turn times'), !known.length && h('p.soft', {}, 'Times show up here after the first full turn.'),
      known.length > 0 && h('div.table', {}, h('table', {}, h('thead', {}, h('tr', {}, ['', 'Turns', 'Average', 'Longest', 'Total'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, r.people.map(p => h('tr', {}, h('th', { scope: 'row' }, h('span.one', {}, one(p.id, g), h('b', {}, name(p.id)))), h('td', {}, p.turns), h('td', { class: p.average === slow && slow ? 'slow' : null }, cell(p.average)), h('td', {}, cell(p.longest)), h('td', {}, p.timed ? cell(p.total) : '–')))))),
      long && longNote(long),
      h('p.soft', {}, 'A turn runs from a player’s roll to the next player’s roll, without pauses. ', g.end ? 'The last one ended when the result was saved.' : 'The turn being played counts once it’s over.', slow > 0 && ' The slowest average is yellow.'),
      !g.end && r.on && h('button.link', { id: 'set-order', onclick: () => openOrder(gid) }, 'Change the player order'));
  };

  /* In a roll's pop-up. */
  const rollPart = (gid, g, id, done) => {
    const r = read(gid); if (!r.ever) return null; const who = r.who[id], t = r.turns.find(x => x.rolls.includes(id)), first = t && t.rolls[0] === id, all = r.order.length ? r.order : g.sides.flatMap(s => s.p);
    const mark = by => { const { ...roll } = state().roll[id]; if (by) roll.by = by; else delete roll.by; saveRoll(id, roll); }, was = state().roll[id].by;
    return h('div.whose-roll', {}, h('h3', {}, 'Whose roll was it?'),
      h('div.chips', {}, all.map(p => h('button.chip', { id: `whose-${p}`, 'aria-pressed': String(p === who), onclick: () => { done(); if (p === who) return draw(); mark(p); say(`That roll is ${name(p)}’s. The rolls after it follow the order.`, () => mark(was)); } }, one(p, g), name(p)))),
      t && first && h('p.soft', {}, t.ms == null ? 'This turn isn’t timed, because a roll was added later.' : `This turn ${t.open ? 'has taken' : 'took'} ${T.clock(t.ms)}${t.skip ? ', and isn’t counted' : ''}. `,
        t.ms != null && h('button.link', { id: 'skip-turn', onclick: () => { flag(t, t.skip ? { ok: true } : { skip: true }); draw(); } }, t.skip ? 'Count it' : 'Don’t count it')),
      t && !first && h('p.soft', {}, `${name(t.who)} rolled again in the same turn.`));
  };

  /* ---- The order: tap everyone in turn ---- */
  const openOrder = gid => { const r = read(gid); open({ turns: true, game: gid, ids: r.order.slice(), all: false }); };
  const sheet = q => {
    const st = state(), g = st.game[q.game]; if (!g) return null;
    const r = read(q.game), here = g.sides.flatMap(s => s.p), full = q.ids.length === here.length, old = r.rolls.filter(x => !r.who[x.id]).length;
    const before = !q.ids.length && Object.entries(st.game).filter(([id, x]) => id !== q.game && !x.gone && T.orders(x).some(o => o.ids.length)).sort((a, b) => b[1].t - a[1].t)
      .map(([, x]) => T.orders(x).filter(o => o.ids.length).pop().ids).find(ids => ids.length === here.length && ids.every(id => here.includes(id)));
    return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Player order' },
      h('h2', {}, 'Who goes when?'), h('p.soft', {}, 'Tap everyone in the order they take their turns, starting with who rolls first.'),
      h('div.order', {}, here.map(id => { const k = q.ids.indexOf(id); return h('button', { id: `order-${id}`, 'aria-pressed': String(k >= 0), 'aria-label': `${name(id)}${k >= 0 ? `, number ${k + 1}` : ''}`, onclick: () => { q.ids = k >= 0 ? q.ids.filter(x => x !== id) : [...q.ids, id]; draw(); } }, h('i', {}, k >= 0 ? k + 1 : ''), one(id, g), h('b', {}, name(id))); })),
      q.ids.length > 0 && h('button.link', { id: 'order-again', onclick: () => { q.ids = []; draw(); } }, 'Start over'),
      before && h('button', { id: 'order-last', onclick: () => { q.ids = before.slice(); draw(); } }, `Same as last time: ${before.map(name).join(', ')}`),
      !r.ever && old > 0 && h('label.check', {}, h('input', { type: 'checkbox', id: 'order-all', ...(q.all && { checked: true }), onchange: e => { q.all = e.target.checked; } }), old === 1 ? 'Give the roll so far to the first player' : `Give the ${old} rolls so far to players too, starting with the first one`),
      h('div.acts', {}, h('button.main', { id: 'save-order', disabled: !full, onclick: () => { close(true); if (r.on && q.ids.join() === r.order.join()) return draw(); saveOrder(q.game, q.ids, q.all || !r.rolls.length); } }, full ? r.on ? 'Use this order from the next roll' : 'Use this order' : 'Tap everyone first'),
        r.on && h('button', { id: 'order-off', onclick: () => { close(true); saveOrder(q.game, [], false); } }, 'Stop tracking turns'), h('button', { id: 'close', onclick: () => close() }, 'Close'))));
  };

  /* Moves the clock without drawing the page again. */
  const tick = gid => {
    const e = document.getElementById('clock'); if (!e) return; const r = read(gid); if (!r.now || !r.now.timed) return;
    e.textContent = T.clock(r.now.ms); if (r.now.long && !document.querySelector('.turn .long')) draw.soft();
  };
  const finish = (gid, g) => T.orders(g).some(o => o.ids.length) && !g.nodate && !g.notime ? { ...g, done: Date.now() } : g; // ends the last turn
  return { part, table, rollPart, sheet, upNext, tick, finish, owners: gid => read(gid).who };
};
