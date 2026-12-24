// Politivo – die Spielansicht: Monat, Bericht, Wahlabend, Koalition, Ende
import { h, Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK, GROUPS, INDICATORS, IND_KEYS as IK, ACTIONS, LAWS, EVENTS, CARDS, DUELL, SITZE, MONATE } from './data.js';
import { Ico, PIcon, Chip, Haken, Zeile, Seg, Wirkung, LandWirkung, Balken, Ringe, Tacho, Plenum, sitzTeile, Blatt, Regler, Mini, ampel, hell, komma, tsd, geld, vz, cx } from './teile.jsx';

const leer = r => ({ round: r, card: null, acts: [], votes: {}, law: null });
const lawOf = b => LAWS[b.topic][b.lvl - 1];
export const ichBin = p => p.human && !p.bot;
export const mon = S => E.monatName(S).split(' ')[0];
const naehe = d => Math.round(100 - d * 25);
const Teil = ({ titel, rechts, children, klasse }) => <section class={klasse}>{titel && <h2>{titel}{rechts}</h2>}{children}</section>;

export function Monat({ S, ich, ab, solo, entwurf, setEntwurf, berichtAuf, tab }) {
  const me = E.party(S, ich), plan = entwurf?.round === S.round ? entwurf : leer(S.round), [blatt, setBlatt] = useState(null), [frage, setFrage] = useState(false);
  const set = x => setEntwurf({ ...plan, ...x }), fertig = me.ready, ap = E.apOf(S, me), used = E.planAp(S, me, plan.acts), frei = ap - used, kasse = me.money - E.planCost(S, me, plan.acts);
  const bills = me.seats > 0 ? S.bills : [], kanz = S.gov?.kanzler === ich && !S.neuwahl && S.restMonate > 1;
  const offen = [me.card && plan.card == null && 'Entscheidung', bills.some(b => !plan.votes[b.id]) && 'Abstimmung', kanz && !plan.law && 'Gesetz', frei > 0 && `${frei} ${frei === 1 ? 'Aktion' : 'Aktionen'}`].filter(Boolean);
  const absenden = () => { setFrage(false); ab({ t: 'plan', plan: { ...plan, round: S.round } }); };
  const top = useRef(); useEffect(() => { top.current?.scrollTo(0, 0); }, [tab, S.round]);
  const P = { S, me, plan, set, fertig, bills, kanz, setBlatt, ap, frei, kasse, berichtAuf };
  return <><main class="inhalt" ref={top}>{tab === 'monat' ? <Zentrale {...P} /> : tab === 'volk' ? <Volk {...P} /> : tab === 'staat' ? <Land {...P} /> : <Parteien {...P} />}</main>
    {tab === 'monat' && <div class="cta">{fertig && !solo ? <div class="warte"><span>Warten auf {S.parties.filter(p => ichBin(p) && !p.ready).map(p => p.player).join(', ')}</span><button type="button" class="textknopf" onClick={() => ab({ t: 'offen' })}>Ändern</button></div> : <button type="button" class="knopf" onClick={() => offen.length ? setFrage(true) : absenden()}>{mon(S)} beenden</button>}</div>}
    {blatt && <Eingabe {...P} blatt={blatt} zu={() => setBlatt(null)} nimm={x => { if (blatt.law) set({ law: { t: x.t, l: x.l } }); else set({ acts: [...plan.acts, { a: blatt.a, ...x }] }); setBlatt(null); }} />}
    {frage && <Blatt titel="Noch offen" zu={() => setFrage(false)} unten={<><button type="button" class="knopf grau" onClick={() => setFrage(false)}>Zurück</button><button type="button" class="knopf" onClick={absenden}>Beenden</button></>}><div class="karte liste">{offen.map(o => <Zeile key={o} titel={o} />)}</div></Blatt>}</>;
}

