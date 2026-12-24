// Politivo – die Spielansicht: Karte, Zentrale, Auswertung, Wahlabend, Koalition, Ende
import { h, Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK, GROUPS, INDICATORS, IND_KEYS as IK, AUFTRAG, VOLL, TAKTIK, ABT, AMT, LAWS, EVENTS, CARDS, DUELL, SITZE } from './data.js';
import { LAENDER, LAND_KEYS as LK, EW_SUMME } from './karte.js';
import { Ico, PIcon, Chip, Haken, Zeile, Seg, Wirkung, LandWirkung, Balken, Ringe, Tacho, Plenum, Karte, Zahl, sitzTeile, Blatt, Regler, Mini, ampel, hell, komma, tsd, geld, vz, cx } from './teile.jsx';
import { sfx } from './ton.js';

const leer = r => ({ round: r, card: null, votes: {}, law: null, teams: [], karten: [], bau: null, kurs: null, zuend: null, raus: false });
const lawOf = b => LAWS[b.topic][b.lvl - 1];
export const ichBin = p => p.human && !p.bot;
export const mon = S => E.monatName(S).split(' ')[0];
const naehe = d => Math.round(100 - d * 25);
const verh = r => r > 35 ? 'sehr gut' : r > 12 ? 'gut' : r > -12 ? 'neutral' : r > -35 ? 'angespannt' : 'schlecht';
const P = (S, id) => E.party(S, id), wer = p => ichBin(p) ? p.player : p.short;
const Stufen = ({ n, v, voll }) => <span class="stufen" aria-label={`${v} von ${n}`}>{Array.from({ length: n }, (_, i) => <i key={i} class={cx(i < v && 'voll', voll && i === v && 'neu')} />)}</span>;
export const missionText = (S, m) => ({ laender: `Regiere ${m.n} Länder`, land: `Regiere ${LAENDER[m.l]?.name}`, gruppe: `Platz 1 bei: ${GROUPS[m.g]?.name}`, akte: 'Zünde eine Akte', bueros: `${m.n} Büros bauen`, kaempfe: `${m.n} Länderkämpfe gewinnen`, vor: `Überhole ${P(S, m.p)?.short}`, umfrage: `${m.n} % in der Umfrage` })[m.k];
const fuehrung = (S, l) => { const L = [...S.parties].sort((a, b) => S.states[l].sup[b.id] - S.states[l].sup[a.id]); return [L[0], S.states[l].sup[L[0].id] - S.states[l].sup[L[1].id], L]; };
const landFarbe = S => l => { const [p, d] = fuehrung(S, l); return [hell(p.color), .42 + Math.min(.5, d / 16)]; };

// ---------- Monat planen ----------
export function Monat({ S, ich, ab, solo, entwurf, setEntwurf, berichtAuf, tab }) {
  const me = P(S, ich), plan = entwurf?.round === S.round ? { ...leer(S.round), ...entwurf } : leer(S.round), [blatt, setBlatt] = useState(null), [frage, setFrage] = useState(false), [ziel, setZiel] = useState(null);
  const set = x => setEntwurf({ ...plan, ...x }), fertig = me.ready, teams = E.teamsOf(S, me, plan), frei = teams - plan.teams.length, kasse = me.money - E.planKosten(S, me, plan), kmax = E.kartenMax(me), kfrei = kmax - plan.karten.length - (plan.zuend ? 1 : 0);
  const bills = S.bills.filter(b => me.seats > 0 || E.brauchtBr(b) && E.brStimmen(S, ich) > 0), kanz = S.gov?.kanzler === ich && !S.neuwahl && S.restMonate > 1;
  const post = [me.card && { k: 'karte', da: plan.card != null, ico: me.card === 'duell' ? 'talk' : 'achtung', t: me.card === 'duell' ? 'TV-Duell' : 'Entscheiden' }, bills.length > 0 && { k: 'wahl', da: bills.every(b => plan.votes[b.id]), ico: 'wahl', t: 'Abstimmen' }, kanz && { k: 'law', da: !!plan.law, ico: 'gesetz', t: 'Gesetz' }].filter(Boolean);
  const offen = [...post.filter(x => !x.da).map(x => x.t), frei > 0 && `${frei} ${frei === 1 ? 'Team' : 'Teams'} ohne Auftrag`].filter(Boolean);
  const absenden = () => { setFrage(false); sfx.hammer(); ab({ t: 'plan', plan: { ...plan, round: S.round } }); };
  const Q = { S, me, plan, set, fertig, teams, frei, kasse, kfrei, setBlatt, setZiel, ziel, post, bills, kanz, berichtAuf };
  useEffect(() => { // Eilmeldung zum Monatsanfang
    if (fertig || !me.card || plan.card != null) return; const t = setTimeout(() => { if (document.querySelector('.blattbg,.tour')) return; sfx.eil(); setBlatt({ k: 'karte' }); }, 900); return () => clearTimeout(t);
  }, [S.round]);
  useEffect(() => { if (S.round > 1 && !fertig) sfx.ziehen(0); }, [S.round]);
  const team = t => { if (E.teamKosten(S, me, t) > kasse) { sfx.ab(); return false; } sfx.team(); set({ teams: [...plan.teams, t] }); return true; };
  const spiele = (c, x = {}) => { sfx.karte(); set({ karten: [...plan.karten, { i: c.i, ...x }] }); };
  Object.assign(Q, { team, spiele });
  return <>{tab === 'karte' ? <Brett {...Q} /> : <main class="inhalt" key={tab}>{tab === 'zentrale' ? <Zentrale {...Q} /> : tab === 'staat' ? <Land {...Q} /> : <Parteien {...Q} />}</main>}
    {tab === 'karte' && <div class="cta">{fertig && !solo ? <div class="warte"><span>Warten auf {S.parties.filter(p => ichBin(p) && !p.ready).map(p => p.player).join(', ')}</span><button type="button" class="textknopf" onClick={() => ab({ t: 'offen' })}>Ändern</button></div> : ziel ? <button type="button" class="knopf grau" onClick={() => setZiel(null)}>Abbrechen</button> : <button type="button" class={cx('knopf', !offen.length && 'bereit')} onClick={() => offen.length ? setFrage(true) : absenden()}>{mon(S)} beenden</button>}</div>}
    {blatt?.k === 'karte' && <Entscheidung {...Q} zu={() => setBlatt(null)} />}
    {blatt?.k === 'wahl' && <Blatt titel="Abstimmung" zu={() => setBlatt(null)}>{bills.map(b => <Abstimmung key={b.id} {...{ S, me, b, v: plan.votes[b.id], fertig, set: v => { sfx.hammer(); set({ votes: { ...plan.votes, [b.id]: v } }); } }} />)}</Blatt>}
    {blatt?.k === 'law' && <Gesetz {...Q} titel="Euer Gesetz" zu={() => setBlatt(null)} nimm={x => { set({ law: x }); setBlatt(null); }} />}
    {blatt?.k === 'land' && <LandBlatt {...Q} l={blatt.l} zu={() => setBlatt(null)} />}
    {blatt?.k === 'hand' && <KartenBlatt {...Q} c={blatt.c} zu={() => setBlatt(null)} />}
    {blatt?.k === 'auftrag' && <Auftraege {...Q} zu={() => setBlatt(null)} />}
    {blatt?.k === 'mission' && <Blatt titel="Geheime Mission" zu={() => setBlatt(null)}><div class="leerzustand"><span class="ik riesig"><Ico n="mission" s={34} /></span><h3>{missionText(S, me.mission)}</h3><Balken v={100 * E.stand(S, me)[0] / E.stand(S, me)[1]} farbe="var(--akzent)" /><p>15 Einfluss und 30 T€. Die anderen kennen sie nicht.</p></div></Blatt>}
    {frage && <Blatt titel="Noch offen" zu={() => setFrage(false)} unten={<><button type="button" class="knopf grau" onClick={() => setFrage(false)}>Zurück</button><button type="button" class="knopf" onClick={absenden}>Beenden</button></>}><div class="karte liste">{offen.map(o => <Zeile key={o} titel={o} />)}</div></Blatt>}</>;
}

