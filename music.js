/* Music and sound effects, made by the page itself: the instruments, the effects, and a tune of our own for each season.
   Only the dog is a recording (bark.js). Used by the winner's moment (party.js) and the season finale (finale.js). */
'use strict';
{
  const hz = n => 440 * 2 ** ((n - 69) / 12), SR = 22050;
  let seed = 3; const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
  let kept = null; // sounds that are worked out once, for every audio context

  /* A phone on silent plays no page sounds, unless the page says that it is playing something, like a video does.
     Newer iPhones have a setting for that. On older ones a silent recording does it. Never while the listener has the microphone. */
  let hush = null, users = 0;
  const aloud = on => {
    users = Math.max(0, users + (on ? 1 : -1)); const want = users > 0 && !(IGC.voice && IGC.voice.on);
    try { if (navigator.audioSession) { navigator.audioSession.type = want ? 'playback' : 'auto'; return; } } catch (e) { /* the other way */ }
    if (!/iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ''))) return;
    try {
      if (!want) { if (hush) hush.pause(); return; }
      if (!hush) { const n = 4410, b = new DataView(new ArrayBuffer(44 + n)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); b.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8820, true); b.setUint32(28, 8820, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); s(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); hush = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', ''); }
      const p = hush.play(); if (p) p.catch(() => {});
    } catch (e) { /* the silent switch wins */ }
  };

  /* ---- Worked out once: a plucked string, clapping, a cheering crowd, a room ---- */
  const make = (ctx, secs, two, fill, rate = SR) => { const n = Math.round(secs * rate), b = window.AudioBuffer ? new AudioBuffer({ numberOfChannels: two ? 2 : 1, length: n, sampleRate: rate }) : ctx.createBuffer(two ? 2 : 1, n, rate); for (let c = 0; c < b.numberOfChannels; c++) fill(b.getChannelData(c), c); return b; };
  const level = (d, top) => { let m = 1e-9; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= top / m; };
  const kit = ctx => {
    if (kept) return kept; const k = kept = { string: {}, rooms: {} }; const once = (n, f) => Object.defineProperty(k, n, { configurable: true, get: () => { const v = f(); Object.defineProperty(k, n, { value: v }); return v; } });
    once('noise', () => make(ctx, 2, false, d => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }));
    k.room = R => k.rooms[R] = k.rooms[R] || make(ctx, 1.5, true, d => { const dull = .45 * SR / R; let low = 0; for (let i = 0; i < d.length; i++) { low += (rnd() * 2 - 1 - low) * dull; d[i] = low * Math.exp(-i / R * 4.2) * Math.min(1, i / R * 120); } }, R); // a room has to have the context's own rate
    once('claps', () => make(ctx, 3.4, true, d => { for (let c = 0; c < 620; c++) { const at = Math.floor(rnd() * (d.length - 900)), w = 2 * Math.PI * (750 + rnd() * 1500) / SR, r = .93, g = .25 + rnd() * .75; let a = 0, b = 0; for (let i = 0; i < 700; i++) { const v = (rnd() * 2 - 1) * Math.exp(-i / 75) + 2 * r * Math.cos(w) * a - r * r * b; b = a; a = v; d[at + i] += v * g; } } level(d, .9); }));
    once('crowd', () => make(ctx, 2.6, true, (d, c) => { // many voices going "yeah", each with its own pitch, start and wobble
      for (let v = 0; v < 26; v++) {
        const f0 = v % 3 ? 210 + rnd() * 190 : 105 + rnd() * 75, late = rnd() * .28, wob = 4.5 + rnd() * 2, deep = .012 + rnd() * .02, g = .5 + rnd() * .5, long = 1.5 + rnd() * .7; let ph = rnd(), a1 = 0, b1 = 0, a2 = 0, b2 = 0;
        for (let i = Math.floor(late * SR); i < d.length; i++) {
          const t = i / SR - late, u = t / long; if (u > 1) break; ph += f0 * (1 + .22 * Math.min(1, t * 6) - .3 * u * u) * (1 + deep * Math.sin(wob * t * 6.28)) / SR; ph -= Math.floor(ph);
          const src = (2 * ph - 1) * .8 + (rnd() - .5) * .5, m = Math.min(1, t / .25), F1 = 420 + 380 * m, F2 = 2100 - 850 * m, w1 = 6.283 * F1 / SR, w2 = 6.283 * F2 / SR, y1 = src + 1.93 * Math.cos(w1) * a1 - .9312 * b1, y2 = src + 1.92 * Math.cos(w2) * a2 - .9216 * b2; b1 = a1; a1 = y1; b2 = a2; a2 = y2;
          d[i] += (y1 + y2 * .55) * g * Math.min(1, t * 14) * (1 - u) ** .7;
        }
      } level(d, .8); }));
    once('barks', () => (IGC.BARKS || []).map(t => { const u = Uint8Array.from(atob(t), c => c.charCodeAt(0)), v = new DataView(u.buffer); return make(ctx, u.length / 2 / 16000, false, d => { for (let i = 0; i < d.length; i++) d[i] = v.getInt16(2 * i, true) / 32768; }, 16000); }));
    k.pluck = (n, bright) => k.string[n + '/' + bright] = k.string[n + '/' + bright] || make(ctx, 1.4, false, d => { const p = SR / hz(n) + .5, N = Math.floor(p), f = p - N; let soft = 0; for (let i = 0; i < N + 2; i++) { soft += (rnd() * 2 - 1 - soft) * (bright ? .8 : .35); d[i] = soft; } for (let i = N + 2; i < d.length; i++) d[i] = .4985 * ((1 - f) * d[i - N] + f * d[i - N - 1] + (1 - f) * d[i - N + 1] + f * d[i - N]); level(d, .8); });
    return k;
  };
  /* Clapping and cheering take a moment to work out. Done ahead of time, a tap is answered at once. */
  const warm = () => { try { const k = kit(null); setTimeout(() => { k.barks; k.claps; }, 0); setTimeout(() => k.crowd, 400); } catch (e) { /* then at the tap */ } };

  /* ---- The instruments and effects. Times are the context's own, in seconds. ---- */
  const sounds = (ctx, to, loud = 1) => {
    const out = ctx.createGain(); out.gain.value = loud; out.connect(to);
    const K = kit(ctx), wet = ctx.createGain(), room = ctx.createConvolver(); room.buffer = K.room(ctx.sampleRate); wet.gain.value = .55; wet.connect(room); room.connect(out);
    const send = (node, far) => { node.connect(out); if (far) { const g = ctx.createGain(); g.gain.value = far; node.connect(g); g.connect(wet); } };
    const env = (at, loud, attack, secs, far = 0, side = 0) => { const v = ctx.createGain(); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + attack); v.gain.exponentialRampToValueAtTime(.0007, at + Math.max(secs, attack + .01)); let e = v; if (side && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = side; v.connect(p); e = p; } send(e, far); return v; };
    const osc = (at, secs, f, kind, to, node, detune = 0) => { const o = ctx.createOscillator(); o.type = kind; o.detune.value = detune; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + secs * .92); o.connect(node); o.start(at); o.stop(at + secs + .03); return o; };
    const tone = (at, f, secs, loud, kind = 'sine', to = 0, attack = .006, far = 0) => osc(at, secs, f, kind, to, env(at, loud, attack, secs, far));
    const play = (at, buf, loud, secs, { rate = 1, from = 0, cut = 0, kind = 'lowpass', q = .7, to = 0, attack = .004, far = 0, side = 0, loop = false } = {}) => { const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.loop = loop; let e = s; if (cut) { const b = ctx.createBiquadFilter(); b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(cut, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + secs); s.connect(b); e = b; } e.connect(env(at, loud, attack, secs, far, side)); s.start(at, from); s.stop(at + secs + .03); return s; };
    const hiss = (at, secs, loud, cut, kind = 'highpass', q = .7, to = 0, attack = .003, far = 0) => play(at, K.noise, loud, secs, { cut, kind, q, to, attack, far, from: rnd() * 1.2, loop: true });
    const bell = (at, n, loud, secs = 1.4, far = .5) => [[1, 1], [2.76, .35], [5.4, .16], [8.9, .05]].forEach(([r, l]) => { if (hz(n) * r < 9500) tone(at, hz(n) * r, secs / r ** .6, loud * l, 'sine', 0, .002, far); });
    const pluck = (at, n, loud, { bright = 1, secs = 1.1, far = .2, side = 0 } = {}) => play(at, K.pluck(n, bright), loud, secs, { far, side });
    const horn = (at, n, secs, loud, { soft = false, far = .3, slide = 0 } = {}) => { // brass, or strings when soft
      const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = 'lowpass'; f.Q.value = soft ? .5 : 1.1; f.frequency.setValueAtTime(soft ? 900 : 450, at); f.frequency.linearRampToValueAtTime(soft ? 1700 : 3200, at + (soft ? secs * .4 : .06)); f.frequency.exponentialRampToValueAtTime(soft ? 900 : 1300, at + secs); const up = soft ? Math.min(.18, secs * .3) : .025, down = soft ? .22 : .08;
      v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + up); v.gain.setValueAtTime(loud * .85, at + Math.max(up + .01, secs - down)); v.gain.linearRampToValueAtTime(0, at + secs); f.connect(v); send(v, far); (soft ? [-9, 7] : [-6, 5]).forEach(c => osc(at, secs, hz(n), 'sawtooth', slide ? hz(n + slide) : 0, f, c));
    };
    const bass = (at, n, secs, loud, tuba) => { osc(at, secs, hz(n), tuba ? 'sawtooth' : 'triangle', 0, (() => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tuba ? 420 : 900; f.connect(env(at, loud, .012, secs)); return f; })()); tone(at, hz(n), secs, loud * .5); };
    const kick = (at, l = .8) => { tone(at, 155, .26, l, 'sine', 44, .002); hiss(at, .02, l * .25, 1800); }, snare = (at, l = .3) => { hiss(at, .15, l, 1700, 'highpass', .7, 0, .002, .12); tone(at, 215, .09, l * .5, 'triangle', 150); }, hat = (at, l = .08, secs = .045) => hiss(at, secs, l, 7600), clap = (at, l = .3) => [0, .011, .023].forEach((d, i) => hiss(at + d, i === 2 ? .13 : .02, l, 1250, 'bandpass', 1.1, 0, .001, .2)), crash = (at, l = .22, secs = 1.8) => { hiss(at, secs, l, 5000, 'highpass', .6, 0, .002, .3); hiss(at, secs * .6, l * .5, 3100, 'bandpass', 1.6, 0, .002, .2); };
    const shaker = (at, l = .05) => hiss(at, .06, l, 5200, 'bandpass', 1.4, 0, .018), sleigh = (at, l = .05) => [3900, 5150, 6400].forEach((f, i) => { hiss(at + i * .004, .11, l, f, 'bandpass', 14, 0, .002, .15); tone(at, f, .09, l * .16); });
    const claps = (at, l = .3, secs = 2.6) => play(at, K.claps, l, secs, { attack: .18, far: .2 }), cheer = (at, l = .3, secs = 2.2) => play(at, K.crowd, l, secs, { attack: .06, far: .45, rate: .94 + rnd() * .12 });
    const whoosh = (at, secs = .5, l = .28, up = true) => { const s = play(at, K.noise, l, secs, { cut: up ? 350 : 3800, to: up ? 4200 : 300, kind: 'bandpass', q: 1.5, attack: secs * .55, from: .2, loop: true, far: .15 }); return s; };
    const swell = (at, secs, l = .22) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = K.noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 4200; g.gain.setValueAtTime(.0008, at); g.gain.exponentialRampToValueAtTime(l, at + secs); g.gain.linearRampToValueAtTime(0, at + secs + .03); s.connect(f); f.connect(g); send(g, .2); s.start(at); s.stop(at + secs + .05); };
    const boing = (at, l = .3, f = 190) => { const v = env(at, l, .005, .42, .1), o = osc(at, .42, f, 'triangle', f * 2.1, v), w = ctx.createOscillator(), g = ctx.createGain(); w.frequency.value = 17; g.gain.setValueAtTime(f * .35, at); g.gain.linearRampToValueAtTime(8, at + .4); w.connect(g); g.connect(o.frequency); w.start(at); w.stop(at + .45); };
    const pop = (at, l = .4, f = 420) => { tone(at, f, .07, l, 'sine', f * .3, .001); hiss(at, .025, l * .5, 1400, 'bandpass', .8); }, plop = (at, l = .25, f = 500) => tone(at, f, .11, l, 'sine', f * 2.4, .004, .1), splat = (at, l = .5) => { hiss(at, .3, l, 1500, 'lowpass', 2.5, 240); hiss(at + .03, .2, l * .5, 700, 'bandpass', 3, 1900); tone(at, 150, .2, l * .8, 'sine', 48); };
    /* A real dog (bark.js), played higher so that it is a small one. The two takes alternate, and none is pitched quite like the last. */
    let barks = 0; const bark = (at, l = .4, f = 590) => { const n = barks++ % 2, b = kit(ctx).barks[n]; if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = [1.4, 1.12][n] * (f / 590) ** .6; g.gain.value = l * 1.7; s.connect(g); g.connect(out); s.start(Math.max(0, at)); };
    const roar = (at, secs = 1.1, l = .4) => { const f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), v = env(at, l, .1, secs, .4); [[f, 520], [f2, 1050]].forEach(([b, w]) => { b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(w * .7, at); b.frequency.linearRampToValueAtTime(w * 1.25, at + secs * .3); b.frequency.linearRampToValueAtTime(w * .6, at + secs); b.connect(v); }); [78, 79.5, 117].forEach(n => { const o = osc(at, secs, n, 'sawtooth', n * .62, f); o.connect(f2); const w = ctx.createOscillator(), g = ctx.createGain(); w.type = 'square'; w.frequency.value = 27; g.gain.value = 11; w.connect(g); g.connect(o.frequency); w.start(at); w.stop(at + secs); }); hiss(at, secs, l * .5, 480, 'bandpass', 1.2, 260, .08, .2); };
    const squawk = (at, l = .22, f = 2100, secs = .16) => { const v = env(at, l, .006, secs, .25), b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f * 1.3; b.Q.value = 1.4; b.connect(v); const o = osc(at, secs, f, 'sawtooth', 0, b), w = ctx.createOscillator(), g = ctx.createGain(); o.frequency.linearRampToValueAtTime(f * 1.35, at + secs * .3); o.frequency.linearRampToValueAtTime(f * .72, at + secs); w.frequency.value = 95; g.gain.value = f * .16; w.connect(g); g.connect(o.frequency); w.start(at); w.stop(at + secs); };
    const flap = (at, l = .2) => { hiss(at, .085, l, 900, 'bandpass', 1, 320, .02); }, dice = (at, l = .35) => { for (let i = 0, t = 0; i < 11; i++) { hiss(at + t, .022, l * (1 - i * .06), 1500 + rnd() * 1700, 'bandpass', 3.5, 0, .001, .15); tone(at + t, 700 + rnd() * 700, .03, l * .35, 'triangle', 400); t += .045 + i * .008 + rnd() * .03; } }, tick = (at, l = .2, high = true) => { hiss(at, .012, l, high ? 3600 : 2300, 'bandpass', 5, 0, .001, .1); tone(at, high ? 1700 : 1150, .025, l * .35, 'sine', 700, .001); };
    const spark = (at, l = .1, n = 7) => { for (let i = 0; i < n; i++) bell(at + i * .055, [84, 86, 88, 91, 93, 96, 98, 100, 103][i % 9], l * (1 - i * .05), .7, .6); }, rise = (at, secs, l = .12) => { for (let i = 0; i < 14; i++) pluck(at + secs * (i / 14) ** .8, [60, 62, 64, 67, 69][i % 5] + 12 * Math.floor(i / 5), l * (.5 + i / 22), { secs: .6, far: .4 }); };
    const sad = at => [[0, 67, .28], [.3, 66, .28], [.6, 65, .28], [.9, 64, .95]].forEach(([d, n, s], i) => horn(at + d, n - 12, s, .15, { slide: i === 3 ? -1 : 0 })), tada = (at, l = .13) => { [60, 64, 67].forEach(n => horn(at, n, .13, l)); [60, 64, 67, 72, 76].forEach(n => horn(at + .17, n, .95, l * .85)); crash(at + .17, .16, 1.4); kick(at + .17, .5); };
    const steps = (at, l) => { tone(at, 92, .3, l, 'sine', 36, .003); hiss(at, .16, l * .5, 300, 'lowpass'); hiss(at + .02, .3, l * .16, 900, 'bandpass', .8); };
    return { ctx, out, tone, hiss, bell, pluck, horn, bass, kick, snare, hat, clap, crash, shaker, sleigh, claps, cheer, whoosh, swell, boing, pop, plop, splat, bark, roar, squawk, flap, dice, tick, spark, rise, sad, tada, thud: steps, K };
  };

  /* ---- A tune for each season ---- Eight bars that go round, in C like the winner's fanfare. Each bar has 16 steps; tunes are [step, note, steps long]. */
  const C = [48, 52, 55], CH = { C, G: [43, 50, 59], Am: [45, 52, 60], F: [41, 53, 57], Dm: [50, 53, 57], Em: [40, 52, 55] };
  const TUNES = {
    fall: { bpm: 112, swing: .12, chords: ['C', 'G', 'Am', 'F', 'C', 'F', 'G', 'C'], lead: [[[0, 76, 3], [3, 74, 1], [4, 72, 4], [8, 67, 4], [12, 72, 4]], [[0, 74, 3], [3, 76, 1], [4, 74, 4], [8, 71, 8]], [[0, 72, 3], [3, 74, 1], [4, 76, 4], [8, 81, 4], [12, 79, 4]], [[0, 77, 6], [6, 76, 2], [8, 72, 8]], [[0, 79, 3], [3, 76, 1], [4, 79, 4], [8, 84, 4], [12, 79, 4]], [[0, 81, 3], [3, 79, 1], [4, 77, 4], [8, 81, 8]], [[0, 79, 2], [2, 77, 2], [4, 74, 4], [8, 71, 2], [10, 74, 2], [12, 79, 4]], [[0, 76, 4], [4, 74, 4], [8, 72, 8]]] },
    winter: { bpm: 126, swing: 0, chords: ['C', 'Am', 'Dm', 'G', 'C', 'Em', 'F', 'G'], lead: [[[0, 79, 2], [4, 76, 2], [8, 72, 2], [12, 76, 2]], [[0, 81, 4], [6, 79, 2], [8, 76, 8]], [[0, 77, 2], [4, 74, 2], [8, 69, 2], [12, 74, 2]], [[0, 79, 4], [6, 77, 2], [8, 74, 8]], [[0, 84, 2], [2, 83, 2], [4, 84, 4], [8, 79, 4], [12, 76, 4]], [[0, 83, 2], [2, 81, 2], [4, 79, 4], [8, 76, 8]], [[0, 81, 2], [2, 79, 2], [4, 77, 2], [6, 76, 2], [8, 74, 4], [12, 77, 4]], [[0, 74, 4], [4, 71, 4], [8, 67, 4], [12, 71, 4]]] },
    july: { bpm: 120, swing: 0, chords: ['C', 'F', 'C', 'G', 'C', 'F', 'G', 'C'], lead: [[[0, 72, 3], [3, 72, 1], [4, 76, 4], [8, 79, 6], [14, 76, 2]], [[0, 77, 4], [4, 81, 4], [8, 77, 8]], [[0, 76, 3], [3, 74, 1], [4, 72, 4], [8, 76, 4], [12, 79, 4]], [[0, 74, 12], [12, 67, 4]], [[0, 72, 3], [3, 74, 1], [4, 76, 4], [8, 79, 4], [12, 84, 4]], [[0, 81, 6], [6, 79, 2], [8, 77, 4], [12, 81, 4]], [[0, 79, 4], [4, 77, 4], [8, 74, 4], [12, 71, 4]], [[0, 72, 8], [8, 79, 4], [12, 72, 4]]] }
  };
  /* One step of a tune. how: 0 soft chords, 1 a beat, 2 the tune, 3 everything. */
  const STEP = {
    fall: (S, at, T, bar, i, how, ch, lead) => {
      const sw = i % 4 === 2 ? T * .4 : 0, t = at + sw;
      if (i === 0) CH[ch].forEach(n => S.horn(at, n + 12, T * 15.5, how ? .018 : .03, { soft: true, far: .5 }));
      if (i % 2 === 0) { const c = CH[ch], n = [c[0], c[2], c[1], c[2] + 12, c[0] + 12, c[2], c[1] + 12, c[2]][i / 2] + 12; S.pluck(t, n, how ? .17 : .13, { bright: 1, secs: .7, side: -.35 }); }
      if (how >= 1) { if (i === 0 || i === 8) { S.bass(at, CH[ch][0] - (i ? 5 : 0), T * 6, .3); S.kick(at, .42); } if (i === 4 || i === 12) { S.snare(at, .1); if (how > 2) S.clap(at, .16); } if (i % 2 === 0) S.shaker(t, i % 4 ? .07 : .04); }
      if (how >= 2) lead.forEach(([s, n, len]) => { if (s === i) { S.horn(at, n, T * len * .95, .06, { soft: true, far: .4 }); S.pluck(at, n, .2, { bright: 1, secs: .9, side: .3 }); if (how > 2) S.horn(at, n - 5 - (n % 12 === 0 ? 0 : 3), T * len * .9, .025, { soft: true }); } });
    },
    winter: (S, at, T, bar, i, how, ch, lead) => {
      if (i === 0) CH[ch].forEach(n => S.horn(at, n + 12, T * 15.5, how ? .02 : .032, { soft: true, far: .6 }));
      if (i % 4 === 0 || i % 4 === 2 && how > 0) S.sleigh(at, i % 4 ? .022 : .04);
      if (!how && i % 4 === 0) S.bell(at, CH[ch][i / 4 % 3] + 36, .045, 1.2, .8);
      if (how >= 1) { if (i === 0 || i === 8) { S.pluck(at, CH[ch][0] - (i ? 5 : 0) - (CH[ch][0] > 47 ? 12 : 0), .42, { bright: 0, secs: 1 }); S.bass(at, CH[ch][0] - (i ? 5 : 0), T * 3, .2); S.kick(at, .34); } if (i === 4 || i === 12) CH[ch].forEach((n, k) => S.pluck(at + k * .006, n + 12, .13, { bright: 0, secs: .35, side: .25 })); if (how > 2 && (i === 4 || i === 12)) S.snare(at, .08); }
      if (how >= 2) lead.forEach(([s, n, len]) => { if (s === i) { S.bell(at, n + 12, .085, .4 + T * len, .7); S.pluck(at, n, .15, { bright: 1, secs: .8, side: -.3 }); if (how > 2) S.horn(at, n, T * len * .95, .035, { soft: true, far: .5 }); } });
    },
    july: (S, at, T, bar, i, how, ch, lead) => {
      const roll = [1, 0, 0, .5, .8, 0, .5, .5, 1, 0, .5, .5, .8, 0, .6, .6][i] * (bar % 4 === 3 && i > 7 ? 1.2 : 1);
      if (i === 0 && !how) CH[ch].forEach(n => S.horn(at, n + 12, T * 15.5, .03, { soft: true, far: .5 })); if (roll) S.snare(at, roll * (how ? .11 : .05));
      if (how >= 1) { if (i === 0 || i === 8) { S.bass(at, CH[ch][0] - (i ? 5 : 0) - (CH[ch][0] > 47 ? 12 : 0) + 12, T * 3.2, .3, true); S.kick(at, .5); } if (i === 4 || i === 12) CH[ch].forEach(n => S.horn(at, n + 12, T * 1.6, .035, { far: .15 })); if (bar % 4 === 0 && i === 0) S.crash(at, .07, 1.2); }
      if (how >= 2) lead.forEach(([s, n, len]) => { if (s === i) { S.horn(at, n, T * len * .92, .085, { far: .3 }); if (how > 2) S.horn(at, n - 12, T * len * .92, .05, { far: .2 }); } });
      if (how > 2 && i % 2 === 0 && bar % 2) S.tone(at, hz([88, 91, 88, 91, 93, 91, 88, 91][i / 2]), T * 1.5, .022, 'square', 0, .01, .3);
    }
  };
  /* The tune, going round until it is told to stop. to(how) changes how much of it plays, from the next step on. */
  const FULL = 1.5;
  const tune = (ctx, out, look, how = 1, wait = 0) => {
    const name = TUNES[look] ? look : 'fall', t = TUNES[name], bed = ctx.createGain(), S = sounds(ctx, bed), T = 60 / t.bpm / 4; bed.gain.value = FULL; bed.connect(out); let k = 0, at = ctx.currentTime + .05 + wait, timer = 0, over = false, turns = 0, last = Infinity;
    const run = (until = ctx.currentTime + .35) => { if (over) return; if (at < ctx.currentTime - .05) { const n = Math.ceil((ctx.currentTime - at) / T); k += n; at += n * T; } while (at < until) { const bar = Math.floor(k / 16) % 8, i = k % 16; if (k >= last) return stop(1.2); STEP[name](S, at, T, bar, i, how, t.chords[bar], t.lead[bar]); k++; at += T; } };
    const stop = (secs = .3) => { if (over) return; over = true; clearInterval(timer); const now = ctx.currentTime; bed.gain.cancelScheduledValues(now); bed.gain.setValueAtTime(bed.gain.value, now); bed.gain.linearRampToValueAtTime(0, now + secs); setTimeout(() => { try { bed.disconnect(); } catch (e) { /* gone already */ } }, secs * 1000 + 200); };
    if (ctx.startRendering) return { run, stop, to: n => { how = n; }, T, S }; // drawn to a file, for the tests
    run(); timer = setInterval(run, 90);
    return { stop, to: n => { how = n; }, end: bars => { last = (Math.floor(k / 16) + bars) * 16; }, duck: (secs = 1, low = .6) => { if (over) return; const now = ctx.currentTime, g = bed.gain; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(low, now + .08); g.setValueAtTime(low, now + secs); g.linearRampToValueAtTime(FULL, now + secs + .5); }, get on() { return !over; }, T };
  };

  /* ---- The effects of each award in the finale. t: when its slide begins. Its name comes in at .3 s, the picture at .7, who it is at 1.2. ---- */
  const AWARDS = {
    slow: (S, t) => { for (let i = 0; i < 4; i++) S.tick(t + .3 + i * .42, .32, i % 2 === 0); S.horn(t + 1.2, 48, .9, .14, { slide: -5 }); S.boing(t + 2.2, .2, 110); },
    fast: (S, t) => { S.whoosh(t + .2, .35, .4); S.whoosh(t + .65, .28, .5); S.tone(t + .7, 420, .3, .12, 'sawtooth', 1900); S.crash(t + 1, .16, .9); S.spark(t + 1.2, .07); },
    dice: (S, t) => { S.dice(t + .3, .6); S.sad(t + 1.25); },
    odd: (S, t) => { S.dice(t + .3, .6); [0, .32, .64].forEach((d, i) => S.tone(t + 1.1 + d, [520, 390, 610][i], .5, .1, 'sine', [390, 610, 330][i], .05, .6)); S.spark(t + 2, .05, 5); },
    long: (S, t) => { for (let i = 0; i < 5; i++) S.tick(t + .25 + i * .2, .22, i % 2 === 0); [60, 56, 58, 51].forEach((n, i) => S.bell(t + 1.25 + i * .42, n + 12, .15, 2, .7)); },
    close: (S, t) => { [0, .17, .55, .72, 1.05, 1.2].forEach((d, i) => S.tone(t + .2 + d, i % 2 ? 60 : 74, .16, .75, 'sine', 38, .004)); S.swell(t + .5, .95, .16); S.bell(t + 1.5, 84, .16, 1.6); S.claps(t + 1.6, .2, 2); },
    streak: (S, t) => { S.hiss(t + .2, 1.1, .3, 500, 'bandpass', .8, 2600, .5); [0, 1, 2, 3, 4].forEach(i => S.horn(t + .75 + i * .12, 60 + [0, 4, 7, 12, 16][i], i === 4 ? .8 : .14, .13)); S.crash(t + 1.23, .2, 1.5); S.cheer(t + 1.3, .22); },
    guest: (S, t) => { [0, .16, .32].forEach(d => { S.tone(t + .3 + d, 190, .09, .5, 'triangle', 120, .002); S.hiss(t + .3 + d, .03, .3, 900, 'bandpass', 2); }); S.bell(t + .85, 76, .16, 1.4); S.bell(t + 1.2, 72, .16, 1.8); S.claps(t + 1.4, .2, 2); },
    rating: (S, t) => { S.rise(t + .3, .95, .3); S.bell(t + 1.25, 84, .14, 1.8); S.bell(t + 1.25, 91, .1, 1.8); S.spark(t + 1.35, .06); S.claps(t + 1.5, .18, 2); },
    best: (S, t) => { S.whoosh(t + .15, .4, .22); S.tada(t + 1.05); S.claps(t + 1.4, .26, 2.4); }
  };
  const LOUD = { slow: 2.6, fast: 2.2, dice: 1.9, odd: 2.3, long: 2, guest: 1.7, rating: 2, streak: 1.5 }; // the quiet ones have to be heard over the music
  const award = (S, id, t) => { S.out.gain.setValueAtTime(LOUD[id] || 1.1, t); (AWARDS[id] || AWARDS.best)(S, t); };

  IGC.music = { sounds, tune, award, aloud, warm, TUNES: Object.keys(TUNES), AWARDS: Object.keys(AWARDS) };
}
