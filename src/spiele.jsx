// Politivo – die vier Mini-Spiele. Alle Mitspieler bekommen durch denselben Startwert genau dasselbe Spiel.
import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CHALLENGE, PREISE, QUIZ } from './spass.js';
import { Ico, PIcon, cx } from './teile.jsx';
import { Urni } from './helfer.jsx';
import { sfx } from './ton.js';

const zufall = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function useSchleife(f, an) { const r = useRef(f); r.current = f; useEffect(() => { if (!an) return; let id, alt = performance.now(); const l = t => { const d = Math.min(60, t - alt); alt = t; r.current(d / 1000); id = requestAnimationFrame(l); }; id = requestAnimationFrame(l); return () => cancelAnimationFrame(id); }, [an]); }
const Balkenzeit = ({ v }) => <span class="mzeit"><i style={{ transform: `scaleX(${Math.max(0, v)})` }} /></span>;

const HASS = ['Buuuh!', 'Peinlich!', 'Rücktritt!', 'Lachhaft', 'Ohne mich', 'Pfui!', 'Loser', 'Gääähn', 'Skandal!', 'Blamage'], LIEB = ['Super!', 'Weiter so!', 'Liebe euch', 'Stark!', 'Danke!'];
function Sturm({ seed, ende }) { // Hass wegtippen, Herzen stehen lassen
  const plan = useRef(null); if (!plan.current) { const r = zufall(seed), L = []; let t = .3, i = 0, alt = [.5, .5]; while (t < 13) { let x, y; do { x = .02 + r() * .62; y = .02 + r() * .86; } while (Math.abs(x - alt[0]) < .2 && Math.abs(y - alt[1]) < .2); alt = [x, y]; const b = r() < .7; L.push({ i: i++, t, b, x, y, d: 1.55 - t * .045, w: b ? HASS[Math.floor(r() * HASS.length)] : LIEB[Math.floor(r() * LIEB.length)] }); t += .62 - t * .021; } plan.current = L; }
  const [z, setZ] = useState(0), weg = useRef({}), P = useRef({ gut: 0, mies: 0 }), aus = useRef(false), L = plan.current, D = 14;
  useSchleife(d => { setZ(x => { const n = x + d; if (n >= D && !aus.current) { aus.current = true; const h = L.filter(q => q.b).length; setTimeout(() => ende(Math.round(100 * Math.max(0, P.current.gut - 2 * P.current.mies) / h)), 0); } return n; }); }, true);
  const tipp = q => { if (weg.current[q.i]) return; weg.current[q.i] = q.b ? 'gut' : 'mies'; q.b ? (P.current.gut++, sfx.wechsel(P.current.gut % 8)) : (P.current.mies++, sfx.buhkurz()); };
  return <><Balkenzeit v={1 - z / D} /><div class="mfeld sturm">{L.filter(q => z >= q.t && z < q.t + q.d + (weg.current[q.i] ? .25 : 0)).map(q => <button type="button" key={q.i} class={cx('kom', q.b ? 'hass' : 'lieb', weg.current[q.i] && 'weg')} style={{ left: q.x * 100 + '%', top: q.y * 100 + '%', '--d': q.d + 's' }} onPointerDown={e => { e.preventDefault(); tipp(q); }}><Ico n={q.b ? 'shitstorm' : 'herz'} s={18} w={2.4} />{q.w}</button>)}</div><div class="mpunkte"><b>{P.current.gut}</b>{P.current.mies > 0 && <span class="schlecht">{P.current.mies} Fans verjagt</span>}</div></>;
}
function Rede({ seed, ende, ich }) { // Zeiger im Grünen stoppen, fünf Runden
  const R = useRef(null); if (!R.current) { const r = zufall(seed); R.current = Array.from({ length: 5 }, (_, i) => ({ m: .18 + r() * .64, b: .11 - i * .013, v: .75 + i * .2, s: r() })); }
  const [n, setN] = useState(0), [halt, setH] = useState(null), t = useRef(0), [, neu] = useState(0), pk = useRef([]), q = R.current[Math.min(n, 4)], x = (() => { const k = (t.current * q.v + q.s) % 2; return k < 1 ? k : 2 - k; })();
  useSchleife(d => { t.current += d; neu(y => y + 1); }, !halt);
  const stop = () => { if (halt) return; const a = Math.abs(x - q.m), p = a <= q.b * .4 ? 20 : a <= q.b ? 15 : a <= q.b * 2 ? 6 : 0; pk.current.push(p); setH({ p }); p >= 15 ? sfx.klatschen() : p ? sfx.tick() : sfx.buhkurz(); setTimeout(() => { if (n >= 4) ende(pk.current.reduce((a, b) => a + b, 0)); else { t.current = 0; setN(n + 1); setH(null); } }, 850); };
  return <><Balkenzeit v={1 - n / 5} /><div class="mfeld rede" onPointerDown={e => { e.preventDefault(); stop(); }}><div class={cx('redner', halt && (halt.p >= 15 ? 'jubel' : 'murks'))}><Ico n="talk" s={46} w={1.8} /><span class="pult"><PIcon p={ich} s={70} /></span><span class="menge">{Array.from({ length: 11 }, (_, i) => <i key={i} style={{ '--n': i }} />)}</span></div><p>{halt ? halt.p === 20 ? 'Perfekt!' : halt.p >= 15 ? 'Applaus!' : halt.p ? 'Naja …' : 'Verhaspelt!' : 'Jetzt tippen!'}</p><div class="skala"><i class="zone2" style={{ left: (q.m - q.b * 2) * 100 + '%', width: q.b * 400 + '%' }} /><i class="zone" style={{ left: (q.m - q.b) * 100 + '%', width: q.b * 200 + '%' }} /><u style={{ left: x * 100 + '%' }} /></div></div><div class="mpunkte"><b>{pk.current.reduce((a, b) => a + b, 0)}</b></div></>;
}
function Regen({ seed, ende }) { // Geld fangen, Rechnungen ausweichen
  const L = useRef(null); if (!L.current) { const r = zufall(seed), A = []; let t = .2, i = 0; while (t < 13) { A.push({ i: i++, t, x: .07 + r() * .86, v: .42 + t * .021 + r() * .1, a: r() < .3 ? 'rechnung' : r() < .22 ? 'schein' : 'muenze' }); t += .5 - t * .017; } L.current = A; }
  const z = useRef(0), k = useRef(.5), da = useRef({}), P = useRef({ gut: 0, mies: 0 }), [, neu] = useState(0), aus = useRef(false), feld = useRef(), D = 15, wert = { muenze: 1, schein: 2 };
  useSchleife(d => { z.current += d; for (const q of L.current) { if (da.current[q.i]) continue; const y = (z.current - q.t) * q.v; if (y > .84 && y < .95 && Math.abs(q.x - k.current) < .125) { da.current[q.i] = 1; q.a === 'rechnung' ? (P.current.mies++, sfx.buhkurz()) : (P.current.gut += wert[q.a], sfx.geld()); } } if (z.current >= D && !aus.current) { aus.current = true; const g = L.current.reduce((a, q) => a + (wert[q.a] || 0), 0); ende(Math.round(100 * Math.max(0, P.current.gut - 2 * P.current.mies) / g)); } neu(x => x + 1); }, true);
  const zieh = e => { const b = feld.current.getBoundingClientRect(); k.current = Math.max(.1, Math.min(.9, (e.clientX - b.left) / b.width)); };
  return <><Balkenzeit v={1 - z.current / D} /><div class="mfeld regen" ref={feld} onPointerDown={zieh} onPointerMove={zieh}>{L.current.filter(q => z.current > q.t && !da.current[q.i] && (z.current - q.t) * q.v < 1.08).map(q => <span key={q.i} class={'ding ' + q.a} style={{ left: q.x * 100 + '%', top: (z.current - q.t) * q.v * 100 + '%' }}><Ico n={q.a} s={q.a === 'muenze' ? 22 : 26} w={2.2} /></span>)}<span class="korb" style={{ left: k.current * 100 + '%' }}><Urni s={76} /></span></div><div class="mpunkte"><b>{P.current.gut}</b>{P.current.mies > 0 && <span class="schlecht">{P.current.mies} Rechnungen</span>}</div></>;
}
function Quiz({ seed, ende }) {
  const F = useRef(null); if (!F.current) { const r = zufall(seed), a = [...QUIZ]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } F.current = a.slice(0, 8); }
  const [n, setN] = useState(0), [w, setW] = useState(null), z = useRef(0), [, neu] = useState(0), pk = useRef(0), D = 6.5, q = F.current[Math.min(n, 7)];
  const los = x => { if (w) return; const ok = x === q[1]; if (ok) pk.current += 7.5 + 5 * Math.max(0, 1 - z.current / D); ok ? sfx.wechsel(4) : sfx.buhkurz(); setW({ ok, x }); setTimeout(() => { if (n >= 7) ende(Math.round(pk.current)); else { z.current = 0; setN(n + 1); setW(null); } }, ok ? 550 : 1000); };
  useSchleife(d => { z.current += d; if (z.current >= D && !w) los(-1); neu(x => x + 1); }, !w);
  return <><Balkenzeit v={1 - z.current / D} /><div class="mfeld quiz"><span class="leise">{n + 1} von 8</span><h2 key={n}>{q[0]}</h2><div class="paar">{[[1, 'Stimmt'], [0, 'Quatsch']].map(([v, t]) => <button type="button" key={v} class={cx('knopf gross', w ? v === q[1] ? 'richtig' : v === w.x ? 'falsch' : 'grau' : 'grau')} onPointerDown={e => { e.preventDefault(); los(v); }}><Ico n={v ? 'ok' : 'zu'} s={30} w={2.6} />{t}</button>)}</div></div><div class="mpunkte"><b>{Math.round(pk.current)}</b></div></>;
}
const SPIEL = { sturm: Sturm, rede: Rede, regen: Regen, quiz: Quiz };