function Brett({ S, me, plan, set, fertig, teams, frei, kasse, kfrei, setBlatt, setZiel, ziel, post, spiele, team }) {
  const d = me.poll - me.last, ev = EVENTS[S.event], platz = E.ranking(S).indexOf(me) + 1, [a, b] = E.stand(S, me), dran = (l) => ziel ? (spiele(ziel, { s: l }), setZiel(null)) : (sfx.tipp(), setBlatt({ k: 'land', l }));
  return <main class="brett">
    <div class="status"><button type="button" class="stimm" onClick={() => setBlatt(null)} tabIndex="-1"><b><Zahl v={me.poll} /><small>%</small></b><em class={Math.abs(d) < .05 ? 'leise' : d > 0 ? 'gut' : 'schlecht'}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</em></button>
      <div class="miniringe"><Ringe w={[[me.aw, 'var(--r1)'], [me.trust, 'var(--r2)'], [me.unity, 'var(--r3)']]} s={46} /><ul><li style={{ '--f': 'var(--r1)' }}>Bekannt {Math.round(me.aw)}</li><li style={{ '--f': 'var(--r2)' }}>Vertrauen {Math.round(me.trust)}</li><li style={{ '--f': 'var(--r3)' }}>Einheit {Math.round(me.unity)}</li></ul></div>
      <button type="button" class="mknopf" aria-label="Geheime Mission" onClick={() => setBlatt({ k: 'mission' })}><Ico n="mission" s={20} /><small>{a}/{b}</small></button></div>
    <div class="feld"><Karte farbe={landFarbe(S)} ring={l => S.states[l].holder ? hell(P(S, S.states[l].holder).color) : 'transparent'} ziel={!!ziel} waehle={fertig ? null : dran} puls={l => S.states[l].lt <= 1}
      zeichen={l => ({ zeit: S.states[l].lt <= 2 ? S.states[l].lt : null, bueros: me.buero[l] || 0, teams: plan.teams.filter(t => t.s === l && t.o !== 'stoer').length + plan.teams.filter(t => t.s === l && t.o === 'stoer').length, fremd: S.parties.flatMap(p => (p.spaeh || []).filter(t => t.s === l).map(() => hell(p.color))) })} />
      {ziel ? <div class="hinweis">Tipp auf ein Land</div> : <><div class="ticker" key={S.round}><Ico n={Object.keys(ev.ind)[0] || 'news'} s={16} />{ev.title}</div><div class="post">{post.map(x => <button type="button" key={x.k} class={cx(x.da && 'da')} onClick={() => setBlatt({ k: x.k })}><Ico n={x.da ? 'ok' : x.ico} s={20} />{x.t}{!x.da && <i class="punkt" />}</button>)}</div>
        {me.fallen.length > 0 && <div class="fallen" aria-label={`${me.fallen.length} Fallen liegen aus`}>{me.fallen.map((f, i) => <span key={i}><Ico n={f} s={16} /></span>)}</div>}</>}</div>
    <div class="dock"><button type="button" class="teams" disabled={fertig} onClick={() => setBlatt({ k: 'auftrag' })} aria-label={`${frei} von ${teams} Teams frei. Weitere Aufträge`}>{Array.from({ length: teams }, (_, i) => <i key={i} class={i < plan.teams.length ? 'weg' : ''}><Ico n={plan.teams[i]?.o || 'volk'} s={15} w={2.4} /></i>)}</button><span class="geldrest"><Ico n="money" s={16} w={2.4} />{geld(kasse).replace(' T€', '')}<small>T€</small></span></div>
    <div class="hand">{me.hand.length === 0 && <p class="leise">Keine Karten</p>}{me.hand.map((c, i) => { const K = TAKTIK[c.k], g = plan.karten.find(x => x.i === c.i), kost = E.karteKosten(me, c.k), arm = kost > kasse && kost > 0; return <button type="button" key={c.i} class={cx('tkarte', K.typ, g && 'gespielt')} style={{ '--n': i }} disabled={fertig || !g && (kfrei <= 0 || arm)} onClick={() => { sfx.tipp(); g ? (sfx.ab(), set({ karten: plan.karten.filter(x => x !== g) })) : setBlatt({ k: 'hand', c }); }}><Ico n={c.k} s={26} w={1.9} /><b>{K.name}</b><small>{g ? (g.p && K.ziel === 'partei' ? P(S, g.p).short : g.s && K.ziel === 'land' ? g.s.toUpperCase() : 'gespielt') : kost ? kost + ' T€' : 'gratis'}</small></button>; })}</div></main>;
}

