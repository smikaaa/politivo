// Spielt viele Partien nur mit KI (und einem einfachen „Menschen“) durch und prüft Regeln und Balance.
import * as E from '../src/engine.js'; import { REAL, FIKTIV, SITZE, GROUP_KEYS, ACTIONS, TOPIC_KEYS } from '../src/data.js';
const N = +process.argv[2] || 200, stats = { drin: 0, first: 0, kanz: 0, neuw: 0, mv: 0, rounds: [], minder: 0, wahlen: 0, sieg: 0 }, byKey = {}, erste = [], z = [], byL = {};
for (let n = 0; n < N; n++) {
  const pool = n % 2 ? 'real' : 'fiktiv', keys = Object.keys(pool === 'real' ? REAL : FIKTIV);
  const S = E.createLobby({ pool, laenge: ['kurz', 'normal', 'lang'][n % 3], zahl: +process.argv[3] || 5 + n % 4, start: n % 5 === 0 ? 'gleich' : 'klein' }, 'X'); S.rng = n * 7919;
  S.players = [{ id: 'p1', name: 'A', choice: { kind: pool, key: keys[n % keys.length] } }];
  E.startGame(S); const me = S.parties[0]; E.setProgramm(S, 'p1', { pos: me.pos, focus: me.focus, trait: ['basis', 'medien', 'finanz', 'serioes', 'daten'][n % 5] });
  E.setBot(S, 'p1', true); me.human = true;
  if (S.settings.start==='klein') (stats.st ??= []).push(S.parties[0].poll); let guard = 0, w = 0;
  while (S.phase !== 'ende' && guard++ < 200) {
    if (S.phase === 'monat') { if (!E.allReady(S)) throw 'nicht bereit'; E.resolveMonth(S); z.push(E.zufrieden(S)); if (S.news.some(x => /Neuwahl in/.test(x.text))) stats.neuw++; if (S.news.some(x => /Regierung gestürzt/.test(x.text))) stats.mv++; }
    else if (S.phase === 'koalition') throw 'Koalition hängt ' + JSON.stringify(S.koal);
    if (S.wahlNr > w) { w = S.wahlNr; stats.wahlen++; const sum = S.election.res.reduce((a, r) => a + r.seats, 0); if (sum !== SITZE) throw 'Sitze ' + sum; if (w === 1 && S.settings.start === 'klein') (erste.push(S.parties[0].pct), (byL[S.settings.laenge] ??= []).push(S.parties[0].pct)); if (S.gov?.minderheit) stats.minder++; const p = S.parties[0]; if (p.seats) stats.drin++; if (S.election.res[0].id === 'p1') stats.first++; if (S.gov?.kanzler === 'p1') stats.kanz++; }
    for (const p of S.parties) for (const k of ['money', 'aw', 'trust', 'unity', 'poll', 'points']) if (!Number.isFinite(p[k])) throw k + ' NaN';
    const tot = S.parties.reduce((a, p) => a + p.poll, 0); if (tot > 100.5 || tot < 60) throw 'Umfrage ' + tot;
  }
  if (S.phase !== 'ende') throw 'kein Ende';
  JSON.parse(JSON.stringify(S)); stats.size = JSON.stringify(S).length;
  stats.rounds.push(S.round); if (E.ranking(S)[0].id === 'p1') stats.sieg++;
  if (pool === 'real') for (const p of S.parties) if (!p.human) { const b = byKey[p.key] ??= { n: 0, pct: 0, win: 0, kz: 0 }; b.n++; b.kz += p.stats.kanzler / S.round; b.pct += p.pct; if (E.ranking(S)[0] === p) b.win++; }
}
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
stats.st = (avg(stats.st)).toFixed(1); console.log({ ...stats, rounds: avg(stats.rounds), erste: { avg: avg(erste).toFixed(1), ueber5: (100 * erste.filter(x => x >= 5).length / erste.length).toFixed(0) + '%', max: Math.max(...erste) }, zufr: avg(z).toFixed(1), zmin: Math.min(...z).toFixed(0), zmax: Math.max(...z).toFixed(0) });
console.table(Object.fromEntries(Object.entries(byKey).map(([k, b]) => [k, { n: b.n, wr: (100*b.win/b.n).toFixed(0)+'%', kz: (100*b.kz/b.n).toFixed(0)+'%', pct: (b.pct / b.n).toFixed(1), win: b.win }])));

console.log(Object.fromEntries(Object.entries(byL).map(([k,a])=>[k,avg(a).toFixed(1)+' / '+(100*a.filter(x=>x>=5).length/a.length).toFixed(0)+'%'])));
