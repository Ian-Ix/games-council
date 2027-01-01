/* Both dice of a roll, for games where each one counts on its own, like Space Base (`pair` in its rules).
   A roll keeps its total as `v`, as in every game, and can have the two dice as `d`: [3, 4]. Everything that goes by the
   total works the same with and without them. */
'use strict';
{
  const face = n => Number.isInteger(n) && n > 0 && n < 7, two = (a, b) => a < b ? [a, b] : [b, a];
  /* A roll's dice, the lower one first. Null when they aren't known, or don't add up to the total any more. */
  const dice = r => { const d = r && r.d; return Array.isArray(d) && d.length === 2 && d.every(face) && d[0] + d[1] === r.v ? two(...d) : null; };
  const ways = v => [1, 2, 3, 4, 5, 6].filter(a => face(v - a) && a <= v - a).map(a => [a, v - a]); // every pair that makes a total
  /* How often each face came up. Only rolls with both dice count, and `left` says how many others there are. */
  const faces = rolls => { const all = rolls.map(dice).filter(Boolean), counts = [1, 2, 3, 4, 5, 6].map(f => all.flat().filter(x => x === f).length); return { counts, rolls: all.length, left: rolls.length - all.length, expected: all.length / 3 }; };
  const said = d => `${d[0]} and ${d[1]}`, short = d => d.join('+');

  const PIPS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6.5], [17, 6.5], [7, 12], [17, 12], [7, 17.5], [17, 17.5]] };
  const pips = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '2 2 20 20'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300"/>`).join(''); return s; };

  const view = h => {
    /* Two rows of dice. `now` is what is picked so far, [3, null], and `pick` gets the row and the number. */
    const rows = (now, pick, id = 'die') => h('div.twodice', {}, ['One die', 'Other die'].map((label, i) => h('div', { role: 'group', 'aria-label': label }, h('span', { 'aria-hidden': 'true' }, label),
      [1, 2, 3, 4, 5, 6].map(n => h('button', { id: `${id}-${i + 1}-${n}`, 'aria-label': `${label}: ${n}`, 'aria-pressed': String(now[i] === n), onclick: () => pick(i, n) }, pips(n))))));
    const choices = (v, take) => h('div.chips', {}, ways(v).map(d => h('button.chip', { id: 'made-' + d.join(''), onclick: () => take(d) }, short(d))));
    const chart = f => { const top = Math.max(3, ...f.counts, f.expected) * 1.08; return [
      h('div.chart.six', { role: 'img', 'aria-label': 'Single dice. ' + f.counts.map((c, i) => `${i + 1}: ${c} rolled, ${f.expected.toFixed(1)} expected`).join('. ') },
        f.counts.map((c, i) => h('div', {}, h('b', {}, c || ''), h('span', {}, h('i', { style: `height:${c / top * 100}%` }), h('u', { style: `bottom:${f.expected / top * 100}%` })), h('small', {}, i + 1)))),
      f.left > 0 && h('p.key', { id: 'left-out' }, `Not counted here: ${f.left} ${f.left === 1 ? 'roll' : 'rolls'} with only a total.`)]; };
    return { rows, choices, chart };
  };
  IGC.pair = { dice, ways, faces, said, short, view };
}
