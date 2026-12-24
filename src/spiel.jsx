// Politivo – Auswertung, Bericht, Wahlabend, Koalition, Ende
import { h, Fragment } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK, INDICATORS, IND_KEYS as IK, TAKTIK, AMT } from './data.js';
import { LAENDER, LAND_KEYS as LK, EW_SUMME } from './karte.js';
import { ARTEN, WETTER, CHALLENGE, PREISE, SZENEN } from './spass.js';
import { Ico, PIcon, Zeile, Wirkung, Balken, Plenum, Karte, Zahl, sitzTeile, Blatt, Mini, hell, komma, vz, cx } from './teile.jsx';
import { ichBin, naehe, P, wer, Stufen, missionText, DICO, VoteErg } from './gemeinsam.jsx';
import { Kopf as TKopf, UrniSagt, urniMeint } from './kopf.jsx';
import { Plakat, Sterne } from './plakat.jsx';
import { EMOS, laden, sichern } from './host.js';
import { sfx } from './ton.js';

// ---------- Auswertung: Schritt für Schritt auf der Karte ----------
function schritte(S, ich) {
  const n = {}, T = [], hoch = (k, max) => (n[k] = (n[k] || 0) + 1) <= max;
  for (const x of S.show) {
    const wir = x.von === ich || x.ziel === ich || x.p === ich || x.neu === ich || x.alt === ich || x.an === ich || x.E?.some(e => e[0] === ich), mensch = [x.von, x.ziel, x.p].some(id => id && id !== ich && ichBin(P(S, id) || {}));
    if (x.k === 'kampf' && !wir || x.k === 'stoer' && !wir || x.k === 'demo' && !wir && !hoch('demo', 1) || x.k === 'mission' && !wir) continue;
    if (x.k === 'kampagne' && !wir && !(mensch || (x.stern === 1 || x.stern === 5) && hoch('kamp', 1))) continue;
    if (x.k === 'pech' && !(wir && hoch('pechwir', 1)) && !hoch('pech', wir ? 0 : 1)) continue;
    if (x.k === 'angriff' && !wir && !mensch && !hoch('angriff', 1) || x.k === 'verrat' && !wir && !mensch && !hoch('verrat', 1)) continue;
    if (x.k === 'wechsel' && !wir && !hoch('wechsel', 3) || x.k === 'lt' && !wir && !hoch('lt', 1)) continue;
    T.push({ ...x, wir });
  }
  return T;
}
export function Auswertung({ S, ich, ab, zu }) {
  const T = useMemo(() => schritte(S, ich), [S.repRound]), [i, setI] = useState(-1), x = T[i], me = P(S, ich), [farben, setF] = useState(() => Object.fromEntries(LK.map(l => { const w = S.show.find(y => y.k === 'wechsel' && y.s === l); return [l, hell(P(S, w ? w.von : E.fuehrt(S, l)).color)]; })));
  const weiter = () => i + 1 < T.length ? setI(i + 1) : zu();
  useEffect(() => { // Ton und Tempo je Schritt
    if (i < 0) { const t = setTimeout(weiter, 650); return () => clearTimeout(t); } if (!x) return zu();
    const gut = x.von === ich || x.neu === ich || x.an === ich;
    if (x.k === 'kampf') { sfx.kampf(); setTimeout(() => x.E[0][0] === ich ? sfx.sieg() : sfx.verlust(), 620); } else if (x.k === 'angriff') x.erg === 'ok' ? (x.karte === 'torte' ? sfx.platsch() : sfx.treffer()) : x.erg === 'zurueck' ? sfx.falle() : sfx.abwehr(); else if (x.k === 'kampagne') { sfx.trommel(.5); setTimeout(() => x.stern >= 4 ? sfx.klatschen() : x.stern === 1 ? sfx.buh() : sfx.sieg(), 1300); } else if (x.k === 'challenge') { sfx.trommel(.8); setTimeout(() => x.erg[0][0] === ich ? sfx.tusch() : sfx.sieg(), 900); } else if (x.k === 'verrat') sfx.akte(); else if (x.k === 'pech') sfx.buhkurz(); else if (x.k === 'stoer') x.ok ? sfx.treffer() : sfx.abwehr(); else if (x.k === 'akte') sfx.akte(); else if (x.k === 'lt') { sfx.trommel(.8); setTimeout(() => gut ? sfx.tusch() : x.alt === ich ? sfx.buh() : sfx.sieg(), 850); } else if (x.k === 'wechsel') { sfx.wechsel(); setF(f => ({ ...f, [x.s]: hell(P(S, x.an).color) })); } else if (x.k === 'gesetz') sfx.hammer(); else if (x.k === 'mission') sfx.mission(); else if (x.k === 'neuwahl') sfx.eil(); else if (x.k === 'duell') x.L[0].p === ich ? sfx.tusch() : sfx.sieg(); else sfx.eil();
    const t = setTimeout(weiter, x.k === 'wechsel' ? 950 : x.k === 'challenge' ? 4200 : x.k === 'kampagne' ? 3600 : urniMeint(x, ich, 0) ? 3400 : x.k === 'lt' || x.k === 'duell' || x.k === 'verrat' ? 3000 : x.k === 'akte' || x.k === 'neuwahl' ? 2600 : x.k === 'gesetz' ? 2400 : x.wir ? 2100 : 1600); return () => clearTimeout(t);
  }, [i]);
  if (!T.length) return null;
  const sagt = x && urniMeint(x, ich, S.repRound + i), gross = x && ['kampagne', 'challenge', 'verrat', 'angriff', 'akte', 'duell', 'gesetz', 'mission', 'neuwahl', 'news', 'demo'].includes(x.k), mehr = S.players?.filter(p => p.on).length > 1;
  return <div class={cx('voll auswertung', gross && 'gross')} onClick={weiter}><header class="leiste"><div class="kt"><h1>{S.repMonat.split(' ')[0]}</h1></div><button type="button" class="textknopf" onClick={e => { e.stopPropagation(); zu(); }}>Überspringen</button></header><div class="feld"><Karte farbe={l => [farben[l], x?.s && x.s !== l ? .3 : .75]} an={x?.s} puls={l => x?.s === l} /></div><div class="schritt" key={i}>{x && <Schritt S={S} x={x} ich={ich} />}{sagt && <UrniSagt text={sagt} />}</div>{mehr && <div class="emos" onClick={e => e.stopPropagation()}>{EMOS.map(e => <button type="button" key={e} aria-label={e} onClick={() => ab({ t: 'emo', e })}><Ico n={'e_' + e} s={24} /></button>)}</div>}<div class="fort">{T.map((_, k) => <i key={k} class={k <= i ? 'da' : ''} />)}</div></div>;
}
function Schritt({ S, x, ich }) {
  const p = (id, torte) => <TKopf p={P(S, id)} s={84} torte={torte} />, Kopf = ({ t, c }) => <b class={cx('stitel', c)}>{t}</b>;
  if (x.k === 'kampf') { const m = x.E[0][1]; return <><Kopf t={`Kampf um ${LAENDER[x.s].name}`} /><div class="kampf">{x.E.slice(0, 4).map(([id, k, art], i) => <div key={id} class={cx(i === 0 && 'vorn')}><PIcon p={P(S, id)} s={40} /><Ico n={art === 'buero' ? 'buero' : 'a_' + art} s={20} /><span class="balken"><i style={{ '--z': k / m * 100 + '%', background: hell(P(S, id).color) }} /></span></div>)}</div><p class={x.E[0][0] === ich ? 'gut' : 'schlecht'}>{x.E[0][0] === ich ? 'Gewonnen!' : 'Verloren'}</p></>; }
  if (x.k === 'angriff') return <><div class={cx('schlag', x.erg)}>{p(x.von, x.erg === 'zurueck' && x.karte === 'torte')}<span class="ik riesig"><Ico n={x.karte} s={32} /></span>{p(x.ziel, x.erg === 'ok' && x.karte === 'torte')}</div><Kopf t={TAKTIK[x.karte].name} /><p class="namen">{wer(P(S, x.von))} gegen {wer(P(S, x.ziel))}</p><p class={x.erg === 'ok' ? (x.ziel === ich ? 'schlecht' : '') : x.von === ich ? 'schlecht' : 'gut'}>{x.erg === 'ok' ? 'Trifft' : x.erg === 'zurueck' ? 'Geht nach hinten los!' : 'Abgewehrt'}</p></>;
  if (x.k === 'stoer') return <><div class="schlag ok">{p(x.von)}<span class="ik riesig"><Ico n="a_gegen" s={32} /></span>{p(x.ziel)}</div><Kopf t={`Gegendemo in ${LAENDER[x.s].name}`} /><p>{wer(P(S, x.von))} bremst {wer(P(S, x.ziel))} aus</p></>;
  if (x.k === 'akte') return <><div class="schlag ok">{p(x.von)}<span class="ik riesig rot"><Ico n="bombe" s={32} /></span>{p(x.ziel)}</div><Kopf t={`Enthüllung über ${P(S, x.ziel).short}`} c="schlecht" /><Stufen n={4} v={x.n} /></>;
  if (x.k === 'lt') { const m = x.res[0].v; return <><Kopf t={`Wahl in ${LAENDER[x.s].name}`} /><div class="kampf">{x.res.map((r, i) => <div key={r.id} class={cx(i === 0 && 'vorn')}><PIcon p={P(S, r.id)} s={34} /><span class="balken"><i style={{ '--z': r.v / m * 100 + '%', background: hell(P(S, r.id).color) }} /></span><b>{komma(r.v)}</b></div>)}</div><p class={x.neu === ich ? 'gut' : x.alt === ich ? 'schlecht' : ''}>{x.neu === ich ? (x.alt === ich ? 'Verteidigt!' : 'Erobert!') : x.alt === ich ? 'Verloren!' : x.alt === x.neu ? 'Bleibt' : 'Machtwechsel'}</p></>; }
  if (x.k === 'kampagne') return <><Plakat p={P(S, x.p)} K={x.K} klasse="zeig" /><Sterne n={x.stern} s={30} /><Kopf t={x.p === ich ? ['', 'Totalausfall!', 'Lahm', 'Ganz okay', 'Das sitzt!', 'Volltreffer!'][x.stern] : `${wer(P(S, x.p))}: ${x.stern === 1 ? 'voll blamiert' : x.stern === 5 ? 'Volltreffer' : 'neue Kampagne'}`} c={x.stern >= 4 ? 'gut' : x.stern === 1 ? 'schlecht' : ''} />{x.p === ich && <div class="treff">{[['volk', TOPICS[x.K.t].name, x.th], ['k_' + x.K.k, 'Kanal', x.kn], ['t_' + x.K.ton, 'Ton', x.tn]].map(([i, t, v]) => <span key={t} class={['mies', 'okay', 'top'][v]}><Ico n={i === 'volk' ? x.K.t : i} s={20} />{t}</span>)}</div>}</>;
  if (x.k === 'challenge') { const n = x.erg.findIndex(e => e[0] === ich); return <><Kopf t={CHALLENGE[x.c].name} /><div class="podest chp">{x.erg.slice(0, 3).map(([id, pk, pr, op], i) => <div key={id} class={'p' + (i + 1)}><TKopf p={P(S, id)} s={i ? 66 : 92} /><b>{wer(P(S, id))}</b><i>{pk}</i></div>)}</div>{(() => { const [id, , pr, op] = x.erg[0]; return <p>{pr === 'denkzettel' ? `Denkzettel für ${wer(P(S, op))}!` : `Preis: ${PREISE[pr].name}`}</p>; })()}<p class={n === 0 ? 'gut' : 'leise'}>{n === 0 ? 'Du hast gewonnen!' : n > 0 ? `Du bist Platz ${n + 1} mit ${x.erg[n][1]} Punkten` : 'Du hast nicht mitgemacht'}</p></>; }
  if (x.k === 'verrat') return <><div class="schlag ok">{p(x.von)}<span class="ik riesig rot"><Ico n="verrat" s={34} /></span>{p(x.ziel)}</div><Kopf t="Verrat!" c="schlecht" /><p>{wer(P(S, x.von))} {x.s ? `macht doch Wahlkampf in ${LAENDER[x.s].name}` : x.stimme ? 'bricht sein Stimmversprechen' : `bricht den Frieden mit ${wer(P(S, x.ziel))}`}</p></>;
  if (x.k === 'pech') return <><div class="schlag">{p(x.p)}<span class="ik riesig wettert"><Ico n={'w_' + x.w} s={34} /></span></div><Kopf t={`Kundgebung im ${WETTER[x.w]}`} c={x.p === ich ? 'schlecht' : ''} /><p>{x.ueber ? 'Der Wetterbericht lag daneben. ' : ''}In {LAENDER[x.s].name} kam fast keiner.</p></>;
  if (x.k === 'wechsel') return <><div class="schlag dreh">{p(x.von)}<Ico n="weiter" s={30} />{p(x.an)}</div><Kopf t={LAENDER[x.s].name} c={x.an === ich ? 'gut' : x.von === ich ? 'schlecht' : ''} /></>;
  if (x.k === 'gesetz') { const v = S.votes.find(v => v.id === x.b); return v ? <VoteErg S={S} v={v} /> : null; }
  if (x.k === 'duell') return <><Kopf t="TV-Duell" /><div class="podest">{x.L.slice(0, 3).map((d, i) => <div key={d.p} class={'p' + (i + 1)}><TKopf p={P(S, d.p)} s={i ? 60 : 84} /><span>{d.w.map((w, k) => <Ico key={k} n={DICO[w]} s={16} />)}</span></div>)}</div>{(() => { const n = x.L.findIndex(d => d.p === ich); return <p class={n === 0 ? 'gut' : ''}>{n === 0 ? 'Ihr gewinnt den Abend!' : `Platz ${n + 1} für euch`}</p>; })()}</>;
  if (x.k === 'mission') return <><span class="ik riesig fokus"><Ico n="mission" s={34} /></span><Kopf t="Mission erfüllt!" c="gut" /><p>{missionText(S, x.m)}</p></>;
  if (x.k === 'neuwahl') return <><span class="ik riesig rot"><Ico n="wahl" s={34} /></span><Kopf t="Die Regierung stürzt!" /><p>Neuwahl in {x.v} {x.v === 1 ? 'Monat' : 'Monaten'}</p></>;
  if (x.k === 'demo') return <>{p(x.p)}<Kopf t="Neuwahl-Demo" /></>;
  return <>{x.p && p(x.p)}<Kopf t={x.text} /></>;
}

