/* Hands-free rolls: "rolled eight". The listening happens on this phone; no sound leaves it.
   Only "rolled" and a number from two to twelve counts, with or without "a" or "an" between them. */
'use strict';
{
  const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  /* Everything the recognizer may hear. The words after the rolls are there to catch table talk. */
  const an = w => `rolled ${/^[ae]/.test(w) ? 'an' : 'a'} ${w}`;
  const PHRASES = [...Object.keys(NUM).flatMap(w => ['rolled ' + w, an(w)]), ...'one great double die'.split(' ').map(an),
    ...'roll rolls rolling old hold told sold cold gold fold road roads rode row role control controlled whole trade'.split(' '),
    'roll the dice', 'roll the', 'rolled the', 'rolled anything', 'rolled a', 'rolled an', 'rolled a [unk]', 'rolled an [unk]', 'roll again', '[unk]'];
  const SURE = 0.6, SURER = 0.8; // how certain each word must be, 0 to 1, and a number after "a" or "an"
  const COOL = 15000; // after a roll counts, nothing else is counted for this long

  /* The numbers in one recognized sentence, e.g. "[unk] rolled eight" -> [8] */
  const rollsIn = r => {
    const w = r && r.result || [], out = [];
    w.forEach((x, i) => {
      if (x.word !== 'rolled' || x.conf < SURE) return;
      const near = (p, q) => q && q.start - p.end < 0.8, a = near(x, w[i + 1]) && /^an?$/.test(w[i + 1].word), before = a ? w[i + 1] : x, n = a ? w[i + 2] : w[i + 1];
      if (near(before, n) && NUM[n.word] && n.conf >= (a ? SURER : SURE)) out.push(NUM[n.word]);
    });
    return out;
  };

  let on = null, model = null, status = '', busy = false, cb = {}, last = 0, clock;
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
  const left = () => Math.max(0, Math.ceil((last + COOL - Date.now()) / 1000)), wait = () => `The next roll counts in ${left()} second${left() === 1 ? '' : 's'}. You can still tap one in.`;
  const count = () => { clearInterval(clock); clock = setInterval(() => { const e = document.getElementById('cooldown'); if (!left()) clearInterval(clock); if (e) { if (left()) e.textContent = wait(); else e.remove(); } }, 250); };

  /* One low, soft note for each roll that was logged: a G with a little of its overtones, so a phone's small speaker
     still carries it. The turn timer's chime is three rising notes. */
  const ding = me => {
    try {
      const at = me.ctx.currentTime;
      [[392, .5, .8], [784, .1, .45], [1176, .025, .25]].forEach(([hz, loud, secs]) => {
        const o = me.ctx.createOscillator(), v = me.ctx.createGain(); o.frequency.value = hz;
        v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + .03); v.gain.exponentialRampToValueAtTime(.001, at + secs);
        o.connect(v); v.connect(me.ctx.destination); o.start(at); o.stop(at + secs + .02);
      });
    } catch (e) { /* the roll still counts */ }
  };

  /* Or a voice that says "seven logged". The words are recordings, played through the listener's own sound, because a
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
  const say = (me, v) => {
    const b = answer === 'words' && me.words && me.words[v]; if (!b) return ding(me);
    try { const s = me.ctx.createBufferSource(), g = me.ctx.createGain(); s.buffer = b; g.gain.value = 1.25; s.connect(g); g.connect(me.ctx.destination); s.start(); } catch (e) { ding(me); }
  };
  const choose = a => { answer = a; try { localStorage.setItem('igc-answer', a); } catch (e) { /* until the page closes */ } if (a === 'words') words(on); };

  const start = async () => {
    if (on || busy) return;
    busy = true; tell('Allow the microphone if your phone asks.');
    const me = { quiet: 0 };
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      me.ctx = new Ctx(); me.ctx.resume(); // must happen during the tap
      me.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      tell('Getting the listener ready. The first time takes a 29 MB download.');
      const m = await load();
      if (!busy) throw { name: 'Stopped' };
      me.rec = new m.KaldiRecognizer(me.ctx.sampleRate, JSON.stringify(PHRASES)); me.rec.setWords(true);
      me.rec.on('result', x => rollsIn(x.result).forEach(v => {
        const now = Date.now(); if (now - last < COOL) return; // still talking about the same roll
        last = now; count(); status = `Heard ${v}. If that’s wrong, tap Undo or the roll below.`; if (cb.heard) cb.heard(v); say(me, v);
      }));
      const feed = data => {
        if (on !== me) return;
        let loud = 0; for (let i = 0; i < data.length; i += 16) loud = Math.max(loud, Math.abs(data[i]));
        me.quiet = loud === 0 ? me.quiet + data.length / me.ctx.sampleRate : 0;
        if (me.quiet > 6) { stop(); return tell('The microphone went silent. Tap to listen again.'); }
        try { me.rec.acceptWaveformFloat(data, me.ctx.sampleRate); } catch (e) { /* stopped just now */ }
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
      tell('Listening for “rolled” and a number. Keep this screen on.');
    } catch (e) {
      busy = false; close(me);
      const n = e && e.name;
      tell(n === 'Stopped' ? '' : n === 'NotAllowedError' ? 'The microphone isn’t allowed for this site. Tapping still works.' : n === 'NotFoundError' ? 'No microphone was found. Tapping still works.' : 'Voice couldn’t start here. Tapping still works.');
    }
  };
  const close = me => {
    try { if (me.stream) me.stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); } catch (e) { /* gone */ }
    try { if (me.rec) me.rec.remove(); } catch (e) { /* gone */ }
    try { if (me.ctx) me.ctx.close(); } catch (e) { /* gone */ }
    try { if (me.lock) me.lock.release(); } catch (e) { /* gone */ }
  };
  const stop = () => { busy = false; const me = on; on = null; status = ''; if (me) close(me); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) { stop(); status = 'Listening stopped when you left the page. Tap to start again.'; } else if (!document.hidden && cb.redraw && status) cb.redraw(); });

  const can = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.WebAssembly && window.indexedDB);
  IGC.rollsIn = rollsIn;
  IGC.voice = !can ? null : { stop, panel: ({ h, redraw, heard, over }) => {
    cb = { redraw, heard };
    if (over && !on) return null;
    return h('div.voice', {}, h('button', { id: 'listen', 'aria-pressed': String(!!on), disabled: busy, onclick: () => { if (on) { stop(); redraw(); } else start(); } }, on ? 'Stop listening' : busy ? 'Starting…' : 'Listen for “rolled eight”'),
      status && h('p', { role: 'status' }, status), on && left() > 0 && h('p.soft', { id: 'cooldown' }, wait()),
      h('div.answer', { role: 'group', 'aria-label': 'Sound when a roll is logged' }, h('span', {}, 'When it logs a roll'), ...[['ding', 'Ding'], ['words', '“Seven logged”']].map(([a, label]) =>
        h('button', { id: 'answer-' + a, 'aria-pressed': String(answer === a), onclick: () => { choose(a); redraw(); } }, label))));
  } };
}
