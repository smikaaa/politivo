// Politivo – die Zentrale: ein Bildschirm mit Uhr, Umfrage, Karte und laufenden Vorhaben. Alles andere öffnet sich darüber.
import { h, Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK } from './data.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { VORHABEN } from './vorhaben.js';
import { Ico, PIcon, Karte, farbeVon, Zahl, hell, komma, geld, vz, cx } from './teile.jsx';
import { P, wer, fuehrung, Trend } from './gemeinsam.jsx';
import { Planen, Vorhaben } from './planen.jsx';
import * as B from './blaetter.jsx';
import { Handbuch } from './handbuch.jsx';
import { Urni } from './helfer.jsx';
import { sfx } from './ton.js';

const KURZ = { sozial: 'Soziales', klima: 'Klima', sicherheit: 'Sicherheit', verteidigung: 'Militär' };
const EBENEN = { vorn: ['karte', 'Vorn', 'Wer in jedem Wahlkreis vorn liegt'], wir: ['volk', 'Wir', 'Wo ihr stark seid'], laender: ['staat', 'Länder', 'Wer welches Land regiert'] };
export function Uhr({ S, uhr, ab, solo, host, demo }) { // Datum, Wochen bis zur Wahl, Anhalten und Tempo
  const an = uhr.an, st = uhr.pause === 'start', wer1 = uhr.pause && !st && !solo && S.players?.find(p => p.id === uhr.pause);
  const zeit = <span class="ut"><b>{E.tagText(S).replace(/ \d+$/, '').replace(/(Jan|Feb|Okt|Nov|Dez)[a-zä]+/, '$1.').replace('September', 'Sept.')}</b><small class={cx((wer1 || uhr.pause === 'leer') ? 'hinw' : S.restW <= 6 && 'mittel')}>{wer1 ? `${wer1.name} hat angehalten` : uhr.pause === 'leer' ? 'Nichts läuft gerade' : S.restW <= 0 ? 'Wahltag' : (solo || demo) && innerWidth > 350 && !S.regime ? `${S.neuwahl ? 'Neuwahl' : 'Wahl'} in ${S.restW} ${S.restW === 1 ? 'Woche' : 'Wochen'}` : `Noch ${S.restW} ${S.restW === 1 ? 'Woche' : 'Wochen'}`}</small></span>;
  return <div class="uhrz"><button type="button" class={cx('uhrk', (uhr.pause || !an && !solo) && 'steht')} aria-label={uhr.pause ? 'Zeit laufen lassen' : 'Zeit anhalten'} onClick={() => { if (demo) return; uhr.pause ? sfx.an() : sfx.ab(); ab({ t: 'pause', on: !uhr.pause }); }}><Ico n={uhr.pause ? 'play' : 'pause'} s={20} w={2.4} /></button>{zeit}{(host || solo) && <button type="button" class="tempok" aria-label={`Tempo ${uhr.stufe + 1} von 3`} onClick={() => { if (demo) return; sfx.tab(); ab({ t: 'tempo', n: (uhr.stufe + 1) % 3 }); }}>{[0, 1, 2].map(i => <i key={i} class={i <= uhr.stufe ? 'an' : ''} />)}</button>}
    <span class="wline"><i key={S.woche + '_' + uhr.tempo + '_' + Math.round(uhr.war / 40)} style={{ animationDuration: uhr.tempo + 'ms', animationDelay: -uhr.war + 'ms', animationPlayState: an ? 'running' : 'paused' }} /></span></div>;
}