const evIcon = e => Object.keys(e.ind)[0] || Object.keys(e.heat)[0] || 'news';
function Zentrale({ S, me, plan, set, fertig, bills, kanz, setBlatt, ap, frei, kasse, berichtAuf }) {
  const ev = EVENTS[S.event], duell = me.card === 'duell', card = duell ? { title: 'TV-Duell', text: 'Angriff schlägt Gefühl. Fakten schlagen Angriff. Gefühl schlägt Fakten.', opts: ['Angriff', 'Fakten', 'Gefühl'].map(label => ({ label })) } : me.card && CARDS[me.card], d = me.poll - me.last;
  return <>
    <Teil klasse="karte hero"><Ringe w={[[me.aw, 'var(--r1)'], [me.trust, 'var(--r2)'], [me.unity, 'var(--r3)']]} /><div class="hz"><b>{komma(me.poll)}<small>%</small></b><span class={Math.abs(d) < .05 ? 'leise' : d > 0 ? 'gut' : 'schlecht'}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</span></div>
      <ul class="rl"><li style={{ '--f': 'var(--r1)' }}>Bekannt<b>{Math.round(me.aw)}</b></li><li style={{ '--f': 'var(--r2)' }}>Vertrauen<b>{Math.round(me.trust)}</b></li><li style={{ '--f': 'var(--r3)' }}>Einheit<b>{Math.round(me.unity)}</b></li></ul></Teil>
    <Teil klasse="karte nachricht"><span class="ik"><Ico n={evIcon(ev)} /></span><div><b>{ev.title}</b><LandWirkung e={ev.ind} /></div></Teil>
    {card && <Teil klasse="karte entscheid"><div class="kopfz"><h3>{card.title}</h3><p>{card.text}</p></div><div class="liste">{card.opts.map((o, i) => <Zeile key={i} wahl an={plan.card === i} disabled={fertig} onClick={() => set({ card: i })} titel={o.label} text={!duell && <><Wirkung d={o.eff} gov={E.isGov(S, me.id)} />{o.risk && <span class="risiko"><Ico n="achtung" s={14} w={2.4} />{o.risk.text}</span>}</>} />)}</div></Teil>}
    {bills.map(b => <Abstimmung key={b.id} {...{ S, me, b, v: plan.votes[b.id], fertig, set: v => set({ votes: { ...plan.votes, [b.id]: v } }) }} />)}
    {kanz && <Teil klasse="karte kanzgesetz"><div class="liste"><Zeile pfeil disabled={fertig} onClick={() => setBlatt({ law: true, need: 'gesetz' })} links={<span class="ik"><Ico n="gesetz" /></span>} titel={plan.law ? LAWS[plan.law.t][plan.law.l - 1].name : 'Euer nächstes Gesetz'} text={plan.law ? <LandWirkung e={LAWS[plan.law.t][plan.law.l - 1].eff} /> : 'Auswählen'} /></div></Teil>}
    <Aktionen {...{ S, me, plan, set, fertig, ap, frei, kasse, setBlatt }} />
    {S.repMonat && <button type="button" class="textknopf" onClick={berichtAuf}>Letzter Bericht</button>}
  </>;
}
function Abstimmung({ S, me, b, v, set, fertig }) {
  const by = E.party(S, b.by), mv = b.typ === 'mv', law = !mv && lawOf(b), dd = mv ? 0 : Math.abs(me.pos[b.topic] - b.lvl), prog = E.prognose(S, b);
  return <Teil klasse="karte abstimmung"><div class="kopfz"><div class="vonz"><PIcon p={by} s={34} /><span class="leise">{mv ? 'Misstrauensvotum' : TOPICS[b.topic].name}</span></div><h3>{mv ? `${by.short} will ins Kanzleramt` : law.name}</h3>{!mv && <LandWirkung e={law.eff} />}{!mv && dd !== 1 && <p class={dd === 0 ? 'gut' : 'schlecht'}>{dd === 0 ? 'Steht in eurem Programm' : 'Gegen euer Programm'}</p>}{mv && <p>Wer Ja sagt, regiert mit.</p>}</div>
    <Seg label="Eure Stimme" wert={v} set={x => !fertig && set(x)} opts={[['ja', 'Ja'], ['nein', 'Nein'], ['enth', 'Enthalten']]} /><div class="prog"><Balken v={prog / SITZE * 100} farbe={prog >= E.MEHRHEIT ? 'var(--gruen)' : 'var(--orange)'} marke={50} /><small>{prog} Ja-Stimmen erwartet</small></div></Teil>;
}

