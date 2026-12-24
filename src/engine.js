// Politivo – Spielregeln. Reine Logik ohne Oberfläche, läuft nur auf dem Handy des Gastgebers.
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK, INDICATORS, IND_KEYS as IK, REAL, FIKTIV, TRAITS, ACTIONS, LAWS,
  EVENTS, CARDS, DUELL, LAENDER, MONATE, LAENGEN, STUFEN, SITZE } from './data.js';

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
function isolation(S) {
  const m = S.parties.map(p => { const n = S.parties.filter(q => q !== p).map(q => dist(p, q)).sort((x, y) => x - y).slice(0, 3); return n.reduce((x, y) => x + y, 0) / Math.max(1, n.length); });
  const avg = m.reduce((a, b) => a + b, 0) / m.length;
  S.parties.forEach((p, i) => p.iso = clamp((m[i] - avg) * .9, -.6, .6));
}

// ---------- Lobby ----------
export function createLobby(settings, code) {
  return { v: 2, app: 'politivo', id: uid(), code, rng: (Math.random() * 2 ** 31) | 0, phase: 'lobby', round: 0,
    settings: { pool: 'real', laenge: 'normal', stufe: 'normal', start: 'klein', zahl: 7, timer: 0, ...settings }, players: [], chat: [] };
}

export function startGame(S) {
  const set = S.settings, L = LAENGEN[set.laenge];
  const used = new Set(S.players.map(p => p.choice.kind + p.choice.key));
  S.parties = S.players.map(pl => {
    const c = pl.choice, base = c.kind === 'real' ? REAL[c.key] : c.kind === 'fiktiv' ? FIKTIV[c.key] : null;
    return mkParty(pl.id, base ? { ...base, key: c.key, kind: c.kind } : { key: 'x' + pl.id, kind: 'eigen', short: c.short, name: c.name, color: c.color, pos: Object.fromEntries(TK.map(t => [t, 3])), focus: [] }, pl);
  });
  const order = set.pool === 'real' ? Object.keys(REAL).map(k => ['real', k]) : set.pool === 'fiktiv' ? shuffle(S, Object.keys(FIKTIV)).map(k => ['fiktiv', k])
    : shuffle(S, [...Object.keys(REAL).map(k => ['real', k]), ...Object.keys(FIKTIV).map(k => ['fiktiv', k])]);
  let n = 0;
  for (const [kind, k] of order) {
    if (S.parties.length >= Math.max(set.zahl, S.players.length + (S.players.length < 3 ? 2 : 0))) break;
    if (used.has(kind + k)) continue;
    const b = (kind === 'real' ? REAL : FIKTIV)[k];
    S.parties.push(mkParty('ki' + (++n), { ...b, pos: { ...b.pos }, focus: [...b.focus], key: k, kind }, null));
  }
  // Stärke der KI-Parteien wird ausgelost: keine Partei hat einen eingebauten Vorteil
  const start = shuffle(S, [84, 76, 62, 52, 44, 40, 36, 34, 32]);
  const ki = S.parties.filter(p => !p.human);
  const top = [84, 76, 62, 52, 44, 40, 36, 34, 32].slice(0, ki.length);
  const strengths = shuffle(S, top.length ? top : start);
  ki.forEach((p, i) => {
    p.trait = pick(S, Object.keys(TRAITS));
    if (set.start === 'gleich') p.aw = 45; else { p.aw = Math.round(strengths[i] * STUFEN[set.stufe].start); p.members = 8000 + p.aw * 900; p.money = 90 + p.aw; }
    applyTrait(S, p);
  });
  for (const p of S.parties) if (p.human && set.start === 'gleich') p.aw = 45;

  S.groups = GK.map(id => {
    const g = GROUPS[id], ideal = {}, sal = {};
    for (const t of TK) { ideal[t] = clamp(Math.round((g.ideal[t] + (rnd(S) - .5) * 2.4) * 2) / 2, 1, 5); sal[t] = r1(g.sal[t] * (.75 + rnd(S) * .5)); }
    return { id, w: g.w / 1.1, ideal, sal, ind: g.ind, sat: 48, sup: {} };
  });
  S.land = Object.fromEntries(IK.map(i => [i, Math.round(38 + rnd(S) * 16)]));
  S.policy = Object.fromEntries(TK.map(t => [t, 3]));
  S.heat = Object.fromEntries(TK.map(t => [t, 0]));
  S.rel = {}; S.gov = null; S.pressure = 0; S.bills = []; S.wahlen = 0; S.wahlNr = 0; S.history = []; S.news = []; S.reports = {}; S.election = null; S.lt = null;
  S.neuwahl = false; S.mvSperre = 0; S.L = L; S.laws = [];
  S.phase = 'programm';
  for (const p of S.parties) p.ready = !p.human;
}

function mkParty(id, b, pl) {
  return { id, key: b.key, kind: b.kind, short: b.short, name: b.name, color: b.color, human: !!pl, player: pl?.name || null, bot: false,
    pos: { ...b.pos }, focus: [...b.focus], trait: null, money: 90, members: 6000, aw: 13, trust: 50, unity: 65,
    bond: Object.fromEntries(GK.map(g => [g, 0])), knows: [], points: 0, seats: 0, pct: 0, poll: 0, last: 0, ready: false, plan: null, card: null, cards: [], shield: false, ltE: 0, stats: { gesetze: 0, kanzler: 0, best: 0 } };
}
function applyTrait(S, p) {
  if (p.trait === 'basis') p.members = Math.round(p.members * 1.5 + 2000);
  if (p.trait === 'finanz') p.money += 80;
  if (p.trait === 'serioes') p.trust += 14;
  if (p.trait === 'daten') p.knows = shuffle(S, GK).slice(0, 3);
}