// ---------- Land antippen ----------
function LandBlatt({ S, me, l, plan, set, frei, kasse, zu, team, fertig }) {
  const L = LAENDER[l], st = S.states[l], [, , R] = fuehrung(S, l), hier = plan.teams.map((t, i) => ({ t, i })).filter(x => x.t.s === l), [voll, setVoll] = useState(false), pr = me.praes[l], passt = 1 - Math.abs(st.ideal - me.pos[st.thema]) / 4, top = R.filter(p => p !== me)[0], bk = E.bueroKosten(S, me), mx = Math.max(20, st.sup[R[0].id]), L4 = R.slice(0, 4); if (!L4.includes(me)) L4[3] = me;
  const ab = i => { sfx.ab(); set({ teams: plan.teams.filter((_, k) => k !== i) }); };
  return <Blatt titel={L.name} zu={zu}>
    <div class="landkopf"><span>{st.holder && <PIcon p={P(S, st.holder)} s={34} />}<small>regiert</small></span><span class={st.lt <= 2 ? 'mittel' : ''}><b>{st.lt}</b><small>{st.lt === 1 ? 'Monat' : 'Monate'} bis zur Wahl</small></span><span><b>{komma(100 * L.ew / EW_SUMME, 0)} %</b><small>der Wähler</small></span><span><b>{L.br}</b><small>Bundesrat</small></span></div>
    <div class="karte lstand">{L4.map(p => <div key={p.id} class={cx(p === me && 'ich')}><PIcon p={p} s={30} /><Balken v={st.sup[p.id] / mx * 100} farbe={hell(p.color)} /><b>{komma(st.sup[p.id])}</b></div>)}</div>
    <div class="karte lwerte"><span><small>Eure Präsenz</small><Balken v={pr * 10} farbe="var(--akzent)" /></span><span class={passt > .8 ? 'gut' : passt < .5 ? 'schlecht' : 'mittel'}><small>Thema hier</small><b><Ico n={st.thema} s={18} />{TOPICS[st.thema].name}</b></span>{me.abt.daten >= 1 && <span><small>Siegchance</small><b>{E.chance(S, l, me.id)} %</b></span>}</div>
    {hier.length > 0 && <div class="plan">{hier.map(({ t, i }) => <button type="button" key={i} disabled={fertig} onClick={() => ab(i)}><Ico n={t.o} s={17} />{t.o === 'stoer' ? `${P(S, t.p).short} stören` : t.o === 'wk' && t.voll ? 'Volle Kraft' : AUFTRAG[t.o].name}<Ico n="zu" s={14} w={2.6} /></button>)}</div>}
    <button type="button" class="karte schalter" aria-pressed={voll} onClick={() => { sfx.tab(); setVoll(!voll); }}><span><b>Volle Kraft</b><small>Doppelt so stark, +{VOLL} T€</small></span><i class={cx('sch', voll && 'an')} /></button>
    <div class="drei"><button type="button" class="kachel haupt" disabled={fertig || frei <= 0 || voll && VOLL > kasse} onClick={() => team({ o: 'wk', s: l, voll })}><Ico n="wk" s={26} /><b>Wahlkampf</b><small>{frei > 0 ? `${frei} frei` : 'kein Team frei'}</small></button>
      <button type="button" class="kachel" disabled={fertig || frei <= 0 || bk > kasse || (me.buero[l] || 0) + hier.filter(x => x.t.o === 'buero').length >= 3} onClick={() => team({ o: 'buero', s: l })}><Ico n="buero" s={26} /><b>Büro</b><small class="bz"><Stufen n={3} v={me.buero[l] || 0} />{bk} T€</small></button>
      <button type="button" class="kachel" disabled={fertig || frei <= 0 || voll && VOLL > kasse} onClick={() => team({ o: 'stoer', s: l, p: top.id, voll })}><Ico n="stoer" s={26} /><b>Stören</b><small>{top.short}</small></button></div></Blatt>;
}
// ---------- Karte ausspielen ----------
function KartenBlatt({ S, me, c, zu, spiele, setZiel }) {
  const K = TAKTIK[c.k], k = E.karteKosten(me, c.k), los = x => { spiele(c, x); zu(); };
  return <Blatt titel={K.name} zu={zu} unten={!K.ziel ? <button type="button" class="knopf" onClick={() => los({})}>{K.typ === 'falle' ? 'Auslegen' : 'Ausspielen'}</button> : K.ziel === 'land' ? <button type="button" class="knopf" onClick={() => { setZiel(c); zu(); }}>Land auf der Karte wählen</button> : null}>
    <div class={cx('grosskarte', K.typ)}><Ico n={c.k} s={54} w={1.6} /><p>{K.desc}</p><small>{k ? k + ' T€' : 'gratis'}</small></div>
    {K.ziel === 'partei' && <div class="karte liste">{S.parties.filter(p => p !== me).sort((a, b) => b.poll - a.poll).map(p => <Zeile key={p.id} pfeil onClick={() => los({ p: p.id })} links={<PIcon p={p} s={40} />} titel={wer(p)} text={c.k === 'leak' ? `Einheit ${Math.round(p.unity)}` : c.k === 'allianz' ? `Verhältnis ${verh(E.rel(S, me.id, p.id))}` : p.wandel && c.k === 'entlarven' ? <span class="gut">Hat gerade den Kurs gewechselt</span> : `Vertrauen ${Math.round(p.trust)}`} rechts={<span class="wertr">{komma(p.poll)} %</span>} />)}</div>}
    {K.ziel === 'gruppe' && <div class="karte liste">{[...S.groups].sort((a, b) => b.w - a.w).map(g => <Zeile key={g.id} pfeil onClick={() => los({ g: g.id })} titel={GROUPS[g.id].name} rechts={<span class="wertr">{Math.round(g.w * 100)} %</span>} />)}</div>}
    {K.ziel === 'thema' && <div class="karte liste">{TK.map(t => <Zeile key={t} pfeil onClick={() => los({ t })} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} rechts={me.focus.includes(t) && <Ico n="stern" s={16} />} />)}</div>}</Blatt>;
}
// ---------- Aufträge ohne Land ----------
function Auftraege({ S, me, plan, set, frei, kasse, team, zu }) {
  const [o, setO] = useState(null), nat = Object.keys(AUFTRAG).filter(a => AUFTRAG[a].wo !== 'land' && E.canDo(S, me, a)), weg = i => { sfx.ab(); set({ teams: plan.teams.filter((_, k) => k !== i) }); }, los = t => { if (team(t)) zu(); };
  if (o === 'akte') return <Blatt titel="Ermitteln gegen" zu={zu}><div class="karte liste">{S.parties.filter(p => p !== me).sort((a, b) => b.poll - a.poll).map(p => <Zeile key={p.id} pfeil onClick={() => los({ o: 'akte', p: p.id })} links={<PIcon p={p} s={40} />} titel={wer(p)} text={<Stufen n={4} v={Math.floor(me.akten[p.id] || 0)} />} rechts={<span class="wertr">{komma(p.poll)} %</span>} />)}</div></Blatt>;
  if (o === 'gesetz') return <Gesetz {...{ S, me }} titel="Eigenes Gesetz" zu={zu} nimm={x => los({ o: 'gesetz', t: x.t, l: x.l })} />;
  if (o === 'ressort') return <Blatt titel="Sofortprogramm" zu={zu}><div class="karte tachos">{IK.filter(m => S.gov.min[m] === me.id).map(m => <button type="button" key={m} onClick={() => los({ o: 'ressort', m })}><Tacho v={S.land[m]} n={m} name={INDICATORS[m].min} /></button>)}</div></Blatt>;
  return <Blatt titel="Aufträge" zu={zu}>{plan.teams.length > 0 && <div class="plan">{plan.teams.map((t, i) => <button type="button" key={i} onClick={() => weg(i)}><Ico n={t.o} s={17} />{t.s ? t.s.toUpperCase() : t.p ? P(S, t.p).short : AUFTRAG[t.o].name}<Ico n="zu" s={14} w={2.6} /></button>)}</div>}
    <p>{frei > 0 ? `Noch ${frei} frei. Wahlkampf macht ihr direkt auf der Karte.` : 'Alle Teams sind unterwegs.'}</p><div class="karte liste">{nat.map(a => { const A = AUFTRAG[a]; return <Zeile key={a} pfeil disabled={frei <= 0 || (A.cost || 0) > kasse || ['mv', 'innen', 'gesetz'].includes(a) && plan.teams.some(t => t.o === a)} onClick={() => A.wo ? setO(a) : los({ o: a })} links={<span class="ik"><Ico n={a} /></span>} titel={A.name} text={A.desc} rechts={A.cost && <span class="wertr">{A.cost} T€</span>} />; })}
      {S.gov && E.isGov(S, me.id) && S.gov.kanzler !== me.id && <Zeile wahl an={plan.raus} onClick={() => set({ raus: !plan.raus })} links={<span class="ik"><Ico n="austritt" /></span>} titel="Koalition verlassen" text="Ohne Mehrheit wackelt die Regierung." />}</div></Blatt>;
}

