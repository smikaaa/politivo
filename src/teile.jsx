// Politivo – Bausteine der Oberfläche
import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Percent, HeartHandshake, Leaf, DoorOpen, Siren, House, Earth, Shield, TrendingUp, Briefcase, Users, PiggyBank, Euro, UserPlus, Eye, BadgeCheck, Puzzle, Gauge, Crown, Tent, Megaphone, MapPin, Presentation, Hash, Mic, Flame, ChartPie, HandCoins, LifeBuoy, Compass, UsersRound, Coffee, Zap, Search, ScrollText, FileQuestionMark, Flag, Gavel, MessagesSquare, Building2, LogOut, ChevronRight, ChevronLeft, X, Ellipsis, MessageCircle, Share, Check, Clock, Plus, CalendarDays, Landmark, ChartNoAxesColumn, Star, Vote, SlidersHorizontal, CircleHelp, Trophy, Play, Bot, TriangleAlert, Newspaper, UserMinus, RefreshCw, Link, FileDown } from 'lucide-preact';
import { INDICATORS, GROUPS, TOPICS, SITZE } from './data.js';

const I = { steuern: Percent, sozial: HeartHandshake, klima: Leaf, migration: DoorOpen, sicherheit: Siren, wohnen: House, eu: Earth, verteidigung: Shield,
  wirtschaft: TrendingUp, arbeit: Briefcase, soziales: HeartHandshake, haushalt: PiggyBank,
  money: Euro, members: UserPlus, aw: Eye, trust: BadgeCheck, unity: Puzzle, pressure: Gauge, points: Crown,
  stand: Tent, rally: Megaphone, land: MapPin, plakat: Presentation, social: Hash, talk: Mic, thema: Flame, umfrage: ChartPie, spenden: HandCoins, werben: UserPlus, krise: LifeBuoy, kurs: Compass, parteitag: UsersRound, reden: Coffee, konter: Zap, recherche: Search, gesetz: ScrollText, anfrage: FileQuestionMark, demo: Flag, mv: Gavel, dialog: MessagesSquare, ressort: Building2, austritt: LogOut,
  weiter: ChevronRight, zurueck: ChevronLeft, zu: X, mehr: Ellipsis, chat: MessageCircle, teilen: Share, ok: Check, uhr: Clock, plus: Plus, monat: CalendarDays, staat: Landmark, parteien: ChartNoAxesColumn, volk: Users, stern: Star, wahl: Vote, optionen: SlidersHorizontal, hilfe: CircleHelp, pokal: Trophy, play: Play, bot: Bot, achtung: TriangleAlert, news: Newspaper, raus: UserMinus, update: RefreshCw, link: Link, datei: FileDown,
  basis: UsersRound, medien: Mic, finanz: PiggyBank, serioes: BadgeCheck, daten: ChartPie };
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
export const Seg = ({ wert, set, opts, label }) => <div class="seg" role="group" aria-label={label} style={{ '--n': opts.length, '--i': Math.max(0, opts.findIndex(o => o[0] === wert)) }} data-leer={opts.every(o => o[0] !== wert) ? '' : null}>{opts.map(([v, t]) => <button type="button" key={v} aria-pressed={wert === v} onClick={() => set(v)}>{t}</button>)}</div>;