export function Zentrale({ S, ich, uhr, solo, host, ab: senden, probe, auf, setAuf, demo, kopf, sn, gesehen, erster }) {
  const me = P(S, ich), [eb, setEb] = useState('vorn'), [kat, setKat] = useState('medien'), [toast, setToast] = useState(null), warte = useRef(false), letzt = useRef(me.post.at(-1)?.n || 0), gez = useRef(new Set());
  const geh = x => setAuf(a => [...a, x]), neu = x => { if (demo) return; sfx.tab(); setAuf([x]); }, zu = () => setAuf([]), zurueck = auf.length > 1 ? () => setAuf(a => a.slice(0, -1)) : undefined;
  const ab = m => { if (demo) return; if (m.t === 'ev') { warte.current = true; zu(); } senden(m); };
  // Neue Ergebnisse: nach einer Antwort gleich zeigen, sonst als kleine Meldung über der Karte
  useEffect(() => { if (demo) return; const N = me.post.filter(x => x.n > letzt.current); if (!N.length) return; letzt.current = me.post.at(-1).n; const x = N.at(-1); if (warte.current) { warte.current = false; setAuf([{ k: 'ergebnis', x: N.find(y => /^ev_/.test(y.ico)) || x }]); return; } const bu = solo && !auf.length && N.find(y => y.buehne); if (bu) { setAuf([{ k: 'ergebnis', x: bu }]); return; } setToast({ x, i: x.n }); const u = x.E && B.urteil(x.E)[0]; !auf.length && (x.ico === 'money' || x.ico === 'uhr' ? sfx.verlust() : u === 'gut' ? sfx.sieg() : u === 'schlecht' ? sfx.verlust() : sfx.wechsel()); }, [me.post.at(-1)?.n]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6500); return () => clearTimeout(t); }, [toast?.i]);
  useEffect(() => { if (demo || auf.length) return; const e = me.ereignis.find(e => !gez.current.has(e.id)); if (e) { gez.current.add(e.id); setAuf([{ k: 'ereignis', id: e.id }]); } }, [me.ereignis.map(e => e.id).join(), auf.length]);
  useEffect(() => { if (!demo && auf[0]?.k === 'news') gesehen?.({ news: S.feed.at(-1)?.n || 0 }); }, [auf[0]?.k, S.woche]);

  const L = [...S.parties].sort((a, b) => b.poll - a.poll), T = [...TK].sort((a, b) => S.themen[b] - S.themen[a]).slice(0, 3), pl = E.plaetze(me), f = E.finanzen(S, me), deals = (S.deals || []).filter(d => d.an === ich && d.st === 'offen'), news = B.wichtigNews(S, me).at(-1), krise = S.lage && S.woche - S.lage.w < 2 ? S.lage.l : null;
  const farbe = farbeVon(S, eb, ich), rufe = me.ereignis.length + deals.length > 0;
  const zeichen = l => ({ zeit: S.states[l].lt <= 9 ? S.states[l].lt : 0, bueros: eb === 'wir' ? me.buero[l] : 0, hier: me.proj.some(v => v.x.l === l) ? 1 : 0 });
  return <>{kopf(<Uhr {...{ S, uhr, ab, solo, host, demo }} />)}
    <main class="zentrale">
      <div class="ichz"><button type="button" class="ichk" onClick={() => neu({ k: 'partei' })} aria-label="Eure Partei"><PIcon p={me} s={46} /><b><Zahl v={me.poll} /><small>%</small></b><Trend d={me.poll - me.last} s={16} /></button><button type="button" class="geldk" onClick={() => neu({ k: 'finanzen' })} aria-label="Finanzen"><b class={me.money < 0 ? 'schlecht' : ''}>{geld(me.money)}</b><small class={f.netto < 0 ? 'schlecht' : 'leise'}>{vz(f.netto, 0)} T€ pro Woche</small></button></div>
      <button type="button" class="umfz" onClick={() => neu({ k: 'umfrage' })} aria-label="Umfrage ansehen">{L.map(p => <span key={p.id} class={p.id === ich ? 'ich' : ''}><PIcon p={p} s={30} /><b>{Math.round(p.poll)}</b></span>)}</button>
      <button type="button" class="themz" onClick={() => neu({ k: 'themen' })} aria-label="Worüber alle reden">{T.map(t => <span key={t}><Ico n={t} s={16} w={2.3} />{KURZ[t] || TOPICS[t].name}<b>{Math.round(S.themen[t])}</b></span>)}</button>
      {rufe || toast ? <div class="rufe">{[...me.ereignis.map(e => <button type="button" key={e.id} class="ruf eil" onClick={() => neu({ k: 'ereignis', id: e.id })}><Ico n={e.art === 'krise' ? e.t : 'ev_' + e.art} s={17} /><span>{e.titel}</span></button>), ...deals.map(d => <button type="button" key={d.id} class="ruf" onClick={() => neu({ k: 'deal', id: d.id })}><Ico n="deal" s={17} /><span>Angebot von {wer(P(S, d.von))}</span></button>)].slice(0, innerHeight < 720 ? 1 : 2)}{me.ereignis.length + deals.length > (innerHeight < 720 ? 1 : 2) && <i class="mehrz">{me.ereignis.length + deals.length - (innerHeight < 720 ? 1 : 2)} weitere</i>}
        {!rufe && toast ? <button type="button" class="ruf ergebnis" key={'t' + toast.i} onClick={() => { setToast(null); neu({ k: 'ergebnis', x: toast.x }); }}><Ico n={toast.x.ico} s={17} /><span>{toast.x.titel}{toast.x.E ? <em class={B.urteil(toast.x.E)[0]}>{B.urteil(toast.x.E)[1]}</em> : toast.x.text?.length < 48 && <em class="tleise">{toast.x.text}</em>}</span></button> : null}</div>
      : <button type="button" class="nz" onClick={() => neu({ k: 'news' })} aria-label="Nachrichten"><Ico n="news" s={15} /><span key={news?.n}>{news ? news.text : 'Noch nichts passiert'}</span></button>}
      <div class="feld mitschiene"><Karte farbe={farbe} zeichen={zeichen} puls={l => l === krise} waehle={l => neu({ k: 'land', l })} />
        <div class="schiene"><div class="ebenen" role="group" aria-label="Ansicht der Karte">{Object.entries(EBENEN).map(([k, [i, n, t]]) => <button type="button" key={k} aria-pressed={eb === k} aria-label={t} onClick={() => { if (demo) return; sfx.tab(); setEb(k); }}><Ico n={i} s={20} /><small>{n}</small></button>)}</div>
          {S.gov && <button type="button" class={cx('staatk', S.regime && 'reg')} onClick={() => neu({ k: 'staat' })} aria-label={`${S.regime ? 'Regime, Widerstand' : 'Regierung, Druck'} ${Math.round(S.druck)} von 100`}><small>{S.regime ? 'Regime' : 'Regierung'}</small><span>{E.govIds(S).slice(0, 4).map(id => <PIcon key={id} p={P(S, id)} s={26} />)}</span><i class="dl"><i style={{ width: S.druck + '%', background: S.druck > 66 ? 'var(--rot)' : S.druck > 40 ? 'var(--orange)' : 'var(--gruen)' }} /></i>{S.bills.some(x => !x.v[ich] && x.by !== ich && (me.seats || E.brStimmen(S, ich))) && <i class="punkt" />}</button>}</div></div>
      <div class={cx('laufz', pl > 5 && 'eng')}>{me.proj.map(v => <button type="button" key={v.id} class="lauf" onClick={() => neu({ k: 'laufend', id: v.id })} aria-label={`${VORHABEN[v.k].name}, noch ${v.rest} Wochen`}><Kreis v={1 - v.rest / v.w} /><Ico n={v.k} s={21} /><small>{v.rest}</small></button>)}{Array.from({ length: Math.max(0, pl - me.proj.length) }, (_, i) => <button type="button" key={'f' + i} class="lauf frei" onClick={() => neu({ k: 'planen' })} aria-label="Freier Platz: etwas planen"><Ico n="plus" s={20} /></button>)}</div>
      <button type="button" class={cx('knopf planenk', (erster || uhr.pause === 'leer') && 'bereit')} onClick={() => neu({ k: 'planen' })}><Ico n="planen" s={20} />{pl > me.proj.length ? 'Planen' : 'Alles läuft'}</button>
    </main>
    {auf.length > 0 && <Oben key={auf.length === 1 ? 'a' : 'b'} {...{ S, me, ich, solo, host, ab, probe, geh, zu, zurueck, kat, setKat, demo, setAuf, x: auf.at(-1) }} />}</>;
}
const Kreis = ({ v }) => { const u = 2 * Math.PI * 23; return <svg class="kreis" width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23" stroke="var(--fuell)" /><circle cx="26" cy="26" r="23" stroke="var(--akzent2)" stroke-dasharray={u} stroke-dashoffset={u * (1 - Math.max(.04, v))} transform="rotate(-90 26 26)" class="rv" /></svg>; };

// ---------- Was gerade offen ist ----------
export function Oben({ S, me, x, solo, ab, probe, geh, zu, zurueck, kat, setKat, demo, setAuf }) {
  const p = { S, me, geh, zu, zurueck, ab, demo }, K = JSON.stringify([x.k, x.v, x.id, x.t, x.l, x.key, x.vor]);
  const ev = x.k === 'ereignis' && me.ereignis.find(e => e.id === x.id), d = x.k === 'deal' && (S.deals || []).find(d => d.id === x.id && d.st === 'offen'), weg = x.k === 'ereignis' && !ev && !x.ev || x.k === 'deal' && !d || x.k === 'laufend' && !me.proj.some(v => v.id === x.id) || x.k === 'vorhaben' && !E.sichtbar(S, me, x.v) || x.k === 'kabinett' && !S.gov;
  useEffect(() => { if (weg) zurueck ? zurueck() : zu(); }, [weg]); if (weg) return null;
  switch (x.k) {
    case 'planen': return <Planen {...p} kat={x.kat || kat} setKat={setKat} vor={x.vor} />;
    case 'vorhaben': return <Vorhaben key={K} {...p} k={x.v} vor={x.vor} fest={x.fest} sub0={x.sub} probe={probe} fertig={() => setAuf([])} />;
    case 'umfrage': return <B.Umfrage {...p} />; case 'themen': return <B.Themen {...p} />; case 'thema': return <B.Thema {...p} t={x.t} />; case 'land': return <B.Land {...p} l={x.l} />;
    case 'rivale': return <B.Rivale key={K} {...p} id={x.id} solo={solo} />; case 'bild': { const q = S.parties.find(q => q.key === x.key); return <B.Bild key={K} p={q} zu={zu} zurueck={zurueck} />; } case 'bilder': return <B.Bilder {...p} parteien={S.parties} />;
    case 'partei': return <B.Partei {...p} />; case 'finanzen': return <B.Finanzen {...p} />; case 'personal': return <B.Personal {...p} />; case 'programm': return <B.Programm {...p} />; case 'waehler': return <B.Waehler {...p} />; case 'rang': return <B.Rang {...p} />;
    case 'staat': return <B.Staat {...p} />; case 'gesetze': return <B.Gesetze {...p} />; case 'bundesrat': return <B.Bundesrat {...p} />; case 'kabinett': return <B.Kabinett {...p} />; case 'schutz': return <B.Schutz {...p} />; case 'plan': return <B.Plan key={K} {...p} wahl={x.wahl} />;
    case 'news': return <B.News {...p} />; case 'meldung': return <B.Meldung {...p} f={x.f} />; case 'ergebnis': return <B.Ergebnis key={x.x.n + x.x.titel} {...p} x={x.x} />;
    case 'ereignis': return <B.Ereignis key={x.id} {...p} ev={ev || x.ev} />; case 'laufend': return <B.Laufend {...p} id={x.id} />; case 'deal': return <B.Angebot {...p} d={d} />;
    case 'rat': return <B.Raeume {...p} />; case 'handbuch': return <Handbuch {...p} />;
  } return null;
}
