// Politivo – Bausteine der Oberfläche
import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowUp, ArrowDown, SearchCheck, HardHat, Bus, School, Scissors, UserCog, Rocket, Repeat, MessageCircleQuestion, Percent, HeartHandshake, Leaf, DoorOpen, Siren, House, Earth, Shield, TrendingUp, Briefcase, Users, PiggyBank, Euro, UserPlus, Eye, BadgeCheck, Puzzle, Gauge, Crown, Tent, Megaphone, MapPin, Mic, HandCoins, LifeBuoy, Compass, UsersRound, Coffee, Zap, Search, ScrollText, FileQuestionMark, Flag, Gavel, MessagesSquare, Building2, LogOut, ChevronRight, ChevronLeft, X, Ellipsis, MessageCircle, Share, Check, Clock, Plus, Minus, CalendarDays, Landmark, ChartNoAxesColumn, Star, Vote, SlidersHorizontal, CircleHelp, Trophy, Play, Pause, Bot, TriangleAlert, Newspaper, UserMinus, RefreshCw, Link, FileDown, Map as MapIcon, Swords, ShieldCheck, FolderSearch, Sparkles, Clapperboard, Music, Volume2, VolumeX, MessageSquareWarning, Scale, Timer, Banknote, Target, Layers, Tv, Smartphone, Signpost, Handshake, Laugh, Hand, Frown, Speech, PenLine, GraduationCap, ChartPie, BookOpen, Image, RotateCcw, FastForward, Radio, BatteryMedium, HeartCrack, CloudLightning, ThumbsUp, ThumbsDown, Quote, Presentation, Wallet, Mail, ShieldAlert, Milestone, Lock, MessageCircleMore, UserCheck, MicVocal, HandFist, Flame, Split, ChartSpline, VenetianMask, Gift, UserRoundX, Angry, Heart, Sunrise, Wind, ChartColumn, HandHeart, Factory, CloudRain, Sun, Warehouse, Headphones, Plane, RadioTower, Magnet, UserRoundPlus, Sprout, Backpack, Lightbulb, ScanEye, Utensils, DoorClosed, BrickWall, Building, Signature, ArrowLeftRight, Shuffle, UserX, Anchor, FileWarning, Binoculars, Thermometer, History, Undo2, LayoutGrid, Info, UserRoundSearch, PartyPopper, Drama, Route, BriefcaseBusiness, Podcast, Network, Ban, WifiOff, Wheat, Ticket, Globe, Eraser, EyeOff, LockKeyhole, ChevronsDown, BookMarked, Cctv, Monitor } from 'lucide-preact';
import { INDICATORS, SITZE } from './data.js';
import { sfx } from './ton.js';
import { bilder } from './bilder.js';

