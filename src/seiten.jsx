// Politivo – Überblick, Stimmung im Land, Köpfe, Wählerwanderung und eure Geschichte (seit Version 6)
import { GRUND, wasHilft } from './erklaer.js';
import { h, Fragment } from 'preact';
import { useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK, INDICATORS, IND_KEYS as IK } from './data.js';
import { LAENDER } from './karte.js';
import { VORHABEN } from './vorhaben.js';
import { engpass } from './wirkung.js';
import { Ico, PIcon, Zeile, Seg, Blatt, Balken, Tacho, Kachel, Mehr, hell, komma, vz, cx } from './teile.jsx';
import { P, wer, wochen } from './gemeinsam.jsx';
import { wichtigNews } from './blaetter.jsx';
import { sfx } from './ton.js';

const Absatz = ({ t, rechts }) => <h3 class="absatz">{t}{rechts}</h3>, FARBE = ['var(--gruen)', 'var(--gruen)', 'var(--orange)', 'var(--rot)', 'var(--rot)'], KLASSE = ['gut', 'gut', 'mittel', 'schlecht', 'schlecht'];
const top = S => [...TK].sort((a, b) => S.themen[b] - S.themen[a])[0], heiss = S => Math.max(S.geist?.l || 0, S.geist?.r || 0);
// ---------- Überblick ----------
export function Ueberblick({ S, me, geh, ...b }) {
  const platz = [...S.parties].sort((x, y) => y.poll - x.poll).findIndex(p => p.id === me.id) + 1, R = E.ranking(S).findIndex(p => p.id === me.id) + 1, st = E.lageStufe(heiss(S)), offen = S.bills.filter(x => !x.v[me.id] && x.by !== me.id && (me.seats || E.brStimmen(S, me.id))).length, z = Math.round(E.zufrieden(S)), L = E.mitLand(S, me.id).length, G = k => () => geh({ k });
  return <Blatt titel="Überblick" voll {...b}><Absatz t="Das Land" /><div class="tafel">
      <Kachel k="umfrage" i="balken" n="Umfrage" t={`Platz ${platz}`} onClick={G('umfrage')} /><Kachel k="themen" i={top(S)} n="Themen" t={TOPICS[top(S)].name.split(' ')[0]} onClick={G('themen')} /><Kachel k="stimmung" i="geist" n="Stimmung" t={E.LAGE[st].replace('Kurz vorm Kippen', 'Kippt')} farbe={KLASSE[st]} onClick={G('stimmung')} />
      <Kachel k="staat" i={S.regime ? 'regime' : 'staat'} n="Regierung" t={S.regime ? 'Regime' : S.gov ? `Druck ${Math.round(S.druck)}` : 'Keine'} farbe={S.druck > 66 ? 'schlecht' : S.druck > 40 ? 'mittel' : ''} zahl={offen} onClick={G('staat')} /><Kachel k="lage" i="wirtschaft" n="Lage" t={`${z} % zufrieden`} farbe={z < 42 ? 'schlecht' : z < 50 ? 'mittel' : ''} onClick={G('lage')} /><Kachel k="ausland" i="ausland" n="Ausland" t={S.welt?.krieg ? 'Krieg' : `${E.partner8(S)} Partner`} farbe={S.welt?.krieg ? 'schlecht' : ''} onClick={G('ausland')} /></div>
    <Absatz t="Ihr" /><div class="tafel">
      <Kachel k="partei" i="partei" n="Eure Partei" t={`Vertrauen ${Math.round(me.glaub)}`} onClick={G('partei')} /><Kachel k="waehler" i="volk" n="Wähler" t="Gruppen" onClick={G('waehler')} /><Kachel k="wanderung" i="wander" n="Wanderung" t="Bilanz" onClick={G('wanderung')} />
      <Kachel k="bundesrat" i="land" n="Länder" t={L ? `${L} mit euch` : 'Noch keins'} onClick={G('bundesrat')} /><Kachel k="rang" i="points" n="Einfluss" t={`Platz ${R}`} onClick={G('rang')} /><Kachel k="aufstieg" i="hundert" n="Aufstieg" t={`Stufe ${Math.min(E.stufe8(S, me) + 1, E.leiter(S, me).length)}`} onClick={G('aufstieg')} /></div>
    <Absatz t="Nachlesen" /><div class="tafel"><Kachel k="news" i="news" n="Nachrichten" t={`${S.feed.filter(f => S.woche - f.w < 2).length} neue`} onClick={G('news')} /><Kachel k="warum" i="warum" n="Warum?" t="Eure Stimmen" onClick={G('warum')} /><Kachel k="chronik" i="chronik" n="Geschichte" t="Eure Chronik" onClick={G('chronik')} /></div></Blatt>;
}
export const Lage = ({ S, me, geh, ...b }) => { const z = Math.round(E.zufrieden(S)); return <Blatt titel="Lage im Land" voll tief {...b}><div class="kontok"><b class={z < 42 ? 'schlecht' : z < 50 ? 'mittel' : 'gut'}>{z} %</b><p>sind mit der Lage zufrieden</p></div><div class="karte tachos">{IK.map(i => <Tacho key={i} v={S.land[i]} n={i} name={INDICATORS[i].kurz} />)}</div><p class="leise mittig">Gesetze, Krisen und gute Arbeit in den Ministerien verändern diese Werte. Sind viele unzufrieden, wackelt die Regierung.</p></Blatt>; };