// ---------- Aktionen als Kacheln ----------
const KAT = { 'Straße': 'Straße', Medien: 'Medien', Partei: 'Partei', Rivalen: 'Rivalen', Bundestag: 'Macht', Regierung: 'Macht' };
const zusatz = (S, x) => x.g ? GROUPS[x.g].kurz : x.p ? E.party(S, x.p).short : x.m ? INDICATORS[x.m].min : x.t ? TOPICS[x.t].name : x.v === 'gross' ? 'Groß' : null;
function Aktionen({ S, me, plan, set, fertig, ap, frei, kasse, setBlatt }) {
  const cats = {}; for (const a in ACTIONS) if (E.canDo(S, me, a)) (cats[KAT[ACTIONS[a].cat]] ??= []).push(a);
  const L = Object.keys(cats), [k, setK] = useState('Straße'), K = cats[k] ? k : L[0];
  return <Teil klasse="aktionen" titel="Aktionen" rechts={<span class="ap" aria-label={`Noch ${frei} von ${ap} Aktionen`}>{Array.from({ length: ap }, (_, i) => <i key={i} class={i < frei ? 'voll' : ''} />)}</span>}>
    {plan.acts.length > 0 && <div class="plan">{plan.acts.map((x, i) => <button type="button" key={i} disabled={fertig} onClick={() => set({ acts: plan.acts.filter((_, j) => j !== i) })} aria-label={`${ACTIONS[x.a].name} entfernen`}><Ico n={x.a} s={17} />{zusatz(S, x) || ACTIONS[x.a].name}<Ico n="zu" s={14} w={2.6} /></button>)}</div>}
    <Seg label="Bereich" wert={K} set={setK} opts={L.map(x => [x, x])} />
    <div class="kacheln">{cats[K].map(a => { const A = ACTIONS[a], apc = E.apCost(S, me, a), c = E.cost(S, me, a), da = plan.acts.filter(x => x.a === a).length, zu = fertig || (!da && (apc > frei || (c > kasse && c > 0))); return <button type="button" key={a} class={cx('kachel', da && 'an')} disabled={zu} onClick={() => setBlatt({ a, need: ACTIONS[a].need })}><Ico n={a} s={26} w={1.8} /><b>{A.name}</b><small>{c > 0 ? c + ' T€' : 'gratis'}{apc !== 1 && <span class="ap klein">{Array.from({ length: apc }, (_, i) => <i key={i} class="voll" />)}</span>}</small></button>; })}</div></Teil>;
}
function Eingabe({ S, me, blatt, zu, nimm, plan, set, frei, kasse }) {
  const A = blatt.a && ACTIONS[blatt.a], need = blatt.need, titel = blatt.law ? 'Gesetz' : A.name, [t, setT] = useState(null), [l, setL] = useState(3);
  const da = blatt.a ? plan.acts.filter(x => x.a === blatt.a).length : 0, geht = blatt.law || (E.apCost(S, me, blatt.a) <= frei && (E.cost(S, me, blatt.a) <= kasse || !E.cost(S, me, blatt.a)) && (!da || A.multi));
  const info = A && <p>{A.desc}</p>;
  if (!geht) return <Blatt titel={titel} zu={zu} unten={<button type="button" class="knopf grau" onClick={() => { set({ acts: plan.acts.filter(x => x.a !== blatt.a) }); zu(); }}>Aus dem Plan nehmen</button>}>{info}</Blatt>;
  if (!need) return <Blatt titel={titel} zu={zu} unten={<button type="button" class="knopf" onClick={() => nimm({})}>Einplanen</button>}>{info}</Blatt>;
  const B = (inhalt, unten) => <Blatt titel={titel} zu={zu} unten={unten}>{info}{inhalt}</Blatt>, liste = c => <div class="karte liste">{c}</div>;
  if (need === 'gruppe' || need === 'gruppeNeu') return B(liste(S.groups.filter(g => (need !== 'gruppeNeu' || !me.knows.includes(g.id)) && !plan.acts.some(x => x.a === blatt.a && x.g === g.id)).sort((a, b) => b.w - a.w).map(g => <Zeile key={g.id} pfeil onClick={() => nimm({ g: g.id })} titel={GROUPS[g.id].name} rechts={<span class="wertr">{Math.round(g.w * 100)} %</span>} />)));
  if (need === 'thema') return B(liste(TK.map(k => <Zeile key={k} pfeil onClick={() => nimm({ t: k })} links={<span class={cx('ik', S.heat[k] > .3 && 'heiss')}><Ico n={k} /></span>} titel={TOPICS[k].name} text={S.heat[k] > .3 ? 'Gerade wichtig' : null} rechts={me.focus.includes(k) && <span class="leise"><Ico n="stern" s={16} /></span>} />)));
  if (need === 'partei') return B(liste(S.parties.filter(p => p.id !== me.id && !plan.acts.some(x => x.a === blatt.a && x.p === p.id)).sort((a, b) => b.poll - a.poll).map(p => <Zeile key={p.id} pfeil onClick={() => nimm({ p: p.id })} links={<PIcon p={p} s={40} />} titel={p.short} text={blatt.a === 'reden' ? `Verhältnis ${verh(E.rel(S, me.id, p.id))}` : `Vertrauen ${Math.round(p.trust)}`} rechts={<span class="wertr">{komma(p.poll)} %</span>} />)));
  if (need === 'spende') return B(liste(<><Zeile pfeil onClick={() => nimm({ v: 'klein' })} titel="Viele kleine" text="Sicher" rechts={<span class="wertr">~{Math.round(34 + me.members * .0012)} T€</span>} /><Zeile pfeil onClick={() => nimm({ v: 'gross' })} titel="Wenige große" text="30 % Risiko für euer Vertrauen" rechts={<span class="wertr">~105 T€</span>} /></>));
  if (need === 'ressort') return B(<div class="karte tachos">{IK.filter(m => S.gov.min[m] === me.id).map(m => <button type="button" key={m} onClick={() => nimm({ m })}><Tacho v={S.land[m]} n={m} name={INDICATORS[m].min} /></button>)}</div>);
  if (need === 'kurs' || need === 'kursOpt') return B(liste(TK.map(k => <Fragment key={k}><Zeile onClick={() => { setT(t === k ? null : k); setL(me.pos[k]); }} links={<span class="ik"><Ico n={k} /></span>} titel={TOPICS[k].name} rechts={<Mini ich={t === k ? l : me.pos[k]} />} />{t === k && <div class="einschub"><Regler wert={l} set={setL} label={TOPICS[k].name} /><p>{TOPICS[k].scale[l - 1]}</p></div>}</Fragment>)), <>{need === 'kursOpt' && <button type="button" class="knopf grau" onClick={() => nimm({})}>Ohne Wechsel</button>}<button type="button" class="knopf" disabled={!t || me.pos[t] === l} onClick={() => nimm({ t, l })}>Beschließen</button></>);
  if (need === 'gesetz') { const T = t || me.focus[0]; return B(<><div class="reiter">{TK.map(k => <button type="button" key={k} aria-pressed={T === k} aria-label={TOPICS[k].name} onClick={() => setT(k)}><Ico n={k} /></button>)}</div><h3 class="mittig">{TOPICS[T].name}</h3>{liste(E.lawOpts(S, T).map(o => { const pr = E.prognose(S, { by: me.id, topic: T, lvl: o.lvl }), ok = pr >= E.MEHRHEIT, mein = me.pos[T] === o.lvl; return <Zeile key={o.lvl} disabled={o.gilt} pfeil={!o.gilt} onClick={() => nimm({ t: T, l: o.lvl })} titel={<>{o.name}{mein && <span class="mein"><Ico n="stern" s={14} /></span>}</>} text={o.gilt ? 'Gilt schon' : <><LandWirkung e={o.eff} /><span class={ok ? 'gut' : 'schlecht'}>{ok ? 'Mehrheit steht' : 'Keine Mehrheit'}</span></>} />; }))}</>); }
  return null;
}
const verh = r => r > 35 ? 'sehr gut' : r > 12 ? 'gut' : r > -12 ? 'neutral' : r > -35 ? 'angespannt' : 'schlecht';