const I = { steuern: Percent, sozial: HeartHandshake, klima: Leaf, migration: Compass, sicherheit: Siren, wohnen: House, eu: Earth, verteidigung: Shield,
  wirtschaft: TrendingUp, arbeit: Briefcase, soziales: HeartHandshake, haushalt: PiggyBank,
  stand: Tent, tuer: DoorOpen, rede: Megaphone, plakate: Signpost, buero: Building2, presse: Mic, talk: Tv, social: Smartphone, anzeige: Newspaper, spot: Clapperboard, umfrage: ChartPie, spenden: HandCoins, gross: Banknote, werben: UserPlus, schulung: GraduationCap, training: Speech, klausur: Coffee, parteitag: Presentation, beob: FolderSearch, kontrast: Scale, belege: FileQuestionMark, anfrage: MessageSquareWarning, stunde: Timer, entwurf: ScrollText, ausschuss: Search, demo: Flag, misstrauen: Gavel, dialog: MessagesSquare, sofort: LifeBuoy, vertrauen: ShieldCheck,
  ev_krise: Zap, ev_vorwurf: TriangleAlert, ev_streit: Puzzle, ev_zusage: Mail, ev_koal: Handshake, ev_kritik: Swords, ev_patzer: Mic, ev_bewegung: Megaphone, bewegung: Megaphone, ev_wort: Quote, gut: TrendingUp, kritik: Swords, wechsel: MapIcon, lt: Vote, bruch: HeartCrack, mv: Gavel, gesetz: ScrollText, deal: Handshake, austritt: LogOut, wahl: Vote, staat: Landmark,
  petition: PenLine, verband: Handshake, sprech: MessageCircleMore, kandidat: UserCheck, mpauf: MicVocal, mp: UserCheck, abgrenz: UserRoundX, klage: Gavel, werbe: Milestone, plan2: Milestone, brinit: ScrollText, umbau: Lock, regime: Lock, betriebe: Factory, widerstand: HandFist, tricks: VenetianMask, stimmung: Flame, mikro: Split, schoen: ChartSpline, geruecht: VenetianMask, geschenk: Gift, vs: ShieldAlert, fans: Heart,
  ev_gegner: Angry, ev_fans: Heart, ev_fluegel: Flame, ev_mp: UserCheck, ev_buerger: MessageCircleMore, ev_vs: ShieldAlert, ev_regbild: Handshake, ev_junior: Handshake, ev_bruchk: Scale,
  r_fakten: ChartColumn, r_geschichte: BookOpen, r_versprechen: HandHeart, r_hoffnung: Sunrise, r_wir: Users, r_angriff: Swords, r_sorge: Flame, r_inhalt: MessageCircle, r_luft: Wind, regen: CloudRain, sonne: Sun, halle: Warehouse,
  ort: MapPin, medien: Radio, partei: UsersRound, gegner: Swords, politik: Landmark, kampagne: Layers, digital: Smartphone, analyse: ChartPie,
  money: Euro, kasse: Wallet, mitglieder: UsersRound, kraft: BatteryMedium, einig: Puzzle, glaub: BadgeCheck, druck: Gauge, points: Crown, bekannt: Eye, komp: GraduationCap, plan: Plus, planen: CalendarDays, stab: BriefcaseBusiness,
  kurs: Compass, daten: ChartPie, herz: HeartHandshake, keller: House, recht: ScrollText,
  land: MapPin, karte: MapIcon, volk: Users, mission: Target, stift: PenLine, buch: BookOpen, bild: Image, zurueckdreh: RotateCcw, daumen: ThumbsUp, daumenab: ThumbsDown, zitat: Quote, lagen: Layers, blitz: CloudLightning, idee: Sparkles,
  weiter: ChevronRight, zurueck: ChevronLeft, zu: X, mehr: Ellipsis, chat: MessageCircle, teilen: Share, ok: Check, uhr: Clock, plus: Plus, minus: Minus, monat: CalendarDays, stern: Star, optionen: SlidersHorizontal, hilfe: CircleHelp, pokal: Trophy, play: Play, pause: Pause, schnell: FastForward, bot: Bot, achtung: TriangleAlert, news: Newspaper, raus: UserMinus, update: RefreshCw, link: Link, datei: FileDown, musik: Music, laut: Volume2, stumm: VolumeX, balken: ChartNoAxesColumn,
  hoch: ArrowUp, runter: ArrowDown, keil: Split, faktencheck: SearchCheck, frage: MessagesSquare, mithelf: HardHat, tour: Bus, schule: School, brief: Mail, fest: PartyPopper, experten: GraduationCap, entscheid: Vote, darlehen: Landmark, sparen: Scissors, entschuld: HandHeart, buergerrat: UsersRound, schatten: UserCog, hundert: Rocket, wieder: Repeat, warum: CircleHelp, mischen: Shuffle, stift2: PenLine,
  auftritt: Megaphone, werbung: Signpost, wechsler: Magnet, podcast: Headphones, privat: Utensils, streitg: Swords, reise: Plane, garantie: Signature, kanal: RadioTower, promi: Star, nichtw: UserRoundSearch, zielwerb: Magnet, abwerben: UserRoundPlus, aufnahme: DoorOpen, versoehn: Undo2, talent: Sprout, spitze: Crown, jugend: Backpack, denk: Lightbulb, offen: ScanEye, aussprache: Coffee, ruecktritt: LogOut, brandmauer: BrickWall, rathaus: Building, volksb: Signature, haushalt2: ArrowLeftRight, gipfel: Presentation, kabum: Shuffle, rauswurf: UserX, stuetzen: Anchor, gericht: Gavel, streik: Factory, demokratie: HandHeart, lobby: BriefcaseBusiness, leak: FileWarning, spion: Binoculars, kauf: Banknote, eigen: Sparkles, ev_eigen: Sparkles,
  geist: Thermometer, trend: Wind, btw: Vote, start: Flag, ev_abwerb: UserX, ev_zulauf: UserRoundPlus, ev_kippt: Thermometer, ev_leben: PartyPopper, ev_amt: Landmark, chronik: History, raster: LayoutGrid, info: Info, weg: Route, koepfe: UserCheck, wander: ArrowLeftRight,
  netzwerk: Network, haft: LockKeyhole, verbot: Ban, netzaus: WifiOff, brot: Wheat, zuteil: Ticket, flagge: Flag, ausland: Globe, schutz: ShieldCheck, maske: VenetianMask, intern: Lock, groesse: Monitor,
  einweihen: UserPlus, strategie: Target, sondieren: Handshake, sturzv: ChevronsDown, wende: Compass, notfallp: LifeBuoy, fassade: VenetianMask, spuren: Eraser, maulwurf: SearchCheck, vorber: Lock, grundsatz: BookMarked, pschule: School, vordenker: Lightbulb, leitp: Rocket, wahrheit: Quote, mitte: HeartHandshake, stamm: Heart, verein: HandHeart, krisenstab: Siren, oppb: Handshake, landsturz: Gavel, landaus: DoorOpen, landprog: HardHat, landmp: UserCog, exil: Globe, ueberlauf: UserRoundPlus, genstreik: HandFist,
  ev_welt8: Globe, ev_einsatz8: Shield, ev_buend8: Shield, ev_leck: EyeOff, ev_kreis: Lock, ev_ideo: BookOpen, ev_regime: Lock, ev_opfer: LockKeyhole,
  jung: Backpack, sitze: Landmark, industrie: Factory, leute: Users, streit: Split, selbst: BriefcaseBusiness, familien: House, rente: Coffee, stadt: Building2, oeffi: School, gering: HandCoins, ideo: BookOpen,
  e_lachen: Laugh, e_heulen: Frown, e_klatschen: Hand };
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
export const PIcon = ({ p, s = 44 }) => { const r = { width: s + 'px', height: s + 'px', borderRadius: s * .26 + 'px' }, bild = bilder()[p.key]; if (bild) return <span class="picon bild" style={r}><img src={bild} alt={p.short} draggable={false} /></span>; const t = teilen(p.short), l = Math.max(...t.split(/[ \u00AD]/).map(x => x.length)); return <span class="picon" style={{ ...r, background: p.color, color: auf(p.color), fontSize: Math.min(s * .36, s * 1.36 / Math.max(3, l)) + 'px' }}><span>{t}</span></span>; };
export const Chip = ({ p }) => <span class="chip" style={{ background: p.color, color: auf(p.color) }}>{p.short}</span>;

