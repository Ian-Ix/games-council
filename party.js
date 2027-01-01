/* The winner's moment: when a result is saved, the winner's picture does a victory move of its own, with a fanfare and
   confetti. A tap skips it. Everything here is drawn and played by the page itself, the music included. */
'use strict';
{
  const HIT = 1700, BEAT = 435, END = 7600, CLOSE = 11500; // milliseconds: the big moment, one beat after it, the last note, and when it closes by itself
  const beat = n => HIT + n * BEAT;

  /* ---- The victory moves ----
     `s` is the picture (64 by 64, and free to draw outside of that), `a` starts one movement of a part of it. */
  const node = (s, art, where) => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'); t.innerHTML = art; (where || s).append(t); return t; };
  const at = (x, y, more = '') => ({ transform: `translate(${x}px,${y}px) ${more}` });
  const part = (s, n) => [...s.querySelectorAll(`[data-p="${n}"]`)];
  const beats = (from, to, each = 1) => { const out = []; for (let n = from; n < to; n += each) out.push(beat(n)); return out; };

  const MOVES = {
    /* Drums on its chest, faster and faster, then roars. */
    gorilla: (s, a) => {
      const [head] = part(s, 'head'), all = [...s.children];
      const fist = x => `<path d="M${x < 32 ? 3 : 61} 57Q${x < 32 ? 10 : 54} 66 ${x} 57" fill="none" stroke="#1d1e24" stroke-width="11" stroke-linecap="round"/><path d="M${x < 32 ? 3 : 61} 57Q${x < 32 ? 10 : 54} 66 ${x} 57" fill="none" stroke="#3b3e49" stroke-width="8.500" stroke-linecap="round"/><circle cx="${x}" cy="56" r="7.200" fill="#3b3e49" stroke="#1d1e24" stroke-width="1.300"/><path d="M${x - 3} 53v4M${x} 52.500v4.500M${x + 3} 53v4" stroke="#1d1e24" stroke-width="1.200" stroke-linecap="round"/>`;
      const left = node(s, fist(23)), right = node(s, fist(41)), roar = node(s, '<ellipse cx="32" cy="45" rx="8.500" ry="6" fill="#2a0d12"/><path d="M26 41.500l1.800 3.800 1.800-4.400zM34.400 40.900l1.800 4.400 1.800-3.800z" fill="#fff"/><ellipse cx="32" cy="48.500" rx="5" ry="2.200" fill="#d9525f"/>', head); roar.style.opacity = 0;
      [...all, left, right].forEach(e => a(e, [at(0, 90), at(0, -8), at(0, 0)], { from: 150, ms: 600 }));
      const hits = [750, 950, 1130, 1290, 1430, 1550, ...beats(3, 12, .5)];
      hits.forEach((t, i) => { const [f, x] = i % 2 ? [right, 11] : [left, -11]; a(f, [at(0, 0), at(x, -17), at(0, 0)], { from: t - 90, ms: 180, back: false }); });
      a(roar, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.150)', offset: .12 }, { opacity: 1, transform: 'scale(1)', offset: .85 }, { opacity: 0, transform: 'scale(.3)' }], { from: HIT, ms: 1250, o: '32px 45px' });
      a(roar, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.200)', offset: .1 }, { opacity: 1, transform: 'scale(1.050)', offset: .9 }, { opacity: 0, transform: 'scale(.3)' }], { from: beat(8), ms: 1500, o: '32px 45px' });
      a(head, [at(0, 0), at(0, -5, 'rotate(-5deg) scale(1.060)'), at(0, -5, 'rotate(5deg) scale(1.060)'), at(0, 0)], { from: HIT, ms: 1250, o: '32px 50px' });
      beats(3, 12).forEach((t, i) => a(head, [at(0, 0), at(i % 2 ? 2 : -2, 2), at(0, 0)], { from: t, ms: 300, back: false }));
    },
    /* Zooms across the room, then jumps up with a twirl and bounces with its ears flying. */
    shihtzu: (s, a) => {
      const all = [...s.children], [ear1] = part(s, 'ear1'), [ear2] = part(s, 'ear2'), [tongue] = part(s, 'tongue');
      const dog = node(s, ''); all.forEach(e => dog.append(e));
      a(dog, [at(-230, 14, 'rotate(14deg)'), at(-115, 0, 'rotate(6deg)'), at(0, 14, 'rotate(14deg)'), at(115, 0, 'rotate(6deg)'), at(230, 14, 'rotate(14deg)')], { from: 150, ms: 800, ease: 'linear', o: '32px 32px', hide: true });
      a(dog, [at(0, 150, 'rotate(-360deg)'), at(0, -26, 'rotate(-90deg)'), at(0, 0, 'rotate(0deg)')], { from: 950, ms: HIT - 950, ease: 'ease-out', o: '32px 34px' });
      beats(0, 13).forEach((t, i) => {
        const big = i % 4 === 3, up = big ? -26 : -11;
        a(dog, [at(0, 0, 'scale(1.060,.94)'), { ...at(0, up, big ? 'rotate(180deg)' : `rotate(${i % 2 ? 9 : -9}deg)`), easing: 'ease-in' }, at(0, 0, big ? 'rotate(360deg)' : '')], { from: t, ms: BEAT, ease: 'ease-out', o: '32px 34px', back: false });
        a(ear1, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(48deg)' }, { transform: 'rotate(0deg)' }], { from: t, ms: BEAT, o: '16px 17px', back: false });
        a(ear2, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-48deg)' }, { transform: 'rotate(0deg)' }], { from: t, ms: BEAT, o: '48px 17px', back: false });
        a(tongue, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(1.900)' }, { transform: 'scaleY(1)' }], { from: t, ms: BEAT / 2, n: 2, o: '32px 45px', back: false });
      });
    },
    /* Rolls in along the table, hops, and lands on the spaghetti. */
    meatball: (s, a) => {
      const [plate] = part(s, 'plate'), [ball] = part(s, 'ball'), O = '32px 20.500px';
      const drops = node(s, Array.from({ length: 14 }, () => '<circle cx="32" cy="34" r="2.200" fill="#c8301c" opacity="0"/>').join(''));
      a(plate, [at(0, 70), at(0, -4), at(0, 0)], { from: 150, ms: 450 });
      const spin = node(s, ''); spin.append(ball); // the outer part travels, the inner part turns
      a(spin, [{ ...at(-210, 24), easing: 'cubic-bezier(.3,.3,.7,1)' }, { ...at(-46, 24), offset: .62, easing: 'ease-out' }, { ...at(-20, -46), offset: .83, easing: 'ease-in' }, at(0, 0)], { from: 250, ms: HIT - 250, hide: true });
      a(ball, [{ transform: 'rotate(-900deg)' }, { transform: 'rotate(-150deg)', offset: .62 }, { transform: 'rotate(0deg)' }], { from: 250, ms: HIT - 250, ease: 'linear', o: O });
      a(plate, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.120,.78)' }, { transform: 'scale(.95,1.100)' }, { transform: 'scale(1,1)' }], { from: HIT, ms: 500, o: '32px 60px', back: false });
      [...drops.children].forEach((d, i) => { const w = -Math.PI * (i + .5) / 14, r = 34 + i * 7 % 17; a(d, [{ ...at(0, 0), opacity: 1 }, { ...at(Math.cos(w) * r, Math.sin(w) * r), opacity: 1, offset: .5, easing: 'ease-in' }, { ...at(Math.cos(w) * r * 1.5, 34), opacity: 0 }], { from: HIT, ms: 900, ease: 'ease-out', back: false }); });
      beats(2, 13).forEach((t, i) => {
        const big = i % 4 === 2;
        a(spin, [{ ...at(0, 0), easing: 'ease-out' }, { ...at(0, big ? -40 : -13), easing: 'ease-in' }, at(0, 0)], { from: t, ms: BEAT, ease: 'linear', back: false });
        if (big) a(ball, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { from: t, ms: BEAT, ease: 'linear', o: O, back: false });
        a(plate, [{ transform: 'scale(1.070,.9)' }, { transform: 'scale(.97,1.050)' }, { transform: 'scale(1,1)' }], { from: t, ms: BEAT, o: '32px 60px', back: false });
      });
    },
    /* Gets shaken up, then the lid blows and the drink shoots out. */
    drink: (s, a) => {
      const cup = node(s, ''), spray = node(s, Array.from({ length: 46 }, (_, i) => `<circle cx="32" cy="16" r="${1.3 + i * 7 % 5 * .45}" fill="${['#1ac8a2', '#74eac8', '#cdfbec'][i % 3]}" opacity="0"/>`).join(''));
      [...s.children].filter(e => e !== cup).forEach(e => cup.append(e)); s.prepend(cup); cup.prepend(spray);
      const top = [...part(s, 'straw'), ...part(s, 'lid')], O = '32px 62px';
      a(cup, [at(0, -170), at(0, 6, 'scale(1.080,.9)'), at(0, 0)], { from: 150, ms: 500 });
      a(cup, Array.from({ length: 17 }, (_, i) => at(i % 2 ? 4 : -4, i % 3 ? -3 : 0, `rotate(${(i % 2 ? 1 : -1) * (3 + i * .45)}deg)`)), { from: 700, ms: HIT - 720, ease: 'linear', o: '32px 40px', back: false });
      a(cup, [{ transform: 'scale(1.150,.8)' }, { transform: 'scale(.93,1.120)' }, { transform: 'scale(1,1)' }], { from: HIT, ms: 420, o: O, back: false });
      const up = [at(0, 0), { ...at(0, -40, 'rotate(24deg)'), offset: .08 }, { ...at(0, -27, 'rotate(-7deg)'), offset: .2 }], n = 12;
      for (let i = 0; i < n; i++) up.push({ ...at(0, i % 2 ? -29 : -22, `rotate(${i % 2 ? 7 : -7}deg)`), offset: .24 + i * .056 });
      top.forEach(e => a(e, [...up, at(0, 0)], { from: HIT, ms: END - HIT - 300, ease: 'ease-in-out', o: '32px 17px' }));
      [...spray.children].forEach((d, i) => { const x = (i * 37 % 46 - 22.5) * 1.5, h = 40 + i * 29 % 42; a(d, [{ ...at(0, 8), opacity: 1, easing: 'cubic-bezier(.1,.6,.5,1)' }, { ...at(x * .55, -h), opacity: 1, offset: .45, easing: 'cubic-bezier(.5,0,.9,.5)' }, { ...at(x * 1.2, 52), opacity: 0 }], { from: HIT + i * 23, ms: 1060, n: 4, ease: 'linear', back: false }); });
      part(s, 'ice').forEach(e => a(e, [at(0, 0), at(1, -5, 'rotate(9deg)'), at(-1, 0, 'rotate(-7deg)'), at(0, 0)], { from: HIT, ms: BEAT * 2, n: 6, o: '30px 40px', back: false }));
      part(s, 'fizz').forEach(e => a(e, [{ ...at(0, 0), opacity: 1 }, { ...at(0, -26), opacity: 0 }], { from: 700, ms: 520, n: 13, ease: 'linear', back: false }));
      beats(1, 13).forEach((t, i) => a(cup, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${i % 2 ? 6 : -6}deg)` }, { transform: 'rotate(0deg)' }], { from: t, ms: BEAT, o: O, back: false }));
    },
    /* Flies in, lands on the perch, and dances the way conures do. */
    conure: (s, a) => {
      const bird = part(s, 'bird'), [wing] = part(s, 'wing'), [head] = part(s, 'head'), perch = [...s.children].filter(e => !bird.includes(e));
      const plumes = node(s, Array.from({ length: 9 }, (_, i) => `<path d="M0-5c3 2 3 7 0 10-3-3-3-8 0-10z" fill="${['#57ad2f', '#8ed14a', '#f2b632'][i % 3]}" opacity="0"/>`).join(''));
      a(perch[0], [at(0, 60), at(0, -3), at(0, 0)], { from: 150, ms: 400 });
      bird.forEach(b => {
        a(b, [at(190, -120, 'rotate(-28deg)'), { ...at(60, -72, 'rotate(-18deg)'), offset: .4 }, { ...at(-34, -52, 'rotate(12deg)'), offset: .72 }, at(0, 0)], { from: 250, ms: HIT - 250, ease: 'ease-in-out', o: '34px 34px', hide: true });
        beats(0, 13).forEach((t, i) => i % 6 === 4 ? null : a(b, [at(0, 0), at(i % 2 ? 4 : -4, 2, `rotate(${i % 2 ? 7 : -7}deg)`), at(0, 0)], { from: t, ms: BEAT, o: '38px 56px', back: false }));
        [4, 10].forEach(n => a(b, [at(0, 0), at(0, -30, 'rotate(-180deg)'), at(0, 0, 'rotate(-360deg)')], { from: beat(n), ms: BEAT, ease: 'ease-in-out', o: '36px 32px', back: false }));
      });
      const flap = (t, ms, n) => a(wing, [{ transform: 'rotate(0deg) scale(1,1)' }, { transform: 'rotate(108deg) scale(1.100,1.250)' }, { transform: 'rotate(0deg) scale(1,1)' }], { from: t, ms, n, o: '30px 24px', back: false });
      flap(250, 145, 10); [4, 10].forEach(n => flap(beat(n), 145, 3)); flap(HIT, 220, 2); flap(beat(8), 220, 2);
      beats(1, 13, .5).forEach((t, i) => a(head, [at(0, 0), at(3, 5, 'rotate(16deg)'), at(0, 0)], { from: t, ms: BEAT / 2, o: '34px 26px', back: false }));
      [...plumes.children].forEach((p, i) => a(p, [{ ...at(34, 20), opacity: 1 }, { ...at(34 + (i - 4) * 13, -8 - i % 3 * 9, `rotate(${i * 50}deg)`), opacity: 1, offset: .25, easing: 'ease-in-out' }, { ...at(30 + (i - 4) * 17, 66, `rotate(${i * 50 + 300}deg)`), opacity: 0 }], { from: HIT, ms: 2600 + i * 90, ease: 'ease-out', back: false }));
    },
    /* Stomps twice, hard. The cap comes flying after it, and gets tossed again. In between it rocks back on its heel and wiggles its toes. */
    foot: (s, a, shake) => {
      const [cap] = part(s, 'cap'), [toes] = part(s, 'toes'), rest = [...s.children].filter(e => e !== cap), O = '32px 60px';
      const foot = node(s, ''); rest.forEach(e => foot.append(e)); foot.append(cap);
      const dust = node(s, Array.from({ length: 10 }, () => '<circle cx="32" cy="58" r="4" fill="#fff" opacity="0"/>').join(''));
      a(foot, [at(0, -190), { ...at(0, 0, 'scale(1.100,.86)'), offset: .55 }, at(0, 0)], { from: 200, ms: 640, ease: 'ease-in' });
      a(foot, [at(0, 0), { ...at(0, -44, 'rotate(-9deg)'), easing: 'ease-in' }, { ...at(0, 0, 'scale(1.140,.8)'), offset: .8 }, at(0, 0)], { from: 1100, ms: 750, ease: 'ease-out', o: O, back: false });
      [550, HIT].forEach(t => { shake(t); [...dust.children].forEach((d, i) => a(d, [{ ...at(0, 0, 'scale(.5)'), opacity: .85 }, { ...at((i - 4.5) * 11, -4 - i % 3 * 5, 'scale(1.500)'), opacity: 0 }], { from: t, ms: 650, ease: 'ease-out', back: false })); });
      const spin = [['translate(20px,-190px) rotate(-700deg)'], ['translate(0px,3px) rotate(0deg)'], ['translate(0px,0px) rotate(0deg)']].map(([transform]) => ({ transform }));
      a(cap, spin, { from: 1000, ms: HIT - 960, ease: 'ease-in', o: '49px 14px', hide: true });
      [3, 9].forEach(n => a(cap, [{ transform: 'translate(0px,0px) rotate(0deg)', easing: 'ease-out' }, { transform: 'translate(0px,-58px) rotate(360deg)', easing: 'ease-in' }, { transform: 'translate(0px,0px) rotate(720deg)' }], { from: beat(n), ms: BEAT * 2, ease: 'linear', o: '49px 14px', back: false }));
      const solo = [[1, 2], [5, 3]]; toes.append(toes.nextElementSibling); // from which beat, and for how many. The nail goes with its toe
      [...toes.children].forEach((t, k) => { // each toe bends up from its own root, one after the other
        const i = k % 5, x = [9.5, 19, 26.5, 33.2, 39.2][i], up = [1.42, 1.62, 1.66, 1.7, 1.74][i], lean = [-9, -8, -4, 3, 9][i];
        a(t, [{ transform: 'rotate(0deg) scale(1,1)' }, { transform: `rotate(${lean}deg) scale(.96,${up})` }, { transform: 'rotate(0deg) scale(1,1)' }], { from: HIT + 200 + i * 62, ms: 310, n: 18, o: `${x}px 55px`, back: false });
      });
      solo.forEach(([n, len]) => {
        const T = len * BEAT, on = 150 / T, off = 1 - 130 / T, turn = d => ({ transform: `rotate(${d}deg)` });
        a(foot, [turn(0), { ...turn(21), offset: on }, { ...turn(16), offset: (on + off) / 2 }, { ...turn(21), offset: off }, turn(0)], { from: beat(n), ms: T, o: '56px 59px', back: false });
        a(toes, [{ transform: 'scale(1)' }, { transform: 'scale(1.160)', offset: on }, { transform: 'scale(1.160)', offset: off }, { transform: 'scale(1)' }], { from: beat(n), ms: T, o: '30px 55px', back: false });
      });
      beats(1, 13).forEach((t, i) => { const stomp = i % 4 === 3; if (stomp) shake(t + BEAT * .8); if (solo.some(([n, len]) => i + 1 >= n && i + 1 < n + len)) return; a(foot, stomp ? [at(0, 0), { ...at(0, -20, 'rotate(-7deg)'), easing: 'ease-in' }, { ...at(0, 0, 'scale(1.080,.9)'), offset: .82 }, at(0, 0)] : [{ transform: 'rotate(0deg)' }, { transform: `rotate(${i % 2 ? 4 : -4}deg)` }, { transform: 'rotate(0deg)' }], { from: t, ms: BEAT, o: O, back: false }); });
    },
    /* Everyone without a picture: their letter flips like a coin and gets a crown. */
    letter: (s, a) => {
      const [coin] = part(s, 'coin'), [crown] = part(s, 'crown');
      a(coin, [at(0, 130, 'scaleX(-1)'), at(0, -60, 'scaleX(1)'), at(0, -40, 'scaleX(-1)'), at(0, 0, 'scaleX(1)')], { from: 200, ms: 1200, o: '32px 36px' });
      a(crown, [at(0, -150, 'rotate(-40deg)'), { ...at(0, 3, 'rotate(0deg)'), offset: .8 }, at(0, 0)], { from: 1250, ms: 560, ease: 'ease-in', o: '32px 12px', hide: true });
      beats(1, 13).forEach((t, i) => { const flip = i % 4 === 3; a(coin, flip ? [at(0, 0, 'scaleX(1)'), at(0, -18, 'scaleX(-1)'), at(0, 0, 'scaleX(1)')] : [at(0, 0), at(0, -7, `rotate(${i % 2 ? 7 : -7}deg)`), at(0, 0)], { from: t, ms: BEAT, o: '32px 36px', back: false }); a(crown, [at(0, 0), at(0, flip ? -30 : -12, flip ? 'rotate(360deg)' : ''), at(0, 0, flip ? 'rotate(360deg)' : '')], { from: t, ms: BEAT, o: '32px 8px', back: false }); });
    }
  };
  const letter = (c, fill, ink) => `<g data-p="coin"><circle cx="32" cy="38" r="25" fill="#d99a14"/><circle cx="32" cy="36" r="25" fill="#ffc524"/><circle cx="32" cy="36" r="20" fill="${fill}"/><text x="32" y="46.500" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="800" font-size="30" fill="${ink}">${c.replace(/[<>&]/g, '')}</text></g><g data-p="crown"><path d="M18 13l-3-14 9 6 8-10 8 10 9-6-3 14z" fill="#ffd95c" stroke="#b97d0a" stroke-width="1.500" stroke-linejoin="round"/><circle cx="32" cy="7" r="2" fill="#d3202a"/><circle cx="24" cy="9" r="1.500" fill="#1f6fd6"/><circle cx="40" cy="9" r="1.500" fill="#1f6fd6"/></g>`;

  /* ---- Confetti ----
     Where each piece is follows from the time alone. Leaves in the fall, snow in the winter, stars in the off season. */
  const mix = i => { let x = Math.imul(i + 1, 0x9E3779B1); x ^= x >>> 15; x = Math.imul(x, 0x85EBCA6B); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
  const STAR = 'M0-10l2.900 6.300 6.900.7-5.200 4.600L6.100 8.400 0 5l-6.100 3.400L-4.600 1.600-9.800-3l6.900-.7z', LEAF = 'M0-11l3 5 4-2-1 5 5 1-4 4 2 3-6 0-2 7h-2l-2-7-6 0 2-3-4-4 5-1-1-5 4 2z';
  const FLAKE = 'M0-10V10M-8.700-5L8.700 5M-8.700 5L8.700-5M-3-8.500L0-6l3-2.500M-3 8.500L0 6l3 2.500';
  const confetti = (canvas, colors, look) => {
    const c = canvas.getContext('2d'), size = () => { const d = Math.min(2, devicePixelRatio || 1); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; };
    size(); const odd = { fall: new Path2D(LEAF), winter: new Path2D(FLAKE), july: new Path2D(STAR) }[look], oddColors = { fall: ['#e8a62c', '#d9481c', '#f2c14a', '#b5321f'], winter: ['#fff', '#d8ecff'], july: ['#fff', '#e8303a', '#6fa0ff'] }[look];
    const N = 230;
    return { size, draw: t => {
      const W = canvas.width, H = canvas.height, U = Math.min(W, H * .9) / 100; c.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++) {
        const r = k => mix(i * 7 + k), rain = i >= 150, born = rain ? 1900 + r(0) * 4200 : (i % 3 ? HIT : beat(8)) + r(0) * 160, s = (t - born) / 1000; if (s < 0) continue;
        const side = i % 2 ? 1 : 0, angle = (side ? -115 : -65) * Math.PI / 180 + (r(1) - .5) * .85, v = (150 + r(2) * 190) * U * Math.max(1, H / W * .75), k = 1.7, fall = (16 + r(3) * 14) * U, e = (1 - Math.exp(-k * s)) / k;
        const x = rain ? r(1) * W + Math.sin(s * 1.6 + r(4) * 6) * 5 * U : (side ? W * 1.02 : -W * .02) + Math.cos(angle) * v * e + Math.sin(s * 2 + r(4) * 6) * 3 * U, y = rain ? -5 * U + fall * s : H * .92 + fall * s + (Math.sin(angle) * v - fall) * e; if (y > H + 10 * U) continue;
        const special = odd && i % 3 === 0, z = U * (special ? .2 : .26) * (.8 + r(5) * .6); c.save(); c.translate(x, y); c.rotate(s * (r(6) - .5) * 7 + r(4) * 6);
        const tint = special ? oddColors : colors; c.fillStyle = c.strokeStyle = tint[i % tint.length];
        if (special) { c.scale(z * 1.15, z * 1.15); if (look === 'winter') { c.lineWidth = 2; c.lineCap = 'round'; c.stroke(odd); } else { c.scale(Math.cos(s * 3 + r(2) * 6) * .6 + .4, 1); c.fill(odd); } }
        else { c.scale(z, z * Math.cos(s * (5 + r(3) * 5) + r(2) * 6)); i % 5 === 1 ? (c.beginPath(), c.arc(0, 0, 5.5, 0, 7), c.fill()) : c.fillRect(-4.5, -7, 9, 14); }
        c.restore();
      }
    } };
  };

  /* ---- The fanfare ---- Our own tune: a drum roll, a big chord, a march and a last chord. Each picture adds its own noises. */
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const play = (ctx, out, kinds, t0, alone = false) => { // alone: only the picture's own noises
    const T = ms => t0 + ms / 1000, noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = noise.getChannelData(0); let seed = 9; for (let i = 0; i < nd.length; i++) { seed = Math.imul(seed, 48271) & 0x7fffffff; nd[i] = seed / 0x3fffffff - 1; }
    const env = (at, loud, attack, secs) => { const v = ctx.createGain(); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + attack); v.gain.exponentialRampToValueAtTime(.0008, at + secs); v.connect(out); return v; };
    const tone = (ms, f, secs, loud, kind = 'sine', to, attack = .008) => { const at = T(ms), o = ctx.createOscillator(); o.type = kind; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + secs * .9); o.connect(env(at, loud, attack, secs)); o.start(at); o.stop(at + secs + .02); };
    const hiss = (ms, secs, loud, f, kind = 'highpass', q = .7, to) => { const at = T(ms), n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = noise; n.loop = true; b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + secs); n.connect(b); b.connect(env(at, loud, .004, secs)); n.start(at, (ms * 7 % 1500) / 1000); n.stop(at + secs + .02); };
    const brass = (ms, n, secs, loud) => { const at = T(ms), f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, at); f.frequency.linearRampToValueAtTime(3400, at + .06); f.frequency.exponentialRampToValueAtTime(1300, at + secs); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + .025); v.gain.setValueAtTime(loud * .85, at + Math.max(.03, secs - .09)); v.gain.linearRampToValueAtTime(0, at + secs); f.connect(v); v.connect(out);
      [-6, 5].forEach(c => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c; o.connect(f); o.start(at); o.stop(at + secs + .02); }); };
    const kick = ms => tone(ms, 150, .28, .9, 'sine', 42), snare = (ms, l = .4) => { hiss(ms, .16, l, 1500); tone(ms, 210, .1, l * .5, 'triangle', 140); }, crash = (ms, secs = 1.7, l = .28) => hiss(ms, secs, l, 5200);
    if (!alone) {
    // the roll, louder and louder
    for (let i = 0, ms = 120; ms < HIT - 20; i++, ms += 62) snare(ms, .05 + .26 * (ms / HIT) ** 2);
    tone(400, 90, 1.3, .16, 'sawtooth', 220, .9);
    // chords over the beat, a tune on top
    const chord = (b, ns, len, l = .075) => ns.forEach(n => brass(beat(b), n, len * BEAT / 1000, l));
    [[0, [60, 64, 67], 1.7], [2, [60, 64, 67], .45], [2.5, [60, 64, 67], .45], [3, [62, 65, 69], .9], [4, [65, 69, 72], 1.7], [6, [65, 69, 72], .45], [6.5, [64, 67, 72], .45], [7, [62, 67, 71], .9], [8, [57, 60, 64], 1.8], [10, [55, 59, 62], .9], [11, [55, 59, 65], .9], [12, [60, 64, 67, 72], 2.6]].forEach(([b, ns, len]) => chord(b, ns, len));
    [[0, 72, 1], [1, 76, .5], [1.5, 79, .5], [2, 84, 1.4], [3.5, 81, .5], [4, 81, .75], [4.75, 77, .25], [5, 81, 1], [6, 84, .5], [6.5, 83, .5], [7, 79, 1], [8, 76, .5], [8.5, 81, .5], [9, 84, 1], [10, 83, .5], [10.5, 86, .5], [11, 83, 1], [12, 84, 2.8]].forEach(([b, n, len]) => brass(beat(b), n, len * BEAT / 1000 * .94, .15));
    [[0, 36], [1, 43], [2, 36], [3, 38], [4, 41], [5, 36], [6, 41], [7, 43], [8, 45], [9, 40], [10, 43], [11, 43], [12, 36]].forEach(([b, n]) => tone(beat(b), hz(n + 12), b === 12 ? 1.3 : .4, .42, 'triangle'));
    for (let b = 0; b < 12; b++) { b % 2 ? snare(beat(b), .32) : kick(beat(b)); hiss(beat(b + .5), .05, .1, 7000); } kick(beat(12)); [0, 8, 12].forEach(b => crash(beat(b), b === 12 ? 2.4 : 1.5));
    }
    // each picture's own noises, on the beat of its move. S holds the effects of music.js
    const S = IGC.music ? IGC.music.sounds(ctx, out, .85) : null, each = (list, f) => S && list.forEach((ms, i) => f(T(ms), i));
    if (S && !alone) { // for everyone: two confetti cannons, a crowd and applause
      [HIT, beat(8)].forEach(ms => { S.pop(T(ms), .5, 260); S.pop(T(ms + 45), .4, 330); S.whoosh(T(ms), .55, .2); });
      S.whoosh(T(HIT - 420), .4, .22); S.cheer(T(HIT + 80), .3); S.claps(T(HIT + 260), .2, 3.2); S.cheer(T(beat(8) + 60), .22); S.claps(T(beat(7)), .16, 3); S.cheer(T(beat(12)), .32, 2.5); S.claps(T(beat(12) - 100), .3, 3.3); S.spark(T(beat(1)), .06, 6); S.spark(T(beat(12.5)), .07, 9);
    }
    const own = {
      gorilla: () => { [750, 950, 1130, 1290, 1430, 1550, ...beats(3, 12, .5)].forEach(ms => { tone(ms, 120, .16, .5, 'sine', 62); hiss(ms, .05, .16, 500, 'bandpass'); }); each([480, 640], (t, i) => S.thud(t, .7 - i * .25)); each([HIT, beat(8)], (t, i) => S.roar(t, i ? 1.5 : 1.25, .62)); each([beat(12)], t => S.thud(t, .8)); },
      shihtzu: () => { // paws across the floor, barks, a jingling collar, and a spring in every jump
        for (let i = 0; i < 12; i++) hiss(170 + i * 66, .035, i % 2 ? .3 : .2, 650, 'lowpass', 1.5); each([170], t => S.whoosh(t, .75, .3)); each([330, 620, HIT + 60, HIT + 250, beat(3.55), beat(7.55), beat(7.95), beat(11.55), beat(12.4)], (t, i) => S.bark(t, .55, 520 + i % 3 * 70));
        each(beats(0, 13), (t, i) => { S.sleigh(t, .05); if (i % 4 === 3) { S.boing(t, .3, 210); S.whoosh(t, .4, .14); } }); each([1000], t => S.boing(t, .26, 160)); },
      meatball: () => { hiss(250, 1.15, .34, 130, 'bandpass', 1.4, 320); tone(1330, 210, .22, .3, 'sine', 620); tone(HIT, 170, .3, .6, 'sine', 50); each([1330], t => S.boing(t, .26, 150)); each([HIT], t => S.splat(t, .5)); each([330, 430, 560, 610, 730, 860].map(d => HIT + d), (t, i) => S.plop(t, .16, 380 + i * 70)); each([4, 8, 12].map(beat), t => S.boing(t, .3, 140)); each([5, 9, 13].map(beat), t => S.splat(t, .3)); each([2, 3, 5, 6, 7, 9, 10, 11].map(b => beat(b + .9)), t => S.splat(t, .13)); each([beat(10.3)], t => { S.whoosh(t, .5, .16); S.plop(t + .5, .3, 300); }); },
      drink: () => { each(Array.from({ length: 17 }, (_, i) => 700 + i * 58), (t, i) => { S.tick(t, .16 + i * .012, i % 2 === 0); S.bell(t, 88 + i * 5 % 9, .02, .12, .1); }); each([500], t => S.thud(t, .4)); each([HIT], t => { S.pop(t, .9, 520); S.thud(t, .5); }); each(Array.from({ length: 11 }, (_, i) => HIT + 260 + i * 455), (t, i) => { S.tick(t, .14, i % 2 === 1); S.plop(t + .11, .12, 420 + i * 53 % 300); }); for (let i = 0; i < 9; i++) hiss(700 + i * 108, .07, .24, 1700 + i % 2 * 900, 'bandpass', 2); tone(HIT, 300, .1, .6, 'sine', 90); hiss(HIT, 3.8, .15, 3200, 'bandpass', .6, 6400); for (let i = 0; i < 16; i++) tone(HIT + 300 + i * 290, 620 + mix(i) * 900, .06, .07, 'sine', 1500 + mix(i + 9) * 700); },
      conure: () => { // wings, a landing on wood, and a good deal of chatter
        each([...Array.from({ length: 10 }, (_, i) => 250 + i * 145), ...[0, 1, 2].flatMap(i => [beat(4) + i * 145, beat(10) + i * 145]), HIT, HIT + 220, beat(8), beat(8) + 220], t => S.flap(t, .34)); each([HIT], t => { S.tone(t, 260, .08, .6, 'triangle', 150, .002); S.hiss(t, .03, .4, 1200, 'bandpass', 2); }); each([4, 10].map(beat), t => S.whoosh(t, .4, .2));
        each([420, 900, HIT + 40, HIT + 200, HIT + 350, beat(2.5), beat(4), beat(4.4), beat(6.5), beat(7.5), beat(7.8), beat(10), beat(10.4), beat(12), beat(12.5)], (t, i) => S.squawk(t, .42, 1900 + i * 7 % 5 * 170, .11 + i % 3 * .05)); each(beats(1, 13, .5), (t, i) => S.tick(t, .05, i % 2 === 0)); },
      foot: () => { each([550, HIT, beat(4.8), beat(8.8), beat(12.8)], t => S.thud(t, .75)); each([beat(5), beat(11)], t => { S.pop(t, .4, 300); S.tick(t, .2, false); }); each([beat(3), beat(9)], t => S.whoosh(t, .45, .2)); each([beat(1), beat(5)], t => S.boing(t, .2, 130)); [550, HIT, beat(4.8), beat(8.8)].forEach(ms => { tone(ms, 105, .42, .95, 'sine', 34); hiss(ms, .22, .4, 260, 'lowpass'); }); [1000, beat(3), beat(9)].forEach(ms => tone(ms, 420, .5, .09, 'sine', 1250)); [[1, 2], [5, 3]].forEach(([n, len]) => { for (let k = 0; k < len * 5; k++) tone(beat(n) + 120 + k * 80, hz(79 + [0, 2, 4, 7, 9][k % 5]), .07, .11, 'triangle'); }); },
      letter: () => { [0, 1, 2, 3, 4].forEach(i => tone(1250 + i * 90, hz(84 + [0, 4, 7, 12, 16][i]), .5, .09, 'sine')); each([260, 560, 860, 1160, ...[3, 7, 11].map(b => beat(b + 1))], t => S.bell(t, 98, .07, .35)); each([4, 8, 12].map(beat), t => S.whoosh(t, .35, .18)); each([HIT - 20], t => S.spark(t, .09, 9)); }
    };
    [...new Set(kinds)].forEach(k => (own[k] || own.letter)());
  };
  const mixer = ctx => { const all = ctx.createGain(), squeeze = ctx.createDynamicsCompressor(); all.gain.value = .45; squeeze.threshold.value = -14; squeeze.ratio.value = 6; all.connect(squeeze); squeeze.connect(ctx.destination); return all; };

  /* ---- On screen ---- */
  let sound = true; try { sound = localStorage.getItem('igc-fanfare') !== 'off'; } catch (e) { /* on */ }
  let open = null;
  /* Puts everyone's picture on a stage and starts their moves. `a` starts one movement of anything else along with them. */
  const perform = (who, still = false) => {
    const h = IGC.h, moves = [], begun = new Set(), C = IGC.COLORS, kinds = who.map(w => MOVES[w.icon] && IGC.ICONS && IGC.ICONS[w.icon] ? w.icon : 'letter');
    const a = (el, frames, { from, ms, n = 1, ease = 'ease-in-out', o, back = true, hide = false }) => {
      if (!el || still) return; if (o) el.style.transformOrigin = o;
      const m = el.animate(frames, { delay: from, duration: ms, iterations: n, easing: ease, fill: back && !begun.has(el) ? 'backwards' : 'none' }); moves.push(m); begun.add(el); // it waits in its first place, and later moves leave it where it is
      if (hide) moves.push(el.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: from }));
    };
    const stage = h('div.stage', { 'data-n': Math.min(who.length, 5) }), shake = t => a(stage, [at(0, 0), at(-7, 5), at(6, -4), at(-4, 2), at(0, 0)], { from: t, ms: 260, ease: 'linear', back: false });
    who.forEach((w, i) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('aria-hidden', 'true');
      const pale = /^(white|yellow)$/.test(w.color); s.innerHTML = kinds[i] === 'letter' ? letter(([...w.name][0] || '?').toUpperCase(), C[w.color] || C.purple, pale ? '#21122b' : '#fff') : IGC.ICONS[w.icon].art; stage.append(h('div.hero', {}, s)); if (!still) MOVES[kinds[i]](s, a, shake);
    });
    return { stage, moves, kinds, a };
  };
  /* who: [{ name, icon, color }], title: 'Ann wins!', game, lines: ['+5 points', …], look: the season's. It must start inside a tap for the sound to play. */
  const show = ({ who, title, game, lines = [], look = '', quiet = false, sound: ready = null, then = null }) => { // sound: one that a tap has already started
    if (open) open.close(true);
    const h = IGC.h, still = matchMedia('(prefers-reduced-motion: reduce)').matches, C = IGC.COLORS, { stage, moves, kinds, a } = perform(who, still);
    const canvas = h('canvas', { 'aria-hidden': 'true' }), head = h('h1', {}, title), eyebrow = h('p.what', {}, game), tail = h('div.lines', {}, lines.filter(Boolean).map(x => h('p', {}, x)));
    const mute = h('button.mute', { id: 'party-sound', 'aria-pressed': String(sound), onclick: e => { e.stopPropagation(); sound = !sound; try { localStorage.setItem('igc-fanfare', sound ? 'on' : 'off'); } catch (x) { /* this time only */ } mute.textContent = sound ? 'Sound is on' : 'Sound is off'; mute.setAttribute('aria-pressed', String(sound)); if (out) out.gain.value = sound ? .45 : 0; } }, sound ? 'Sound is on' : 'Sound is off');
    const done = h('button.done', { id: 'party-done' }, 'Tap to go on'), glow = C[who[0].color], rays = h('div.rays', {});
    const box = h('div.party', { role: 'dialog', 'aria-modal': 'true', 'aria-label': `${title} ${game}. ${lines.filter(Boolean).join('. ')}`, style: `--glow:${/^(black|white|brown|gray)$/.test(who[0].color) || !glow ? C.yellow : glow}`, onclick: () => { if (performance.now() - born > 450) close(); } }, rays, stage, h('div.words', {}, eyebrow, head, tail), canvas, done, !quiet && mute);
    document.body.append(box); done.focus({ preventScroll: true });
    if (still) box.classList.add('still'); else {
      a(box, [{ opacity: 0 }, { opacity: 1 }], { from: 0, ms: 220 }); a(rays, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { from: 0, ms: 48000, n: 4, ease: 'linear' }); a(rays, [{ opacity: .15 }, { opacity: .15, offset: .97 }, { opacity: 1 }], { from: 0, ms: HIT, ease: 'linear' });
      a(eyebrow, [{ opacity: 0 }, { opacity: 1 }], { from: 500, ms: 400 }); a(head, [{ opacity: 0, transform: 'scale(3.200)' }, { opacity: 1, transform: 'scale(.94)', offset: .7 }, { opacity: 1, transform: 'scale(1)' }], { from: HIT - 200, ms: 320, ease: 'ease-in' });
      beats(4, 13, 4).forEach(t => a(head, [{ transform: 'scale(1)' }, { transform: 'scale(1.070)' }, { transform: 'scale(1)' }], { from: t, ms: BEAT, back: false }));
      [...tail.children].forEach((e, i) => a(e, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { from: beat(1 + i), ms: 350 })); a(done, [{ opacity: 0 }, { opacity: 1 }], { from: beat(4), ms: 500 });
    }
    const colors = [...new Set([...who.map(w => C[w.color] || C.yellow), '#ffc524', '#ff5a41', '#fff', '#5fb4ff'])], paper = confetti(canvas, colors, look), born = performance.now(); let frame = 0, ctx = null, out = null, over = false;
    const fit = () => { paper.size(); if (still) paper.draw(3000); }; addEventListener('resize', fit);
    const tick = () => { paper.draw(performance.now() - born); frame = requestAnimationFrame(tick); }; if (still) paper.draw(3000); else frame = requestAnimationFrame(tick);
    if (!quiet) try { ctx = ready || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); out = mixer(ctx); if (!sound) out.gain.value = 0; play(ctx, out, kinds, ctx.currentTime + .04); } catch (e) { /* no sound here */ }
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }; addEventListener('keydown', key, true);
    if (!quiet && IGC.music) IGC.music.aloud(true);
    const timer = setTimeout(() => close(), CLOSE);
    const close = now => {
      if (over) return; over = true; open = null; clearTimeout(timer); removeEventListener('keydown', key, true); removeEventListener('resize', fit);
      if (ctx) { try { out.gain.setTargetAtTime(0, ctx.currentTime, .08); } catch (e) { /* quiet already */ } setTimeout(() => { out.disconnect(); if (!ready) ctx.close().catch(() => {}); }, 500); }
      if (!quiet && IGC.music) IGC.music.aloud(false);
      let ended = false; const end = () => { if (ended) return; ended = true; cancelAnimationFrame(frame); moves.forEach(m => m.cancel()); box.remove(); if (then && now !== 'stop') then(); }; if (now || still) return end();
      box.style.pointerEvents = 'none'; box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }).onfinish = end; setTimeout(end, 400);
    };
    return open = { close, box, paper, moves };
  };
  IGC.party = { show, perform, play, mixer, get sound() { return sound; }, get open() { return !!open; }, stop: () => open && open.close('stop'), loud: on => { sound = on; try { localStorage.setItem('igc-fanfare', on ? 'on' : 'off'); } catch (e) { /* this time only */ } }, MOVES: Object.keys(MOVES), HIT, BEAT, END, CLOSE };
}