// ---------- Stimmung im Land ----------
const Messer = ({ n, v, t }) => { const s = E.lageStufe(v); return <div class="messer"><div><b>{n}</b><span class={KLASSE[s]}>{E.LAGE[s]}</span></div><span class="skala"><i style={{ width: Math.min(100, v * 2.2) + '%', background: FARBE[s] }} />{E.GRENZE.map(g => <u key={g} style={{ left: g * 2.2 + '%' }} />)}</span><small>{t}</small></div>; };
export function Stimmung({ S, me, geh, ...b }) {
  const G = S.geist || { l: 9, r: 9, v: 55 }, W = [...TK].sort((a, c) => Math.abs(S.trend?.[c] || 0) - Math.abs(S.trend?.[a] || 0)).filter(t => Math.abs(S.trend?.[t] || 0) >= .1).slice(0, 3), K = ['demokratie', 'stimmung'].filter(k => E.sichtbar(S, me, k));
  return <Blatt titel="Stimmung im Land" voll tief {...b}><section class="karte gkarte"><Messer n="Offen für Rechtsextremes" v={G.r} t={`${Math.round(G.r)} von 100 Menschen`} /><Messer n="Offen für Linksextremes" v={G.l} t={`${Math.round(G.l)} von 100 Menschen`} /><div class="messer"><div><b>Vertrauen in die Demokratie</b><span class={G.v < 40 ? 'schlecht' : G.v < 50 ? 'mittel' : 'gut'}>{Math.round(G.v)} %</span></div><span class="skala"><i style={{ width: G.v + '%', background: G.v < 40 ? 'var(--rot)' : G.v < 50 ? 'var(--orange)' : 'var(--gruen)' }} /></span></div></section>
    <p>Sind viele enttäuscht, finden radikale Parolen Zulauf, von links wie von rechts. Wer dann so redet, gewinnt diese Leute und verliert Gemäßigte.</p>
    {W.length > 0 && <><Absatz t="Hier dreht der Wind" /><div class="karte liste">{W.map(t => <Zeile key={t} pfeil onClick={() => geh({ k: 'thema', t })} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={`${Math.abs(S.trend[t]) >= .3 ? 'Viele denken' : 'Einige denken'} jetzt ${S.trend[t] < 0 ? 'linker' : 'rechter'}`} rechts={<span class={cx('windp', S.trend[t] < 0 && 'l')}><Ico n="weiter" s={20} w={2.6} /></span>} />)}</div></>}
    <div class="tafel zweier">{K.map(k => <Kachel key={k} i={k} n={k === 'stimmung' ? 'Stimmung anheizen' : 'Für Demokratie werben'} matt={!!E.darf(S, me, k, {})} onClick={() => geh({ k: 'vorhaben', v: k })} />)}</div></Blatt>;
}