// ---------- Eilmeldung, TV-Duell, Abstimmung, Gesetz ----------
function Entscheidung({ S, me, plan, set, fertig, zu }) {
  if (me.card === 'duell') return <Duell {...{ me, plan, set, zu, fertig }} />; const C = CARDS[me.card];
  return <Blatt titel={C.title} zu={zu}><p>{C.text}</p><div class="karte liste">{C.opts.map((o, i) => <Zeile key={i} wahl an={plan.card === i} disabled={fertig} onClick={() => { sfx.an(); set({ card: i }); setTimeout(zu, 380); }} titel={o.label} text={<><Wirkung d={o.eff} gov={E.isGov(S, me.id)} />{o.risk && <span class="risiko"><Ico n="achtung" s={14} w={2.4} />{o.risk.text}</span>}</>} />)}</div></Blatt>;
}
const DICO = ['stoer', 'daten', 'verspr'];
function Duell({ me, plan, set, zu, fertig }) {
  const [w, setW] = useState(Array.isArray(plan.card) ? plan.card : []);
  return <Blatt titel="TV-Duell" zu={zu} unten={<button type="button" class="knopf" disabled={w.length < 3 || fertig} onClick={() => { sfx.an(); set({ card: w }); zu(); }}>Auf die Bühne</button>}><p>Drei Runden gegen alle. Was spielt ihr?</p><div class="runden">{[0, 1, 2].map(i => <button type="button" key={i} class={cx(w[i] != null && 'da')} onClick={() => setW(w.slice(0, i))} aria-label={`Runde ${i + 1}`}>{w[i] != null ? <Ico n={DICO[w[i]]} s={30} /> : i + 1}</button>)}</div>
    <div class="drei">{DUELL.opts.map((t, i) => <button type="button" key={t} class="kachel" disabled={w.length >= 3} onClick={() => { sfx.karte(); setW([...w, i]); }}><Ico n={DICO[i]} s={26} /><b>{t}</b><small>schlägt {DUELL.opts[[2, 0, 1][i]]}</small></button>)}</div></Blatt>;
}
function Abstimmung({ S, me, b, v, set, fertig }) {
  const by = P(S, b.by), mv = b.typ === 'mv', law = !mv && lawOf(b), dd = mv ? 0 : Math.abs(me.pos[b.topic] - b.lvl), prog = E.prognose(S, b), br = E.brauchtBr(b), bp = br && E.brPrognose(S, b), bi = br && E.brStimmen(S, me.id);
  return <section class="karte abstimmung"><div class="kopfz"><div class="vonz"><PIcon p={by} s={34} /><span class="leise">{mv ? 'Misstrauensvotum' : TOPICS[b.topic].name}</span></div><h3>{mv ? `${by.short} will ins Kanzleramt` : law.name}</h3>{!mv && <LandWirkung e={law.eff} />}{!mv && dd !== 1 && <p class={dd === 0 ? 'gut' : 'schlecht'}>{dd === 0 ? 'Steht in eurem Programm' : 'Gegen euer Programm'}</p>}{mv && <p>Wer Ja sagt, regiert mit.</p>}</div>
    <Seg label="Eure Stimme" wert={v} set={x => !fertig && set(x)} opts={[['ja', 'Ja'], ['nein', 'Nein'], ['enth', 'Enthalten']]} />
    <div class="prog"><span><small>Bundestag</small><Balken v={prog / SITZE * 100} farbe={prog >= E.MEHRHEIT ? 'var(--gruen)' : 'var(--orange)'} marke={50} /></span>{br && <span><small>Bundesrat{bi > 0 && <b> {bi} Stimmen von euch</b>}</small><Balken v={bp / 69 * 100} farbe={bp >= 35 ? 'var(--gruen)' : 'var(--orange)'} marke={50} /></span>}</div></section>;
}
function Gesetz({ S, me, titel, zu, nimm }) {
  const [T, setT] = useState(me.focus[0]);
  return <Blatt titel={titel} zu={zu}><div class="reiter">{TK.map(k => <button type="button" key={k} aria-pressed={T === k} aria-label={TOPICS[k].name} onClick={() => { sfx.tab(); setT(k); }}><Ico n={k} /></button>)}</div><h3 class="mittig">{TOPICS[T].name}</h3><div class="karte liste">{E.lawOpts(S, T).map(o => { const b = { by: me.id, topic: T, lvl: o.lvl }, bt = E.prognose(S, b) >= E.MEHRHEIT, br = !E.brauchtBr(b) || E.brPrognose(S, b) >= 35; return <Zeile key={o.lvl} disabled={o.gilt} pfeil={!o.gilt} onClick={() => { sfx.an(); nimm({ t: T, l: o.lvl }); }} titel={<>{o.name}{me.pos[T] === o.lvl && <span class="mein"><Ico n="stern" s={14} /></span>}</>} text={o.gilt ? 'Gilt schon' : <><LandWirkung e={o.eff} /><span class={bt && br ? 'gut' : 'schlecht'}>{!bt ? 'Keine Mehrheit' : !br ? 'Bundesrat dagegen' : 'Mehrheit steht'}</span></>} />; })}</div></Blatt>;
}

