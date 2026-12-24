// Politivo – Bausteine der Oberfläche
import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Percent, HeartHandshake, Leaf, DoorOpen, Siren, House, Earth, Shield, TrendingUp, Briefcase, Users, PiggyBank, Euro, UserPlus, Eye, BadgeCheck, Puzzle, Gauge, Crown, Tent, Megaphone, MapPin, Presentation, Hash, Mic, Flame, ChartPie, HandCoins, LifeBuoy, Compass, UsersRound, Coffee, Zap, Search, ScrollText, FileQuestionMark, Flag, Gavel, MessagesSquare, Building2, LogOut, ChevronRight, ChevronLeft, X, Ellipsis, MessageCircle, Share, Check, Clock, Plus, CalendarDays, Landmark, ChartNoAxesColumn, Star, Vote, SlidersHorizontal, CircleHelp, Trophy, Play, Bot, TriangleAlert, Newspaper, UserMinus, RefreshCw, Link, FileDown, Map as MapIcon, Swords, ShieldCheck, FolderLock, FolderSearch, Sparkles, VenetianMask, Clapperboard, Music, Volume2, VolumeX, MessageSquareWarning, Scale, Eraser, Bus, Timer, Banknote, HandHeart, Magnet, Ban, Rocket, BriefcaseBusiness, Hammer, Target, Brush, Scissors, Undo2, UserX, Radar, CloudLightning, Layers, Sun, Cloud, CloudRain, Snowflake, MicVocal, FlameKindling, PartyPopper, Tv, Smartphone, Radio, Signpost, RectangleHorizontal, CakeSlice, Pizza, KeyRound, Vault, Handshake, Dices, Laugh, Heart, Angry, Brain, Mail, Bomb, Drama, FlipHorizontal2, Coins, Receipt, HeartCrack, Gamepad2, PenLine, Building, Tractor, Trees, Frown, Speech, Rss, Glasses, ChefHat, Wand, Paintbrush, Banana, MessagesSquare as Gespraech, Car, Skull, Copy, Shirt, Hand, Castle, Headphones, Drumstick, Cherry } from 'lucide-preact';
import { INDICATORS, GROUPS, TOPICS, SITZE } from './data.js';
import { LAENDER, LAND_KEYS } from './karte.js';
import { sfx } from './ton.js';

const I = { steuern: Percent, sozial: HeartHandshake, klima: Leaf, migration: DoorOpen, sicherheit: Siren, wohnen: House, eu: Earth, verteidigung: Shield,
  wirtschaft: TrendingUp, arbeit: Briefcase, soziales: HeartHandshake, haushalt: PiggyBank,
  money: Euro, members: UserPlus, aw: Eye, trust: BadgeCheck, unity: Puzzle, pressure: Gauge, points: Crown,
  wk: Megaphone, buero: Building2, akte: FolderSearch, innen: Brush, demo: Flag, mv: Gavel, gesetz: ScrollText, dialog: MessagesSquare, ressort: Landmark, austritt: LogOut, land: MapPin, talk: Mic, kurs: Compass, reden: Coffee, kampf: Swords, warnung: TriangleAlert, mission: Target, bau: Hammer, karten: Layers,
  abwerben: UserX, shitstorm: Flame, maulwurf: VenetianMask, dementi: ShieldCheck, gegen: FlipHorizontal2, anwalt: BriefcaseBusiness, viral: Sparkles, prime: Clapperboard, konzert: Music, bus: Bus, blitz: Building2, extra: Timer, crowd: HandCoins, gross: Banknote, partei: UsersRound, allianz: Coffee, nachschub: Layers, endspurt: Rocket, strasse: Flag, bonus: Crown, geschenk: HandHeart,
  w_sonne: Sun, w_wolken: Cloud, w_regen: CloudRain, w_schnee: Snowflake, sonne: Sun, a_tuer: DoorOpen, a_buehne: MicVocal, a_grill: FlameKindling, a_party: PartyPopper, a_gegen: Megaphone, stadt: Building, trecker: Tractor, mischung: Trees,
  k_strasse: Signpost, k_tv: Tv, k_netz: Smartphone, k_plakat: RectangleHorizontal, k_radio: Radio, t_klar: Glasses, t_witzig: Laugh, t_herz: Heart, t_wut: Angry, t_irre: Banana, herz: Heart, stift: PenLine, maske: Drama, wuerfel: Dices, okay: ChevronRight, kampagne: Paintbrush,
  bart: Brush, torte: CakeSlice, remix: Headphones, pizza: Pizza, tresor: Vault, schluessel: KeyRound, wette: Dices, streich: Bomb, bombe: Bomb, streiche: Layers, rivalen: Swords, deal: Handshake, verrat: HeartCrack, post: Mail, spiel: Gamepad2, lagen: Layers, gegen2: Megaphone, ziel: Target, keller: Castle,
  s_trick: Wand, s_hart: Hammer, s_schlau: Glasses, s_dieb: Banknote, s_star: Sparkles, s_bau: Building2, s_stur: Shield, s_zock: Dices, ch_sturm: Flame, ch_rede: MicVocal, ch_regen: Coins, ch_quiz: Brain, pr_geld: Coins, pr_bekannt: Eye, pr_karten: Layers, pr_denkzettel: Bomb, rechnung: Receipt, schein: Banknote, muenze: Euro, e_lachen: Laugh, e_heulen: Frown, e_klatschen: Hand, e_tomate: Cherry,
  recherche: FolderLock, abwehr: ShieldCheck, karte: MapIcon, zentrale: Building2, musik: Music, laut: Volume2, stumm: VolumeX, radar: Radar,
  weiter: ChevronRight, zurueck: ChevronLeft, zu: X, mehr: Ellipsis, chat: MessageCircle, teilen: Share, ok: Check, uhr: Clock, plus: Plus, monat: CalendarDays, staat: Landmark, parteien: ChartNoAxesColumn, volk: Users, stern: Star, wahl: Vote, optionen: SlidersHorizontal, hilfe: CircleHelp, pokal: Trophy, play: Play, bot: Bot, achtung: TriangleAlert, news: Newspaper, raus: UserMinus, update: RefreshCw, link: Link, datei: FileDown,
  basis: UsersRound, medien: Mic, finanz: PiggyBank, finanzen: PiggyBank, serioes: BadgeCheck, daten: ChartPie };
