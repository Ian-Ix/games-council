/* Ticket to Ride on screen: the redrawn board, each player's tickets, and changing any of it by hand. */
'use strict';
IGC.rideView = ({ h, store, state, view, draw, say, icon, pawn, paint, name, names, color, label, saveGame, open, close, more }) => {
  const R = IGC.ride, NS = 'http://www.w3.org/2000/svg';
  const LINES = ['#c2185b', '#00796b', '#6a1b9a', '#e65100', '#1565c0', '#558b2f', '#5d4037', '#ad1457', '#00838f', '#283593', '#827717', '#bf360c'];
  const s = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e; };
  const city = (m, c) => m.cities[c][0], between = (m, a, b) => `${city(m, a)} to ${city(m, b)}`, trains = n => `${n} ${n === 1 ? 'train' : 'trains'}`;
  const who = (g, i) => names(g.sides[i].p), cardKey = c => [c[0], c[1]].sort().join('');

  /* ---- Saving. Always from the newest state, and each change can be undone. ---- */
  const saveBoard = (gid, r, change, what, note) => {
    const row = x => ({ map: x.map, own: x.own, check: x.check, notes: x.notes, marks: x.marks }), put = (x, w) => store.put('set', R.boardId(gid), row(x), `${label(gid)}: ${w}`);
    put({ ...r, ...change }, what); if (note) say(note, () => put(r, 'changed back'));
  };
  const saveCards = (gid, r, i, cards, check, what, note) => {
    const put = (c, k, w) => store.put('set', R.cardsId(gid, i), { cards: c, check: k }, `${label(gid)}: ${w}`);
    put(cards, check, what); if (note) say(note, () => put(r.cards[i], r.checkCards[i], 'changed back'));
  };
  const give = (gid, r, g, track, i) => {
    const own = { ...r.own }, t = r.m.tracks[track], pair = t.id.slice(0, 6); if (i == null) delete own[track]; else own[track] = i;
    const text = i == null ? `${between(r.m, t.a, t.b)} is open again.` : `${who(g, i)} has ${between(r.m, t.a, t.b)}.`;
    saveBoard(gid, r, { own, check: r.check.filter(x => x !== pair) }, text, text);
  };

  /* ---- The board ---- */
  const track = (m, t) => { // where one track runs, beside its twin when there are two
    const [, x1, y1] = m.cities[t.a], [, x2, y2] = m.cities[t.b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, o = t.side * 7.5;
    return { ux, uy, L, at: (d, off = 0) => [x1 + ux * d - uy * (o + off), y1 + uy * d + ux * (o + off)], out: t.side < 0 ? -1 : 1 };
  };
  const board = (gid, r, g, sum, sel) => {
    const { m, own } = r, dye = g.sides.map(x => IGC.COLORS[color(x.p[0], g)]), GAP = 12, dim = i => sel.side != null && i !== sel.side;
    const cars = Object.values(m.tracks).map(t => {
      const p = track(m, t), i = own[t.id], step = (p.L - GAP * 2) / t.n, turn = Math.atan2(p.uy, p.ux) * 180 / Math.PI;
      return s('g', { opacity: i == null ? sel.side != null ? .45 : .8 : dim(i) ? .22 : 1 }, Array.from({ length: t.n }, (_, k) => {
        const [x, y] = p.at(GAP + step * (k + .5)), w = Math.max(6, step - 3);
        return s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})` },
          i == null ? s('rect', { x: -w / 2, y: -4.5, width: w, height: 9, rx: 2, fill: IGC.COLORS[t.color], 'fill-opacity': .3, stroke: t.color === 'white' ? '#9c8f7c' : IGC.COLORS[t.color], 'stroke-width': 1 })
            : [s('rect', { x: -w / 2, y: -6, width: w, height: 12, rx: 3, fill: dye[i], stroke: '#17131c', 'stroke-width': 1.4 }), s('path', { d: `M${-w / 2 + 4} -2.500H${w / 2 - 4}`, stroke: dye[i] === IGC.COLORS.white || dye[i] === IGC.COLORS.yellow ? '#17131c' : '#fff', 'stroke-width': 1.6, 'stroke-dasharray': '3 3', opacity: .75 })]);
      }));
    });
    /* One line for each finished ticket, along the tracks that satisfy it. Lines on the same track run side by side. */
    const lanes = {}, lines = [], rings = {};
    const run = (ids, from, stroke, wide) => {
      let c = from, d = ''; const pts = [];
      ids.forEach(id => {
        const t = m.tracks[id], p = track(m, t), k = lanes[id] = (lanes[id] || 0) + 1, off = p.out * (6 + k * 5), on = t.a === c, ends = [p.at(8, off), p.at(p.L - 8, off)];
        pts.push(...(on ? ends : ends.reverse())); c = on ? t.b : t.a;
      });
      const start = m.cities[from], end = m.cities[c]; d = 'M' + [[start[1], start[2]], ...pts, [end[1], end[2]]].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
      lines.push(s('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': wide + 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), s('path', { d, class: 'ticket', fill: 'none', stroke, 'stroke-width': wide, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      rings[from] = rings[c] = stroke;
    };
    sum.sides.forEach((x, i) => {
      if (dim(i)) return;
      if (sel.side != null && sel.card === 'long') { if (x.long.n) run(x.long.path, x.long.from, '#c79100', 5); return; }
      x.cards.forEach((c, k) => {
        if (sel.card != null && sel.card !== k) return;
        if (c.path) run(c.path, c.a, LINES[k % LINES.length], 3.4);
        else if (sel.card === k) { const a = m.cities[c.a], b = m.cities[c.b]; lines.push(s('path', { d: `M${a[1]} ${a[2]}L${b[1]} ${b[2]}`, stroke: '#b3200e', 'stroke-width': 3, 'stroke-dasharray': '3 8', 'stroke-linecap': 'round' })); rings[c.a] = rings[c.b] = '#b3200e'; }
      });
    });
    const check = new Set(r.check);
    const spots = m.pairs.map(p => { // wide, invisible strips to tap
      const a = m.cities[p.a], b = m.cities[p.b], d = `M${a[1]} ${a[2]}L${b[1]} ${b[2]}`;
      return [check.has(p.id) && s('path', { d, stroke: '#ffc524', 'stroke-width': 30, opacity: .55 }), s('path', { d, class: 'spot', 'data-pair': p.id, stroke: 'transparent', 'stroke-width': p.tracks.length > 1 ? 32 : 26 })];
    });
    const SIDE = { n: [0, -14, 'middle'], s: [0, 26, 'middle'], e: [13, 6, 'start'], w: [-13, 6, 'end'], ne: [8, -11, 'start'], nw: [-8, -11, 'end'], se: [8, 22, 'start'], sw: [-8, 22, 'end'] };
    const towns = Object.entries(m.cities).map(([c, [n, x, y, at]]) => [s('circle', { cx: x, cy: y, r: rings[c] ? 9 : 7, fill: rings[c] || '#fffaf0', stroke: rings[c] ? '#fff' : '#2b1238', 'stroke-width': 2.5 }),
      s('text', { x: x + SIDE[at][0], y: y + SIDE[at][1], 'text-anchor': SIDE[at][2] }, n)]);
    const svg = s('svg', { viewBox: '-36 22 1090 698', role: 'img', 'aria-label': `The board. ${sum.sides.map((x, i) => `${who(g, i)} has ${trains(x.trains)}`).join(', ')}` }, spots.map(x => x[0]), cars, lines, towns, spots.map(x => x[1]));
    svg.addEventListener('click', e => { const id = e.target.getAttribute && e.target.getAttribute('data-pair'); if (id) tapRoute(gid, id); });
    const box = h('div.map', { class: 'map' + (view().big ? ' big' : ''), tabindex: 0, onscroll: () => { view().mapAt = [box.scrollLeft, box.scrollTop]; } }, svg);
    if (view().big) Promise.resolve().then(() => { const at = view().mapAt || [box.scrollWidth / 3, 0]; box.scrollTo(at[0], at[1]); });
    return box;
  };

  /* With a player picked, a tap gives them the route or takes it back. Otherwise it asks who has it. */
  const tapRoute = (gid, id) => {
    const st = state(), g = st.game[gid], r = R.read(st, gid), i = view().side, p = r.m.pairs.find(x => x.id === id);
    if (i == null) return open({ ride: 'route', game: gid, pair: id });
    const mine = p.tracks.find(t => r.own[t] === i), free = p.tracks.find(t => r.own[t] == null);
    if (mine) give(gid, r, g, mine, null); else if (free) give(gid, r, g, free, i); else open({ ride: 'route', game: gid, pair: id });
  };

  const part = (gid, g) => {
    const st = state(), r = R.read(st, gid), v = view(); if (!r) return null;
    if (!r.has && !v.ride && (g.end || g.nodate || g.notime)) return [holders(gid, g, r), h('section.band.ride', {}, h('button.link', { id: 'ride-add', onclick: () => { v.ride = true; draw(); } }, 'Add the board'))];
    const n = g.sides.length, sum = R.score(r.map, r.own, r.cards, n), list = g.sides.map((x, i) => who(g, i)), side = v.side != null && v.side < n ? v.side : null, sel = { side, card: side == null ? null : v.card };
    const pick = i => { v.side = i; v.card = null; draw(); }, one = i => g.sides[i].p.map(id => [pawn(id, g), icon(id, g)]);
    const doubts = R.doubts(r.map, r.own, r.cards, n, list, r.marks);
    const x = side != null && sum.sides[side];
    const seeCard = k => { v.card = v.card === k ? null : k; draw(); };
    const swatch = c => h('i.swatch', { style: `background:${c}` });
    return [holders(gid, g, r), h('section.band.ride', {},
      h('h2', {}, 'The board'),
      more.ride && more.ride.board({ gid, g, r, names: list, color: i => color(g.sides[i].p[0], g), redraw: draw, h, take: (own, check, notes, marks) => { const now = R.read(state(), gid); if (now) saveBoard(gid, now, { own, check, notes, marks }, 'read from a photo', 'The board is filled in from the photo.'); } }),
      h('div.chips.tight', { role: 'group', 'aria-label': 'Show' }, h('button.chip', { id: 'side-all', 'aria-pressed': String(side == null), onclick: () => pick(null) }, 'Everyone'),
        list.map((nm, i) => h('button.chip', { id: `side-${i}`, 'aria-pressed': String(side === i), onclick: () => pick(i) }, one(i), nm))),
      h('p.soft', {}, side == null ? 'Tap a route to say who has it. Pick a player to fill in their routes.' : `Tap a route to give it to ${list[side]}. Tap it again to take it back.`),
      board(gid, r, g, sum, sel),
      h('button.quiet.zoom', { id: 'zoom', 'aria-pressed': String(!!v.big), onclick: () => { v.big = !v.big; draw(); } }, v.big ? 'Show the whole map' : 'Zoom in'),
      (doubts.length > 0 || r.notes.length > 0 || r.check.length > 0) && h('div.doubts', {}, h('h3', {}, 'Worth a check'),
        h('ul', {}, doubts.map(d => h('li', {}, d.pair ? h('button.link', { onclick: () => open({ ride: 'route', game: gid, pair: d.pair }) }, d.text) : d.text)),
          r.notes.map((t, k) => h('li', {}, t, ' ', h('button.link', { onclick: () => saveBoard(gid, r, { notes: r.notes.filter((_, j) => j !== k) }, 'note cleared') }, 'Done')))),
        r.check.length > 0 && [h('p', {}, 'The photo wasn’t clear on these routes. They’re yellow on the map.'), h('div.chips', {}, r.check.map(id => { const p = r.m.pairs.find(q => q.id === id); return h('button.chip', { onclick: () => open({ ride: 'route', game: gid, pair: id }) }, between(r.m, p.a, p.b)); }))]),
      side == null ? h('div.table', {}, h('table', {}, h('thead', {}, h('tr', {}, ['', 'Routes', 'Tickets', 'Longest', 'Total'].map(t => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, sum.sides.map((y, i) => h('tr', {}, h('th', { scope: 'row' }, h('button.link', { onclick: () => pick(i) }, one(i), list[i])), h('td', {}, y.routes), h('td', {}, plus(y.tickets), h('small', {}, `${y.done} of ${y.cards.length}`)), h('td', {}, y.long.n, y.bonus > 0 && h('small', {}, plus(y.bonus))), h('td', {}, h('b', {}, y.total)))))))
        : [h('p.sum', {}, h('b', {}, x.total), ` ${list[side]} so far: routes ${x.routes}, tickets ${plus(x.tickets)}, longest path ${plus(x.bonus)}. ${trains(Math.max(0, r.m.trains - x.trains))} left.`),
          h('h3', {}, `${list[side]}’s tickets`),
          x.cards.length > 0 && h('ul.cards', {}, x.cards.map((c, k) => h('li', {},
            h('button.card', { id: `card-${k}`, 'aria-pressed': String(sel.card === k), onclick: () => seeCard(k) }, swatch(c.path ? LINES[k % LINES.length] : 'transparent'),
              h('span', {}, between(r.m, c.a, c.b), h('small', {}, c.path ? `Finished with ${trains(c.path.reduce((t, id) => t + r.m.tracks[id].n, 0))}: ${stops(r.m, c).join(', ')}` : 'Not finished'), r.checkCards[side].includes(cardKey([c.a, c.b])) && h('small.hot', {}, 'The photo wasn’t clear. Check this one.')),
              h('b', { class: c.path ? 'up' : 'down' }, plus(c.path ? c.v : -c.v))),
            h('button.quiet', { 'aria-label': `Change ${between(r.m, c.a, c.b)}`, onclick: () => open({ ride: 'card', game: gid, side, at: k }) }, 'Change')))),
          h('div.acts.row2', {}, h('button', { id: 'add-card', onclick: () => open({ ride: 'card', game: gid, side, at: null }) }, 'Add a ticket'), h('button', { id: 'add-route', onclick: () => open({ ride: 'from', game: gid, side }) }, 'Add a route by name')),
          x.long.n > 0 && h('button.card.long', { 'aria-pressed': String(sel.card === 'long'), id: 'card-long', onclick: () => seeCard('long') }, swatch('#c79100'), h('span', {}, 'Longest path', h('small', {}, trains(x.long.n))), h('b', { class: x.bonus ? 'up' : null }, plus(x.bonus)))])];
  };

  /* ---- Everyone's tickets: for each player a box to type a city in, and photos where Claude can read them ---- */
  const CAMERA = 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 10.200a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600z';
  const plus = k => k ? (k < 0 ? '−' : '+') + Math.abs(k) : '0', tickets = n => `${n} ${n === 1 ? 'ticket' : 'tickets'}`;
  const holders = (gid, g, r) => {
    const v = view(), any = Object.keys(r.own).length > 0, photos = more.ride && more.ride.tickets;
    if (!r.has && !v.tix) return h('section.band.ride', {}, h('h2', {}, 'Tickets'), h('p.soft', {}, `Type in each player’s tickets${photos ? ', or take pictures of them' : ''}.`), h('button.wide', { id: 'tix-add', onclick: () => { v.tix = true; draw(); } }, 'Add everyone’s tickets'));
    const sum = R.score(r.map, r.own, r.cards, g.sides.length);
    return h('section.band.ride', {}, h('h2', {}, 'Tickets'), h('p.soft', {}, `Type a city and pick the ticket${photos ? ', or take pictures of the cards' : ''}. Tap a ticket to change it.`),
      h('ul.holders', {}, g.sides.map((x, i) => {
        const y = sum.sides[i], nm = who(g, i);
        return h('li', {}, h('div.holder', {}, x.p.map(id => [pawn(id, g), icon(id, g)]), h('h3', {}, nm), h('small', {}, !y.cards.length ? 'No tickets yet' : any ? `${y.done} of ${tickets(y.cards.length)} finished, ${plus(y.tickets)}` : tickets(y.cards.length))),
          y.cards.length > 0 && h('ul.held', {}, y.cards.map((c, k) => h('li', {}, h('button', { id: `held-${i}-${k}`, onclick: () => open({ ride: 'card', game: gid, side: i, at: k }) },
            h('span', {}, between(r.m, c.a, c.b), any && !c.path && h('small', {}, 'Not finished'), r.checkCards[i].includes(cardKey([c.a, c.b])) && h('small.hot', {}, 'The photo wasn’t clear. Check this one.')),
            h('b', { class: any ? c.path ? 'up' : 'down' : null }, any ? plus(c.path ? c.v : -c.v) : c.v))))),
          entry(gid, g, r, i, nm),
          photos && more.ride.tickets({ gid, g, r, side: i, name: nm, redraw: draw, h, mark: () => s('svg', { viewBox: '0 0 24 24', class: 'line', 'aria-hidden': 'true' }, s('path', { d: CAMERA })), take: (cards, check) => {
            const now = R.read(state(), gid); if (!now) return;
            const have = new Set(now.cards[i].map(cardKey)), add = cards.filter(c => !have.has(cardKey(c)));
            saveCards(gid, now, i, [...now.cards[i], ...add], [...new Set([...now.checkCards[i], ...check])], `${nm}’s tickets read from a photo`, `${tickets(add.length)} added for ${nm}.`);
          } }));
      })));
  };
  /* The box to type in. Its list changes as the letters come, without drawing the page again, so the keyboard stays. */
  const entry = (gid, g, r, i, nm) => {
    const box = h('ul.finds', { id: `finds-${i}`, role: 'listbox', 'aria-label': `Tickets for ${nm}`, hidden: true, onmousedown: e => e.preventDefault() }); let list = [], at = 0;
    const add = c => {
      field.value = ''; const now = R.read(state(), gid); if (!now) return;
      const text = `${nm} has ${between(now.m, c[0], c[1])}.`; if (now.cards[i].some(x => cardKey(x) === cardKey(c))) { draw(); return say(text); }
      saveCards(gid, now, i, [...now.cards[i], c], now.checkCards[i], text, text); draw();
    };
    const other = () => { field.value = ''; field.blur(); open({ ride: 'card', game: gid, side: i, at: null, other: true }); };
    const show = () => {
      const now = R.read(state(), gid) || r, mine = new Set(now.cards[i].map(cardKey)); list = R.find(r.m, field.value).filter(c => !mine.has(cardKey(c))).slice(0, 8); at = Math.min(at, Math.max(0, list.length - 1));
      const typed = !!field.value.trim(), has = c => now.cards.findIndex((l, k) => k !== i && l.some(x => cardKey(x) === cardKey(c)));
      box.hidden = !typed; field.setAttribute('aria-expanded', String(typed)); field.setAttribute('aria-activedescendant', typed && list.length ? `find-${i}-${at}` : '');
      box.replaceChildren(...typed ? [...list.map((c, k) => { const o = has(c); return h('li', { id: `find-${i}-${k}`, role: 'option', 'aria-selected': String(k === at), onclick: () => add(c) }, h('span', {}, between(r.m, c[0], c[1]), o >= 0 && h('small', {}, `${who(g, o)} has this one`)), h('b', {}, c[2])); }),
        !list.length && h('li.none', {}, 'No ticket fits that.'), h('li.other', { id: `find-${i}-other`, role: 'option', 'aria-selected': 'false', onclick: other }, 'Pick two cities yourself')].filter(Boolean) : []);
    };
    const field = h('input', { id: `type-${i}`, type: 'text', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': `finds-${i}`, autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', placeholder: 'Type a city', 'aria-label': `Add a ticket for ${nm}: type a city`,
      oninput: () => { at = 0; show(); const seen = window.visualViewport, low = seen ? seen.offsetTop + seen.height : innerHeight; if (!box.hidden && box.getBoundingClientRect().bottom > low - 70) field.closest('.entry').scrollIntoView({ block: 'start' }); }, // above the keyboard onfocus: show, onblur: () => setTimeout(() => { if (document.activeElement !== field) box.hidden = true; }, 150),
      onkeydown: e => {
        if (e.key === 'Enter') { e.preventDefault(); if (list[at] && field.value.trim()) add(list[at]); }
        else if (/^Arrow(Up|Down)$/.test(e.key) && list.length) { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length; show(); }
        else if (e.key === 'Escape' && field.value) { e.stopPropagation(); field.value = ''; show(); }
      } });
    return h('div.entry', {}, field, box);
  };
  const stops = (m, c) => { let at = c.a; return [city(m, at), ...c.path.map(id => { const t = m.tracks[id]; at = t.a === at ? t.b : t.a; return city(m, at); })]; };

  /* ---- Pop-ups: one route, one ticket, a route by name ---- */
  const dialog = (title, ...kids) => h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h2', {}, title), kids));
  const sheet = q => {
    const st = state(), g = st.game[q.game], r = g && R.read(st, q.game); if (!r) return null;
    const m = r.m, end = h('button', { id: 'close', onclick: close }, 'Close');
    if (q.ride === 'route') {
      const p = m.pairs.find(x => x.id === q.pair), last = p.tracks.length - 1;
      return dialog(between(m, p.a, p.b), h('p.soft', {}, `${trains(p.n)}, ${m.points[p.n]} ${m.points[p.n] === 1 ? 'point' : 'points'}.${last ? ' There are two tracks here.' : ''}`),
        more.ride && more.ride.look && more.ride.look(q.game, p.id, h),
        p.tracks.map((id, k) => [last > 0 && h('h3', {}, `${k ? 'Second' : 'First'} track${m.tracks[id].color === 'gray' ? '' : ', ' + m.tracks[id].color}`),
          h('div.chips', {}, g.sides.map((x, i) => h('button.chip', { id: `own-${k}-${i}`, 'aria-pressed': String(r.own[id] === i), onclick: () => { if (!last) close(true); give(q.game, r, g, id, r.own[id] === i ? null : i); } }, x.p.map(y => [pawn(y, g), icon(y, g)]), who(g, i))),
            h('button.chip', { id: `own-${k}-none`, 'aria-pressed': String(r.own[id] == null), onclick: () => { if (!last) close(true); if (r.own[id] != null || r.check.includes(p.id)) give(q.game, r, g, id, null); else draw(); } }, 'Nobody'))]),
        h('div.acts', {}, r.check.includes(p.id) && h('button', { id: 'right', onclick: () => { close(true); saveBoard(q.game, r, { check: r.check.filter(x => x !== p.id) }, `${between(m, p.a, p.b)} checked`); } }, 'It’s right as it is'), end));
    }
    const towns = Object.keys(m.cities).sort((a, b) => city(m, a).localeCompare(city(m, b)));
    const cityList = (id, now, change) => h('select', { id, onchange: e => { change(e.target.value); e.target.blur(); } }, h('option', { value: '' }, 'Pick a city'), towns.map(c => h('option', { value: c, ...(c === now && { selected: true }) }, city(m, c))));
    if (q.ride === 'from') return dialog(`Add a route for ${who(g, q.side)}`, h('label.pick', {}, 'From', cityList('from', q.from, v => { q.from = v; draw(); })),
      q.from && h('div.chips', {}, m.pairs.filter(p => p.a === q.from || p.b === q.from).map(p => {
        const mine = p.tracks.find(t => r.own[t] === q.side), free = p.tracks.find(t => r.own[t] == null);
        return h('button.chip', { 'aria-pressed': String(!!mine), disabled: !mine && !free, onclick: () => mine ? give(q.game, r, g, mine, null) : give(q.game, r, g, free, q.side) }, `${city(m, p.a === q.from ? p.b : p.a)}`, h('small', {}, trains(p.n)));
      })), h('div.acts', {}, end));
    /* A ticket: from the game's own list, or any two cities. */
    const old = q.at == null ? null : r.cards[q.side][q.at], now = q.card || old || ['', '', 0], set = c => { q.card = c; draw(); };
    const save = c => { close(true); const cards = r.cards[q.side].slice(), text = `${who(g, q.side)} has ${between(m, c[0], c[1])}.`; if (q.at == null) cards.push(c); else cards[q.at] = c; saveCards(q.game, r, q.side, cards, r.checkCards[q.side].filter(k => k !== cardKey(c) && !(old && k === cardKey(old))), text, text); };
    const holder = c => r.cards.findIndex((l, i) => l.some((x, k) => cardKey(x) === cardKey(c) && !(i === q.side && k === q.at)));
    const sorted = m.cards.map(c => city(m, c[0]) < city(m, c[1]) ? c : [c[1], c[0], c[2]]).sort((a, b) => between(m, a[0], a[1]).localeCompare(between(m, b[0], b[1])));
    const listed = sorted.findIndex(c => cardKey(c) === cardKey(now) && c[2] === now[2]), ok = now[0] && now[1] && now[0] !== now[1] && Number.isFinite(now[2]);
    return dialog(old ? `Change ${who(g, q.side)}’s ticket` : `Add a ticket for ${who(g, q.side)}`,
      h('label.pick', {}, 'Ticket', h('select', { id: 'ticket', onchange: e => { const c = sorted[e.target.value]; e.target.blur(); q.other = e.target.value === 'other'; set(c || now); } },
        h('option', { value: '' }, 'Pick a ticket'), sorted.map((c, k) => { const o = holder(c); return h('option', { value: k, ...(k === listed && !q.other && { selected: true }) }, `${between(m, c[0], c[1])}, ${c[2]}${o >= 0 ? ` (${who(g, o)} has it)` : ''}`); }),
        h('option', { value: 'other', ...((q.other || listed < 0 && ok) && { selected: true }) }, 'Another one'))),
      (q.other || listed < 0 && ok) && h('div.pick', {}, h('label.pick', {}, 'From', cityList('ticket-a', now[0], v => set([v, now[1], now[2]]))), h('label.pick', {}, 'To', cityList('ticket-b', now[1], v => set([now[0], v, now[2]]))),
        h('label.pick', {}, 'Points', h('input.n', { id: 'ticket-v', type: 'number', inputmode: 'numeric', min: 1, max: 40, value: now[2] || '', onchange: e => { q.card = [now[0], now[1], Math.max(0, Math.min(99, Math.round(Number(e.target.value)) || 0))]; } }))),
      h('div.acts', {}, h('button.main', { id: 'save-card', disabled: !ok, onclick: () => save(q.card || now) }, 'Save'),
        old && h('button.danger', { id: 'drop-card', onclick: () => { close(true); const text = `${between(m, old[0], old[1])} was taken off ${who(g, q.side)}’s tickets.`; saveCards(q.game, r, q.side, r.cards[q.side].filter((_, k) => k !== q.at), r.checkCards[q.side].filter(k => k !== cardKey(old)), text, text); } }, 'Remove this ticket'), end));
  };
  /* Who wins by the rules, with any typed score counted as typed. Null while there is nothing to go by. */
  const winner = (gid, g) => {
    const r = R.read(state(), gid); if (!r || !Object.keys(r.own).length || g.sides.some(x => typeof x.score !== 'number')) return null;
    return R.winners(R.score(r.map, r.own, r.cards, g.sides.length).sides, g.sides.map(x => x.score));
  };
  const worked = (gid, i) => { const st = state(), r = R.read(st, gid); return r && r.has ? R.score(r.map, r.own, r.cards, st.game[gid].sides.length).sides[i].total : null; };
  return { part, sheet, winner, worked };
};