// ---------- Bericht ----------
export function Bericht({ S, ich, zu }) {
  const me = P(S, ich), R = S.reports[ich] || [], h1 = S.history.at(-1), h0 = S.history.at(-2), v = h1.p[ich], d = v - (h0?.p[ich] ?? v), gov = E.isGov(S, ich), [alle, setAlle] = useState(false), rein = (S.strom || []).filter(x => x[1] === ich && x[2] >= .1).sort((a, b) => b[2] - a[2]).slice(0, 3), raus = (S.strom || []).filter(x => x[0] === ich && x[2] >= .1).sort((a, b) => b[2] - a[2]).slice(0, 3), L = alle ? R : R.slice(0, 6), pl = E.ranking(S).indexOf(me) + 1;
  useEffect(() => { d > .3 ? sfx.sieg() : d < -.3 ? sfx.verlust() : sfx.tab(); }, []);
  return <div class="voll bericht"><div class="vollin"><h1>{S.repMonat.split(' ')[0]}</h1><div class="karte hz gr"><b><Zahl v={v} /><small>%</small></b><span class={Math.abs(d) < .05 ? 'leise' : d > 0 ? 'gut' : 'schlecht'}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</span><em><Wirkung d={{ money: me.income, points: me.gain }} /></em></div>
    {(rein.length > 0 || raus.length > 0) && <div class="karte strom">{rein.length > 0 && <div><small>geholt von</small>{rein.map(([a, , n]) => <span key={a} class="gut"><PIcon p={P(S, a)} s={32} />{vz(n, 1)}</span>)}</div>}{raus.length > 0 && <div><small>verloren an</small>{raus.map(([, a, n]) => <span key={a} class="schlecht"><PIcon p={P(S, a)} s={32} />{vz(-n, 1)}</span>)}</div>}</div>}
    <div class="karte"><Zeile links={<span class="ik"><Ico n="points" /></span>} titel={`Platz ${pl}`} rechts={<span class="wertr">{me.points} Einfluss</span>} /></div>
    {L.length > 0 && <div class="karte liste">{L.map((r, i) => <Zeile key={i} links={<span class="ik"><Ico n={r.ico} /></span>} titel={r.title} text={<Wirkung d={r.d} gov={gov} />} />)}{R.length > L.length && <button type="button" class="textknopf" onClick={() => setAlle(true)}>Alle {R.length} zeigen</button>}</div>}
  </div><div class="vollfuss"><button type="button" class="knopf" onClick={zu}>Weiter</button></div></div>;
}

