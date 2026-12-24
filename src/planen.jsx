// Politivo – Planen: ein Vorhaben aussuchen, festlegen und starten
import { h, Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK, INDICATORS, IND_KEYS as IK, LAWS } from './data.js';
import { LAENDER } from './karte.js';
import { VORHABEN, KATS, UMFANG, TON, ORTE } from './vorhaben.js';
import { verstehe, erklaer } from './sprache.js';
import { Ico, PIcon, Zeile, Seg, Blatt, Karte, Balken, Regler, LandWirkung, hell, komma, geld, cx } from './teile.jsx';
import { P, wer, wochen, fuehrung, Sterne, Echo, naehe } from './gemeinsam.jsx';
import { Urni } from './helfer.jsx';
import { sfx } from './ton.js';

const felder = k => VORHABEN[k].felder.map(f => f.replace('?', ''));
export function anfang(S, me, k, vor = {}) { // sinnvolle Vorauswahl, damit man nur ändern muss, was man ändern will
  const F = felder(k), x = {}, geg = [...S.parties].filter(q => q.id !== me.id).sort((a, b) => b.poll - a.poll)[0];
  if (F.includes('l')) x.l = me.heimat; if (F.includes('t')) x.t = me.focus[0]; if (F.includes('ton')) x.ton = k === 'talk' ? 'nah' : 'sach'; if (F.includes('ort')) x.ort = 'platz'; if (F.includes('kurs')) x.kurs = {}; if (k === 'verband') x.g = [...GK].sort((a, b) => S.sup[b][me.id] - S.sup[a][me.id])[0]; if (F.includes('m')) x.m = IK.find(m => S.gov?.min[m] === me.id); if (VORHABEN[k].felder.includes('q')) x.q = geg?.id;
  for (const f in vor) if (F.includes(f)) x[f] = vor[f]; if (F.includes('n')) { x.n = 1; if (E.kosten(S, me, k, x) > Math.max(0, me.money) * .6) x.n = 0; } return x;
}

export function Planen({ S, me, zu, zurueck, geh, kat, setKat, vor }) {
  const frei = E.plaetze(me) - me.proj.length, L = Object.keys(VORHABEN).filter(k => VORHABEN[k].kat === kat && E.sichtbar(S, me, k));
  return <Blatt titel="Planen" zu={zu} zurueck={zurueck} voll><div class="lage3"><span><b class={frei ? '' : 'schlecht'}>{Math.max(0, frei)}</b>{frei === 1 ? 'Platz frei' : 'Plätze frei'}</span><span><b class={me.money < 0 ? 'schlecht' : ''}>{geld(me.money)}</b>Kasse</span><span><b class={me.kraft < 35 ? 'mittel' : ''}>{Math.round(me.kraft)} %</b>Kraft der Spitze</span></div>
    <div class="katw" role="tablist">{Object.entries(KATS).map(([k, n]) => <button type="button" role="tab" key={k} aria-selected={kat === k} onClick={() => { sfx.tab(); setKat(k); }}><Ico n={k} s={22} />{n}</button>)}</div>
    {frei <= 0 && <button type="button" class="karte vollz" onClick={() => { sfx.tab(); geh({ k: 'personal' }); }}><Ico n="lagen" s={22} /><span class="zt"><b>Euer Team ist ausgelastet</b><span>Wartet, bis etwas fertig ist, oder vergrößert das Kampagnenteam.</span></span><span class="pfeil"><Ico n="weiter" s={18} /></span></button>}
    <div class="karte liste">{L.map(k => { const V = VORHABEN[k], x = anfang(S, me, k, vor), nein = E.darf(S, me, k, {}), c = E.kosten(S, me, k, x); return <Zeile key={k} pfeil klasse={cx('vz', nein && (frei > 0 ? 'matt' : 'blass'))} onClick={() => { sfx.an(); geh({ k: 'vorhaben', v: k, vor }); }} links={<span class="ik"><Ico n={k} /></span>} titel={V.name} text={frei > 0 && nein || `${V.w ? wochen(V.w) : 'Bis zur Wahl'}${V.kraft ? `, ${V.kraft} Kraft` : ''}`} rechts={<span class="wertr">{c ? (V.felder.includes('n') || ['stand', 'tuer', 'rede', 'buero', 'petition'].includes(k) ? 'ab ' : '') + geld(V.felder.includes('n') ? E.kosten(S, me, k, { ...x, n: 0 }) : c) : 'gratis'}</span>} />; })}</div></Blatt>;
}