// ---------- Wähler ----------
function Volk({ S, me }) {
  const [g, setG] = useState(null), z = E.zufrieden(S), G = g && S.groups.find(x => x.id === g), k = g && me.knows.includes(g);
  return <><Teil klasse="karte zufr"><div class="hz"><b style={{ color: ampel(z) }}>{Math.round(z)}<small>%</small></b><span class="leise">zufrieden</span></div><Balken v={z} farbe={ampel(z)} /></Teil>
    <Teil klasse="karte liste gruppen">{[...S.groups].sort((a, b) => b.w - a.w).map(x => <Zeile key={x.id} pfeil onClick={() => setG(x.id)} links={<i class="ampel" style={{ background: ampel(x.sat) }} />} titel={GROUPS[x.id].name} text={<Balken v={x.sup[me.id] * 2} farbe={hell(me.color)} />} rechts={<span class="wertr">{komma(x.sup[me.id])} %</span>} />)}</Teil>
    {G && <Blatt titel={GROUPS[g].name} zu={() => setG(null)}><div class="karte werte"><span>Anteil<b>{Math.round(G.w * 100)} %</b></span><span>Für euch<b>{komma(G.sup[me.id])} %</b></span><span>Zufrieden<b style={{ color: ampel(G.sat) }}>{Math.round(G.sat)}</b></span></div>
      {k ? <div class="karte liste">{TK.map(t => ({ t, w: G.sal[t] * (1 + S.heat[t]) })).sort((a, b) => b.w - a.w).slice(0, 6).map(({ t }) => { const d = Math.abs(G.ideal[t] - me.pos[t]); return <Zeile key={t} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={TOPICS[t].scale[Math.round(G.ideal[t]) - 1]} rechts={<Mini ich={me.pos[t]} ideal={G.ideal[t]} farbe={d <= .75 ? 'var(--gruen)' : d >= 1.75 ? 'var(--rot)' : 'var(--orange)'} />} />; })}</div> : <div class="leerzustand"><Ico n="umfrage" s={34} w={1.6} /><p>Mach eine Umfrage, dann siehst du, was diese Gruppe will.</p></div>}</Blatt>}</>;
}