// ---------- Zentrale ----------
function Zentrale({ S, me, plan, set, fertig, kasse, kfrei, berichtAuf }) {
  const [b, setB] = useState(null), akt = Object.keys(me.akten).filter(id => P(S, id)), [kt, setKt] = useState(null), [kl, setKl] = useState(3);
  return <><section class="kacheln abt">{Object.keys(ABT).map(a => { const n = me.abt[a], k = E.abtKosten(me, a), an = plan.bau === a, arm = k != null && !an && k > kasse + (plan.bau ? E.abtKosten(me, plan.bau) : 0); return <button type="button" key={a} class={cx('kachel', an && 'an')} disabled={fertig || k == null || arm} onClick={() => { an ? sfx.ab() : sfx.bau(); set({ bau: an ? null : a }); }}><Ico n={a} s={26} w={1.8} /><b>{ABT[a].name}</b><Stufen n={3} v={n} voll={an} /><small class="besch">{k == null ? 'Voll ausgebaut' : ABT[a].stufen[n]}</small>{k != null && <small class="preis">{k} T€</small>}</button>; })}</section>
    <section class="karte liste">{akt.map(id => { const n = Math.floor(me.akten[id]), an = plan.zuend === id; return <Zeile key={id} disabled={fertig || n < 1 || !an && kfrei <= 0} onClick={() => { an ? sfx.ab() : sfx.falle(); set({ zuend: an ? null : id }); }} links={<PIcon p={P(S, id)} s={40} />} titel="Geheimakte" text={<Stufen n={4} v={n} />} rechts={<span class={cx('zuend', an && 'an')}>{an ? 'Scharf' : 'Zünden'}</span>} />; })}
      {me.fallen.length > 0 && <Zeile links={<span class="ik"><Ico n="abwehr" /></span>} titel="Fallen" rechts={<span class="wertr">{me.fallen.map(f => TAKTIK[f].name).join(', ')}</span>} />}
      <Zeile pfeil onClick={() => setB('kurs')} links={<span class="ik"><Ico n="kurs" /></span>} titel="Programm" rechts={plan.kurs && <span class="wertr">{TOPICS[plan.kurs.t].name}</span>} /><Zeile pfeil onClick={() => setB('volk')} links={<span class="ik"><Ico n="volk" /></span>} titel="Wähler" rechts={<span class="wertr">{Math.round(E.zufrieden(S))} % zufrieden</span>} />
      {me.spion && <Zeile pfeil onClick={() => setB('spion')} links={<span class="ik"><Ico n="maulwurf" /></span>} titel="Vom Maulwurf" rechts={<span class="wertr">{P(S, me.spion.id).short}</span>} />}{S.repMonat && <Zeile pfeil onClick={berichtAuf} links={<span class="ik"><Ico n="news" /></span>} titel="Letzter Bericht" />}</section>
    {b === 'kurs' && <Blatt titel="Programm" zu={() => setB(null)} unten={<button type="button" class="knopf" disabled={fertig || !kt || me.pos[kt] === kl} onClick={() => { sfx.an(); set({ kurs: { t: kt, l: kl } }); setB(null); }}>Kurs wechseln</button>}><p>Ein Wechsel pro Monat. Er kostet Vertrauen und Einheit.</p><div class="karte liste">{TK.map(k => <Fragment key={k}><Zeile onClick={() => { setKt(kt === k ? null : k); setKl(me.pos[k]); }} links={<span class={cx('ik', me.focus.includes(k) && 'fokus')}><Ico n={k} /></span>} titel={TOPICS[k].name} text={kt !== k && TOPICS[k].scale[me.pos[k] - 1]} rechts={<Mini ich={kt === k ? kl : me.pos[k]} />} />{kt === k && <div class="einschub"><Regler wert={kl} set={setKl} label={TOPICS[k].name} /><p>{TOPICS[k].scale[kl - 1]}</p></div>}</Fragment>)}</div></Blatt>}
    {b === 'volk' && <Waehler S={S} me={me} zu={() => setB(null)} />}
    {b === 'spion' && <Blatt titel={P(S, me.spion.id).short} zu={() => setB(null)}><h3>Mission</h3><p>{missionText(S, me.spion.mission)}</p><h3>Hand</h3><div class="plan">{me.spion.hand.map((k, i) => <span class="pl" key={i}><Ico n={k} s={17} />{TAKTIK[k].name}</span>)}</div></Blatt>}</>;
}
function Waehler({ S, me, zu }) {
  const [g, setG] = useState(null), G = g && S.groups.find(x => x.id === g), k = g && me.knows.includes(g);
  if (G) return <Blatt titel={GROUPS[g].name} zu={() => setG(null)}><div class="karte werte"><span>Anteil<b>{Math.round(G.w * 100)} %</b></span><span>Zu euch<b>{komma(G.sup[me.id])} %</b></span><span>Zufrieden<b style={{ color: ampel(G.sat) }}>{Math.round(G.sat)}</b></span></div>{k ? <div class="karte liste">{TK.map(t => ({ t, w: G.sal[t] * (1 + S.heat[t]) })).sort((a, b) => b.w - a.w).slice(0, 6).map(({ t }) => { const d = Math.abs(G.ideal[t] - me.pos[t]); return <Zeile key={t} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={TOPICS[t].scale[Math.round(G.ideal[t]) - 1]} rechts={<Mini ich={me.pos[t]} ideal={G.ideal[t]} farbe={d <= .75 ? 'var(--gruen)' : d >= 1.75 ? 'var(--rot)' : 'var(--orange)'} />} />; })}</div> : <div class="leerzustand"><Ico n="daten" s={34} w={1.6} /><p>Die Abteilung Daten findet heraus, was diese Gruppe will.</p></div>}</Blatt>;
  return <Blatt titel="Wähler" zu={zu}><div class="karte liste">{[...S.groups].sort((a, b) => b.w - a.w).map(x => <Zeile key={x.id} pfeil onClick={() => setG(x.id)} links={<i class="ampel" style={{ background: ampel(x.sat) }} />} titel={GROUPS[x.id].name} text={<Balken v={x.sup[me.id] * 2} farbe={hell(me.color)} />} rechts={<span class="wertr">{me.knows.includes(x.id) ? <Ico n="ok" s={16} /> : <Ico n="hilfe" s={16} />}</span>} />)}</div></Blatt>;
}

