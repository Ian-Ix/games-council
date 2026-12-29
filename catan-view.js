/* The points in a game of Catan, one column for each player. Every number can be changed. */
'use strict';
IGC.catanView = ({ h, state, view, draw, say, icon, names, color, saveGame, more }) => {
  const C = IGC.catan, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const blank = { s: 0, c: 0, r: 0, a: 0, v: 0, ask: [], own: [] };
  /* Changes one side's counts, on top of the game as it is now. */
  const save = (gid, change) => { const g = state().game[gid]; saveGame(gid, { ...g, sides: g.sides.map((s, i) => { const x = change(C.parts(s) || { ...blank }, i, !!C.parts(s)); if (!x) return s; const { typed, ...rest } = s; return { ...rest, vp: x, score: C.total(x) }; }) }); };
  const set = (gid, i, k, n) => save(gid, (x, j, had) => {
    const tile = C.PARTS.find(p => p.k === k).tile, mark = l => [...l.filter(y => y !== k), k], y = { ...x, ask: x.ask.filter(y => y !== k), own: mark(x.own) };
    if (j === i) return { ...y, [k]: n };
    return tile && had ? { ...y, [k]: n ? 0 : x[k] } : null; // a tile has one holder, so it leaves the others
  });

  const part = (gid, g) => {
    const v = view(), all = g.sides.map(C.parts), who = is => list(is.map(i => names(g.sides[i].p)));
    if (!C.has(g) && !v.points && (g.end || g.nodate || g.notime)) return h('section.band.tally', {}, h('button.link', { id: 'points-add', onclick: () => { v.points = true; draw(); } }, 'Add where the points came from'));
    const asks = all.some(x => x && x.ask.length), odd = C.doubts(g, who), photo = !g.end && more.catan && more.catan({ gid, g, names: g.sides.map(s => names(s.p)), color: i => color(g.sides[i].p[0], g), h, redraw: draw, say,
      take: found => save(gid, (x, i) => { const f = found[i], keep = Object.fromEntries(x.own.map(k => [k, x[k]])); return { ...x, ...f.vp, ...keep, ask: f.ask.filter(k => !x.own.includes(k)) }; }) });
    const cell = (p, i) => {
      const x = all[i], n = x ? x[p.k] : null, look = !!x && x.ask.includes(p.k), label = `${p.name}, ${names(g.sides[i].p)}${look ? ', check this one' : ''}`;
      if (p.tile) return h('button.cell', { class: 'cell tile' + (look ? ' look' : ''), id: `vp-${p.k}-${i}`, 'aria-pressed': String(!!n), 'aria-label': label, onclick: () => set(gid, i, p.k, n ? 0 : 1) }, n ? '+2' : '');
      return h('select.cell', { class: 'cell' + (look ? ' look' : ''), id: `vp-${p.k}-${i}`, 'aria-label': label, onchange: e => set(gid, i, p.k, Number(e.target.value)) },
        n == null && h('option', { value: '', selected: true }, '–'), Array.from({ length: p.max + 1 }, (_, k) => h('option', { value: k, ...(k === n && { selected: true }) }, k)));
    };
    const top = Math.max(...all.map(x => x ? C.total(x) : -1));
    return h('section.band.tally.points', {}, h('h2', {}, 'Count the points'), photo,
      h('div.table', {}, h('table', { style: `min-width:${84 + g.sides.length * 46}px` },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span.off', {}, 'Points for')), g.sides.map((s, i) => h('th', { scope: 'col', style: `--c:${IGC.COLORS[color(s.p[0], g)]}` }, s.p.map(id => icon(id, g)), h('span', {}, names(s.p)))))),
        h('tbody', {}, C.PARTS.map(p => h('tr', {}, h('th', { scope: 'row' }, p.name), g.sides.map((s, i) => h('td', {}, cell(p, i)))))),
        h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, 'Total'), all.map(x => h('td', {}, h('b', { class: x && C.total(x) === top && top >= C.GOAL ? 'first' : null }, x ? C.total(x) : '–'))))))),
      asks && h('p.soft', {}, 'Yellow ones weren’t clear in the photos. Tap to change them. ', h('button.link', { id: 'points-ok', onclick: () => save(gid, (x, i, had) => had ? { ...x, ask: [], own: [...new Set([...x.own, ...x.ask])] } : null) }, 'They’re all right')),
      odd.map(t => h('p', { role: 'status' }, t)),
      !C.has(g) && h('p.soft', {}, 'Pick each number, and tap a box to give someone Longest Road or Largest Army. The totals add up as you go.'));
  };
  return { part, has: gid => C.has(state().game[gid] || { sides: [] }), winner: (gid, g) => C.winners(g), worked: (gid, i) => { const x = C.parts(state().game[gid].sides[i]); return x ? C.total(x) : null; } };
};
