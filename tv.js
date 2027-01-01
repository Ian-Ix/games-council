/* TV mode: one game across the whole screen, big enough to read from the couch. It lies over the app, so the
   phone that shows it can keep listening for rolls underneath. It has no controls of its own but Close. */
'use strict';
IGC.tvView = ({ h, state, name, names, icon, color, type, games, past, cheer, standings, onopen, onclose }) => {
  const HOURS = 3600000, T = IGC.turns, S = IGC.SUMS; let box = null, pin = null, known = null, ends = null, ctx = null, lock = null, timer = 0, hide = 0, tried = 0;
  const show = (e, on) => { e.classList.toggle('calm', !on); };
  /* The game on screen: the one that was picked while it goes on, else the one where something happened last. */
  const lively = at => games().filter(([id, g]) => !g.end && !past(g) && Date.now() - at[id] < 12 * HOURS).sort((a, b) => at[b[0]] - at[a[0]]);
  const read = gid => T && T.read(state(), gid, Date.now());
  const clock = r => { // the running turn: what the clock says, and how it stands
    const c = r && r.now; if (!c) return { text: '', state: '' }; const ms = c.timed ? c.ms : 0;
    if (!c.max) return { text: T.clock(ms), state: r.paused ? 'still' : '' };
    const left = c.max - ms; return { text: left < 0 ? '+' + T.clock(-left) : T.clock(Math.ceil(left / 1000) * 1000), state: r.paused ? 'still' : left < 0 ? 'over' : left <= 15000 ? 'soon' : '' };
  };

  const chart = (gid, st) => {
    const rolls = IGC.rolls(st, gid), d = IGC.dice(rolls.map(r => r.v)), top = Math.max(3, ...d.counts, ...d.expected) * 1.06, last = rolls[rolls.length - 1];
    const f = IGC.pair && type(state().game[gid]).pair && IGC.pair.faces(rolls), lit = f && IGC.pair.dice(last), most = f && Math.max(3, ...f.counts, f.expected) * 1.06; // the single dice, where they're known
    return [h('div.tv-chart', { role: 'img', 'aria-label': S.map((s, i) => `${s}: ${d.counts[i]}`).join('. ') }, S.map((s, i) => h('div', { class: (s === 7 ? 'seven' : '') + (last && last.v === s ? ' last' : '') },
      h('b', {}, d.counts[i] || ''), h('i', { style: `height:${d.counts[i] / top * 100}%` }), h('u', { style: `bottom:${d.expected[i] / top * 100}%` })))),
      h('div.tv-sums', { 'aria-hidden': 'true' }, S.map(s => h('b', { class: last && last.v === s ? 'last' : null }, s))),
      f && f.rolls > 0 && [h('div.tv-chart.six', { role: 'img', 'aria-label': 'Single dice. ' + f.counts.map((c, i) => `${i + 1}: ${c}`).join('. ') }, f.counts.map((c, i) => h('div', { class: lit && lit.includes(i + 1) ? 'last' : null }, h('b', {}, c || ''), h('i', { style: `height:${c / most * 100}%` }), h('u', { style: `bottom:${f.expected / most * 100}%` })))),
        h('div.tv-sums.six', { 'aria-hidden': 'true' }, f.counts.map((c, i) => h('b', { class: lit && lit.includes(i + 1) ? 'last' : null }, i + 1)))],
      h('p.tv-key', {}, h('u', {}), 'What fair dice would give', h('span', {}, d.n < 8 ? `${d.n} ${d.n === 1 ? 'roll' : 'rolls'}` : `${d.word}, ${d.n} rolls`))];
  };
  const table = (gid, g, r, t) => { // games without dice: everyone, with their score or their turns
    const nums = g.sides.map(s => typeof s.score === 'number' ? s.score : null), some = nums.some(n => n != null), all = nums.every(n => n != null), best = all && (t.low ? Math.min : Math.max)(...nums);
    const time = s => { const x = r ? r.people.filter(p => s.p.includes(p.id) && p.average != null) : []; return x.length ? T.clock(x.reduce((a, p) => a + p.total, 0) / x.reduce((a, p) => a + p.timed, 0)) : ''; };
    return [h('ol.tv-people', { class: 'tv-people' + (g.sides.length > 5 ? ' many' : '') }, g.sides.map((s, i) => h('li', { class: r && r.now && s.p.includes(r.now.who) ? 'up' : null }, h('span.pics', {}, s.p.map(p => icon(p, g))), h('b', {}, names(s.p)),
      h('strong', { class: all && nums[i] === best && new Set(nums).size > 1 ? 'best' : null }, some ? nums[i] == null ? '' : IGC.num(nums[i]) : time(s))))),
      h('p.tv-key', {}, some ? t.low ? 'Scores so far. The lowest wins.' : 'Scores so far' : r && r.people.some(p => p.average != null) ? 'Average time for a turn' : '')];
  };
  const side = (gid, g, r, st) => {
    const all = g.sides.flatMap(s => s.p), dice = type(g).dice, last = dice && IGC.rolls(st, gid).pop(), since = h('strong.tv-clock', { 'data-tv': 'since' }, T ? T.clock(Math.max(0, Date.now() - g.t)) : '');
    if (!r || !r.on) return h('div.tv-side', {}, last && h('p.tv-what', {}, 'Last roll'), last ? h('strong.tv-big', {}, last.v) : null, h('p.tv-what', {}, 'Playing for'), since, dice && h('div.tv-order', {}, all.map(p => h('span', {}, icon(p, g), name(p)))));
    const cur = r.now, who = cur ? cur.who : r.next, c = clock(r), next = cur && r.order.length > 1 ? T.after(cur.who, r.order) : null;
    return h('div.tv-side', { 'data-state': c.state }, h('div.tv-face', {}, icon(who, g)), h('p.tv-who', {}, cur ? `${name(who)}’s turn` : `${name(who)} goes ${r.rolls.length ? 'next' : 'first'}`),
      cur && h('strong.tv-clock', { 'data-tv': 'turn' }, c.text), cur && h('p.tv-what', { 'data-tv': 'note' }, r.paused ? 'Paused' : cur.waiting ? 'Waiting for the roll' : c.state === 'over' ? 'Over time' : cur.max ? 'Left' : ''),
      next && h('p.tv-next', {}, 'Next: ', icon(next, g), name(next)),
      dice && r.people.some(p => p.average != null) && [h('p.tv-what.small', {}, 'Average turn'), h('div.tv-order', {}, r.order.map(id => { const x = r.people.find(p => p.id === id); return h('span', { class: cur && cur.who === id ? 'up' : null }, icon(id, g), x && x.average != null ? T.clock(x.average) : '–'); }))]);
  };
  const lap = () => { // nobody is playing: the standings
    const s = standings(), top = Math.max(1, ...s.list.map(x => x.points));
    return h('div.tv-home', { class: `tv-home${s.look ? ' themed ' + s.look.name : ''}`, style: s.look ? s.look.style : '' }, s.look && s.look.top, h('h1', {}, s.title),
      h('ol.tv-lanes', { class: 'tv-lanes' + (s.list.length > 5 ? ' many' : '') }, s.list.slice(0, 8).map(x => h('li', {}, icon(x.id), h('b', {}, name(x.id)), h('span.lane', { style: `--p:${x.points / top}` }, h('i', {})), h('strong', {}, IGC.num(x.points))))), h('p.tv-key', {}, 'The next game shows up here when it starts.'));
  };

  const pop = v => { const e = h('div.tv-pop', { 'aria-hidden': 'true' }, v); box.append(e); setTimeout(() => e.remove(), 1700); };
  const draw = at => {
    if (!box) return; const st = state();
    /* A game that ended while this was open: the winner's moment plays here too. */
    const now = Object.fromEntries(games().map(([id, g]) => [id, !!g.end])), won = ends && games().find(([id, g]) => g.end && !past(g) && ends[id] === false); ends = now;
    const list = lively(at); if (!list.some(([id]) => id === pin)) pin = null;
    const [gid, g] = list.find(([id]) => id === pin) || list[0] || [], t = g && type(g), r = g && read(gid), rolls = g && t.dice ? IGC.rolls(st, gid) : [], key = gid && rolls.length ? rolls[rolls.length - 1].id : null;
    const fresh = known && known.gid === gid && key && key !== known.key && rolls.length > known.n; known = { gid, key, n: rolls.length };
    box.querySelector('.tv-main').replaceChildren(...(g ? [h('header', {}, h('b', {}, t.name), h('img', { src: 'logo.png', alt: '' })), h('div.tv-left', {}, t.dice ? chart(gid, st) : table(gid, g, r, t)), side(gid, g, r, st)] : [lap()]));
    box.classList.toggle('idle', !g); box.querySelector('#tv-other').hidden = list.length < 2;
    if (fresh) pop(rolls[rolls.length - 1].v);
    if (won) cheer(won[0], won[1], ctx);
  };
  const tick = () => {
    if (!box || !known || !known.gid) return; const g = state().game[known.gid], put = (k, text) => { const e = box.querySelector(`[data-tv=${k}]`); if (e && e.textContent !== text) e.textContent = text; }; if (!g || !T) return;
    put('since', T.clock(Math.max(0, Date.now() - g.t))); const r = read(known.gid); if (!r.on || !r.now) return; const c = clock(r), s = box.querySelector('.tv-side');
    put('turn', c.text); if (s && s.dataset.state !== c.state) { s.dataset.state = c.state; put('note', r.paused ? 'Paused' : r.now.waiting ? 'Waiting for the roll' : c.state === 'over' ? 'Over time' : r.now.max ? 'Left' : ''); }
  };
  const awake = () => { if (!box || document.hidden || lock && !lock.released || !navigator.wakeLock || Date.now() - tried < 5000) return; tried = Date.now(); navigator.wakeLock.request('screen').then(l => { if (box) lock = l; else l.release(); }).catch(() => { /* the screen may sleep */ }); };
  const stir = () => { if (!box) return; show(box, true); clearTimeout(hide); hide = setTimeout(() => box && show(box, false), 5000); };
  const key = e => { if (e.key === 'Escape' && !(IGC.party && IGC.party.open)) { e.stopPropagation(); close(); } else stir(); };
  const close = () => {
    if (!box) return; box.remove(); box = null; clearInterval(timer); clearTimeout(hide); removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', awake); document.documentElement.classList.remove('has-tv');
    if (lock) { lock.release().catch(() => {}); lock = null; } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (ctx) { const c = ctx; ctx = null; setTimeout(() => c.close().catch(() => {}), 600); } onclose();
  };
  const open = gid => { // from a tap, so that the sound of the winner's moment may play later
    if (box) close(); pin = gid || null; known = ends = null; tried = 0;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); } catch (e) { ctx = null; }
    box = h('div.tv', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'TV mode', onpointermove: stir, onpointerdown: stir }, h('div.tv-main', {}),
      h('div.tv-bar', {}, h('p.tv-turn', {}, 'Turn the phone sideways to fill the TV.'), h('button', { id: 'tv-other', hidden: true, onclick: () => { const at = onopen(), l = lively(at), i = l.findIndex(([id]) => id === known.gid); pin = l[(i + 1) % l.length][0]; known = null; draw(at); } }, 'Other game'), h('button', { id: 'tv-close', onclick: close }, 'Close')));
    document.body.append(box); document.documentElement.classList.add('has-tv'); addEventListener('keydown', key, true); document.addEventListener('visibilitychange', awake); timer = setInterval(() => { tick(); awake(); }, 500);
    const all = document.documentElement; if (all.requestFullscreen) all.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* it fills the window instead */ });
    awake(); stir(); draw(onopen()); box.querySelector('#tv-close').focus({ preventScroll: true });
  };
  return { open, close, draw, get on() { return !!box; } };
};