// ---------- Wahlabend: Hochrechnung Land für Land ----------
export function Wahlabend({ S, ich, zu }) {
  const W = S.election, ord = useMemo(() => [...LK].sort((a, b) => Math.sin(W.nr * 7 + LAENDER[a].x * LAENDER[a].y) - Math.sin(W.nr * 7 + LAENDER[b].x * LAENDER[b].y)), [W.nr]), [n, setN] = useState(0), st = n > LK.length, me = W.res.find(r => r.id === ich);
  useEffect(() => { if (n === 0) { sfx.trommel(1.2); } else if (n <= LK.length) sfx.punkt(n - 1); if (n === LK.length) sfx.trommel(1); if (n === LK.length + 1) me === W.res[0] ? sfx.tusch() : me.seats ? sfx.sieg() : sfx.buh(); if (n > LK.length) return; const t = setTimeout(() => setN(n + 1), n === 0 ? 1300 : n === LK.length ? 1200 : 420); return () => clearTimeout(t); }, [n]);
  const da = ord.slice(0, n), sw = da.reduce((a, l) => a + LAENDER[l].ew, 0), H = S.parties.map(p => ({ id: p.id, v: st ? W.res.find(r => r.id === p.id).pct : sw ? da.reduce((a, l) => a + W.laender[l][p.id] * LAENDER[l].ew, 0) / sw : 0 })).sort((a, b) => b.v - a.v), max = Math.max(25, H[0].v * 1.06);
  const teile = useMemo(() => sitzTeile({ parties: W.res.map(r => ({ ...P(S, r.id), seats: r.seats })) }), [W.nr]), sieger = l => Object.entries(W.laender[l]).sort((a, b) => b[1] - a[1])[0][0];
  return <div class="voll abend" onClick={() => n < LK.length && setN(LK.length)}><div class="vollin"><h1>{W.neuwahl ? 'Neuwahl' : 'Wahlabend'}</h1><p class="unter">{n === 0 ? '18:00 Uhr' : st ? 'Endergebnis' : `Hochrechnung, ${Math.round(100 * sw / EW_SUMME)} % ausgezählt`}</p>
    <div class="wahlreihe" style={{ '--h': 5 / max * 100 + '%', height: H.length * 40 + 'px' }}>{S.parties.map(p => { const i = H.findIndex(h => h.id === p.id), r = W.res.find(r => r.id === p.id); return <div key={p.id} class={cx(p.id === ich && 'ich', st && !r.seats && 'raus')} style={{ transform: `translateY(${i * 40}px)` }}><PIcon p={p} s={32} /><span class="wb"><i style={{ width: H[i].v / max * 100 + '%', background: hell(p.color) }} /></span><b>{n ? komma(H[i].v) : ''}</b></div>; })}</div>
    {!st ? <div class="feld klein"><Karte farbe={l => da.includes(l) ? [hell(P(S, sieger(l)).color), .8] : ['#2c2c2e', 1]} puls={l => da.at(-1) === l} /></div> : <div class="erg"><h2>{me.seats ? `${me.seats} Sitze` : 'Nicht im Bundestag'}</h2><p>{me.seats ? me === W.res[0] ? 'Stärkste Kraft!' : me.alt >= 5 ? 'Ihr bleibt drin.' : 'Ihr zieht ein!' : 'Unter 5 Prozent. Jetzt Druck machen.'}</p><Plenum teile={teile} anim /></div>}
  </div><div class="vollfuss"><button type="button" class="knopf" onClick={e => { e.stopPropagation(); st ? zu() : setN(LK.length + 1); }}>{st ? 'Weiter' : 'Ergebnis'}</button></div></div>;
}