// ---------- Staat ----------
function Land({ S, me }) {
  const [b, setB] = useState(null), g = S.gov, H = S.parties.map(p => [p, E.brStimmen(S, p.id)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return <><section class="karte regkarte">{g ? <><Plenum teile={sitzTeile(S)} /><div class="regz">{E.govIds(S).map(id => <PIcon key={id} p={P(S, id)} s={id === g.kanzler ? 52 : 40} />)}</div><div class="druck"><span>Neuwahldruck<b>{Math.round(S.pressure)}</b></span><Balken v={S.pressure} farbe={S.pressure > 65 ? 'var(--rot)' : 'var(--orange)'} /></div></> : <div class="leerzustand"><Ico n="staat" s={34} w={1.6} /><p>Übergangsregierung bis zur Wahl</p></div>}</section>
    <section class="karte brat"><span>Bundesrat<b>Mehrheit ab 35</b></span><div class="brb">{H.map(([p, n]) => <i key={p.id} style={{ flex: n, background: hell(p.color) }}>{n > 5 ? n : ''}</i>)}</div><div class="brl">{H.map(([p, n]) => <span key={p.id}><PIcon p={p} s={28} />{n}</span>)}</div></section>
    <section class="karte tachos">{IK.map(k => <Tacho key={k} v={S.land[k]} n={k} name={INDICATORS[k].kurz} />)}</section>
    <section class="karte liste">{g && <Zeile pfeil onClick={() => setB('min')} links={<span class="ik"><Ico n="ressort" /></span>} titel="Ministerien" />}<Zeile pfeil onClick={() => setB('pol')} links={<span class="ik"><Ico n="gesetz" /></span>} titel="Geltende Politik" />{S.votes?.length > 0 && <Zeile pfeil onClick={() => setB('abst')} links={<span class="ik"><Ico n="wahl" /></span>} titel="Letzte Abstimmungen" />}</section>
    {b === 'min' && <Blatt titel="Ministerien" zu={() => setB(null)}><div class="karte liste"><Zeile links={<span class="ik"><Ico n="staat" /></span>} titel="Kanzleramt" text="+4 Einfluss pro Monat" rechts={<Chip p={P(S, g.kanzler)} />} />{IK.map(m => <Zeile key={m} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} text={AMT[m]} rechts={<Chip p={P(S, g.min[m])} />} />)}</div></Blatt>}
    {b === 'pol' && <Blatt titel="Geltende Politik" zu={() => setB(null)}><div class="karte liste">{TK.map(t => <Zeile key={t} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={TOPICS[t].scale[Math.round(S.policy[t]) - 1]} rechts={<Mini ich={me.pos[t]} ideal={S.policy[t]} farbe={me.color} />} />)}</div></Blatt>}
    {b === 'abst' && <Blatt titel="Abstimmungen" zu={() => setB(null)}>{S.votes.map(v => <VoteErg key={v.id} S={S} v={v} />)}</Blatt>}</>;
}
export const VoteErg = ({ S, v }) => { const W = w => Object.keys(v.v).filter(i => v.v[i] === w).map(i => <PIcon key={i} p={P(S, i)} s={30} />); return <div class="karte verg"><b>{v.typ === 'mv' ? 'Misstrauensvotum' : lawOf(v).name}</b><span class={v.ok ? 'gut' : 'schlecht'}>{v.ok ? 'angenommen' : v.br != null && v.br < 35 && v.sum.ja > v.sum.nein ? 'Bundesrat stoppt' : 'abgelehnt'}</span><span class="stim"><i style={{ flex: v.sum.ja || .001, background: 'var(--gruen)' }} /><i style={{ flex: v.sum.enth || .001, background: 'var(--fuell)' }} /><i style={{ flex: v.sum.nein || .001, background: 'var(--rot)' }} /></span>{v.br != null && <span class="stim duenn"><i style={{ flex: v.br || .001, background: 'var(--gruen)' }} /><i style={{ flex: 69 - v.br || .001, background: 'var(--rot)' }} /></span>}<div class="lager"><span>{W('ja')}</span><span>{W('nein')}</span></div></div>; };

// ---------- Parteien ----------
function Parteien({ S, me }) {
  const [id, setId] = useState(null), [sicht, setSicht] = useState('poll'), L = sicht === 'poll' ? [...S.parties].sort((a, b) => b.poll - a.poll) : E.ranking(S), p = id && P(S, id), mx = sicht === 'poll' ? Math.max(25, L[0].poll) : Math.max(1, L[0].points);
  return <><Seg label="Ansicht" wert={sicht} set={setSicht} opts={[['poll', 'Umfrage'], ['points', 'Einfluss']]} />
    <section class="karte liste ptliste">{L.map(q => { const d = q.poll - q.last, n = E.laenderVon(S, q.id).length; return <Zeile key={q.id} klasse={q.id === me.id && 'selbst'} onClick={() => { sfx.tipp(); setId(q.id); }} links={<PIcon p={q} s={42} />} titel={<>{ichBin(q) && q.id !== me.id ? q.player : q.short}{S.gov?.kanzler === q.id && <span class="krone"><Ico n="staat" s={15} /></span>}{n > 0 && <span class="krone"><Ico n="land" s={14} />{n}</span>}</>} text={<Balken v={(sicht === 'poll' ? q.poll : q.points) / mx * 100} farbe={hell(q.color)} marke={sicht === 'poll' ? 5 / mx * 100 : null} />} rechts={<span class="wertr">{sicht === 'poll' ? <>{komma(q.poll)}<small class={d > .05 ? 'gut' : d < -.05 ? 'schlecht' : ''}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</small></> : q.points}</span>} />; })}</section>
    {S.history.length > 2 && <section class="karte vk"><Verlauf S={S} me={me} /></section>}
    {p && <Blatt titel={p.name} zu={() => setId(null)}><div class="karte werte"><span>Bekannt<b>{Math.round(p.aw)}</b></span><span>Vertrauen<b>{Math.round(p.trust)}</b></span><span>Einheit<b>{Math.round(p.unity)}</b></span><span>Länder<b>{E.laenderVon(S, p.id).length}</b></span><span>Mitglieder<b>{tsd(p.members)}</b></span><span>Sitze<b>{p.seats}</b></span>{p.id !== me.id && <><span>Verhältnis<b>{verh(E.rel(S, me.id, p.id))}</b></span><span>Nähe<b>{naehe(E.dist(me, p))} %</b></span></>}</div>{me.akten[p.id] >= 1 && <div class="karte"><Zeile links={<span class="ik"><Ico n="akte" /></span>} titel="Eure Akte" rechts={<Stufen n={4} v={Math.floor(me.akten[p.id])} />} /></div>}<div class="karte liste">{TK.map(t => <Zeile key={t} links={<span class={cx('ik', p.focus.includes(t) && 'fokus')}><Ico n={t} /></span>} titel={TOPICS[t].name} text={TOPICS[t].scale[p.pos[t] - 1]} />)}</div></Blatt>}</>;
}
function Verlauf({ S, me }) {
  const H = S.history.slice(-24), W = 320, Hh = 110, mx = Math.max(8, ...H.flatMap(x => Object.values(x.p))) * 1.08, X = i => i / (H.length - 1) * (W - 6) + 3, Y = v => Hh - 4 - v / mx * (Hh - 10);
  const pf = id => H.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.p[id] || 0).toFixed(1)).join('');
  return <svg class="verlauf" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label="Umfrageverlauf"><line x1="0" x2={W} y1={Y(5)} y2={Y(5)} class="huerde" />{[...S.parties].sort((a, b) => (a.id === me.id) - (b.id === me.id)).map(p => <path key={p.id} d={pf(p.id)} stroke={hell(p.color)} pathLength="1" class={cx('linie', p.id === me.id && 'ich')} />)}</svg>;
}

