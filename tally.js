/* Games scored over several rounds by the cards left in each hand, like May I.
   Works out the running totals. Nothing here draws or saves. */
'use strict';
{
  /* A card is its rank, then its suit if known, then ? when a photo wasn't clear: '7h', '10', 'Qs?'. A joker is X. */
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'X'];
  const CARD = /^(A|10|[2-9]|J|Q|K|X)([shdc])?(\?)?$/;
  const card = c => { const m = typeof c === 'string' && CARD.exec(c); return m ? { rank: m[1], suit: m[1] === 'X' ? '' : m[2] || '', unsure: !!m[3] } : null; };
  const text = c => c.rank + (c.rank === 'X' ? '' : c.suit || '') + (c.unsure ? '?' : '');
  const number = x => typeof x === 'number' && Number.isFinite(x);

  /* ---- Saved as rows of kind 'set': one for each round, and one for each player's hand in it, so that
     people on different phones can enter their own hands at the same time. Two phones that add the
     same round make the same row. ---- */
  const two = n => String(n).padStart(2, '0'), MOST = 99;
  const roundId = (gid, n) => 'round' + two(n) + gid, handId = (gid, n, side) => 'hand' + two(n) + 'abcdefghijklmnop'[side] + gid;

  /* What each card is worth: a finished game keeps the values it was finished with. */
  const worths = (g, type) => { const now = type.cards || {}, kept = g.cards || {}; return Object.fromEntries(RANKS.map(r => [r, number(kept[r]) ? kept[r] : number(now[r]) ? now[r] : null])); };
  const missing = (cards, worth) => [...new Set(cards.map(card).filter(c => c && worth[c.rank] == null).map(c => c.rank))];
  const sum = (cards, worth) => missing(cards, worth).length ? null : cards.map(card).reduce((t, c) => t + (c ? worth[c.rank] : 0), 0);

  /* One hand as saved, made safe. `score` is null while it isn't known. */
  const hand = (row, worth) => {
    const x = row && typeof row === 'object' ? row : {}, cards = (Array.isArray(x.cards) ? x.cards : []).filter(card).slice(0, 60), typed = number(x.typed) ? x.typed : null;
    const out = !cards.length && !!x.out, added = cards.length ? sum(cards, worth) : out ? 0 : null;
    return { cards, typed, out, note: typeof x.note === 'string' ? x.note : '', added, score: typed != null ? typed : added, any: typed != null || out || cards.length > 0, unsure: cards.some(c => card(c).unsure) };
  };
  const read = (st, gid) => {
    const g = st.game[gid], type = g && st.type[g.type]; if (!type || !type.tally) return null;
    const worth = worths(g, type), rounds = []; let last = 0;
    for (let n = 1; n <= MOST; n++) {
      const row = st.set[roundId(gid, n)]; if (!row) break;
      last = n; if (row.gone) continue;
      rounds.push({ n, hands: g.sides.map((s, i) => hand(st.set[handId(gid, n, i)], worth)) });
    }
    return { g, type, worth, rounds, next: last < MOST ? last + 1 : null, ...totals(rounds, g.sides.length) };
  };
  /* `totals`: everything known so far. `even`: totals after the rounds where every player has a score.
     `final`: null for a player who still misses a score in a round that others have. */
  const totals = (rounds, count) => {
    const used = rounds.filter(r => r.hands.some(x => x.any)), full = used.filter(r => r.hands.every(x => x.score != null)), sides = Array.from({ length: count }, (_, i) => i);
    const add = (list, i) => list.reduce((t, r) => t + (r.hands[i].score || 0), 0);
    return { used: used.length, full: full.length, totals: sides.map(i => add(used, i)), even: sides.map(i => add(full, i)),
      final: sides.map(i => used.length && used.every(r => r.hands[i].score != null) ? add(used, i) : null) };
  };
  const best = (list, low) => { const top = (low ? Math.min : Math.max)(...list); return list.map((x, i) => i).filter(i => list[i] === top); };

  /* Every final score that nobody typed is the sum of the rounds, on every phone alike. */
  const fill = st => Object.keys(st.game).forEach(gid => {
    if (!st.set[roundId(gid, 1)]) return;
    const r = read(st, gid); if (!r || !r.used) return;
    st.game[gid] = { ...r.g, sides: r.g.sides.map((x, i) => x.typed ? x : { ...x, score: r.final[i] }) };
  });
  IGC.tally = { RANKS, MOST, card, text, roundId, handId, worths, missing, sum, hand, read, best, fill };
}
