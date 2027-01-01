/* Ix Games Council: every screen, used by both versions. */
'use strict';
{
  const h = (tag, props, ...kids) => {
    const [name, ...cls] = tag.split('.');
    const e = document.createElement(name);
    if (cls.length) e.className = cls.join(' ');
    for (const [k, v] of Object.entries(props || {})) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style') e.style.cssText = v;
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) k === 'value' ? e.value = v : e.setAttribute(k, v);
    }
    e.append(...kids.flat(9).filter(x => x != null && x !== false));
    return e;
  };
  IGC.h = h;
  const COLORS = IGC.COLORS;
  const PALE = { white: 1, yellow: 1 }; // these get a dark outline, the rest a white one
  const PAWN = 'M12 2a5 5 0 0 1 3.2 8.8c.5 3.6 1.8 5.9 3.6 7.7.8.8.4 2.5-1 2.5H6.2c-1.4 0-1.8-1.7-1-2.5 1.8-1.8 3.1-4.1 3.6-7.7A5 5 0 0 1 12 2z';
  const svg = (d, cls) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls);
    p.setAttribute('d', d); s.append(p); return s;
  };

  /* A player's picture. Someone without one gets their first letter. */
  const pictures = {};
  const face = p => {
    const k = p && p.icon, all = IGC.ICONS || {};
    if (typeof k !== 'string' || !Object.prototype.hasOwnProperty.call(all, k)) return h('span.face.plain', { 'aria-hidden': 'true', 'data-letter': (p && [...p.name][0] || '?').toUpperCase() });
    if (!pictures[k]) { const t = document.createElement('template'); t.innerHTML = `<svg class="face" viewBox="-2 -2 68 68" aria-hidden="true">${all[k].art}</svg>`; pictures[k] = t.content.firstChild; }
    return pictures[k].cloneNode(true);
  };

  IGC.start = ({ store, root, more = {} }) => {
    let st = store.state, view = { at: 'home' }, sheet = null, note = null, noteTimer, late = false;
    let draft = null; // the game being set up
    let board = null; // the season on the standings: null is the current one, 'all' is all time
    let by = 'points'; // how the standings rank: 'points' or 'rating'
    try { store.me = localStorage.getItem('igc-me') || ''; } catch (e) { store.me = ''; }

    const name = id => st.player[id] ? st.player[id].name : 'Someone';
    const names = ids => ids.map(name).join(' and ');
    const icon = id => face(st.player[id]); // the same in every game
    const color = (id, g) => g ? IGC.colorsFor(st, g.type, g.sides.flatMap(s => s.p), g.colors)[id] || IGC.usualColor(st, id) : IGC.usualColor(st, id);
    const paint = c => { const s = svg(PAWN, 'pawn' + (PALE[c] ? ' pale' : '')); s.style.fill = COLORS[c]; return s; };
    const pawn = (id, g) => paint(color(id, g));
    /* Pawn, picture and name for each person, as they are in this game. */
    const together = (ids, g) => ids.map((id, i) => [i > 0 && ' and ', h('span.one', {}, pawn(id, g), icon(id, g), name(id))]);
    const pickColor = (id, gid) => h('button.dye', { id: `color-${id}`, 'aria-label': `${name(id)} is ${color(id, gid && st.game[gid])}${gid ? ' in this game' : ''}. Change color`, onclick: () => { sheet = { color: id, game: gid }; draw(); } }, pawn(id, gid && st.game[gid]));
    const ZONE = 'America/New_York'; // the seasons go by it, so the dates do too
    const day = t => new Date(t).toLocaleDateString('en-US', { timeZone: ZONE, month: 'short', day: 'numeric', ...(IGC.dateOf(t).slice(0, 4) !== IGC.dateOf(Date.now()).slice(0, 4) && { year: 'numeric' }) });
    const clock = t => new Date(t).toLocaleTimeString('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' });
    const played = g => g.nodate ? IGC.seasonOf(g.t).name : day(g.t);
    const past = g => !!(g.nodate || g.notime); // logged afterwards, so the hour isn't known
    const pts = n => `${IGC.num(n)} ${n === 1 ? 'point' : 'points'}`;
    const type = g => st.type[g.type] || { name: 'Game', points: 0 };
    const winners = g => g.sides.filter(s => s.won);
    const people = away => Object.entries(st.player).filter(([, p]) => !p.gone && !!p.away === away).sort((a, b) => a[1].name.localeCompare(b[1].name));
    const games = () => Object.entries(st.game).filter(([, g]) => !g.gone).sort((a, b) => b[1].t - a[1].t);

    const go = (at, more) => { shut(); view = { at, ...more }; draw(); scrollTo(0, 0); };
    const say = (text, undo) => {
      note = { text, undo }; clearTimeout(noteTimer);
      noteTimer = setTimeout(() => { note = null; drawNote(); }, undo ? 8000 : 4000); drawNote();
    };
    const strip = o => { const c = { ...o }; delete c.id; return c; };
    const saveGame = (id, g) => {
      const w = winners(g).map(s => names(s.p));
      store.put('game', id, g, `${g.gone ? 'Deleted: ' : ''}${type(g).name}, ${played(g)}: ${g.end ? w.length ? w.join(' and ') + ' won' : 'finished' : 'still playing'}` +
        (g.sides.some(s => typeof s.score === 'number') ? ` (${g.sides.map(s => names(s.p) + ' ' + (s.score ?? '?')).join(', ')})` : ''));
    };
    const both = r => IGC.pair && IGC.pair.dice(r), pair = IGC.pair && IGC.pair.view(h); // the two dice of a roll, where they're known (pair.js)
    const saveRoll = (id, r) => store.put('roll', id, r, `${r.gone ? 'Deleted roll: ' : ''}${st.game[r.g] ? type(st.game[r.g]).name + ', ' + played(st.game[r.g]) + ': ' : ''}${r.v}${both(r) ? ` (${IGC.pair.said(both(r))})` : ''}`);
    const addRoll = (g, v, how, t, d) => {
      const by = how !== 'late' && turns && st.type[st.game[g].type]?.dice && turns.upNext(g); // set when someone other than the next player rolls
      const id = IGC.uid('r'); saveRoll(id, { g, v, t: t || Date.now(), how, ...(d && { d }), ...(by && { by }) });
      return id;
    };

    /* Games with a board of their own, where the pieces give the scores. */
    const ride = IGC.ride && IGC.rideView ? IGC.rideView({ h, store, state: () => st, view: () => view, draw: () => draw(), say, icon, pawn, paint, name, names, color, saveGame, more,
      label: id => `${type(st.game[id]).name}, ${played(st.game[id])}`, open: q => { sheet = q; draw(); }, close: quiet => { sheet = null; if (!quiet) draw(); } }) : null;
    /* Games scored by the cards left after each round. */
    const tally = IGC.tally && IGC.tallyView ? IGC.tallyView({ h, store, state: () => st, view: () => view, draw: () => draw(), say, icon, name, names, saveGame, more,
      label: id => `${type(st.game[id]).name}, ${played(st.game[id])}`, later: () => { late = true; setTimeout(flush, 0); }, open: q => { if (q) { sheet = q; draw(); } return sheet; }, close: quiet => { shut(); if (!quiet) draw(); } }) : null;
    /* Catan: settlements, cities, tiles and cards. */
    const catan = IGC.catan && IGC.catanView ? IGC.catanView({ h, state: () => st, view: () => view, draw: () => draw(), say, icon, names, color, saveGame, more }) : null;
    /* Player order and turn times: by the rolls in games with dice, with a turn timer in the others. */
    const soft = () => { late = true; setTimeout(flush, 0); }; // redraws, unless someone is typing
    const turns = IGC.turns && IGC.turnsView ? IGC.turnsView({ h, store, state: () => st, view: () => view, draw: Object.assign(() => draw(), { soft }), say, icon, pawn, name, saveGame, saveRoll,
      label: id => `${type(st.game[id]).name}, ${played(st.game[id])}`, open: q => { sheet = q; draw(); }, close: quiet => { sheet = null; if (!quiet) draw(); } }) : null;
    const shut = () => { const s = sheet; sheet = null; if (s && s.leave) s.leave(); }; // some pop-ups save when they close

    /* ---------- Standings ---------- */
    const lanes = (list, top, rate) => h('ol.lanes', {}, list.map(x => h('li', {},
      h('span.who', {}, icon(x.id), h('b', {}, name(x.id)), h('small', {}, `${x.wins} ${x.wins === 1 ? 'win' : 'wins'} in ${x.games}`)),
      h('span.lane', { style: `--p:${top ? (rate ? x.rating : x.points) / top : 0}` }, h('i', {}), pawn(x.id)),
      h('strong', { 'aria-label': rate ? `Rating ${x.rating}` : pts(x.points) }, rate ? x.rating : IGC.num(x.points)))));

    /* The current season, and every other one that has a finished game. Newest first. */
    const seasons = (...more) => [...new Set([...more.filter(k => k !== 'all'), ...games().filter(([, g]) => g.end).map(([, g]) => IGC.seasonOf(g.t).key)])].sort().reverse().map(IGC.season);
    const headline = (s, lead, over) => {
      const who = lead.length === 1 && name(lead[0].id);
      if (!s) return !lead.length ? 'Lifetime standings' : who ? `${who} leads the council` : 'The council is tied at the top';
      const said = s.said, start = said[0].toUpperCase() + said.slice(1);
      return !lead.length ? over ? `${start} had no points` : `${start} is wide open` : who ? `${who} ${over ? 'won' : 'leads'} ${said}` : `${start} ${over ? 'ended in a tie' : 'is tied at the top'}`;
    };

    const home = () => {
      const now = IGC.seasonOf(Date.now()).key, key = board || now, s = key === 'all' ? null : IGC.season(key);
      const away = x => st.player[x.id].away && !st.rules.rankAway, rate = by === 'rating', r = rate && IGC.ratings(st, s && key);
      const all = rate ? r.ranked : IGC.standings(st, s && key);
      const fam = all.filter(x => !away(x)), out = all.filter(x => away(x) && x.games);
      const top = Math.max(0, ...all.map(x => rate ? x.rating : x.points)), lead = fam.filter(x => rate ? x.rating === fam[0].rating : x.points === fam[0].points && x.points);
      const waiting = rate ? r.waiting.filter(x => !away(x) || x.games) : [];
      const live = games().filter(([, g]) => !g.end), done = games().filter(([, g]) => g.end);
      const look = s && IGC.look ? IGC.look(key) : null; // Thanksgiving in the fall, Christmas in the winter, the 4th of July in the off season
      return [
        h('section.band.board', { class: `band board${look ? ' themed ' + look.name : ''}`, style: look ? look.style : '' }, look && look.top,
          h('label.season', {}, 'Rankings for', h('select', { id: 'season', onchange: e => { board = e.target.value === now ? null : e.target.value; e.target.blur(); draw(); } },
            [...seasons(...IGC.seasonsSince(Number(now.slice(0, 4)) - 1, Date.now()).slice(0, 3).map(x => x.key), key).map(x => [x.key, x.name]), ['all', 'All time']].map(([k, label]) => h('option', { value: k, ...(k === key && { selected: true }) }, label)))),
          h('div.chips', { role: 'group', 'aria-label': 'Rank by' }, [['points', 'Points'], ['rating', 'Rating']].map(([k, label]) => h('button.chip', { id: `by-${k}`, 'aria-pressed': String(by === k), onclick: () => { by = k; draw(); } }, label))),
          h('h1', {}, lead.length === 1 && icon(lead[0].id), rate ? !lead.length ? 'No ratings yet' : lead.length === 1 ? `${name(lead[0].id)} has the top rating` : 'The top rating is shared' : headline(s, lead, s && key < now)),
          s && h('p', {}, `Games from ${s.months}.`), s && key < now && finale && IGC.finale.over(st, Date.now()).includes(key) && finaleButton(key, 'Play the season finale'),
          rate && h('p', {}, '100 is average. Winning at a bigger table counts for more, and playing only a few games keeps you near 100.'),
          fam.length ? lanes(fam, top, rate) : rate && waiting.length ? null : h('p', {}, store.loaded ? 'No players yet. Add everyone under Rules.' : 'Getting the scores…'),
          out.length > 0 && [h('h2', {}, 'Away team'), lanes(out, top, rate)],
          waiting.length > 0 && [h('h2', {}, 'Not ranked yet'), h('p', {}, r.total ? `A rating starts after a third of the games, which is ${r.need} of ${r.total} here.` : 'A rating starts with the first finished game.'),
            h('ul.waiting', {}, waiting.map(x => h('li', {}, pawn(x.id), icon(x.id), h('b', {}, name(x.id)), h('small', {}, `${x.games} played, needs ${x.short} more`))))], look && look.foot),
        key === now && lastOver() && h('section.band', {}, finaleButton(lastOver(), `${IGC.season(lastOver()).name} is over. Play the finale`)),
        h('section.band', {},
          h('button.main', { id: 'new', onclick: () => { draft = null; go('new'); } }, 'Start or log a game'), tvButton(),
          live.length > 0 && [h('h2', {}, 'Being played now'), gameList(live)],
          h('h2', {}, 'Latest games'),
          done.length ? gameList(done.slice(0, 5)) : h('p.soft', {}, 'Finished games show up here.'),
          done.length > 5 && h('button.link', { onclick: () => go('games') }, `See all ${done.length} games`))
      ];
    };
    const gameList = list => h('ul.list', {}, list.map(([id, g]) => {
      const w = winners(g), p = IGC.award(g, type(g), st.rules);
      return h('li', {}, h('button.row', { onclick: () => go('game', { id }) },
        h('span', {}, h('b', {}, type(g).name), h('small', {}, played(g) + (g.end || past(g) ? '' : `, started ${clock(g.t)}`))),
        h('span.end', {}, g.end ? w.map(s => h('span.won', {}, together(s.p, g))) : h('span', {}, 'Open'),
          !!g.end && w.length > 0 && h('small', {}, `+${IGC.num(p[w[0].p[0]] || 0)}${w.length * w[0].p.length > 1 ? ' each' : ''}`))));
    }));

    /* ---------- The winner's moment (party.js) ---------- */
    const cheer = (id, g, quiet, sound) => { // call it from the tap itself, or phones won't let the music play
      const t = type(g), w = winners(g), ids = w.flatMap(s => s.p); if (!IGC.party || !ids.length) return null;
      const got = IGC.award(g, t, st.rules)[ids[0]] || 0, all = names(ids).split(' and ').length > 2 ? `${ids.slice(0, -1).map(name).join(', ')} and ${name(ids[ids.length - 1])}` : names(ids);
      const s = IGC.seasonOf(g.t), fam = IGC.standings(st, s.key).filter(x => !st.player[x.id].away || st.rules.rankAway), me = ids.length === 1 && fam.find(x => x.id === ids[0]), first = me && me.points > 0 && fam.every(x => x === me || x.points < me.points);
      return IGC.party.show({ sound, who: ids.map(p => ({ name: name(p), icon: st.player[p] && st.player[p].icon, color: color(p, g) })), quiet, game: t.name, look: IGC.look && (IGC.look(s.key) || {}).name || '',
        title: w.length > 1 ? `${all} tie!` : `${all} ${ids.length > 1 ? 'win' : 'wins'}!`, lines: [got > 0 && `+${pts(got)}${ids.length > 1 ? ' each' : ''}`, me && me.points > 0 && (first ? `First place in ${s.said} with ${pts(me.points)}` : `${pts(me.points)} in ${s.said}`)] });
    };

    /* ---------- The season finale (finale.js) ---------- */
    const finale = IGC.finale && IGC.finaleView && IGC.party ? IGC.finaleView({ h, state: () => st, name, icon, color, look: k => IGC.look ? IGC.look(k) : null, onclose: () => draw() }) : null;
    const watched = k => { try { return localStorage.getItem('igc-finale-' + k) === 'seen'; } catch (e) { return false; } };
    const finaleButton = (k, text) => h('button.fin-open', { id: 'finale', onclick: () => finale.play(k) }, svg('M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 20h8', 'line'), text);
    const lastOver = () => { const k = finale && IGC.finale.over(st, Date.now())[0]; return k && !watched(k) && Date.now() - IGC.season(k).start < 150 * 864e5 && k; }; // offered on the front page until it was played on this phone

    /* ---------- TV mode (tv.js) ---------- */
    const tv = IGC.tvView ? IGC.tvView({ h, state: () => st, name, names, icon, color, type, games, past, cheer: (id, g, sound) => cheer(id, g, !sound, sound), onopen: () => lately(), onclose: () => draw(),
      standings: () => { const now = IGC.season(IGC.seasonOf(Date.now()).key), all = IGC.standings(st, now.key).filter(x => !st.player[x.id].away || st.rules.rankAway || x.games), fam = all.filter(x => !st.player[x.id].away || st.rules.rankAway);
        return { list: all, title: headline(now, fam.filter(x => x.points && x.points === fam[0].points), false), look: IGC.look ? IGC.look(now.key) : null }; } }) : null;
    const tvButton = id => tv && h('button.tv-open', { id: 'tv', onclick: () => tv.open(id) }, svg('M4 5h16v11H4zM9 20h6M12 16v4', 'line'), 'Show on a TV');

    /* ---------- The box at the bottom: a way back into any game being played, from every screen ---------- */
    const HOURS = 3600000;
    const lately = () => { // when each game last had something happen
      const at = {}, see = (g, t) => { if (typeof t === 'number' && t > (at[g] || 0)) at[g] = t; };
      Object.entries(st.game).forEach(([id, g]) => see(id, g.t)); Object.values(st.roll).forEach(r => { if (!r.gone) see(r.g, r.t); }); Object.values(st.set).forEach(x => { if (x && x.g && !x.gone) { see(x.g, x.t); see(x.g, x.from); see(x.g, x.to); } });
      return at;
    };
    let touched = {}; // as of the last drawing
    const playing = () => { // running clocks, then paused ones, then any left for half a day. On a game's own screen: the others, unless they were left lying a while ago
      const at = touched, here = view.at === 'game' && view.id;
      return games().filter(([id, g]) => !g.end && !past(g) && id !== here && (!here || Date.now() - at[id] < 12 * HOURS)).map(x => [...x, Date.now() - at[x[0]] > 12 * HOURS ? 2 : (turns && turns.glance(x[0]) || {}).paused ? 1 : 0]).sort((a, b) => a[2] - b[2] || at[b[0]] - at[a[0]]);
    };
    const glance = (id, g) => {
      const fresh = Date.now() - touched[id] < 12 * HOURS, x = turns && turns.glance(id), ago = Date.now() - g.t, since = ago < 12 * HOURS ? IGC.turns ? IGC.turns.clock(Math.max(0, ago)) : clock(g.t) : day(g.t);
      const all = g.sides.flatMap(s => s.p).map(name), crowd = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : all.join('');
      return { who: x && x.who, line: x ? x.line : crowd, text: x && x.text ? fresh ? x.text : day(touched[id]) : since, state: x && fresh && x.state || '' }; // nobody takes a turn for 12 hours
    };
    const glanceRow = (id, g) => { const x = glance(id, g); return [x.who ? icon(x.who) : svg(PAWN, 'mark'), h('span', {}, h('b', {}, type(g).name), h('small', { 'data-line': id }, x.line)), h('strong', { 'data-clock': id, 'data-state': x.state }, x.text)]; };
    const enter = id => { if (more.voice) more.voice.stop(); go('game', { id }); };
    const drawLive = () => {
      touched = lately(); const list = playing(); live.hidden = !list.length; root.classList.toggle('has-live', list.length > 0); busyGame = list.length > 0 && Date.now() - touched[list[0][0]] < 12 * HOURS;
      if (!list.length) return; const [id, g] = list[0], x = glance(id, g);
      jump.dataset.game = id; jump.setAttribute('aria-label', `Go to ${type(g).name}. ${x.line}`); jump.replaceChildren(...glanceRow(id, g)); // the button itself stays, so a tap is never lost
      others.hidden = list.length < 2; others.textContent = `+${list.length - 1}`; others.setAttribute('aria-label', `${list.length - 1} more ${list.length === 2 ? 'game' : 'games'} being played`);
    };
    const tickLive = () => document.querySelectorAll('[data-clock]').forEach(e => {
      const id = e.dataset.clock, g = st.game[id]; if (!g) return; const x = glance(id, g), line = e.parentNode.querySelector('[data-line]');
      if (e.textContent !== x.text) e.textContent = x.text; if (e.dataset.state !== x.state) e.dataset.state = x.state; if (line && line.textContent !== x.line) line.textContent = x.line;
    });
    const liveSheet = () => {
      const list = playing(), close = () => { sheet = null; draw(); }; if (!list.length) { sheet = null; return null; }
      return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Games being played' },
        h('h2', {}, 'Games being played'), h('div.lively', {}, list.map(([id, g]) => h('button', { id: `play-${id}`, onclick: () => enter(id) }, glanceRow(id, g)))),
        h('div.acts', {}, h('button', { id: 'close', onclick: close }, 'Close'))));
    };

    /* ---------- When a game was played ---------- */
    const today = () => IGC.dateOf(Date.now());
    const freshWhen = (how, g) => ({ how, date: g && !g.nodate ? IGC.dateOf(g.t) : today(), season: IGC.seasonOf(g ? g.t : Date.now()).key });
    const badWhen = w => w.how === 'date' && (!/^\d{4}-\d\d-\d\d$/.test(w.date) || w.date < '1950' ? 'Pick the day it was played.' : w.date > today() ? 'That day hasn’t come yet.' : '');
    const setWhen = (g, w) => w.how === 'date' ? IGC.playedOn(g, w.date, Date.now()) : w.how === 'season' ? IGC.playedIn(g, w.season, st) : g;
    const whenPart = (w, ways) => {
      const counts = h('p.soft', { role: 'status' }), show = () => { counts.textContent = badWhen(w) || `Counts in ${IGC.seasonOf(Date.parse(w.date + 'T17:00Z')).said}.`; };
      if (w.how === 'date') show();
      const oldest = Math.min(Number(today().slice(0, 4)) - 15, Number(w.season.slice(0, 4)));
      return h('div.when', {},
        h('div.chips', {}, ways.map(([how, label]) => h('button.chip', { id: `when-${how}`, 'aria-pressed': String(w.how === how), onclick: () => { w.how = how; draw(); } }, label))),
        w.how === 'date' && [h('input', { type: 'date', id: 'when-day', max: today(), value: w.date, 'aria-label': 'Day it was played', onchange: e => { w.date = e.target.value; show(); } }), counts],
        w.how === 'season' && [h('select', { id: 'played-in', 'aria-label': 'Season it was played in', onchange: e => { w.season = e.target.value; e.target.blur(); draw(); } },
          IGC.seasonsSince(oldest, Date.now()).map(x => h('option', { value: x.key, ...(x.key === w.season && { selected: true }) }, x.name))),
        h('p.soft', {}, `${IGC.season(w.season).months}. The game shows its season in place of a date.`)]);
    };
    const whenSheet = () => {
      const { when: w, game: id } = sheet, g = st.game[id];
      if (!g) { sheet = null; return null; }
      const close = () => { sheet = null; draw(); };
      return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'When it was played' },
        h('h2', {}, 'When was it played?'), whenPart(w, [['date', 'On a day'], ['season', 'Just the season']]),
        h('div.acts', {}, h('button.main', { id: 'save-when', onclick: () => {
          if (badWhen(w)) return; // the line under the day says why
          const next = setWhen(g, w); sheet = null;
          if (next === g) return draw();
          saveGame(id, next); say(`${type(g).name} is now in ${IGC.seasonOf(next.t).said}.`, () => saveGame(id, g));
        } }, 'Save'), h('button', { id: 'close', onclick: close }, 'Close'))));
    };

    /* ---------- Start a game ---------- */
    const setup = () => {
      draft = draft || { type: null, sides: [] };
      draft.when = draft.when || freshWhen('now');
      const d = draft, t = d.type && st.type[d.type], inn = id => d.sides.findIndex(s => s.includes(id));
      const shade = id => d.type ? IGC.colorsFor(st, d.type, [...new Set([...d.sides.flat(), id])])[id] : color(id); // the color this player would have in this game
      const chip = ([id, p]) => {
        const at = inn(id), on = at >= 0;
        return h('button.chip', { 'aria-pressed': String(on), onclick: () => {
          if (on) { d.sides[at] = d.sides[at].filter(x => x !== id); d.sides = d.sides.filter(s => s.length); }
          else if (t && t.teams) { const open = d.sides.find(s => s.length < 2); open ? open.push(id) : d.sides.push([id]); }
          else d.sides.push([id]);
          draw();
        } }, paint(shade(id)), icon(id), p.name, t && t.teams && on && h('small', {}, `Team ${at + 1}`));
      };
      const kinds = Object.entries(st.type).filter(([, x]) => !x.gone);
      const ready = t && d.sides.flat().length > 1 && (!t.teams || d.sides.length > 1);
      return [h('section.band', {},
        back('home'), h('h1', {}, 'Which game?'),
        h('div.chips.big', {}, kinds.map(([id, x]) => h('button.chip', { 'aria-pressed': String(d.type === id), onclick: () => {
          const was = t && t.teams; d.type = id;
          if (!!was !== !!x.teams) d.sides = x.teams ? d.sides.flat().reduce((a, p, i) => (i % 2 ? a[a.length - 1].push(p) : a.push([p]), a), []) : d.sides.flat().map(p => [p]);
          draw();
        } }, x.name, h('small', {}, pts(x.points))))),
        h('h2', {}, 'Who’s playing?'),
        t && t.teams && h('p.soft', {}, 'Tap partners one after the other. They split the points.'),
        h('div.chips', {}, people(false).map(chip)),
        people(true).length > 0 && [h('h3', {}, 'Away team'), h('div.chips', {}, people(true).map(chip))],
        addPlayer(true),
        h('h2', {}, 'When was it played?'),
        whenPart(d.when, [['now', 'Playing now'], ['date', 'On a day'], ['season', 'Just the season']]),
        h('button.main', { id: 'begin', disabled: !ready, onclick: () => {
          const no = badWhen(d.when); if (no) return say(no);
          const id = IGC.uid('g');
          saveGame(id, setWhen({ type: d.type, t: d.when.how === 'now' ? Date.now() : 0, end: 0, sides: d.sides.map(p => ({ p, score: null, won: false })) }, d.when));
          draft = null; go('game', { id });
        } }, ready ? `${d.when.how === 'now' ? 'Start' : 'Log'} ${t.name}` : 'Pick a game and at least two players'))];
    };
    const addPlayer = away => h('form.add', { onsubmit: e => {
      e.preventDefault(); const f = e.target.elements.who, v = f.value.trim(); if (!v) return;
      if (Object.values(st.player).some(p => !p.gone && p.name.toLowerCase() === v.toLowerCase())) return say(`${v} is already on the list.`);
      f.blur(); store.put('player', IGC.uid('p'), { name: v.slice(0, 40), away }, `Player: ${v}${away ? ' (away team)' : ''}`);
      say(`${v} is on the ${away ? 'away team' : 'family list'}.`);
    } }, h('input', { name: 'who', id: away ? 'who-away' : 'who-home', maxlength: 40, autocomplete: 'off', placeholder: away ? 'Add an away team player' : 'Add a family player', 'aria-label': away ? 'Away team player’s name' : 'Family player’s name' }), h('button', {}, 'Add'));

    /* ---------- One game ---------- */
    const game = () => {
      const id = view.id, g = st.game[id];
      if (!g) return [h('section.band', {}, back('home'), h('p', {}, 'This game isn’t here any more.'))];
      const t = type(g);
      return [h('section.band.top', {}, back('home'),
        h('h1', {}, t.name),
        h('p.soft', {}, `${played(g)}${past(g) ? '' : ', ' + clock(g.t)}. Worth ${pts(t.points)}${t.teams ? ', split between partners' : ''}.`),
        h('button.link', { id: 'when', onclick: () => { sheet = { when: freshWhen(g.nodate ? 'season' : 'date', g), game: id }; draw(); } }, 'Change when it was played'), firstPart(id, g), !g.end && !past(g) && tvButton(id)),
        t.dice && !(past(g) && !IGC.rolls(st, id).length) && dicePart(id, g), !g.end && timing(id, g, t), t.ride && ride && ride.part(id, g), t.tally && tally && tally.part(id, g), t.pieces && catan && catan.part(id, g), result(id, g, t), !!g.end && timing(id, g, t)];
    };
    /* ---------- Who goes first (first.js) ---------- Offered until play begins: a roll, a turn or a hand. */
    const begun = id => IGC.rolls(st, id).length > 0 || !!IGC.turns && IGC.turns.read(st, id, Date.now()).rolls.length > 0 || !!IGC.tally && ((IGC.tally.read(st, id) || {}).rounds || []).some(r => r.hands.some(x => x.any));
    const firstPart = (id, g) => {
      const all = g.sides.flatMap(s => s.p); if (!IGC.first || !IGC.party || g.end || past(g) || all.length < 2 || begun(id)) return null;
      const r = IGC.turns && IGC.turns.read(st, id, Date.now()), who = all.includes(g.first) ? r && r.on ? r.next : g.first : null;
      const spin = () => IGC.first.show({ game: type(g).name, who: all.map(p => ({ id: p, name: name(p), icon: st.player[p] && st.player[p].icon, color: color(p, g) })), done: p => {
        const g = st.game[id]; if (!g || g.end || g.gone) return; const x = { ...g, first: p };
        store.put('game', id, turns && !begun(id) ? turns.lead(id, x, p) : x, `${type(g).name}, ${played(g)}: ${name(p)} goes first`);
      } });
      return who ? h('div.first', {}, icon(who), h('b', {}, `${name(who)} goes first`), h('button.link', { id: 'first', onclick: spin }, 'Spin again'))
        : h('button.main.first-open', { id: 'first', onclick: spin }, svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v6M12 15v6M3 12h6M15 12h6', 'line'), 'Spin to see who goes first');
    };
    const timing = (id, g, t) => !t.dice && turns && turns.timer(id, g, past(g), t);
    const result = (id, raw, t) => {
      const from = t.ride && ride ? ride : t.tally && tally && tally.has(id) ? tally : t.pieces && catan && catan.has(id) ? catan : null, rides = !!from, by = rides && from.winner(id, raw); // who wins by the board or the rounds
      const shape = raw => { const by = rides && from.winner(id, raw); return by && !raw.end && !raw.sides.some(s => s.won) ? { ...raw, sides: raw.sides.map((s, i) => ({ ...s, won: by.includes(i) })) } : raw; };
      const g = shape(raw), now = () => shape(st.game[id]); // what is saved builds on the game as it is at the tap, which can be newer than what is on screen
      const flips = !!by && !!raw.end && raw.sides.some((s, i) => !!s.won !== by.includes(i));
      const set = (i, part) => { const g = now(); saveGame(id, { ...g, sides: g.sides.map((s, k) => k === i ? { ...s, ...part } : s) }); };
      const got = IGC.award(g, t, st.rules), w = winners(g);
      return h('section.band.result', {},
        h('h2', {}, g.end ? 'Result' : from === tally && tally ? 'Final scores' : 'Who won?'),
        !rides && !(t.pieces && catan) && more.photo && more.photo({ g, t, name, names, h, say, redraw: draw, color: pid => color(pid, g), take: (sides, colors) => { const g = now(); saveGame(id, { ...g, sides, ...(colors && { colors: { ...g.colors, ...colors } }) }); } }),
        h('ul.sides', {}, g.sides.map((s, i) => h('li', {},
          h('span.who', {}, s.p.map(pid => h('span.one', {}, pickColor(pid, id), icon(pid, st.game[id]), h('b', {}, name(pid)))), got[s.p[0]] ? h('small', {}, `+${IGC.num(got[s.p[0]])}${s.p.length > 1 ? ' each' : ''}`) : null),
          h('input', { type: 'number', inputmode: 'decimal', step: 'any', id: `score-${i}`, 'aria-label': `Score for ${names(s.p)}`, placeholder: 'Score', value: s.score ?? '', onchange: e => {
            const v = e.target.value === '' ? null : Number(e.target.value), g = now(), raw = st.game[id];
            if (rides) { const { typed, ...x } = raw.sides[i]; return saveGame(id, { ...raw, sides: raw.sides.map((y, k) => k !== i ? y : v == null ? { ...x, score: null } : { ...x, score: v, typed: true }) }); }
            const sides = g.sides.map((x, k) => k === i ? { ...x, score: v } : x);
            if (!g.end && sides.every(x => typeof x.score === 'number')) { // everyone has a score: suggest the winner
              const best = (t.low ? Math.min : Math.max)(...sides.map(x => x.score));
              sides.forEach((x, k) => { sides[k] = { ...x, won: x.score === best }; });
            }
            saveGame(id, { ...g, sides });
          } }),
          h('button.win', { id: `win-${i}`, 'aria-pressed': String(!!s.won), onclick: () => { const g = now(); return view.tie ? set(i, { won: !s.won }) : saveGame(id, { ...g, sides: g.sides.map((x, k) => ({ ...x, won: k === i && !s.won })) }); } }, 'Won'),
          rides && s.typed && h('p.soft.typed', {}, 'Typed by hand.', from.worked(id, i) != null && [` The ${from === tally ? 'rounds give' : from === catan ? 'pieces give' : 'board gives'} ${from.worked(id, i)}. `, h('button.link', { id: `untype-${i}`, onclick: () => { const raw = st.game[id], { typed, ...x } = raw.sides[i]; saveGame(id, { ...raw, sides: raw.sides.map((y, k) => k === i ? x : y) }); } }, 'Use that')])))),
        flips && h('p', { role: 'alert' }, `By these scores, ${by.map(i => names(raw.sides[i].p)).join(' and ')} ${by.length > 1 ? 'share the win' : 'wins'}. `, h('button.link', { id: 'flip', onclick: () => { const raw = st.game[id]; saveGame(id, { ...raw, sides: raw.sides.map((s, i) => ({ ...s, won: by.includes(i) })) }); } }, 'Change the winner')),
        !!by && !raw.end && h('p.soft', {}, from === tally ? 'Scores come from the rounds above, and the lowest total is marked. Save the result after the last round.' : from === catan ? 'Scores come from the points above. The highest total is marked.' : 'Scores come from the board and tickets above. Type over any of them if you need to.'),
        from === tally && !raw.end && tally.waits(id, raw).length > 0 && h('p.soft', {}, `A round has no score yet for ${tally.waits(id, raw).join(' and ')}.`),
        h('button.link', { 'aria-pressed': String(!!view.tie), onclick: () => { view.tie = !view.tie; draw(); } }, view.tie ? 'Tie: tap everyone who won' : 'It was a tie'),
        t.low && h('p.soft', {}, 'Lowest score wins this one.'),
        h('p.soft', {}, 'Playing another color today? Tap a pawn to change it for this game only.'),
        !g.end && h('button.main', { id: 'finish', disabled: !w.length, onclick: () => {
          const g = now(), w = winners(g), got = IGC.award(g, t, st.rules); if (!w.length) return draw();
          saveGame(id, [from === tally && tally ? x => tally.keep(id, x) : x => x, turns ? x => turns.finish(id, x) : x => x].reduce((x, f) => f(x), { ...g, end: past(g) ? g.t : Date.now() })); if (more.voice) more.voice.stop();
          const season = IGC.seasonOf(g.t).key; board = season === IGC.seasonOf(Date.now()).key ? null : season; // show the standings it changed
          const ids = w.flatMap(s => s.p); say(`Saved. ${names(ids)}: +${IGC.num(got[ids[0]] || 0)}${ids.length > 1 ? ' each' : ''}.`); go('home');
          if (!past(g)) cheer(id, st.game[id]); // an old game logged later passes quietly
        } }, w.length ? 'Save the result' : 'Tap who won to finish'),
        !!g.end && w.length > 0 && IGC.party && h('button.link', { id: 'cheer', onclick: () => cheer(id, st.game[id]) }, 'Play the winner’s moment again'),
        !!g.end && h('p.soft', {}, 'Anyone can change this. Changes save right away.'),
        h('button.link.danger', { onclick: () => {
          const g = now(); saveGame(id, { ...g, gone: true }); go('home');
          say(`${t.name} was deleted.`, () => saveGame(id, g));
        } }, 'Delete this game'));
    };

    /* ---------- Dice: every game with `dice` in its rules ---------- */
    const dicePart = (id, g) => {
      const rolls = IGC.rolls(st, id), d = IGC.dice(rolls.map(r => r.v)), top = Math.max(3, ...d.counts, ...d.expected) * 1.08;
      const tap = v => { const r = addRoll(id, v, 'tap'); view.last = r; if (navigator.vibrate) navigator.vibrate(15); };
      const by = turns && turns.owners(id), handed = !g.end && turns && turns.passed(id), whose = r => by && by[r.id];
      const last = rolls[rolls.length - 1], all = view.all || rolls.length <= 24;
      /* Two taps, one for each die. The first one waits for the second, unless another roll comes in between. */
      const two = pair && type(g).pair, at = last ? last.id : '', half = view.half && view.half.at === at ? view.half.d : [null, null], calm = () => Date.now() - (view.tapped || 0) < 450; // the same finger coming down twice
      const die = (i, n) => {
        if (calm()) return; const d = half.slice(); d[i] = d[i] === n ? null : n;
        if (d.every(Boolean)) { view.half = null; view.tapped = Date.now(); view.last = addRoll(id, d[0] + d[1], 'tap', 0, d); } else { view.half = { at, d }; draw(); }
        if (navigator.vibrate) navigator.vibrate(15);
      };
      const undo = () => h('button.undo', { id: 'undo', disabled: !last && !handed, onclick: () => { if (handed && turns.unhand(id)) return; if (last) saveRoll(last.id, { ...strip(last), gone: true }); } }, handed ? 'Undo pass' : last ? `Undo ${both(last) ? both(last).join(' + ') : last.v}` : 'Undo');
      return h('section.band.dice', {},
        h('div.odd', {},
          h('p.verdict', { 'aria-live': 'polite' }, d.word),
          h('p', {}, d.percent == null ? `The verdict starts at 8 rolls. ${d.n} so far.`
            : d.percent < 50 ? `More ordinary than ${IGC.num(Math.min(99.9, Math.floor(1000 - d.percent * 10) / 10))}% of fair games with ${d.n} rolls.`
              : `Stranger than ${IGC.num(Math.floor(d.percent * 10) / 10)}% of fair games with ${d.n} rolls.`),
          h('div.meter', { role: 'img', 'aria-label': d.percent == null ? 'No verdict yet' : `${Math.round(d.percent)} out of 100` }, h('i', { style: `left:${d.percent || 0}%`, hidden: d.percent == null })),
          d.percent != null && d.hot && Math.abs(d.hot.z) > 1 && h('p', {}, `${d.hot.sum} is ${d.hot.z > 0 ? 'running hot' : 'running cold'}: ${d.hot.count} rolled, about ${IGC.num(Math.round(d.hot.expected * 10) / 10)} expected.`)),
        two && h('h3', {}, 'Both dice'),
        h('div.chart', { class: two ? 'chart low' : 'chart', role: 'img', 'aria-label': IGC.SUMS.map((s, i) => `${s}: ${d.counts[i]} rolled, ${d.expected[i].toFixed(1)} expected`).join('. ') },
          IGC.SUMS.map((s, i) => h('div', { class: s === 7 ? 'seven' : null }, h('b', {}, d.counts[i] || ''),
            h('span', {}, h('i', { style: `height:${d.counts[i] / top * 100}%` }), h('u', { style: `bottom:${d.expected[i] / top * 100}%` })), h('small', {}, s)))),
        two && [h('h3', {}, 'Single dice'), pair.chart(IGC.pair.faces(rolls))],
        h('p.key', {}, h('u', {}), 'What fair dice would give'),
        turns && turns.part(id, g),
        two && !view.sum ? [pair.rows(half, die), h('div.under', {}, undo(), h('button.undo', { id: 'just-total', onclick: () => { view.sum = true; view.half = null; draw(); } }, 'Only the total'))]
          : h('div.pad', {}, IGC.SUMS.map(v => h('button', { class: v === 7 ? 'seven' : null, id: `roll-${v}`, 'aria-label': `Rolled ${v}`, onclick: () => tap(v) }, v)), undo()),
        two && view.sum && h('button.link.back-two', { id: 'both-dice', onclick: () => { view.sum = false; draw(); } }, 'Tap both dice instead'),
        two && !view.sum && !g.end && last && !both(last) && h('div.made', {}, h('b', {}, `Which dice made the ${last.v}?`), pair.choices(last.v, d => saveRoll(last.id, { ...strip(last), d }))),
        more.voice && more.voice.panel({ id, h, redraw: draw, pair: !!two, heard: (v, d) => addRoll(id, v, 'voice', 0, d), over: !!g.end,
          ...(turns && !g.end && IGC.turns.read(st, id, Date.now()).on && { pass: () => turns.hand(id, 'voice'), passed: () => !!turns.passed(id) }) }),
        rolls.length > 0 && [h('h3', {}, 'Every roll, in order'),
          h('p.soft', {}, 'Tap one to change it, delete it, or add one that was missed.'),
          !all && h('button.link', { onclick: () => { view.all = true; draw(); } }, `Show the first ${rolls.length - 24}`),
          h('div.log', {}, rolls.map((r, i) => (all || i >= rolls.length - 24) && h('button', { class: r.v === 7 ? 'seven' : null, 'aria-label': `Roll ${i + 1}: ${r.v}${both(r) ? `, ${IGC.pair.said(both(r))}` : ''}${whose(r) ? `, ${name(whose(r))}` : ''}`, onclick: () => { sheet = { roll: r.id, mode: 'change' }; draw(); } }, h('small', {}, i + 1, whose(r) && icon(whose(r), g)), r.v, two && both(r) && h('small.d', {}, IGC.pair.short(both(r))))))],
        turns && turns.table(id, g));
    };
    const rollSheet = () => {
      const all = IGC.rolls(st, view.id), i = all.findIndex(r => r.id === sheet.roll), r = all[i];
      if (!r) { sheet = null; return null; }
      const close = () => { sheet = null; draw(); }, add = sheet.mode === 'add', two = pair && type(st.game[view.id]).pair, had = both(r), d = sheet.d || (!add && had) || [null, null];
      const put = (v, d) => { // a changed total with no dice forgets the ones it had
        sheet = null;
        if (add) { const next = all[i + 1]; addRoll(view.id, v, 'late', IGC.turns ? IGC.turns.missed(st, view.id, r.id, Date.now()) : next ? (r.t + next.t) / 2 : r.t + 1, d); return say(`Added ${v} after roll ${i + 1}.`); }
        if (v === r.v && (!d || had && IGC.pair.short(had) === IGC.pair.short(IGC.pair.dice({ v, d })))) return draw();
        const { d: old, ...x } = strip(r); saveRoll(r.id, { ...x, v, ...(d && { d }) }); say(`Roll ${i + 1} is now ${v}${d ? ` (${IGC.pair.said(d)})` : ''}.`, () => saveRoll(r.id, strip(r)));
      };
      return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Roll ${i + 1}` },
        h('h2', {}, add ? `Add a roll after number ${i + 1}` : `Roll ${i + 1} was logged as ${r.v}${had ? ` (${IGC.pair.said(had)})` : ''}`),
        h('p.soft', {}, add ? 'Pick what was rolled.' : `${{ voice: 'Heard by voice', late: 'Added later' }[r.how] || 'Tapped'}${past(st.game[view.id]) ? '' : ` at ${clock(r.t)}`}.${two && !sheet.sum ? had ? ' Tap the right dice to change it.' : '' : ' Pick the right number to change it.'}`),
        two && !sheet.sum && !add && !had && [h('h3', {}, `Which dice made the ${r.v}?`), pair.choices(r.v, d => put(r.v, d)), h('p.soft', {}, 'If the total is wrong, pick both dice.')],
        two && !sheet.sum ? [pair.rows(d, (k, n) => { const x = d.slice(); x[k] = n; sheet.d = x; if (add && x.every(Boolean)) put(x[0] + x[1], x); else draw(); }, 'fix'),
          !add && sheet.d && h('button.main', { id: 'save-dice', disabled: !d.every(Boolean), onclick: () => put(d[0] + d[1], d) }, d.every(Boolean) ? `Change it to ${d[0] + d[1]}` : 'Pick the other die too'),
          h('button.link', { id: 'sheet-total', onclick: () => { sheet.sum = true; draw(); } }, 'I only know the total')]
          : h('div.pad', {}, IGC.SUMS.map(v => h('button', { class: v === 7 ? 'seven' : null, 'aria-pressed': add ? null : String(v === r.v), onclick: () => put(v) }, v))),
        !add && turns && turns.rollPart(view.id, st.game[view.id], r.id, () => { sheet = null; }),
        h('div.acts', {},
          !add && h('button', { onclick: () => { sheet.mode = 'add'; sheet.d = null; sheet.sum = false; draw(); } }, 'Add a missed roll after this'),
          !add && h('button.danger', { onclick: () => { sheet = null; saveRoll(r.id, { ...strip(r), gone: true }); say(`Roll ${i + 1} was deleted.`, () => saveRoll(r.id, strip(r))); } }, 'Delete this roll'),
          h('button', { id: 'close', onclick: close }, 'Close'))));
    };

    /* ---------- Colors and pictures ---------- */
    const colorSheet = () => {
      const { color: id, game: gid } = sheet, p = st.player[id], g = gid && st.game[gid], kind = !g && sheet.kind;
      if (!p || gid && !g) { sheet = null; return null; }
      const everyone = people(false).concat(people(true)).map(([k]) => k), mates = g ? g.sides.flatMap(s => s.p) : everyone;
      const now = color(id, g), wish = kind ? IGC.wishes(st, id, kind) : [], first = k => kind ? IGC.wishes(st, k, kind)[0] || color(k) : color(k, g);
      const has = c => mates.find(k => k !== id && first(k) === c);
      const close = () => { sheet = null; draw(); };
      const saveWish = list => {
        const colors = { ...p.colors }; if (list.length) colors[kind] = list; else delete colors[kind];
        store.put('player', id, { ...p, colors }, `Player: ${p.name} in ${st.type[kind].name}: ${list.join(', or ') || 'the usual color'}`);
      };
      const tap = c => {
        if (kind) return saveWish(wish.includes(c) ? wish.filter(x => x !== c) : [...wish, c].slice(-3));
        sheet = null; const other = has(c);
        if (c === now) return draw();
        // a game keeps everyone else's color as it stands
        if (g) saveGame(gid, { ...g, colors: { ...Object.fromEntries(mates.map(k => [k, color(k, g)])), [id]: c, ...(other && { [other]: now }) } });
        else store.put('player', id, { ...p, color: c }, `Player: ${p.name} is ${c}`);
        say(g && other ? `${p.name} is ${c} and ${name(other)} is ${now} in this game.` : `${p.name} is ${c}${g ? ' in this game' : ''}.`);
      };
      return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Color for ${p.name}` },
        h('h2', {}, icon(id), g ? `${p.name}’s color in this game` : `${p.name}’s color`),
        !g && h('label.pick', {}, 'For', h('select', { id: 'color-for', onchange: e => { sheet.kind = e.target.value; e.target.blur(); draw(); } },
          h('option', { value: '' }, 'Every game'), Object.entries(st.type).filter(([, x]) => !x.gone).map(([k, x]) => h('option', { value: k, ...(k === kind && { selected: true }) }, `Only ${x.name}`)))),
        h('p.soft', {}, g ? 'This changes only this game. If someone else has that color, the two of you swap.'
          : kind ? wish.length ? `In ${st.type[kind].name}: ${wish.join(', or if that’s taken ')}. Tap a color to add or remove it.` : `Uses ${now} like everywhere else. Tap a color to use another one in ${st.type[kind].name}, then a second one for when the first is taken.`
            : 'Used in every game that has no color of its own.'),
        h('div.dyes', {}, Object.keys(COLORS).map(c => h('button', { 'aria-pressed': String(kind ? wish.includes(c) : c === now), id: `dye-${c}`, onclick: () => tap(c) },
          paint(c), h('span', {}, c[0].toUpperCase() + c.slice(1), wish.length > 1 && wish.includes(c) && ` (${wish.indexOf(c) + 1})`, has(c) && h('small', {}, icon(has(c)), name(has(c))))))),
        h('div.acts', {}, kind && wish.length > 0 && h('button', { id: 'usual', onclick: () => saveWish([]) }, 'Use the usual color'), h('button', { id: 'close', onclick: close }, kind ? 'Done' : 'Close'))));
    };
    const faceSheet = () => {
      const id = sheet.face, p = st.player[id];
      if (!p) { sheet = null; return null; }
      const close = () => { sheet = null; draw(); }, all = IGC.ICONS || {};
      const take = k => {
        sheet = null; if ((p.icon || '') === k) return draw();
        const next = { ...p, icon: k }; if (!k) delete next.icon;
        store.put('player', id, next, `Player: ${p.name}’s picture is ${k ? all[k].name : 'the first letter'}`); say(`${p.name} has a new picture.`, () => { const back = { ...st.player[id], icon: p.icon }; if (!p.icon) delete back.icon; store.put('player', id, back, `Player: ${p.name}’s picture is back`); });
      };
      const others = k => Object.keys(st.player).filter(x => x !== id && !st.player[x].gone && st.player[x].icon === k).map(name).join(', ');
      return h('div.shade', { onclick: e => { if (e.target === e.currentTarget) close(); } }, h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Picture for ${p.name}` },
        h('h2', {}, `${p.name}’s picture`), h('p.soft', {}, 'It stays the same in every game.'),
        h('div.faces', {}, [...Object.keys(all), ''].map(k => h('button', { id: `face-${k || 'none'}`, 'aria-pressed': String((p.icon || '') === k), onclick: () => take(k) },
          face({ name: p.name, icon: k }), h('span', {}, k ? all[k].name : 'First letter', others(k) && k && h('small', {}, others(k)))))),
        h('div.acts', {}, h('button', { id: 'close', onclick: close }, 'Close'))));
    };

    /* ---------- All games ---------- */
    const list = () => [h('section.band', {}, h('h1', {}, 'Every game'), games().length ? gameList(games().slice(0, view.n || 40)) : h('p.soft', {}, 'No games yet.'),
      games().length > (view.n || 40) && h('button.link', { onclick: () => { view.n = (view.n || 40) + 40; draw(); } }, 'Show more'))];

    /* ---------- Rules ---------- */
    const rules = () => {
      const saveType = (id, x) => store.put('type', id, x, `Rule: ${x.name} is worth ${x.points}${x.gone ? ' (removed)' : ''}`);
      const saveRules = r => store.put('set', 'rules', r, 'Rule: how points are shared');
      const savePlayer = (id, p) => store.put('player', id, p, `Player: ${p.name}${p.away ? ' (away team)' : ''}${p.gone ? ' (removed)' : ''}`);
      const person = ([id, p]) => h('li', {}, pickColor(id),
        h('button.dye', { id: `picture-${id}`, 'aria-label': `Change ${p.name}’s picture`, onclick: () => { sheet = { face: id }; draw(); } }, icon(id)),
        h('input', { id: `name-${id}`, value: p.name, maxlength: 40, 'aria-label': `Name of ${p.name}`, onchange: e => { const v = e.target.value.trim(); if (v) savePlayer(id, { ...st.player[id], name: v }); } }),
        h('button.quiet', { onclick: () => savePlayer(id, { ...st.player[id], away: !p.away }) }, p.away ? 'Move to family' : 'Move to away'),
        h('button.quiet.danger', { 'aria-label': `Remove ${p.name}`, onclick: () => { const p = st.player[id]; savePlayer(id, { ...p, gone: true }); say(`${p.name} was removed. Past games keep the name.`, () => savePlayer(id, p)); } }, 'Remove'));
      return [h('section.band', {}, h('h1', {}, 'Rules and players'),
        h('h2', {}, 'What each game is worth'),
        h('p.soft', {}, 'Changing a rule updates every past game too.'),
        h('ul.edit', {}, Object.entries(st.type).filter(([, x]) => !x.gone).map(([id, x]) => h('li', {},
          h('input', { id: `type-${id}`, value: x.name, maxlength: 40, 'aria-label': `Name of ${x.name}`, onchange: e => { const v = e.target.value.trim(); if (v) saveType(id, { ...st.type[id], name: v }); } }),
          h('input.n', { id: `worth-${id}`, type: 'number', inputmode: 'decimal', min: 0, max: 100, step: 'any', value: x.points, 'aria-label': `Points for ${x.name}`, onchange: e => { const v = Number(e.target.value); if (e.target.value !== '' && v >= 0) saveType(id, { ...st.type[id], points: v }); } }),
          h('button.quiet', { 'aria-pressed': String(!!x.teams), onclick: () => saveType(id, { ...st.type[id], teams: !x.teams }) }, 'Partners'),
          h('button.quiet', { 'aria-pressed': String(!!x.low), onclick: () => saveType(id, { ...st.type[id], low: !x.low }) }, 'Low wins'),
          x.tally && tally && h('button.quiet', { id: `cards-${id}`, onclick: () => { sheet = { tally: 'worth', type: id }; draw(); } }, 'Card values'),
          h('button.quiet.danger', { 'aria-label': `Remove ${x.name}`, onclick: () => { const x = st.type[id]; saveType(id, { ...x, gone: true }); say(`${x.name} was removed from the list. Past games still count.`, () => saveType(id, x)); } }, 'Remove')))),
        h('form.add', { onsubmit: e => { e.preventDefault(); const f = e.target.elements, v = f.game.value.trim(); if (!v) return; f.game.blur(); saveType(IGC.uid('t'), { name: v.slice(0, 40), points: Number(f.worth.value) || 1 }); } },
          h('input', { name: 'game', id: 'add-game', placeholder: 'Add a game', 'aria-label': 'New game’s name', maxlength: 40, autocomplete: 'off' }),
          h('input.n', { name: 'worth', id: 'add-worth', type: 'number', inputmode: 'decimal', min: 0, step: 'any', value: 3, 'aria-label': 'Points' }), h('button', {}, 'Add')),
        h('h2', {}, 'Who earns the points'),
        h('p.soft', {}, 'Percent of a game’s points for each place. Ties and partners split evenly.'),
        h('div.shares', {}, ['Winner', '2nd', '3rd'].map((label, i) => h('label', {}, label, h('input.n', { id: `share-${i}`, type: 'number', inputmode: 'decimal', min: 0, max: 100, value: st.rules.shares[i], onchange: e => {
          const v = Math.min(100, Math.max(0, Number(e.target.value) || 0)); saveRules({ ...st.rules, shares: st.rules.shares.map((x, k) => k === i ? v : x) });
        } })))),
        h('label.check', {}, h('input', { type: 'checkbox', id: 'rank-away', ...(st.rules.rankAway && { checked: true }), onchange: e => saveRules({ ...st.rules, rankAway: e.target.checked }) }), 'Rank away team players with the family')),
      h('section.band', {},
        h('h2', {}, 'Family'), h('p.soft', {}, 'Tap a pawn to change that player’s color, for every game or just one kind. Tap a picture to change it.'), h('ul.edit', {}, people(false).map(person)), addPlayer(false),
        h('h2', {}, 'Away team'), h('ul.edit', {}, people(true).map(person)), addPlayer(true),
        h('h2', {}, 'This phone'),
        h('label.pick', {}, 'Who uses it? Your name goes beside what you log.', h('select', { id: 'me', onchange: e => { store.me = e.target.value; try { localStorage.setItem('igc-me', store.me); } catch (x) { /* fine */ } } },
          h('option', { value: '' }, 'Nobody in particular'), [...people(false), ...people(true)].map(([, p]) => h('option', { value: p.name, ...(store.me === p.name && { selected: true }) }, p.name)))),
        h('button.link', { onclick: async () => { store.reset(); await store.sync(); say(store.error ? 'Couldn’t reach the sheet just now.' : 'Everything is fresh from the sheet.'); } }, 'Read the whole sheet again'),
        more.settings && more.settings(h))];
    };

    /* ---------- Frame ---------- */
    const back = to => h('button.link.back', { onclick: () => { if (more.voice) more.voice.stop(); go(to); } }, 'Back');
    const VIEWS = { home, new: setup, game, games: list, rules };
    const TABS = [['home', 'Standings'], ['new', 'New game'], ['games', 'Games'], ['rules', 'Rules']];
    const saved = h('p.saved', { role: 'status' }), page = h('main', {}), over = h('div', {}), toast = h('div.toast', { role: 'status' });
    const nav = h('nav', { 'aria-label': 'Sections' });
    const jump = h('button.jump', { id: 'live', onclick: () => enter(jump.dataset.game) }), others = h('button.others', { id: 'live-more', onclick: () => { sheet = { live: true }; draw(); } });
    const live = h('div.live', { role: 'group', 'aria-label': 'Being played now' }, jump, others); let busyGame = false;
    root.replaceChildren(h('header', {}, h('div.brand', {}, h('img', { src: 'logo.png', alt: '', width: 640, height: 498 }), h('b', {}, 'Ix Games Council')), saved), page, live, nav, over, toast);

    const drawNote = () => {
      toast.replaceChildren(); toast.hidden = !note;
      if (note) toast.append(note.text, note.undo ? h('button', { onclick: () => { const u = note.undo; note = null; drawNote(); u(); } }, 'Undo') : '');
    };
    const drawSaved = () => {
      const n = store.pending.length, wait = `${n} ${n === 1 ? 'change' : 'changes'} waiting`;
      saved.textContent = store.error ? (more.trouble && more.trouble(store.error, n)) || (n ? `Offline, ${wait}` : 'Offline')
        : n ? 'Saving…' : store.status === 'saved' ? 'Saved' : 'Loading…';
      saved.className = 'saved' + (store.error ? ' bad' : '');
    };
    const typing = () => { const a = document.activeElement; return a && root.contains(a) && /^(INPUT|SELECT)$/.test(a.tagName) && a.type !== 'checkbox'; };
    const draw = () => {
      st = store.state; late = false;
      const keep = document.activeElement && root.contains(document.activeElement) && document.activeElement.id, was = keep && document.activeElement.value;
      page.className = view.at; page.replaceChildren(...VIEWS[view.at]().flat(9).filter(Boolean));
      nav.replaceChildren(...TABS.map(([at, label]) => h('button', { 'aria-current': view.at === at ? 'page' : null, onclick: () => { if (more.voice) more.voice.stop(); go(at); } }, label)));
      over.replaceChildren(...[sheet && (sheet.live ? liveSheet() : sheet.color ? colorSheet() : sheet.face ? faceSheet() : sheet.ride ? ride && ride.sheet(sheet) : sheet.tally ? tally && tally.sheet(sheet) : sheet.turns ? turns && turns.sheet(sheet) : sheet.when ? whenSheet() : rollSheet())].filter(Boolean));
      if (keep) { const e = document.getElementById(keep); if (e) { if (typing() || e.tagName !== 'INPUT') e.focus({ preventScroll: true }); else { e.focus({ preventScroll: true }); if (e.value !== was && was != null) e.value = was; } } }
      drawLive(); drawSaved(); if (tv && tv.on) tv.draw(lately());
    };
    store.on = quiet => { drawSaved(); if (quiet) return; if ((typing() || leaving) && !(tv && tv.on)) { st = store.state; late = true; } else draw(); }; // someone is typing: draw later, but save onto what is newest
    /* Leaving a field redraws, but not between press and release: the button under the finger would be replaced and the tap lost. */
    let held = false, leaving = false; const flush = () => { if (late && !typing() && !held) draw(); };
    /* A field reports its change on the way out, before the next field has the focus. Drawing then would take that next field away. */
    addEventListener('change', () => { leaving = true; setTimeout(() => { leaving = false; flush(); }, 0); }, true);
    addEventListener('pointerdown', () => { held = true; }, true);
    ['pointerup', 'pointercancel'].forEach(x => addEventListener(x, () => { held = false; setTimeout(flush, 0); }, true));
    root.addEventListener('focusout', () => setTimeout(flush, 0));
    addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) { shut(); draw(); } });

    /* Look for other people's changes: often during a game, rarely otherwise. */
    const every = more.every || [4000, 25000];
    let seen = 0;
    setInterval(() => {
      if (!document.hidden) tickLive();
      if (!document.hidden && turns) { if (view.at !== 'game') turns.rest(); else if (!sheet || IGC.turns.timed(st, st.game[view.id] || {})) turns.tick(view.id, !!sheet); }
      if (document.hidden || store.error && store.error !== 'offline') return;
      const g = view.at === 'game' && st.game[view.id];
      if (Date.now() - seen >= (g && !g.end || tv && tv.on && busyGame ? every[0] : busyGame ? Math.min(every[1], every[0] * 2.5) : every[1])) { seen = Date.now(); store.sync(); }
    }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { seen = Date.now(); store.sync(); } });
    addEventListener('online', () => store.sync());

    draw(); drawNote(); store.sync(); if (IGC.music) setTimeout(IGC.music.warm, 3500); // so that the first cheer comes at once
    return { go, draw, say, get view() { return view; }, set view(v) { view = v; draw(); }, get draft() { return draft; }, set draft(d) { draft = d; } };
  };
}