// ---------- Ein Vorhaben ----------
const W = ({ ico, name, wert, auf, rot }) => <Zeile pfeil onClick={() => { sfx.tab(); auf(); }} links={<span class="ik"><Ico n={ico} /></span>} titel={name} rechts={<span class={cx('wertr', rot && 'mittel')}>{wert}</span>} />;
export function Vorhaben({ S, me, k, vor, ab, probe, zu, zurueck, fertig, fest, sub0 }) {
  const V = VORHABEN[k], F = felder(k), [x, setX] = useState(() => ({ ...anfang(S, me, k, vor), ...(fest || {}) })), [sub, setSub] = useState(sub0 || null), [pr, setPr] = useState(null), nr = useRef(0), set = y => setX(z => ({ ...z, ...y })), key = JSON.stringify(x);
  useEffect(() => { const n = ++nr.current, t = setTimeout(() => probe(k, x).then(r => n === nr.current && setPr(r)), 160); return () => clearTimeout(t); }, [key, S.woche]);
  const fe = E.fehlt(k, x), nein = E.darf(S, me, k, x), c = E.kosten(S, me, k, x), sch = !pr && !fe && E.schaetzung(S, me, k, x), V2 = x.text ? verstehe(x.text, S.parties, me.id) : null, zurSub = () => setSub(null);
  if (sub) return <Wahl {...{ S, me, k, x, set, sub, zu }} zurueck={zurSub} />;
  const los = () => { sfx.stempel(); ab({ t: 'starte', k, x }); fertig(); };
  return <Blatt titel={V.name} zu={zu} zurueck={zurueck} voll tief unten={<button type="button" class="knopf" disabled={!!fe || !!nein} onClick={los}>{nein || (fe ? { t: 'Thema fehlt', l: 'Land fehlt', q: 'Partei fehlt', gesetz: 'Gesetz aussuchen', m: 'Ministerium fehlt' }[fe] || 'Es fehlt noch etwas' : `Starten${c ? `, ${geld(c)}` : ''}`)}</button>}>
    <div class="vkopf"><span class="ik gross"><Ico n={k} s={30} /></span><p>{V.desc}</p></div>
    <div class="karte liste felder">
      {F.includes('l') && <W ico="land" name="Wo" wert={x.l === '*' ? 'Bundesweit' : LAENDER[x.l]?.name || 'Aussuchen'} auf={() => setSub('l')} />}
      {F.includes('q') && k !== 'presse' && k !== 'talk' && k !== 'social' && k !== 'stunde' && <W ico="gegner" name="Gegen" wert={x.q ? P(S, x.q).short : 'Aussuchen'} auf={() => setSub('q')} />}
      {F.includes('t') && <W ico={x.t || 'hilfe'} name="Thema" wert={V2?.t ? TOPICS[V2.t].name : TOPICS[x.t]?.name || 'Aussuchen'} auf={() => setSub('t')} />}
      {F.includes('g') && <W ico="volk" name="Zielgruppe" wert={x.g ? GROUPS[x.g].name : 'Alle'} auf={() => setSub('g')} />}
      {F.includes('gesetz') && <W ico="gesetz" name="Gesetz" wert={x.gesetz ? LAWS[x.gesetz.t][x.gesetz.l - 1].name : 'Aussuchen'} rot={!x.gesetz} auf={() => setSub('gesetz')} />}
      {F.includes('m') && <W ico={x.m || 'staat'} name="Ministerium" wert={x.m ? INDICATORS[x.m].min : 'Aussuchen'} auf={() => setSub('m')} />}
      {F.includes('kurs') && <W ico="kurs" name="Programm ändern" wert={Object.keys(x.kurs).length ? Object.keys(x.kurs).map(t => TOPICS[t].name).join(', ') : 'Nein'} auf={() => setSub('kurs')} />}
      {F.includes('text') && <W ico="stift" name="Eigene Worte" wert={x.text ? `„${x.text.slice(0, 16)}${x.text.length > 16 ? '…' : ''}“` : 'Ohne'} auf={() => setSub('text')} />}
      {F.includes('n') && <div class="segz"><Seg label="Umfang" wert={x.n} set={n => set({ n })} opts={UMFANG.map((n, i) => [i, n])} /></div>}
      {F.includes('ort') && <div class="segz"><Seg label="Ort" wert={x.ort} set={ort => set({ ort })} opts={Object.entries(ORTE)} /></div>}
      {F.includes('ton') && !x.text && <div class="segz"><Seg label="Ton" wert={x.ton} set={ton => { set({ ton }); if (ton === 'kritik' && F.includes('q') && !x.q) setSub('q'); }} opts={Object.entries(TON).filter(([t]) => t !== 'kritik' || F.includes('q'))} /></div>}
      {x.ton === 'kritik' && !x.text && ['presse', 'talk', 'social', 'stunde'].includes(k) && <W ico="gegner" name="Wen" wert={x.q ? P(S, x.q).short : 'Aussuchen'} rot={!x.q} auf={() => setSub('q')} />}
    </div>
    {pr ? <Prognose pr={pr} me={me} genau={me.stab.analyse} /> : sch ? <div class={cx('karte schaetz', sch[2] > 0 ? 'plus' : sch[2] < 0 ? 'minus' : '')}><Ico n={sch[0]} s={22} /><b>{sch[1]}</b></div> : null}
    <p class="tippz"><Ico n="idee" s={18} /><span>{V.gut}</span></p>
  </Blatt>;
}
export const Prognose = ({ pr, me, genau }) => <div class="karte prognose"><div class="pkz"><span>Erwartete Wirkung{!genau && <small>grob, ohne Analyseteam</small>}</span><Sterne n={pr.sterne} s={22} /></div><Echo gut={pr.gut} mies={pr.mies} />{(pr.plus.length > 0 || pr.minus.length > 0) && <div class="pgr">{pr.plus.map(g => <span key={g} class="gut"><Ico n="daumen" s={15} w={2.4} />{GROUPS[g].kurz}</span>)}{pr.minus.map(g => <span key={g} class="schlecht"><Ico n="daumenab" s={15} w={2.4} />{GROUPS[g].kurz}</span>)}</div>}{pr.bruch && <p class="warnz"><Ico n="achtung" s={17} />Passt nicht zu eurem Programm</p>}</div>;