export const Ico = ({ n, s = 20, w = 2 }) => { const C = I[n] || CircleHelp; return <C size={s} strokeWidth={w} class="ico" aria-hidden="true" />; };

export const komma = (x, n = 1) => Number(x).toFixed(n).replace('.', ',').replace('-', '−');
export const tsd = x => Math.round(x).toLocaleString('de-DE').replace('-', '−');
export const geld = x => (x < 0 ? '−' : '') + (Math.abs(x) >= 1000 ? komma(Math.abs(x) / 1000, 1) + ' Mio. €' : Math.round(Math.abs(x)) + ' T€');
export const vz = (x, n = 0) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(n).replace('.', ',');
export const auf = hex => { const n = parseInt(hex.slice(1), 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255) > .33 ? '#000' : '#fff'; };
// Dunkle Parteifarben für Balken und Linien aufhellen, damit man sie auf Schwarz erkennt
export const hell = hex => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], l = (.299 * c[0] + .587 * c[1] + .114 * c[2]) / 255; if (l > .27) return hex; const t = (.27 - l) * 1.9 + .12; return '#' + c.map(v => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0')).join(''); };
export const cx = (...a) => a.filter(Boolean).join(' ');

// Partei als Kachel (wie ein App-Symbol) und als kleines Schild
const teilen = s => s === 'CDU/CSU' ? 'CDU CSU' : s === 'Tierschutz' ? 'Tier\u00ADschutz' : s;
export const PIcon = ({ p, s = 44 }) => { const t = teilen(p.short), l = Math.max(...t.split(/[ \u00AD]/).map(x => x.length)); return <span class="picon" style={{ width: s + 'px', height: s + 'px', borderRadius: s * .26 + 'px', background: p.color, color: auf(p.color), fontSize: Math.min(s * .36, s * 1.36 / Math.max(3, l)) + 'px' }}><span>{t}</span></span>; };
export const Chip = ({ p }) => <span class="chip" style={{ background: p.color, color: auf(p.color) }}>{p.short}</span>;

export const Haken = ({ an }) => <span class={cx('haken', an && 'an')} aria-hidden="true">{an && <Ico n="ok" s={15} w={3} />}</span>;
export function Zeile({ an, onClick, titel, text, links, rechts, disabled, wahl, pfeil, klasse }) {
  const T = onClick ? 'button' : 'div';
  return <T type={onClick ? 'button' : null} class={cx('zeile', klasse)} aria-pressed={wahl ? !!an : null} disabled={onClick ? disabled : null} onClick={onClick}>{links}<span class="zt"><b>{titel}</b>{text && <span>{text}</span>}</span>{rechts}{wahl && <Haken an={an} />}{pfeil && <span class="pfeil"><Ico n="weiter" s={18} /></span>}</T>;
}
export const Zahl = ({ v, n = 1, ms = 900 }) => { // zählt weich auf den neuen Wert
  const [x, setX] = useState(v), a = useRef(v); useEffect(() => { const von = a.current, t0 = performance.now(); if (Math.abs(von - v) < .05 || matchMedia('(prefers-reduced-motion:reduce)').matches) { a.current = v; setX(v); return; } let r; const f = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; a.current = von + (v - von) * e; setX(a.current); if (k < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [v]); return komma(x, n); };
export const Seg = ({ wert, set, opts, label }) => <div class="seg" role="group" aria-label={label} style={{ '--n': opts.length, '--i': Math.max(0, opts.findIndex(o => o[0] === wert)) }} data-leer={opts.every(o => o[0] !== wert) ? '' : null}>{opts.map(([v, t]) => <button type="button" key={v} aria-pressed={wert === v} onClick={() => { sfx.tab(); set(v); }}>{t}</button>)}</div>;

// Wirkungen: Symbol und Zahl
const EK = { money: ['Kasse', geld], members: ['Mitglieder', tsd], aw: ['Bekanntheit'], trust: ['Vertrauen'], unity: ['Einheit'], pressure: ['Neuwahldruck'], points: ['Einfluss'] };
export function Wirkung({ d, gov }) {
  if (!d) return null; const out = [], add = (k, gut, inh, lab) => out.push(<span key={k} class={gut ? 'gut' : 'schlecht'} aria-label={lab}>{inh}</span>);
  for (const k in EK) if (d[k]) { const v = d[k], f = EK[k][1]; if (!f && Math.abs(v) < .5) continue; const x = (v > 0 ? '+' : '−') + (f ? f(Math.abs(v)) : Math.round(Math.abs(v))); add(k, k === 'pressure' ? (gov ? v < 0 : v > 0) : v > 0, <><Ico n={k} s={15} w={2.4} />{x}</>, EK[k][0] + ' ' + x); }
  for (const s of ['bond', 'bondNeg']) { const g = Object.entries(d[s] || {}).filter(x => Math.abs(x[1]) >= .1); if (g.length > 4) add(s, true, <><Ico n="volk" s={15} w={2.4} />+</>, 'Bindung zu allen Gruppen steigt'); else for (const [k, v] of g) add(s + k, v > 0, GROUPS[k].kurz + (v > 0 ? ' +' : ' −'), `${GROUPS[k].name} ${v > 0 ? 'mehr' : 'weniger'} Bindung`); }
  for (const l in d.praes || {}) if (Math.abs(d.praes[l]) >= .1) add('p' + l, d.praes[l] > 0, <><Ico n="land" s={15} w={2.4} />{LAENDER[l].name.length > 9 ? l.toUpperCase() : LAENDER[l].name} {vz(d.praes[l], 1)}</>, `Präsenz ${LAENDER[l].name} ${vz(d.praes[l], 1)}`);
  if (d.praesAll) add('pa', d.praesAll > 0, <><Ico n="land" s={15} w={2.4} />überall {vz(d.praesAll, 1)}</>, 'Präsenz überall ' + vz(d.praesAll, 1));
  for (const i in d.ind || {}) add('i' + i, d.ind[i] > 0, <><Ico n={i} s={15} w={2.4} />{vz(d.ind[i])}</>, INDICATORS[i].name + ' ' + vz(d.ind[i]));
  return out.length ? <span class="wirk">{out}</span> : null;
}
export const LandWirkung = ({ e }) => <Wirkung d={{ ind: Object.fromEntries(Object.entries(e).sort((a, b) => b[1] - a[1])) }} />;

export const ampel = v => v < 35 ? 'var(--rot)' : v < 52 ? 'var(--orange)' : 'var(--gruen)';
export const Balken = ({ v, farbe, marke }) => <span class="balken"><i style={{ width: Math.max(0, Math.min(100, v)) + '%', background: farbe }} />{marke != null && <u style={{ left: marke + '%' }} />}</span>;
export function Ringe({ w, s = 108 }) { // [[Wert, Farbe], …] von außen nach innen
  return <svg class="ringe" width={s} height={s} viewBox="0 0 108 108" aria-hidden="true">{w.map(([v, f], i) => { const r = 46 - i * 15, u = 2 * Math.PI * r; return <g key={i} transform="rotate(-90 54 54)"><circle cx="54" cy="54" r={r} stroke={f} opacity=".22" /><circle cx="54" cy="54" r={r} stroke={f} stroke-dasharray={u} stroke-dashoffset={u * (1 - Math.max(.02, Math.min(100, v) / 100))} stroke-linecap="round" class="rv" /></g>; })}</svg>;
}
export const Tacho = ({ v, n, name }) => <div class="tacho"><svg width="62" height="62" viewBox="0 0 62 62" aria-hidden="true"><g transform="rotate(135 31 31)"><circle cx="31" cy="31" r="26" stroke="var(--fuell)" stroke-dasharray="122.500 200" /><circle cx="31" cy="31" r="26" stroke={ampel(v)} stroke-dasharray={`${1.225 * v} 200`} class="rv" /></g></svg><b>{Math.round(v)}</b><Ico n={n} s={16} /><span>{name}</span></div>;

// Plenarsaal
function plaetze(n, rows) {
  const r0 = 42, r1 = 96, rad = Array.from({ length: rows }, (_, i) => r0 + (r1 - r0) * i / (rows - 1)), sum = rad.reduce((a, b) => a + b, 0), out = []; let rest = n;
  rad.forEach((r, i) => { const c = i === rows - 1 ? rest : Math.round(n * r / sum); rest -= c; for (let k = 0; k < c; k++) { const a = Math.PI * (1 - (c === 1 ? .5 : k / (c - 1))); out.push({ x: 100 + r * Math.cos(a), y: 100 - r * Math.sin(a), a, r }); } });
  return out.sort((p, q) => q.a - p.a || p.r - q.r);
}
const PL = plaetze(210, 8);
const ZUF = PL.map((p, i) => { const r = Math.sin(i * 91.7) * 43758.5453, a = r - Math.floor(r), q = Math.sin(i * 47.3) * 12543.123, b = q - Math.floor(q); return { a, b }; });
// anim: true lässt die Sitze von innen nach außen aufspringen, 'intro' lässt sie aus allen Richtungen einfliegen und danach eine kleine Welle machen
export function Plenum({ teile, anim, label }) {
  const farben = []; const ges = teile.reduce((a, t) => a + t.sitze, 0) || 1; let acc = 0;
  for (const t of teile) { acc += t.sitze; const bis = Math.round(210 * acc / Math.max(ges, SITZE)); while (farben.length < bis) farben.push(t.farbe); }
  return <svg class={cx('plenum', anim && 'anim', anim === 'intro' && 'intro')} viewBox="0 0 200 104" role="img" aria-label={label || 'Sitzverteilung im Bundestag'}>{PL.map((p, i) => { const z = ZUF[i], w = 1 - p.a / Math.PI, st = !anim ? null : anim === 'intro' ? { '--dx': (z.a - .5) * 230 + 'px', '--dy': (z.b - .75) * 170 + 'px', '--d': Math.round(w * 420 + z.a * 520) + 'ms', '--w': (2.6 + w * .9 + (p.r - 42) / 260).toFixed(2) + 's' } : { '--d': Math.round((p.r - 42) * 9 + Math.abs(w - .5) * 260) + 'ms' }; return <circle key={i} cx={p.x} cy={p.y} r="2.7" fill={farben[i] || 'var(--fuell)'} class={farben[i] ? 'besetzt' : ''} style={st} />; })}</svg>;
}
const mitte = p => Object.values(p.pos).reduce((a, b) => a + b, 0);
export const sitzTeile = (S, ids) => S.parties.filter(p => p.seats > 0 && (!ids || ids.includes(p.id))).sort((a, b) => mitte(a) - mitte(b)).map(p => ({ farbe: hell(p.color), sitze: p.seats, p }));

export function Blatt({ titel, zu, children, unten }) {
  const ref = useRef(), z = useRef(null);
  useEffect(() => { sfx.blatt(); const k = e => e.key === 'Escape' && zu(); addEventListener('keydown', k); ref.current?.focus({ preventScroll: true }); return () => removeEventListener('keydown', k); }, []);
  const ab = e => { z.current = e.touches[0].clientY; }, zieh = e => { if (z.current == null) return; const d = Math.max(0, e.touches[0].clientY - z.current); ref.current.style.transform = `translateY(${d}px)`; ref.current.dataset.d = d; }, los = () => { z.current = null; if (+ref.current.dataset.d > 90) zu(); else ref.current.style.transform = ''; };
  return <div class="blattbg" onClick={e => e.target === e.currentTarget && zu()}><section class="blatt" role="dialog" aria-modal="true" aria-label={titel} tabIndex="-1" ref={ref}>
    <header onTouchStart={ab} onTouchMove={zieh} onTouchEnd={los}><i class="griff" /><h2>{titel}</h2><button type="button" class="rund" aria-label="Schließen" onClick={zu}><Ico n="zu" s={17} w={2.6} /></button></header><div class="blattin">{children}</div>{unten && <footer>{unten}</footer>}</section></div>;
}
export const Regler = ({ wert, set, label, ideal }) => <span class="regler"><input type="range" min="1" max="5" step="1" value={wert} aria-label={label} onInput={e => set(+e.target.value)} style={{ '--v': (wert - 1) / 4 }} />{ideal != null && <u style={{ left: `calc(14px + (100% - 28px) * ${(ideal - 1) / 4})` }} />}</span>;
export const Mini = ({ ich, ideal, farbe }) => <span class="mini" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} class={cx(ideal != null && Math.round(ideal) === i && 'z')} style={i === ich ? { background: farbe || 'var(--akzent)' } : null} />)}</span>;
export function useUhr(ms = 1000) { const [, s] = useState(0); useEffect(() => { const t = setInterval(() => s(x => x + 1), ms); return () => clearInterval(t); }, []); }