// ---------- Auswertung: Schritt für Schritt auf der Karte ----------
function schritte(S, ich) {
  let fremd = 0, stoer = 0; const T = [];
  for (const x of S.show) {
    const wir = x.von === ich || x.ziel === ich || x.p === ich || x.neu === ich || x.alt === ich || x.an === ich || x.E?.some(e => e[0] === ich);
    if (x.k === 'kampf' && !wir || x.k === 'stoer' && !wir || x.k === 'boykott' || x.k === 'mission' && !wir || x.k === 'demo' && !wir && stoer++ > 0) continue;
    if (x.k === 'angriff' && !wir && fremd++ > 1) continue; if (x.k === 'wechsel' && !wir && T.filter(t => t.k === 'wechsel').length > 3) continue;
    T.push({ ...x, wir });
  }
  return T;
}
export function Auswertung({ S, ich, zu }) {
  const T = useMemo(() => schritte(S, ich), [S.repRound]), [i, setI] = useState(-1), x = T[i], me = P(S, ich), [farben, setF] = useState(() => Object.fromEntries(LK.map(l => { const w = S.show.find(y => y.k === 'wechsel' && y.s === l); return [l, hell(P(S, w ? w.von : E.fuehrt(S, l)).color)]; })));
  const weiter = () => i + 1 < T.length ? setI(i + 1) : zu();
  useEffect(() => { // Ton und Tempo je Schritt
    if (i < 0) { const t = setTimeout(weiter, 650); return () => clearTimeout(t); } if (!x) return zu();
    const gut = x.von === ich || x.neu === ich || x.an === ich;
    if (x.k === 'kampf') { sfx.kampf(); setTimeout(() => x.E[0][0] === ich ? sfx.sieg() : sfx.verlust(), 620); } else if (x.k === 'angriff') x.erg === 'ok' ? sfx.treffer() : x.erg === 'zurueck' ? sfx.falle() : sfx.abwehr(); else if (x.k === 'stoer') x.ok ? sfx.treffer() : sfx.abwehr(); else if (x.k === 'akte') sfx.akte(); else if (x.k === 'lt') { sfx.trommel(.8); setTimeout(() => gut ? sfx.tusch() : x.alt === ich ? sfx.buh() : sfx.sieg(), 850); } else if (x.k === 'wechsel') { sfx.wechsel(); setF(f => ({ ...f, [x.s]: hell(P(S, x.an).color) })); } else if (x.k === 'gesetz') sfx.hammer(); else if (x.k === 'mission') sfx.mission(); else if (x.k === 'neuwahl') sfx.eil(); else if (x.k === 'duell') x.L[0].p === ich ? sfx.tusch() : sfx.sieg(); else sfx.eil();
    const t = setTimeout(weiter, x.k === 'wechsel' ? 950 : x.k === 'lt' || x.k === 'duell' ? 3000 : x.k === 'akte' || x.k === 'neuwahl' ? 2600 : x.k === 'gesetz' ? 2400 : x.wir ? 2100 : 1600); return () => clearTimeout(t);
  }, [i]);
  if (!T.length) return null;
  return <div class="voll auswertung" onClick={weiter}><header class="leiste"><div class="kt"><h1>{S.repMonat.split(' ')[0]}</h1></div><button type="button" class="textknopf" onClick={e => { e.stopPropagation(); zu(); }}>Überspringen</button></header><div class="feld"><Karte farbe={l => [farben[l], x?.s && x.s !== l ? .3 : .75]} an={x?.s} puls={l => x?.s === l} /></div><div class="schritt" key={i}>{x && <Schritt S={S} x={x} ich={ich} />}</div><div class="fort">{T.map((_, k) => <i key={k} class={k <= i ? 'da' : ''} />)}</div></div>;
}
function Schritt({ S, x, ich }) {
  const p = id => <PIcon p={P(S, id)} s={54} />, Kopf = ({ t, c }) => <b class={cx('stitel', c)}>{t}</b>;
  if (x.k === 'kampf') { const m = x.E[0][1]; return <><Kopf t={`Kampf um ${LAENDER[x.s].name}`} /><div class="kampf">{x.E.slice(0, 4).map(([id, k], i) => <div key={id} class={cx(i === 0 && 'vorn')}><PIcon p={P(S, id)} s={40} /><span class="balken"><i style={{ '--z': k / m * 100 + '%', background: hell(P(S, id).color) }} /></span></div>)}</div><p class={x.E[0][0] === ich ? 'gut' : 'schlecht'}>{x.E[0][0] === ich ? 'Gewonnen!' : 'Verloren'}</p></>; }
  if (x.k === 'angriff') return <><div class={cx('schlag', x.erg)}>{p(x.von)}<span class="ik riesig"><Ico n={x.karte} s={32} /></span>{p(x.ziel)}</div><Kopf t={TAKTIK[x.karte].name} /><p class={x.erg === 'ok' ? (x.ziel === ich ? 'schlecht' : '') : x.von === ich ? 'schlecht' : 'gut'}>{x.erg === 'ok' ? 'Trifft' : x.erg === 'zurueck' ? 'Geht nach hinten los!' : 'Abgewehrt'}</p></>;
  if (x.k === 'stoer') return <><div class={cx('schlag', x.ok ? 'ok' : 'abgewehrt')}>{p(x.von)}<span class="ik riesig"><Ico n="stoer" s={32} /></span>{p(x.ziel)}</div><Kopf t={LAENDER[x.s].name} /><p>{x.ok ? 'Wahlkampf gestört' : 'Beim Stören erwischt'}</p></>;
  if (x.k === 'akte') return <><div class="schlag ok">{p(x.von)}<span class="ik riesig rot"><Ico n="akte" s={32} /></span>{p(x.ziel)}</div><Kopf t={`Enthüllung über ${P(S, x.ziel).short}`} c="schlecht" /><Stufen n={4} v={x.n} /></>;
  if (x.k === 'lt') { const m = x.res[0].v; return <><Kopf t={`Wahl in ${LAENDER[x.s].name}`} /><div class="kampf">{x.res.map((r, i) => <div key={r.id} class={cx(i === 0 && 'vorn')}><PIcon p={P(S, r.id)} s={34} /><span class="balken"><i style={{ '--z': r.v / m * 100 + '%', background: hell(P(S, r.id).color) }} /></span><b>{komma(r.v)}</b></div>)}</div><p class={x.neu === ich ? 'gut' : x.alt === ich ? 'schlecht' : ''}>{x.neu === ich ? (x.alt === ich ? 'Verteidigt!' : 'Erobert!') : x.alt === ich ? 'Verloren!' : x.alt === x.neu ? 'Bleibt' : 'Machtwechsel'}</p></>; }
  if (x.k === 'wechsel') return <><div class="schlag dreh">{p(x.von)}<Ico n="weiter" s={30} />{p(x.an)}</div><Kopf t={LAENDER[x.s].name} c={x.an === ich ? 'gut' : x.von === ich ? 'schlecht' : ''} /></>;
  if (x.k === 'gesetz') { const v = S.votes.find(v => v.id === x.b); return v ? <VoteErg S={S} v={v} /> : null; }
  if (x.k === 'duell') return <><Kopf t="TV-Duell" /><div class="podest">{x.L.slice(0, 3).map((d, i) => <div key={d.p} class={'p' + (i + 1)}><PIcon p={P(S, d.p)} s={i ? 42 : 58} /><span>{d.w.map((w, k) => <Ico key={k} n={DICO[w]} s={16} />)}</span></div>)}</div>{(() => { const n = x.L.findIndex(d => d.p === ich); return <p class={n === 0 ? 'gut' : ''}>{n === 0 ? 'Ihr gewinnt den Abend!' : `Platz ${n + 1} für euch`}</p>; })()}</>;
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
    <section class="karte liste">{S.parties.filter(p => p.seats && p.id !== me.id).sort((a, b) => E.affinity(S, b, me) - E.affinity(S, a, me)).map(p => { const an = partner.includes(p.id), [c, t] = ichBin(p) ? ['leise', p.player] : an ? laune(p.id) : ['leise', `Nähe ${naehe(E.dist(p, me))} %`]; return <Zeile key={p.id} wahl an={an} onClick={() => tog(p.id)} links={<PIcon p={p} s={42} />} titel={p.short} text={<span class={c}>{t}</span>} rechts={<span class="wertr">{p.seats}</span>} />; })}</section>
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
export function Ende({ S, ich, host, solo, ab, raus }) {
  useEffect(() => { E.ranking(S)[0].id === ich ? sfx.tusch() : sfx.buh(); }, []); const R = E.ranking(S), pl = R.findIndex(p => p.id === ich) + 1, w = R[0];
  return <div class="voll ende"><div class="vollin"><div class="sieger"><PIcon p={w} s={96} /><h1>{pl === 1 ? 'Gewonnen!' : `Sieg für ${w.human ? w.player : w.short}`}</h1><p>{pl === 1 ? `${w.points} Einfluss` : `Du bist Platz ${pl}`}</p></div><div class="karte liste">{R.map((p, i) => <Zeile key={p.id} klasse={p.id === ich && 'selbst'} links={<><span class="platz">{i + 1}</span><PIcon p={p} s={40} /></>} titel={p.human ? p.player : p.short} text={<Balken v={p.points / Math.max(1, w.points) * 100} farbe={hell(p.color)} />} rechts={<span class="wertr">{p.points}</span>} />)}</div></div>
    <div class="vollfuss zwei"><button type="button" class="knopf grau" onClick={raus}>Schluss</button>{(host || solo) && <button type="button" class="knopf" onClick={() => ab({ t: 'nochmal' })}>Nochmal</button>}</div></div>;
}
