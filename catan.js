/* Where the points in Catan come from: settlements, cities, the two special tiles and victory point
   cards. The app adds them up. Nothing here draws or saves. */
'use strict';
{
  const PARTS = [
    { k: 's', name: 'Settlements', one: 'settlement', many: 'settlements', each: 1, max: 5 },
    { k: 'c', name: 'Cities', one: 'city', many: 'cities', each: 2, max: 4 },
    { k: 'r', name: 'Longest Road', each: 2, max: 1, tile: true },
    { k: 'a', name: 'Largest Army', each: 2, max: 1, tile: true },
    { k: 'v', name: 'Point cards', one: 'point card', many: 'point cards', each: 1, max: 9 }
  ], CARDS = 5, GOAL = 10; // a box has five victory point cards, and ten points win

  /* Saved with each side of a game as `vp`: the five counts, `ask` for the ones a photo left unclear, and `own` for
     the ones a person set. Made safe here. Null when nothing has been counted. */
  const parts = side => {
    const x = side && side.vp; if (!x || typeof x !== 'object') return null;
    const list = l => (Array.isArray(l) ? l : []).filter(k => PARTS.some(p => p.k === k));
    return { ...Object.fromEntries(PARTS.map(p => [p.k, Math.max(0, Math.min(p.max, Math.round(Number(x[p.k])) || 0))])), ask: list(x.ask), own: list(x.own) };
  };
  const total = x => PARTS.reduce((t, p) => t + x[p.k] * p.each, 0);
  const has = g => g.sides.some(s => parts(s));
  /* The side with the most points, once everyone is counted and someone has enough. Null when that isn't settled. */
  const winners = g => {
    if (!has(g) || !g.sides.every(s => parts(s) || typeof s.score === 'number')) return null;
    const all = g.sides.map(s => typeof s.score === 'number' ? s.score : total(parts(s))), top = Math.max(...all), best = all.map((n, i) => i).filter(i => all[i] === top);
    return top >= GOAL && best.length === 1 ? best : null;
  };
  /* What can't be right, or is worth a second look. */
  const doubts = (g, who) => {
    const all = g.sides.map(parts), out = [], sum = k => all.reduce((t, x) => t + (x ? x[k] : 0), 0); if (!all.every(Boolean)) return out;
    const points = g.sides.map((s, i) => typeof s.score === 'number' ? s.score : total(all[i])), at = points.filter(n => n >= GOAL).length;
    PARTS.filter(p => p.tile && sum(p.k) > 1).forEach(p => out.push(`Only one player can hold ${p.name}.`));
    if (sum('v') > CARDS) out.push(`That makes ${sum('v')} point cards, and a box has ${CARDS}.`);
    if (!at) out.push(`Nobody reaches ${GOAL} points, so something may be missing. Hidden point cards count too.`);
    if (at > 1) out.push(`${who(points.map((n, i) => i).filter(i => points[i] >= GOAL))} both have ${GOAL} or more. Check their counts.`.replace(/^(.*,.*) both/, '$1 all'));
    return out;
  };
  const fill = st => Object.keys(st.game).forEach(gid => { // the counts give the scores, unless someone typed one
    const g = st.game[gid], type = st.type[g.type]; if (!type || !type.pieces || !Array.isArray(g.sides) || !has(g)) return;
    st.game[gid] = { ...g, sides: g.sides.map(s => { const x = parts(s); return x && !s.typed ? { ...s, score: total(x) } : s; }) };
  });
  IGC.catan = { PARTS, GOAL, parts, total, has, winners, doubts, fill };
}