// Ablauf: Preis wählen, Countdown, spielen, Ergebnis
export function Challenge({ S, me, plan, set, zu }) {
  const C = S.challenge, [ph, setPh] = useState(plan.spiel?.punkte != null ? 'fertig' : 'start'), [preis, setPreis] = useState(plan.spiel?.preis || 'geld'), [ziel, setZiel] = useState(plan.spiel?.p || null), [n, setN] = useState(3), [pk, setPk] = useState(plan.spiel?.punkte ?? 0), R = S.parties.filter(p => p !== me), Spiel = SPIEL[C.k];
  useEffect(() => { if (ph !== 'zahl') return; if (n === 0) { setPh('los'); return; } sfx.tick(); const t = setTimeout(() => setN(n - 1), 650); return () => clearTimeout(t); }, [ph, n]);
  const los = () => { sfx.an(); set({ spiel: { punkte: 0, preis, p: ziel } }); setPh('zahl'); };
  const ende = p => { const x = Math.max(0, Math.min(100, p)); setPk(x); set({ spiel: { punkte: x, preis, p: ziel } }); setPh('fertig'); x >= 60 ? sfx.tusch() : sfx.sieg(); };
  return <div class="voll challenge" data-spiel={C.k} role="dialog" aria-label={CHALLENGE[C.k].name}>
    {ph === 'start' && <><header class="leiste"><div class="kt"><h1>Challenge</h1></div><button type="button" class="rund" aria-label="Später" onClick={zu}><Ico n="zu" s={17} w={2.6} /></button></header><div class="vollin mittig"><span class={'chico ' + C.k}><Ico n={'ch_' + C.k} s={58} w={1.8} /></span><h2>{CHALLENGE[C.k].name}</h2><p>{CHALLENGE[C.k].desc}</p><h3>Darum spielst du</h3><div class="preise">{Object.entries(PREISE).map(([k, x]) => <button type="button" key={k} class={cx('kachel', preis === k && 'an')} aria-pressed={preis === k} onClick={() => { sfx.tab(); setPreis(k); if (k === 'denkzettel' && !ziel) setZiel([...R].sort((a, b) => b.poll - a.poll)[0].id); }}><Ico n={'pr_' + k} s={26} /><b>{x.name}</b><small>{x.desc}</small></button>)}</div>{preis === 'denkzettel' && <div class="opfer">{R.map(p => <button type="button" key={p.id} class={cx(ziel === p.id && 'an')} aria-pressed={ziel === p.id} aria-label={p.short} onClick={() => { sfx.tipp(); setZiel(p.id); }}><PIcon p={p} s={44} /></button>)}</div>}</div><div class="vollfuss"><button type="button" class="knopf" onClick={los}>Los!</button></div></>}
    {ph === 'zahl' && <div class="zahl" key={n}>{n || 'Los!'}</div>}
    {ph === 'los' && <div class="mspiel"><Spiel seed={C.seed} ende={ende} ich={me} /></div>}
    {ph === 'fertig' && <><div class="vollin mittig"><Urni s={120} rede /><h1 class="punktzahl">{pk}</h1><p>{pk >= 80 ? 'Wow. Das wird schwer zu schlagen.' : pk >= 55 ? 'Starke Leistung!' : pk >= 30 ? 'Da geht noch was.' : 'Das üben wir nochmal.'}</p><p class="leise">Wer gewonnen hat, siehst du am Monatsende.</p></div><div class="vollfuss"><button type="button" class="knopf" onClick={zu}>Weiter</button></div></>}
  </div>;
}
