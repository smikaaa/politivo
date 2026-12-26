// Politivo – die Zentrale. Am Handy: eure Zahlen, die Karte, eine Sache, die gerade zählt, und zwei Knöpfe. Am PC liegt alles nebeneinander.
import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK } from './data.js';
import { VORHABEN } from './vorhaben.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { Ico, PIcon, Zeile, Karte, farbeVon, regiert, Zahl, Balken, hell, komma, geld, vz, cx, useBreit } from './teile.jsx';
import { P, wer, wochen, lawOf, Trend } from './gemeinsam.jsx';
import { Planen, Ziel, Vorhaben, Idee } from './planen.jsx';
import * as B from './blaetter.jsx';
import * as N from './seiten.jsx';
import * as F from './fuehrung.jsx';
import * as R8 from './regieren.jsx';
import * as U8 from './umsturz.jsx';
import * as A8 from './anfang.jsx';
import { Handbuch } from './handbuch.jsx';
import { sfx } from './ton.js';
import { breitePunkte } from './fenster.js';

const EBENEN = { laender: ['staat', 'Regiert', 'Wer welches Land regiert'], vorn: ['karte', 'Umfrage', 'Wer in jedem Wahlkreis vorn liegt'], wir: ['volk', 'Wir', 'Wo ihr stark seid'] };
export function Uhr({ S, uhr, ab, solo, demo }) { // Datum, Wochen bis zur Wahl, Anhalten. Das Tempo steht im Menü
  const an = uhr.an, st = uhr.pause === 'start', wer1 = uhr.pause && !st && !solo && S.players?.find(p => p.id === uhr.pause), n = S.restW;
  return <div class="uhrz"><button type="button" class={cx('uhrk', (uhr.pause || !an && !solo) && 'steht')} aria-label={uhr.pause ? 'Zeit laufen lassen' : 'Zeit anhalten'} onClick={() => { if (demo) return; uhr.pause ? sfx.an() : sfx.ab(); ab({ t: 'pause', on: !uhr.pause }); }}><Ico n={uhr.pause ? 'play' : 'pause'} s={20} w={2.4} /></button>
    <span class="ut"><b>{n <= 0 ? 'Wahltag' : `Noch ${wochen(n)}`}</b><small class={cx((wer1 || uhr.pause === 'leer') ? 'hinw' : n <= 6 && 'mittel')}>{wer1 ? `${wer1.name} hat angehalten` : uhr.pause === 'leer' ? 'Die Zeit wartet auf euch' : E.tagText(S)}</small></span>
    <span class="wline"><i key={S.woche + '_' + uhr.tempo + '_' + Math.round(uhr.war / 40)} style={{ animationDuration: uhr.tempo + 'ms', animationDelay: -uhr.war + 'ms', animationPlayState: an ? 'running' : 'paused' }} /></span></div>;
}
// Die eine Sache, die gerade am wichtigsten ist
function jetzt(S, me, ich, toast) {
  const L = [], stimm = S.bills.filter(x => !x.v[ich] && x.by !== ich && (me.seats || E.brStimmen(S, ich)));
  for (const e of me.ereignis) L.push({ ico: e.art === 'krise' ? e.t : 'ev_' + e.art, t: e.titel, x: 'Braucht eine Antwort', c: 'eil', auf: { k: 'ereignis', id: e.id } });
  for (const d of (S.deals || []).filter(d => d.an === ich && d.st === 'offen')) L.push({ ico: 'deal', t: `Angebot von ${wer(P(S, d.von))}`, x: 'Ja oder Nein?', c: 'lila', auf: { k: 'deal', id: d.id } });
  if (toast) L.push({ ico: toast.x.ico, t: toast.x.titel, x: toast.x.E ? B.urteil(toast.x.E)[1] : toast.x.text, xc: toast.x.E && B.urteil(toast.x.E)[0], c: 'neu', auf: { k: 'ergebnis', x: toast.x } });
  if (stimm.length) L.push({ ico: 'gesetz', t: stimm[0].typ === 'mv' ? 'Misstrauensvotum' : lawOf(stimm[0]).name, x: 'Eure Stimme fehlt noch', c: 'lila', auf: { k: 'gesetze' } });
  const st = me.plan && E.planStand(S, me); if (st?.kann) L.push({ ico: 'plan2', t: 'Euer großer Plan ist bereit', x: st.knopf, c: 'lila', auf: { k: 'plan' } });
  if (S.regime) { const ich1 = S.regime.von === ich, w = Math.round(S.druck); L.push({ ico: ich1 ? 'regime' : 'widerstand', t: ich1 ? `Widerstand: ${w} von 100` : `Das Regime wackelt: ${w} von 100`, x: ich1 ? (n => n >= 1 ? `${n} ${n === 1 ? 'Befehl' : 'Befehle'} frei` : 'Nächste Woche gibt es einen neuen Befehl')(Math.floor(S.regime.bef || 0)) : 'Bei 100 ist es vorbei', xc: ich1 && w > 70 ? 'schlecht' : '', c: ich1 && w > 70 ? 'eil' : 'lila', auf: ich1 ? { k: 'macht' } : { k: 'widerstand' } }); if (S.rt?.b && !S.rt.ja[ich]) L.unshift({ ico: 'deal', t: 'Einladung an den Runden Tisch', x: 'Ja oder Nein?', c: 'eil', auf: { k: 'tisch' } }); }
  if (S.welt?.krieg?.von === ich) L.push({ ico: 'verteidigung', t: 'Ihr führt Krieg', x: E.lageText(S.welt.krieg.x ?? 1), c: 'eil', auf: { k: 'krieg' } });
  { const B7 = me.bilanz; if (B7 && B7.w === S.woche && B7.d <= -.7) L.push({ ico: 'warum', t: `${vz(B7.d, 1)} Punkte. Warum?`, x: N.warumTitel(S, B7.L.find(x => x.s < 0)) || 'Kurz erklärt', c: 'rueck', auf: { k: 'warum' } }); }
  if (E.imAmt(S, me) && (me.amt || 0) >= 3) L.push({ ico: 'staat', t: `${Math.floor(me.amt)} Amtskraft frei`, x: 'Entscheidet etwas für das Land', c: 'lila', auf: { k: 'regieren' } });
  const viele = L.length; if (!me.proj.length) L.push({ ico: 'planen', t: 'Gerade läuft nichts', x: 'Sucht euch etwas aus', c: 'lila', auf: { k: 'planen' } });
  const f = B.wichtigNews(S, me).at(-1); if (f) L.push({ ico: f.k, t: f.text, x: S.woche - f.w > 1 ? `Vor ${S.woche - f.w} Wochen` : S.woche === f.w ? 'Diese Woche' : 'Letzte Woche', auf: { k: 'news' } });
  { const N8 = viele ? null : E.naechstes(S, me); if (N8?.z && me.proj.length && !(f && S.woche - f.w < 2)) L.unshift({ ico: N8.X.ico, t: N8.X.name, x: `Nächstes Ziel: ${N8.z.z.t}`, c: '', auf: { k: 'aufstieg' } }); }
  if (!L.length) L.push({ ico: 'news', t: 'Noch nichts passiert', x: 'Nachrichten', auf: { k: 'news' } }); return { ...L[0], mehr: viele - 1 };
}