// ---------- Köpfe ----------
const LFARBE = ['schlecht', 'leise', 'gut'];
export const KopfZeile = ({ k, onClick, rechts }) => { const V = E.KOPF[k.art], l = E.launeVon(k); return <Zeile pfeil={!!onClick} onClick={onClick} links={<span class="kopfi"><Ico n={V.ico} s={21} /></span>} titel={k.name} text={<>{V.name}{k.t ? `, ${TOPICS[k.t].name}` : ''}<br /><span class={LFARBE[l]}>{E.LAUNE[l]}</span></>} rechts={rechts || <span class="wertr"><Wert n={k.wert} /></span>} />; };
const Wert = ({ n }) => <span class="sterne klein" aria-label={`Bekanntheit ${n} von 3`}>{[1, 2, 3].map(i => <i key={i} class={i <= n ? 'an' : ''}><Ico n="stern" s={13} /></i>)}</span>;
export function Koepfe({ S, me, geh, ...b }) {
  const K = me.koepfe || [], a = ['talent', 'spitze'].filter(k => E.sichtbar(S, me, k)); return <Blatt titel="Eure Köpfe" voll tief {...b}>{me.chef && <p>An der Spitze: <b>{me.chef}</b></p>}{K.length ? <div class="karte liste">{K.map(k => <KopfZeile key={k.id} k={k} />)}</div> : <p class="mittig">Außer eurer Spitze kennt man gerade niemanden.</p>}<p class="leise mittig">Sie helfen jede Woche mit. Wer unzufrieden ist, lässt sich leicht abwerben. Alle Namen sind erfunden.</p><div class="tafel zweier">{a.map(k => <Kachel key={k} i={k} n={k === 'talent' ? 'Talent aufbauen' : 'Neue Spitze'} matt={!!E.darf(S, me, k, {})} onClick={() => geh({ k: 'vorhaben', v: k })} />)}</div><Mehr t="Was sie können">{<div class="karte liste erkl">{Object.values(E.KOPF).map(V => <Zeile key={V.name} links={<span class="kopfi"><Ico n={V.ico} s={21} /></span>} titel={V.name} text={V.kann} />)}</div>}</Mehr></Blatt>;
}
export function RivaleKoepfe({ S, me, id, geh, ...b }) {
  const q = P(S, id), K = q.koepfe || [], c = k => E.reiz(S, me, q, k); return <Blatt titel={`Köpfe von ${q.short}`} voll tief {...b}><p>Tippt jemanden an, um die Person für euch zu gewinnen.</p>{K.length ? <div class="karte liste">{K.map(k => <KopfZeile key={k.id} k={k} onClick={() => { sfx.an(); geh({ k: 'vorhaben', v: 'abwerben', vor: { q: id, kopf: k.id } }); }} rechts={<span class={cx('wertr', c(k) > .58 ? 'gut' : c(k) > .3 ? 'mittel' : 'schlecht')}><small>{E.chanceText(c(k))}</small></span>} />)}</div> : <p class="mittig">Dort kennt man gerade niemanden.</p>}</Blatt>;
}

// ---------- Wählerwanderung ----------
export function Wanderung({ S, me, geh, ...b }) {
  const W = me.wand || [], mx = Math.max(1, ...W.map(x => Math.abs(x[1]))), z = W.reduce((a, x) => a + x[1], 0), n = v => Math.abs(v) >= 1000 ? komma(Math.abs(v) / 1000) + ' Mio.' : Math.abs(v) + '.000';
  return <Blatt titel="Wählerwanderung" voll tief {...b}>{W.length ? <><div class="kontok"><b class={z < 0 ? 'schlecht' : 'gut'}>{z < 0 ? '−' : '+'}{n(z)}</b><p>Menschen seit {S.wahlNr ? 'der letzten Wahl' : 'dem Start'}</p></div><div class="karte liste">{W.map(([k, v]) => { const p = k !== 'nicht' && P(S, k); return <Zeile key={k} pfeil={!!p} onClick={p ? () => geh({ k: 'rivale', id: k }) : null} klasse="pz" links={p ? <PIcon p={p} s={36} /> : <span class="ik"><Ico n="nichtw" /></span>} titel={`${v > 0 ? 'Von' : 'An'} ${p ? wer(p) : 'Nichtwähler'}`} text={<Balken v={Math.abs(v) / mx * 100} farbe={v > 0 ? 'var(--gruen)' : 'var(--rot)'} />} rechts={<span class={cx('wertr', v > 0 ? 'gut' : 'schlecht')}>{v > 0 ? '+' : '−'}{n(v)}</span>} />; })}</div></> : <p class="mittig">Noch hat sich wenig bewegt.</p>}<div class="tafel zweier"><Kachel i="zielwerb" n="Wähler abwerben" onClick={() => geh({ k: 'vorhaben', v: 'zielwerb', vor: W.length && W.at(-1)[1] < 0 && W.at(-1)[0] !== 'nicht' ? { q: W.at(-1)[0] } : undefined })} /><Kachel i="nichtw" n="Nichtwähler holen" onClick={() => geh({ k: 'vorhaben', v: 'nichtw' })} /></div></Blatt>;
}

// ---------- Eure Geschichte ----------
export function Chronik({ S, me, geh, ...b }) {
  const [t, setT] = useState('wir'), A = S.chronik || [], L = [...(t === 'wir' ? A.filter(x => x.p === me.id || x.q === me.id || x.k === 'btw' || x.k === 'start') : A)].reverse();
  return <Blatt titel="Geschichte" voll tief {...b}><Seg label="Ansicht" wert={t} set={setT} opts={[['wir', 'Eure Partei'], ['alle', 'Das ganze Land']]} /><ol class="chron">{L.map((x, i) => <li key={i}><span class={cx('ik', x.p === me.id && 'fokus')}><Ico n={x.k === 'plan' ? 'plan2' : x.k} s={18} /></span><div><small>{E.tagText(S, x.w)}</small><b>{x.k === 'btw' ? `${x.text}: ${komma(x.erg[me.id] || 0)} %` : x.text}</b></div></li>)}</ol></Blatt>;
}

