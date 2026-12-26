// Politivo – Aufstieg, Charakter der Partei und Regeln der Runde (neu in 8)
import { h, Fragment } from 'preact';
import { useState } from 'preact/hooks';
import * as E from './engine.js';
import { GROUPS, GROUP_KEYS as GK, LAENGEN, STUFEN } from './data.js';
import { DICHTE } from './takt.js';
import { Ico, Zeile, Blatt, Balken, Mehr, cx } from './teile.jsx';
import { sfx } from './ton.js';

const Absatz = ({ t, rechts }) => <h3 class="absatz">{t}{rechts}</h3>;
// ---------- Aufstieg ----------
export function Aufstieg({ S, me, geh, ...b }) {
  const L = E.leiter(S, me), N = E.naechstes(S, me), i = E.stufe8(S, me); return <Blatt titel="Aufstieg" voll tief {...b}>{N ? <><div class="fkopf"><span class="ik gross"><Ico n={N.X.ico} s={30} /></span><b>{N.X.name}</b><p>{N.X.text}</p></div><Absatz t="Zwei von drei Zielen genügen" rechts={<span class="leise">{N.fertig} geschafft</span>} />
    <div class="karte liste">{N.o.map(o => <Zeile key={o.z.t} links={<span class={cx('ik', o.ok && 'lilak')}><Ico n={o.ok ? 'ok' : 'mission'} /></span>} titel={o.z.t} text={o.ok ? <span class="gut">Geschafft</span> : <><Balken v={o.v} farbe="var(--akzent2)" />{o.z.tipp}</>} rechts={o.b > 1 && !o.ok ? <span class="wertr">{Math.floor(o.a)}/{o.b}</span> : null} />)}</div><p class="leise mittig">Belohnung: +{N.X.lohn} Einfluss und 4 Erfahrung.</p></> : <div class="fkopf"><span class="ik gross"><Ico n="pokal" s={30} /></span><b>Ganz oben</b><p>Mehr kann man kaum erreichen.</p></div>}
    <Absatz t="Der ganze Weg" /><div class="karte liste">{L.map((X, j) => <Zeile key={X.k} klasse={j > i && 'blass'} links={<span class={cx('nr', j < i && 'ok')}>{j < i ? <Ico n="ok" s={16} w={3} /> : j + 1}</span>} titel={X.name} />)}</div></Blatt>;
}
// ---------- Charakter ----------
const ZIEL = 'Um wen kümmert ihr euch zuerst?';
export const charText = c => { const n = E.CK.filter(k => c?.[k]).map(k => E.CHAR[k].o[c[k]].name); return n.length ? n.slice(0, 2).join(', ') : 'Noch offen'; };
export function CharWahl({ c, set }) { // Eine Frage pro Seite
  const [k, setK] = useState(null), L = c.linien || []; const auf = z => { sfx.tab(); setK(z); };
  return <><div class="karte liste">{E.CK.map(z => { const O = E.CHAR[z].o[c[z]]; return <Zeile key={z} pfeil onClick={() => auf(z)} links={<span class={cx('ik', O && 'lilak')}><Ico n={O?.ico || 'hilfe'} /></span>} titel={E.CHAR[z].frage} text={O ? O.name : 'Antippen'} />; })}<Zeile pfeil onClick={() => auf('ziel')} links={<span class={cx('ik', c.ziel && 'lilak')}><Ico n={c.ziel ? 'volk' : 'hilfe'} /></span>} titel={ZIEL} text={c.ziel ? GROUPS[c.ziel].name : 'Antippen'} /><Zeile pfeil onClick={() => auf('linien')} links={<span class={cx('ik', L.length && 'lilak')}><Ico n={L.length ? 'garantie' : 'hilfe'} /></span>} titel="Was würdet ihr nie tun?" text={L.length ? L.map(l => E.LINIE[l].name).join(', ') : 'Antippen, bis zu zwei'} /></div>
    {k && k !== 'ziel' && k !== 'linien' && <Blatt titel={E.CHAR[k].name} voll zu={() => setK(null)}><p>{E.CHAR[k].frage}</p>{Object.entries(E.CHAR[k].o).map(([o, V]) => <button type="button" key={o} class={cx('karte cwahl', c[k] === o && 'an')} aria-pressed={c[k] === o} onClick={() => { sfx.an(); set({ ...c, [k]: c[k] === o ? undefined : o }); setK(null); }}><span class="cw1"><Ico n={V.ico} s={24} /><b>{V.name}</b>{c[k] === o && <Ico n="ok" s={20} w={3} />}</span><span class="cw2">{V.text}</span><span class="cw3 gut"><Ico n="hoch" s={16} w={3} />{V.gut}</span><span class="cw3 schlecht"><Ico n="runter" s={16} w={3} />{V.mies}</span></button>)}</Blatt>}
    {k === 'ziel' && <Blatt titel="Zielgruppe" voll zu={() => setK(null)}><p>{ZIEL} Diese Menschen hören euch besser zu, alle anderen ein kleines bisschen weniger.</p><div class="karte liste">{GK.map(g => <Zeile key={g} wahl an={c.ziel === g} onClick={() => { sfx.an(); set({ ...c, ziel: c.ziel === g ? undefined : g }); setK(null); }} links={<span class="ik"><Ico n={g} /></span>} titel={GROUPS[g].name} />)}</div></Blatt>}
    {k === 'linien' && <Blatt titel="Rote Linien" voll zu={() => setK(null)} unten={<button type="button" class="knopf" onClick={() => setK(null)}>Fertig</button>}><p>Versprechen an euch selbst. Haltet ihr sie, vertraut man euch mehr. Brecht ihr sie, ist das Vertrauen weg.</p><div class="karte liste">{Object.entries(E.LINIE).map(([l, V]) => <Zeile key={l} wahl an={L.includes(l)} disabled={!L.includes(l) && L.length >= 2} onClick={() => { sfx.an(); set({ ...c, linien: L.includes(l) ? L.filter(x => x !== l) : [...L, l].slice(-2) }); }} titel={V.name} />)}</div></Blatt>}</>;
}
export function Charakter({ S, me, geh, ...b }) {
  const c = me.char || {}, K = E.CK.filter(k => c[k]), L = E.cLinien(me); return <Blatt titel="Euer Charakter" voll tief {...b}>{K.length ? <div class="karte liste schr">{K.map(k => { const V = E.CHAR[k].o[c[k]]; return <Zeile key={k} links={<span class="ik"><Ico n={V.ico} /></span>} titel={V.name} text={<><span class="gut">{V.gut}.</span> {V.mies}.</>} />; })}</div> : <p class="mittig">In dieser Runde habt ihr euch nicht festgelegt.</p>}{c.ziel && <><Absatz t="Zielgruppe" /><div class="karte liste"><Zeile links={<span class="ik"><Ico n={c.ziel} /></span>} titel={GROUPS[c.ziel].name} text="Hört euch besser zu" /></div></>}{L.length > 0 && <><Absatz t="Eure roten Linien" /><div class="karte liste">{L.map(l => <Zeile key={l} links={<span class="ik"><Ico n="garantie" /></span>} titel={E.LINIE[l].name} text="Gehalten" />)}</div></>}</Blatt>;
}
// ---------- Ausrichtung der Ideologie ----------
export function Richtung({ me, ab }) { const t = me.ideo?.t || 0, r = me.richt || [], [i, setI] = useState(null); return <><Absatz t="Eure Ausrichtung" /><div class="karte liste">{E.RICHT.map((X, j) => { const O = X.o[r[j]], frei = t >= X.ab; return <Zeile key={j} pfeil={frei && !O} klasse={!frei && !O && 'blass'} onClick={frei && !O ? () => { sfx.tab(); setI(j); } : null} links={<span class={cx('ik', O && 'lilak')}><Ico n={O?.ico || (frei ? 'hilfe' : 'umbau')} /></span>} titel={O ? O.name : X.frage} text={O ? `${O.gut}. ${O.mies}` : frei ? <span class="gut">Jetzt entscheiden</span> : `Ab ${X.ab} von 100 Überzeugung`} />; })}</div>{i != null && <Blatt titel={E.RICHT[i].frage} zu={() => setI(null)}>{Object.entries(E.RICHT[i].o).map(([o, V]) => <button type="button" key={o} class="karte cwahl" onClick={() => { sfx.stempel(); ab({ t: 'richt', i, k: o }); setI(null); }}><span class="cw1"><Ico n={V.ico} s={24} /><b>{V.name}</b></span><span class="cw2">{V.text}</span><span class="cw3 gut"><Ico n="hoch" s={16} w={3} />{V.gut}</span><span class="cw3 schlecht"><Ico n="runter" s={16} w={3} />{V.mies}</span></button>)}<p class="leise mittig">Gilt, bis ihr die Ideologie wechselt.</p></Blatt>}</>; }

