/* The season finale: who won a season that is over, and the awards. Every award rests on what was logged, and is
   left out when there is too little behind it. The first part works that out, the second part plays it. */
'use strict';
{
  const live = g => !g.nodate && !g.notime, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const count = (n, one, many = one + 's') => `${IGC.num(n)} ${n === 1 ? one : many}`;
  /* The best of some people by a number, everyone who shares it. Null when more than two do. */
  const most = (people, n) => { const top = Math.max(...people.map(n)), at = people.filter(x => n(x) === top); return people.length && at.length < 3 ? { top, at } : null; };

  const read = (st, key) => {
    const games = Object.entries(st.game).filter(([, g]) => !g.gone && g.end && st.type[g.type] && IGC.seasonOf(g.t).key === key).sort((a, b) => a[1].t - b[1].t); if (!games.length) return null;
    const s = IGC.season(key), all = IGC.standings(st, key).filter(x => x.games), family = x => !st.player[x.id].away || st.rules.rankAway, fam = all.filter(family), name = id => (st.player[id] || { name: 'Someone' }).name, type = g => st.type[g.type], day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' });
    const champs = fam.filter(x => x.points > 0 && x.points === fam[0].points).map(x => x.id), awards = [], give = (id, title, who, line) => awards.push({ id, title, who, line });
    const winners = g => g.sides.filter(x => x.won).flatMap(x => x.p);

    if (IGC.turns) {
      /* Turn times differ from game to game, so people are compared within the kind of game with the most timed turns. */
      const kinds = {}, dice = {}; games.filter(([, g]) => live(g)).forEach(([gid, g]) => {
        const r = IGC.turns.read(st, gid, Date.now()); if (!r.ever) return; const k = kinds[g.type] = kinds[g.type] || {};
        r.people.forEach(p => { if (!p.timed) return; const x = k[p.id] = k[p.id] || { id: p.id, turns: 0, ms: 0 }; x.turns += p.timed; x.ms += p.total; });
        if (g.type === 'catan') r.rolls.forEach(q => { const id = q.how !== 'pass' && r.who[q.id]; if (!id) return; const x = dice[id] = dice[id] || { id, n: 0, sevens: 0 }; x.n++; if (q.v === 7) x.sevens++; });
      });
      const best = Object.entries(kinds).map(([k, x]) => [k, Object.values(x).filter(p => p.turns >= 6)]).filter(([, x]) => x.length >= 3).sort((a, b) => b[1].reduce((n, p) => n + p.turns, 0) - a[1].reduce((n, p) => n + p.turns, 0))[0];
      if (best) {
        const [k, x] = best, pace = p => p.ms / p.turns, by = x.slice().sort((a, b) => pace(b) - pace(a)), say = p => IGC.turns.clock(pace(p)), table = IGC.turns.clock(x.reduce((n, p) => n + p.ms, 0) / x.reduce((n, p) => n + p.turns, 0)), a = by[0], z = by[by.length - 1];
        if (pace(a) > pace(by[1]) * 1.05) give('slow', 'Slowest player', [a.id], `${say(a)} for an average turn in ${st.type[k].name}. The whole table took ${table}.`);
        if (pace(z) < pace(by[by.length - 2]) * .95) give('fast', 'Fastest player', [z.id], `${say(z)} for an average turn in ${st.type[k].name}. The whole table took ${table}.`);
      }
      const rollers = Object.values(dice).filter(x => x.n >= 15), z = x => (x.sevens - x.n / 6) / Math.sqrt(x.n * 5 / 36), bad = rollers.length >= 2 && most(rollers, z);
      if (bad && bad.at.length === 1 && bad.top >= 1) { const x = bad.at[0]; give('dice', 'Unluckiest roller', [x.id], `${x.sevens} sevens in ${x.n} Catan rolls. Fair dice would give about ${Math.round(x.n / 6)}.`); }
    }
    const odd = games.filter(([, g]) => type(g).dice).map(([gid, g]) => ({ g, d: IGC.dice(IGC.rolls(st, gid).map(r => r.v)) })).filter(x => x.d.n >= 30 && x.d.percent >= 85).sort((a, b) => b.d.percent - a.d.percent)[0];
    if (odd) give('odd', 'Strangest dice', [], `${type(odd.g).name}${live(odd.g) ? ' on ' + day(odd.g.t) : ''}: stranger than ${IGC.num(Math.floor(odd.d.percent))}% of fair games${odd.d.hot ? `. ${odd.d.hot.sum} came up ${count(odd.d.hot.count, 'time')} in ${odd.d.n} rolls` : ''}.`);
    const long = games.filter(([, g]) => live(g)).map(([, g]) => ({ g, ms: (g.done || g.end) - g.t })).filter(x => x.ms > 9e5 && x.ms < 432e5).sort((a, b) => b.ms - a.ms);
    if (long.length >= 3) { const m = Math.round(long[0].ms / 6e4), hours = Math.floor(m / 60), who = winners(long[0].g); give('long', 'Longest game', who, `${type(long[0].g).name} on ${day(long[0].g.t)} took ${[hours && count(hours, 'hour'), m % 60 && count(m % 60, 'minute')].filter(Boolean).join(' and ')}. ${list(who.map(name))} came out on top.`); }
    const close = games.map(([, g]) => { const n = g.sides.map(x => x.score), sorted = n.slice().sort((a, b) => type(g).low ? a - b : b - a), w = g.sides.findIndex(x => x.won); return n.length > 1 && n.every(x => typeof x === 'number') && g.sides.filter(x => x.won).length === 1 && n[w] === sorted[0] && sorted[0] !== sorted[1] ? { g, gap: Math.abs(sorted[0] - sorted[1]), a: sorted[0], b: sorted[1], w } : null; }).filter(Boolean);
    if (close.length >= 3) { const x = close.slice().sort((a, b) => a.gap / (Math.abs(a.a) || 1) - b.gap / (Math.abs(b.a) || 1))[0]; give('close', 'Closest finish', x.g.sides[x.w].p, `Won ${type(x.g).name} ${IGC.num(x.a)} to ${IGC.num(x.b)}${live(x.g) ? ' on ' + day(x.g.t) : ''}.`); }
    if (games.length >= 4 && games.every(([, g]) => !g.nodate)) { // wins in a row, only when the order of the games is known
      const run = {}, top = {}; games.forEach(([, g]) => { const w = new Set(winners(g)); g.sides.flatMap(x => x.p).forEach(id => { run[id] = w.has(id) ? (run[id] || 0) + 1 : 0; top[id] = Math.max(top[id] || 0, run[id]); }); });
      const x = most(Object.keys(top), id => top[id]); if (x && x.top >= 3 && x.at.length === 1) give('streak', 'Hot streak', x.at, `${x.top} wins in a row.`); }
    Object.keys(st.type).forEach(k => { const own = games.filter(([, g]) => g.type === k), wins = {}; if (own.length < 3) return; own.forEach(([, g]) => winners(g).forEach(id => { wins[id] = (wins[id] || 0) + 1; }));
      const x = most(Object.keys(wins), id => wins[id]); if (x && x.at.length === 1 && x.top >= 2 && x.top > own.length / 3) give('best-' + k, `Best at ${st.type[k].name}`, x.at, `Won ${x.top} of ${own.length} games.`); });
    const wins = most(fam.filter(x => x.wins), x => x.wins); if (wins && games.length >= 4 && wins.top >= 2 && fam.length > wins.at.length && wins.at.map(x => x.id).sort().join() !== champs.slice().sort().join()) give('wins', 'Most wins', wins.at.map(x => x.id), `Won ${wins.top} of the season’s ${games.length} games.`);
    const guest = most(all.filter(x => !family(x) && x.wins), x => x.points); if (guest) give('guest', 'Best guest', guest.at.map(x => x.id), `${count(guest.top, 'point')} for the away team.`);
    const rated = IGC.ratings(st, key).ranked.filter(family), r = rated.length >= 2 && games.length >= 3 ? most(rated, x => x.rating) : null;
    if (r && r.top > 100) give('rating', 'Top rating', r.at.map(x => x.id), `${r.top}, where 100 is average. It weighs how many games you played and how big the table was.`);

    /* The points after each game, for the race. Games with no known day are in the order they were logged. */
    const sum = {}, steps = games.map(([, g]) => { const got = IGC.award(g, type(g), st.rules); Object.entries(got).forEach(([id, n]) => { sum[id] = (sum[id] || 0) + n; }); return { game: type(g).name, who: winners(g), points: { ...sum } }; });
    return { key, season: s, games: games.length, players: new Set(games.flatMap(([, g]) => g.sides.flatMap(x => x.p))).size, table: fam, guests: all.filter(x => !family(x)), champs, awards, steps };
  };
  /* Seasons that are over and had a game. Newest first. */
  const over = (st, now) => { const cur = IGC.seasonOf(now).key; return [...new Set(Object.values(st.game).filter(g => !g.gone && g.end && st.type[g.type]).map(g => IGC.seasonOf(g.t).key))].filter(k => k < cur).sort().reverse(); };
  const title = (f, name) => { const n = list(f.champs.map(name)); return !f.champs.length ? `${f.season.name} had no champion` : f.champs.length > 1 ? `${n} share ${f.season.name}!` : `${n} wins ${f.season.name}!`; };
  IGC.finale = { read, over, title };
}

