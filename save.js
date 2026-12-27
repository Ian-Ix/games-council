/* The website's way to the family's Google Sheet: the script attached to that sheet. */
'use strict';
IGC.keyFor = async pass => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('igc|' + pass.trim().toLowerCase()));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
};
/* The family link ends in #s=<script id>. What follows # is never sent to the web host. */
IGC.scriptUrl = id => /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(id) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? id : /^[\w-]{20,200}$/.test(id) ? `https://script.google.com/macros/s/${id}/exec` : null;
IGC.scriptId = text => (String(text).match(/\/macros\/(?:u\/\d+\/)?s\/([\w-]{20,200})/) || [])[1] || null;

IGC.ScriptBackend = class {
  constructor(url, key) { this.url = url; this.key = key; }
  async sync(rows, from, last) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
    let got;
    try {
      // text/plain keeps this a "simple" request: Google's script host can't answer a preflight.
      // omit: a phone signed in to several Google accounts would otherwise be sent to an error page.
      const r = await fetch(this.url, { method: 'POST', credentials: 'omit', redirect: 'follow', signal: stop.signal,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: this.key, from, last, rows }) });
      got = await r.json();
    } catch (e) { throw { code: 'offline' }; } finally { clearTimeout(t); }
    if (!got.ok) throw { code: got.error === 'failed' ? 'offline' : got.error, message: got.message };
    return got;
  }
};