export const Haken = ({ an }) => <span class={cx('haken', an && 'an')} aria-hidden="true">{an && <Ico n="ok" s={15} w={3} />}</span>;
export function Zeile({ an, onClick, titel, text, links, rechts, disabled, wahl, pfeil, klasse }) {
  const T = onClick ? 'button' : 'div';
  return <T type={onClick ? 'button' : null} class={cx('zeile', klasse)} aria-pressed={wahl ? !!an : null} disabled={onClick ? disabled : null} onClick={onClick}>{links}<span class="zt"><b>{titel}</b>{text && <span>{text}</span>}</span>{rechts}{wahl && <Haken an={an} />}{pfeil && <span class="pfeil"><Ico n="weiter" s={18} /></span>}</T>;
}
export const Zahl = ({ v, n = 1, ms = 900 }) => { // zählt weich auf den neuen Wert
  const [x, setX] = useState(v), a = useRef(v); useEffect(() => { const von = a.current, t0 = performance.now(); if (Math.abs(von - v) < .05 || matchMedia('(prefers-reduced-motion:reduce)').matches) { a.current = v; setX(v); return; } let r; const f = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; a.current = von + (v - von) * e; setX(a.current); if (k < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [v]); return komma(x, n); };
export const Seg = ({ wert, set, opts, label }) => <div class="seg" role="group" aria-label={label} style={{ '--n': opts.length, '--i': Math.max(0, opts.findIndex(o => o[0] === wert)) }} data-leer={opts.every(o => o[0] !== wert) ? '' : null}>{opts.map(([v, t]) => <button type="button" key={v} aria-pressed={wert === v} onClick={() => { sfx.tab(); set(v); }}>{t}</button>)}</div>;

export const LandWirkung = ({ e }) => <span class="wirk">{Object.entries(e).sort((a, b) => b[1] - a[1]).map(([k, v]) => <span key={k} class={v > 0 ? 'gut' : 'schlecht'} aria-label={`${INDICATORS[k].name} ${vz(v)}`}><Ico n={k} s={15} w={2.4} />{vz(v)}</span>)}</span>;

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

export function Blatt({ titel, zu, zurueck, children, unten, voll, klasse, ohneZu }) {
  const ref = useRef(), z = useRef(null), inn = useRef();
  useEffect(() => { sfx.blatt(); ref.current?.focus({ preventScroll: true }); }, []); useEffect(() => { inn.current?.scrollTo(0, 0); }, [titel]);
  useEffect(() => { const k = e => { if (e.key !== 'Escape' || [...document.querySelectorAll('.blatt')].at(-1) !== ref.current) return; if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return document.activeElement.blur(); zurueck ? zurueck() : zu(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [zurueck, zu]);
  const ab = e => { z.current = e.touches[0].clientY; }, zieh = e => { if (z.current == null) return; const d = Math.max(0, e.touches[0].clientY - z.current); ref.current.style.transform = `translateY(${d}px)`; ref.current.dataset.d = d; }, los = () => { z.current = null; const d = +ref.current.dataset.d; ref.current.dataset.d = 0; ref.current.style.transform = ''; if (d > 90) zu(); };
  return <div class="blattbg" onClick={e => e.target === e.currentTarget && zu()}><section class={cx('blatt', voll && 'hoch', klasse)} role="dialog" aria-modal="true" aria-label={titel} tabIndex="-1" ref={ref}>
    <header onTouchStart={ab} onTouchMove={zieh} onTouchEnd={los}><i class="griff" />{zurueck && <button type="button" class="rund" aria-label="Zurück" onClick={zurueck}><Ico n="zurueck" s={19} w={2.5} /></button>}<h2>{titel}</h2>{!ohneZu && <button type="button" class="rund" aria-label="Schließen" onClick={zu}><Ico n="zu" s={17} w={2.6} /></button>}</header><div class="blattin" ref={inn}>{children}</div>{unten && <footer>{unten}</footer>}</section></div>;
}
export const Regler = ({ wert, set, label, ideal }) => <span class="regler"><input type="range" min="1" max="5" step="1" value={wert} aria-label={label} onInput={e => set(+e.target.value)} style={{ '--v': (wert - 1) / 4 }} />{ideal != null && <u style={{ left: `calc(14px + (100% - 28px) * ${(ideal - 1) / 4})` }} />}</span>;
export const Mini = ({ ich, ideal, farbe }) => <span class="mini" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} class={cx(ideal != null && Math.round(ideal) === i && 'z')} style={i === ich ? { background: farbe || 'var(--akzent)' } : null} />)}</span>;
export function useUhr(ms = 1000) { const [, s] = useState(0); useEffect(() => { const t = setInterval(() => s(x => x + 1), ms); return () => clearInterval(t); }, []); }

export { Karte, LandKarte, kreis, kreisName, farbeVon, regiert } from './karten.jsx';

// Klappt Einzelheiten erst auf Wunsch auf, damit jede Seite kurz bleibt
export function Mehr({ t = 'Mehr anzeigen', zu = 'Weniger', children, offen = false }) { const [an, setAn] = useState(offen); return <>{an && children}<button type="button" class="mehrk" aria-expanded={an} onClick={() => { sfx.tab(); setAn(!an); }}>{an ? zu : t}<Ico n="weiter" s={16} w={2.4} /></button></>; }
export const Kachel = ({ i, n, t, an, matt, zahl, farbe, onClick, k }) => <button type="button" class={cx('tfl', matt && 'matt', an && 'an')} onClick={() => { sfx.an(); onClick(); }} data-k={k}><Ico n={i} s={25} w={1.8} /><b>{n}</b>{t != null && <small class={farbe}>{t}</small>}{zahl > 0 && <i class="zahlp">{zahl}</i>}</button>;
export function useBreit() { const q = '(min-width:980px) and (min-height:540px)', [b, setB] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => setB(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return b; } // großer Bildschirm am PC
