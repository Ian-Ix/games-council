/* The player order, the turn clock with its pause, the turn timer, and turn times on screen. */
'use strict';
IGC.turnsView = ({ h, store, state, view, draw, say, icon, pawn, name, label, saveGame, saveRoll, open, close }) => {
  const T = IGC.turns, times = n => `${n} ${n === 1 ? 'turn' : 'turns'}`;
  const read = (gid, now = Date.now()) => T.read(state(), gid, now);
  const one = (id, g) => [pawn(id, g), icon(id, g)];
  const setPause = (gid, n, p, what) => store.put('set', T.pauseId(gid, n), { g: gid, ...p }, `${label(gid)}: ${what}`);

  /* Someone else rolls next: only this phone knows it until the roll is logged. */
  const chosen = r => { const u = view().up, last = r.rolls[r.rolls.length - 1]; return u && u.at === (last ? last.id : '') ? u.who : null; };
  const upNext = gid => { const r = read(gid); return r.on && !(r.now && r.now.waiting) ? chosen(r) : null; }; // goes on the roll as `by`

  const saveOrder = (gid, ids, all, max) => {
    const g = state().game[gid], old = T.orders(g), t = all ? 0 : Date.now(); view().up = null;
    saveGame(gid, { ...g, orders: [...(all ? [] : old), { t, ids, ...(max && { max }) }] });
    const r = read(gid);
    say(!ids.length ? r.timer ? 'The timer is off. The times so far stay.' : 'Turns aren’t tracked any more. The times so far stay.' : !r.timer ? `${name(r.next)} rolls next.` : r.rolls.length ? 'The timer is changed.' : `${name(r.next)} goes first.`, () => { const { orders, ...rest } = state().game[gid]; saveGame(gid, old.length ? { ...rest, orders: old } : rest); });
  };

  /* The roulette picked who starts: the same order round the table, from that player on. Gives the game to save. */
  const lead = (gid, g, who) => {
    const r = read(gid), i = r.order.indexOf(who); if (!r.on || r.rolls.length || i < 0) return g;
    view().up = null; return { ...g, orders: [{ t: 0, ids: [...r.order.slice(i), ...r.order.slice(0, i)], ...(r.max && { max: r.max }) }] };
  };

  /* ---- Passing the dice ----
     A pass needs a roll first, so saying it twice, or tapping on two phones, can't skip anyone. And one that comes just
     after the next player's roll is late, not a pass by the next player. */
  let seen = { gid: null, turn: null, at: 0 };
  const spot = (gid, r) => { const t = r.now ? r.now.rolls[0] : ''; if (seen.gid !== gid) seen = { gid, turn: t, at: 0 }; else if (seen.turn !== t) seen = { gid, turn: t, at: Date.now() }; };
  const stuck = (gid, r) => { // why the dice can't be passed right now
    spot(gid, r); const cur = r.now, who = cur && name(cur.who);
    return !cur ? 'The clock starts with the first roll. After that the dice can be passed.' : cur.waiting ? `${who} has the dice already. If a roll was missed, tap it in.`
      : r.turns.length > 1 && Date.now() - seen.at < 4000 ? `It’s already ${who}’s turn.` : !r.nextPass ? 'This game has too many turns to go on timing.' : null;
  };
  let asking = false;
  const hand = async (gid, how) => { // gives { ok, text }, or null when there is nothing to do
    let r = read(gid); if (state().game[gid].end || !r.on || asking) return null;
    let no = stuck(gid, r); if (no) return { ok: false, text: no };
    if (Date.now() - (store.at || 0) > 9000 && !store.error) { // this phone may have missed something: look first
      asking = true; try { await Promise.race([store.sync(), new Promise(ok => setTimeout(ok, 3000))]); } finally { asking = false; }
      const g = state().game[gid]; if (!g || g.end || g.gone) return null; r = read(gid); if (!r.on) return null; no = stuck(gid, r); if (no) return { ok: false, text: no };
    }
    const last = r.rolls[r.rolls.length - 1], pick = chosen(r), to = pick || r.next, from = r.now.who; view().up = null;
    if (navigator.vibrate) navigator.vibrate(15);
    change(T.passId(gid, r.nextPass), { g: gid, t: Math.max(Date.now(), Math.ceil(last.t) + 1), at: last.id, ...(pick && { who: pick }), ...(how && { how }) });
    return { ok: true, text: `${name(from)} passed the dice. It’s ${name(to)}’s turn.` };
  };
  const passed = gid => { const r = read(gid), cur = r.now; return cur && cur.waiting ? { id: cur.rolls[0], who: cur.who } : null; }; // the dice were passed and nobody has rolled yet
  const unhand = gid => { const p = passed(gid); if (!p) return false; view().up = null; const was = entry(p.id); change(p.id, { ...was, gone: true }); const c = read(gid).now; say(`The pass is taken back.${c ? ` It’s still ${name(c.who)}’s turn.` : ''}`, () => change(p.id, was)); return true; };
  const give = (gid, who) => { const p = passed(gid), r = read(gid), before = r.turns[r.turns.length - 2]; if (who === p.who) return; if (before && before.who === who) return unhand(gid); change(p.id, { ...entry(p.id), who }); };

  /* Above the number pad: whose turn it is and how long it has been. */
  const part = (gid, g) => {
    const r = read(gid); if (g.end) return null; if (r.on) spot(gid, r);
    if (!r.on) return h('div.turn.off', {}, h('button', { id: 'set-order', onclick: () => openOrder(gid) }, r.ever ? 'Track turns again' : 'Set the player order and time turns'));
    const next = chosen(r) || r.next, cur = r.now, long = r.turns.find(t => t.long), wait = cur && cur.waiting;
    return h('div.turn', {},
      cur ? h('div.now', {}, h('p.whose', {}, one(cur.who, g), h('b', {}, `${name(cur.who)}’s turn`), r.paused && h('small', {}, 'Paused')),
        h('strong', { id: 'clock', role: 'timer', class: r.paused ? 'still' : null }, T.clock(cur.timed ? cur.ms : 0)),
        r.paused ? h('button.go', { id: 'pause', onclick: () => { const p = state().set[T.pauseId(gid, r.paused.n)]; setPause(gid, r.paused.n, { from: p.from, to: Date.now() }, 'play goes on'); } }, 'Resume')
          : r.nextPause && h('button', { id: 'pause', onclick: () => setPause(gid, r.nextPause, { from: Date.now() }, 'paused') }, 'Pause'))
        : h('p', {}, 'The clock starts with the first roll.'),
      cur && h('button.main.pass', { id: 'pass-dice', disabled: cur.waiting, onclick: async () => { const x = await hand(gid); if (x && !x.ok) say(x.text); } }, cur.waiting ? `Waiting for ${name(cur.who)} to roll` : `Pass the dice to ${name(next)}`),
      r.paused && h('p.soft', {}, cur.waiting ? 'The clock stands still. The next roll starts it again too.' : 'The clock stands still. A roll or a pass starts it again too.'),
      cur && !cur.timed && h('p.soft', {}, 'This turn isn’t timed, because its roll was added later.'),
      h('div.next', { role: 'group', 'aria-label': 'Who rolls next' }, h('span', {}, wait ? 'Someone else has the dice? Tap them.' : 'Next roll'), r.order.map(id => h('button.chip', { id: `next-${id}`, 'aria-pressed': String(id === next), onclick: () => { if (wait) return give(gid, id); const last = r.rolls[r.rolls.length - 1]; view().up = id === r.next ? null : { who: id, at: last ? last.id : '' }; draw(); } }, icon(id, g), name(id)))),
      long && longNote(long));
  };
  const entry = id => { const { ...x } = state().roll[id] || state().set[id]; return x; }; // a roll, or a pass
  const change = (id, x) => state().roll[id] ? saveRoll(id, x) : store.put('set', id, x, `${label(x.g)}: ${x.gone ? 'pass taken back' : x.who ? `${name(x.who)}’s turn` : 'dice passed'}`);
  const flag = (t, x) => { const id = t.rolls[0], e = entry(id); delete e.skip; delete e.ok; change(id, { ...e, ...x }); };
  const longNote = t => h('p.long', { role: 'status' }, `${name(t.who)}’s turn ${t.open ? 'has been going' : 'lasted'} ${T.clock(t.ms)}. Was that a break? `,
    h('button.link', { id: 'leave-out', onclick: () => { flag(t, { skip: true }); say(`That turn isn’t counted in ${name(t.who)}’s times.`, () => flag(t, {})); } }, 'Yes, leave it out'), h('button.link', { id: 'it-counts', onclick: () => flag(t, { ok: true }) }, 'No, it counts'));

  /* Below the log: everyone's times. */
  const table = (gid, g) => {
    const r = read(gid); if (!r.ever || !r.turns.length) return null;
    const known = r.people.filter(p => p.average != null), slow = known.length > 1 ? Math.max(...known.map(p => p.average)) : 0, cell = x => x == null ? '–' : T.clock(x), over = r.timer && r.turns.some(t => t.max), long = !!g.end && r.turns.find(t => t.long);
    return h('div.times', {}, h('h3', {}, 'Turn times'), !known.length && h('p.soft', {}, 'Times show up here after the first full turn.'),
      known.length > 0 && h('div.table', {}, h('table', {}, h('thead', {}, h('tr', {}, ['', 'Turns', 'Average', 'Longest', 'Total'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, r.people.map(p => h('tr', {}, h('th', { scope: 'row' }, h('span.one', {}, one(p.id, g), h('b', {}, name(p.id)))), h('td', {}, p.turns, over && p.over > 0 && h('small', {}, `${p.over} over`)), h('td', { class: p.average === slow && slow ? 'slow' : null }, cell(p.average)), h('td', {}, cell(p.longest)), h('td', {}, p.timed ? cell(p.total) : '–')))))),
      long && longNote(long),
      h('p.soft', {}, r.timer ? 'Pauses aren’t counted. ' : r.rolls.some(x => x.how === 'pass') ? 'A turn ends when the dice are passed, or when the next player rolls. Pauses aren’t counted. ' : 'A turn runs from a player’s roll to the next player’s roll, without pauses. ', r.people.some(p => p.over) && 'Over means past the limit. ', g.end ? 'The last one ended when the result was saved.' : 'The turn being played counts once it’s over.', slow > 0 && ' The slowest average is yellow.'),
      r.timer ? every(gid, g, r) : !g.end && r.on && h('button.link', { id: 'set-order', onclick: () => openOrder(gid) }, 'Change the player order'));
  };

  /* ---- The timer, for games without dice ---- */
  const lastId = r => { const x = r.rolls[r.rolls.length - 1]; return x ? x.id : ''; };
  let shown = { gid: null, id: null, at: 0, mine: false }, did = null, waiting = false; // the turn on screen, and since when
  const notice = (gid, r) => { const id = lastId(r); if (shown.gid !== gid) shown = { gid, id, at: 0, mine: false }; else if (shown.id !== id) shown = { gid, id, at: Date.now(), mine: did === id }; };
  /* Two people can reach for the button at once. The second tap must not move the turn on again. */
  const act = async (gid, save) => {
    unlock(); const tap = Date.now(), at = lastId(read(gid)); if (waiting) return;
    const taken = () => { const c = read(gid).now; say(c ? `It’s already ${name(c.who)}’s turn.` : 'Someone just changed the turn.'); };
    if (tap - shown.at < (shown.mine ? 600 : 2500)) { if (!shown.mine) taken(); return; }
    if (tap - (store.at || 0) > 9000 && !store.error) { // this phone was asleep: look first
      waiting = true; try { await Promise.race([store.sync(), new Promise(r => setTimeout(r, 3000))]); } finally { waiting = false; }
      if (!state().game[gid] || state().game[gid].end) return; if (lastId(read(gid)) !== at) return taken();
    }
    save(read(gid), tap);
  };
  const pass = (gid, who) => act(gid, (r, t) => { if (!r.nextPass) return say('This game has too many turns to go on timing.'); view().up = null; did = T.passId(gid, r.nextPass); change(did, { g: gid, who, t }); });
  const back = gid => act(gid, r => { const id = lastId(r); if (!id) return; view().up = null; did = r.rolls.length > 1 ? r.rolls[r.rolls.length - 2].id : ''; change(id, { ...entry(id), gone: true }); });

  /* A short chime when the time is up, on phones that have tapped here. */
  let audio = null, sound = true; try { sound = localStorage.getItem('igc-chime') !== 'off'; } catch (e) { /* on */ }
  const unlock = () => { if (!sound) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().catch(() => {}); } catch (e) { /* no sound here */ } };
  const chime = () => {
    if (navigator.vibrate) navigator.vibrate([200, 120, 200]); if (!sound || !audio || audio.state !== 'running') return;
    [[0, 784], [.2, 988], [.4, 1175]].forEach(([at, hz]) => { const t = audio.currentTime + at, o = audio.createOscillator(), v = audio.createGain(); o.type = 'triangle'; o.frequency.value = hz; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.4, t + .02); v.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .55); });
  };
  const setSound = on => { sound = on; try { localStorage.setItem('igc-chime', on ? 'on' : 'off'); } catch (e) { /* until the page closes */ } if (on) { unlock(); setTimeout(chime, 150); } draw(); };

  /* The screen stays on while a turn is timed, unless everyone has walked off. */
  let lock = null, tried = 0;
  const awake = on => {
    if (!on) { if (lock) lock.release().catch(() => {}); lock = null; return; }
    if (lock && !lock.released || !navigator.wakeLock || Date.now() - tried < 20000) return;
    tried = Date.now(); navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => { /* the phone may sleep */ });
  };
  const rest = () => awake(false);

  const face = t => { // what the clock says about a turn
    const ms = t.timed ? t.ms : 0, left = t.max && t.max - ms;
    return !t.max ? { text: T.clock(ms), state: '', note: 'so far', part: 0 } : left > 0
      ? { text: T.clock(Math.ceil(left / 1000) * 1000), state: left <= 10000 && t.max > 20000 ? 'soon' : '', note: `left of ${T.clock(t.max)}`, part: left / t.max }
      : { text: '+' + T.clock(-left), state: 'over', note: `over the ${T.clock(t.max)} limit`, part: 0 };
  };
  const timer = (gid, g, past, kind) => {
    const r = read(gid); if (g.end || past) return r.ever && r.turns.length ? h('section.band.dice.timer', {}, table(gid, g)) : null;
    if (!r.on) { rest(); return h('section.band.dice.timer.idle', {}, h('button', { id: 'set-order', onclick: () => openOrder(gid) }, r.ever ? 'Turn the timer back on' : 'Set up a turn timer'), table(gid, g)); }
    notice(gid, r); const cur = r.now, next = chosen(r) || r.next, f = cur && face(cur), long = r.turns.find(t => t.long), before = r.turns[r.turns.length - 2];
    return h('section.band.dice.timer', {}, h('div.turn', { id: 'timer', 'data-state': f && f.state },
      cur ? h('div.now', {}, h('p.whose', {}, one(cur.who, g), h('b', {}, `${name(cur.who)}’s turn`), r.paused && h('small', {}, 'Paused')),
        h('strong', { id: 'clock', role: 'timer', class: r.paused ? 'still' : null }, f.text), h('p.note', { id: 'clock-note', role: 'status' }, f.note),
        r.paused ? h('button.go', { id: 'pause', onclick: () => { unlock(); const p = state().set[T.pauseId(gid, r.paused.n)]; setPause(gid, r.paused.n, { from: p.from, to: Date.now() }, 'play goes on'); } }, 'Resume')
          : r.nextPause && h('button', { id: 'pause', onclick: () => { unlock(); setPause(gid, r.nextPause, { from: Date.now() }, 'paused'); } }, 'Pause'))
        : h('p.whose', {}, one(next, g), h('b', {}, `${name(next)} goes ${r.rolls.length ? 'next' : 'first'}`), r.max && h('span', {}, `${T.clock(r.max)} a turn`)),
      cur && cur.max && h('div.left', { 'aria-hidden': 'true' }, h('i', { id: 'left', style: `width:${f.part * 100}%` })),
      h('button.main.pass', { id: 'pass', onclick: () => pass(gid, next) }, cur ? `Pass to ${name(next)}` : `Start ${name(next)}’s turn`),
      h('div.next', { role: 'group', 'aria-label': 'Who plays next' }, h('span', {}, 'Someone else next? Tap them first.'), r.order.map(id => h('button.chip', { id: `next-${id}`, 'aria-pressed': String(id === next), onclick: () => { view().up = id === r.next ? null : { who: id, at: lastId(r) }; draw(); } }, icon(id, g), name(id)))),
      cur && h('p.soft', {}, r.paused ? kind.tally ? 'The clock stands still. After the deal, tap who starts the round and pass to them.' : 'The clock stands still. Passing starts it again too.' : kind.tally ? 'Pause while you deal or add up scores.' : 'Pause while you add up the scores.'),
      h('div.extras', {}, cur && h('button.link', { id: 'unpass', onclick: () => back(gid) }, before ? `Undo, still ${name(before.who)}’s turn` : 'Undo the start'),
        r.max && h('button.link', { id: 'sound', onclick: () => setSound(!(sound && audio)) }, sound && audio ? 'Turn the chime off' : 'Turn the chime on'),
        h('button.link', { id: 'set-order', onclick: () => openOrder(gid) }, 'Change the timer')),
      long && longNote(long)), table(gid, g));
  };

  /* Every turn, to put one right. */
  const every = (gid, g, r) => !view().log ? h('button.link', { id: 'every-turn', onclick: () => { view().log = true; draw(); } }, 'See or fix a turn') : [h('h3', {}, 'Every turn, in order'), h('p.soft', {}, 'Tap one to change whose it was, leave it out, or remove it.'),
    h('div.log.wide', {}, r.turns.map((t, i) => h('button', { class: t.over && t.counts ? 'late' : null, 'aria-label': `Turn ${i + 1}: ${name(t.who)}, ${t.ms == null ? 'no time' : T.clock(t.ms)}`, onclick: () => open({ turns: true, game: gid, pass: t.rolls[0] }) }, h('small', {}, i + 1, icon(t.who, g)), t.ms == null ? '–' : t.skip ? h('s', {}, T.clock(t.ms)) : T.clock(t.ms))))];
  const passSheet = q => {
    const g = state().game[q.game], r = read(q.game), i = r.turns.findIndex(t => t.rolls[0] === q.pass), t = r.turns[i]; if (!t) return null;
    const was = entry(q.pass), undo = () => change(q.pass, was), before = r.turns[i - 1];
    return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Turn ${i + 1}` },
      h('h2', {}, `Turn ${i + 1}: ${name(t.who)}${t.ms == null ? '' : `, ${T.clock(t.ms)}`}`), h('h3', {}, 'Whose turn was it?'),
      h('div.chips', {}, g.sides.flatMap(s => s.p).map(p => h('button.chip', { id: `whose-${p}`, 'aria-pressed': String(p === t.who), onclick: () => { close(true); if (p === t.who) return draw(); change(q.pass, { ...was, who: p }); say(`Turn ${i + 1} is ${name(p)}’s.`, undo); } }, one(p, g), name(p)))),
      h('div.acts', {}, t.ms != null && h('button', { id: 'skip-turn', onclick: () => { close(true); flag(t, t.skip ? { ok: true } : { skip: true }); } }, t.skip ? 'Count it in the times' : 'Leave it out of the times'),
        h('button.danger', { id: 'drop-turn', onclick: () => { close(true); change(q.pass, { ...was, gone: true }); say(before ? `Turn ${i + 1} is gone. Its time went to ${name(before.who)}’s turn before it.` : 'That turn is gone.', undo); } }, 'Remove this turn'), h('button', { id: 'close', onclick: () => close() }, 'Close'))));
  };

  /* In a roll's pop-up. */
  const rollPart = (gid, g, id, done) => {
    const r = read(gid); if (!r.ever) return null; const who = r.who[id], t = r.turns.find(x => x.rolls.includes(id)), first = t && t.rolls.find(x => state().roll[x]) === id, all = r.order.length ? r.order : g.sides.flatMap(s => s.p);
    const mark = by => { const { ...roll } = state().roll[id]; if (by) roll.by = by; else delete roll.by; saveRoll(id, roll); }, was = state().roll[id].by;
    return h('div.whose-roll', {}, h('h3', {}, 'Whose roll was it?'),
      h('div.chips', {}, all.map(p => h('button.chip', { id: `whose-${p}`, 'aria-pressed': String(p === who), onclick: () => { done(); if (p === who) return draw(); mark(p); say(`That roll is ${name(p)}’s. The rolls after it follow the order.`, () => mark(was)); } }, one(p, g), name(p)))),
      t && first && h('p.soft', {}, t.ms == null ? 'This turn isn’t timed, because a roll was added later.' : `This turn ${t.open ? 'has taken' : 'took'} ${T.clock(t.ms)}${t.skip ? ', and isn’t counted' : ''}. `,
        t.ms != null && h('button.link', { id: 'skip-turn', onclick: () => { flag(t, t.skip ? { ok: true } : { skip: true }); draw(); } }, t.skip ? 'Count it' : 'Don’t count it')),
      t && !first && h('p.soft', {}, `${name(t.who)} rolled again in the same turn.`));
  };

  /* ---- The order: tap everyone in turn ---- */
  const STEP = 15000, FIRST = 120000;
  const usual = (gid, g) => { // the limit this kind of game had last time
    const st = state(), last = Object.entries(st.game).filter(([id, x]) => id !== gid && !x.gone && x.type === g.type && T.orders(x).some(o => o.ids.length)).sort((a, b) => b[1].t - a[1].t)[0];
    return last ? T.orders(last[1]).filter(o => o.ids.length).pop().max || null : FIRST;
  };
  const starter = (gid, g) => !read(gid).rolls.length && g.sides.some(s => s.p.includes(g.first)) ? [g.first] : []; // the roulette's pick is number 1 already
  const openOrder = gid => { const r = read(gid), g = state().game[gid]; open({ turns: true, game: gid, ids: r.on ? r.order.slice() : starter(gid, g), all: false, ...(r.timer && { max: r.on ? r.max : usual(gid, g) }) }); };
  const limit = q => { const set = ms => { q.max = ms; draw(); }; return [h('h3', {}, 'The most time for one turn'),
    h('div.limit', {}, h('button', { id: 'less', 'aria-label': '15 seconds less', disabled: !q.max || q.max <= STEP, onclick: () => set(q.max - STEP) }, '−'), h('strong', { id: 'max', role: 'status' }, q.max ? T.clock(q.max) : 'No limit'), h('button', { id: 'more', 'aria-label': '15 seconds more', disabled: q.max >= 3600000, onclick: () => set((q.max || 0) + STEP) }, '+')),
    h('div.chips', {}, [30, 60, 120, 180, 300, 0].map(s => h('button.chip', { id: `max-${s}`, 'aria-pressed': String((q.max || 0) === s * 1000), onclick: () => set(s * 1000 || null) }, s ? s < 60 ? `${s} sec` : `${s / 60} min` : 'No limit'))),
    h('p.soft', {}, q.max ? 'At the limit the timer turns red and counts on. The turn only moves when someone passes.' : 'The clock counts up, and everyone’s times are still kept.')]; };
  const sheet = q => {
    const st = state(), g = st.game[q.game]; if (!g) return null; if (q.pass) return passSheet(q);
    const r = read(q.game), here = g.sides.flatMap(s => s.p), full = q.ids.length === here.length, old = r.rolls.filter(x => !r.who[x.id]).length;
    const teams = r.timer && !!(st.type[g.type] || {}).teams; // an order from another game would put partners side by side
    const lead1 = starter(q.game, g)[0], from1 = l => { const i = l ? l.indexOf(lead1) : -1; return i > 0 ? [...l.slice(i), ...l.slice(0, i)] : l; };
    const before = (!q.ids.length || q.ids.length === 1 && q.ids[0] === lead1) && from1(Object.entries(st.game).filter(([id, x]) => id !== q.game && !x.gone && (!teams || x.type === g.type) && T.orders(x).some(o => o.ids.length)).sort((a, b) => b[1].t - a[1].t)
      .map(([, x]) => T.orders(x).filter(o => o.ids.length).pop().ids).find(ids => ids.length === here.length && ids.every(id => here.includes(id))));
    const pairs = teams && q.ids.length < 2 && g.sides.some(s => s.p.length > 1), mix = pairs ? [0, 1, 2, 3].flatMap(i => g.sides.map(s => s.p[i]).filter(Boolean)) : [], from = Math.max(0, mix.indexOf(q.ids[0])), apart = [...mix.slice(from), ...mix.slice(0, from)];
    return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': r.timer ? 'Turn timer' : 'Player order' },
      h('h2', {}, r.timer ? 'Turn timer' : 'Who goes when?'), h('p.soft', {}, `Tap everyone in the order they take their turns, starting with who ${r.timer ? 'goes' : 'rolls'} first.`),
      h('div.order', {}, here.map(id => { const k = q.ids.indexOf(id); return h('button', { id: `order-${id}`, 'aria-pressed': String(k >= 0), 'aria-label': `${name(id)}${k >= 0 ? `, number ${k + 1}` : ''}`, onclick: () => { q.ids = k >= 0 ? q.ids.filter(x => x !== id) : [...q.ids, id]; draw(); } }, h('i', {}, k >= 0 ? k + 1 : ''), one(id, g), h('b', {}, name(id))); })),
      q.ids.length > 0 && h('button.link', { id: 'order-again', onclick: () => { q.ids = []; draw(); } }, 'Start over'),
      before && h('button', { id: 'order-last', onclick: () => { q.ids = before.slice(); draw(); } }, `Same as last time: ${before.map(name).join(', ')}`),
      pairs && apart.join() !== (before || []).join() && h('button', { id: 'order-pairs', onclick: () => { q.ids = apart.slice(); draw(); } }, `Partners take turns apart: ${apart.map(name).join(', ')}`),
      !r.ever && old > 0 && h('label.check', {}, h('input', { type: 'checkbox', id: 'order-all', ...(q.all && { checked: true }), onchange: e => { q.all = e.target.checked; } }), old === 1 ? 'Give the roll so far to the first player' : `Give the ${old} rolls so far to players too, starting with the first one`),
      r.timer && limit(q),
      h('div.acts', {}, h('button.main', { id: 'save-order', disabled: !full, onclick: () => { close(true); if (r.on && q.ids.join() === r.order.join() && (!r.timer || (q.max || null) === r.max)) return draw(); saveOrder(q.game, q.ids, q.all || !r.rolls.length, r.timer && q.max); } }, full ? r.timer ? r.on ? 'Save the changes' : 'Use this timer' : r.on ? 'Use this order from the next roll' : 'Use this order' : 'Tap everyone first'),
        r.on && h('button', { id: 'order-off', onclick: () => { close(true); saveOrder(q.game, [], false); } }, r.timer ? 'Turn the timer off' : 'Stop tracking turns'), h('button', { id: 'close', onclick: () => close() }, 'Close'))));
  };

  /* Moves the clock without drawing the page again. */
  /* One line about a game for the box at the bottom: who's up and what the clock says. Null without an order. */
  const glance = gid => {
    const r = read(gid); if (!r.on) return null; const cur = r.now; if (!cur) return { who: r.next, line: `${name(r.next)} goes ${r.rolls.length ? 'next' : 'first'}` };
    const f = r.timer ? face(cur) : { text: T.clock(cur.timed ? cur.ms : 0), state: '' };
    return { who: cur.who, text: f.text, paused: !!r.paused, state: r.paused ? 'still' : f.state, line: `${r.paused ? 'Paused, ' : ''}${name(cur.who)}’s turn${!cur.max ? '' : f.state === 'over' ? ', over time' : ', time left'}` };
  };

  let rang = null;
  const tick = (gid, busy) => {
    const e = document.getElementById('clock'); if (!e || !state().game[gid]) return rest(); const r = read(gid); if (r.timer) awake(!!r.now && !r.paused && r.now.ms < T.LONG); if (!r.now || !r.now.timed) return;
    if (r.timer) {
      const f = face(r.now), box = document.getElementById('timer'), note = document.getElementById('clock-note'), bar = document.getElementById('left'); e.textContent = f.text; if (bar) bar.style.width = f.part * 100 + '%'; if (note.textContent !== f.note) note.textContent = f.note; if (box.dataset.state !== f.state) box.dataset.state = f.state;
      if (r.now.over && !r.paused && r.now.ms - r.now.max < 3000 && rang !== r.now.rolls[0]) { rang = r.now.rolls[0]; chime(); }
    } else e.textContent = T.clock(r.now.ms);
    if (!busy && r.now.long && !document.querySelector('.turn .long')) draw.soft();
  };
  const finish = (gid, g) => T.orders(g).some(o => o.ids.length) && !g.nodate && !g.notime ? { ...g, done: Date.now() } : g; // ends the last turn
  return { lead, part, table, timer, glance, rollPart, sheet, upNext, hand, passed, unhand, tick, rest, finish, owners: gid => read(gid).who };
};