// ---------- Land ----------
function Land({ S, me }) {
  const [b, setB] = useState(null), g = S.gov;
  return <><Teil klasse="karte regkarte">{g ? <><Plenum teile={sitzTeile(S)} /><div class="regz">{E.govIds(S).map(id => <PIcon key={id} p={E.party(S, id)} s={id === g.kanzler ? 52 : 40} />)}</div><div class="druck"><span>Neuwahldruck<b>{Math.round(S.pressure)}</b></span><Balken v={S.pressure} farbe={S.pressure > 65 ? 'var(--rot)' : 'var(--orange)'} /></div></> : <div class="leerzustand"><Ico n="staat" s={34} w={1.6} /><p>Übergangsregierung bis zur Wahl</p></div>}</Teil>
    <Teil klasse="karte tachos">{IK.map(k => <Tacho key={k} v={S.land[k]} n={k} name={INDICATORS[k].kurz} />)}</Teil>
    <Teil klasse="karte liste">{g && <Zeile pfeil onClick={() => setB('min')} links={<span class="ik"><Ico n="ressort" /></span>} titel="Ministerien" />}<Zeile pfeil onClick={() => setB('pol')} links={<span class="ik"><Ico n="gesetz" /></span>} titel="Geltende Politik" />{S.votes?.length > 0 && <Zeile pfeil onClick={() => setB('abst')} links={<span class="ik"><Ico n="wahl" /></span>} titel="Letzte Abstimmungen" />}</Teil>
    {b === 'min' && <Blatt titel="Ministerien" zu={() => setB(null)}><div class="karte liste"><Zeile links={<span class="ik"><Ico n="staat" /></span>} titel="Kanzleramt" rechts={<Chip p={E.party(S, g.kanzler)} />} />{IK.map(m => <Zeile key={m} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} rechts={<Chip p={E.party(S, g.min[m])} />} />)}</div></Blatt>}
    {b === 'pol' && <Blatt titel="Geltende Politik" zu={() => setB(null)}><div class="karte liste">{TK.map(t => <Zeile key={t} links={<span class="ik"><Ico n={t} /></span>} titel={TOPICS[t].name} text={TOPICS[t].scale[Math.round(S.policy[t]) - 1]} rechts={<Mini ich={me.pos[t]} ideal={S.policy[t]} farbe={hell(me.color)} />} />)}</div></Blatt>}
    {b === 'abst' && <Blatt titel="Abstimmungen" zu={() => setB(null)}>{S.votes.map(v => <VoteErg key={v.id} S={S} v={v} />)}</Blatt>}</>;
}
export const VoteErg = ({ S, v }) => { const W = w => Object.keys(v.v).filter(i => v.v[i] === w).map(i => <PIcon key={i} p={E.party(S, i)} s={30} />); return <div class="karte verg"><b>{v.typ === 'mv' ? 'Misstrauensvotum' : lawOf(v).name}</b><span class={v.ok ? 'gut' : 'schlecht'}>{v.ok ? 'angenommen' : 'abgelehnt'}</span><span class="stim"><i style={{ flex: v.sum.ja || .001, background: 'var(--gruen)' }} /><i style={{ flex: v.sum.enth || .001, background: 'var(--fuell)' }} /><i style={{ flex: v.sum.nein || .001, background: 'var(--rot)' }} /></span><div class="lager"><span>{W('ja')}</span><span>{W('nein')}</span></div></div>; };