// ---------- Koalition ----------
const KLog = ({ S, L }) => <div class="karte liste klog">{L.map((l, i) => { const P = id => <PIcon key={id} p={E.party(S, id)} s={30} />; return <div class="zeile" key={i}>{P(l.von)}<span class="zt"><b>{l.k === 'nein' ? 'Absage' : l.k === 'pass' ? 'Gibt auf' : l.k === 'auftrag' ? 'Ist dran' : l.k === 'minder' || l.minderheit ? 'Regiert ohne Mehrheit' : 'Einigung'}</b></span>{(l.k === 'nein' ? l.no : l.partner || []).map(P)}</div>; })}</div>;
export function Koalition({ S, ich, ab }) {
  const K = S.koal, f = E.party(S, E.formateur(S)), dran = f.id === ich, o = K.offer, gefragt = o?.partner.includes(ich) && !o.ans[ich];
  return <main class="inhalt">{dran && !o ? <Verhandeln S={S} me={f} ab={ab} key={K.tries} /> : gefragt ? <Angebot S={S} o={o} me={E.party(S, ich)} ab={ab} /> : <section class="karte leerzustand"><PIcon p={f} s={72} /><p>{o ? `Warten auf ${o.partner.filter(id => !o.ans[id]).map(id => E.party(S, id).player || E.party(S, id).short).join(', ')}` : 'Verhandlungen laufen …'}</p></section>}
    {K.log.length > 0 && <KLog S={S} L={[...K.log].reverse()} />}</main>;
}
function Angebot({ S, o, me, ab }) {
  const k = E.party(S, o.von), min = IK.filter(m => o.min[m] === me.id), tp = o.topics[me.id] || [];
  return <section class="karte angebot"><div class="regz"><PIcon p={k} s={64} />{o.partner.filter(i => i !== me.id).map(i => <PIcon key={i} p={E.party(S, i)} s={46} />)}</div><h3 class="mittig">Koalition mit {k.short}?</h3><div class="liste">{min.map(m => <Zeile key={m} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} text={AMT[m]} />)}{tp.map(t => <Zeile key={t} links={<span class="ik fokus"><Ico n={t} /></span>} titel={TOPICS[t].name} text="Nach eurem Programm" />)}</div><div class="paar"><button type="button" class="knopf grau" onClick={() => { sfx.ab(); ab({ t: 'antwort', ja: false }); }}>Ablehnen</button><button type="button" class="knopf" onClick={() => { sfx.an(); ab({ t: 'antwort', ja: true }); }}>Zustimmen</button></div></section>;
}
function Verhandeln({ S, me, ab }) {
  const K = S.koal, alt = K.last?.von === me.id ? K.last : null, [partner, setP] = useState(alt?.partner || []), [min, setM] = useState(alt?.min || {}), [topics, setT] = useState(alt?.topics || {}), [b, setB] = useState(null);
  const sitze = partner.reduce((a, id) => a + E.party(S, id).seats, me.seats), genug = sitze >= E.MEHRHEIT;
  const tog = id => { const n = partner.includes(id) ? partner.filter(x => x !== id) : [...partner, id]; sfx.an(); setP(n); setM(E.autoMin(S, me.id, n)); };
  const offer = { von: me.id, partner, min: Object.fromEntries(IK.map(m => [m, partner.includes(min[m]) ? min[m] : me.id])), topics };
  const dreh = m => { const L = [me.id, ...partner], i = L.indexOf(offer.min[m]); setM({ ...offer.min, [m]: L[(i + 1) % L.length] }); };
  const laune = id => { const s = E.koalScore(S, id, offer); return s > .12 ? ['gut', 'Eher ja'] : s > -.12 ? ['mittel', 'Unsicher'] : ['schlecht', 'Eher nein']; };
  return <><section class="karte mehrheit"><Plenum teile={sitzTeile(S, [me.id, ...partner])} /><div class="hz"><b>{sitze}</b><span class={genug ? 'gut' : 'leise'}>{genug ? 'Mehrheit' : `von ${E.MEHRHEIT}`}</span></div></section>
    <section class="karte liste">{S.parties.filter(p => p.seats && p.id !== me.id).sort((a, b) => E.affinity(S, b, me) - E.affinity(S, a, me)).map(p => { const an = partner.includes(p.id), [c, t] = ichBin(p) ? ['leise', p.player] : an ? laune(p.id) : ['leise', `Nähe ${naehe(E.dist(p, me))} %`]; return <Zeile key={p.id} wahl an={an} onClick={() => tog(p.id)} links={<PIcon p={p} s={42} />} titel={wer(p)} text={<span class={c}>{t}</span>} rechts={<span class="wertr">{p.seats}</span>} />; })}</section>
    {partner.length > 0 && <section class="karte liste"><Zeile pfeil onClick={() => setB('min')} links={<span class="ik"><Ico n="ressort" /></span>} titel="Ministerien" />{partner.map(id => <Zeile key={id} pfeil onClick={() => setB(id)} links={<PIcon p={E.party(S, id)} s={34} />} titel="Zugeständnisse" rechts={<span class="wertr">{(topics[id] || []).length || ''}</span>} />)}</section>}
    <section class="stapel"><button type="button" class="knopf" disabled={!genug} onClick={() => ab({ t: 'angebot', o: { partner, min: offer.min, topics } })}>{genug && !partner.length ? 'Allein regieren' : `Anfragen (${K.tries + 1}/3)`}</button>{K.tries > 0 && <button type="button" class="knopf grau" onClick={() => ab({ t: 'minder' })}>Ohne Mehrheit regieren</button>}<button type="button" class="textknopf" onClick={() => ab({ t: 'verzicht' })}>Auftrag abgeben</button></section>
    {b === 'min' && <Blatt titel="Ministerien" zu={() => setB(null)}><p>Tippen zum Weitergeben.</p><div class="karte liste">{IK.map(m => <Zeile key={m} onClick={() => dreh(m)} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} text={AMT[m]} rechts={<PIcon p={E.party(S, offer.min[m])} s={34} />} />)}</div></Blatt>}
    {b && b !== 'min' && partner.includes(b) && (() => { const p = E.party(S, b), T = topics[b] || [], [c, t] = laune(b); return <Blatt titel={`Zugeständnisse an ${p.short}`} zu={() => setB(null)}><p>Bis zu zwei Themen nach deren Programm. {!ichBin(p) && <b class={c}>{t}</b>}</p><div class="karte liste">{[...TK].sort((x, y) => Math.abs(p.pos[y] - me.pos[y]) - Math.abs(p.pos[x] - me.pos[x])).map(x => <Zeile key={x} wahl an={T.includes(x)} onClick={() => setT({ ...topics, [b]: T.includes(x) ? T.filter(y => y !== x) : [...T, x].slice(-2) })} links={<span class="ik"><Ico n={x} /></span>} titel={TOPICS[x].name} rechts={<Mini ich={me.pos[x]} ideal={p.pos[x]} />} />)}</div></Blatt>; })()}</>;
}
export function NeueRegierung({ S, ich, zu }) {
  useEffect(() => { E.isGov(S, ich) ? sfx.tusch() : sfx.hammer(); }, []); const g = S.gov, k = E.party(S, g.kanzler), drin = E.isGov(S, ich), me = E.party(S, ich), m = IK.filter(x => g.min[x] === ich);
  return <div class="voll regierung"><div class="vollin mittig"><Plenum teile={sitzTeile(S, E.govIds(S))} anim label="Sitze der neuen Regierung" /><div class="regz">{E.govIds(S).map(id => <PIcon key={id} p={E.party(S, id)} s={id === g.kanzler ? 72 : 50} />)}</div><h1>{k.id === ich ? 'Ihr regiert' : drin ? 'Ihr regiert mit' : 'Neue Regierung'}</h1><p>{k.id === ich ? 'Haltet das Land zufrieden.' : drin ? m.map(x => INDICATORS[x].min).join(', ') : me.seats ? 'Ihr seid Opposition. Erzwingt eine Neuwahl.' : 'Ihr seid draußen. Kämpft euch zurück.'}</p></div><div class="vollfuss"><button type="button" class="knopf" onClick={zu}>Los geht’s</button></div></div>;
}

