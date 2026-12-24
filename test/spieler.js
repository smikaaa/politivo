// Vergleicht Spielertypen: untätig, zufällig, KI-Niveau. Zeigt, ob gute Entscheidungen belohnt werden.
import * as E from '../src/engine.js'; import { REAL, ACTIONS, GROUP_KEYS, TOPIC_KEYS, CARDS } from '../src/data.js';
const rp = a => a[Math.floor(Math.random() * a.length)];
for (const typ of ['untaetig', 'zufall', 'ki']) for (const stufe of ['leicht', 'normal', 'schwer']) {
  const res = [], win = [], fin = [];
  for (let n = 0; n < 150; n++) {
    const S = E.createLobby({ laenge: 'normal', stufe, zahl: 7 }, 'X'); S.rng = n * 31337;
    S.players = [{ id: 'p1', name: 'A', choice: { kind: 'real', key: Object.keys(REAL)[n % 9] } }]; E.startGame(S); const m = S.parties[0];
    E.setProgramm(S, 'p1', { pos: m.pos, focus: m.focus, trait: 'basis' }); if (typ === 'ki') E.setBot(S, 'p1', true);
    let g = 0; while (S.phase !== 'ende' && g++ < 400) {
      if (S.phase === 'monat') {
        if (typ !== 'ki') { const acts = []; if (typ === 'zufall') for (let i = 0; i < 6; i++) { const a = rp(Object.keys(ACTIONS).filter(a => !['kurs', 'parteitag', 'austritt'].includes(a) && E.canDo(S, m, a))); const t = rp(TOPIC_KEYS); acts.push({ a, g: rp(GROUP_KEYS), t, l: m.pos[t], p: rp(S.parties.slice(1)).id, v: 'klein', m: S.gov && Object.keys(S.gov.min).find(k => S.gov.min[k] === 'p1') }); }
          E.setPlan(S, 'p1', { round: S.round, card: typ === 'zufall' ? Math.floor(Math.random() * 3) : null, acts, votes: typ === 'zufall' ? Object.fromEntries(S.bills.map(b => [b.id, E.TENDENZ(S, m, b) > 0 ? 'ja' : 'nein'])) : {} }); }
        const w = S.wahlNr; E.resolveMonth(S); if (!w && S.wahlNr) res.push(m.pct);
      } else if (S.phase === 'koalition') { if (E.formateur(S) === 'p1' && !S.koal.offer) E.koalPass(S, 'p1'); else if (S.koal.offer) E.koalAnswer(S, 'p1', E.koalScore(S, 'p1', S.koal.offer) > 0); }
    }
    if (S.phase !== 'ende') throw 'hängt ' + S.phase; fin.push(m.pct); win.push(E.ranking(S).findIndex(p => p.id === 'p1') + 1);
  }
  const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(typ.padEnd(9), stufe.padEnd(7), 'erste Wahl', avg(res), '% |', (100 * res.filter(x => x >= 5).length / res.length).toFixed(0).padStart(3), '% drin | letzte Wahl', avg(fin), '% | Endplatz', avg(win), '| Siege', win.filter(x => x === 1).length);
}
