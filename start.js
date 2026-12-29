/* The website's front door: the family link, then the passcode, once per phone. */
'use strict';
{
  const app = document.getElementById('app'), h = IGC.h;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private browsing */ } };
  const id = decodeURIComponent((location.hash.match(/#s=([^&]+)/) || [])[1] || '') || get('igc-script') || '';
  const url = IGC.scriptUrl(id);
  const gate = (...kids) => app.replaceChildren(h('main.gate', {}, h('img.logo', { src: 'logo.png', alt: '', width: 640, height: 498 }), h('h1', {}, 'Ix Games Council'), kids));

  const askLink = () => {
    const out = h('div', {}), field = h('input', { id: 'address', autocomplete: 'off', placeholder: 'https://script.google.com/macros/s/…' });
    gate(h('p', {}, 'Open the family link to get in. Whoever set this up can send it to you.'),
      h('details', {}, h('summary', {}, 'I’m setting it up'), h('form', { onsubmit: e => {
        e.preventDefault(); const s = IGC.scriptId(field.value);
        if (!s) return out.replaceChildren(h('p', { role: 'alert' }, 'That isn’t a web app address. It starts with https://script.google.com/macros/s/ and ends with /exec.'));
        const link = location.href.split('#')[0] + '#s=' + s;
        out.replaceChildren(h('p', {}, 'This is the family link. Send it to the family, and keep it off public pages.'), h('output', {}, link),
          h('button.main', { type: 'button', onclick: () => navigator.clipboard.writeText(link).then(() => { copied.textContent = 'Copied'; }, () => { copied.textContent = 'Press and hold the link to copy it'; }) }, 'Copy the link'),
          h('a', { href: link, onclick: () => setTimeout(() => location.reload(), 50) }, 'Open it here'));
        const copied = out.querySelector('button');
      } }, h('label', {}, 'Web app address from the script', field), h('button.main', {}, 'Make the family link'), out)));
  };

  const askPass = why => {
    const field = h('input', { id: 'pass', type: 'password', autocomplete: 'current-password', 'aria-label': 'Family passcode' });
    const bad = h('p', { role: 'alert' }, why || ''), go = h('button.main', {}, 'Come in');
    gate(h('p', {}, 'Type the family passcode. This phone will remember it.'), h('form', { onsubmit: async e => {
      e.preventDefault(); if (!field.value.trim()) return;
      go.disabled = true; go.textContent = 'Checking…'; bad.textContent = '';
      const key = await IGC.keyFor(field.value);
      try { await new IGC.ScriptBackend(url, key).sync([], 0, ''); put('igc-script', id); put('igc-key', key); open(key); }
      catch (x) {
        bad.textContent = { passcode: 'That isn’t the family passcode.', wait: 'Too many wrong tries. Wait ten minutes, then try again.', setup: 'The sheet isn’t set up yet. In the sheet, choose IGC, then Set up.' }[x.code] || 'Couldn’t reach the family sheet. Check the connection and try again.';
        go.disabled = false; go.textContent = 'Come in'; field.select();
      }
    } }, field, bad, go));
    field.focus();
  };

  const open = key => {
    const store = new IGC.Store('site', new IGC.ScriptBackend(url, key));
    IGC.ui = IGC.start({ store, root: app, more: {
      voice: IGC.voice,
      trouble: (code, n) => {
        if (code === 'passcode') { setTimeout(() => { put('igc-key', null); location.reload(); }, 0); return 'The passcode changed'; }
        return { wait: 'Paused for a few minutes', setup: 'The sheet needs setting up' }[code];
      },
      settings: h => h('button.link', { onclick: () => { put('igc-key', null); location.reload(); } }, 'Forget the passcode on this phone')
    } });
  };

  const key = get('igc-key');
  if (!url) askLink(); else if (key) open(key); else askPass();
  addEventListener('hashchange', () => location.reload());
}