// ---------- Ende ----------
const Sterne3 = ({ n }) => <span class="sterne">{[1, 2, 3].map(i => <i key={i} class={i <= n ? 'an' : ''} style={{ '--n': i }}><Ico n="stern" s={34} /></i>)}</span>;
export function Ende({ S, ich, host, solo, ab, raus }) {
  useEffect(() => { E.ranking(S)[0].id === ich ? sfx.tusch() : sfx.buh(); const z = S.settings.szenario; if (z) { const a = laden('politivo.sterne') || {}, n = Math.max(0, 3 - E.ranking(S).findIndex(p => p.id === ich)); if (n > (a[z] || 0)) sichern('politivo.sterne', { ...a, [z]: n }); } }, []); const R = E.ranking(S), pl = R.findIndex(p => p.id === ich) + 1, w = R[0];
  return <div class="voll ende"><div class="vollin"><div class="sieger"><TKopf p={w} s={128} />{SZENEN[S.settings.szenario] && <><b>{SZENEN[S.settings.szenario].name}</b><Sterne3 n={Math.max(0, 4 - pl)} /></>}<h1>{pl === 1 ? 'Gewonnen!' : `Sieg für ${w.human ? w.player : w.short}`}</h1><p>{pl === 1 ? `${w.points} Einfluss` : `Du bist Platz ${pl}`}</p></div><div class="karte liste">{R.map((p, i) => <Zeile key={p.id} klasse={p.id === ich && 'selbst'} links={<><span class="platz">{i + 1}</span><PIcon p={p} s={40} /></>} titel={p.human ? p.player : p.short} text={<Balken v={p.points / Math.max(1, w.points) * 100} farbe={hell(p.color)} />} rechts={<span class="wertr">{p.points}</span>} />)}</div></div>
    <div class="vollfuss zwei"><button type="button" class="knopf grau" onClick={raus}>Schluss</button>{(host || solo) && <button type="button" class="knopf" onClick={() => ab({ t: 'nochmal' })}>Nochmal</button>}</div></div>;
}
