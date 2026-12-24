// Politivo – Spielregeln. Reine Logik ohne Oberfläche, läuft nur auf dem Handy des Gastgebers.
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK, INDICATORS, IND_KEYS as IK, REAL, AUFTRAG, TAKTIK, ABT, ABT_KOSTEN, LAWS,
  EVENTS, CARDS, DUELL, BR_THEMEN, MONATE, LAENGEN, STUFEN, SITZE } from './data.js';
import { LAENDER, LAND_KEYS as LK, EW_SUMME } from './karte.js';
import { STAERKEN, ARTEN, EINSATZ, KANAL, TONART, SPRUECHE, CHALLENGE, PREISE, SZENEN } from './spass.js';

export const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const r1 = x => Math.round(x * 10) / 10;
export const MEHRHEIT = Math.floor(SITZE / 2) + 1;
export const uid = () => Math.random().toString(36).slice(2, 10);

function rnd(S) { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(S.rng ^ S.rng >>> 15, 1 | S.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const shuffle = (S, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const vary = (S, x, v = .2) => x * (1 - v + rnd(S) * 2 * v);

export const party = (S, id) => S.parties.find(p => p.id === id);
export const isGov = (S, id) => !!S.gov && (S.gov.kanzler === id || S.gov.partner.includes(id));
export const govIds = S => S.gov ? [S.gov.kanzler, ...S.gov.partner] : [];
export const govSeats = S => govIds(S).reduce((a, id) => a + party(S, id).seats, 0);
export const inBt = p => p.seats > 0;
const rk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
export const rel = (S, a, b) => S.rel[rk(a, b)] ?? 0;
const addRel = (S, a, b, d) => { if (a !== b) S.rel[rk(a, b)] = clamp((S.rel[rk(a, b)] ?? 0) + d, -100, 100); };

export function dist(a, b, skip = []) {
  let s = 0, w = 0;
  for (const t of TK) { const k = (a.focus.includes(t) ? 1.6 : 1) * (b.focus.includes(t) ? 1.3 : 1); w += k; if (!skip.includes(t)) s += k * Math.abs(a.pos[t] - b.pos[t]); }
  return s / w;
}
// Nähe zweier Parteien. Wer mit seinem Programm weit weg von allen steht, bekommt einen Ausgleich (iso),
// damit jede Partei Partner finden kann. Für alle gelten dieselben Regeln, es gibt keine festen Ausschlüsse.
export const affinity = (S, a, b, skip) => 1.1 - dist(a, b, skip) * .72 + ((a.iso || 0) + (b.iso || 0)) + rel(S, a.id, b.id) / 100 * .6;
const ISO_A = .85, ISO_B = .7;
function isolation(S) { // nahe Partner und Abstand zu allen zusammen
  const m = S.parties.map(p => { const n = S.parties.filter(q => q !== p).map(q => dist(p, q)).sort((x, y) => x - y), d = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); return ISO_A * d(n.slice(0, 3)) + ISO_B * d(n); });
  const avg = m.reduce((a, b) => a + b, 0) / m.length;
  S.parties.forEach((p, i) => p.iso = clamp(m[i] - avg, -.6, .6));
}

// ---------- Lobby ----------
export function createLobby(settings, code) {
  return { v: 4, app: 'politivo', id: uid(), code, rng: (Math.random() * 2 ** 31) | 0, phase: 'lobby', round: 0,
    settings: { laenge: 'normal', stufe: 'normal', start: 'klein', zahl: 7, timer: 0, ...settings }, players: [], chat: [] };
}

export function startGame(S) {
  const set = S.settings, L = LAENGEN[set.laenge], used = new Set(S.players.filter(p => p.choice.kind === 'real').map(p => p.choice.key));
  S.parties = S.players.map(pl => {
    const c = pl.choice, b = c.kind === 'real' ? { ...REAL[c.key], key: c.key, kind: 'real' } : { key: 'x' + pl.id, kind: 'eigen', short: c.short, name: c.name, color: c.color, pos: c.pos, focus: c.focus || [] };
    return mkParty(pl.id, b, pl);
  });
  let n = 0;
  for (const k of Object.keys(REAL)) {
    if (S.parties.length >= Math.max(set.zahl, S.players.length + (S.players.length < 3 ? 2 : 0))) break;
    if (!used.has(k)) S.parties.push(mkParty('ki' + (++n), { ...REAL[k], key: k, kind: 'real' }, null));
  }
  // Wähler, Lage, Länder
  S.groups = GK.map(id => {
    const g = GROUPS[id], ideal = {}, sal = {};
    for (const t of TK) { ideal[t] = clamp(Math.round((g.ideal[t] + (rnd(S) - .5) * 2.4) * 2) / 2, 1, 5); sal[t] = r1(g.sal[t] * (.75 + rnd(S) * .5)); }
    return { id, w: g.w / 1.1, ideal, sal, ind: g.ind, sat: 48, sup: {} };
  });
  for (const g of S.groups) geschmack(S, g);
  S.land = Object.fromEntries(IK.map(i => [i, Math.round(38 + rnd(S) * 16)]));
  S.policy = Object.fromEntries(TK.map(t => [t, 3]));
  S.heat = Object.fromEntries(TK.map(t => [t, 0]));
  const ord = shuffle(S, LK), takt = Math.max(9, L.amt + 1);
  S.states = Object.fromEntries(LK.map(id => {
    const art = LAENDER[id].art, mix = {}; let sum = 0;
    for (const g of S.groups) { let f = g.w; if (art === 'stadt') f *= { stadt: 4.5, land: 0, jung: 1.4 }[g.id] ?? 1; if (art === 'land') f *= { stadt: .4, land: 1.8 }[g.id] ?? 1; mix[g.id] = f; sum += f; }
    for (const g in mix) mix[g] /= sum;
    const thema = pick(S, TK), m = S.groups.reduce((a, g) => a + mix[g.id] * g.ideal[thema], 0);
    return [id, { mix, thema, ideal: clamp(Math.round((m + (rnd(S) - .5) * 3) * 2) / 2, 1, 5), sup: {}, holder: null, lt: 2 + Math.floor(ord.indexOf(id) * (takt - 1) / LK.length) }];
  }));
  S.ltTakt = takt;
  // Stärke der KI-Parteien wird ausgelost: keine Partei hat einen eingebauten Vorteil
  const ki = S.parties.filter(p => !p.human), arten = shuffle(S, Object.keys(STAERKEN)); ki.forEach((p, i) => p.stil = arten[i % arten.length]);
  const stark = shuffle(S, [84, 76, 62, 52, 44, 40, 36, 34, 32].slice(0, ki.length)), heim = shuffle(S, LK);
  ki.forEach((p, i) => {
    if (set.start === 'gleich') p.aw = 45; else { p.aw = Math.round(stark[i] * STUFEN[set.stufe].start); p.members = 8000 + p.aw * 900; p.money = 90 + p.aw; }
    for (const l of LK) p.praes[l] = r1(.4 + rnd(S) * 1.4 * (p.aw / 60));
    for (const l of heim.splice(0, 2)) { p.praes[l] = r1(3.5 + rnd(S) * 2); p.buero[l] = 1; }
  });
  for (const p of S.parties) if (p.human) { if (set.start === 'gleich') p.aw = 45; for (const l of LK) p.praes[l] = set.start === 'gleich' ? 1 : .3; }
  Object.assign(S, { rel: {}, gov: null, pressure: 0, bills: [], wahlen: 0, wahlNr: 0, history: [], news: [], reports: {}, show: [], votes: [], election: null, neuwahl: false, mvSperre: 0, deals: [], pakte: {}, frei: [], zusagen: [], L, laws: [], phase: 'programm' });
  for (const p of S.parties) p.ready = !p.human;
}

function mkParty(id, b, pl) {
  return { id, key: b.key, kind: b.kind, short: b.short, name: b.name, color: b.color, human: !!pl, player: pl?.name || null, bot: false,
    pos: { ...b.pos }, focus: [...b.focus], stil: null, money: 100, members: 6000, aw: 13, trust: 50, unity: 65,
    bond: Object.fromEntries(GK.map(g => [g, 0])), knows: [], points: 0, seats: 0, pct: 0, poll: 0, last: 0, ready: false, plan: null, card: null, cards: [], shield: false,
    praes: {}, buero: {}, hand: [], fallen: [], akten: {}, abt: Object.fromEntries(Object.keys(ABT).map(a => [a, 0])), mission: null, wissen: {}, letzte: {}, sperre: 0, extraKarten: 0, wandel: 0,
    stats: { gesetze: 0, kanzler: 0, best: 0, kaempfe: 0, akten: 0, laender: 0, volltreffer: 0, challenges: 0, verrat: 0, streiche: 0 } };
}
// Geschmack der Wählergruppen: geheim und in jeder Partie anders. Nach jeder Bundestagswahl ändern sich drei Gruppen
function geschmack(S, g) { const k = shuffle(S, Object.keys(KANAL)), t = shuffle(S, Object.keys(TONART)); g.mag = { k: k[0], k2: k[1], t: t[0], t2: t[1] }; }
export const lerne = (p, g, kanal, ton) => { const w = p.wissen[g.id] ??= { k: {}, t: {} }; if (kanal) w.k[kanal] = g.mag.k === kanal ? 2 : g.mag.k2 === kanal ? 1 : 0; if (ton) w.t[ton] = g.mag.t === ton ? 2 : g.mag.t2 === ton ? 1 : 0; };
function applyTrait(S, p) {
  if (p.stil === 'dieb') p.money += 30;
  if (p.stil === 'trick') p.fallen.push('dementi');
  if (p.stil === 'schlau') for (const g of shuffle(S, S.groups).slice(0, 2)) { lerne(p, g, g.mag.k, g.mag.t); p.knows.push(g.id); }
}

export function setProgramm(S, id, { pos, focus, stil, heimat }) {
  const p = party(S, id); if (S.phase !== 'programm' || !p) return;
  for (const t of TK) p.pos[t] = clamp(Math.round(+pos?.[t] || 3), 1, 5);
  p.focus = [...new Set((focus || []).filter(t => TK.includes(t)))].slice(0, 3);
  for (const t of TK) if (p.focus.length < 3 && !p.focus.includes(t)) p.focus.push(t);
  p.stil = STAERKEN[stil] ? stil : 'trick'; p.heimat = LAENDER[heimat] ? heimat : pick(S, LK);
  p.ready = true;
  if (S.parties.every(x => x.ready)) begin(S);
}
function szenario(S) { // Herausforderungen für Einzelspieler
  const z = S.settings.szenario, me = S.parties[0]; if (!SZENEN[z]) return;
  if (z === 'keller') { me.aw = 6; me.members = 700; me.money = 30; me.buero = {}; me.praes[me.heimat] = 1; }
  if (z === 'pleite') { me.money = 0; me.sparsam = .5; }
  if (z === 'chaos') for (const p of S.parties) p.mehrKarten = 2;
  if (z === 'halunken') S.parties.slice(1).forEach((p, i) => p.stil = ['trick', 'dieb', 'hart'][i % 3]);
}
function begin(S) {
  for (const p of S.parties) { if (p.human) { p.praes[p.heimat] = 4; p.buero[p.heimat] = 1; } applyTrait(S, p); p.base = ausgleich(S, p) + (FEIN[p.key] || 0); p.vort = Math.log(LK.reduce((a, l) => a + LAENDER[l].ew * Math.exp(vorOrtThema(S, l, p)), 0) / EW_SUMME); }
  szenario(S); isolation(S);
  for (const a of S.parties) for (const b of S.parties) if (a.id < b.id) S.rel[rk(a.id, b.id)] = Math.round((1.3 - dist(a, b) + a.iso + b.iso) * 18);
  if (S.settings.szenario === 'alle') for (const p of S.parties) if (!p.human) S.rel[rk(p.id, S.parties[0].id)] = -65;
  calcSupport(S, 1); S.parties.forEach(p => p.last = p.poll);
  for (const l of LK) S.states[l].holder = fuehrt(S, l);
  for (const p of S.parties) { p.mission = neueMission(S, p); ziehe(S, p, 4); }
  S.history.push({ r: 0, m: 'Start', p: polls(S) });
  S.restMonate = S.settings.szenario === 'blitz' ? 3 : S.L.kampagne;
  newMonth(S);
}
const polls = S => Object.fromEntries(S.parties.map(p => [p.id, r1(p.poll)]));
export const fuehrt = (S, l) => S.parties.reduce((a, p) => (S.states[l].sup[p.id] || 0) > (S.states[l].sup[a.id] || 0) ? p : a).id;
export function chance(S, l, id) { // grobe Aussicht, das Land bei der nächsten Landtagswahl zu holen
  const me = S.states[l].sup[id] || 0, top = Math.max(...S.parties.filter(p => p.id !== id).map(p => S.states[l].sup[p.id] || 0)); return Math.round(100 / (1 + Math.exp(-(me - top) / Math.max(1.6, (me + top) * .075))));
}
export const laenderVon = (S, id) => LK.filter(l => S.states[l].holder === id);
export const brStimmen = (S, id) => laenderVon(S, id).reduce((a, l) => a + LAENDER[l].br, 0);

// ---------- Karten auf der Hand ----------
const HAND = 7;
function ziehe(S, p, n) {
  const topf = Object.keys(TAKTIK).flatMap(k => { const T = TAKTIK[k]; if (T.wer === 'reg' && !isGov(S, p.id) || T.wer === 'opp' && (!S.gov || isGov(S, p.id))) return []; return Array(T.n).fill(k); });
  for (let i = 0; i < n && p.hand.length < HAND; i++) { let k = pick(S, topf); if (p.hand.some(c => c.k === k)) k = pick(S, topf); p.hand.push({ i: S.round * 100 + p.hand.length * 7 + Math.floor(rnd(S) * 1e6), k }); }
}
export const karteKosten = (p, k) => Math.round(TAKTIK[k].cost * (p.abt.medien >= 2 ? .7 : 1) * (p.stil === 'trick' && TAKTIK[k].typ === 'angriff' ? .5 : 1));
export const kartenMax = p => (p.abt.medien >= 3 ? 3 : 2) + (p.mehrKarten || 0);

// ---------- Geheime Missionen ----------
function neueMission(S, p) {
  const riv = [...S.parties].filter(q => q !== p).sort((a, b) => Math.abs(a.poll - p.poll) - Math.abs(b.poll - p.poll)), gross = pick(S, ['nw', 'by', 'bw', 'ni', 'he']), klein = pick(S, LK.filter(l => LAENDER[l].ew < 6 && S.states[l].holder !== p.id));
  const a = [{ k: 'laender', n: Math.min(6, laenderVon(S, p.id).length + 2) }, { k: 'land', l: p.aw > 35 ? gross : klein }, { k: 'gruppe', g: pick(S, GK) }, { k: 'akte', n: p.stats.akten + 1 }, { k: 'bueros', n: Object.values(p.buero).reduce((x, y) => x + y, 0) + 3 }, { k: 'kaempfe', n: p.stats.kaempfe + 4 }, { k: 'vor', p: riv.find(q => q.poll > p.poll)?.id || riv[0].id }, { k: 'umfrage', n: Math.max(8, Math.round(p.poll + 6)) }, { k: 'volltreffer', n: p.stats.volltreffer + 2 }, { k: 'streiche', n: p.stats.streiche + 5 }, { k: 'challenges', n: p.stats.challenges + 2 }].filter(m => m.k !== p.mission?.k && !erfuellt(S, p, m));
  return pick(S, a) || { k: 'kaempfe', n: p.stats.kaempfe + 4 };
}
export function stand(S, p, m = p.mission) { // [erreicht, nötig]
  switch (m?.k) {
    case 'laender': return [laenderVon(S, p.id).length, m.n];
    case 'land': return [S.states[m.l].holder === p.id ? 1 : 0, 1];
    case 'gruppe': { const g = S.groups.find(x => x.id === m.g); return [S.parties.every(q => q === p || g.sup[q.id] < g.sup[p.id]) ? 1 : 0, 1]; }
    case 'akte': return [p.stats.akten, m.n];
    case 'bueros': return [Object.values(p.buero).reduce((x, y) => x + y, 0), m.n];
    case 'kaempfe': case 'volltreffer': case 'streiche': case 'challenges': return [p.stats[m.k], m.n];
    case 'vor': return [p.poll > (party(S, m.p)?.poll || 0) ? 1 : 0, 1];
    case 'umfrage': return [Math.floor(p.poll), m.n];
  }
  return [0, 1];
}
const erfuellt = (S, p, m) => { const [a, b] = stand(S, p, m); return a >= b; };

// ---------- Wählermodell ----------
export function fit(S, g, p) { // 0..1: wie gut passt das Programm zur Gruppe
  let s = 0, w = 0;
  for (const t of TK) { const k = g.sal[t] * (1 + S.heat[t]) * (p.focus.includes(t) ? 1.5 : 1); w += k; s += k * Math.abs(g.ideal[t] - p.pos[t]) / 4; }
  return 1 - s / w;
}
// Ausgleich: Jedes Startprogramm hat über alle Gruppen gerechnet dieselbe Zugkraft. Das Programm entscheidet,
// WER euch wählt und mit wem ihr koalieren könnt, aber keine politische Richtung ist von Haus aus im Vorteil.
const BETA = 5.2;
// Feinausgleich aus Tausenden Testpartien: gleicht aus, dass manche Programme leichter Partner finden als andere, damit jede Partei gleich oft gewinnt.
const FEIN = { gruene: .002, fdp: .023, volt: .009, bsw: .077, linke: .025, union: -.06, afd: -.011, spd: -.012, tier: .011, fw: -.054 };
const ausgleich = (S, p) => Math.log(S.groups.reduce((a, g) => a + g.w * Math.exp(BETA * fit(S, g, p)), 0)) / BETA;
export function weight(S, g, p) {
  let e = BETA * (fit(S, g, p) - (p.base ?? .7)) + 1.35 * (p.trust - 50) / 50 + .35 * (p.unity - 55) / 50 + .3 * p.bond[g.id];
  if (S.gov) { const d = (g.sat - 48) / 50; e += p.id === S.gov.kanzler ? 1.15 * d : S.gov.partner.includes(p.id) ? .7 * d : -.3 * d; }
  return Math.pow(Math.max(p.aw, 3) / 100, 1.45) * Math.exp(e);
}
const vorOrtThema = (S, l, p) => { const st = S.states[l]; return -1.3 * Math.abs(st.ideal - p.pos[st.thema]) / 4 * (p.focus.includes(st.thema) ? 1.4 : 1); };
export const zug = (S, l, p) => { // Zugkraft einer Partei in einem Land (p.vort gleicht aus, dass Extrempositionen im Schnitt weiter weg liegen)
  const st = S.states[l]; let b = 0; for (const g of S.groups) b += st.mix[g.id] * (g.sup[p.id] || 0);
  return b * (1 + .2 * p.praes[l] + .05 * p.praes[l] ** 2) * Math.exp(vorOrtThema(S, l, p) - (p.vort || 0));
};
function calcSupport(S, speed) {
  for (const g of S.groups) {
    const ws = S.parties.map(p => weight(S, g, p)), sum = ws.reduce((a, b) => a + b, 0) || 1;
    S.parties.forEach((p, i) => { const t = 100 * ws[i] / sum; g.sup[p.id] = r1(g.sup[p.id] == null ? t : g.sup[p.id] + (t - g.sup[p.id]) * speed); });
  }
  for (const p of S.parties) { p.last = p.poll; p.poll = 0; }
  for (const l of LK) {
    const st = S.states[l], ws = S.parties.map(p => zug(S, l, p)), sum = ws.reduce((a, b) => a + b, 0) * 1.05 + 1;
    S.parties.forEach((p, i) => { const t = 100 * ws[i] / sum, o = st.sup[p.id]; st.sup[p.id] = Math.round((o == null ? t : o + (t - o) * speed) * 100) / 100; p.poll += st.sup[p.id] * LAENDER[l].ew / EW_SUMME; });
  }
  S.sonst = Math.max(0, r1(100 - S.parties.reduce((a, p) => a + p.poll, 0)));
}
export const zufrieden = S => S.groups.reduce((a, g) => a + g.w * g.sat, 0);
function calcSat(S, speed = .5) {
  for (const g of S.groups) {
    let i = 0, w = 0; for (const k in g.ind) { i += g.ind[k] * S.land[k]; w += g.ind[k]; } i /= w;
    let d = 0, q = 0; for (const t of TK) { q += g.sal[t]; d += g.sal[t] * Math.abs(g.ideal[t] - S.policy[t]) / 4; }
    const target = clamp(.68 * i + .32 * clamp(100 * (1 - d / q - .52) / .42));
    g.sat = r1(g.sat + (target - g.sat) * speed);
  }
}

// ---------- Monat ----------
const cardOk = (S, p, c) => !c.wann || (c.wann === 'reg' && isGov(S, p.id)) || (c.wann === 'kanzler' && S.gov?.kanzler === p.id) || (S.gov && !isGov(S, p.id) && (c.wann === 'opp' || (c.wann === 'oppbt' && inBt(p))));
export const monatName = S => { const i = S.round - 1; return MONATE[i % 12] + ' ' + (2027 + Math.floor(i / 12)); };
const amt = (S, p, m) => S.gov?.min[m] === p.id;

function newMonth(S) {
  S.round++; S.phase = 'monat';
  const keys = Object.keys(EVENTS).filter(k => !(S.evLast || []).includes(k) && (!EVENTS[k].mon || EVENTS[k].mon.includes((S.round - 1) % 12 + 1)));
  const ev = S.round === 1 ? 'ruhig' : pick(S, keys); S.evLast = [...(S.evLast || []), ev].slice(-9); S.event = ev;
  const E = EVENTS[ev]; for (const k in E.ind) S.land[k] = clamp(S.land[k] + E.ind[k], 3, 97);
  for (const t in E.heat) S.heat[t] = Math.min(1.8, S.heat[t] + E.heat[t]);
  const mo = (S.round - 1) % 12, kalt = mo <= 1 || mo === 11; // Wettervorhersage je Land, sie stimmt meistens
  for (const l of LK) { const z = rnd(S); S.states[l].wetter = z < (kalt ? .28 : .42) ? 'sonne' : z < .66 ? 'wolken' : kalt && z > .8 ? 'schnee' : 'regen'; }
  S.challenge = S.round > 1 && S.restMonate > 1 && (S.round % 2 === 0 || S.settings.szenario === 'chaos') ? { k: pick(S, Object.keys(CHALLENGE).filter(k => k !== S.chLetzte)), seed: Math.floor(rnd(S) * 1e9) } : null; if (S.challenge) S.chLetzte = S.challenge.k;
  S.deals = S.deals.filter(d => d.r >= S.round - 1); S.frei = S.frei.filter(f => f.r >= S.round); S.zusagen = S.zusagen.filter(z => z.r >= S.round);
  for (const p of S.parties) {
    if (S.restMonate === 1) p.card = 'duell';
    else if (S.round > 1 && rnd(S) < (S.challenge ? .3 : .75)) {
      const own = Object.keys(CARDS).filter(k => cardOk(S, p, CARDS[k]) && !p.cards.includes(k)), special = own.filter(k => CARDS[k].wann);
      p.card = special.length && rnd(S) < .5 ? pick(S, special) : pick(S, own.length ? own : Object.keys(CARDS).filter(k => !CARDS[k].wann));
      p.cards = [...p.cards, p.card].slice(-14);
    } else p.card = null;
    if (S.round > 1) ziehe(S, p, 2 + (amt(S, p, 'wirtschaft') ? 1 : 0) + p.extraKarten + (p.mehrKarten || 0));
    p.extraKarten = 0; p.plan = null; p.ready = !p.human || p.bot;
  }
  calcSat(S, .25);
  S.kiPlan = {}; for (const p of S.parties) if (!p.human || p.bot) S.kiPlan[p.id] = aiPlan(S, p);
  if (S.round > 1) for (const p of S.parties) if (p.human && !p.bot && rnd(S) < .34) kiAngebot(S, p);
}

export function teamsOf(S, p, plan) { return Math.max(1, 3 + (p.abt.basis >= 1 ? 1 : 0) + (p.abt.basis >= 3 ? 1 : 0) + (amt(S, p, 'arbeit') ? 1 : 0) - p.sperre - (p.unity < 28 ? 1 : 0)) + 2 * (plan?.karten || []).filter(c => p.hand.find(h => h.i === c.i)?.k === 'extra').length; }
export function canDo(S, p, a) {
  const g = isGov(S, p.id);
  switch (AUFTRAG[a]?.wer) {
    case 'bt': return inBt(p) && !!S.gov && !S.neuwahl && S.gov.kanzler !== p.id;
    case 'opp': return !!S.gov && !g && !S.neuwahl;
    case 'mv': return !!S.gov && S.gov.kanzler !== p.id && p.seats >= 40 && !S.neuwahl && S.mvSperre <= 0 && S.restMonate > 2 && !S.bills.some(b => b.typ === 'mv');
    case 'reg': return g;
    case 'ressort': return g && Object.values(S.gov.min).includes(p.id);
  }
  return !!AUFTRAG[a];
}
export const bueroKosten = (S, p) => Math.round(AUFTRAG.buero.cost * (amt(S, p, 'wohnen') ? .5 : 1) * (p.stil === 'bau' ? .67 : 1));
export const teamKosten = (S, p, t) => (t.o === 'buero' ? bueroKosten(S, p) : AUFTRAG[t.o]?.cost || 0) + (t.o === 'wk' ? EINSATZ[t.geld] || 0 : 0);
export const abtKosten = (p, a) => ABT_KOSTEN[p.abt[a]] == null ? null : Math.round(ABT_KOSTEN[p.abt[a]] * (p.stil === 'bau' ? .67 : 1));
export function planKosten(S, p, plan) {
  let c = 0; for (const t of plan.teams || []) c += teamKosten(S, p, t);
  for (const x of plan.karten || []) { const h = p.hand.find(y => y.i === x.i); if (h) c += karteKosten(p, h.k); }
  if (plan.bau) c += abtKosten(p, plan.bau) || 0; if (plan.kamp) c += plan.kamp.geld;
  return c;
}
// Wucht einer Aktion vor Ort: hängt an Wetter, Stadt oder Land, Geld, Büro und Ausbau. Zweimal dasselbe am selben Ort langweilt
export function kraft(S, p, t, wetter = S.states[t.s].wetter, stufe = 1) {
  if (t.o === 'buero') return r1((1 + .6 * (p.buero[t.s] || 0)) * stufe);
  const a = LAENDER[t.s].art, nass = wetter === 'regen' || wetter === 'schnee', G = t.art === 'gegen' ? 0 : t.art === 'buehne' ? { sonne: 4.6, wolken: 3.2, regen: 1, schnee: .7 }[wetter] : t.art === 'grill' ? { land: 4, mix: 2.7, stadt: 1.2 }[a] * (nass ? .7 : 1) : t.art === 'party' ? { land: 1.1, mix: 2.7, stadt: 4.2 }[a] * (nass ? .8 : 1) : 2.4;
  if (!G) return 0;
  return r1((G * (p.letzte[t.s] === t.art && t.art !== 'tuer' ? .65 : 1) + [0, 1.6, 2.8][t.geld || 0] + .6 * (p.buero[t.s] || 0) + (p.abt.basis >= 2 ? .8 : 0)) * stufe);
}

export function lawOpts(S, topic) { return LAWS[topic].map((l, i) => ({ ...l, topic, lvl: i + 1, gilt: Math.abs(S.policy[topic] - (i + 1)) < .35 })); }

export function setPlan(S, id, plan) {
  const p = party(S, id); if (S.phase !== 'monat' || !p || plan.round !== S.round) return false;
  p.plan = pruefe(S, p, plan); p.ready = true; return true;
}
function pruefe(S, p, plan) { // nur übernehmen, was erlaubt und bezahlbar ist
  const N = { round: S.round, card: plan.card ?? null, votes: plan.votes || {}, law: plan.law || null, kamp: null, spiel: null, teams: [], karten: [], bau: null, kurs: null, zuend: null, raus: !!plan.raus };
  const passt = () => planKosten(S, p, N) <= Math.max(0, p.money);
  if (plan.bau && ABT[plan.bau] && abtKosten(p, plan.bau) != null) { N.bau = plan.bau; if (!passt()) N.bau = null; }
  if (plan.kurs && TOPICS[plan.kurs.t] && plan.kurs.l >= 1 && plan.kurs.l <= 5) N.kurs = { t: plan.kurs.t, l: Math.round(plan.kurs.l) };
  const k = plan.kamp; if (k && GROUPS[k.g] && TOPICS[k.t] && KANAL[k.k] && TONART[k.ton]) { N.kamp = { g: k.g, t: k.t, k: k.k, ton: k.ton, geld: clamp(Math.round((+k.geld || 10) / 10) * 10, 10, 80), text: String(k.text || '').replace(/[<>\u0000-\u001f]/g, '').slice(0, 42) }; while (!passt() && N.kamp.geld > 10) N.kamp.geld -= 10; if (!passt()) N.kamp = null; }
  if (S.challenge && plan.spiel && PREISE[plan.spiel.preis]) N.spiel = { punkte: clamp(Math.round(+plan.spiel.punkte || 0)), preis: plan.spiel.preis, p: party(S, plan.spiel.p) && plan.spiel.p !== p.id ? plan.spiel.p : null };
  for (const x of plan.karten || []) {
    const h = p.hand.find(c => c.i === x.i), K = h && TAKTIK[h.k]; if (!K || N.karten.some(c => c.i === x.i) || N.karten.length >= kartenMax(p)) continue;
    if (K.ziel === 'partei' && (!party(S, x.p) || x.p === p.id) || K.ziel === 'land' && !LAENDER[x.s] || K.ziel === 'gruppe' && !GROUPS[x.g] || K.ziel === 'thema' && !TOPICS[x.t]) continue;
    N.karten.push({ i: x.i, p: x.p, s: x.s, g: x.g, t: x.t }); if (!passt()) N.karten.pop();
  }
  if (plan.zuend && p.akten[plan.zuend] >= 1 && N.karten.length < kartenMax(p)) N.zuend = plan.zuend;
  for (const t of plan.teams || []) {
    const A = AUFTRAG[t.o]; if (!A || !canDo(S, p, t.o) || N.teams.length >= teamsOf(S, p, N)) continue;
    if (A.wo === 'land' && !LAENDER[t.s] || t.o === 'wk' && !ARTEN[t.art] || A.wo === 'partei' && (!party(S, t.p) || t.p === p.id) || A.wo === 'gesetz' && !LAWS[t.t]?.[t.l - 1] || A.wo === 'ressort' && S.gov?.min[t.m] !== p.id) continue;
    if (['mv', 'gesetz', 'innen'].includes(t.o) && N.teams.some(x => x.o === t.o)) continue;
    if (t.o === 'buero' && (p.buero[t.s] || 0) + N.teams.filter(x => x.o === 'buero' && x.s === t.s).length >= 3) continue;
    N.teams.push({ o: t.o, s: t.s, p: t.p, t: t.t, l: t.l, m: t.m, art: t.art, geld: t.o === 'wk' ? clamp(Math.round(+t.geld || 0), 0, 2) : 0 }); if (!passt()) N.teams.pop();
  }
  return N;
}
export function unPlan(S, id) { const p = party(S, id); if (S.phase === 'monat' && p) p.ready = false; }

export const TENDENZ = (S, p, b) => { // >0 heißt eher Ja
  if (b.typ === 'mv') {
    const by = party(S, b.by), k = party(S, S.gov.kanzler);
    if (p.id === by.id) return 9; if (p.id === k.id) return -9;
    return affinity(S, p, by) - .55 * affinity(S, p, k) + (44 - zufrieden(S)) / 28 - (isGov(S, p.id) ? 1.1 : 0);
  }
  if (b.by === p.id) return 9;
  const d = Math.abs(p.pos[b.topic] - b.lvl), g = isGov(S, p.id), bg = isGov(S, b.by);
  let v = 1.15 - d * (p.focus.includes(b.topic) ? 1.15 : .95) + rel(S, p.id, b.by) / 220 + (party(S, b.by).iso || 0);
  if (g && bg) v += d >= 3 ? .7 : 1.4;
  if (g && !bg) v -= .5;
  if (!g && bg) v -= .3;
  return v;
};
// Bundesrat: Länder stimmen wie die Partei, die dort regiert. Alles außer Ja zählt als Nein
export const brauchtBr = b => b.typ !== 'mv' && BR_THEMEN.includes(b.topic);
export const brPrognose = (S, b) => S.parties.reduce((a, p) => a + (TENDENZ(S, p, b) > 0 ? brStimmen(S, p.id) : 0), 0);
export function prognose(S, b) { return S.parties.filter(inBt).reduce((a, p) => a + (TENDENZ(S, p, b) > 0 ? p.seats : 0), 0); }

// ---------- KI ----------
const effScore = (S, p, e) => {
  if (!e) return 0; let s = 0;
  s += (e.money || 0) / (p.money < 50 ? 7 : 14) + (e.trust || 0) * (p.trust < 45 ? 1.4 : .9) + (e.unity || 0) * (p.unity < 45 ? 1.2 : .5) + (e.aw || 0) * (p.aw < 40 ? 1.7 : .9) + (e.members || 0) / 300;
  for (const g in e.bond || {}) s += e.bond[g] * 5; for (const g in e.bondNeg || {}) s += e.bondNeg[g] * 5;
  if (e.pressure) s += isGov(S, p.id) ? -e.pressure * .7 : e.pressure * .5;
  for (const k in e.ind || {}) s += e.ind[k] * .4;
  return s;
};
const wahlNah = S => S.restMonate <= 3;
export function rivale(S, p) { // wer steht im Weg?
  if (S.settings.szenario === 'alle' && p !== S.parties[0]) return S.parties[0];
  return S.parties.filter(q => q !== p && !(isGov(S, p.id) && isGov(S, q.id))).sort((a, b) => (b.poll + (isGov(S, b.id) ? 5 : 0) - rel(S, p.id, b.id) / 25 - Math.abs(b.poll - p.poll) * .35) - (a.poll + (isGov(S, a.id) ? 5 : 0) - rel(S, p.id, a.id) / 25 - Math.abs(a.poll - p.poll) * .35))[0];
}
// Kampagne der KI: nutzt, was sie schon weiß, und probiert sonst aus
function kiKampagne(S, p, geld) {
  const g = [...S.groups].sort((a, b) => b.w * fit(S, b, p) * (.7 + rnd(S) * .6) - a.w * fit(S, a, p) * (.7 + rnd(S) * .6))[0], w = p.wissen[g.id] || { k: {}, t: {} }, wahl = (A, K) => { const gut = A.filter(x => K[x] === 2), ok = A.filter(x => K[x] === 1), neu = A.filter(x => K[x] == null); return gut.length ? gut[0] : ok.length && rnd(S) < .4 ? ok[0] : pick(S, neu.length ? neu : A); };
  const ton = wahl(Object.keys(TONART), w.t); return { g: g.id, t: [...TK].sort((a, b) => Math.abs(g.ideal[a] - p.pos[a]) - Math.abs(g.ideal[b] - p.pos[b]) + (rnd(S) - .5) * 1.5)[0], k: wahl(Object.keys(KANAL), w.k), ton, geld: clamp(Math.round(geld / 10) * 10, 10, 60), text: pick(S, SPRUECHE[ton]) };
}
const besteArt = (S, p, l) => Object.keys(ARTEN).filter(a => a !== 'gegen').map(art => ({ art, k: kraft(S, p, { o: 'wk', s: l, art, geld: 0 }) * (.85 + rnd(S) * .3) })).sort((a, b) => b.k - a.k)[0].art;

// ---------- Deals ----------
export const frieden = (S, a, b) => (S.pakte[rk(a, b)] || 0) >= S.round;
const fluessig = (S, p) => p.money - (p.ready && p.human && !p.bot && p.plan ? planKosten(S, p, p.plan) : 0);
export function deal(S, von, x) { // x: {an, typ, geld, s, b}. geld > 0: wir zahlen
  const p = party(S, von), q = party(S, x.an); if (S.phase !== 'monat' || !p || !q || p === q || !['ruhe', 'land', 'stimme'].includes(x.typ)) return null;
  if (S.deals.filter(d => d.von === von && d.r === S.round).length >= 3 || x.typ === 'land' && !LAENDER[x.s] || x.typ === 'ruhe' && frieden(S, von, q.id)) return null;
  const bill = x.typ === 'stimme' && S.bills.find(b => b.id === x.b); if (x.typ === 'stimme' && !bill) return null;
  const d = { id: 'd' + S.round + '_' + S.deals.length + '_' + Math.floor(rnd(S) * 1e5), von, an: q.id, typ: x.typ, geld: clamp(Math.round(+x.geld || 0), -80, 80), s: x.s, b: x.b, st: 'offen', r: S.round }; if (d.geld > 0 && fluessig(S, p) < d.geld) return null;
  S.deals.push(d); if (!q.human || q.bot) dealAntwort(S, d.id, q.id, dealWert(S, q, d) > 0); return d;
}
export function dealWert(S, q, d) { // >0: KI nimmt an
  const p = party(S, d.von), r = rel(S, p.id, q.id) / 100, g = d.geld / 45, stur = { hart: -.25, stur: -.15, zock: .1, dieb: .15 * Math.sign(d.geld) }[q.stil] || 0;
  if (d.typ === 'ruhe') return .1 + r * .6 + g + stur - (rivale(S, q) === p ? .35 : 0) + (rnd(S) - .5) * .2;
  if (d.typ === 'land') return -.25 - LAENDER[d.s].ew / 26 - (S.states[d.s].holder === q.id ? .7 : 0) - q.praes[d.s] / 14 + r * .4 + g * 1.1 + stur + (rnd(S) - .5) * .2;
  const b = S.bills.find(b => b.id === d.b); return b ? TENDENZ(S, q, b) * .8 + g + r * .3 + stur - .1 : -1;
}
export function dealAntwort(S, id, pid, ja) {
  const d = S.deals.find(x => x.id === id && x.an === pid && x.st === 'offen'); if (!d || S.phase !== 'monat') return;
  const p = party(S, d.von), q = party(S, d.an), zahlt = d.geld > 0 ? p : q; if (ja && Math.abs(d.geld) > fluessig(S, zahlt)) ja = false;
  d.st = ja ? 'ja' : 'nein'; if (!ja) return; p.money -= d.geld; q.money += d.geld; addRel(S, p.id, q.id, 14);
  if (d.typ === 'ruhe') S.pakte[rk(p.id, q.id)] = S.round + 2; if (d.typ === 'land') S.frei.push({ p: q.id, fuer: p.id, s: d.s, r: S.round }); if (d.typ === 'stimme') S.zusagen.push({ p: q.id, fuer: p.id, b: d.b, r: S.round });
  for (const x of [p, q]) if (!x.human || x.bot) { S.kiPlan[x.id] = aiPlan(S, x); if (d.typ === 'stimme') S.kiPlan[x.id].votes[d.b] = x === q ? 'ja' : S.kiPlan[x.id].votes[d.b]; }
}
function kiAngebot(S, me) { // eine KI-Partei meldet sich von selbst
  const L = S.parties.filter(p => (!p.human || p.bot) && !frieden(S, p.id, me.id)); if (!L.length) return; const p = rnd(S) < .5 ? rivale(S, me) : pick(S, L); if (!p || p.human && !p.bot || frieden(S, p.id, me.id)) return;
  const typ = rnd(S) < .6 ? 'ruhe' : 'land', reich = p.money > 70, d = { id: 'k' + S.round + p.id, von: p.id, an: me.id, typ, geld: 0, st: 'offen', r: S.round };
  if (typ === 'ruhe') d.geld = reich && rnd(S) < .5 ? 10 + 10 * Math.floor(rnd(S) * 3) : me.money > 40 ? -(10 + 10 * Math.floor(rnd(S) * 3)) : 0; else { const l = [...LK].sort((a, b) => me.praes[b] * p.praes[b] - me.praes[a] * p.praes[a])[Math.floor(rnd(S) * 2)]; if (!reich) return; d.s = l; d.geld = 20 + 10 * Math.floor(rnd(S) * 4); }
  S.deals.push(d);
}
function verrat(S, p, q, show, log) { // Angriff trotz Waffenruhe
  delete S.pakte[rk(p.id, q.id)]; p.stats.verrat++; addRel(S, p.id, q.id, -45); for (const x of S.parties) if (x !== p && x !== q) addRel(S, p.id, x.id, -7);
  log(p, 'verrat', `${q.short} verraten`, apply(S, p, { trust: -8 }, {})); log(q, 'verrat', `Verrat durch ${p.short}`, apply(S, q, { trust: 3, unity: 5 }, {})); show.push({ k: 'verrat', von: p.id, ziel: q.id });
}

function aiPlan(S, p) {
  const N = { round: S.round, card: null, votes: {}, law: null, teams: [], karten: [], bau: null, kurs: null, zuend: null, kamp: null, spiel: null }, gov = isGov(S, p.id), z = zufrieden(S), riv = rivale(S, p), r = x => x * (.65 + rnd(S) * .7);
  if (p.card === 'duell') N.card = [0, 1, 2].map(() => Math.floor(rnd(S) * 3));
  else if (p.card) { const o = CARDS[p.card].opts.map(o => effScore(S, p, o.eff) + (o.risk ? o.risk.p * effScore(S, p, o.risk.eff) : 0) + rnd(S) * 5); N.card = o.indexOf(Math.max(...o)); }
  for (const b of S.bills) { const v = TENDENZ(S, p, b) + (rnd(S) - .5) * .35 + (S.zusagen.some(z => z.p === p.id && z.b === b.id) ? 3 : 0); N.votes[b.id] = v > .1 ? 'ja' : v < -.1 ? 'nein' : 'enth'; }
  if (S.gov?.kanzler === p.id) N.law = aiLaw(S, p);
  let geld = p.money - (wahlNah(S) ? 0 : 15);
  // Zentrale ausbauen, solange die Wahl weit weg ist
  if (S.restMonate > 3) { const o = ['basis', 'finanzen', 'medien', 'abwehr', 'recherche', 'daten'].filter(a => abtKosten(p, a) != null && a !== 'daten').map(a => ({ a, s: r({ basis: 10, finanzen: S.restMonate > 5 ? 9 : 5, medien: 7, abwehr: 4, recherche: 4 }[a]) / (1 + p.abt[a] * .6) })).sort((x, y) => y.s - x.s)[0]; if (o && abtKosten(p, o.a) <= geld - 20) { N.bau = o.a; geld -= abtKosten(p, o.a); } }
  if (geld > 25) { N.kamp = kiKampagne(S, p, Math.min(60, geld * .4)); geld -= N.kamp.geld; }
  if (S.challenge) N.spiel = { punkte: clamp(Math.round({ leicht: 38, normal: 52, schwer: 66 }[S.settings.stufe] + (rnd(S) - .5) * 56)), preis: pick(S, ['geld', 'geld', 'bekannt', 'karten', 'denkzettel']), p: riv?.id };
  // Akte zünden, wenn sie dick genug ist oder die Wahl naht
  const ak = Object.keys(p.akten).filter(id => party(S, id) && !frieden(S, p.id, id) && p.akten[id] >= (wahlNah(S) ? 2 : 3.5)).sort((a, b) => p.akten[b] - p.akten[a])[0]; if (ak) N.zuend = ak;
  // Karten
  const best = l => l.sort((a, b) => b.v - a.v)[0]?.l, landWert = l => { const st = S.states[l], me = st.sup[p.id] || 0, top = Math.max(...S.parties.filter(q => q !== p).map(q => st.sup[q.id] || 0)); return Math.pow(LAENDER[l].ew, .5) * (st.lt <= 1 ? 2.2 : st.lt <= 3 ? 1.6 : 1) * (Math.abs(me - top) < 6 ? 1.7 : me > top ? .9 : Math.max(.45, 1.2 - (top - me) / 30)) * (st.holder === p.id ? 1.25 : 1) * (p.buero[l] ? 1.25 : 1); };
  const ziel = best(LK.map(l => ({ l, v: r(landWert(l)) })));
  const wild = ({ hart: 1.5, dieb: 1.3, trick: 1.25, stur: .7, bau: .7 }[p.stil] || 1) * (S.settings.szenario === 'halunken' ? 1.5 : 1), opfer = riv && !frieden(S, p.id, riv.id) ? riv : S.parties.filter(q => q !== p && !frieden(S, p.id, q.id)).sort((a, b) => b.poll - a.poll)[0] || null;
  const wert = { bart: 6 * wild, torte: 5 * wild, remix: 6 * wild, pizza: 6 * wild, tresor: 6 * wild, shitstorm: 5.5 * wild, chat: 5 * wild, schluessel: 5 * wild, abwerben: 5 * wild, maulwurf: 2, dementi: p.fallen.length ? 0 : 5, gegen: p.fallen.length ? 0 : 5, anwalt: p.fallen.length ? 0 : 3, viral: p.aw < 60 ? 9 : 4, prime: 7, konzert: 7, bus: 7, blitz: 7, extra: p.unity > 45 ? 8 : 2, crowd: p.money < 90 ? 9 : 4, gross: p.money < 60 ? 8 : 4, partei: p.unity < 50 ? 9 : 3, allianz: 2, nachschub: 4, endspurt: wahlNah(S) ? 12 : 4, wette: p.money > 45 ? 4 : 1, strasse: z < 50 ? 6 : 2, bonus: 7, geschenk: 5 };
  for (const { h } of p.hand.map(h => ({ h, v: r(wert[h.k] ?? 3) })).filter(x => x.v > 3.5).sort((a, b) => b.v - a.v)) {
    if (N.karten.length >= kartenMax(p) - (N.zuend ? 1 : 0)) break; const c = karteKosten(p, h.k); if (c > geld - 10 && c > 0) continue;
    const K = TAKTIK[h.k]; if (K.ziel === 'partei' && h.k !== 'allianz' && !opfer) continue;
    N.karten.push({ i: h.i, p: h.k === 'allianz' ? S.parties.filter(q => q !== p).sort((a, b) => dist(p, a) - dist(p, b))[0].id : opfer?.id, s: h.k === 'bart' ? best(LK.map(l => ({ l, v: r(LAENDER[l].ew * (S.states[l].holder === riv?.id ? 3 : 1)) }))) : ziel, g: [...S.groups].sort((a, b) => b.w * fit(S, b, p) - a.w * fit(S, a, p))[0].id, t: p.focus[0] }); geld -= c;
  }
  // Teams
  const n = teamsOf(S, p, N);
  for (let i = 0; i < n; i++) {
    const darf = l => !S.frei.some(f => f.p === p.id && f.s === l && f.r === S.round), hin = () => best(LK.filter(darf).map(l => ({ l, v: r(landWert(l)) * (N.teams.filter(t => t.s === l).length > 1 ? .4 : 1) })));
    const c = [{ v: r(10), t: () => { const l = hin(); return { o: 'wk', s: l, art: besteArt(S, p, l), geld: 0 }; } }];
    if (geld > 60) c.push({ v: r(p.stil === 'bau' ? 9 : 6), t: () => { const l = best(LK.filter(l => (p.buero[l] || 0) < 2).map(l => ({ l, v: r(landWert(l)) }))); return l && { o: 'buero', s: l }; } });
    if (opfer) c.push({ v: r(3 * wild), t: () => ({ o: 'wk', art: 'gegen', geld: 0, s: best(LK.filter(darf).map(l => ({ l, v: r(opfer.praes[l] * Math.sqrt(LAENDER[l].ew)) }))) }) }, { v: r(3.4 + (p.akten[opfer.id] ? 1 : 0)), t: () => ({ o: 'akte', p: opfer.id }) });
    if (S.parties.some(q => q.akten[p.id] >= 2)) c.push({ v: r(5), t: () => ({ o: 'innen' }) });
    if (canDo(S, p, 'demo')) c.push({ v: r(z < 44 ? 6.5 : 2), t: () => ({ o: 'demo' }) });
    if (canDo(S, p, 'mv') && prognose(S, { typ: 'mv', by: p.id }) >= MEHRHEIT) c.push({ v: 40, t: () => ({ o: 'mv' }) });
    if (gov && S.pressure > 45) c.push({ v: r(9), t: () => ({ o: 'dialog' }) });
    if (canDo(S, p, 'ressort')) { const m = IK.filter(m => S.gov.min[m] === p.id).sort((a, b) => S.land[a] - S.land[b])[0]; c.push({ v: r(S.land[m] < 42 ? 8 : 3), t: () => ({ o: 'ressort', m }) }); }
    if (canDo(S, p, 'gesetz')) { const t = p.focus.find(t => Math.abs(S.policy[t] - p.pos[t]) > 1 && prognose(S, { by: p.id, topic: t, lvl: p.pos[t] }) >= MEHRHEIT); if (t) c.push({ v: r(8), t: () => ({ o: 'gesetz', t, l: p.pos[t] }) }); }
    const t = c.sort((a, b) => b.v - a.v)[0].t(); if (!t) continue;
    if (t.o === 'wk' && t.art !== 'gegen') t.geld = geld > 90 || wahlNah(S) && geld > 45 ? 2 : geld > (wahlNah(S) ? 22 : 45) ? 1 : 0;
    const k = teamKosten(S, p, t); if (k > geld && k > 0) { t.o = 'wk'; t.s = t.s || ziel; t.art = 'tuer'; t.geld = 0; } else geld -= k;
    N.teams.push(t);
  }
  if (gov && S.gov.kanzler !== p.id && z < 30 && p.poll < p.pct - 3 && rel(S, p.id, S.gov.kanzler) < 10 && rnd(S) < .12) N.raus = true;
  return pruefe(S, p, N);
}
function aiLaw(S, p) {
  let best = null, bs = -1e9;
  for (const t of TK) for (const l of lawOpts(S, t)) {
    if (l.gilt || S.laws.slice(-3).some(x => x.topic === t)) continue;
    const b = { by: p.id, topic: t, lvl: l.lvl }; if (prognose(S, b) < MEHRHEIT || brauchtBr(b) && brPrognose(S, b) < 35) continue;
    let s = 2.4 - Math.abs(p.pos[t] - l.lvl) * 1.6 + (p.focus.includes(t) ? 1 : 0);
    for (const k in l.eff) s += l.eff[k] * (S.land[k] < 40 ? .28 : S.land[k] > 65 ? .05 : .13) * (l.eff[k] < 0 && S.land[k] < 30 ? 2 : 1);
    s -= S.groups.reduce((a, g) => a + g.w * g.sal[t] * Math.abs(g.ideal[t] - l.lvl), 0) * .7 + rnd(S);
    if (s > bs) { bs = s; best = { t, l: l.lvl }; }
  }
  return best;
}

// ---------- Auflösung eines Monats ----------
function apply(S, p, e, out) { // Wirkungen auf eine Partei anwenden, Änderungen für den Bericht sammeln
  if (!e) return; const d = out || {};
  const put = (k, v) => { d[k] = r1((d[k] || 0) + v); };
  if (e.money) { p.money = Math.round(p.money + e.money); put('money', Math.round(e.money)); }
  if (e.members) { const m = Math.round(e.members); p.members = Math.max(500, p.members + m); put('members', m); }
  for (const k of ['trust', 'unity']) if (e[k]) { const o = p[k]; p[k] = clamp(o + e[k], 2, 98); put(k, p[k] - o); }
  if (e.aw) { const o = p.aw; p.aw = clamp(o + (e.aw > 0 ? e.aw * (p.stil === 'star' ? 1.3 : 1) * (.76 - o / 145) : e.aw), 4, 98); put('aw', p.aw - o); }
  for (const src of ['bond', 'bondNeg']) for (const g in e[src] || {}) { p.bond[g] = clamp(p.bond[g] + e[src][g], -2, 5); d.bond = { ...(d.bond || {}), [g]: r1((d.bond?.[g] || 0) + e[src][g]) }; }
  if (e.praesAll) { for (const l of LK) p.praes[l] = r1(clamp(p.praes[l] + e.praesAll, 0, 10)); d.praesAll = r1((d.praesAll || 0) + e.praesAll); }
  for (const l in e.praes || {}) { const o = p.praes[l]; p.praes[l] = r1(clamp(o + e.praes[l], 0, 10)); d.praes = { ...(d.praes || {}), [l]: r1((d.praes?.[l] || 0) + p.praes[l] - o) }; }
  if (e.pressure && S.gov && !S.neuwahl) { S.pressure = clamp(S.pressure + e.pressure); put('pressure', e.pressure); }
  for (const k in e.ind || {}) { S.land[k] = clamp(S.land[k] + e.ind[k], 3, 97); d.ind = { ...(d.ind || {}), [k]: (d.ind?.[k] || 0) + e.ind[k] }; }
  return d;
}

const abwehr = p => (p.abt.abwehr >= 3 ? .4 : p.abt.abwehr >= 1 ? .7 : 1) * (p.stil === 'stur' ? .5 : 1);
// Angriff mit Fallen des Gegners. Gibt zurück, was passiert ist
function angriff(S, von, ziel, eff, X) {
  const f = ziel.fallen.findIndex(k => k === 'gegen' || k === 'dementi');
  if (f >= 0) {
    const k = ziel.fallen.splice(f, 1)[0];
    if (k === 'dementi') { X.log(ziel, 'dementi', 'Angriff abgewehrt', {}); return 'abgewehrt'; }
    X.log(ziel, 'gegen', 'Gegenschlag sitzt', apply(S, ziel, { trust: 2 }, {})); apply(S, von, eff, X.d); return 'zurueck';
  }
  const m = abwehr(ziel) * X.mul, e = {}; for (const k in eff) e[k] = eff[k] < 0 ? eff[k] * m : eff[k];
  X.log(ziel, X.k, X.name, apply(S, ziel, e, {})); return 'ok';
}

export function resolveMonth(S) {
  const rep = S.reports = Object.fromEntries(S.parties.map(p => [p.id, []])), news = S.news = [], show = S.show = [];
  S.repMonat = monatName(S); S.repRound = S.round; S.votes = [];
  const say = (text, k = '') => news.push({ text, k }), log = (p, ico, title, d) => rep[p.id].push({ ico, title, d }), mul = p => p.human ? STUFEN[S.settings.stufe].du : STUFEN[S.settings.stufe].ki;
  const vorher = Object.fromEntries(LK.map(l => [l, fuehrt(S, l)])), alt = Object.fromEntries(S.parties.map(p => [p.id, p.poll]));
  for (const p of S.parties) if (!p.human || p.bot) p.plan = S.kiPlan?.[p.id] || aiPlan(S, p); else if (!p.plan) p.plan = pruefe(S, p, { round: S.round });

  // 1. TV-Duell und Entscheidungen
  const duell = S.parties.filter(p => p.card === 'duell');
  if (duell.length) { // drei Runden: 0 Angriff, 1 Fakten, 2 Gefühl
    const beats = (a, b) => (a === 0 && b === 2) || (a === 1 && b === 0) || (a === 2 && b === 1), W = p => Array.isArray(p.plan.card) ? p.plan.card : [0, 1, 2].map(() => Math.floor(rnd(S) * 3));
    const L = duell.map(p => ({ p, w: W(p) })), sc = L.map(({ p, w }) => ({ p, w, s: L.reduce((a, q) => a + [0, 1, 2].reduce((x, i) => x + (beats(w[i], q.w[i]) ? 1 : beats(q.w[i], w[i]) ? -1 : 0), 0), 0) / Math.max(1, L.length - 1) })).sort((a, b) => b.s - a.s);
    sc.forEach(({ p, s }, i) => log(p, 'talk', `TV-Duell: Platz ${i + 1}`, apply(S, p, { aw: 4 + 5 * Math.max(0, s), trust: 6 * s, praesAll: .35 * s }, {})));
    show.push({ k: 'duell', L: sc.map(x => ({ p: x.p.id, w: x.w, s: r1(x.s) })) }); if (sc[0].s > 0) { sc[0].p.points += 5; say(`TV-Duell: ${sc[0].p.short} vorn.`, 'tv'); }
  }
  for (const p of S.parties) if (p.card && p.card !== 'duell') {
    const C = CARDS[p.card], o = C.opts[p.plan.card];
    if (!o) { log(p, 'achtung', C.title, apply(S, p, { trust: -4 }, {})); continue; }
    const d = apply(S, p, o.eff, {}); let t = o.label;
    if (o.risk && rnd(S) < o.risk.p) { apply(S, p, o.risk.eff, d); t = o.risk.text; if ((o.risk.eff.trust || 0) < -8) { say(`${p.short}: ${o.risk.text}.`, 'skandal'); show.push({ k: 'news', p: p.id, text: o.risk.text, ico: 'achtung' }); } }
    log(p, 'wahl', t, d);
  }

  // Challenge: alle haben dasselbe Spiel gespielt
  if (S.challenge) {
    const L = S.parties.filter(p => p.plan.spiel).map(p => ({ p, n: p.plan.spiel.punkte + rnd(S) * .5 })).sort((a, b) => b.n - a.n); const erg = [];
    L.forEach(({ p, n }, i) => { const f = [1, .5, .25][i] || 0, x = f * (p.stil === 'zock' ? 1.5 : 1), w = p.plan.spiel; if (i === 0) { p.stats.challenges++; p.points += 4; }
      if (f && n >= 1) { if (w.preis === 'geld') log(p, 'pokal', `${CHALLENGE[S.challenge.k].name} Platz ${i + 1}`, apply(S, p, { money: 60 * x }, {})); else if (w.preis === 'bekannt') log(p, 'pokal', `${CHALLENGE[S.challenge.k].name} Platz ${i + 1}`, apply(S, p, { aw: 13 * x, trust: 3 * x }, {})); else if (w.preis === 'karten') { p.extraKarten += Math.max(1, Math.round(2 * x)); log(p, 'pokal', `${CHALLENGE[S.challenge.k].name} Platz ${i + 1}`, {}); } else { const q = party(S, w.p) || rivale(S, p); log(p, 'pokal', `Denkzettel für ${q.short}`, {}); log(q, 'torte', `Denkzettel von ${p.short}`, apply(S, q, { money: -Math.min(35 * x, Math.max(0, q.money)), trust: -6 * x }, {})); addRel(S, p.id, q.id, -8); } }
      erg.push([p.id, Math.round(w.punkte), i < 3 ? w.preis : null, w.preis === 'denkzettel' ? (party(S, w.p) || rivale(S, p)).id : null]); });
    if (erg.length) show.push({ k: 'challenge', c: S.challenge.k, erg });
  }

  // 2. Abstimmungen über die Entwürfe vom letzten Monat
  for (const b of S.bills) {
    if (b.typ === 'mv' && !S.gov) continue;
    const v = {}, sum = { ja: 0, nein: 0, enth: 0 };
    for (const p of S.parties) { const x = ['ja', 'nein', 'enth'].includes(p.plan.votes[b.id]) ? p.plan.votes[b.id] : 'enth'; if (inBt(p) || brauchtBr(b) && brStimmen(S, p.id)) v[p.id] = x; sum[x] += p.seats; }
    for (const z of S.zusagen.filter(z => z.b === b.id)) if (v[z.p] !== 'ja') { const a = party(S, z.p), q = party(S, z.fuer); a.stats.verrat++; addRel(S, a.id, q.id, -30); log(a, 'verrat', `Zusage an ${q.short} gebrochen`, apply(S, a, { trust: -6 }, {})); show.push({ k: 'verrat', von: a.id, ziel: q.id, stimme: 1 }); }
    const by = party(S, b.by), bt = b.typ === 'mv' ? sum.ja >= MEHRHEIT : sum.ja > sum.nein, br = brauchtBr(b) ? S.parties.reduce((a, p) => a + (v[p.id] === 'ja' ? brStimmen(S, p.id) : 0), 0) : null, ok = bt && (br == null || br >= 35);
    S.votes.push({ ...b, v, sum, ok, br }); show.push({ k: 'gesetz', b: b.id });
    if (b.typ === 'mv') { voteMv(S, b, v, sum, ok, say, log); continue; }
    const law = LAWS[b.topic][b.lvl - 1];
    for (const p of S.parties.filter(p => v[p.id])) { // Wähler merken sich, wie eine Partei abstimmt
      const x = v[p.id], dd = Math.abs(p.pos[b.topic] - b.lvl), e = { bond: {} };
      if (x !== 'enth') for (const g of S.groups) { const m = (1 - Math.abs(g.ideal[b.topic] - b.lvl) / 2) * g.sal[b.topic] * .08; e.bond[g.id] = r1((x === 'ja' ? m : -m) * 10) / 10; }
      if (x === 'ja' && dd >= 2) { e.trust = -2 * (dd - 1); e.unity = -3 * (dd - 1); }
      if (x === 'nein' && dd === 0) e.trust = -3;
      const d = apply(S, p, e, {}); delete d.bond; if (d.trust || d.unity) log(p, 'gesetz', x === 'ja' ? 'Gegen das eigene Programm gestimmt' : 'Eigene Forderung abgelehnt', d);
    }
    if (ok) {
      S.policy[b.topic] = r1(S.policy[b.topic] + (b.lvl - S.policy[b.topic]) * .65);
      for (const k in law.eff) S.land[k] = clamp(S.land[k] + law.eff[k], 3, 97);
      S.laws.push({ topic: b.topic, lvl: b.lvl, by: b.by, r: S.round }); by.stats.gesetze++;
      for (const p of S.parties) if (p.pos[b.topic] === b.lvl && v[p.id] === 'ja') { const pt = p.focus.includes(b.topic) ? 6 : 3; p.points += pt; log(p, 'points', `„${law.name}“ ist Gesetz`, { points: pt }); }
      say(`„${law.name}“ ist jetzt Gesetz.`, 'gesetz');
    } else {
      say(bt ? `Der Bundesrat stoppt „${law.name}“.` : `„${law.name}“ fällt im Bundestag durch.`, 'gesetz');
      if (isGov(S, b.by) && !S.neuwahl) { S.pressure = clamp(S.pressure + 10); apply(S, by, { trust: -3 }); }
      if (bt) for (const p of S.parties) if (v[p.id] !== 'ja' && brStimmen(S, p.id) >= 6 && !isGov(S, p.id)) { p.points += 3; log(p, 'staat', 'Im Bundesrat blockiert', { points: 3 }); }
    }
    for (const p of S.parties.filter(inBt)) if (p.id !== b.by) addRel(S, p.id, b.by, v[p.id] === 'ja' ? 4 : v[p.id] === 'nein' ? -3 : 0);
  }
  S.bills = [];

  // 3. Zentrale und Kurs
  for (const p of S.parties) {
    p.money -= planKosten(S, p, p.plan); p.wandel = Math.max(0, p.wandel - 1);
    if (p.plan.bau) { p.abt[p.plan.bau]++; log(p, 'bau', `${ABT[p.plan.bau].name} Stufe ${p.abt[p.plan.bau]}`, {}); if (p.plan.bau === 'daten') { const G = p.abt.daten >= 2 ? S.groups : shuffle(S, S.groups.filter(g => !p.knows.includes(g.id))).slice(0, 3); for (const g of G) lerne(p, g, g.mag.k, g.mag.t); p.knows = [...new Set([...p.knows, ...G.map(g => g.id)])]; } }
    const K = p.plan.kurs; if (K && p.pos[K.t] !== K.l) { const d = Math.abs(p.pos[K.t] - K.l); p.pos[K.t] = K.l; p.wandel = 2; log(p, 'kurs', `Neuer Kurs: ${TOPICS[K.t].name}`, apply(S, p, { trust: -4 * d, unity: -3 * d }, {})); say(`${p.short}: neuer Kurs bei „${TOPICS[K.t].name}“.`, 'kurs'); }
  }

  // Kampagnen: Treffer bei Thema, Kanal und Ton. Wer danebenliegt, blamiert sich
  for (const p of S.parties) { const K = p.plan.kamp; if (!K) continue; const g = S.groups.find(x => x.id === K.g), kn = g.mag.k === K.k ? 2 : g.mag.k2 === K.k ? 1 : 0, tn = g.mag.t === K.ton ? 2 : g.mag.t2 === K.ton ? 1 : 0, d = Math.abs(g.ideal[K.t] - p.pos[K.t]), th = d <= .75 ? 2 : d <= 1.6 ? 1 : 0, n = kn + tn + th; lerne(p, g, K.k, K.ton); (p.wissen[g.id].th ??= {})[K.t] = th;
    const geldF = .55 + K.geld / 65, stern = n >= 6 ? 5 : n >= 5 ? 4 : n >= 3 ? 3 : n >= 2 ? 2 : 1, wild = K.ton === 'wut' || K.ton === 'irre' ? 1.35 : 1, e = { bond: { [g.id]: r1([0, -.5, .3, .9, 1.7, 2.6][stern] * geldF * mul(p)) }, aw: [0, 3, 3.5, 5, 7.5, 11][stern] * geldF * mul(p) * (stern === 1 ? wild : 1), trust: [0, -5 * wild, -1, 1, 3, 5][stern] };
    if (stern === 5) { p.stats.volltreffer++; p.points += 3; } log(p, 'kampagne', ['', 'Kampagne: Totalausfall', 'Kampagne: lahm', 'Kampagne: ganz okay', 'Kampagne: sitzt', 'Kampagne: Volltreffer!'][stern], apply(S, p, e, {}));
    show.push({ k: 'kampagne', p: p.id, K, stern, kn, tn, th }); }

  // 4. Karten: erst Fallen, dann eigene, dann Angriffe
  const spiel = [];
  for (const p of shuffle(S, S.parties)) for (const x of p.plan.karten) { const h = p.hand.find(c => c.i === x.i); if (!h) continue; p.hand = p.hand.filter(c => c !== h); spiel.push({ p, x, k: h.k, T: TAKTIK[h.k] }); }
  const rang = { falle: 0, plus: 1, angriff: 2 }; spiel.sort((a, b) => rang[a.T.typ] - rang[b.T.typ]);
  for (const { p, x, k, T } of spiel) {
    const q = x.p && party(S, x.p), m = mul(p), done = e => log(p, k, T.name, apply(S, p, e, {}));
    if (T.typ === 'falle') { if (p.fallen.length < 2) p.fallen.push(k); continue; }
    if (T.typ === 'plus') switch (k) {
      case 'viral': done({ aw: vary(S, 10) * m, bond: { jung: .3 } }); break;
      case 'prime': done({ aw: 8 * m, trust: 5 }); break;
      case 'konzert': done({ aw: 3, praes: { [x.s]: 3 * m } }); break;
      case 'bus': done({ aw: 2, praes: Object.fromEntries([x.s, ...LAENDER[x.s].n].map(l => [l, 1.1 * m])) }); break;
      case 'blitz': if ((p.buero[x.s] || 0) < 3) { p.buero[x.s] = (p.buero[x.s] || 0) + 1; done({ praes: { [x.s]: .8 } }); } break;
      case 'extra': done({ unity: -7 }); break;
      case 'crowd': done({ money: vary(S, 40), members: vary(S, 900) }); break;
      case 'gross': if (rnd(S) < .3) { done({ money: 95, trust: -11 }); say(`Wirbel um Großspende: ${p.short}.`, 'skandal'); show.push({ k: 'news', p: p.id, text: 'Großspende aufgeflogen', ico: 'money' }); } else done({ money: 95 }); break;
      case 'partei': done({ unity: 18, trust: 3 }); break;
      case 'allianz': addRel(S, p.id, q.id, 32); done({}); log(q, 'reden', `Kaffee mit ${p.short}`, {}); break;
      case 'wette': { const g = rnd(S) < .5; done({ money: g ? 90 : -40 }); if (g) show.push({ k: 'news', p: p.id, text: 'Frechheit siegt', ico: 'wette' }); break; }
      case 'nachschub': p.extraKarten += 3; done({}); break;
      case 'endspurt': done({ aw: 3, praesAll: .7 * m }); break;
      case 'strasse': done({ pressure: 12, aw: 2 }); break;
      case 'bonus': done({ trust: 7, pressure: -12 }); break;
      case 'geschenk': done({ bond: Object.fromEntries(GK.map(g => [g, .5])), ind: { haushalt: -6 } }); break;
    }
    else {
      const X = { d: {}, mul: m * (p.stil === 'hart' ? 1.4 : 1), k, name: `${T.name}, von ${p.short}`, log }; let z = k === 'bart' ? S.parties.filter(r => r !== p).sort((a, b) => b.praes[x.s] - a.praes[x.s])[0] : q, erg = 'ok';
      if (frieden(S, p.id, z.id)) { verrat(S, p, z, show, log); X.mul *= 1.5; } p.stats.streiche++;
      if (k === 'bart') { erg = angriff(S, p, z, {}, X); const w = erg === 'zurueck' ? p : erg === 'ok' ? z : null; if (w) w.praes[x.s] = r1(w.praes[x.s] * (1 - .5 * (w === z ? abwehr(z) : 1))); }
      else {
        addRel(S, p.id, z.id, -12);
        if (k === 'torte') { erg = angriff(S, p, z, z.wandel ? { trust: -12 } : { trust: -8 }, X); apply(S, p, { aw: 3 }, X.d); }
        if (k === 'remix') { erg = angriff(S, p, z, { trust: -6 }, X); if (erg === 'ok') apply(S, p, { aw: 7 }, X.d); }
        if (k === 'pizza') erg = angriff(S, p, z, { money: -Math.min(30, Math.max(0, z.money)) }, X);
        if (k === 'shitstorm') { if (rnd(S) < .2) { erg = 'zurueck'; apply(S, p, { trust: -8 }, X.d); } else erg = angriff(S, p, z, { trust: -11, aw: 3 }, X); }
        if (k === 'chat') erg = angriff(S, p, z, { unity: -15, trust: -2 }, X);
        if (k === 'schluessel') { erg = angriff(S, p, z, {}, X); (erg === 'zurueck' ? p : erg === 'ok' ? z : {}).sperreNeu = 1; }
        if (k === 'abwerben') { const n = Math.round(z.members * .125); erg = angriff(S, p, z, { members: -n, unity: -4 }, X); if (erg === 'ok') apply(S, p, { members: n * abwehr(z) }, X.d); }
        if (k === 'tresor') { const n = Math.min(45, Math.max(0, z.money)); erg = angriff(S, p, z, { money: -n }, X); if (erg === 'ok') apply(S, p, { money: n * abwehr(z) * m }, X.d); }
        if (k === 'maulwurf') { erg = angriff(S, p, z, {}, X); if (erg === 'ok') { p.akten[z.id] = Math.min(4, (p.akten[z.id] || 0) + 1); p.spion = { id: z.id, r: S.round, hand: z.hand.map(c => c.k), mission: z.mission }; } }
      }
      if (erg === 'ok' && p.stil === 'dieb' && z.money > 0) { const n = Math.min(12, z.money); z.money -= n; apply(S, p, { money: n }, X.d); }
      log(p, k, erg === 'ok' ? `${T.name} trifft ${z.short}` : erg === 'zurueck' ? `${T.name} geht nach hinten los` : `${z.short} wehrt ab`, X.d);
      show.push({ k: 'angriff', von: p.id, ziel: z.id, karte: k, erg, s: k === 'bart' ? x.s : undefined });
    }
  }

  // 5. Akten zünden
  for (const p of S.parties) if (p.plan.zuend) {
    const q = party(S, p.plan.zuend), n = Math.floor(p.akten[q.id] || 0); if (n < 1) continue; delete p.akten[q.id]; if (frieden(S, p.id, q.id)) verrat(S, p, q, show, log);
    let f = abwehr(q) * (p.abt.recherche >= 2 ? 1.4 : 1) * (.7 + .3 * mul(p)); const a = q.fallen.indexOf('anwalt'); if (a >= 0) { q.fallen.splice(a, 1); f *= .5; }
    log(q, 'akte', `Enthüllung Stufe ${n}`, apply(S, q, { trust: -6.5 * n * f, unity: -3 * n * f }, {})); if (n >= 3) for (const l of LK) q.praes[l] = r1(q.praes[l] * .85);
    log(p, 'akte', `Akte ${q.short} gezündet`, apply(S, p, { aw: 2 * n, trust: n, pressure: isGov(S, q.id) ? 4 * n : 0 }, {}));
    p.stats.akten++; p.points += n; addRel(S, p.id, q.id, -10 * n); show.push({ k: 'akte', von: p.id, ziel: q.id, n, halb: a >= 0 }); say(`Enthüllung über ${q.short}!`, 'skandal');
  }

  // 6. Kampf um die Länder. Das Wetter hält sich nicht immer an die Vorhersage
  const vorOrt = Object.fromEntries(LK.map(l => [l, {}])), wetter = Object.fromEntries(LK.map(l => [l, rnd(S) < .82 ? S.states[l].wetter : pick(S, ['sonne', 'wolken', 'regen'])]));
  for (const p of S.parties) for (const t of p.plan.teams) if (t.o === 'wk' || t.o === 'buero') {
    const f = S.frei.find(f => f.p === p.id && f.s === t.s && f.r === S.round); if (f && t.o === 'wk') { const q = party(S, f.fuer); S.frei = S.frei.filter(x => x !== f); p.stats.verrat++; addRel(S, p.id, q.id, -35); log(p, 'verrat', `${LAENDER[t.s].name} doch nicht überlassen`, apply(S, p, { trust: -6 }, {})); show.push({ k: 'verrat', von: p.id, ziel: q.id, s: t.s }); }
    if (t.art === 'gegen') continue; vorOrt[t.s][p.id] = r1((vorOrt[t.s][p.id] || 0) + kraft(S, p, t, wetter[t.s], mul(p)));
    if (t.art === 'buehne' && (wetter[t.s] === 'regen' || wetter[t.s] === 'schnee') && t.o === 'wk') show.push({ k: 'pech', p: p.id, s: t.s, w: wetter[t.s], ueber: wetter[t.s] !== S.states[t.s].wetter });
    if (t.o === 'wk') { if (t.art === 'grill') apply(S, p, { unity: 2 }); if (t.art === 'party') apply(S, p, { bond: { jung: .2, stadt: .2 } }); if (t.art === 'tuer') apply(S, p, { trust: .6 }); }
  }
  for (const p of S.parties) for (const t of p.plan.teams) if (t.o === 'wk' && t.art === 'gegen') {
    const E = Object.entries(vorOrt[t.s]).filter(([id]) => id !== p.id).sort((a, b) => b[1] - a[1])[0]; if (!E) { log(p, 'gegen2', `Gegendemo in ${LAENDER[t.s].name}: keiner da`, {}); continue; }
    const q = party(S, E[0]); if (frieden(S, p.id, q.id)) verrat(S, p, q, show, log); vorOrt[t.s][q.id] = r1(E[1] * [.5, .35, .2][t.geld || 0]); addRel(S, p.id, q.id, -6); log(p, 'gegen2', `${q.short} in ${LAENDER[t.s].name} ausgebremst`, apply(S, p, { aw: 1.5 }, {})); log(q, 'gegen2', `Gegendemo in ${LAENDER[t.s].name}`, {}); show.push({ k: 'stoer', von: p.id, ziel: q.id, s: t.s, ok: true });
  }
  for (const p of S.parties) { p.letzte = {}; for (const t of p.plan.teams) if (t.o === 'wk') p.letzte[t.s] = t.art; }
  for (const l of LK) {
    const E = Object.entries(vorOrt[l]).map(([id, k]) => ({ p: party(S, id), k })).sort((a, b) => b.k - a.k); if (!E.length) continue;
    const streit = E.length > 1; if (streit) { for (const x of E) x.w = x.k * (.82 + rnd(S) * .36); E.sort((a, b) => b.w - a.w); }
    E.forEach((x, i) => { const g = x.k * (streit ? (i === 0 ? .62 : .24) : .5) * Math.max(.15, 1 - x.p.praes[l] / 13); apply(S, x.p, { praes: { [l]: g }, aw: .4 * x.k * (.5 + LAENDER[l].ew / 15), members: 60 * x.k }, x.d = {}); });
    if (streit) { E[0].p.stats.kaempfe++; E[0].p.points++; for (const x of E.slice(1)) x.p.praes[l] = r1(Math.max(0, x.p.praes[l] - .35)); show.push({ k: 'kampf', s: l, w: wetter[l], E: E.map(x => [x.p.id, r1(x.w), (x.p.plan.teams.find(t => t.s === l && t.o === 'wk') || {}).art || 'buero']) }); }
    E.forEach((x, i) => log(x.p, streit ? 'kampf' : 'wk', streit ? (i === 0 ? `${LAENDER[l].name} gewonnen` : `${LAENDER[l].name} verloren`) : LAENDER[l].name, { praes: x.d.praes, aw: x.d.aw, points: streit && i === 0 ? 1 : 0 }));
  }
  for (const p of S.parties) for (const t of p.plan.teams) {
    if (t.o === 'buero') { p.buero[t.s] = Math.min(3, (p.buero[t.s] || 0) + 1); log(p, 'buero', `Büro in ${LAENDER[t.s].name}`, {}); }
    if (t.o === 'akte') { const v = Math.floor(p.akten[t.p] || 0); p.akten[t.p] = Math.min(4, r1((p.akten[t.p] || 0) + (p.abt.recherche >= 1 ? 1.5 : 1))); log(p, 'akte', `Akte ${party(S, t.p).short}: Stufe ${Math.floor(p.akten[t.p])}`, {}); if (v < 2 && p.akten[t.p] >= 2) log(party(S, t.p), 'warnung', 'Jemand ermittelt gegen euch', {}); }
    if (t.o === 'innen') { for (const q of S.parties) if (q.akten[p.id]) { q.akten[p.id] = r1(q.akten[p.id] - 1.5); if (q.akten[p.id] <= 0) delete q.akten[p.id]; } log(p, 'innen', 'Aufgeräumt', apply(S, p, { unity: 7, trust: 1 }, {})); }
    if (t.o === 'demo') { const z = zufrieden(S); log(p, 'demo', 'Neuwahl-Demo', apply(S, p, { pressure: Math.round(clamp(5 + (62 - z) * .5 + p.aw * .06, 3, 22)), aw: 3 }, {})); say(`${p.short}: Zehntausende fordern Neuwahl.`, 'demo'); show.push({ k: 'demo', p: p.id }); }
    if (t.o === 'dialog') log(p, 'dialog', 'Bürgerdialog', apply(S, p, { pressure: -10, bond: Object.fromEntries(GK.map(g => [g, .2])) }, {}));
    if (t.o === 'ressort' && S.gov?.min[t.m] === p.id) { const f = t.m === 'haushalt'; log(p, t.m, `Sofortprogramm ${INDICATORS[t.m].min}`, apply(S, p, { ind: f ? { haushalt: 6, wirtschaft: -1 } : { [t.m]: Math.max(2, Math.round(6 * (1.15 - S.land[t.m] / 100))), haushalt: -2 } }, {})); }
    if (t.o === 'gesetz') { addBill(S, p.id, t.t, t.l); log(p, 'gesetz', `Entwurf: ${LAWS[t.t][t.l - 1].name}`, {}); }
    if (t.o === 'mv' && S.gov) { S.bills.push({ id: 'mv' + S.round, typ: 'mv', by: p.id }); S.mvSperre = 5; say(`${p.short}: Misstrauensvotum beantragt.`, 'neuwahl'); show.push({ k: 'news', p: p.id, text: 'Misstrauensvotum beantragt', ico: 'mv' }); }
  }
  for (const p of S.parties) if (p.plan.raus && isGov(S, p.id) && S.gov.kanzler !== p.id) { leaveGov(S, p, say); log(p, 'austritt', 'Koalition verlassen', apply(S, p, { trust: -3, unity: 6 }, {})); show.push({ k: 'news', p: p.id, text: 'Koalition geplatzt', ico: 'austritt' }); }

  // 7. Regierungsentwurf für den nächsten Monat
  if (S.gov && !S.neuwahl) {
    const k = party(S, S.gov.kanzler), l = k.plan?.law;
    if (l && LAWS[l.t]?.[l.l - 1] && Math.abs(S.policy[l.t] - l.l) >= .35) addBill(S, k.id, l.t, l.l);
    else if (k.human && !k.bot && S.restMonate > 1) log(k, 'gesetz', 'Kein Gesetz vorgelegt', apply(S, k, { trust: -2, pressure: 5 }, {}));
  }

  // 8. Lage, Stimmung, Kasse
  for (const k of IK) S.land[k] = clamp(S.land[k] + (rnd(S) - .5) * 3 + (43 - S.land[k]) * .05, 3, 97);
  if (S.gov) { const a = pick(S, IK), b = pick(S, IK); S.land[a] = clamp(S.land[a] - 4, 3, 97); S.land[b] = clamp(S.land[b] - 3, 3, 97); }
  if (S.land.haushalt < 25) { S.land.wirtschaft = clamp(S.land.wirtschaft - 2.5, 3, 97); say('Staatskasse fast leer, die Wirtschaft leidet.', 'land'); }
  for (const k of IK) S.land[k] = r1(S.land[k]);
  calcSat(S);
  for (const t of TK) S.heat[t] = r1(S.heat[t] * .72);
  if (S.gov && !S.neuwahl) { S.pressure = clamp(S.pressure + clamp((46 - zufrieden(S)) * .32, -5, 8) + (S.gov.minderheit ? 3 : 0)); if (S.mvSperre > 0) S.mvSperre--; }
  for (const p of S.parties) {
    const L = laenderVon(S, p.id);
    if (p.abt.medien >= 1) apply(S, p, { aw: 3 }); if (amt(S, p, 'klima')) apply(S, p, { aw: 2.5 }); if (amt(S, p, 'soziales')) apply(S, p, { bond: Object.fromEntries(GK.map(g => [g, .15])) });
    if (amt(S, p, 'sicherheit')) for (const q of S.parties) if (q.akten[p.id]) { q.akten[p.id] = r1(q.akten[p.id] - .5); if (q.akten[p.id] <= 0) delete q.akten[p.id]; }
    if (p.abt.recherche >= 3) { const q = rivale(S, p); if (q) p.akten[q.id] = Math.min(4, r1((p.akten[q.id] || 0) + .7)); }
    if (p.abt.abwehr >= 2 && S.round % 3 === 0 && p.fallen.length < 2) p.fallen.push('dementi');
    const inc = Math.round((30 + Math.pow(p.members, .5) * .13 + p.pct * .5 + (p.seats ? 6 : 0) + L.reduce((a, l) => a + 2 + LAENDER[l].ew * .3, 0) - 3 * Object.values(p.buero).reduce((a, b) => a + b, 0) + [0, 12, 27, 47][p.abt.finanzen] + (amt(S, p, 'haushalt') ? 25 : 0)) * (p.sparsam || 1));
    p.money += inc; p.income = inc; p.sperre = p.sperreNeu || 0; p.sperreNeu = 0;
    const floor = 10 + p.pct * 1.3 + (isGov(S, p.id) ? 12 : 0); if (p.aw > floor) p.aw = Math.max(floor, p.aw - (p.aw - floor) * .045);
    p.trust += (50 - p.trust) * .04 + (S.gov?.kanzler === p.id ? .6 : 0); p.unity += (62 - p.unity) * .05;
    for (const g of GK) p.bond[g] = Math.round(p.bond[g] * .9 * 100) / 100;
    for (const l of LK) { const b = p.buero[l] || 0; p.praes[l] = r1(clamp(Math.max(p.praes[l] * .91 + b * .3, b * 1.3), 0, 10)); }
  }
  calcSupport(S, .6);

  // 9. Landtagswahlen
  for (const l of LK) { const st = S.states[l]; if (--st.lt <= 0) { landtag(S, l, say, log, show); st.lt = S.ltTakt; } }
  // Wo die Führung gewechselt hat
  for (const l of LK) { const n = fuehrt(S, l); if (n !== vorher[l]) show.push({ k: 'wechsel', s: l, von: vorher[l], an: n }); }
  // Wählerwanderung: wer hat wem Stimmen abgenommen?
  { const d = S.parties.map(p => [p.id, p.poll - alt[p.id]]), rein = d.filter(x => x[1] > .05), raus = d.filter(x => x[1] < -.05), sr = raus.reduce((a, x) => a - x[1], 0) || 1, sg = rein.reduce((a, x) => a + x[1], 0) || 1; S.strom = []; for (const [a, x] of rein) for (const [b, y] of raus) S.strom.push([b, a, r1(x * -y / Math.max(sr, sg))]); }

  // 10. Einfluss und Missionen
  for (const p of S.parties) {
    const L = laenderVon(S, p.id); let pt = L.reduce((a, l) => a + (LAENDER[l].ew > 9 ? 2 : 1), 0); if (inBt(p)) pt += 1;
    if (S.gov) { if (S.gov.kanzler === p.id) { pt += 4; p.stats.kanzler++; } pt += Object.values(S.gov.min).filter(x => x === p.id).length; if (isGov(S, p.id) && zufrieden(S) > 55) pt += 2; }
    p.points += pt; p.gain = pt; p.stats.best = Math.max(p.stats.best, r1(p.poll)); p.stats.laender = Math.max(p.stats.laender, L.length);
    if (erfuellt(S, p, p.mission)) { p.points += 15; p.gain += 15; p.money += 30; log(p, 'mission', 'Mission erfüllt', { points: 15, money: 30 }); show.push({ k: 'mission', p: p.id, m: p.mission }); p.mission = neueMission(S, p); }
  }
  S.history.push({ r: S.round, m: monatName(S), p: polls(S) });

  // 11. Neuwahl?
  S.restMonate--;
  if (S.gov && !S.neuwahl && S.pressure >= 100 && S.restMonate > 0) {
    S.neuwahl = true; const v = Math.min(S.restMonate, 3); S.vorgezogen = v < S.restMonate; S.restMonate = v; S.pressure = 100; S.bills = [];
    say(`Regierung am Ende! Neuwahl in ${v} ${v === 1 ? 'Monat' : 'Monaten'}.`, 'neuwahl'); show.push({ k: 'neuwahl', v });
    for (const p of S.parties) if (!isGov(S, p.id)) p.points += 5;
  }
  if (S.restMonate <= 0) election(S); else newMonth(S);
}

function addBill(S, by, topic, lvl) { if (!S.bills.some(b => b.topic === topic)) S.bills.push({ id: 'b' + S.round + topic, typ: 'gesetz', by, topic, lvl }); }

function leaveGov(S, p, say) {
  S.gov.partner = S.gov.partner.filter(x => x !== p.id); addRel(S, p.id, S.gov.kanzler, -30);
  for (const k in S.gov.min) if (S.gov.min[k] === p.id) S.gov.min[k] = S.gov.kanzler;
  const lost = govSeats(S) < MEHRHEIT && !S.gov.minderheit; if (lost) { S.gov.minderheit = true; S.pressure = clamp(S.pressure + 30); }
  say(`${p.short}: raus aus der Regierung.` + (lost ? ' Keine Mehrheit mehr!' : ''), 'neuwahl');
}
function voteMv(S, b, v, sum, ok, say, log) {
  const by = party(S, b.by), old = party(S, S.gov.kanzler);
  if (!ok) { say(`Misstrauensvotum gescheitert (${sum.ja} von ${MEHRHEIT}).`, 'neuwahl'); log(by, 'mv', 'Misstrauensvotum gescheitert', apply(S, by, { trust: -7 }, {})); S.pressure = clamp(S.pressure - 8); return; }
  const partner = Object.keys(v).filter(id => v[id] === 'ja' && id !== by.id && id !== old.id);
  say(`Regierung gestürzt! Das Kanzleramt geht an ${by.short}.`, 'neuwahl');
  S.koalLog = []; setGov(S, by.id, partner, autoMin(S, by.id, partner)); by.points += 8; log(by, 'staat', 'Kanzleramt übernommen', { points: 8 });
}

function landtag(S, l, say, log, show) {
  const st = S.states[l], res = S.parties.map(p => ({ id: p.id, v: Math.max(.3, vary(S, st.sup[p.id], .13)) })), sum = res.reduce((a, r) => a + r.v, 0) + 5;
  res.forEach(r => r.v = r1(100 * r.v / sum)); res.sort((a, b) => b.v - a.v);
  const w = party(S, res[0].id), alt = st.holder, pt = LAENDER[l].ew > 9 ? 8 : LAENDER[l].ew > 4.5 ? 5 : 3; st.holder = w.id;
  w.points += pt; log(w, 'land', `${LAENDER[l].name} ${alt === w.id ? 'verteidigt' : 'erobert'}`, { ...apply(S, w, { money: 15 + LAENDER[l].ew, aw: 3 }, {}), points: pt });
  if (alt && alt !== w.id) log(party(S, alt), 'land', `${LAENDER[l].name} verloren`, apply(S, party(S, alt), { trust: -2, unity: -3 }, {}));
  show.push({ k: 'lt', s: l, res: res.slice(0, 4), alt, neu: w.id }); say(`${LAENDER[l].name}: ${res.slice(0, 3).map(r => `${party(S, r.id).short} ${String(r.v).replace('.', ',')} %`).join(', ')}.`, 'wahl');
}

// ---------- Bundestagswahl ----------
export function sainteLague(votes, seats) { // votes: {id: Stimmen}
  const out = Object.fromEntries(Object.keys(votes).map(k => [k, 0])), ids = Object.keys(votes); if (!ids.length) return out;
  for (let i = 0; i < seats; i++) { let b = null, bv = -1; for (const k of ids) { const q = votes[k] / (2 * out[k] + 1); if (q > bv) { bv = q; b = k; } } out[b]++; }
  return out;
}
function election(S) {
  S.wahlNr++; if (!S.vorgezogen) S.wahlen++; S.vorgezogen = false;
  const laender = {}, tot = Object.fromEntries(S.parties.map(p => [p.id, 0])), nat = Object.fromEntries(S.parties.map(p => [p.id, 1 + (rnd(S) - .5) * .1]));
  for (const l of LK) { const v = S.parties.map(p => [p.id, Math.max(.1, S.states[l].sup[p.id] * nat[p.id] * (1 + (rnd(S) - .5) * .12))]), su = v.reduce((a, x) => a + x[1], 0) + 4; laender[l] = Object.fromEntries(v.map(([id, x]) => [id, r1(100 * x / su)])); for (const [id, x] of v) tot[id] += 100 * x / su * LAENDER[l].ew / EW_SUMME; }
  const raw = S.parties.map(p => ({ id: p.id, v: tot[p.id], pct: r1(tot[p.id]) }));
  let drin = raw.filter(r => r.pct >= 5); if (!drin.length) drin = [...raw].sort((a, b) => b.pct - a.pct).slice(0, 2);
  const seats = sainteLague(Object.fromEntries(drin.map(r => [r.id, r.v])), SITZE);
  const alt = Object.fromEntries(S.parties.map(p => [p.id, p.pct]));
  const res = raw.map(r => ({ id: r.id, pct: r.pct, seats: seats[r.id] || 0, alt: alt[r.id] })).sort((a, b) => b.pct - a.pct);
  S.election = { nr: S.wahlNr, neuwahl: S.neuwahl, res, sonst: r1(100 - res.reduce((a, r) => a + r.pct, 0)), beteiligung: r1(68 + rnd(S) * 14), monat: monatName(S), laender };
  res.forEach((r, i) => { const p = party(S, r.id); p.pct = r.pct; p.seats = r.seats; let pt = Math.round(r.pct); if (r.seats) pt += 5; if (i === 0) pt += 10; pt = Math.round(pt * (1 + .5 * Math.min(4, S.wahlNr - 1))); p.points += pt; r.points = pt; p.money += Math.round(r.pct * 3); if (r.seats) p.aw = Math.max(p.aw, 30 + r.pct * .8); });
  S.prevGov = S.gov; S.gov = null; S.neuwahl = false; S.pressure = 0; S.bills = [];
  for (const p of S.parties) { p.ready = !p.human || p.bot; p.plan = null; }
  for (const g of shuffle(S, S.groups).slice(0, 3)) { geschmack(S, g); for (const p of S.parties) { delete p.wissen[g.id]; p.knows = p.knows.filter(x => x !== g.id); } }
  if (S.wahlen >= S.L.wahlen || S.wahlNr >= Math.ceil(S.L.wahlen * 1.5)) { S.phase = 'ende'; return; }
  S.phase = 'koalition';
  S.koal = { order: res.filter(r => r.seats).map(r => r.id), idx: 0, tries: 0, offer: null, log: [] };
  koalAdvance(S);
}

// ---------- Koalition ----------
export const formateur = S => S.koal && S.koal.order[S.koal.idx];
export function autoMin(S, k, partner) { // Ministerien nach Sitzen und Schwerpunkten verteilen
  const ids = [k, ...partner], seats = sainteLague(Object.fromEntries(ids.map(id => [id, party(S, id).seats])), IK.length), min = {};
  for (const id of partner) if (!seats[id]) { seats[id] = 1; seats[k]--; }
  const wish = { steuern: 'haushalt', sozial: 'soziales', klima: 'klima', migration: 'sicherheit', sicherheit: 'sicherheit', wohnen: 'wohnen', eu: 'wirtschaft', verteidigung: 'arbeit' };
  const left = [...IK], ord = [...partner, k];
  while (left.length) { let moved = false; for (const id of ord) { if (seats[id] <= 0 || !left.length) continue; const w = party(S, id).focus.map(t => wish[t]).find(m => left.includes(m)) || left[0]; min[w] = id; left.splice(left.indexOf(w), 1); seats[id]--; moved = true; } if (!moved) { for (const m of left.splice(0)) min[m] = k; } }
  return min;
}
export function koalScore(S, pid, offer) { // >0: KI-Partei sagt Ja
  const p = party(S, pid), k = party(S, offer.von), nMin = Object.values(offer.min).filter(x => x === pid).length;
  const tot = offer.partner.reduce((a, id) => a + party(S, id).seats, k.seats), fair = 7 * p.seats / tot;
  const others = offer.partner.filter(x => x !== pid).reduce((a, id) => a + Math.max(0, dist(p, party(S, id)) - 1.5) * .2, 0);
  return affinity(S, p, k, offer.topics[pid] || []) - .1 + clamp((nMin - fair) * .2, -.7, .5) - others;
}
export function koalOffer(S, pid, { partner, min, topics }) {
  if (S.phase !== 'koalition' || formateur(S) !== pid || S.koal.offer) return;
  partner = [...new Set(partner)].filter(id => id !== pid && party(S, id)?.seats > 0);
  const m = {}; for (const k of IK) m[k] = partner.includes(min?.[k]) ? min[k] : pid;
  const tp = {}; for (const id of partner) tp[id] = (topics?.[id] || []).filter(t => TK.includes(t)).slice(0, 2);
  const o = { von: pid, partner, min: m, topics: tp, ans: {} };
  const seats = [pid, ...partner].reduce((a, id) => a + party(S, id).seats, 0); if (seats < MEHRHEIT) return;
  S.koal.offer = o;
  for (const id of partner) { const q = party(S, id); if (!q.human || q.bot) o.ans[id] = koalScore(S, id, o) + (rnd(S) - .5) * .12 > 0 ? 'ja' : 'nein'; }
  koalCheck(S);
}
export function koalAnswer(S, pid, yes) { const o = S.koal?.offer; if (!o || !o.partner.includes(pid) || o.ans[pid]) return; o.ans[pid] = yes ? 'ja' : 'nein'; koalCheck(S); }
function koalCheck(S) {
  const K = S.koal, o = K.offer; if (!o || !o.partner.every(id => o.ans[id])) return;
  const no = o.partner.filter(id => o.ans[id] === 'nein');
  if (!no.length) return formGov(S, o.von, o.partner, o.min, o.topics, false);
  K.log.push({ k: 'nein', von: o.von, partner: o.partner, no }); for (const id of no) addRel(S, id, o.von, 2);
  K.last = o; K.offer = null; K.tries++;
  if (K.tries >= 3) koalNext(S); else koalAdvance(S);
}
export function koalPass(S, pid) { if (S.phase === 'koalition' && formateur(S) === pid && !S.koal.offer) { S.koal.log.push({ k: 'pass', von: pid }); koalNext(S); } }
export function koalMinder(S, pid) { if (S.phase === 'koalition' && formateur(S) === pid && !S.koal.offer && S.koal.tries > 0) formGov(S, pid, [], autoMin(S, pid, []), {}, true); }
function koalNext(S) {
  const K = S.koal; K.idx++; K.tries = 0; K.last = null;
  if (K.idx >= Math.min(3, K.order.length)) { K.idx = 0; const k = K.order[0]; K.log.push({ k: 'minder', von: k }); return formGov(S, k, [], autoMin(S, k, []), {}, true); }
  K.log.push({ k: 'auftrag', von: formateur(S) }); koalAdvance(S);
}
function koalAdvance(S) { // KI-Partei verhandelt
  if (S.phase !== 'koalition') return; const f = party(S, formateur(S)); if (f.human && !f.bot || S.koal.offer) return;
  if (f.seats >= MEHRHEIT) return formGov(S, f.id, [], autoMin(S, f.id, []), {}, false);
  const others = S.koal.order.filter(id => id !== f.id), opts = [];
  for (let mask = 1; mask < 1 << others.length; mask++) {
    const ps = others.filter((_, i) => mask >> i & 1); if (ps.length > 3) continue;
    const s = ps.reduce((a, id) => a + party(S, id).seats, f.seats); if (s < MEHRHEIT || ps.some(id => s - party(S, id).seats >= MEHRHEIT)) continue;
    const o = { von: f.id, partner: ps, min: autoMin(S, f.id, ps), topics: Object.fromEntries(ps.map(id => { const q = party(S, id); return [id, [...q.focus].sort((a, b) => Math.abs(q.pos[b] - f.pos[b]) - Math.abs(q.pos[a] - f.pos[a])).slice(0, S.koal.tries ? 2 : 1)]; })) };
    const key = ps.join(); if (S.koal.log.some(l => l.k === 'nein' && l.von === f.id && l.partner.join() === key)) continue;
    opts.push({ o, s: ps.reduce((a, id) => a + affinity(S, f, party(S, id)), 0) / ps.length + Math.min(...ps.map(id => koalScore(S, id, o))) - ps.length * .08 });
  }
  opts.sort((a, b) => b.s - a.s);
  if (!opts.length || opts[0].s < -1.4) { S.koal.log.push({ k: 'pass', von: f.id }); return koalNext(S); }
  koalOffer(S, f.id, opts[0].o);
}
function setGov(S, kanzler, partner, min, topics = {}, minderheit = false) {
  const zusagen = {}; for (const id in topics) for (const t of topics[id]) zusagen[t] = { id, lvl: party(S, id).pos[t] };
  S.gov = { kanzler, partner, min, zusagen, minderheit, seit: S.round };
  for (const a of [kanzler, ...partner]) for (const b of [kanzler, ...partner]) if (a < b) addRel(S, a, b, 12);
  S.pressure = minderheit ? 35 : Math.min(S.pressure, 10); S.neuwahl = false; S.govNr = (S.govNr || 0) + 1;
}
function formGov(S, kanzler, partner, min, topics, minderheit) {
  setGov(S, kanzler, partner, min, topics, minderheit);
  S.koal.log.push({ k: 'gov', von: kanzler, partner, minderheit }); S.koalLog = S.koal.log; S.koal = null;
  party(S, kanzler).points += 10; for (const id of partner) party(S, id).points += 5;
  S.restMonate = S.L.amt;
  newMonth(S);
}

// ---------- Hilfe für die Oberfläche ----------
export const allReady = S => (S.phase === 'monat' || S.phase === 'programm') && S.parties.every(p => p.ready || !p.human || p.bot);
export const ranking = S => [...S.parties].sort((a, b) => b.points - a.points || b.poll - a.poll);
export function setBot(S, id, on) { // Mitspieler weg: KI übernimmt
  const p = party(S, id); if (!p?.human) return; p.bot = on;
  if (on && S.phase === 'programm' && !p.ready) setProgramm(S, id, { pos: p.pos, focus: p.focus, stil: 'trick' });
  if (S.phase === 'monat') { p.ready = on || !!p.plan; if (on && !S.kiPlan[id]) S.kiPlan[id] = aiPlan(S, p); }
  if (on && S.phase === 'koalition') { const o = S.koal.offer; if (o && o.partner.includes(id) && !o.ans[id]) koalAnswer(S, id, koalScore(S, id, o) > 0); else koalAdvance(S); }
}
export const bedroht = (S, id) => S.parties.reduce((a, q) => Math.max(a, q.akten?.[id] || 0), 0);
export function rat(S, p) { // Ein konkreter Hinweis, wo es gerade klemmt
  const g = isGov(S, p.id), A = S.bedroht ?? bedroht(S, p.id), bald = LK.filter(l => S.states[l].lt <= 2 && S.states[l].holder !== p.id).map(l => ({ l, d: Math.max(...S.parties.map(q => S.states[l].sup[q.id])) - S.states[l].sup[p.id] })).sort((a, b) => a.d - b.d)[0], w = Object.keys(p.wissen).find(k => Object.values(p.wissen[k].k).includes(2) && Object.values(p.wissen[k].t).includes(2)), sonne = LK.find(l => S.states[l].wetter === 'sonne' && p.praes[l] > 2);
  const T = [A >= 2 && 'Psst, jemand sammelt Material über dich! Schick ein Team zum Aufräumen.', p.unity < 35 && 'Bei euch fliegen die Fetzen. Räum auf oder mach Teambuilding.', g && S.pressure > 60 && 'Der Neuwahldruck ist hoch! Bürgerdialoge helfen.', Object.values(p.akten || {}).some(x => x >= 3) && 'Deine Akte ist richtig dick. Kurz vor der Wahl knallt sie am lautesten.', bald && bald.d < 7 && `${LAENDER[bald.l].name} wählt bald, und du bist nah dran. Alle dahin!`, w && `Du weißt jetzt, worauf diese Gruppe steht: ${GROUPS[w].name}. Hau eine große Kampagne raus!`, !w && S.round < 6 && 'Bei Kampagnen gilt: ausprobieren und merken. Ändere immer nur eine Sache, dann weißt du, woran es lag.', p.money > 130 && S.restMonate > 3 && 'Du sitzt auf viel Geld. Bau die Zentrale aus!', p.aw < 28 && 'Mach ein kleines Land zu deiner Hochburg, statt überall ein bisschen zu sein.', sonne && `In ${LAENDER[sonne].name} scheint die Sonne. Perfekt für eine Kundgebung.`, S.gov && !g && zufrieden(S) < 45 && 'Das Land ist unzufrieden. Zeit für eine Neuwahl-Demo!', !p.fallen?.length && 'Leg eine Falle aus. Der Nächste, der dir einen Streich spielt, wird sich wundern.'].filter(Boolean);
  return T[(S.round + (p.ready ? 1 : 0)) % Math.max(1, Math.min(3, T.length))] || 'Läuft bei dir! Schau mal, wem du als Nächstes Stimmen klauen kannst.';
}