// ---------- Auswahlseiten ----------
function Wahl({ S, me, k, x, set, sub, zu, zurueck }) {
  const ok = y => { sfx.an(); set(y); zurueck(); }, B = (titel, inn, unten) => <Blatt titel={titel} zu={zu} zurueck={zurueck} voll tief unten={unten}>{inn}</Blatt>;
  if (sub === 'l') { const akt = VORHABEN[k].akt; return B('Wo?', <>{E.BUND.includes(k) && <button type="button" class={cx('karte bundz', x.l === '*' && 'an')} aria-pressed={x.l === '*'} onClick={() => ok({ l: '*' })}><Ico n="karte" /><b>Bundesweit</b><span>Überall, aber dünner</span></button>}<div class="feld klein"><Karte farbe={l => { const b = akt && E.gebunden(me, l) + akt > 1; return b ? ['#2c2c2e', 1] : [hell(me.color), .16 + Math.min(.8, S.states[l].sup[me.id] / 28)]; }} an={x.l !== '*' ? x.l : null} waehle={l => ok({ l })} zeichen={l => ({ zeit: S.states[l].lt <= 9 ? S.states[l].lt : 0, bueros: me.buero[l] })} /></div><p class="leise mittig">Je heller, desto mehr Zustimmung habt ihr dort. Rot: Wochen bis zur Landtagswahl.</p></>); }
  if (sub === 't') return B('Welches Thema?', <><div class="karte liste">{[...TK].sort((a, b) => S.themen[b] - S.themen[a]).map(t => <Zeile key={t} wahl an={x.t === t} onClick={() => ok({ t })} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={<span class="zweib"><span><i style={{ width: Math.min(100, S.themen[t] * 2.6) + '%', background: 'var(--orange)' }} /></span><span><i style={{ width: me.komp[t] + '%', background: 'var(--akzent2)' }} /></span></span>} />)}</div><p class="legz"><i style={{ background: 'var(--orange)' }} />Darüber redet das Land<i style={{ background: 'var(--akzent2)' }} />So viel traut man euch zu</p></>);
  if (sub === 'g') return B('Wen erreichen?', <div class="karte liste">{k !== 'verband' && <Zeile wahl an={!x.g} onClick={() => ok({ g: null })} links={<span class="ik"><Ico n="volk" /></span>} titel="Alle" />}{GK.map(g => <Zeile key={g} wahl an={x.g === g} onClick={() => ok({ g })} links={<span class="anteil"><b>{Math.round(GROUPS[g].w * 100 / 1.1)}</b>%</span>} titel={GROUPS[g].name} text={`Bei ihnen habt ihr ${komma(S.sup[g][me.id])} %`} />)}</div>);
  if (sub === 'q') return B('Gegen wen?', <div class="karte liste">{[...S.parties].filter(q => q !== me && q.id !== me.id).sort((a, b) => b.poll - a.poll).map(q => <Zeile key={q.id} wahl an={x.q === q.id} onClick={() => ok({ q: q.id })} links={<PIcon p={q} s={42} />} titel={wer(q)} text={E.frieden(S, me.id, q.id) ? <span class="mittel">Fairness-Abkommen</span> : me.mat[q.id] >= 1 ? `Material: ${Math.floor(me.mat[q.id])} von 4` : x.t ? `Bei ${TOPICS[x.t].name} ${q.komp[x.t] > me.komp[x.t] + 4 ? 'stärker' : q.komp[x.t] < me.komp[x.t] - 4 ? 'schwächer' : 'gleichauf'}` : null} rechts={<span class="wertr">{komma(q.poll)} %</span>} />)}</div>);
  if (sub === 'm') return B('Welches Ministerium?', <div class="karte liste">{IK.filter(m => S.gov?.min[m] === me.id).map(m => <Zeile key={m} wahl an={x.m === m} onClick={() => ok({ m })} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} text={<Balken v={S.land[m]} farbe={S.land[m] < 35 ? 'var(--rot)' : S.land[m] < 52 ? 'var(--orange)' : 'var(--gruen)'} />} rechts={<span class="wertr">{Math.round(S.land[m])}</span>} />)}</div>);
  if (sub === 'kurs') return <Kurs {...{ me, x, set, zu, zurueck }} />;
  if (sub === 'text') return <Text {...{ S, me, x, set, zu, zurueck }} />;
  return <Gesetz {...{ S, me, x, zu, zurueck, ok }} />;
}
function Kurs({ me, x, set, zu, zurueck }) {
  const n = Object.keys(x.kurs).length; return <Blatt titel="Programm ändern" zu={zu} zurueck={zurueck} voll tief unten={<button type="button" class="knopf" onClick={zurueck}>{n ? 'Übernehmen' : 'So lassen'}</button>}><p>Höchstens zwei Themen. Jeder Schwenk kostet Glaubwürdigkeit und sorgt für Unruhe in der Partei.</p><div class="karte themen">{TK.map(t => { const v = x.kurs[t] ?? me.pos[t], voll = n >= 2 && x.kurs[t] == null; return <div key={t} class={cx('themaz', voll && 'aus')}><div class="tk"><Ico n={t} /><b>{TOPICS[t].name}</b>{x.kurs[t] != null && <span class="mittel">geändert</span>}</div><Regler wert={v} set={l => { if (voll) return; const y = { ...x.kurs, [t]: l }; if (l === me.pos[t]) delete y[t]; set({ kurs: y }); }} label={TOPICS[t].name} /><p>{TOPICS[t].scale[v - 1]}</p></div>; })}</div></Blatt>;
}
function Text({ S, me, x, set, zu, zurueck }) {
  const [t, setT] = useState(x.text || ''), fertig = () => { set({ text: t.trim() }); zurueck(); };
  return <Blatt titel="Eigene Worte" zu={zu} zurueck={fertig} voll tief unten={<button type="button" class="knopf" onClick={fertig}>{t.trim() ? 'Übernehmen' : 'Ohne eigenen Text'}</button>}><Schreiben {...{ S, me, t, setT }} platz="Was sagt eure Spitze? Zum Beispiel: Wir bauen 400.000 Wohnungen im Jahr und deckeln die Mieten." /></Blatt>;
}
export function Schreiben({ S, me, t, setT, platz, frage }) { // Textfeld, dazu live, was die Leute heraushören
  const v = useMemo(() => t.trim() ? verstehe(t, S.parties, me.id) : null, [t]), L = v && !v.leer ? erklaer(v, TOPICS).filter(c => c.k !== 'kurs').concat(v.t && v.pos != null && Math.abs(v.pos - me.pos[v.t]) < 1 ? [{ k: 'ok', t: 'euer Programm', g: 1 }] : []) : [], q = v?.q && P(S, v.q), dreh = v?.t && v.pos != null && Math.abs(v.pos - me.pos[v.t]) >= 1.25;
  return <><textarea id="worte" class="worte" value={t} maxLength="280" rows="5" placeholder={platz} aria-label="Eigene Worte" onInput={e => setT(e.target.value)} /><div class="gehoert"><Urni s={46} rede /><div>{!t.trim() ? <p>Schreib, was du willst. Ich sage dir, was die Leute heraushören.</p> : v.leer || !L.length ? <p>Damit können die Leute noch wenig anfangen. Werd konkreter!</p> : <><p>Das hören die Leute heraus:</p><div class="hoert">{L.map(c => <span key={c.t} class={c.s ? 'schlecht' : c.g ? 'gut' : ''}><Ico n={c.k} s={16} />{c.t}</span>)}{q && <span class="mittel"><Ico n="gegner" s={16} />gegen {q.short}</span>}</div>{frage && v.t && v.t !== frage && <p class="mittel">Gefragt war nach {TOPICS[frage].name}.</p>}{dreh && <p class="mittel">Achtung, in eurem Programm steht etwas anderes.</p>}</>}</div></div></>;
}
function Gesetz({ S, me, x, zu, zurueck, ok }) {
  const [t, setT] = useState(x.gesetz?.t || null);
  if (!t) return <Blatt titel="Worum geht es?" zu={zu} zurueck={zurueck} voll tief><div class="karte liste">{[...TK].sort((a, b) => S.themen[b] - S.themen[a]).map(t => { const da = S.bills.some(b => b.topic === t); return <Zeile key={t} pfeil disabled={da} onClick={() => { sfx.an(); setT(t); }} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={da ? 'Liegt schon im Bundestag' : `Gilt: ${LAWS[t][Math.round(S.policy[t]) - 1].name}`} />; })}</div></Blatt>;
  return <Blatt titel={TOPICS[t].name} zu={zu} zurueck={() => setT(null)} voll tief><div class="gesetze">{E.lawOpts(S, t).map(l => { const b = { by: me.id, topic: t, lvl: l.lvl }, j = E.prognose(S, b), br = E.brauchtBr(b) ? E.brPrognose(S, b) : null, d = Math.abs(me.pos[t] - l.lvl), an = x.gesetz?.t === t && x.gesetz.l === l.lvl; return <button type="button" key={l.lvl} class={cx('karte gesetzk', an && 'an')} disabled={l.gilt} onClick={() => ok({ gesetz: { t, l: l.lvl } })}><b>{l.name}</b><p>{l.desc}</p><LandWirkung e={l.eff} /><span class="gfuss">{l.gilt ? <em class="leise">Gilt schon</em> : <><span class={j >= E.MEHRHEIT ? 'gut' : 'schlecht'}><Ico n="staat" s={15} />{j} Stimmen</span>{br != null && <span class={br >= 35 ? 'gut' : 'schlecht'}><Ico n="land" s={15} />Bundesrat {br}</span>}<span class={d < 1 ? 'gut' : d < 2 ? 'leise' : 'mittel'}>{d < 1 ? 'Euer Programm' : d < 2 ? 'Nah dran' : 'Gegen euer Programm'}</span></>}</span></button>; })}</div></Blatt>;
}