// Wirkungen: Symbol und Zahl
const EK = { money: ['Kasse', geld], members: ['Mitglieder', tsd], aw: ['Bekanntheit'], trust: ['Vertrauen'], unity: ['Einheit'], pressure: ['Neuwahldruck'], points: ['Einfluss'] };
export function Wirkung({ d, gov }) {
  if (!d) return null; const out = [], add = (k, gut, inh, lab) => out.push(<span key={k} class={gut ? 'gut' : 'schlecht'} aria-label={lab}>{inh}</span>);
  for (const k in EK) if (d[k]) { const v = d[k], f = EK[k][1]; if (!f && Math.abs(v) < .5) continue; const x = (v > 0 ? '+' : '−') + (f ? f(Math.abs(v)) : Math.round(Math.abs(v))); add(k, k === 'pressure' ? (gov ? v < 0 : v > 0) : v > 0, <><Ico n={k} s={15} w={2.4} />{x}</>, EK[k][0] + ' ' + x); }
  for (const s of ['bond', 'bondNeg']) { const g = Object.entries(d[s] || {}).filter(x => Math.abs(x[1]) >= .1); if (g.length > 4) add(s, true, <><Ico n="volk" s={15} w={2.4} />+</>, 'Bindung zu allen Gruppen steigt'); else for (const [k, v] of g) add(s + k, v > 0, GROUPS[k].kurz + (v > 0 ? ' +' : ' −'), `${GROUPS[k].name} ${v > 0 ? 'mehr' : 'weniger'} Bindung`); }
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
export function Plenum({ teile, anim, label }) {
  const farben = []; const ges = teile.reduce((a, t) => a + t.sitze, 0) || 1; let acc = 0;
  for (const t of teile) { acc += t.sitze; const bis = Math.round(210 * acc / Math.max(ges, SITZE)); while (farben.length < bis) farben.push(t.farbe); }
  return <svg class={cx('plenum', anim && 'anim')} viewBox="0 0 200 104" role="img" aria-label={label || 'Sitzverteilung im Bundestag'}>{PL.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2.7" fill={farben[i] || 'var(--fuell)'} class={farben[i] ? 'besetzt' : ''} style={anim ? { animationDelay: (i * 6) + 'ms' } : null} />)}</svg>;
}
const mitte = p => Object.values(p.pos).reduce((a, b) => a + b, 0);
export const sitzTeile = (S, ids) => S.parties.filter(p => p.seats > 0 && (!ids || ids.includes(p.id))).sort((a, b) => mitte(a) - mitte(b)).map(p => ({ farbe: hell(p.color), sitze: p.seats, p }));

export function Blatt({ titel, zu, children, unten }) {
  const ref = useRef(), z = useRef(null);
  useEffect(() => { const k = e => e.key === 'Escape' && zu(); addEventListener('keydown', k); ref.current?.focus({ preventScroll: true }); return () => removeEventListener('keydown', k); }, []);
  const ab = e => { z.current = e.touches[0].clientY; }, zieh = e => { if (z.current == null) return; const d = Math.max(0, e.touches[0].clientY - z.current); ref.current.style.transform = `translateY(${d}px)`; ref.current.dataset.d = d; }, los = () => { z.current = null; if (+ref.current.dataset.d > 90) zu(); else ref.current.style.transform = ''; };
  return <div class="blattbg" onClick={e => e.target === e.currentTarget && zu()}><section class="blatt" role="dialog" aria-modal="true" aria-label={titel} tabIndex="-1" ref={ref}>
    <header onTouchStart={ab} onTouchMove={zieh} onTouchEnd={los}><i class="griff" /><h2>{titel}</h2><button type="button" class="rund" aria-label="Schließen" onClick={zu}><Ico n="zu" s={17} w={2.6} /></button></header><div class="blattin">{children}</div>{unten && <footer>{unten}</footer>}</section></div>;
}
export const Regler = ({ wert, set, label, ideal }) => <span class="regler"><input type="range" min="1" max="5" step="1" value={wert} aria-label={label} onInput={e => set(+e.target.value)} style={{ '--v': (wert - 1) / 4 }} />{ideal != null && <u style={{ left: `calc(14px + (100% - 28px) * ${(ideal - 1) / 4})` }} />}</span>;
export const Mini = ({ ich, ideal, farbe }) => <span class="mini" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} class={cx(ideal != null && Math.round(ideal) === i && 'z')} style={i === ich ? { background: farbe || 'var(--akzent)' } : null} />)}</span>;
export function useUhr(ms = 1000) { const [, s] = useState(0); useEffect(() => { const t = setInterval(() => s(x => x + 1), ms); return () => clearInterval(t); }, []); }