// ---------- Deutschlandkarte ----------
// farbe(l) -> [Farbe, Deckkraft]; marken(l) -> Inhalt über dem Schild
const WI = { sonne: Sun, wolken: Cloud, regen: CloudRain, schnee: Snowflake };
export function Karte({ farbe, ring, zeichen, waehle, an, puls, ziel, wetter }) {
  return <svg class={cx('dkarte', ziel && 'ziel')} viewBox="-6 -4 598 800" role="group" aria-label="Karte der Bundesländer">
    {LAND_KEYS.map(l => { const [f, o] = farbe(l); return <path key={l} d={LAENDER[l].d} fill-rule="evenodd" class={cx('fl', an === l && 'an')} style={{ fill: f, fillOpacity: o }} onClick={waehle && (() => waehle(l))} />; })}
    {an && <path d={LAENDER[an].d} class="fl rahmen" />}
    {LAND_KEYS.map(l => { const L = LAENDER[l], Z = zeichen?.(l) || {}; return <g key={l} class={cx('schild', puls?.(l) && 'puls')} transform={`translate(${L.x} ${L.y})`} onClick={waehle && (() => waehle(l))} role={waehle ? 'button' : null} aria-label={L.name} tabIndex={waehle ? 0 : null} onKeyDown={waehle && (e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), waehle(l)))}>
      {waehle && <circle r="38" fill="transparent" />}{puls?.(l) && <circle r="25" class="pulsring" />}<circle r="22" class="sk" style={{ stroke: ring?.(l) || 'transparent' }} />{wetter ? h(WI[wetter(l)], { x: -13, y: -13, width: 26, height: 26, color: '#fff', strokeWidth: 2.4 }) : <text y="7">{l.toUpperCase()}</text>}
      {Z.zeit && <g transform="translate(19 -19)" class="zeit"><circle r="12.500" /><text y="5.500">{Z.zeit}</text></g>}
      {Z.bueros > 0 && <g transform={`translate(${-(Z.bueros - 1) * 6} 30)`}>{Array.from({ length: Z.bueros }, (_, i) => <rect key={i} x={i * 12 - 4} y="-4" width="8" height="8" rx="2" class="bm" />)}</g>}
      {Z.teams > 0 && <g transform="translate(-21 -20)" class="tm" key={'t' + Z.teams}><circle r="14" /><text y="6">{Z.teams}</text></g>}
      {Z.fremd?.length > 0 && Z.fremd.slice(0, 3).map((c, i) => <circle key={i} cx={24} cy={8 + i * 11} r="5" fill={c} stroke="#000" />)}</g>; })}
  </svg>;
}
