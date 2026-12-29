/* Hands-free rolls: "rolled eight". The listening happens on this phone; no sound leaves it.
   Only "rolled" followed by a number from two to twelve counts. */
'use strict';
{
  const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  /* Everything the recognizer may hear. The words after the rolls are there to catch table talk. */
  const PHRASES = [...Object.keys(NUM).map(w => 'rolled ' + w),
    ...'roll rolls rolling old hold told sold cold gold fold road roads rode row role control controlled whole trade'.split(' '),
    'roll the dice', 'roll the', 'rolled the', 'rolled anything', 'rolled a', 'roll again', '[unk]'];
  const SURE = 0.6; // how certain each word must be, 0 to 1

  /* The numbers in one recognized sentence, e.g. "[unk] rolled eight" -> [8] */
  const rollsIn = r => {
    const w = r && r.result || [], out = [];
    for (let i = 0; i + 1 < w.length; i++) if (w[i].word === 'rolled' && NUM[w[i + 1].word] && w[i].conf >= SURE && w[i + 1].conf >= SURE && w[i + 1].start - w[i].end < 0.8) out.push(NUM[w[i + 1].word]);
    return out;
  };

  let on = null, model = null, status = '', busy = false, cb = {}, last = { v: 0, t: 0 };
  const tell = s => { status = s; if (cb.redraw) cb.redraw(); };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const load = async () => {
    if (model) return model;
    if (!window.Vosk) await script('voice/vosk.js');
    model = await Vosk.createModel(new URL('voice/rolls-model.tar.gz', location.href.split('#')[0]).href, -1);
    return model;
  };
  const awake = async () => { try { if (on) on.lock = await navigator.wakeLock.request('screen'); } catch (e) { /* the phone may sleep */ } };

  /* One short bell for each roll that was logged. The turn timer's chime is three rising notes. */
  const ding = me => {
    try {
      const at = Math.max(me.ctx.currentTime, me.rung || 0); me.rung = at + .25; // two rolls in one breath ring twice
      [[1568, .3, .35], [3136, .1, .15]].forEach(([hz, loud, secs]) => {
        const o = me.ctx.createOscillator(), v = me.ctx.createGain(); o.frequency.value = hz;
        v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + .005); v.gain.exponentialRampToValueAtTime(.001, at + secs);
        o.connect(v); v.connect(me.ctx.destination); o.start(at); o.stop(at + secs + .02);
      });
    } catch (e) { /* the roll still counts */ }
  };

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
        const now = Date.now(); if (v === last.v && now - last.t < 2500) return; // said twice for the same roll
        last = { v, t: now }; status = `Heard ${v}. If that’s wrong, tap Undo or the roll below.`; if (cb.heard) cb.heard(v); ding(me);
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
      on = me; busy = false; awake();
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
      status && h('p', { role: 'status' }, status));
  } };
}
