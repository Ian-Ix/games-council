/* The rounds on screen: a running table, one player's hand, and what each card is worth. */
'use strict';
IGC.tallyView = ({ h, store, state, view, draw, say, icon, name, names, label, saveGame, open, close, later, more }) => {
  const T = IGC.tally, NAMES = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King', X: 'Joker' }, SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const said = r => NAMES[r] || r, face = r => r === 'X' ? 'Joker' : r, plural = r => said(r) + (r === '6' ? 'es' : 's');
  const who = (g, i) => names(g.sides[i].p), points = n => `${IGC.num(n)} ${n === 1 ? 'point' : 'points'}`, count = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const read = gid => T.read(state(), gid);
  const place = (r, n) => r.rounds.findIndex(x => x.n === n) + 1; // deleted rounds don't count

  /* ---- Saving. A hand goes in as a whole, and each change can be undone. ---- */
  const row = x => ({ cards: x.cards, ...(x.typed != null && { typed: x.typed }), ...(x.out && !x.cards.length && { out: true }), ...(x.note && { note: x.note }) });
  const putHand = (gid, n, i, x) => {
    const r = read(gid); if (!r) return;
    const y = T.hand(row(x), r.worth), k = place(r, n);
    store.put('set', T.handId(gid, n, i), row(x), `${label(gid)}, round ${k}: ${who(r.g, i)} ${y.score != null ? 'has ' + IGC.num(y.score) : y.cards.length ? 'has ' + count(y.cards.length) : 'is empty again'}`);
    return y;
  };
  const take = (gid, n, i, x) => {
    const r = read(gid), was = r && r.rounds.find(q => q.n === n); if (!was) return;
    const y = putHand(gid, n, i, x);
    say(y.score != null ? `${who(r.g, i)}: ${points(y.score)} in round ${place(r, n)}.` : y.cards.length ? `${who(r.g, i)}: ${count(y.cards.length)} in round ${place(r, n)}.` : `${who(r.g, i)} has nothing in round ${place(r, n)}.`, () => putHand(gid, n, i, was.hands[i]));
  };
  const known = w => Object.fromEntries(Object.entries(w).filter(([, v]) => v != null));
  const addRound = (gid, r) => {
    if (!r.next) return;
    store.put('set', T.roundId(gid, r.next), { g: gid }, `${label(gid)}: round ${r.rounds.length + 1} added`);
    if (r.g.end && !r.g.cards) saveGame(gid, { ...state().game[gid], cards: known(r.worth) }); // rounds added to a finished game: later rule changes leave it alone
    view().round = r.next; draw();
  };

  /* ---- The table ---- */
  const part = (gid, g) => {
    const r = read(gid), v = view(); if (!r) return null;
    if (!r.rounds.length && !v.tally && (g.end || g.nodate || g.notime)) return h('section.band.tally', {}, h('button.link', { id: 'tally-add', onclick: () => { v.tally = true; draw(); } }, 'Add the rounds'));
    const last = r.rounds[r.rounds.length - 1], now = r.rounds.find(x => x.n === v.round) || last, fresh = last && !last.hands.some(x => x.any);
    const lead = r.full ? T.best(r.even, r.type.low) : [], none = Object.values(r.worth).every(x => x == null);
    const lack = [...new Set(r.rounds.flatMap(x => x.hands.filter(y => y.typed == null).flatMap(y => T.missing(y.cards, r.worth))))].sort((a, b) => T.RANKS.indexOf(a) - T.RANKS.indexOf(b));
    const cell = (x, i, k) => {
      const y = x.hands[i], t = y.score != null ? IGC.num(y.score) : y.cards.length ? count(y.cards.length) : 'Add';
      return h('td', {}, h('button.cell', { class: 'cell' + (y.unsure && y.typed == null ? ' look' : '') + (y.any ? '' : ' empty'), id: `cell-${x.n}-${i}`, 'aria-label': `${who(g, i)}, round ${k + 1}: ${y.any ? t : 'nothing yet'}`, onclick: () => openHand(gid, x.n, i) }, t));
    };
    return h('section.band.tally', {}, h('h2', {}, 'The rounds'),
      r.full > 0 && h('p.lead', { role: 'status' }, h('b', {}, list(lead.map(i => who(g, i)))), ` ${g.end ? 'finished' : lead.length > 1 ? 'are' : 'is'} ${lead.length > 1 ? 'tied for the lead' : 'ahead'} with ${IGC.num(r.even[lead[0]])} after ${r.full} ${r.full === 1 ? 'round' : 'rounds'}.`),
      !r.rounds.length && h('p.soft', {}, 'Add a round, then enter the cards each player has left. The totals add up as you go.'),
      r.rounds.length > 0 && h('div.table', {}, h('table', { style: `min-width:${50 + g.sides.length * 46}px` },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Round'), g.sides.map((s, i) => h('th', { scope: 'col' }, s.p.map(id => icon(id, g)), h('span', {}, who(g, i)))))),
        h('tbody', {}, r.rounds.map((x, k) => h('tr', { class: x === now ? 'now' : null }, h('th', { scope: 'row' }, h('button.cell', { id: `round-${x.n}`, 'aria-pressed': String(x === now), 'aria-label': `Open round ${k + 1}`, onclick: () => { v.round = x.n; draw(); } }, k + 1)), g.sides.map((s, i) => cell(x, i, k))))),
        h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, 'Total'), r.totals.map((t, i) => h('td', {}, h('b', { class: lead.includes(i) ? 'first' : null }, IGC.num(t)))))))),
      r.rounds.some(x => x.hands.some(y => y.unsure && y.typed == null)) && h('p.soft', {}, 'Yellow scores have a card that the photo didn’t show clearly. Tap them to check.'),
      lack.length > 0 && h('p', { role: 'alert' }, `Some scores are waiting: ${list(lack.map(plural))} ${lack.length > 1 ? 'have' : 'has'} no value yet.`),
      (none || lack.length > 0) && !g.cards ? h('button', { id: 'worth', onclick: () => open({ tally: 'worth', type: g.type, game: gid }) }, 'Set what each card is worth')
        : h('button.link', { id: 'worth', onclick: () => open({ tally: 'worth', type: g.type, game: gid }) }, 'What each card is worth'),
      now && round(gid, g, r, now),
      r.next && !fresh && h('button.main', { id: 'add-round', onclick: () => addRound(gid, r) }, `Add round ${r.rounds.length + 1}`));
  };
  /* The round that is open: who went out, photos, and deleting it. */
  const round = (gid, g, r, x) => {
    const k = place(r, x.n), idle = g.sides.map((s, i) => i).filter(i => !x.hands[i].any), outs = g.sides.map((s, i) => i).filter(i => x.hands[i].out && x.hands[i].typed == null);
    const label = i => [g.sides[i].p.map(id => icon(id, g)), who(g, i)];
    return h('div.round', {}, h('h3', {}, `Round ${k}`),
      idle.length + outs.length > 0 && [h('p.soft', {}, 'Who went out? They have no cards left and get 0.'),
        h('div.chips', { role: 'group', 'aria-label': 'Who went out' }, [...idle, ...outs].sort((a, b) => a - b).map(i => h('button.chip', { id: `out-${i}`, 'aria-pressed': String(outs.includes(i)), onclick: () => take(gid, x.n, i, { cards: [], out: !outs.includes(i) }) }, label(i))))],
      more.hand && more.hand.round({ h, key: gid + '-' + x.n, sides: g.sides.map((s, i) => ({ name: who(g, i), any: x.hands[i].any, score: x.hands[i].score, cards: x.hands[i].cards })), redraw: draw,
        take: (i, y) => take(gid, x.n, i, y), back: (i, y) => { putHand(gid, x.n, i, y); }, was: i => x.hands[i], open: i => openHand(gid, x.n, i) }),
      h('p.soft', {}, idle.length ? `Nothing yet for ${list(idle.map(i => who(g, i)))}. Tap Add in the table to enter ${more.hand ? 'their' : 'the'} cards or type a score.` : 'Tap any score in the table to change it.'),
      h('button.link.danger', { id: 'drop-round', onclick: () => {
        store.put('set', T.roundId(gid, x.n), { g: gid, gone: true }, `Deleted: ${labelOf(gid)}, round ${k}`);
        view().round = null; say(`Round ${k} was deleted.`, () => store.put('set', T.roundId(gid, x.n), { g: gid }, `${labelOf(gid)}: round ${k} is back`));
      } }, `Delete round ${k}`));
  };
  const labelOf = label;

  /* ---- One hand. Taps are kept here and saved once, when the pop-up closes. ---- */
  const openHand = (gid, n, side) => {
    const r = read(gid), x = r && r.rounds.find(q => q.n === n); if (!x) return draw();
    const now = { ...x.hands[side], cards: x.hands[side].cards.slice() };
    const q = { tally: 'hand', game: gid, n, side, now, was: JSON.stringify(row(now)), at: null, leave: () => { if (JSON.stringify(row(q.now)) !== q.was) { q.was = JSON.stringify(row(q.now)); take(gid, n, side, q.now); } } };
    open(q);
  };
  document.addEventListener('visibilitychange', () => { const q = open(); if (document.hidden && q && q.tally === 'hand') q.leave(); });
  const dialog = (title, ...kids) => h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, kids));
  const chip = (c, k, q) => { const x = T.card(c), red = x.suit === 'h' || x.suit === 'd';
    return h('button.playing', { class: 'playing' + (red ? ' red' : '') + (x.unsure ? ' look' : ''), id: `card-${k}`, 'aria-pressed': String(q.at === k), 'aria-label': `${said(x.rank)}${x.suit ? ' of ' + { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' }[x.suit] : ''}${x.unsure ? ', not clear in the photo' : ''}`, onclick: () => { q.at = q.at === k ? null : k; draw(); } }, face(x.rank), SUITS[x.suit] || ''); };
  const handSheet = q => {
    const r = read(q.game), x = r && r.rounds.find(y => y.n === q.n); if (!x || !r.g.sides[q.side]) return null;
    const g = r.g, k = place(r, q.n), nm = who(g, q.side), y = T.hand(row(q.now), r.worth), lack = T.missing(y.cards, r.worth), edit = c => { Object.assign(q.now, c); draw(); };
    const tap = rank => {
      const cards = q.now.cards.slice();
      if (q.at != null && cards[q.at]) { cards[q.at] = T.text({ rank, suit: T.card(cards[q.at]).suit }); q.at = null; } else if (cards.length < 60) cards.push(rank);
      if (navigator.vibrate) navigator.vibrate(15); edit({ cards, out: false });
    };
    const next = [...g.sides.keys()].slice(1).map(i => (q.side + i) % g.sides.length).find(i => !x.hands[i].any);
    return dialog(`${nm}, round ${k}`, h('h2', {}, g.sides[q.side].p.map(id => icon(id, g)), `${nm}, round ${k}`),
      more.hand && more.hand.hand({ h, key: `${q.game}-${q.n}-${q.side}`, name: nm, some: y.cards.length > 0, redraw: draw, take: got => {
        if (open() !== q) return take(q.game, q.n, q.side, got); // read after the pop-up was closed
        q.at = null; q.now = { cards: got.cards, typed: null, out: false, note: got.note }; q.leave(); draw();
      } }),
      y.cards.length > 0 ? h('div.fan', { role: 'group', 'aria-label': 'Cards left' }, y.cards.map((c, i) => chip(c, i, q))) : h('p.soft', {}, y.out ? `${nm} went out, so this round is 0.` : `Tap each card ${nm} has left.`),
      y.note && h('p', { role: 'alert' }, y.note, ' ', h('button.link', { id: 'note-ok', onclick: () => edit({ note: '' }) }, 'Done')),
      y.unsure && h('p.soft', {}, 'Yellow cards weren’t clear in the photo. ', h('button.link', { id: 'cards-ok', onclick: () => { q.at = null; edit({ cards: q.now.cards.map(c => c.replace('?', '')) }); } }, 'They’re right')),
      q.at != null && h('p', { role: 'status' }, 'Pick the right card, or ', h('button.link', { id: 'card-off', onclick: () => { const cards = q.now.cards.filter((c, i) => i !== q.at); q.at = null; edit({ cards }); } }, 'take this one out'), '.'),
      h('div.pad.ranks', {}, T.RANKS.map(c => h('button', { id: `rank-${c}`, 'aria-label': `${q.at != null ? 'Change it to' : 'Add'} ${said(c)}`, onclick: () => tap(c) }, face(c), r.worth[c] != null && h('small', {}, IGC.num(r.worth[c]))))),
      y.cards.length > 0 && h('p.sum', {}, y.added != null ? [h('b', {}, IGC.num(y.added)), ` from ${count(y.cards.length)}.`] : `${count(y.cards.length)}. ${list(lack.map(plural))} ${lack.length > 1 ? 'have' : 'has'} no value yet, so there is no score.`),
      h('label.pick', {}, y.cards.length ? 'Or type a score to use instead' : 'Or type the score', h('input.n', { id: 'hand-typed', type: 'number', inputmode: 'numeric', step: 'any', value: y.typed ?? '', onchange: e => { q.now.typed = e.target.value === '' ? null : Number(e.target.value); later(); } })),
      y.typed != null && y.cards.length > 0 && h('p.soft', {}, `The typed ${IGC.num(y.typed)} counts, not the cards. `, h('button.link', { id: 'use-cards', onclick: () => edit({ typed: null }) }, 'Use the cards')),
      h('div.acts.row2', {},
        !y.cards.length && y.typed == null && h('button', { id: 'went-out', 'aria-pressed': String(y.out), onclick: () => edit({ out: !y.out }) }, 'Went out, 0 points'),
        y.any && h('button', { id: 'clear-hand', onclick: () => { q.at = null; edit({ cards: [], typed: null, out: false, note: '' }); } }, 'Clear it')),
      h('div.acts', {}, next != null && h('button', { id: 'next-hand', onclick: () => { close(true); openHand(q.game, q.n, next); } }, `Save, then ${who(g, next)}`), h('button.main', { id: 'close', onclick: () => close() }, 'Done')));
  };

  /* ---- What each card is worth ---- */
  const worthSheet = q => {
    const st = state(), type = st.type[q.type], g = q.game && st.game[q.game]; if (!type) return null;
    const kept = g && g.end && g.cards, w = T.worths(kept ? g : {}, type), now = T.worths({}, type), end = h('button.main', { id: 'close', onclick: () => close() }, 'Done');
    if (kept) return dialog('What each card is worth', h('h2', {}, 'What each card is worth'), h('p.soft', {}, 'This game keeps the values it was finished with.'),
      h('dl.worths', {}, T.RANKS.map(r => h('div', {}, h('dt', {}, face(r)), h('dd', {}, w[r] == null ? 'None' : IGC.num(w[r]))))),
      h('div.acts', {}, T.RANKS.some(r => now[r] != null && now[r] !== w[r]) && h('button', { id: 'new-worth', onclick: () => { close(true); saveGame(q.game, { ...st.game[q.game], cards: known(now) }); say('This game now uses the values under Rules.', () => saveGame(q.game, g)); } }, 'Use the values that are under Rules now'), end));
    const save = part => { const cards = known({ ...T.worths({}, state().type[q.type]), ...part }); store.put('type', q.type, { ...state().type[q.type], cards }, `Rule: ${type.name} cards are worth ${T.RANKS.filter(r => cards[r] != null).map(r => `${face(r)} ${cards[r]}`).join(', ') || 'nothing yet'}`); };
    const plain = ['3', '4', '5', '6', '7', '8', '9', '10'];
    return dialog('What each card is worth', h('h2', {}, `What each card is worth in ${type.name}`), h('p.soft', {}, 'Points for each card left in a hand. A change counts for games still being played. Finished games keep their own values.'),
      h('div.worths', {}, T.RANKS.map(r => h('label', {}, face(r), h('input.n', { id: `worth-${r}`, type: 'number', inputmode: 'numeric', step: 'any', value: w[r] ?? '', 'aria-label': `${said(r)} is worth`, onchange: e => save({ [r]: e.target.value === '' ? null : Number(e.target.value) }) })))),
      h('div.acts', {}, plain.some(r => w[r] == null) && h('button', { id: 'plain-worth', onclick: () => save(Object.fromEntries(plain.map(r => [r, w[r] ?? Number(r)]))) }, 'Count 3 to 10 at their number'), end));
  };
  const sheet = q => q.tally === 'hand' ? handSheet(q) : worthSheet(q);

  /* ---- For the result ---- */
  const has = gid => { const r = read(gid); return !!(r && r.used); };
  const winner = (gid, g) => { const r = read(gid); return r && r.used && g.sides.every(s => typeof s.score === 'number') ? T.best(g.sides.map(s => s.score), r.type.low) : null; };
  const worked = (gid, i) => { const r = read(gid); return r && r.used ? r.final[i] : null; };
  const keep = (gid, g) => has(gid) ? { ...g, cards: known(read(gid).worth) } : g; // when a game ends
  const waits = (gid, g) => { const r = read(gid); return r && r.used ? g.sides.map((s, i) => i).filter(i => typeof g.sides[i].score !== 'number').map(i => who(g, i)) : []; };
  return { part, sheet, has, winner, worked, keep, waits };
};