// ---------- Parteien ----------
function Parteien({ S, me }) {
  const [id, setId] = useState(null), [sicht, setSicht] = useState('poll'), L = sicht === 'poll' ? [...S.parties].sort((a, b) => b.poll - a.poll) : E.ranking(S), p = id && E.party(S, id), mx = sicht === 'poll' ? Math.max(25, L[0].poll) : Math.max(1, L[0].points);
  return <><Seg label="Ansicht" wert={sicht} set={setSicht} opts={[['poll', 'Umfrage'], ['points', 'Einfluss']]} />
    <Teil klasse="karte liste ptliste">{L.map(q => { const d = q.poll - q.last; return <Zeile key={q.id} klasse={q.id === me.id && 'selbst'} onClick={() => setId(q.id)} links={<PIcon p={q} s={42} />} titel={<>{ichBin(q) && q.id !== me.id ? q.player : q.short}{S.gov?.kanzler === q.id && <span class="krone"><Ico n="staat" s={15} /></span>}</>} text={<Balken v={(sicht === 'poll' ? q.poll : q.points) / mx * 100} farbe={hell(q.color)} marke={sicht === 'poll' ? 5 / mx * 100 : null} />} rechts={<span class="wertr">{sicht === 'poll' ? <>{komma(q.poll)}<small class={d > .05 ? 'gut' : d < -.05 ? 'schlecht' : ''}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</small></> : q.points}</span>} />; })}</Teil>
    {S.history.length > 2 && <Teil klasse="karte vk"><Verlauf S={S} me={me} /></Teil>}
    {p && <Blatt titel={p.name} zu={() => setId(null)}><div class="karte werte"><span>Bekannt<b>{Math.round(p.aw)}</b></span><span>Vertrauen<b>{Math.round(p.trust)}</b></span><span>Mitglieder<b>{tsd(p.members)}</b></span>{p.id !== me.id && <><span>Verhältnis<b>{verh(E.rel(S, me.id, p.id))}</b></span><span>Nähe<b>{naehe(E.dist(me, p))} %</b></span></>}<span>Sitze<b>{p.seats}</b></span></div><div class="karte liste">{TK.map(t => <Zeile key={t} links={<span class={cx('ik', p.focus.includes(t) && 'fokus')}><Ico n={t} /></span>} titel={TOPICS[t].name} text={TOPICS[t].scale[p.pos[t] - 1]} />)}</div></Blatt>}</>;
}
function Verlauf({ S, me }) {
  const H = S.history.slice(-24), W = 320, Hh = 110, mx = Math.max(8, ...H.flatMap(x => Object.values(x.p))) * 1.08, X = i => i / (H.length - 1) * (W - 6) + 3, Y = v => Hh - 4 - v / mx * (Hh - 10);
  const pf = id => H.map((x, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.p[id] || 0).toFixed(1)).join('');
  return <svg class="verlauf" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label="Umfrageverlauf"><line x1="0" x2={W} y1={Y(5)} y2={Y(5)} class="huerde" />{[...S.parties].sort((a, b) => (a.id === me.id) - (b.id === me.id)).map(p => <path key={p.id} d={pf(p.id)} stroke={hell(p.color)} class={cx('linie', p.id === me.id && 'ich')} />)}</svg>;
}

// ---------- Bericht ----------
const repIco = r => Object.keys(ACTIONS).find(a => ACTIONS[a].name === r.title) || (/^Abstimmung/.test(r.title) ? 'gesetz' : /Landtag/.test(r.title) ? 'land' : /^Angriff/.test(r.title) ? 'konter' : /Affäre/.test(r.title) ? 'recherche' : /Programm/.test(r.title) ? 'points' : /TV-Duell/.test(r.title) ? 'talk' : 'wahl');
export function Bericht({ S, ich, zu }) {
  const me = E.party(S, ich), R = S.reports[ich] || [], h1 = S.history.at(-1), h0 = S.history.at(-2), v = h1.p[ich], d = v - (h0?.p[ich] ?? v), gov = E.isGov(S, ich), [auf, setAuf] = useState(null), N = S.news.filter(n => n.k !== 'umfrage').slice(0, 4);
  return <div class="voll bericht"><div class="vollin"><h1>{S.repMonat.split(' ')[0]}</h1><div class="karte hz gr"><b>{komma(v)}<small>%</small></b><span class={Math.abs(d) < .05 ? 'leise' : d > 0 ? 'gut' : 'schlecht'}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</span><em><Wirkung d={{ money: me.income, points: me.gain }} /></em></div>
    {R.length > 0 && <div class="karte liste">{R.map((r, i) => <Zeile key={i} onClick={() => setAuf(auf === i ? null : i)} links={<span class="ik"><Ico n={repIco(r)} /></span>} titel={r.title} text={<>{auf === i && <span class="mehrtext">{r.text}</span>}<Wirkung d={r.d} gov={gov} /></>} />)}</div>}
    {S.votes?.map(v => <VoteErg key={v.id} S={S} v={v} />)}
    {N.length > 0 && <><h2>Schlagzeilen</h2><div class="karte liste news">{N.map((n, i) => <Zeile key={i} titel={n.text} />)}</div></>}
  </div><div class="vollfuss"><button type="button" class="knopf" onClick={zu}>Weiter</button></div></div>;
}

