/* Hands-free rolls: "rolled eight". The listening happens on this phone; no sound leaves it.
   Only "rolled" and a number from two to twelve counts, with or without "a" or "an" between them.
   When a game has a player order, "I pass" passes the dice. A second recognizer listens for that, so the first one
   hears the rolls as well as it does alone. */
'use strict';
{
  const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  /* Everything the recognizer may hear. The words after the rolls are there to catch table talk. */
  const an = w => `rolled ${/^[ae]/.test(w) ? 'an' : 'a'} ${w}`;
  const PHRASES = [...Object.keys(NUM).flatMap(w => ['rolled ' + w, an(w)]), ...'one great double die'.split(' ').map(an),
    ...'roll rolls rolling old hold told sold cold gold fold road roads rode row role control controlled whole trade'.split(' '),
    'roll the dice', 'roll the', 'rolled the', 'rolled anything', 'rolled a', 'rolled an', 'rolled a [unk]', 'rolled an [unk]', 'roll again', '[unk]'];
  /* Where both dice count: "rolled a three and a four" too. */
  const DICE = Object.entries({ one: 1, ...NUM }).filter(([, n]) => n < 7).map(([w]) => w);
  const PAIRS = [...PHRASES, ...DICE.flatMap(a => DICE.flatMap(b => [`rolled a ${a} and a ${b}`, `rolled ${a} and ${b}`, `rolled a ${a} and ${b}`]))];
  const SURE = 0.6, SURER = 0.8, SUREST = 0.9; // how certain each word must be, 0 to 1, a number after "a" or "an", and both dice
  const COOL = 15000; // after a roll counts, nothing else is counted for this long

  /* The numbers in one recognized sentence, e.g. "[unk] rolled eight" -> [8]. With `both`, "rolled a three and a four" is a
     seven made of 3 and 4. Another number right after the first one that isn't clearly the second die means the
     sentence wasn't understood, so nothing counts. */
  const rollsAt = (r, both) => {
    const w = r && r.result || [], out = [], near = k => w[k] && w[k].start - w[k - 1].end < 0.8, is = (k, re) => near(k) && re.test(w[k].word), num = k => !near(k) ? 0 : both && w[k].word === 'one' ? 1 : NUM[w[k].word] || 0;
    w.forEach((x, i) => {
      if (x.word !== 'rolled' || x.conf < SURE) return;
      const a = is(i + 1, /^an?$/), k = a ? i + 2 : i + 1, v = num(k); if (!v) return;
      if (both) {
        let m = k + 1; const and = is(m, /^and$/); if (and) m++; if (is(m, /^an?$/)) m++; const o = num(m);
        if (o) { if (and && v < 7 && o < 7 && w[k].conf >= SUREST && w[m].conf >= SUREST) out.push({ v: v + o, d: [v, o], at: x.start }); return; }
      }
      if (v > 1 && w[k].conf >= (a ? SURER : SURE)) out.push({ v, at: x.start });
    });
    return out;
  }, rollsIn = (r, both) => rollsAt(r, both).map(x => x.d || x.v);

  /* "I pass", and the talk around a table that sounds like it. */
  const PASS = [...PHRASES, 'i pass', ...'should can if do did when'.split(' ').map(w => w + ' i pass'), ...'okay alright and done it'.split(' ').map(w => w + ' i pass'),
    ...'pass passed past i last grass fast ask guess dice nice first class have hi best yes okay and'.split(' '), 'pass the', 'pass me', 'pass this', 'pass it', 'i pass the dice', 'i pass you', 'you pass', 'can pass', 'to pass', 'a pass', 'for a pass', 'my pass', 'dice pass', 'nice pass',
    'i\'ll', 'i\'m', 'i\'ll pass', 'i passed', 'i passed it', 'i passed it to', 'passed already', 'i guess', 'i asked', 'i ask', 'i have', 'i was', 'i paid', 'i bless'].filter((x, i, a) => a.indexOf(x) === i);
  const ASKING = /^(should|can|if|do|did|when)$/;
  /* Where "I pass" was said in one recognized sentence: seconds since the listening began. "Should I pass" isn't one. */
  const passesIn = r => {
    const w = r && r.result || [], close = (p, q, s) => p && q && q.start - p.end < s;
    return w.filter((x, i) => { const y = w[i + 1]; return x.word === 'i' && y && y.word === 'pass' && Math.min(x.conf, y.conf) >= SURER && close(x, y, .4) && !(close(w[i - 1], x, .4) && ASKING.test(w[i - 1].word)) && !(close(y, w[i + 2], .3) && w[i + 2].word === 'you'); }).map(x => x.start);
  };

  let on = null, model = null, status = '', busy = false, cb = {}, last = 0, lastRoll = 0, clock;
  const tell = s => { status = s; if (cb.redraw) cb.redraw(); };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const load = async () => {
    if (model) return model;
    if (!window.Vosk) await script('voice/vosk.js');
    model = await Vosk.createModel(new URL('voice/rolls-model.tar.gz', location.href.split('#')[0]).href, -1);
    return model;
  };
  const awake = async () => { try { if (on) on.lock = await navigator.wakeLock.request('screen'); } catch (e) { /* the phone may sleep */ } };

  /* The seconds until the next roll counts, kept up to date without drawing the page again. */
  const left = () => Math.max(0, Math.ceil((last + COOL - Date.now()) / 1000)), secs = () => `${left()} second${left() === 1 ? '' : 's'}`;
  /* Once the dice are passed a new roll is on its way, so any other number counts right away. The same number again may
     still be talk about the roll before. */
  const fresh = () => !!(cb.passed && cb.passed());
  const wait = () => fresh() ? `Another ${lastRoll} counts in ${secs()}. Any other number counts now.` : `The next roll counts in ${secs()}. You can still tap one in.`;
  const count = () => { clearInterval(clock); clock = setInterval(() => { const e = document.getElementById('cooldown'); if (!left()) clearInterval(clock); if (e) { if (left()) e.textContent = wait(); else e.remove(); } }, 250); };

  /* One low, soft note for each roll that was logged: a G with a little of its overtones, so a phone's small speaker
     still carries it. The turn timer's chime is three rising notes. */
  const chimed = me => note(me, 392, 0);
  const passing = me => { note(me, 523, 0); note(me, 330, .24); }; // two notes, going down, for a pass
  const note = (me, base, later) => {
    try {
      const at = me.ctx.currentTime + later;
      [[1, .5, .8], [2, .1, .45], [3, .025, .25]].forEach(([times, loud, secs]) => { const hz = base * times;
        const o = me.ctx.createOscillator(), v = me.ctx.createGain(); o.frequency.value = hz;
        v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + .03); v.gain.exponentialRampToValueAtTime(.001, at + secs);
        o.connect(v); v.connect(me.ctx.destination); o.start(at); o.stop(at + secs + .02);
      });
    } catch (e) { /* the roll still counts */ }
  };

  /* Or a voice that says "seven logged", or "next player" after a pass. The words are recordings, played through the listener's own sound, because a
     phone's built-in voice can stay silent while the microphone is on. It never says "rolled", so it can't log a roll.
     Until the recordings are ready, or if they can't be, the ding plays instead. */
  let answer = 'ding'; try { if (localStorage.getItem('igc-answer') === 'words') answer = 'words'; } catch (e) { /* the ding */ }
  const words = async me => {
    if (!me || me.words) return;
    me.words = {};
    try {
      if (!IGC.SAID) await script('voice/said.js');
      await Promise.all(Object.entries(IGC.SAID).map(async ([v, b]) => { me.words[v] = await me.ctx.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer); }));
    } catch (e) { /* the ding */ }
  };
  const say = (me, v) => { // a number, or 'pass'
    const ding = v === 'pass' ? passing : chimed, b = answer === 'words' && me.words && me.words[v]; if (!b) return ding(me);
    try { const s = me.ctx.createBufferSource(), g = me.ctx.createGain(); s.buffer = b; g.gain.value = 1.25; s.connect(g); g.connect(me.ctx.destination); s.start(); } catch (e) { ding(me); }
  };
  const choose = a => { answer = a; try { localStorage.setItem('igc-answer', a); } catch (e) { /* until the page closes */ } if (a === 'words') words(on); };

  const start = async () => {
    if (on || busy) return;
    busy = true; tell('Allow the microphone if your phone asks.');
    const me = { quiet: 0 };
    try {
      if (navigator.audioSession && navigator.audioSession.type === 'playback') navigator.audioSession.type = 'auto'; // the microphone needs the ordinary kind
      const Ctx = window.AudioContext || window.webkitAudioContext;
      me.ctx = new Ctx(); me.ctx.resume(); // must happen during the tap
      me.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      tell('Getting the listener ready. The first time takes a 29 MB download.');
      const m = await load();
      if (!busy) throw { name: 'Stopped' };
      me.rec = new m.KaldiRecognizer(me.ctx.sampleRate, JSON.stringify(cb.pair ? PAIRS : PHRASES)); me.rec.setWords(true); const both = !!cb.pair;
      const rolled = (v, d) => {
        const now = Date.now(); if (now - last < COOL && !(v !== lastRoll && fresh())) return; // still talking about the same roll
        last = now; lastRoll = v; count(); status = `Heard ${d ? `${d[0]} and ${d[1]}, so ${v}` : v}. If that’s wrong, tap Undo or the roll below.`; if (cb.heard) cb.heard(v, d); say(me, v);
      };
      const handed = async () => {
        const x = cb.pass && await cb.pass(); if (!x || on !== me) return;
        if (x.ok) say(me, 'pass'); tell(x.ok ? `Heard “I pass”. ${x.text}` : x.text); // silent when nothing was passed
      };
      /* "Rolled eight, I pass" comes from two recognizers, so what was said first goes first. */
      const heard = []; let soon;
      const next = async () => { while (heard.length && on === me) { heard.sort((a, b) => a.at - b.at); try { await heard.shift().go(); } catch (e) { /* the next one */ } } soon = 0; };
      const queue = (at, go) => { heard.push({ at, go }); if (!me.pass) return void next(); if (!soon) soon = setTimeout(next, 250); };
      me.rec.on('result', x => rollsAt(x.result, both).forEach(({ v, d, at }) => queue(at, () => rolled(v, d))));
      me.fed = 0;
      const passer = () => { // listens for "I pass" only while the game has a player order
        if (!cb.pass === !me.pass) return;
        if (me.pass) { me.pass.remove(); me.pass = null; return; }
        const from = me.fed; me.pass = new m.KaldiRecognizer(me.ctx.sampleRate, JSON.stringify(PASS)); me.pass.setWords(true);
        me.pass.on('result', x => passesIn(x.result).forEach(t => queue(from + t, handed)));
      };
      const feed = data => {
        if (on !== me) return;
        let loud = 0; for (let i = 0; i < data.length; i += 16) loud = Math.max(loud, Math.abs(data[i]));
        me.quiet = loud === 0 ? me.quiet + data.length / me.ctx.sampleRate : 0;
        if (me.quiet > 6) { stop(); return tell('The microphone went silent. Tap to listen again.'); }
        try { passer(); if (me.pass) me.pass.acceptWaveformFloat(data.slice(), me.ctx.sampleRate); me.fed += data.length / me.ctx.sampleRate; me.rec.acceptWaveformFloat(data, me.ctx.sampleRate); } catch (e) { /* stopped just now */ }
      };
      const src = me.ctx.createMediaStreamSource(me.stream), mute = me.ctx.createGain(); mute.gain.value = 0; mute.connect(me.ctx.destination);
      if (me.ctx.audioWorklet) {
        const code = 'registerProcessor("tap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===4096){this.port.postMessage(this.b.slice());this.n=0}}return true}})';
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); await me.ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
        me.node = new AudioWorkletNode(me.ctx, 'tap'); me.node.port.onmessage = e => feed(e.data);
      } else { me.node = me.ctx.createScriptProcessor(4096, 1, 1); me.node.onaudioprocess = e => feed(e.inputBuffer.getChannelData(0).slice()); }
      src.connect(me.node); me.node.connect(mute);
      me.stream.getAudioTracks()[0].onended = () => { if (on === me) { stop(); tell('Listening stopped. Tap to start again.'); } };
      on = me; busy = false; awake(); if (answer === 'words') words(me);
      tell(`Listening for “rolled” and ${both ? 'both dice, or just the total' : 'a number'}${cb.pass ? ', or “I pass”' : ''}. Keep this screen on.`);
    } catch (e) {
      busy = false; close(me);
      const n = e && e.name;
      tell(n === 'Stopped' ? '' : n === 'NotAllowedError' ? 'The microphone isn’t allowed for this site. Tapping still works.' : n === 'NotFoundError' ? 'No microphone was found. Tapping still works.' : 'Voice couldn’t start here. Tapping still works.');
    }
  };
  const close = me => {
    try { if (me.stream) me.stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); } catch (e) { /* gone */ }
    try { if (me.rec) me.rec.remove(); if (me.pass) me.pass.remove(); } catch (e) { /* gone */ }
    try { if (me.ctx) me.ctx.close(); } catch (e) { /* gone */ }
    try { if (me.lock) me.lock.release(); } catch (e) { /* gone */ }
  };
  const stop = () => { busy = false; const me = on; on = null; status = ''; if (me) close(me); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) { stop(); status = 'Listening stopped when you left the page. Tap to start again.'; } else if (!document.hidden && cb.redraw && status) cb.redraw(); });

  const can = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.WebAssembly && window.indexedDB);
  IGC.rollsIn = rollsIn; IGC.passesIn = passesIn;
  IGC.voice = !can ? null : { get on() { return !!(on || busy); }, stop, panel: ({ h, redraw, heard, pass, passed, over, pair }) => {
    cb = { redraw, heard, pass, passed, pair }; const ask = `Listen for “${pair ? 'rolled a three and a four' : 'rolled eight'}”`;
    if (over && !on) return null;
    return h('div.voice', {}, h('button', { id: 'listen', 'aria-pressed': String(!!on), disabled: busy, onclick: () => { if (on) { stop(); redraw(); } else start(); } }, on ? 'Stop listening' : busy ? 'Starting…' : pass ? `${ask} and “I pass”` : ask),
      pair && !on && !busy && h('p.soft', {}, '“Rolled seven” works too. Then tap which dice made it.'),
      status && h('p', { role: 'status' }, status), on && left() > 0 && h('p.soft', { id: 'cooldown' }, wait()),
      h('div.answer', { role: 'group', 'aria-label': 'Sound when a roll is logged' }, h('span', {}, 'When it logs a roll'), ...[['ding', 'Ding'], ['words', '“Seven logged”']].map(([a, label]) =>
        h('button', { id: 'answer-' + a, 'aria-pressed': String(answer === a), onclick: () => { choose(a); redraw(); } }, label))));
  } };
}
