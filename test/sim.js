// Spielt viele Partien nur mit KI durch und prüft Regeln und Balance. Aufruf: node test/sim.js [Partien] [Parteien]
import * as E from '../src/engine.js'; import { REAL, SITZE, TAKTIK, ABT, AUFTRAG, TOPIC_KEYS, GROUP_KEYS, CARDS } from '../src/data.js'; import { LAND_KEYS } from '../src/karte.js';
const N = +process.argv[2] || 200, Z = +process.argv[3] || 0, rp = a => a[Math.floor(Math.random() * a.length)], avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
export function partie(n, typ = 'ki', set = {}) {
  const S = E.createLobby({ laenge: ['kurz', 'normal', 'lang'][n % 3], zahl: Z || 5 + n % 4, start: 'klein', ...set }, 'X'), k = Object.keys(REAL); S.rng = n * 7919 + 3;
  S.players = [{ id: 'p1', name: 'A', choice: { kind: 'real', key: k[n % k.length] } }]; E.startGame(S); const me = S.parties[0];
  E.setProgramm(S, 'p1', { pos: me.pos, focus: me.focus, trait: ['basis', 'medien', 'finanz', 'serioes', 'daten'][n % 5], heimat: LAND_KEYS[n % 16] }); if (typ === 'ki') E.setBot(S, 'p1', true);
  const st = { erste: null, neu: 0, mv: 0, minder: 0, wahlen: 0, br: 0, wechsel: 0, kaempfe: 0, angriffe: {}, akten: 0, missionen: 0, z: [], heim: null, geld: [], unity: [], trust: [], swing: [] };
  let g = 0, w = 0; if (typ === 'ki') E.resolveMonth(S), g++;
  while (S.phase !== 'ende' && g++ < 260) {
    if (S.phase === 'monat') {
      if (typ === 'zufall') { const pl = { round: S.round, card: me.card === 'duell' ? [0, 1, 2] : 0, votes: Object.fromEntries(S.bills.map(b => [b.id, E.TENDENZ(S, me, b) > 0 ? 'ja' : 'nein'])), teams: [], karten: [] }; for (let i = 0; i < 6; i++) pl.teams.push({ o: rp(['wk', 'wk', 'buero', 'stoer', 'akte', 'demo', 'innen']), s: rp(LAND_KEYS), p: rp(S.parties.slice(1)).id }); for (const h of me.hand) pl.karten.push({ i: h.i, p: rp(S.parties.slice(1)).id, s: rp(LAND_KEYS), g: rp(GROUP_KEYS), t: rp(TOPIC_KEYS) }); E.setPlan(S, 'p1', pl); }
      if (typ === 'nix') E.setPlan(S, 'p1', { round: S.round });
      if (typ === 'klug') { // Hochburg-Strategie: kleines Heimatland, dann Nachbarn, Basis und Finanzen ausbauen
        const L = [...LAND_KEYS].map(l => { const s = S.states[l], top = Math.max(...S.parties.slice(1).map(q => s.sup[q.id])); return { l, v: (s.lt <= 3 ? 2 : .7) * (top - s.sup.p1 < 12 ? 2 : .5) * (me.buero[l] ? 1.5 : 1) * (s.holder === 'p1' && s.lt > 3 ? .3 : 1) }; }).sort((a, b) => b.v - a.v);
        const bau = S.restMonate > 3 ? ['basis', 'finanzen', 'basis', 'medien'].find(a => me.abt[a] < 2 && E.abtKosten(me, a) <= me.money - 20) : null, hk = me.hand.map(h => ({ h, v: { extra: 9, crowd: 9, blitz: 8, konzert: 8, bus: 7, viral: 8, prime: 7, dementi: 6, gegen: 6, endspurt: 7, partei: me.unity < 50 ? 9 : 1, gross: 4, shitstorm: 5, leak: 5, nachschub: 6 }[h.k] || 2 })).sort((a, b) => b.v - a.v);
        const T = []; const n = E.teamsOf(S, me, { karten: hk.slice(0, 2).map(x => ({ i: x.h.i })) }); for (let i = 0; i < n; i++) T.push({ o: 'wk', s: L[i < 3 ? 0 : 1].l, voll: true }); for (let i = 0; i < n; i++) T.push({ o: 'wk', s: L[0].l });
        E.setPlan(S, 'p1', { round: S.round, bau, card: me.card === 'duell' ? [1, 1, 0] : 0, votes: Object.fromEntries(S.bills.map(b => [b.id, E.TENDENZ(S, me, b) > 0 ? 'ja' : 'nein'])), karten: hk.map(x => ({ i: x.h.i, s: L[0].l, p: E.rivale(S, me).id, g: 'rente', t: me.focus[0] })), teams: T }); }
      if (!E.allReady(S)) throw 'nicht bereit'; const v = me.poll; E.resolveMonth(S); st.swing.push(Math.abs(me.poll - v)); st.z.push(E.zufrieden(S)); st.geld.push(me.money); st.unity.push(me.unity); st.trust.push(me.trust);
      for (const x of S.show) { if (x.k === 'neuwahl') st.neu++; if (x.k === 'wechsel') st.wechsel++; if (x.k === 'kampf') st.kaempfe++; if (x.k === 'angriff') st.angriffe[x.erg] = (st.angriffe[x.erg] || 0) + 1; if (x.k === 'akte') st.akten++; if (x.k === 'mission') st.missionen++; }
      for (const v of S.votes) if (v.br != null && v.br < 35 && v.sum.ja > v.sum.nein) st.br++; if (S.news.some(x => /gestürzt/.test(x.text))) st.mv++;
    } else if (S.phase === 'koalition') { if (typ === 'ki') throw 'Koalition hängt'; if (S.koal.offer) E.koalAnswer(S, 'p1', E.koalScore(S, 'p1', S.koal.offer) > 0); else { const f = S.parties.filter(p => p.seats && p !== me).sort((a, b) => E.affinity(S, b, me) - E.affinity(S, a, me)); let s = me.seats, pa = []; for (const q of f) if (s < E.MEHRHEIT) { pa.push(q.id); s += q.seats; } const i = S.koal.tries; E.koalOffer(S, 'p1', { partner: pa, min: E.autoMin(S, 'p1', pa), topics: Object.fromEntries(pa.map(id => [id, E.party(S, id).focus.slice(0, 2)])) }); if (S.koal?.tries === i && !S.koal.offer) E.koalPass(S, 'p1'); } }
    if (S.wahlNr > w) { w = S.wahlNr; st.wahlen++; if (S.election.res.reduce((a, r) => a + r.seats, 0) !== SITZE) throw 'Sitze'; if (w === 1) { st.erste = me.pct; st.heim = E.laenderVon(S, 'p1').length; } if (S.gov?.minderheit) st.minder++; }
    for (const p of S.parties) { for (const k of ['money', 'aw', 'trust', 'unity', 'poll', 'points', 'members']) if (!Number.isFinite(p[k])) throw k + ' NaN'; if (p.hand.length > 7) throw 'Hand'; for (const l of LAND_KEYS) if (!(p.praes[l] >= 0 && p.praes[l] <= 10)) throw 'Präsenz ' + p.praes[l]; }
  }
  if (S.phase !== 'ende') throw 'kein Ende ' + S.phase; JSON.stringify(S); return { S, st, me, platz: E.ranking(S).indexOf(me) + 1 };
}
if (process.argv[1].endsWith('sim.js')) {
  const by = {}, T = {}; let t0 = Date.now();
  for (let n = 0; n < N; n++) { const { S, st } = partie(n); for (const k in st) if (typeof st[k] === 'number') (T[k] ??= []).push(st[k]); for (const k in st.angriffe) (T['angriff_' + k] ??= []).push(st.angriffe[k]); (T.zufr ??= []).push(avg(st.z)); { const a = [...st.swing].sort((x, y) => x - y); (T.schwankung ??= []).push(avg(a)); (T.schwankung90 ??= []).push(a[Math.floor(a.length * .9)]); } (T.monate ??= []).push(S.round); (T.groesse ??= []).push(JSON.stringify(S).length);
    for (const p of S.parties) if (!p.human) { const b = by[p.key] ??= { n: 0, pct: 0, sieg: 0, kanzler: 0 }; b.n++; b.pct += p.pct; b.kanzler += p.stats.kanzler / S.round; if (E.ranking(S)[0] === p) b.sieg++; (T.ki_geld ??= []).push(p.money); (T.ki_trust ??= []).push(p.trust); (T.ki_unity ??= []).push(p.unity); (T.ki_ausbau ??= []).push(Object.values(p.abt).reduce((a, x) => a + x, 0)); } }
  console.log(Object.fromEntries(Object.entries(T).map(([k, a]) => [k, +(avg(a)).toFixed(2)])), Date.now() - t0 + ' ms');
  console.table(Object.fromEntries(Object.entries(by).map(([k, b]) => [k, { n: b.n, pct: (b.pct / b.n).toFixed(1), sieg: (100 * b.sieg / b.n).toFixed(0) + '%', kanzler: (100 * b.kanzler / b.n).toFixed(0) + '%' }])));
}