// ---------- Wahlabend ----------
export function Wahlabend({ S, ich, zu }) {
  const [st, setSt] = useState(0), W = S.election, me = W.res.find(r => r.id === ich), max = Math.max(28, W.res[0].pct * 1.08);
  useEffect(() => { const t = [setTimeout(() => setSt(1), 900), setTimeout(() => setSt(2), 3400)]; return () => t.forEach(clearTimeout); }, []);
  const teile = useMemo(() => sitzTeile({ parties: W.res.map(r => ({ ...E.party(S, r.id), seats: r.seats })) }), [W.nr]);
  return <div class="voll abend"><div class="vollin"><h1>{W.neuwahl ? 'Neuwahl' : 'Wahlabend'}</h1><p class="unter">{st === 0 ? '18:00 Uhr' : `${komma(W.beteiligung)} % haben gewählt`}</p>
    <div class="saeulen" style={{ '--h': 5 / max * 100 + '%' }}>{W.res.map(r => { const p = E.party(S, r.id); return <div key={r.id} class={cx(r.id === ich && 'ich', st > 1 && !r.seats && 'raus')}><span class="sb"><i style={{ height: st ? r.pct / max * 100 + '%' : 0, background: hell(p.color) }}><b>{st ? komma(r.pct) : ''}</b></i></span><PIcon p={p} s={38} /></div>; })}</div>
    {st > 1 && <div class="erg"><h2>{me.seats ? `${me.seats} Sitze` : 'Nicht im Bundestag'}</h2><p>{me.seats ? me === W.res[0] ? 'Stärkste Kraft!' : me.alt >= 5 ? 'Ihr bleibt drin.' : 'Ihr zieht ein!' : 'Unter 5 Prozent. Jetzt Druck machen.'}</p><Plenum teile={teile} anim /></div>}
  </div><div class="vollfuss"><button type="button" class="knopf" onClick={() => st > 1 ? zu() : setSt(2)}>{st > 1 ? 'Weiter' : 'Ergebnis'}</button></div></div>;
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
  return <section class="karte angebot"><div class="regz"><PIcon p={k} s={64} />{o.partner.filter(i => i !== me.id).map(i => <PIcon key={i} p={E.party(S, i)} s={46} />)}</div><h3 class="mittig">Koalition mit {k.short}?</h3><div class="liste">{min.map(m => <Zeile key={m} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} text="Euer Ministerium" />)}{tp.map(t => <Zeile key={t} links={<span class="ik fokus"><Ico n={t} /></span>} titel={TOPICS[t].name} text="Nach eurem Programm" />)}</div><div class="paar"><button type="button" class="knopf grau" onClick={() => ab({ t: 'antwort', ja: false })}>Ablehnen</button><button type="button" class="knopf" onClick={() => ab({ t: 'antwort', ja: true })}>Zustimmen</button></div></section>;
}
function Verhandeln({ S, me, ab }) {
  const K = S.koal, alt = K.last?.von === me.id ? K.last : null, [partner, setP] = useState(alt?.partner || []), [min, setM] = useState(alt?.min || {}), [topics, setT] = useState(alt?.topics || {}), [b, setB] = useState(null);
  const sitze = partner.reduce((a, id) => a + E.party(S, id).seats, me.seats), genug = sitze >= E.MEHRHEIT;
  const tog = id => { const n = partner.includes(id) ? partner.filter(x => x !== id) : [...partner, id]; setP(n); setM(E.autoMin(S, me.id, n)); };
  const offer = { von: me.id, partner, min: Object.fromEntries(IK.map(m => [m, partner.includes(min[m]) ? min[m] : me.id])), topics };
  const dreh = m => { const L = [me.id, ...partner], i = L.indexOf(offer.min[m]); setM({ ...offer.min, [m]: L[(i + 1) % L.length] }); };
  const laune = id => { const s = E.koalScore(S, id, offer); return s > .12 ? ['gut', 'Eher ja'] : s > -.12 ? ['mittel', 'Unsicher'] : ['schlecht', 'Eher nein']; };
  return <><section class="karte mehrheit"><Plenum teile={sitzTeile(S, [me.id, ...partner])} /><div class="hz"><b>{sitze}</b><span class={genug ? 'gut' : 'leise'}>{genug ? 'Mehrheit' : `von ${E.MEHRHEIT}`}</span></div></section>
    <section class="karte liste">{S.parties.filter(p => p.seats && p.id !== me.id).sort((a, b) => E.affinity(S, b, me) - E.affinity(S, a, me)).map(p => { const an = partner.includes(p.id), [c, t] = ichBin(p) ? ['leise', p.player] : an ? laune(p.id) : ['leise', `Nähe ${naehe(E.dist(p, me))} %`]; return <Zeile key={p.id} wahl an={an} onClick={() => tog(p.id)} links={<PIcon p={p} s={42} />} titel={p.short} text={<span class={c}>{t}</span>} rechts={<span class="wertr">{p.seats}</span>} />; })}</section>
    {partner.length > 0 && <section class="karte liste"><Zeile pfeil onClick={() => setB('min')} links={<span class="ik"><Ico n="ressort" /></span>} titel="Ministerien" />{partner.map(id => <Zeile key={id} pfeil onClick={() => setB(id)} links={<PIcon p={E.party(S, id)} s={34} />} titel="Zugeständnisse" rechts={<span class="wertr">{(topics[id] || []).length || ''}</span>} />)}</section>}
    <section class="stapel"><button type="button" class="knopf" disabled={!genug} onClick={() => ab({ t: 'angebot', o: { partner, min: offer.min, topics } })}>{genug && !partner.length ? 'Allein regieren' : `Anfragen (${K.tries + 1}/3)`}</button>{K.tries > 0 && <button type="button" class="knopf grau" onClick={() => ab({ t: 'minder' })}>Ohne Mehrheit regieren</button>}<button type="button" class="textknopf" onClick={() => ab({ t: 'verzicht' })}>Auftrag abgeben</button></section>
    {b === 'min' && <Blatt titel="Ministerien" zu={() => setB(null)}><p>Tippen zum Weitergeben.</p><div class="karte liste">{IK.map(m => <Zeile key={m} onClick={() => dreh(m)} links={<span class="ik"><Ico n={m} /></span>} titel={INDICATORS[m].min} rechts={<PIcon p={E.party(S, offer.min[m])} s={34} />} />)}</div></Blatt>}
    {b && b !== 'min' && partner.includes(b) && (() => { const p = E.party(S, b), T = topics[b] || [], [c, t] = laune(b); return <Blatt titel={`Zugeständnisse an ${p.short}`} zu={() => setB(null)}><p>Bis zu zwei Themen nach deren Programm. {!ichBin(p) && <b class={c}>{t}</b>}</p><div class="karte liste">{[...TK].sort((x, y) => Math.abs(p.pos[y] - me.pos[y]) - Math.abs(p.pos[x] - me.pos[x])).map(x => <Zeile key={x} wahl an={T.includes(x)} onClick={() => setT({ ...topics, [b]: T.includes(x) ? T.filter(y => y !== x) : [...T, x].slice(-2) })} links={<span class="ik"><Ico n={x} /></span>} titel={TOPICS[x].name} rechts={<Mini ich={me.pos[x]} ideal={p.pos[x]} />} />)}</div></Blatt>; })()}</>;
}
export function NeueRegierung({ S, ich, zu }) {
  const g = S.gov, k = E.party(S, g.kanzler), drin = E.isGov(S, ich), me = E.party(S, ich), m = IK.filter(x => g.min[x] === ich);
  return <div class="voll regierung"><div class="vollin mittig"><Plenum teile={sitzTeile(S, E.govIds(S))} anim label="Sitze der neuen Regierung" /><div class="regz">{E.govIds(S).map(id => <PIcon key={id} p={E.party(S, id)} s={id === g.kanzler ? 72 : 50} />)}</div><h1>{k.id === ich ? 'Ihr regiert' : drin ? 'Ihr regiert mit' : 'Neue Regierung'}</h1><p>{k.id === ich ? 'Haltet das Land zufrieden.' : drin ? m.map(x => INDICATORS[x].min).join(', ') : me.seats ? 'Ihr seid Opposition. Erzwingt eine Neuwahl.' : 'Ihr seid draußen. Kämpft euch zurück.'}</p></div><div class="vollfuss"><button type="button" class="knopf" onClick={zu}>Los geht’s</button></div></div>;
}

// ---------- Ende ----------
export function Ende({ S, ich, host, solo, ab, raus }) {
  const R = E.ranking(S), pl = R.findIndex(p => p.id === ich) + 1, w = R[0];
  return <div class="voll ende"><div class="vollin"><div class="sieger"><PIcon p={w} s={96} /><h1>{pl === 1 ? 'Gewonnen!' : `Sieg für ${w.human ? w.player : w.short}`}</h1><p>{pl === 1 ? `${w.points} Einfluss` : `Du bist Platz ${pl}`}</p></div><div class="karte liste">{R.map((p, i) => <Zeile key={p.id} klasse={p.id === ich && 'selbst'} links={<><span class="platz">{i + 1}</span><PIcon p={p} s={40} /></>} titel={p.human ? p.player : p.short} text={<Balken v={p.points / Math.max(1, w.points) * 100} farbe={hell(p.color)} />} rechts={<span class="wertr">{p.points}</span>} />)}</div></div>
    <div class="vollfuss zwei"><button type="button" class="knopf grau" onClick={raus}>Schluss</button>{(host || solo) && <button type="button" class="knopf" onClick={() => ab({ t: 'nochmal' })}>Nochmal</button>}</div></div>;
}