export function setProgramm(S, id, { pos, focus, trait }) {
  const p = party(S, id); if (S.phase !== 'programm' || !p) return;
  for (const t of TK) p.pos[t] = clamp(Math.round(+pos?.[t] || 3), 1, 5);
  p.focus = [...new Set((focus || []).filter(t => TK.includes(t)))].slice(0, 3);
  for (const t of TK) if (p.focus.length < 3 && !p.focus.includes(t)) p.focus.push(t);
  p.trait = TRAITS[trait] ? trait : 'basis';
  p.ready = true;
  if (S.parties.every(x => x.ready)) begin(S);
}
function begin(S) {
  for (const p of S.parties) { if (p.human) applyTrait(S, p); p.base = ausgleich(S, p); }
  isolation(S);
  for (const a of S.parties) for (const b of S.parties) if (a.id < b.id) S.rel[rk(a.id, b.id)] = Math.round((1.3 - dist(a, b)) * 18);
  calcSupport(S, 1); S.parties.forEach(p => p.last = p.poll);
  S.history.push({ r: 0, m: 'Start', p: polls(S) });
  S.restMonate = S.L.kampagne;
  newMonth(S);
}
const polls = S => Object.fromEntries(S.parties.map(p => [p.id, r1(p.poll)]));

// ---------- Wählermodell ----------
export function fit(S, g, p) { // 0..1: wie gut passt das Programm zur Gruppe
  let s = 0, w = 0;
  for (const t of TK) { const k = g.sal[t] * (1 + S.heat[t]) * (p.focus.includes(t) ? 1.5 : 1); w += k; s += k * Math.abs(g.ideal[t] - p.pos[t]) / 4; }
  return 1 - s / w;
}
// Ausgleich: Jedes Startprogramm hat über alle Gruppen gerechnet dieselbe Zugkraft. Das Programm entscheidet,
// WER euch wählt und mit wem ihr koalieren könnt, aber keine politische Richtung ist von Haus aus im Vorteil.
const BETA = 5.2;
const ausgleich = (S, p) => Math.log(S.groups.reduce((a, g) => a + g.w * Math.exp(BETA * fit(S, g, p)), 0)) / BETA;
export function weight(S, g, p) {
  let e = BETA * (fit(S, g, p) - (p.base ?? .7)) + .95 * (p.trust - 50) / 50 + .3 * p.bond[g.id];
  if (S.gov) { const d = (g.sat - 48) / 50; e += p.id === S.gov.kanzler ? 1.15 * d : S.gov.partner.includes(p.id) ? .7 * d : -.3 * d; }
  return Math.pow(Math.max(p.aw, 3) / 100, 1.45) * Math.exp(e);
}
function calcSupport(S, speed) {
  const tot = Object.fromEntries(S.parties.map(p => [p.id, 0]));
  let sonst = 0;
  for (const g of S.groups) {
    const ws = S.parties.map(p => weight(S, g, p)), sum = ws.reduce((a, b) => a + b, 0) * 1.05 + .02;
    S.parties.forEach((p, i) => { const t = 100 * ws[i] / sum; g.sup[p.id] = r1(g.sup[p.id] == null ? t : g.sup[p.id] + (t - g.sup[p.id]) * speed); tot[p.id] += g.w * g.sup[p.id]; });
  }
  for (const p of S.parties) { p.last = p.poll; p.poll = tot[p.id]; }
  sonst = 100 - S.parties.reduce((a, p) => a + p.poll, 0);
  S.sonst = Math.max(0, r1(sonst));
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

function newMonth(S) {
  S.round++; S.phase = 'monat';
  // Ereignis
  const keys = Object.keys(EVENTS).filter(k => !(S.evLast || []).includes(k) && (!EVENTS[k].mon || EVENTS[k].mon.includes((S.round - 1) % 12 + 1)));
  const ev = pick(S, keys); S.evLast = [...(S.evLast || []), ev].slice(-9); S.event = ev;
  const E = EVENTS[ev]; for (const k in E.ind) S.land[k] = clamp(S.land[k] + E.ind[k], 3, 97);
  for (const t in E.heat) S.heat[t] = Math.min(1.8, S.heat[t] + E.heat[t]);
  // Landtagswahl alle drei Monate, aber nicht direkt zur Bundestagswahl
  if (!S.lt && S.restMonate >= 3) S.lt = { land: pick(S, LAENDER), in: S.L.kampagne <= 6 ? 2 : 3 };
  // Persönliche Entscheidung
  for (const p of S.parties) {
    if (S.restMonate === 1) { p.card = 'duell'; }
    else if (rnd(S) < .82) {
      const own = Object.keys(CARDS).filter(k => cardOk(S, p, CARDS[k]) && !p.cards.includes(k));
      const special = own.filter(k => CARDS[k].wann);
      p.card = special.length && rnd(S) < .4 ? pick(S, special) : pick(S, own.length ? own : Object.keys(CARDS).filter(k => !CARDS[k].wann));
      p.cards = [...p.cards, p.card].slice(-14);
    } else p.card = null;
    p.plan = null; p.ready = !p.human || p.bot; p.shield = false;
  }
  calcSat(S, .25);
}

export function apOf(S, p) { return p.unity < 30 ? 2 : 3; }
export function canDo(S, p, a) {
  const A = ACTIONS[a], g = isGov(S, p.id);
  switch (A.wer) {
    case 'bt': return inBt(p) && !!S.gov && !S.neuwahl;
    case 'opp': return !!S.gov && !g && !S.neuwahl;
    case 'oppbt': return !!S.gov && !g && inBt(p) && !S.neuwahl;
    case 'mv': return !!S.gov && S.gov.kanzler !== p.id && inBt(p) && p.seats >= 40 && !S.neuwahl && S.mvSperre <= 0 && S.restMonate > 2 && !S.bills.some(b => b.typ === 'mv');
    case 'reg': return g;
    case 'ressort': return g && Object.values(S.gov.min).includes(p.id);
    case 'partner': return g && S.gov.kanzler !== p.id;
  }
  if (a === 'land') return !!S.lt;
  if (a === 'umfrage') return p.knows.length < GK.length;
  return true;
}
export const apCost = (S, p, a) => a === 'gesetz' && !isGov(S, p.id) ? 2 : ACTIONS[a].ap;
export const cost = (S, p, a) => a === 'umfrage' && p.trait === 'daten' ? 0 : ACTIONS[a].cost;
export const planAp = (S, p, acts) => acts.reduce((s, x) => s + apCost(S, p, x.a), 0);
export const planCost = (S, p, acts) => acts.reduce((s, x) => s + cost(S, p, x.a), 0);

export function lawOpts(S, topic) { return LAWS[topic].map((l, i) => ({ ...l, topic, lvl: i + 1, gilt: Math.abs(S.policy[topic] - (i + 1)) < .35 })); }

export function setPlan(S, id, plan) {
  const p = party(S, id); if (S.phase !== 'monat' || !p || plan.round !== S.round) return false;
  const acts = [];
  for (const x of plan.acts || []) {
    if (!ACTIONS[x.a] || !canDo(S, p, x.a)) continue;
    const next = [...acts, x];
    if (planAp(S, p, next) > apOf(S, p) || planCost(S, p, next) > Math.max(0, p.money)) continue;
    if (!ACTIONS[x.a].multi && acts.some(y => y.a === x.a)) continue;
    if (x.p && !party(S, x.p)) continue;
    acts.push(x);
  }
  p.plan = { card: plan.card ?? null, acts, votes: plan.votes || {}, law: plan.law || null };
  p.ready = true; return true;
}
export function unPlan(S, id) { const p = party(S, id); if (S.phase === 'monat' && p) { p.ready = false; } }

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
function aiPlan(S, p) {
  const plan = { round: S.round, card: null, acts: [], votes: {}, law: null };
  if (p.card === 'duell') plan.card = Math.floor(rnd(S) * 3);
  else if (p.card) { const o = CARDS[p.card].opts.map(o => effScore(S, p, o.eff) + (o.risk ? o.risk.p * effScore(S, p, o.risk.eff) : 0) + rnd(S) * 5); plan.card = o.indexOf(Math.max(...o)); }
  for (const b of S.bills) { const v = TENDENZ(S, p, b) + (rnd(S) - .5) * .35; plan.votes[b.id] = v > .1 ? 'ja' : v < -.1 ? 'nein' : 'enth'; }
  const gov = isGov(S, p.id), z = zufrieden(S), cand = [];
  const grp = S.groups.map(g => ({ id: g.id, s: g.w * fit(S, g, p) ** 3 * (1.6 - Math.min(1.4, p.bond[g.id] * .35)) * (.8 + rnd(S) * .4) })).sort((a, b) => b.s - a.s);
  const top = p.focus[Math.floor(rnd(S) * 3)];
  const add = (a, s, x = {}) => canDo(S, p, a) && cand.push({ a, ...x, s: s * (.75 + rnd(S) * .5) });
  add('stand', 5.2, { g: grp[0].id }); add('stand', 3.8, { g: grp[1].id }); add('rally', 6.5, { g: grp[0].id });
  add('plakat', p.aw < 60 ? 6 : 3); add('social', p.aw < 60 ? 5.5 : 3.6, { t: top }); add('talk', 5, { t: top });
  add('spenden', p.money < 40 ? 11 : p.money < 90 ? 4.5 : 1, { v: rnd(S) < .25 ? 'gross' : 'klein' }); add('werben', p.members < 20000 ? 3.6 : 2);
  add('krise', p.trust < 42 ? 6.5 : 1.8); add('parteitag', p.unity < 45 ? 8 : .8); add('thema', 2.6, { t: top }); if (S.lt) add('land', S.lt.in <= 2 ? 4 : 2.4);
  const riv = S.parties.filter(q => q.id !== p.id && !(gov && isGov(S, q.id))).sort((a, b) => (b.poll + (isGov(S, b.id) ? 6 : 0) - rel(S, p.id, b.id) / 8) - (a.poll + (isGov(S, a.id) ? 6 : 0) - rel(S, p.id, a.id) / 8))[0];
  if (riv) { add('konter', 2.7, { p: riv.id }); add('recherche', 2.2, { p: riv.id }); }
  const fr = S.parties.filter(q => q.id !== p.id).sort((a, b) => dist(p, a) - dist(p, b))[0]; if (fr) add('reden', S.restMonate < 4 ? 3 : 1.6, { p: fr.id });
  if (S.gov && !gov) { add('demo', z < 46 ? 6.5 : 2); add('anfrage', 4); add('mv', 0); if (inBt(p)) { const f = party(S, S.gov.kanzler); const y = prognose(S, { typ: 'mv', by: p.id }); if (y >= MEHRHEIT) add('mv', 30); }
    if (p.focus.some(t => Math.abs(S.policy[t] - p.pos[t]) > 1)) { const t = p.focus.find(t => Math.abs(S.policy[t] - p.pos[t]) > 1); if (prognose(S, { by: p.id, topic: t, lvl: p.pos[t] }) >= MEHRHEIT) add('gesetz', 9, { t, l: p.pos[t] }); } }
  if (gov) {
    add('dialog', S.pressure > 45 ? 8 : 2.5);
    const mine = Object.keys(S.gov.min).filter(m => S.gov.min[m] === p.id).sort((a, b) => S.land[a] - S.land[b]);
    if (mine.length) add('ressort', S.land[mine[0]] < 45 ? 7.5 : 4, { m: mine[0] });
    if (S.gov.kanzler !== p.id) { const t = p.focus.find(t => Math.abs(S.policy[t] - p.pos[t]) > 1 && prognose(S, { by: p.id, topic: t, lvl: p.pos[t] }) >= MEHRHEIT); if (t) add('gesetz', 6, { t, l: p.pos[t] });
      if (z < 30 && p.poll < p.pct - 3 && rel(S, p.id, S.gov.kanzler) < 10 && rnd(S) < .12) plan.acts.push({ a: 'austritt' }); }
    else plan.law = aiLaw(S, p);
  }
  cand.sort((a, b) => b.s - a.s);
  for (const c of cand) { const { s, ...x } = c, n = [...plan.acts, x]; if (planAp(S, p, n) <= apOf(S, p) && planCost(S, p, n) <= p.money && (ACTIONS[x.a].multi || !plan.acts.some(y => y.a === x.a))) plan.acts.push(x); }
  return plan;
}
function aiLaw(S, p) {
  let best = null, bs = -1e9;
  for (const t of TK) for (const l of lawOpts(S, t)) {
    if (l.gilt || S.laws.slice(-3).some(x => x.topic === t)) continue;
    const b = { by: p.id, topic: t, lvl: l.lvl }; if (prognose(S, b) < MEHRHEIT) continue;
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
  if (e.aw) { const o = p.aw; p.aw = clamp(o + (e.aw > 0 ? e.aw * (.76 - o / 145) : e.aw), 4, 98); put('aw', p.aw - o); }
  for (const src of ['bond', 'bondNeg']) for (const g in e[src] || {}) { p.bond[g] = clamp(p.bond[g] + e[src][g], -2, 5); d.bond = { ...(d.bond || {}), [g]: r1((d.bond?.[g] || 0) + e[src][g]) }; }
  if (e.pressure && S.gov && !S.neuwahl) { S.pressure = clamp(S.pressure + e.pressure); put('pressure', e.pressure); }
  for (const k in e.ind || {}) { S.land[k] = clamp(S.land[k] + e.ind[k], 3, 97); d.ind = { ...(d.ind || {}), [k]: (d.ind?.[k] || 0) + e.ind[k] }; }
  return d;
}

export function resolveMonth(S) {
  const rep = S.reports = Object.fromEntries(S.parties.map(p => [p.id, []])), news = S.news = [];
  S.repMonat = monatName(S); S.repRound = S.round; S.votes = [];
  const say = (text, k = '') => news.push({ text, k });
  const log = (p, title, text, d) => rep[p.id].push({ title, text, d });
  const mul = p => p.human ? STUFEN[S.settings.stufe].du : STUFEN[S.settings.stufe].ki;

  for (const p of S.parties) { if (!p.human || p.bot || !p.plan) p.plan = p.human && !p.bot ? { card: null, acts: [], votes: {} } : aiPlan(S, p); }

  // 1. Entscheidungen
  const duell = S.parties.filter(p => p.card === 'duell');
  if (duell.length) {
    const ch = p => p.plan.card ?? Math.floor(((S.rng >>> 3) + p.aw) % 3); // 0 Angriff, 1 Sachlich, 2 Gefühl
    const beats = (a, b) => (a === 0 && b === 2) || (a === 1 && b === 0) || (a === 2 && b === 1);
    const sc = duell.map(p => ({ p, c: ch(p), s: duell.reduce((s, q) => s + (beats(ch(p), ch(q)) ? 1 : beats(ch(q), ch(p)) ? -1 : 0), 0) / Math.max(1, duell.length - 1) }));
    for (const { p, c, s } of sc) log(p, 'TV-Duell', `Ihr habt auf ${DUELL.opts[c]} gesetzt. ` + (s > .2 ? 'Ein starker Abend.' : s < -.2 ? 'Die anderen hatten die bessere Antwort.' : 'Ein Unentschieden.'), apply(S, p, { aw: 4 + 6 * Math.max(0, s), trust: 7 * s }, {}));
    const w = sc.sort((a, b) => b.s - a.s)[0]; if (w.s > .1) say(`TV-Duell: ${w.p.short} vorn.`, 'tv');
  }
  for (const p of S.parties) if (p.card && p.card !== 'duell') {
    const C = CARDS[p.card], i = p.plan.card;
    if (i == null || !C.opts[i]) { log(p, C.title, 'Ihr habt euch nicht entschieden. Das wirkt unsicher.', apply(S, p, { trust: -3 }, {})); continue; }
    const o = C.opts[i], d = apply(S, p, o.eff, {}); let t = o.label + '.';
    if (o.risk) { if (rnd(S) < o.risk.p) { apply(S, p, o.risk.eff, d); t += ' ' + o.risk.text + '.'; if ((o.risk.eff.trust || 0) < -8) say(`${p.short}: ${o.risk.text}.`, 'skandal'); } else t += ' Es ist gut gegangen.'; }
    log(p, C.title, t, d);
  }

  // 2. Abstimmungen
  for (const b of S.bills) {
    if (b.typ === 'mv' && !S.gov) continue;
    const v = {}, sum = { ja: 0, nein: 0, enth: 0 };
    for (const p of S.parties.filter(inBt)) { const x = ['ja', 'nein', 'enth'].includes(p.plan.votes[b.id]) ? p.plan.votes[b.id] : 'enth'; v[p.id] = x; sum[x] += p.seats; }
    const by = party(S, b.by), ok = b.typ === 'mv' ? sum.ja >= MEHRHEIT : sum.ja > sum.nein;
    S.votes.push({ ...b, v, sum, ok });
    if (b.typ === 'mv') { voteMv(S, b, v, sum, ok, say, log); continue; }
    const law = LAWS[b.topic][b.lvl - 1];
    for (const p of S.parties.filter(inBt)) { // Wähler merken sich, wie eine Partei abstimmt
      const x = v[p.id], dd = Math.abs(p.pos[b.topic] - b.lvl), e = { bond: {} };
      if (x !== 'enth') for (const g of S.groups) { const m = (1 - Math.abs(g.ideal[b.topic] - b.lvl) / 2) * g.sal[b.topic] * .16; e.bond[g.id] = r1((x === 'ja' ? m : -m) * 10) / 10; }
      if (x === 'ja' && dd >= 2) { e.trust = -2 * (dd - 1); e.unity = -3 * (dd - 1); }
      if (x === 'nein' && dd === 0) e.trust = -3;
      const d = apply(S, p, e, {}); delete d.bond;
      log(p, `Abstimmung: ${law.name}`, (x === 'ja' ? 'Ihr habt zugestimmt.' : x === 'nein' ? 'Ihr habt abgelehnt.' : 'Ihr habt euch enthalten.') + (x === 'ja' && dd >= 2 ? ' Das widerspricht eurem Programm.' : x === 'nein' && dd === 0 ? ' Dabei steht genau das in eurem Programm.' : ''), d);
    }
    if (ok) {
      S.policy[b.topic] = r1(S.policy[b.topic] + (b.lvl - S.policy[b.topic]) * .65);
      for (const k in law.eff) S.land[k] = clamp(S.land[k] + law.eff[k], 3, 97);
      S.laws.push({ topic: b.topic, lvl: b.lvl, by: b.by, r: S.round }); by.stats.gesetze++;
      for (const p of S.parties) { const dd = Math.abs(p.pos[b.topic] - b.lvl); if (dd === 0 && v[p.id] === 'ja') { const pt = p.focus.includes(b.topic) ? 6 : 3; p.points += pt; log(p, 'Programm umgesetzt', `„${law.name}“ steht in eurem Programm und ist jetzt Gesetz.`, { points: pt }); } }
      say(`„${law.name}“ ist jetzt Gesetz.`, 'gesetz');
    } else {
      say(`„${law.name}“ fällt im Bundestag durch.`, 'gesetz');
      if (isGov(S, b.by) && !S.neuwahl) { S.pressure = clamp(S.pressure + 10); apply(S, by, { trust: -3 }); }
    }
    for (const p of S.parties.filter(inBt)) if (p.id !== b.by) addRel(S, p.id, b.by, v[p.id] === 'ja' ? 4 : v[p.id] === 'nein' ? -3 : 0);
  }
  S.bills = [];

  // 3. Aktionen (Schutz zuerst)
  for (const p of S.parties) if (p.plan.acts.some(x => x.a === 'krise')) p.shield = true;
  for (const p of shuffle(S, S.parties)) for (const x of p.plan.acts) act(S, p, x, mul(p), say, log);

  // 4. Regierungsentwurf für den nächsten Monat
  if (S.gov && !S.neuwahl) {
    const k = party(S, S.gov.kanzler), l = k.plan?.law;
    if (l && LAWS[l.t]?.[l.l - 1] && Math.abs(S.policy[l.t] - l.l) >= .35) addBill(S, k.id, l.t, l.l);
    else { if (k.human && !k.bot && S.restMonate > 1) log(k, 'Kein Gesetz vorgelegt', 'Die Regierung wirkt untätig.', apply(S, k, { trust: -2, pressure: 4 }, {})); }
  }

  // 5. Lage, Stimmung, Kasse
  for (const k of IK) S.land[k] = clamp(S.land[k] + (rnd(S) - .5) * 3 + (43 - S.land[k]) * .05, 3, 97);
  if (S.gov) { const a = pick(S, IK), b = pick(S, IK); S.land[a] = clamp(S.land[a] - 4, 3, 97); S.land[b] = clamp(S.land[b] - 3, 3, 97); }
  if (S.land.haushalt < 25) { S.land.wirtschaft = clamp(S.land.wirtschaft - 2.5, 3, 97); say('Staatskasse fast leer, die Wirtschaft leidet.', 'land'); }
  for (const k of IK) S.land[k] = r1(S.land[k]);
  calcSat(S);
  for (const t of TK) S.heat[t] = r1(S.heat[t] * .72);
  if (S.gov && !S.neuwahl) {
    const z = zufrieden(S); S.pressure = clamp(S.pressure + clamp((46 - z) * .32, -5, 8) + (S.gov.minderheit ? 3 : 0));
    if (S.mvSperre > 0) S.mvSperre--;
  }
  for (const p of S.parties) {
    const inc = Math.round((14 + p.members * .0011 + p.pct * .9 + (p.seats ? 10 : 0)) * (p.trait === 'finanz' ? 1.2 : 1));
    p.money += inc; p.income = inc;
    const floor = 10 + p.pct * 1.3 + (isGov(S, p.id) ? 12 : 0);
    if (p.aw > floor) p.aw = Math.max(floor, p.aw - (p.aw - floor) * .045);
    p.trust += (50 - p.trust) * .04; p.unity += (62 - p.unity) * .05;
    for (const g of GK) p.bond[g] = Math.round(p.bond[g] * .9 * 100) / 100;
    if (p.unity < 25) log(p, 'Flügelkampf', 'Die Partei streitet öffentlich. Ihr habt nächsten Monat eine Aktion weniger.', apply(S, p, { trust: -3 }, {}));
  }
  calcSupport(S, .45);
  // Regierungsarbeit bringt Einfluss
  for (const p of S.parties) {
    let pt = 0; if (inBt(p)) pt += 1;
    if (S.gov) { if (S.gov.kanzler === p.id) { pt += 4; p.stats.kanzler++; } pt += Object.values(S.gov.min).filter(x => x === p.id).length; if (isGov(S, p.id) && zufrieden(S) > 55) pt += 2; }
    p.points += pt; p.gain = pt; p.stats.best = Math.max(p.stats.best, r1(p.poll));
  }
  // 6. Landtagswahl
  if (S.lt) { S.lt.in--; if (S.lt.in <= 0) landtag(S, say, log); }
  S.history.push({ r: S.round, m: monatName(S), p: polls(S) });
  const mv = S.parties.map(p => ({ p, d: p.poll - p.last })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  if (Math.abs(mv.d) > 1.2) say(`${mv.p.short} ${mv.d > 0 ? 'legt' : 'verliert'} in Umfragen ${mv.d > 0 ? 'zu' : ''} (${mv.d > 0 ? '+' : '−'}${Math.abs(mv.d).toFixed(1).replace('.', ',')} Punkte).`.replace('  ', ' '), 'umfrage');

  // 7. Neuwahl?
  S.restMonate--;
  if (S.gov && !S.neuwahl && S.pressure >= 100 && S.restMonate > 0) {
    S.neuwahl = true; const v = Math.min(S.restMonate, 3); S.vorgezogen = v < S.restMonate; S.restMonate = v; S.pressure = 100; S.bills = []; S.lt = null;
    say(`Regierung am Ende! Neuwahl in ${v} ${v === 1 ? 'Monat' : 'Monaten'}.`, 'neuwahl');
    for (const p of S.parties) if (!isGov(S, p.id)) p.points += 5;
  }
  if (S.restMonate <= 0) election(S); else newMonth(S);
}

function addBill(S, by, topic, lvl) { if (!S.bills.some(b => b.topic === topic)) S.bills.push({ id: 'b' + S.round + topic, typ: 'gesetz', by, topic, lvl }); }

function act(S, p, x, m, say, log) {
  const A = ACTIONS[x.a]; if (!A) return; const c = cost(S, p, x.a); if (c > p.money && c > 0) return;
  p.money -= c;
  const med = p.trait === 'medien' ? 1.35 : 1, q = x.p && party(S, x.p), G = x.g && GROUPS[x.g], T = x.t && TOPICS[x.t];
  const done = (text, e, title = A.name) => log(p, title, text, apply(S, p, e, {}));
  switch (x.a) {
    case 'stand': return done(`Gute Gespräche: ${G.name}.`, { bond: { [x.g]: r1(vary(S, .9) * m * (p.trait === 'basis' ? 1.4 : 1)) }, aw: 2.4 * m, members: vary(S, 450) });
    case 'rally': return done(`Volle Plätze, ${G.name} ganz vorn.`, { bond: { ...Object.fromEntries(GK.map(g => [g, .2])), [x.g]: r1(1.3 * m) }, aw: 8 * m, members: vary(S, 1300), unity: 6 });
    case 'plakat': return done('Eure Plakate hängen in jeder Stadt.', { aw: vary(S, 9.5, .12) * m });
    case 'social': { S.heat[x.t] = Math.min(1.8, S.heat[x.t] + .15);
      if (rnd(S) < .13) return done(`Euer Beitrag zu „${T.name}“ löst einen Shitstorm aus. Gesehen haben ihn trotzdem viele.`, { trust: -5, aw: 7 * med });
      const v = rnd(S) > .85; return done(v ? `Euer Clip zu „${T.name}“ geht durch die Decke.` : `Solide Reichweite mit „${T.name}“.`, { aw: (v ? 12 : vary(S, 5.5)) * m * med, bond: { jung: .3 } }); }
    case 'talk': { const best = [...S.groups].sort((a, b) => Math.abs(a.ideal[x.t] - p.pos[x.t]) - Math.abs(b.ideal[x.t] - p.pos[x.t])).slice(0, 2);
      if (rnd(S) < .42 + p.trust / 230) return done(`Starker Auftritt zu „${T.name}“. Das kommt an: ${best.map(g => GROUPS[g.id].name).join(' und ')}.`, { aw: 6 * m * med, trust: 3, bond: Object.fromEntries(best.map(g => [g.id, .4])) });
      return done(`Bei „${T.name}“ seid ihr ins Schwimmen geraten.`, { aw: 4 * med, trust: -3 }); }
    case 'thema': S.heat[x.t] = Math.min(1.8, S.heat[x.t] + .7); return done(`Alle reden über „${T.name}“.`, { aw: 4 * m, trust: p.focus.includes(x.t) ? 2 : 0 });
    case 'umfrage': if (!p.knows.includes(x.g)) p.knows.push(x.g); return done(`Ihr wisst jetzt genau, was dieser Gruppe wichtig ist: ${G.name}.`, {});
    case 'spenden': if (x.v === 'gross') { const e = { money: Math.round(vary(S, 105)) }; if (rnd(S) < .3) { say(`Wirbel um Großspende: ${p.short}.`, 'skandal'); return done('Das Geld ist da, aber die Presse fragt nach Gegenleistungen.', { ...e, trust: -10 }); } return done('Zwei Unternehmen haben kräftig gegeben.', e); }
      return done('Viele kleine Beträge kommen zusammen.', { money: Math.round(vary(S, 34 + p.members * .0012)), trust: 1 });
    case 'werben': return done('Neue Gesichter in den Ortsverbänden.', { members: vary(S, 1300 + p.members * .06) * m, unity: 2 });
    case 'krise': return done('Fehler eingeräumt, Fragen beantwortet, Angriffe abgewehrt.', { trust: 6 });
    case 'kurs': { const d = Math.abs(p.pos[x.t] - x.l); if (!d) return; p.pos[x.t] = x.l; say(`${p.short}: neuer Kurs bei „${T.name}“.`, 'kurs'); return done(`Neuer Kurs bei „${T.name}“: ${T.scale[x.l - 1]}.`, { trust: -5 * d, unity: -3 * d }); }
    case 'parteitag': { let t = 'Langer Applaus, die Reihen sind geschlossen.'; if (x.t && x.l && p.pos[x.t] !== x.l) { p.pos[x.t] = x.l; t = `Die Delegierten beschließen einen neuen Kurs bei „${T.name}“: ${T.scale[x.l - 1]}.`; say(`${p.short}: neuer Kurs bei „${T.name}“.`, 'kurs'); } return done(t, { unity: 18, aw: 3 }); }
    case 'reden': addRel(S, p.id, q.id, 16); log(p, A.name, `Ihr versteht euch besser mit ${q.short}.`, {}); if (q.human) log(q, 'Besuch bekommen', `Ihr hattet ein gutes Gespräch mit ${p.short}.`, {}); return;
    case 'konter': addRel(S, p.id, q.id, -13); {
      const ok = rnd(S) < .58 + (p.trust - q.trust) / 220 - (q.shield ? .3 : 0), h = q.trait === 'serioes' ? .5 : 1;
      if (ok) { log(q, `Angriff von ${p.short}`, 'Das hat gesessen.', apply(S, q, { trust: -6 * h * m }, {})); return done(`Treffer gegen ${q.short}.`, { aw: 3, trust: 1 }); }
      log(q, `Angriff von ${p.short}`, 'Ihr habt souverän gekontert.', apply(S, q, { trust: 2 }, {})); return done(`Gut gekontert von ${q.short}.`, { trust: -4, aw: 2 }); }
    case 'recherche': {
      if (rnd(S) < (q.shield ? .12 : .36)) { addRel(S, p.id, q.id, -18); const h = q.trait === 'serioes' ? .5 : 1; log(q, 'Affäre', `Fehlverhalten in euren Reihen, aufgedeckt von ${p.short}.`, apply(S, q, { trust: -13 * h, unity: -5 }, {})); say(`Affäre bei ${q.short}.`, 'skandal'); return done(`Volltreffer: Die Belege gegen ${q.short} sind eindeutig.`, { aw: 5, trust: 3, pressure: isGov(S, q.id) ? 9 : 0 }); }
      return done(`Nichts Verwertbares über ${q.short} gefunden.`, {}); }
    case 'land': p.ltE++; return done(S.lt ? `Haustürwahlkampf in ${S.lt.land}.` : 'Haustürwahlkampf.', { aw: 2, members: 300 });
    case 'gesetz': addBill(S, p.id, x.t, clamp(x.l, 1, 5)); return done(`Euer Entwurf „${LAWS[x.t][x.l - 1].name}“ kommt nächsten Monat zur Abstimmung.`, { aw: 2 });
    case 'anfrage': for (const id of govIds(S)) { const g = party(S, id); if (!g.shield) { const d = apply(S, g, { trust: -2.5 }, {}); log(g, 'Untersuchungsausschuss', `Unangenehme Fragen von ${p.short}.`, d); } } return done('Die Regierung muss sich erklären.', { pressure: 5, aw: 3, trust: 1 });
    case 'demo': { const z = zufrieden(S), pr = Math.round(clamp(5 + (62 - z) * .5 + p.aw * .07, 3, 21)); say(`${p.short}: Zehntausende fordern Neuwahl.`, 'demo'); return done(z < 45 ? 'Die Plätze sind voll, die Stimmung kippt.' : 'Viele sind gekommen, aber das Land ist recht zufrieden.', { pressure: pr, aw: 5, members: 500 }); }
    case 'mv': S.bills.push({ id: 'mv' + S.round, typ: 'mv', by: p.id }); S.mvSperre = 5; say(`${p.short}: Misstrauensvotum beantragt.`, 'neuwahl'); return done('Nächsten Monat stimmt der Bundestag ab.', { aw: 4 });
    case 'dialog': return done('Zugehört, erklärt, nachgebessert.', { pressure: -9, bond: Object.fromEntries(GK.map(g => [g, .25])), trust: 1 });
    case 'ressort': { const f = x.m === 'haushalt'; if (S.gov?.min[x.m] !== p.id) return; return done(f ? 'Das Finanzministerium zieht die Bremse.' : `Sofortprogramm: ${INDICATORS[x.m].name}.`, { ind: f ? { haushalt: 5, wirtschaft: -1 } : { [x.m]: Math.max(1, Math.round(6 * (1.15 - S.land[x.m] / 100))), haushalt: -2 }, aw: 2, bond: Object.fromEntries(S.groups.filter(g => g.ind[x.m] >= 3).map(g => [g.id, .3])) }); }
    case 'austritt': if (!isGov(S, p.id) || S.gov.kanzler === p.id) return; leaveGov(S, p, say); return done('Ihr seid jetzt in der Opposition.', { trust: -3, unity: 6 });
  }
}
function leaveGov(S, p, say) {
  S.gov.partner = S.gov.partner.filter(x => x !== p.id); addRel(S, p.id, S.gov.kanzler, -30);
  for (const k in S.gov.min) if (S.gov.min[k] === p.id) S.gov.min[k] = S.gov.kanzler;
  const lost = govSeats(S) < MEHRHEIT && !S.gov.minderheit; if (lost) { S.gov.minderheit = true; S.pressure = clamp(S.pressure + 30); }
  say(`${p.short}: raus aus der Regierung.` + (lost ? ' Keine Mehrheit mehr!' : ''), 'neuwahl');
}
function voteMv(S, b, v, sum, ok, say, log) {
  const by = party(S, b.by), old = party(S, S.gov.kanzler);
  if (!ok) { say(`Misstrauensvotum gescheitert (${sum.ja} von ${MEHRHEIT}).`, 'neuwahl'); log(by, 'Misstrauensvotum gescheitert', 'Die Mehrheit stand nicht.', apply(S, by, { trust: -7 }, {})); S.pressure = clamp(S.pressure - 8); return; }
  const partner = Object.keys(v).filter(id => v[id] === 'ja' && id !== by.id && id !== old.id);
  say(`Regierung gestürzt! Das Kanzleramt geht an ${by.short}.`, 'neuwahl');
  S.koalLog = []; setGov(S, by.id, partner, autoMin(S, by.id, partner)); by.points += 8; log(by, 'Kanzleramt übernommen', 'Das Misstrauensvotum hatte Erfolg.', { points: 8 });
}

function landtag(S, say, log) {
  const res = S.parties.map(p => ({ id: p.id, v: Math.max(.3, vary(S, p.poll, .22)) * (1 + Math.min(3, p.ltE) * .38) })), sum = res.reduce((a, r) => a + r.v, 0) + 6;
  res.forEach(r => r.v = r1(100 * r.v / sum)); res.sort((a, b) => b.v - a.v);
  S.lt = { ...S.lt, res }; say(`${S.lt.land}: ${res.slice(0, 3).map(r => `${party(S, r.id).short} ${String(r.v).replace('.', ',')} %`).join(', ')}.`, 'wahl');
  res.forEach((r, i) => { const p = party(S, r.id); if (r.v >= 5) { const e = { money: 22 + (i === 0 ? 15 : 0), aw: 6 + (i === 0 ? 3 : 0), unity: 3 }, pt = i === 0 ? 5 : 2; p.points += pt; log(p, `Landtagswahl ${S.lt.land}`, `${String(r.v).replace('.', ',')} %: ${i === 0 ? 'Ihr seid stärkste Kraft.' : 'Ihr sitzt im Landtag.'}`, { ...apply(S, p, e, {}), points: pt }); } else log(p, `Landtagswahl ${S.lt.land}`, `${String(r.v).replace('.', ',')} %: Das reicht nicht für den Landtag.`, {}); p.ltE = 0; });
  S.lastLt = { land: S.lt.land, res }; S.lt = null;
}

// ---------- Bundestagswahl ----------
export function sainteLague(votes, seats) { // votes: {id: Stimmen}
  const out = Object.fromEntries(Object.keys(votes).map(k => [k, 0])), ids = Object.keys(votes); if (!ids.length) return out;
  for (let i = 0; i < seats; i++) { let b = null, bv = -1; for (const k of ids) { const q = votes[k] / (2 * out[k] + 1); if (q > bv) { bv = q; b = k; } } out[b]++; }
  return out;
}
function election(S) {
  S.wahlNr++; if (!S.vorgezogen) S.wahlen++; S.vorgezogen = false;
  const raw = S.parties.map(p => ({ id: p.id, v: Math.max(.2, p.poll * (1 + (rnd(S) - .5) * .14)) })), so = Math.max(1.5, S.sonst || 4), sum = raw.reduce((a, r) => a + r.v, 0) + so;
  raw.forEach(r => r.pct = r1(100 * r.v / sum));
  let drin = raw.filter(r => r.pct >= 5); if (!drin.length) drin = [...raw].sort((a, b) => b.pct - a.pct).slice(0, 2);
  const seats = sainteLague(Object.fromEntries(drin.map(r => [r.id, r.v])), SITZE);
  const alt = Object.fromEntries(S.parties.map(p => [p.id, p.pct]));
  const res = raw.map(r => ({ id: r.id, pct: r.pct, seats: seats[r.id] || 0, alt: alt[r.id] })).sort((a, b) => b.pct - a.pct);
  S.election = { nr: S.wahlNr, neuwahl: S.neuwahl, res, sonst: r1(100 - res.reduce((a, r) => a + r.pct, 0)), beteiligung: r1(68 + rnd(S) * 14), monat: monatName(S) };
  res.forEach((r, i) => { const p = party(S, r.id); p.pct = r.pct; p.seats = r.seats; let pt = Math.round(r.pct); if (r.seats) pt += 5; if (i === 0) pt += 10; pt = Math.round(pt * (1 + .5 * Math.min(4, S.wahlNr - 1))); p.points += pt; r.points = pt; p.money += Math.round(r.pct * 3); if (r.seats) p.aw = Math.max(p.aw, 30 + r.pct * .8); });
  S.prevGov = S.gov; S.gov = null; S.neuwahl = false; S.pressure = 0; S.bills = []; S.lt = null;
  for (const p of S.parties) { p.ready = !p.human || p.bot; p.plan = null; }
  if (S.wahlen >= S.L.wahlen) { S.phase = 'ende'; return; }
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
  if (on && S.phase === 'programm' && !p.ready) setProgramm(S, id, { pos: p.pos, focus: p.focus, trait: 'basis' });
  if (S.phase === 'monat') p.ready = on || !!p.plan;
  if (on && S.phase === 'koalition') { const o = S.koal.offer; if (o && o.partner.includes(id) && !o.ans[id]) koalAnswer(S, id, koalScore(S, id, o) > 0); else koalAdvance(S); }
}
export function rat(S, p) { // Ein konkreter Hinweis, wo es gerade klemmt
  const g = isGov(S, p.id);
  if (p.money < 25) return 'Eure Kasse ist fast leer. Sammelt Spenden oder werbt Mitglieder.';
  if (p.unity < 35) return 'Die Partei ist zerstritten. Ein Parteitag schließt die Reihen.';
  if (p.trust < 35) return 'Euer Vertrauen ist angeschlagen. Ein Krisenteam hilft und schützt vor Angriffen.';
  if (g && S.pressure > 60) return 'Der Neuwahldruck ist hoch. Bürgerdialoge und eine bessere Lage im Land senken ihn.';
  if (g && S.gov.kanzler === p.id) { const k = [...IK].sort((a, b) => S.land[a] - S.land[b])[0]; return `Größte Baustelle: ${INDICATORS[k].name}. Ein passendes Gesetz oder ein Ministerium kann helfen.`; }
  if (p.aw < 30) return 'Zu wenige kennen euch. Plakate, Talkshows und Social Media bringen Bekanntheit.';
  if (p.knows.length === 0) return 'Beauftragt eine Umfrage. Dann seht ihr, was eine Wählergruppe wirklich will.';
  if (S.lt && S.lt.in <= 2) return `Bald wählt ${S.lt.land}. Schon 5 Prozent bringen Geld und Bekanntheit.`;
  if (S.gov && !g && zufrieden(S) < 45) return 'Das Land ist unzufrieden. Jetzt wirkt die Forderung nach Neuwahl besonders stark.';
  const b = S.groups.map(x => ({ x, f: x.w * fit(S, x, p) ** 3 - p.bond[x.id] * .02 })).sort((a, b) => b.f - a.f)[0].x;
  return `Gute Chancen bei dieser Gruppe: ${GROUPS[b.id].name}. Infostände lohnen sich.`;
}