// ---------- Warum steigen oder fallen wir? ----------
const WART = { verblasst: ['uhr', 'Ältere Auftritte verblassen'], angriff: ['kritik', 'Angriff'], antwort: ['ev_leben', 'Eure Antwort'] };
export const warumTitel = (S, x) => !x ? '' : x.k === 'andere' ? `${P(S, x.von)?.short || 'Andere'} gewinnt gerade dazu` : GRUND[x.k]?.[0] || (x.k === 'antwort' ? 'Eure Antwort kam nicht gut an' : `${VORHABEN[x.k]?.name.replace('\u00AD', '') || 'Ein Auftritt'} kam nicht gut an`);
export function Warum({ S, me, geh, ...b }) { // Was hat die Umfrage bewegt, und was hilft?
  const B = me.bilanz, L = B?.L || [], st = v => { const a = Math.abs(v); return a > 2.4 ? 3 : a > .9 ? 2 : 1; }, H = S.history || [], vor = H.length > 5 ? H.at(-5)?.p?.[me.id] : null, vier = vor == null ? null : Math.round((me.poll - vor) * 10) / 10, minus = L.filter(x => x.s < 0), plus = L.filter(x => x.s > 0);
  const Ein = ({ x }) => { const G = GRUND[x.k], W = WART[x.k], n = VORHABEN[x.k]?.name.replace('\u00AD', ''), q = x.von && P(S, x.von), titel = x.k === 'andere' && q ? `${q.short} gewinnt gerade dazu` : x.k === 'angriff' ? `Angriff von ${q?.short || 'anderen'}` : x.k === 'antwort' ? 'Eure Antwort' + (x.n ? `: ${x.n}` : '') : G ? G[0] : W ? W[1] : x.l && x.l !== '*' ? `${n} in ${LAENDER[x.l].name}` : n || 'Auftritt';
    return <div class="zeile warumz"><span class="ik"><Ico n={{ andere: 'gegner', heimat: 'leute', lage: 'land', amt: 'staat', krieg: 'verteidigung' }[x.k] || (W ? W[0] : x.k)} /></span><span class="zt"><b>{titel}</b><span>{x.k === 'andere' && x.n ? `${x.n}. ` : ''}{x.s > 0 ? x.t ? `Bei „${TOPICS[x.t].name}“ kam das gut an.` : 'Das kam gut an.' : wasHilft(x)}</span></span><span class={cx('pfeile', x.s > 0 ? 'gut' : 'schlecht')} aria-label={x.s > 0 ? 'hat geholfen' : 'hat geschadet'}>{Array.from({ length: st(x.s) }, (_, j) => <Ico key={j} n={x.s > 0 ? 'hoch' : 'runter'} s={16} w={3} />)}</span></div>; };
  const E1 = engpass(S, me)[0], frei = E.plaetze(me) - me.proj.length;
  return <Blatt titel="Warum?" voll tief {...b}>{B && <div class="lage3"><span><b class={B.d > .05 ? 'gut' : B.d < -.05 ? 'schlecht' : ''}>{vz(B.d, 1)}</b>letzte Woche</span>{vier != null && <span><b class={vier > .05 ? 'gut' : vier < -.05 ? 'schlecht' : ''}>{vz(vier, 1)}</b>in vier Wochen</span>}<span><b>{komma(me.poll)}</b>Prozent jetzt</span></div>}
    {minus.length > 0 && <><h3 class="absatz">Das hat Stimmen gekostet</h3><div class="karte liste">{minus.map((x, i) => <Ein key={i} x={x} />)}</div></>}
    {plus.length > 0 && <><h3 class="absatz">Das hat geholfen</h3><div class="karte liste">{plus.map((x, i) => <Ein key={i} x={x} />)}</div></>}
    {!L.length && <p class="mittig">Diese Woche ist nichts Großes passiert. Kleine Schwankungen sind normal.</p>}
    <h3 class="absatz">Was jetzt hilft</h3><div class="karte liste">{E1 && <Zeile pfeil onClick={() => geh({ k: 'helfen', code: E1[0] })} links={<span class="ik"><Ico n="idee" /></span>} titel={E1[1]} text={E1[2]} />}<Zeile pfeil onClick={() => geh({ k: 'planen' })} links={<span class="ik"><Ico n="planen" /></span>} titel={frei > 0 ? `${frei} ${frei === 1 ? 'Platz ist' : 'Plätze sind'} frei` : 'Euer Team ist ausgelastet'} text={frei > 0 ? 'Ein neuer Auftritt gleicht vieles aus.' : 'Wartet ab, was die laufenden Sachen bringen.'} /></div></Blatt>;
}