// ---------- Regeln der Runde ----------
const n = x => ({ name: x.name, info: x.info }), map = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, n(v)]));
export const REGEL = {
  laenge: ['Länge', 'uhr', map(LAENGEN)], stufe: ['Schwierigkeit', 'druck', map(STUFEN)],
  start: ['Ausgangslage', 'balken', { echt: { name: 'Wie in echt', info: 'Alle so stark wie bei der Wahl 2025, mit echten Hochburgen und Landesregierungen.' }, klein: { name: 'Ihr klein', info: 'Ihr fangt bei wenigen Prozent an, die anderen sind so groß wie in echt.' }, gleich: { name: 'Alle gleich', info: 'Alle fangen gleich groß an.' } }],
  zahl: ['Parteien', 'partei', Object.fromEntries([5, 6, 7, 8, 10].map(z => [z, { name: `${z} Parteien`, info: z < 7 ? 'Übersichtlich, jede Stimme wiegt mehr.' : z < 9 ? 'So wie im echten Wahlkampf.' : 'Großes Gedränge, Mehrheiten sind schwer.' }]))],
  dichte: ['Ereignisse', 'blitz', map(DICHTE)],
  dikt: ['Diktatur', 'regime', { an: { name: 'Möglich, es geht weiter', info: 'Wer die Macht an sich reißt, muss sie auch behalten. Alle anderen leisten Widerstand.' }, ende: { name: 'Gewinnt nach 20 Wochen', info: 'Hält sich eine Diktatur 20 Wochen, hat sie die Runde gewonnen.' }, aus: { name: 'Nicht möglich', info: 'Niemand kann die Demokratie abschaffen.' } }],
  sturz: ['Ein Regime stürzen', 'widerstand', { leicht: { name: 'Leichter', info: 'Der Widerstand wächst schnell.' }, normal: { name: 'Normal', info: 'Schwer, aber zusammen gut zu schaffen.' }, schwer: { name: 'Schwer', info: 'Dauert lange und klappt nur, wenn alle an einem Strang ziehen.' } }],
  krieg: ['Krieg und Bürgerkrieg', 'verteidigung', { an: { name: 'Möglich', info: 'Ein Regime kann Kriege anfangen, der Widerstand kann zu den Waffen greifen.' }, aus: { name: 'Ausgeschaltet', info: 'Alles läuft ohne Waffen.' } }],
};
export function Optionen({ set, einst, zu, solo }) {
  const [k, setK] = useState(null); if (k) { const [t, , O] = REGEL[k]; return <Blatt titel={t} zu={zu} zurueck={() => setK(null)}><div class="karte liste schr">{Object.entries(O).map(([v, x]) => <Zeile key={v} wahl an={String(set[k]) === v} onClick={() => { sfx.an(); einst({ [k]: k === 'zahl' ? +v : v }); setK(null); }} titel={x.name} text={x.info} />)}</div></Blatt>; }
  const Z = z => { const [t, ico, O] = REGEL[z]; return <Zeile key={z} pfeil onClick={() => { sfx.tab(); setK(z); }} links={<span class="ik"><Ico n={ico} /></span>} titel={t} text={O[set[z]]?.name} />; };
  return <Blatt titel="Optionen" voll zu={zu}><Absatz t="Die Runde" /><div class="karte liste">{['laenge', 'stufe', 'start', 'zahl', 'dichte'].map(Z)}</div><Absatz t="Was möglich ist" /><div class="karte liste">{['dikt', ...(set.dikt === 'aus' ? [] : ['sturz']), 'krieg'].map(Z)}</div></Blatt>;
}
