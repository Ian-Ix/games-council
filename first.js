/* Who goes first: a roulette wheel with everyone's picture, for every game. The pick is made before the wheel moves, with
   the same chance for everyone, and the ball only shows it. Then the picture does its own move, the one from the winner's
   moment (party.js), but without the fanfare and the confetti, so that nobody takes it for a win. */
'use strict';
{
  const SPIN = 5200, DROP = 3700, REVEAL = 6250; // milliseconds: the wheel stops, the ball falls into its pocket, the picture comes out
  const R = 200, TRACK = 176, REST = 84, FACE = 124; // the wheel is 400 wide: where the ball runs, where it rests, and where the pictures are
  const TAU = 360;

  /* One of n, all equally likely. */
  const pick = (n, rand = () => crypto.getRandomValues(new Uint32Array(1))[0]) => { const top = Math.floor(2 ** 32 / n) * n; let x; do x = rand(); while (x >= top); return x % n; };
  /* A wheel has at least 8 pockets. With a few players everyone gets two or more, and always the same number. */
  const rounds = n => Math.max(1, Math.ceil(8 / n));

  /* Where everything is at a time `t`, in degrees clockwise from the top. `pocket` is where the ball lands, `from` how the wheel stands now.
     The wheel slows down and stops with that pocket at the top. The ball runs the other way, falls, and rides along. */
  const path = (pocket, from = 0) => {
    const far = (((-pocket - from) % TAU) + TAU) % TAU + 3 * TAU, wheel = t => from + far * (1 - (1 - Math.min(1, t / SPIN)) ** 3), meet = wheel(DROP) + pocket;
    const ball = t => {
      if (t >= DROP) { const s = (t - DROP) / 1000, up = Math.exp(-s * 4.2) * Math.abs(Math.cos(s * 11)); return { angle: wheel(t) + pocket, r: REST + 34 * up }; }
      const u = t / DROP, fall = Math.max(0, (u - .72) / .28); return { angle: meet + 5 * TAU * ((1 - .72 * u) ** 2 - .0784), r: TRACK - (TRACK - REST - 34) * fall ** 2 };
    };
    return { wheel, ball, end: from + far };
  };
  /* When a pocket's edge goes by the top, for the clicking. */
  const clicks = (p, n, from) => { const out = [], step = TAU / n; let last = Math.floor((p.wheel(0) + step / 2) / step); for (let t = 0; t <= SPIN; t += 4) { const k = Math.floor((p.wheel(t) + step / 2) / step); if (k !== last) { last = k; out.push(t); } } return out; };

  const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r].map(x => x.toFixed(2)).join(' ');
  const PALE = /^(white|yellow)$/;
  const draw = (who, n) => { // the turning part: pockets in everyone's color with their picture
    const C = IGC.COLORS, step = TAU / n, half = step / 2, z = Math.min(56, 2 * FACE * Math.sin(half * Math.PI / 180) * .82);
    return `<svg viewBox="-200 -200 400 400" aria-hidden="true"><circle r="164" fill="#e9b93c"/>` + Array.from({ length: n }, (_, i) => {
      const w = who[i % who.length], c = C[w.color] || C.purple, a = i * step, art = IGC.ICONS && IGC.ICONS[w.icon];
      return `<path d="M${at(a - half, 161)}A161 161 0 0 1 ${at(a + half, 161)}L${at(a + half, 66)}A66 66 0 0 0 ${at(a - half, 66)}z" fill="${c}"/><path data-pocket="${i}" d="M${at(a - half, 161)}A161 161 0 0 1 ${at(a + half, 161)}L${at(a + half, 66)}A66 66 0 0 0 ${at(a - half, 66)}z" fill="#fff" opacity="0"/>
        <g transform="rotate(${a}) translate(0 -${FACE})"><circle r="${z * .6}" fill="#fff" opacity=".92"/>${art ? `<g transform="scale(${z / 64}) translate(-32 -32)">${art.art}</g>` : `<circle r="${z * .5}" fill="${c}" stroke="#21122b" stroke-width="1.500"/><text y="${z * .2}" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="800" font-size="${z * .58}" fill="${PALE.test(w.color) ? '#21122b' : '#fff'}">${([...w.name][0] || '?').toUpperCase().replace(/[<>&]/g, '')}</text>`}</g>`;
    }).join('') + Array.from({ length: n }, (_, i) => `<path d="M${at((i + .5) * step, 66)}L${at((i + .5) * step, 163)}" stroke="#f7d774" stroke-width="4"/>`).join('') +
      `<circle r="68" fill="#7a4a21"/><circle r="68" fill="none" stroke="#f7d774" stroke-width="4"/><circle r="50" fill="#5d3616"/>${[0, 1, 2, 3].map(i => `<g transform="rotate(${i * 90 + 45})"><path d="M-4-8L-2.500-40h5L4-8z" fill="#e9b93c"/><circle cy="-42" r="7" fill="#f7d774"/></g>`).join('')}<circle r="17" fill="#f7d774"/><circle r="9" fill="#e9b93c"/></svg>`;
  };
  const RIM = '<svg viewBox="-200 -200 400 400" aria-hidden="true"><circle r="199" fill="#3c210d"/><circle r="194" fill="#7a4a21"/><circle r="188" fill="#4d2b12"/><circle r="166" fill="#35200f"/>' + Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45 + 22.5}) translate(0 -177)" d="M0-7L3.500 0 0 7-3.500 0z" fill="#e9b93c"/>`).join('') + '</svg>';

  let open = null, sound = null;
  /* who: [{ id, name, icon, color }], game: its name, done: called with the id once the ball has landed. Call it from a tap, so the sound may play. */
  const show = ({ who, game, done }) => {
    if (open) open.close(true);
    const h = IGC.h, P = IGC.party, still = matchMedia('(prefers-reduced-motion: reduce)').matches, n = who.length * rounds(who.length), half = document.createElement('template');
    const html = (tag, text) => { const e = h(tag, {}); half.innerHTML = text; e.append(half.content); return e; };
    const wheel = html('div.r-wheel', draw(who, n)), ball = h('div.r-ball', {}, h('i', {})), disc = h('div.r-disc', {}, html('div.r-rim', RIM), wheel, ball, h('i.r-mark', {}));
    const title = h('h1', { role: 'status' }, 'Who goes first?'), again = h('button', { id: 'first-again', hidden: true, onclick: () => spin() }, 'Spin again'), ok = h('button.main', { id: 'first-done', onclick: () => close() }, 'Close');
    const mute = h('button.mute', { id: 'first-sound', onclick: () => { P.loud(!P.sound); hear(); } }), hear = () => { mute.textContent = P.sound ? 'Sound is on' : 'Sound is off'; mute.setAttribute('aria-pressed', String(P.sound)); if (out) out.gain.value = P.sound ? .45 : 0; };
    const box = h('div.roulette', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `Who goes first in ${game}` }, mute, h('div.r-head', {}, h('p.what', {}, game), title), h('div.r-table', {}, disc), h('div.r-acts', {}, again, ok));
    let ctx = null, out = null, S = null, frame = 0, timers = [], turned = 0, act = null, over = false, run = 0; const later = (f, ms) => timers.push(setTimeout(f, ms));
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); } catch (e) { /* no sound here */ }
    const quiet = () => { if (out) { const o = out; try { o.gain.setTargetAtTime(0, ctx.currentTime, .05); } catch (e) { /* quiet already */ } setTimeout(() => o.disconnect(), 400); } out = S = null; }; // whatever is still to play goes with it
    const place = (w, b) => { wheel.style.transform = `rotate(${w}deg)`; ball.style.transform = `rotate(${b.angle}deg) translateY(${-b.r / 4}%)`; };

    const spin = () => {
      const me = ++run, k = pick(n), won = who[k % who.length], step = TAU / n, p = path(k * step, turned); quiet(); timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(frame);
      if (act) { act.moves.forEach(m => m.cancel()); act.stage.remove(); act = null; } box.classList.remove('landed', 'out'); box.querySelectorAll('[data-pocket]').forEach(e => e.classList.remove('won')); again.hidden = true; ok.textContent = 'Close'; title.textContent = 'Who goes first?';
      if (ctx) try { out = P.mixer(ctx); hear(); S = IGC.music; if (S && !still) noise(S.sounds(ctx, out, 3.6), ctx.currentTime + .03, p, n); } catch (e) { S = null; }
      const land = () => { turned = p.end % TAU; place(p.end, p.ball(SPIN + 3000)); box.classList.add('landed'); box.querySelector(`[data-pocket="${k}"]`).classList.add('won'); title.textContent = `${won.name} goes first!`; done(won.id); again.hidden = false; ok.textContent = 'Done'; };
      const reveal = () => { box.classList.add('out'); act = P.perform([won], still); disc.parentNode.append(act.stage); if (S && !still) { const t = ctx.currentTime + .04; P.play(ctx, out, act.kinds, t, true); groove(S.sounds(ctx, out, 2), t); } };
      if (still) { land(); reveal(); return; }
      const t0 = performance.now(), tick = () => { if (me !== run || over) return; const t = performance.now() - t0; place(p.wheel(t), p.ball(t)); if (t < SPIN + 1200) frame = requestAnimationFrame(tick); }; tick();
      later(land, SPIN); later(reveal, REVEAL);
    };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const close = () => {
      if (over) return; over = true; open = null; run++; timers.forEach(clearTimeout); cancelAnimationFrame(frame); removeEventListener('keydown', key, true); quiet(); if (ctx) { const c = ctx; setTimeout(() => c.close().catch(() => {}), 500); } if (IGC.music) IGC.music.aloud(false);
      if (act) act.moves.forEach(m => m.cancel()); box.remove(); document.documentElement.classList.remove('has-roulette');
    };
    hear(); document.body.append(box); document.documentElement.classList.add('has-roulette'); addEventListener('keydown', key, true); if (IGC.music) IGC.music.aloud(true); ok.focus({ preventScroll: true }); spin();
    return open = { close, box };
  };

  /* The ball running round, a click for every pocket, the ball falling in, and a small bell. */
  const noise = (S, t0, p, n) => {
    const T = ms => t0 + ms / 1000; S.whoosh(T(0), .7, .22);
    for (let ms = 0; ms < DROP; ms += 90) { const u = ms / DROP; S.hiss(T(ms), .14, .1 * (1 - u * .45), 2300 - 1300 * u, 'bandpass', 2.2, 0, .03); } // the ball on the wood
    clicks(p, n).forEach((ms, i) => S.tick(T(ms), .07 + .16 * (ms / SPIN) ** 2, i % 2 === 0));
    [0, 285, 571, 800].forEach((d, i) => { S.tone(T(DROP + d), 1500 - i * 130, .05, .34 - i * .07, 'triangle', 700, .001, .1); S.hiss(T(DROP + d), .03, .22 - i * .045, 2600, 'bandpass', 1.5); });
    S.bell(T(SPIN), 84, .08, 1.1); S.bell(T(SPIN + 110), 91, .08, 1.5);
  };
  /* Under the picture's move: a light beat with a walking bass, nothing like the fanfare. */
  const groove = (S, t0) => {
    const { HIT, BEAT } = IGC.party, T = b => t0 + (HIT + b * BEAT) / 1000;
    for (let b = 0; b < 12; b++) { S.pluck(T(b), [48, 52, 55, 57, 58, 57, 55, 52][b % 8], .34, { bright: 0, secs: .5, far: .05 }); if (b % 2) S.clap(T(b), .16); S.shaker(T(b), .05); S.shaker(T(b + .5), .035); } S.pluck(T(12), 48, .4, { bright: 0, secs: 1.2, far: .1 });
  };

  IGC.first = { show, pick, rounds, path, clicks, get open() { return !!open; }, stop: () => open && open.close(), noise, groove, SPIN, DROP, REVEAL };
}