function useWeit() { const w = () => breitePunkte() >= 1800, [b, set] = useState(w); useEffect(() => { const f = () => set(w()); addEventListener('politivo-groesse', f); return () => removeEventListener('politivo-groesse', f); }, []); return b; } // sehr breite Bildschirme bekommen eine Spalte mehr

export function Zentrale({ S, ich, uhr, solo, host, ab: senden, probe, auf, setAuf, demo, kopf, sn, gesehen, erster }) {
  const me = P(S, ich), breit = useBreit() && !demo, weit = useWeit() && breit, [eb, setEb] = useState('laender'), [toast, setToast] = useState(null), warte = useRef(false), letzt = useRef(me.post.at(-1)?.n || 0), gez = useRef(new Set());
  const geh = x => setAuf(a => [...a, x]), neu = x => { if (demo) return; sfx.tab(); setAuf([x]); }, zu = () => setAuf([]), zurueck = auf.length > 1 ? () => setAuf(a => a.slice(0, -1)) : undefined;
  const ab = m => { if (demo) return; if (m.t === 'ev') { warte.current = true; zu(); } senden(m); };
  // Neue Ergebnisse: nach einer Antwort gleich zeigen, sonst auf der Karte „Jetzt“
  useEffect(() => { if (demo) return; const N = me.post.filter(x => x.n > letzt.current); if (!N.length) return; letzt.current = me.post.at(-1).n; const x = N.at(-1); if (warte.current) { warte.current = false; setAuf([{ k: 'ergebnis', x: N.find(y => /^ev_/.test(y.ico)) || x }]); return; } const bu = solo && !auf.length && N.find(y => y.buehne); if (bu) { setAuf([{ k: 'ergebnis', x: bu }]); return; } setToast({ x, i: x.n }); const u = x.E && B.urteil(x.E)[0]; !auf.length && (x.ico === 'money' || x.ico === 'uhr' ? sfx.verlust() : u === 'gut' ? sfx.sieg() : u === 'schlecht' ? sfx.verlust() : sfx.wechsel()); }, [me.post.at(-1)?.n]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 8000); return () => clearTimeout(t); }, [toast?.i]);
  useEffect(() => { if (demo || auf.length) return; const e = me.ereignis.find(e => !gez.current.has(e.id)); if (e) { gez.current.add(e.id); setAuf([{ k: 'ereignis', id: e.id }]); } }, [me.ereignis.map(e => e.id).join(), auf.length]);
  useEffect(() => { if (!demo && auf[0]?.k === 'news') gesehen?.({ news: S.feed.at(-1)?.n || 0 }); }, [auf[0]?.k, S.woche]);
  // Tastatur am PC: Leertaste hält an, H handeln, U Überblick, Ziffern wählen aus, Escape geht zurück
  useEffect(() => { if (demo) return; const f = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('.tour,.app>.blattbg,.rundgang')) return; const k = e.key.toLowerCase(); if (k === ' ') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); senden({ t: 'pause', on: !uhr.pause }); uhr.pause ? sfx.an() : sfx.ab(); } else if (k === 'h') neu({ k: 'planen' }); else if (k === 'u') neu({ k: 'ueberblick' }); else if (k === 'p') neu({ k: 'partei' }); else if (k === 'n') neu({ k: 'news' }); else if (/^[1-9]$/.test(k)) document.querySelectorAll('.blatt .wege>button, .blatt .tafel>button, .blatt .liste>button')[+k - 1]?.click(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });

  const pl = E.plaetze(me), krise = S.lage && S.woche - S.lage.w < 2 ? S.lage.l : null, J = jetzt(S, me, ich, toast), EB = Object.keys(EBENEN), n = me.proj.length;
  const karte = <div class="feld gk"><Karte farbe={farbeVon(S, eb, ich)} land={eb === 'laender' ? regiert(S) : null} zeichen={l => ({ zeit: S.states[l].lt <= 9 && !S.regime ? S.states[l].lt : 0, bueros: eb === 'wir' ? me.buero[l] : 0, hier: me.proj.some(v => v.x.l === l) ? 1 : 0 })} puls={l => l === krise} waehle={l => neu({ k: 'land', l })} />
    <button type="button" class="ebk" aria-label={`Ansicht: ${EBENEN[eb][2]}. Tippen zum Wechseln`} onClick={() => { if (demo) return; sfx.tab(); setEb(EB[(EB.indexOf(eb) + 1) % EB.length]); }}><Ico n={EBENEN[eb][0]} s={18} />{EBENEN[eb][1]}</button></div>;
  const kopfz = <div class="ichz"><button type="button" class="ichk" onClick={() => neu({ k: 'partei' })} aria-label="Eure Partei"><PIcon p={me} s={44} /><b><Zahl v={me.poll} /><small>%</small></b><Trend d={me.poll - me.last} s={16} /></button><button type="button" class={cx('geldk', me.money < 0 && 'schlecht')} onClick={() => neu({ k: 'finanzen' })} aria-label="Finanzen"><Ico n="kasse" s={18} /><b>{geld(me.money)}</b></button></div>;
  const jk = <button type="button" class={cx('jetzt', J.c)} key={J.t} onClick={() => { if (J.c === 'neu') setToast(null); neu(J.auf); }}><span class="ik"><Ico n={J.ico} /></span><span class="zt"><b>{J.t}</b><span class={J.xc}>{J.x}</span></span>{J.mehr > 0 ? <i class="zahlp">+{J.mehr}</i> : <span class="pfeil"><Ico n="weiter" s={18} /></span>}</button>;
  const oben = auf.length > 0 && <Oben key={auf.length === 1 ? 'a' : 'b'} {...{ S, me, ich, solo, host, ab, probe, geh, zu, zurueck, demo, setAuf, x: auf.at(-1) }} />;
  const bald = [...LK].sort((a, b) => S.states[a].lt - S.states[b].lt).slice(0, 4);
  if (breit) return <div class={cx('pc', weit && 'weit')}>
    <aside class="pcl">{kopfz}{jk}<h3 class="absatz">Umfrage<button type="button" class="textk" onClick={() => neu({ k: 'umfrage' })}>Alles</button></h3><div class="pcu">{[...S.parties].sort((a, b) => b.poll - a.poll).map(p => <button type="button" key={p.id} class={p.id === ich ? 'ich' : ''} onClick={() => neu(p.id === ich ? { k: 'partei' } : { k: 'rivale', id: p.id })}><PIcon p={p} s={28} /><Balken v={p.poll * 2.4} farbe={hell(p.color)} /><b>{komma(p.poll)}</b></button>)}</div><h3 class="absatz">Darüber redet das Land</h3><div class="pcu">{[...TK].sort((a, b) => S.themen[b] - S.themen[a]).slice(0, 4).map(t => <button type="button" key={t} onClick={() => neu({ k: 'thema', t })}><Ico n={t} s={20} /><span class="n">{TOPICS[t].name}</span><b>{Math.round(S.themen[t])}</b></button>)}</div></aside>
    {weit && <aside class="pcx"><h3 class="absatz">Zuletzt passiert<button type="button" class="textk" onClick={() => neu({ k: 'news' })}>Alles</button></h3><div class="karte liste">{[...S.feed].reverse().slice(0, 7).map(f => <Zeile key={f.n} pfeil onClick={() => neu({ k: 'meldung', f })} links={f.p && P(S, f.p) ? <PIcon p={P(S, f.p)} s={30} /> : <span class="ik"><Ico n={f.k} /></span>} titel={f.text} />)}</div>{!S.regime && <><h3 class="absatz">Nächste Landtagswahlen</h3><div class="karte liste">{bald.map(l => <Zeile key={l} pfeil onClick={() => neu({ k: 'land', l })} links={<PIcon p={P(S, S.states[l].holder)} s={30} />} titel={LAENDER[l].name} rechts={<span class={cx('wertr', S.states[l].lt <= 4 && 'mittel')}>{wochen(S.states[l].lt)}</span>} />)}</div></>}</aside>}
    <main class="pcm">{kopf(<Uhr {...{ S, uhr, ab, solo, demo }} />)}{karte}<Laufend1 {...{ me, pl, neu }} /><div class="zwei"><button type="button" class="knopf grau" onClick={() => neu({ k: 'ueberblick' })}><Ico n="raster" s={20} />Überblick<kbd>U</kbd></button><button type="button" class="knopf planenk" onClick={() => neu({ k: 'planen' })}><Ico n="planen" s={20} />Handeln<kbd>H</kbd></button></div></main>
    <aside class="pcr">{oben || <Planen {...{ S, me, geh: x => setAuf([{ k: 'planen' }, x]), zu, ab }} fest />}</aside></div>;
  return <>{kopf(<Uhr {...{ S, uhr, ab, solo, demo }} />)}<main class="zentrale">{kopfz}{karte}{jk}<div class="zwei"><button type="button" class="knopf grau ueberk" onClick={() => neu({ k: 'ueberblick' })}><Ico n="raster" s={20} />Überblick</button><button type="button" class={cx('knopf planenk', (erster || uhr.pause === 'leer') && 'bereit')} onClick={() => neu({ k: 'planen' })}><span class="pk"><span><Ico n="planen" s={20} />Handeln</span><span class="plp" aria-label={`${n} von ${pl} Plätzen belegt`}>{Array.from({ length: pl }, (_, i) => <i key={i} class={i < n ? 'an' : ''} />)}</span></span></button></div></main>{oben}</>;
}
const Kreis = ({ v }) => { const u = 2 * Math.PI * 23; return <svg class="kreis" width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23" stroke="var(--fuell)" /><circle cx="26" cy="26" r="23" stroke="var(--akzent2)" stroke-dasharray={u} stroke-dashoffset={u * (1 - Math.max(.04, v))} transform="rotate(-90 26 26)" class="rv" /></svg>; };
export const Laufend1 = ({ me, pl, neu }) => <div class={cx('laufz', pl > 5 && 'eng')}>{me.proj.map(v => <button type="button" key={v.id} class="lauf" onClick={() => neu({ k: 'laufend', id: v.id })} aria-label={`${VORHABEN[v.k].name}, noch ${wochen(v.rest)}`}><Kreis v={1 - v.rest / Math.max(1, v.w)} /><Ico n={v.k} s={21} /><small>{v.rest}</small></button>)}{Array.from({ length: Math.max(0, pl - me.proj.length) }, (_, i) => <i key={'f' + i} class="lauf frei" aria-label="Freier Platz" />)}</div>;

// ---------- Was gerade offen ist ----------
export function Oben({ S, me, x, solo, ab, probe, geh, zu, zurueck, demo, setAuf }) {
  const p = { S, me, geh, zu, zurueck, ab, demo }, K = JSON.stringify([x.k, x.v, x.id, x.t, x.l, x.key, x.vor, x.kat, x.sub, x.wahl, x.text, x.code, x.st]);
  const ev = x.k === 'ereignis' && me.ereignis.find(e => e.id === x.id), d = x.k === 'deal' && (S.deals || []).find(d => d.id === x.id && d.st === 'offen'), weg = x.k === 'ereignis' && !ev && !x.ev || x.k === 'deal' && !d || x.k === 'laufend' && !me.proj.some(v => v.id === x.id) || x.k === 'vorhaben' && !E.sichtbar(S, me, x.v) || x.k === 'kabinett' && !S.gov || x.k === 'macht' && S.regime?.von !== me.id;
  useEffect(() => { if (weg) zurueck ? zurueck() : zu(); }, [weg]); if (weg) return null;
  switch (x.k) {
    case 'planen': return <Planen {...p} />; case 'helfen': return <F.Helfen {...p} code={x.code} />; case 'faehig': return <F.Faehig {...p} wahl={x.wahl} />; case 'ideo': return <F.Ideo {...p} />; case 'kreis': return <F.Kreis7 {...p} />; case 'macht': return <F.Macht {...p} />; case 'regieren': return <R8.Regieren {...p} />; case 'ausland': return <R8.Ausland {...p} />; case 'staatl': return <R8.Staatl key={K} {...p} st={x.st} />; case 'krieg': return <R8.Krieg {...p} />; case 'widerstand': return <U8.Widerstand {...p} />; case 'tisch': return <U8.Tisch {...p} />; case 'bk': return <U8.Bk {...p} />; case 'aufstieg': return <A8.Aufstieg {...p} />; case 'charakter': return <A8.Charakter {...p} />; case 'ziel': return <Ziel key={K} {...p} kat={x.kat} vor={x.vor} />; case 'idee': return <Idee key={K} {...p} setAuf={setAuf} text0={x.text} />;
    case 'vorhaben': return <Vorhaben key={K} {...p} k={x.v} vor={x.vor} fest={x.fest} sub0={x.sub} probe={probe} fertig={() => setAuf([])} />;
    case 'ueberblick': return <N.Ueberblick {...p} />; case 'stimmung': return <N.Stimmung {...p} />; case 'koepfe': return <N.Koepfe {...p} />; case 'wanderung': return <N.Wanderung {...p} />; case 'chronik': return <N.Chronik {...p} />; case 'warum': return <N.Warum {...p} />; case 'lage': return <N.Lage {...p} />;
    case 'umfrage': return <B.Umfrage {...p} />; case 'themen': return <B.Themen {...p} />; case 'thema': return <B.Thema {...p} t={x.t} />; case 'land': return <B.Land {...p} l={x.l} />; case 'landtun': return <B.LandTun {...p} l={x.l} />;
    case 'rivale': return <B.Rivale key={K} {...p} id={x.id} solo={solo} />; case 'rvkoepfe': return <N.RivaleKoepfe {...p} id={x.id} />; case 'rvreden': return <B.Verhandeln {...p} id={x.id} />; case 'rvprog': return <B.Vergleich {...p} id={x.id} />; case 'rvtun': return <B.Einblick {...p} id={x.id} />; case 'bild': { const q = S.parties.find(q => q.key === x.key); return <B.Bild key={K} p={q} zu={zu} zurueck={zurueck} />; } case 'bilder': return <B.Bilder {...p} parteien={S.parties} />;
    case 'partei': return <B.Partei {...p} />; case 'finanzen': return <B.Finanzen {...p} />; case 'personal': return <B.Personal {...p} />; case 'programm': return <B.Programm {...p} />; case 'waehler': return <B.Waehler {...p} />; case 'rang': return <B.Rang {...p} />;
    case 'staat': return <B.Staat {...p} />; case 'gesetze': return <B.Gesetze {...p} />; case 'bundesrat': return <B.Bundesrat {...p} />; case 'kabinett': return <B.Kabinett {...p} />; case 'schutz': return <B.Schutz {...p} />; case 'plan': return <B.Plan key={K} {...p} wahl={x.wahl} />;
    case 'news': return <B.News {...p} />; case 'meldung': return <B.Meldung {...p} f={x.f} />; case 'ergebnis': return <B.Ergebnis key={x.x.n + x.x.titel} {...p} x={x.x} />;
    case 'ereignis': return <B.Ereignis key={x.id + (x.rat || '')} {...p} ev={ev || x.ev} rat0={x.rat} />; case 'laufend': return <B.Laufend {...p} id={x.id} />; case 'deal': return <B.Angebot {...p} d={d} />;
    case 'rat': return <B.Raeume {...p} />; case 'handbuch': return <Handbuch {...p} />;
  } return null;
}