/* ---- Playing it ---- One slide after another: the title, the race for the points, the awards, the champion, and a page to keep. A tap goes on. */
IGC.finaleView = ({ h, state, name, icon, color, look, onclose }) => {
  const F = IGC.finale, num = IGC.num, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], pts = n => `${num(n)} ${n === 1 ? 'point' : 'points'}`;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches; let tune = null, S = null, season = ''; // the background music and the effects
  let box = null, stage = null, f = null, slides = [], at = 0, timers = [], ctx = null, out = null, born = 0, dots = null, sound = true;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms)), stop = () => { timers.forEach(clearTimeout); timers = []; };
  /* Our own little sounds, on the sound that the first tap started. */
  const note = (n, wait, secs, loud, kind = 'triangle') => {
    if (!ctx || !sound || ctx.state !== 'running') return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), v = ctx.createGain(); o.type = kind; o.frequency.value = 440 * 2 ** ((n - 69) / 12);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + .012); v.gain.exponentialRampToValueAtTime(.0008, t + secs); o.connect(v); v.connect(out); o.start(t); o.stop(t + secs + .02); };
  const chord = (ns, wait, secs, loud) => ns.forEach(n => { note(n, wait, secs, loud); note(n + 12, wait, secs * .7, loud * .3, 'sine'); });
  const SOUND = { title: () => [[48, 60, 64, 67], [53, 65, 69, 72], [55, 67, 71, 74], [48, 72, 76, 79]].forEach((c, i) => chord(c, i * .42, i === 3 ? 2.2 : .5, .2)), step: k => note([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84][Math.min(10, k)], 0, .5, .3), award: () => { [67, 72, 76].forEach((n, i) => note(n, i * .11, .35, .25)); chord([60, 64, 67, 72], .36, 1.6, .2); } };

  const title = () => ({ ms: 4200, how: 1, sound: () => { SOUND.title(); if (S) { const t = ctx.currentTime; S.whoosh(t, .45, .3); [0, .42, .84].forEach(d => S.kick(t + d, .6)); S.tada(t + 1.09, .1); S.spark(t + 1.4, .06); S.claps(t + 1.35, .22, 2.6); } }, node: h('div.fin-title', {}, h('img', { src: 'logo.png', alt: '' }), h('p.fin-eyebrow', {}, 'The season finale'), h('h1', {}, f.season.name), h('p', {}, `${f.games} ${f.games === 1 ? 'game' : 'games'}, ${f.players} players, one title`)) });
  const race = () => {
    const rows = f.table.slice(0, 7), top = Math.max(1, ...rows.map(x => x.points)), H = 5.2, last = f.steps.length; let lead = null; const pace = Math.max(320, Math.min(1100, 7000 / last));
    const lane = Object.fromEntries(rows.map(x => { const bar = h('i', { style: `background:${IGC.COLORS[color(x.id)]}` }), n = h('strong', {}, '0'); return [x.id, { e: h('li', {}, icon(x.id), h('b', {}, name(x.id)), h('span', {}, bar), n), bar, n }]; }));
    const say = h('p.fin-say', {}, ''), show = k => { // the points after k games
      const p = k ? f.steps[k - 1].points : {}, order = rows.slice().sort((a, b) => (p[b.id] || 0) - (p[a.id] || 0) || rows.indexOf(a) - rows.indexOf(b));
      order.forEach((x, i) => { const l = lane[x.id], v = p[x.id] || 0; l.e.style.transform = `translateY(${i * H}em)`; l.bar.style.width = v / top * 100 + '%'; l.n.textContent = num(v); });
      say.textContent = k ? `${f.steps[k - 1].game}: ${list(f.steps[k - 1].who.map(name))}` : 'Everyone starts at zero.'; if (k) { SOUND.step(k - 1); if (S) { const t = ctx.currentTime, first = order[0].id, all = k === last; S.tick(t, .3, k % 2 === 1); S.plop(t + .05, .14, 330 + Math.min(k, 12) * 40); if (first !== lead) { S.whoosh(t, .4, .26); if (lead) S.cheer(t + .1, .16, 1.2); } if (all) { S.crash(t + .1, .16, 1.6); S.claps(t + .1, .28, 2.6); } if (tune && k > last * .6) tune.to(3); } lead = order[0].id; } };
    return { ms: 1000 + last * pace + 1800, how: 2, node: h('div.fin-race', {}, h('h2', {}, 'The race for the title'), h('ol', { style: `height:${rows.length * H}em` }, rows.map(x => lane[x.id].e)), say), play: () => { if (still()) return show(last); show(0); for (let k = 1; k <= last; k++) later(() => show(k), 1000 + k * pace); } };
  };
  const DIE = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="6" width="52" height="52" rx="12" fill="#fff"/><g fill="#d3202a"><circle cx="20" cy="20" r="5"/><circle cx="44" cy="20" r="5"/><circle cx="32" cy="32" r="5"/><circle cx="20" cy="44" r="5"/><circle cx="44" cy="44" r="5"/></g></svg>';
  const award = (a, i) => { const pic = h('div.fin-pics', { 'data-n': Math.min(3, a.who.length) }); if (a.who.length) pic.append(...a.who.map(id => icon(id))); else { const t = document.createElement('template'); t.innerHTML = DIE; pic.append(t.content.firstChild); }
    return { ms: 5600, how: i % 2 ? 3 : 2, sound: () => { if (!S) return SOUND.award(); if (tune) tune.duck(1.9, .4); IGC.music.award(S, a.id, ctx.currentTime); }, node: h('div.fin-award', {}, h('p.fin-eyebrow', {}, `Award ${i + 1} of ${f.awards.length}`), h('h2', {}, a.title), pic, a.who.length > 0 && h('h1', {}, list(a.who.map(name))), h('p', {}, a.line)) }; };
  const champion = () => ({ party: true, play: () => { const here = at; if (tune) tune.stop(.35); tune = null; // the fanfare's own drum roll takes over
    const c = f.table.filter(x => f.champs.includes(x.id)), wins = c.map(x => x.wins);
    IGC.party.show({ sound: ctx && ctx.state === 'running' ? ctx : null, quiet: !ctx, look: look(f.key) ? look(f.key).name : '', game: `${f.season.name} champion${c.length > 1 ? 's' : ''}`, title: F.title(f, name), who: c.map(x => ({ name: name(x.id), icon: state().player[x.id].icon, color: color(x.id) })),
      lines: [`${pts(c[0].points)}${c.length > 1 ? ' each' : ''}`, c.length === 1 && `${wins[0]} ${wins[0] === 1 ? "win" : "wins"} in ${c[0].games} ${c[0].games === 1 ? "game" : "games"}`], then: () => { if (box && at === here) go(here + 1); } }); } });
  const poster = () => ({ last: true, how: f.champs.length ? 0 : 1, sound: () => { if (!S) return; S.claps(ctx.currentTime + .1, .2, 3); S.spark(ctx.currentTime + .2, .06, 9); if (tune) { tune.end(16); later(() => tune && tune.to(1), 9000); } }, node: h('div.fin-poster', {}, h('p.fin-eyebrow', {}, f.season.name), h('h1', {}, F.title(f, name)), f.champs.length > 0 && h('div.fin-pics', { 'data-n': Math.min(3, f.champs.length) }, f.champs.map(id => icon(id))),
    h('ol.fin-table', {}, f.table.map(x => h('li', {}, icon(x.id), h('b', {}, name(x.id)), h('small', {}, `${x.wins} ${x.wins === 1 ? 'win' : 'wins'} in ${x.games}`), h('strong', {}, num(x.points))))),
    f.awards.length > 0 && h('ul.fin-list', {}, f.awards.map(a => h('li', {}, h('span', {}, a.who.map(id => icon(id))), h('p', {}, h('b', {}, a.title), a.who.length ? ` ${list(a.who.map(name))}. ` : ' ', a.line)))),
    h('div.fin-acts', {}, h('button', { id: 'fin-again', onclick: e => { e.stopPropagation(); go(0); } }, 'Play it again'), h('button', { id: 'fin-done', onclick: e => { e.stopPropagation(); close(); } }, 'Done'))) });

  const go = k => {
    stop(); at = k; const s = slides[k]; if (!s) return close(); born = performance.now(); [...dots.children].forEach((d, i) => { d.className = i < k ? 'was' : i === k ? 'now' : ''; }); box.classList.toggle('end', !!s.last);
    const x = s(); if (ctx && IGC.music && !x.party) { if (!tune || !tune.on) tune = IGC.music.tune(ctx, out, season, x.how || 0, k ? .1 : 1.95); else tune.to(x.how || 0); if (k && S && !x.last) S.whoosh(ctx.currentTime, .3, .12); }
    stage.replaceChildren(...[x.node].filter(Boolean)); stage.scrollTop = 0; box.classList.toggle('hush', !!x.party);
    if (x.sound) x.sound(); if (x.play) x.play(); if (x.last) { box.classList.add('end'); const b = box.querySelector('#fin-done'); if (b) b.focus({ preventScroll: true }); }
    if (x.ms && !still()) later(() => go(k + 1), x.ms); // with less motion, nothing moves on by itself
  };
  const next = () => { if (box && !box.classList.contains('end') && !box.classList.contains('hush') && !(IGC.party && IGC.party.open) && performance.now() - born > 350) go(at + 1); };
  const key = e => { if (IGC.party && IGC.party.open) return; if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (/^(ArrowRight| |Enter)$/.test(e.key) && !(e.target.closest && e.target.closest('.fin button'))) { e.preventDefault(); next(); } };
  const away = () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); }; // no music from a page nobody sees
  const close = () => { if (!box) return; stop(); if (tune) tune.stop(.25); tune = S = null; document.removeEventListener('visibilitychange', away); if (IGC.music) IGC.music.aloud(false); if (IGC.party && IGC.party.open) IGC.party.stop(); box.remove(); box = null; removeEventListener('keydown', key, true); document.documentElement.classList.remove('has-tv'); if (ctx) { const c = ctx; ctx = null; setTimeout(() => c.close().catch(() => {}), 700); } onclose(); };
  const play = k => { // from a tap, so that it may make sounds
    f = F.read(state(), k); if (!f) return; if (box) close(); try { sound = localStorage.getItem('igc-fanfare') !== 'off'; localStorage.setItem('igc-finale-' + k, 'seen'); } catch (e) { /* this time only */ }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); out = IGC.party.mixer(ctx); if (!sound) out.gain.value = 0; S = IGC.music ? IGC.music.sounds(ctx, out) : null; } catch (e) { ctx = null; } if (IGC.music) IGC.music.aloud(true);
    slides = [title, race, ...f.awards.map((a, i) => () => award(a, i)), ...(f.champs.length ? [champion] : []), poster]; const l = look(k); dots = h('div.fin-dots', { 'aria-hidden': 'true' }, slides.map(() => h('i', {}))); season = l ? l.name : ''; document.addEventListener('visibilitychange', away); stage = h('div.fin-stage', { 'aria-live': 'polite' });
    const mute = h('button', { id: 'fin-sound', onclick: e => { e.stopPropagation(); sound = !sound; if (IGC.party.loud) IGC.party.loud(sound); if (ctx) out.gain.setTargetAtTime(sound ? .45 : 0, ctx.currentTime, .03); mute.textContent = sound ? 'Sound is on' : 'Sound is off'; } }, sound ? 'Sound is on' : 'Sound is off');
    box = h('div.fin', { class: 'fin themed ' + (l ? l.name : ''), style: l ? l.style : '', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${f.season.name}: the season finale`, onclick: next }, l && l.top, stage, h('div.fin-bar', {}, dots, mute, h('button', { id: 'fin-close', 'aria-label': 'Close', onclick: e => { e.stopPropagation(); close(); } }, '×')));
    document.body.append(box); document.documentElement.classList.add('has-tv'); addEventListener('keydown', key, true); const begin = () => go(0); if (ctx && ctx.state !== 'running') { let done = false; const once = () => { if (!done && box) { done = true; begin(); } }; ctx.resume().then(once, once); setTimeout(once, 300); } else begin();
  };
  return { play, close, get on() { return !!box; } };
};
