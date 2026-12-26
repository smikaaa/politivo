// Politivo – die Bevölkerung. 800 simulierte Menschen (50 je Land) mit Alter, Umfeld, Ansichten, Mediennutzung und Erinnerungen.
// Nichts, was Parteien tun, hat eine feste Wirkung: Jeder Mensch reagiert für sich, das Ergebnis ist die Summe daraus.
// Grundlage sind Befunde aus der Wahlforschung, zum Beispiel:
// - Werbung wirkt stark, verpufft aber nach ein bis zwei Wochen (Gerber u. a. 2011)
// - Gespräche an der Haustür ändern selten Meinungen, bringen aber eigene Leute zur Wahl (Kalla/Broockman 2018, Uni Mainz)
// - Anhänger verzeihen Skandale eher, Heuchelei wird härter bestraft
// - Persönliche Angriffe fallen auf den Angreifer zurück, sachliche Kritik kaum
// - Wichtig ist, worüber gerade geredet wird und wem man bei dem Thema etwas zutraut (Agenda, Themenkompetenz)
// - Reichweiten der Kanäle nach Alter: Umfrage der Konrad-Adenauer-Stiftung zur Bundestagswahl 2025
// Wie echte Menschen zu echten Parteien stehen, kommt absichtlich nirgends vor. Für alle Parteien gelten dieselben Regeln.
import { kanalPlus, ideoFaktor, gruppenZug, fk } from './macht.js';
import { charKanal, cg } from './charakter.js';
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK, STUFEN } from './data.js';
const stufeVon = (S, p) => p?.human && !p.bot ? STUFEN[S.settings?.stufe] || {} : {}; // leichtere Stufen helfen allen echten Spielern gleich
import { LAENDER, LAND_KEYS as LK, EW_SUMME } from './karte.js';
import { MARK, istHer, istEig, markFuer, linien, linie, welche, sagtNein, lobt } from './logik.js';

export const JE_LAND = 50, N = JE_LAND * LK.length;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, r1 = x => Math.round(x * 10) / 10;
export const wuerfel = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ALTER = { jung: [18, 29], familien: [29, 50], rente: [66, 88], industrie: [23, 64], selbst: [28, 66], oeffi: [24, 65], gering: [21, 66], stadt: [20, 74], land: [24, 80] };
const NAMEN = { // Vornamen passend zum Alter, mit und ohne Einwanderungsgeschichte
  fa: ['Renate', 'Petra', 'Ingrid', 'Claudia', 'Heike', 'Birgit', 'Monika', 'Karin', 'Uschi', 'Sabine', 'Gisela', 'Angelika'], fj: ['Lena', 'Julia', 'Sophie', 'Mia', 'Hannah', 'Leonie', 'Johanna', 'Laura', 'Marie', 'Katharina', 'Nele', 'Charlotte'], fha: ['Fatma', 'Olga', 'Agnieszka', 'Maria', 'Emine', 'Svetlana', 'Rosa', 'Zofia'], fhj: ['Ayşe', 'Nadia', 'Elif', 'Amina', 'Daria', 'Zeynep', 'Linh', 'Aleksandra'],
  ma: ['Jürgen', 'Thomas', 'Karl-Heinz', 'Stefan', 'Wolfgang', 'Bernd', 'Uwe', 'Dieter', 'Horst', 'Rolf', 'Klaus', 'Manfred'], mj: ['Paul', 'Jonas', 'Finn', 'Tobias', 'Ben', 'Max', 'Felix', 'Lukas', 'Tim', 'Niklas', 'Jan', 'Moritz'], mha: ['Mehmet', 'Dimitri', 'Giovanni', 'Marek', 'Hasan', 'Ivan', 'Ahmet', 'Stavros'], mhj: ['Emre', 'Samir', 'Ali', 'Can', 'Kemal', 'Omar', 'Nikola', 'Andrei'] };
const UMFELD = { jung: 'in Ausbildung', familien: 'mit zwei Kindern', rente: 'im Ruhestand', industrie: 'aus dem Betrieb', selbst: 'selbstständig', oeffi: 'im öffentlichen Dienst', gering: 'mit knappem Budget', stadt: 'aus der Großstadt', land: 'vom Dorf' };

const merk = new Map(); // feste Eigenschaften werden aus dem Startwert erzeugt und müssen nicht gespeichert werden
export function menschen(S) {
  const key = S.volkSeed; if (merk.has(key)) return ruecken(merk.get(key), S); if (merk.size > 3) merk.clear();
  const r = wuerfel(key), M = [], nv = () => (r() + r() + r() - 1.5) / 1.5; // grob normalverteilt, -1 bis 1
  for (const l of LK) {
    const art = LAENDER[l].art, mix = GK.map(g => { let w = GROUPS[g].w; if (art === 'stadt') w *= { stadt: 4.5, land: 0, jung: 1.4 }[g] ?? 1; if (art === 'land') w *= { stadt: .4, land: 1.8 }[g] ?? 1; return w; }), sum = mix.reduce((a, b) => a + b, 0);
    for (let n = 0; n < JE_LAND; n++) {
      let z = (n + r()) / JE_LAND * sum, gi = 0; while (gi < GK.length - 1 && (z -= mix[gi]) > 0) gi++;
      const g = GK[gi], G = GROUPS[g], [a0, a1] = ALTER[g], al = Math.round(a0 + r() * (a1 - a0)), lager = nv() * .75; // Menschen liegen insgesamt eher links oder rechts von ihrer Gruppe
      const x = TK.map(t => clamp((S.ideal?.[g]?.[t] ?? G.ideal[t]) + lager + nv() * 1.15, 1, 5)), s = TK.map(t => clamp(G.sal[t] * (.35 + r() * 1.3), .15, 3)), ss = s.reduce((a, b) => a + b, 0) / 8;
      M.push({ l, g, al, x, s: s.map(v => v / ss), i: clamp(.28 + r() * .55 + (al - 45) / 260, .08, 1), k: clamp(.15 + r() * .8, 0, 1), n: LAENDER[l].ew / EW_SUMME / JE_LAND, f: r() < .51,
        m: { tv: clamp(.3 + (al - 18) / 95 + nv() * .2, .1, 1), print: clamp(.3 + (al - 18) / 170 + nv() * .2, .05, .8), so: clamp(1.02 - (al - 18) / 68 + nv() * .15, .04, .95), strasse: clamp(.93 + nv() * .1, .6, 1), stand: clamp(.54 + nv() * .3, .1, .9), tuer: clamp(.6 + nv() * .35, .1, 1), event: 1 } });
    }
  }
  M.forEach((m, i) => { m.x0 = m.x; m.rad = (Math.imul(key ^ (i + 1) * 0x9E3779B1, 0x85EBCA6B) >>> 0) / 4294967296; m.mitte = m.x.reduce((a, b) => a + b, 0) / 8 + i * 1e-9; }); { const O = [...M].sort((a, b) => a.mitte - b.mitte); let w = 0; for (const m of O) { m.seite = w < .5 ? 'l' : 'r'; w += m.n; } } // rad: wie offen jemand für radikale Töne ist, seite: in welche Richtung. Beides unabhängig von Parteien
  M.forEach((m, i) => { m.her = istHer(i, key); m.eig = istEig(m, i, key); m.mark = markFuer(m, i, key); const z = MARK[m.mark]?.s; m.zu = m.seite === 'r' && m.her || m.seite === 'l' && m.eig || z === 'x' || z === m.seite; m.rang = 999; }); // zu: Wen Extremisten dieser Seite bedrohen, der ist nie offen für sie
  for (const s of ['l', 'r']) { let w = 0; for (const m of M.filter(m => m.seite === s && !m.zu).sort((a, b) => b.rad - a.rad)) { w += 100 * m.n; m.rang = w; } } // rote Linien, siehe logik.js
  M._t = ''; merk.set(key, M); return ruecken(M, S);
}
// Die Stimmung im Land verschiebt Meinungen: S.trend sagt je Thema, wohin es die Leute gerade zieht
function ruecken(M, S) { const T = S.trend, k = T ? TK.map(t => Math.round((T[t] || 0) * 20)).join() : ''; if (M._t === k) return M; M._t = k; for (const m of M) m.x = T ? m.x0.map((v, i) => clamp(v + (T[TK[i]] || 0) * (.6 + .8 * m.rad), 1, 5)) : m.x0; return M; }
const tk = S => menschen(S)._t;
// Ist dieser Mensch gerade für Extremismus offen? S.geist.l und S.geist.r sind Anteile in Prozent an allen Menschen
export const offen = (S, m) => S.geist && m.rang <= S.geist[m.seite] ? m.seite : null; // rang: Der wievielte von 100 Menschen wäre offen für Extremes auf seiner Seite? Links und rechts sind es immer gleich viele
export const wer = (S, i) => { const m = menschen(S)[i]; const L = NAMEN[(m.f ? 'f' : 'm') + (m.her ? 'h' : '') + (m.al > 47 ? 'a' : 'j')]; return { name: L[(i * 7 + (S.volkSeed & 15)) % L.length], al: m.al, um: UMFELD[m.g], l: m.l, g: m.g }; };

// Veränderliches Gedächtnis: je Mensch und Partei Meinung (dauerhaft), Eindruck (kurz) und Bekanntheit
export function neuesGedaechtnis(S) { const P = S.parties.length, z = v => Array(N * P).fill(v); S.dyn = { P, lang: z(0), kurz: z(0), kennt: z(0), bind: Array(N).fill(-1), fest: Array(N).fill(0) }; }

// ---------- Wen würde ich wählen? ----------
const ZAEH = .7; // Meinungen ändern sich langsam, für alle Parteien gleich
const B_NAH = 7.4, B_KOMP = 2.1;
const wbuf = new Float64Array(8), LW = [0, -.7, -1.8]; // So sehr schreckt eine überschrittene rote Linie ab
function nutzen(S, m, i, out, att) { // Nutzen jeder Partei für einen Menschen
  const D = S.dyn, P = D.P, reg = S.reg?.[m.l], mp = S._mp?.[m.l], ra = offen(S, m) || 'n'; let ws = 0; for (let t = 0; t < 8; t++) { wbuf[t] = m.s[t] * (.45 + .55 * att[t]); ws += wbuf[t]; }
  for (let p = 0; p < P; p++) {
    const q = S.parties[p], o = i * P + p, pos = q._pos, ko = q._komp; let d = 0, k = 0;
    for (let t = 0; t < 8; t++) { d += wbuf[t] * Math.abs(m.x[t] - pos[t]); k += wbuf[t] * ko[t]; }
    out[p] = B_NAH * (q._nk ? q._nm + (1 - d / ws / 4 - q._nm) * q._nk : 1 - d / ws / 4) + B_KOMP * (k / ws / 100 - .5) + (q._aus || 0) + (reg ? reg[p] : 0) + .02 * D.lang[o] + .024 * D.kurz[o] + 1.15 * (q.glaub - 50) / 50 + .55 * (q.einig - 60) / 50 + (D.bind[i] === p ? D.fest[i] * 1.9 : 0) + q._amt * ((S.zufr[m.g] - 48) / 50) + 1.35 * Math.log(Math.max(4, D.kennt[o]) / 100) + (q._rad && ra === q._rad.s ? q._rad.p : D.bind[i] === p ? 0 : q._vs - (q._rad ? q._rad.m : 0)) + (mp && mp[0] === p ? mp[1] : 0) + (q._lin ? LW[linie(q._lin, m, i)] : 0) + (q._zug?.[m.g] || 0);
  }
}
// Manche Programme spalten die Bevölkerung stärker als andere. Damit daraus weder ein Vorteil noch ein Nachteil wird, streut die Nähe bei jeder Partei gleich weit:
// Das Programm entscheidet, WER zu einer Partei passt, aber nicht, wie groß sie werden kann.
const STREU = .095;
function naehe(S, att) { const M = menschen(S); for (const p of S.parties) { let m = 0, q = 0, w = 0; for (const x of M) { let d = 0, ws = 0; for (let t = 0; t < 8; t++) { const g = x.s[t] * (.45 + .55 * att[t]); ws += g; d += g * Math.abs(x.x[t] - p._pos[t]); } const v = 1 - d / ws / 4; m += v * x.n; q += v * v * x.n; w += x.n; } m /= w; p._nm = m; p._nk = clamp(STREU / Math.sqrt(Math.max(1e-6, q / w - m * m)), .55, 1.9); } }
const grenzen = (S, p) => linien(menschen(S), p, seiteVon(p), S.volkSeed);
export const seiteVon = p => { const m = TK.reduce((a, t) => a + p.pos[t], 0) / 8; return p.plan?.k === 'kommunismus' ? 'l' : m < 3 ? 'l' : 'r'; };
export function vorbereiten(S) { // Zwischenwerte für die schnelle Rechnung
  for (const p of S.parties) { p._pos = TK.map(t => p.pos[t]); p._komp = TK.map(t => p.komp[t]); p._amt = !S.gov ? 0 : S.gov.kanzler === p.id ? 1.5 : S.gov.partner.includes(p.id) ? .9 : -.35; p._vs = [0, 0, -.3, -.75][p.vs || 0]; p._zug = p.ideo ? Object.fromEntries(GK.map(g => [g, gruppenZug(p, g) + cg(p, g)])) : null; const e = Math.min(1, ((p.ex || 0) + (p.hitze || 0) * .3) / 85); p._rad = S.geist && e > .12 ? { s: seiteVon(p), p: .15 + 1.7 * e, m: .8 * (e - .1) } : null; if (S.geist) p._lin = grenzen(S, p); } // Wer radikal klingt, gewinnt Menschen, die dafür offen sind (p), und verliert Gemäßigte (m)
  if (S.norm) naehe(S, TK.map(t => S.themen[t] / 12.5));
  S._mp = {}; for (const l of LK) { const s = S.states[l], i = s.mp ? S.parties.findIndex(p => p.id === s.holder) : -1; if (i >= 0) S._mp[l] = [i, clamp((s.mp.pop - 46) / 50, -.5, .7) * .9]; } // beliebte Landeschefs ziehen ihre Partei mit
  return TK.map(t => S.themen[t] / 12.5);
}
export function aufraeumen(S) { for (const p of S.parties) { delete p._pos; delete p._komp; delete p._amt; delete p._vs; delete p._nk; delete p._nm; delete p._rad; delete p._lin; } delete S._mp; }
export function umfrage(S) { // Länder- und Bundeswerte, Werte je Gruppe, Wahlbeteiligung
  const M = menschen(S), D = S.dyn, P = D.P, att = vorbereiten(S), u = new Float64Array(P), L = {}, G = Object.fromEntries(GK.map(g => [g, new Float64Array(P + 1)])), bund = new Float64Array(P + 1), bek = new Float64Array(P), fan = new Float64Array(P), geg = new Float64Array(P); let bet = 0;
  for (const l of LK) L[l] = new Float64Array(P + 1);
  for (let i = 0; i < N; i++) {
    const m = M[i]; nutzen(S, m, i, u, att); let av = 0; for (let p = 0; p < P; p++) av += (D.lang[i * P + p] - (S.parties[p].nul || 0)) / P; let mx = -1e9; for (let p = 0; p < P; p++) if (u[p] > mx) mx = u[p];
    let sum = Math.exp((S.leer - mx) * 1.15) * .06; for (let p = 0; p < P; p++) { u[p] = Math.exp((u[p] - mx) * 1.15); sum += u[p]; const la = D.lang[i * P + p]; bek[p] += D.kennt[i * P + p] * m.n; if (D.bind[i] === p && (D.fest[i] > .4 || la > 26)) fan[p] += m.n; else if (la - (S.parties[p].nul || 0) - av < -10 && D.kennt[i * P + p] > 38) geg[p] += m.n; } // harte Anhänger und harte Gegner. nul: Unbekanntheit am Anfang ist noch keine Ablehnung
    const geht = clamp(.5 + .42 * m.i + .05 * (mx - S.leer), .3, .97); bet += geht * m.n;
    for (let p = 0; p <= P; p++) { const a = p < P ? u[p] / sum : Math.exp((S.leer - mx) * 1.15) * .06 / sum, v = a * Math.min(1, geht * (p < P ? 1 + .3 * (S.states[m.l].mob[S.parties[p].id] || 0) * (1.15 - m.i) : 1)); L[m.l][p] += v; G[m.g][p] += v * m.n; bund[p] += v * m.n; }
  }
  const proz = a => { const s = a.reduce((x, y) => x + y, 0) || 1; return Object.fromEntries(S.parties.map((p, i) => [p.id, 100 * a[i] / s])); };
  aufraeumen(S);
  return { bund: proz(bund), land: Object.fromEntries(LK.map(l => [l, proz(L[l])])), gruppe: Object.fromEntries(GK.map(g => [g, proz(G[g])])), bekannt: Object.fromEntries(S.parties.map((p, i) => [p.id, bek[i]])), fans: Object.fromEntries(S.parties.map((p, i) => [p.id, 100 * fan[i]])), gegner: Object.fromEntries(S.parties.map((p, i) => [p.id, 100 * geg[i]])), beteiligung: 100 * bet };
}

// Jede Haltung stößt bei den einen auf Zustimmung und bei den anderen auf Ablehnung. Damit keine politische Richtung von Haus aus
// im Vorteil ist, wird der Durchschnitt über alle Menschen herausgerechnet: Das Programm entscheidet, WER sich angesprochen fühlt.
const mit = new Map(), HALT = (x, tl, s, pos) => clamp(1 - Math.abs(x - pos) / tl, -1.25, 1) * Math.min(1.9, s), schnitt = (S, ti, pos, tl) => { let a = 0; for (const m of menschen(S)) { const v = HALT(m.x[ti], tl, m.s[ti], pos); a += (v > 0 ? v * .78 : v * 1.05) * m.n; } return a; };
// Bei jeder Haltung fühlen sich gleich viele Menschen angesprochen. Dafür wird ausgerechnet, wie weit der Kreis der Zustimmung reicht
const ZIEL = .1; function weite(S, ti, pos) { if (!S.norm) return 1.45; const k = 'w' + S.volkSeed + tk(S) + '_' + ti + '_' + Math.round(pos * 4); if (mit.has(k)) return mit.get(k); let a = .5, b = 5; for (let i = 0; i < 14; i++) { const c = (a + b) / 2; schnitt(S, ti, pos, c) < ZIEL ? a = c : b = c; } const r = clamp((a + b) / 2, .8, 3.6); mit.set(k, r); return r; }
function mittel(S, ti, pos, tl) { const k = S.volkSeed + tk(S) + '_' + ti + '_' + Math.round(pos * 4) + (S.norm || ''); if (mit.has(k)) return mit.get(k); if (mit.size > 700) mit.clear(); const a = schnitt(S, ti, pos, tl); mit.set(k, a); return a; }
function abstand(S, ti, pos) { if (!S.norm) return 1; const k = 'a' + S.volkSeed + tk(S) + '_' + ti + '_' + pos; if (mit.has(k)) return mit.get(k); let a = 0; for (const m of menschen(S)) a += Math.abs(m.x[ti] - pos) * m.n; mit.set(k, a); return a; } // Angriffe treffen jede Partei im Schnitt gleich hart
// ---------- Botschaften ----------
// b: { p Absender, t Thema, pos Haltung 1..5, q Ziel eines Angriffs, kanal, l Land, g Zielgruppe, reich 0..1, kraft, art:{angriff,persoenlich,fakten,naehe,versprechen,laut} }
// nur: Prognose ohne Wirkung (schaut sich nur eine Stichprobe an). Gibt zurück, wie es ankam.
// Was jemand sagt, muss zu dem passen, wie er es findet
const BOESE = new Set(['dagegen', 'versprechen', 'fies', 'hetze', 'laut', 'heuchelei', 'zweifel']), LIEB = new Set(['einig', 'nah', 'wut', 'recht', 'lob', 'hoff']), passend = (w, gut) => gut ? w === 'zweifel' ? w : BOESE.has(w) || w === 'egal' || w.startsWith('nein_') ? 'ok' : w : LIEB.has(w) ? 'dagegen' : w === 'egal' ? 'mies' : w;
export function wirke(S, b, nur, r = Math.random) {
  const M = menschen(S), D = S.dyn, P = D.P, pi = S.parties.findIndex(p => p.id === b.p), p = S.parties[pi], qi = b.q ? S.parties.findIndex(x => x.id === b.q) : -1, q = S.parties[qi], ti = TK.indexOf(b.t), A = b.art || {}, pos = b.pos ?? p.pos[b.t] ?? 3;
  const MF = stufeVon(S, p).wirk ?? 1, bruch = b.t && Math.abs(pos - p.pos[b.t]) >= 1.25 ? .5 : 1, wind = clamp(1 - (p.poll - 17) / 30, .2, 1), kr = (b.kraft ?? 1) * kanalPlus(p, b) * charKanal(p, b) * (b.t ? ideoFaktor(p, b.t, pos) * (p.strat?.t === b.t && p.strat.bis > S.woche ? 1.15 : 1) : 1), kp = b.t ? p.komp[b.t] : 50, glaub = (.5 + .5 * p.glaub / 100 + (kp - 50) / 170) * bruch, lz = b.halt ?? .25, wichtig = b.t ? .62 + .38 * Math.min(2.2, S.themen[b.t] / 12.5) : 1;
  const tl = ti >= 0 ? weite(S, ti, pos) : 1.45, mitte = ti >= 0 ? mittel(S, ti, pos, tl) : 0, fern = ti >= 0 && q ? abstand(S, ti, q.pos[b.t]) : 1, LI = S.geist ? grenzen(S, p) : null, E = { gesehen: 0, gut: 0, mies: 0, sum: 0, stimmen: [], gruppe: {} }, best = [];
  for (let i = 0; i < N; i += nur ? 4 : 1) {
    const m = M[i]; if (b.l && m.l !== b.l) continue;
    let e = (b.reich ?? .3) * (b.kanal ? m.m[b.kanal] : 1) * (b.kanal === 'tuer' || b.kanal === 'strasse' ? 1 : .55 + .75 * m.i) * (b.g ? m.g === b.g ? 1.7 : .3 : 1); if (!nur) e *= .6 + r() * .8; e = Math.min(1, e); if (e < .01) continue;
    const o = i * P + pi, eigen = D.bind[i] === pi, fremd = D.bind[i] >= 0 && !eigen ? D.fest[i] : 0; let d = 0, warum = 'egal';
    if (ti >= 0) { const nah = clamp(1 - Math.abs(m.x[ti] - pos) / tl, -1.25, 1), v = nah * Math.min(1.9, m.s[ti]); d = ((v > 0 ? v * glaub : v * 1.05) - mitte + .24 * glaub) * wichtig; warum = nah > .35 ? (glaub < .62 ? 'zweifel' : 'einig') : nah < -.25 ? 'dagegen' : 'egal'; } else d = .35 * glaub;
    if (A.fakten) d += A.fakten * (m.i - .42) * .5; if (A.naehe) { d += A.naehe * (.42 - .25 * m.k) * (d > -.5 ? 1 : .3); if (d > .5 && A.naehe > .6 && i % 3 === 0) warum = 'nah'; }
    if (A.persoenlich && !q) { d -= A.persoenlich * (.75 + .6 * m.k); if (m.k > .4) warum = 'fies'; } if (A.luft) d -= A.luft * .5;
    if (A.hoffnung) d += A.hoffnung * (.34 - .22 * m.k) * (d > -.5 ? 1 : .2);
    if (A.angst) { const z = ti >= 0 ? clamp(1 - Math.abs(m.x[ti] - pos) / tl, -1.25, 1) : 0; d += A.angst * (z > .25 ? .62 * (1.35 - .6 * m.i) : z < -.1 ? -.8 : .16 - .5 * m.k); if (z < -.1) warum = 'hetze'; else if (z > .25 && i % 2) warum = 'wut'; if (S.geist && offen(S, m) === seiteVon(p)) d += A.angst * .7; } // Angst und Wut verstärken, was Menschen ohnehin denken: Eigene jubeln, andere wenden sich ab
    if (A.versprechen) { const x = A.versprechen * (.5 - m.k) * .9; d += x; if (x < -.18) warum = 'versprechen'; } if (A.laut) { d -= A.laut * m.k * .5; if (m.k > .6 && A.laut > .5) warum = 'laut'; }
    if (A.angriff && q) { // Angriff: trifft den Gegner, kostet aber selbst Sympathie
      const treu = D.bind[i] === qi ? D.fest[i] : 0, sitzt = A.angriff * (.7 + .5 * (A.fakten || 0) + Math.max(b.material || 0, fk(p, 'recherche') >= 5 ? 1.5 : 0) * .22) * (1 - treu * .8) * clamp(.55 + (kp - q.komp[b.t || TK[0]]) / 120 + (ti >= 0 ? (Math.abs(m.x[ti] - q.pos[b.t]) - fern) * .3 : 0), .1, 1.5), rueck = A.angriff * (.2 + 1.15 * (A.persoenlich || 0)) * (1 + treu * 1.6) * (.6 + m.k * .5);
      d -= rueck; if (rueck > .75) warum = 'fies'; else if (sitzt > .75 && d > 0) warum = 'recht';
      if (!nur) { const oq = i * P + qi, x = -11 * e * sitzt * kr; D.kurz[oq] = r1(clamp(D.kurz[oq] + ZAEH * x * .7, -100, 100)); D.lang[oq] = r1(clamp(D.lang[oq] + ZAEH * x * .3, -100, 100)); } E.ziel = (E.ziel || 0) - 11 * e * sitzt * kr * m.n;
    }
    if (LI) { const li = linie(LI, m, i); if (li) { const w = welche(LI, m, i), nahe = li > 1 || w === 'p' && MARK[m.mark].t === b.t; if (nahe) { d = Math.min(d, li > 1 ? -.35 : -.25); warum = 'nein_' + w; } else if (d > 0) { d *= .3; if (d > .1) warum = 'egal'; } } else if (warum === 'einig' && lobt(m, b.t, pos)) warum = 'lob'; } // Wessen rote Linie überschritten ist, der lobt nicht mehr
    d *= d > 0 ? MF : 1 / MF; d *= d > 0 ? 1 - .72 * fremd : eigen ? 1 - .55 * D.fest[i] : 1; const voll = d > 0 ? D.lang[o] + .5 * D.kurz[o] : -D.lang[o] - .5 * D.kurz[o], x = 13 * e * d * kr * (voll > 0 ? Math.max(.12, 1 - voll / 62) : 1) * (d > 0 ? wind : 1); // Wer schon überzeugt ist, lässt sich kaum noch mehr überzeugen. Und je größer eine Partei, desto stärker der Gegenwind (wind)
   
    E.gesehen += e * m.n; if (d > .12) E.gut += e * m.n; else if (d < -.12) E.mies += e * m.n; E.sum += x * m.n; if (x > 0) E.plus = (E.plus || 0) + x * m.n; E.gruppe[m.g] = (E.gruppe[m.g] || 0) + x * m.n / GROUPS[m.g].w;
    if (!nur) { D.kurz[o] = r1(clamp(D.kurz[o] + ZAEH * x * (1 - lz), -100, 100)); D.lang[o] = r1(clamp(D.lang[o] + ZAEH * x * lz, -100, 100)); D.kennt[o] = r1(Math.min(99, D.kennt[o] + e * 13 * kr * (1 - D.kennt[o] / 100))); if (Math.abs(x) > 1.2) best.push([i, x, warum]); }
  }
  const f = nur ? 4 : 1, g = E.gesehen || 1; E.gutP = Math.round(100 * E.gut / g); E.miesP = Math.round(100 * E.mies / g); E.gesehen *= f; E.sum *= f; if (E.plus) E.plus *= f; if (E.ziel) E.ziel *= f; if (bruch < 1) E.bruch = 1; if (!nur && E.ziel && q?.human && !q.bot && Math.abs(E.ziel) > .1) (q.bil ??= []).push({ k: 'angriff', s: r1(E.ziel), von: p.id });
  if (!nur) { best.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); const top = best.slice(0, 40), nimm = z => { const L = top.filter(x => z ? x[1] > 0 : x[1] < 0); return L.length && L[Math.floor(r() * Math.min(12, L.length))]; }; for (const x of [nimm(E.gut >= E.mies), nimm(E.gut < E.mies), nimm(E.gut >= E.mies)]) if (x && !E.stimmen.some(s => s.i === x[0])) E.stimmen.push({ i: x[0], w: passend(x[2], x[1] > 0), p: b.p, gut: x[1] > 0 }); }
  return E;
}
// Ein Vorwurf steht im Raum. schwer 0..1, heuchelei: passt es zum Kernthema der Partei?
export function vorwurf(S, id, schwer, { heuchelei = 0, abwehr = 1, reich = .7, r = Math.random } = {}) {
  const M = menschen(S), D = S.dyn, pi = S.parties.findIndex(p => p.id === id), E = { stimmen: [], sum: 0 }, best = [];
  for (let i = 0; i < N; i++) { const m = M[i], o = i * D.P + pi, e = reich * (.4 + .7 * m.i) * (.6 + r() * .8), treu = D.bind[i] === pi ? D.fest[i] : 0, x = -34 * schwer * (1 + heuchelei * .5) * e * (1 - .75 * treu) * (.55 + m.k * .7) * abwehr; D.kurz[o] = r1(clamp(D.kurz[o] + ZAEH * x * .55, -100, 100)); D.lang[o] = r1(clamp(D.lang[o] + ZAEH * x * .45, -100, 100)); E.sum += x * m.n; best.push([i, x, treu > .5 ? 'treu' : heuchelei ? 'heuchelei' : 'skandal']); }
  best.sort((a, b) => a[1] - b[1]); const t = best.find(x => x[2] === 'treu'); for (const x of [best[Math.floor(r() * 25)], t]) if (x) E.stimmen.push({ i: x[0], w: x[2], gut: x[2] === 'treu' }); return E;
}
// Zuspitzen spaltet: Wer euch mag, mag euch mehr. Wer euch nicht mag, wird zum Gegner. x negativ: beruhigt
export function polar(S, id, x, { l } = {}) { const M = menschen(S), D = S.dyn, pi = S.parties.findIndex(p => p.id === id); for (let i = 0; i < N; i++) { if (l && M[i].l !== l) continue; const o = i * D.P + pi, v = D.lang[o], n = D.bind[i] === pi || v > 14 ? (x > 0 && S.geist ? x * clamp(1.05 - v / 60, .08, 1) : x) : v < -5 ? -1.15 * x : (S.geist && x > 0 ? -.3 : -.12) * Math.abs(x); D.lang[o] = r1(clamp(v + n, -100, 100)); if (D.bind[i] === pi && x > 0) D.fest[i] = Math.round(Math.min(.9, D.fest[i] + .008 * x) * 100) / 100; } }
export function geste(S, id, wert, { l, g, halt = .3, w = 'geste', reich = .6, r = Math.random } = {}) { // Handlung ohne Thema, zum Beispiel ein Besuch oder eine Entschuldigung
  const M = menschen(S), D = S.dyn, pi = S.parties.findIndex(p => p.id === id), E = { stimmen: [], sum: 0 }, GF = stufeVon(S, S.parties[pi]).wirk ?? 1, LI = S.geist ? grenzen(S, S.parties[pi]) : null; let L = [];
  for (let i = 0; i < N; i++) { const m = M[i]; if (l && m.l !== l || g && m.g !== g) continue; const o = i * D.P + pi, li = LI ? linie(LI, m, i) : 0, x = (wert > 0 && li ? li > 1 ? .08 : .5 : 1) * wert * (wert > 0 ? GF : 1 / GF) * reich * (.6 + r() * .8) * (wert > 0 ? 1.25 - .6 * m.k : .6 + .8 * m.k); D.kurz[o] = r1(clamp(D.kurz[o] + ZAEH * x * (1 - halt), -100, 100)); D.lang[o] = r1(clamp(D.lang[o] + ZAEH * x * halt, -100, 100)); D.kennt[o] = r1(Math.min(99, D.kennt[o] + Math.abs(wert) * reich * .25 * (1 - D.kennt[o] / 100))); E.sum += x * m.n; L.push(i); }
  if (LI) { const N2 = L.filter(i => linie(LI, M[i], i) > (wert > 0 ? 0 : 1)); if (wert > 0) { const J = L.filter(i => !linie(LI, M[i], i)); if (J.length) L = J; else if (N2.length) { const i = N2[Math.floor(r() * N2.length)]; E.stimmen.push({ i, w: 'nein_' + welche(LI, M[i], i), p: id, gut: false }); return E; } } else if (N2.length && r() < .55) { const i = N2[Math.floor(r() * N2.length)]; E.stimmen.push({ i, w: 'nein_' + welche(LI, M[i], i), p: id, gut: false }); return E; } }
  if (w === 'geste' && (!l || wert < 0) || w === 'recht') w = wert > 0 ? 'anstand' : 'mies'; if (L.length) E.stimmen.push({ i: L[Math.floor(r() * L.length)], w, gut: wert > 0 }); return E;
}
// Wähler einer anderen Partei ansprechen. Es zählt, wem man bei dem Thema mehr zutraut, wer glaubwürdiger ist und wie fest jemand gebunden ist
export function umwerben(S, id, qid, t, kraft, nur, r = Math.random) {
  const M = menschen(S), D = S.dyn, P = D.P, pi = S.parties.findIndex(p => p.id === id), qi = S.parties.findIndex(p => p.id === qid), p = S.parties[pi], q = S.parties[qi], ti = TK.indexOf(t), E = { gut: 0, mies: 0, gesehen: 0, sum: 0, stimmen: [], gruppe: {} }, qk = q ? q.komp[t] : 46, qp = q ? q.pos[t] : 3, vorn = (p.komp[t] - qk) / 55 + (p.glaub - (q ? q.glaub : 50)) / 75 + (q ? (55 - q.einig) / 130 : 0), md = abstand(S, ti, p.pos[t]) - abstand(S, ti, qp), LI = S.geist ? grenzen(S, p) : null, best = []; // ohne q: Menschen ohne feste Partei, die sich kaum für Politik interessieren
  for (let i = 0; i < N; i++) { if (D.bind[i] !== qi || !q && M[i].i > .62) continue; const m = M[i], o = i * P + pi, oq = i * P + qi, e = (.35 + .5 * m.i) * (nur ? 1 : .6 + r() * .8), naeher = (Math.abs(m.x[ti] - qp) - Math.abs(m.x[ti] - p.pos[t]) + md) * .55 * Math.min(1.8, m.s[ti]), lz = LI ? linie(LI, m, i) : 0, d0 = (.32 + vorn + naeher) * (q ? 1 - .72 * D.fest[i] : 1), d = lz > 1 ? Math.min(d0, -.2) : lz && d0 > 0 ? d0 * .3 : d0, x = 15 * e * d * kraft * (d > 0 ? stufeVon(S, p).wirk ?? 1 : 1); E.gesehen += e * m.n; if (d > .1) E.gut += e * m.n; else if (d < -.1) E.mies += e * m.n; E.sum += x * m.n; E.gruppe[m.g] = (E.gruppe[m.g] || 0) + x * m.n / GROUPS[m.g].w;
    if (!nur) { D.lang[o] = r1(clamp(D.lang[o] + ZAEH * x * .5, -100, 100)); D.kurz[o] = r1(clamp(D.kurz[o] + ZAEH * x * .6, -100, 100)); D.kennt[o] = r1(Math.min(99, D.kennt[o] + e * 8 * (1 - D.kennt[o] / 100))); if (d > 0 && q) { D.lang[oq] = r1(D.lang[oq] - x * .28); D.fest[i] = Math.round(Math.max(.02, D.fest[i] - .16 * d * kraft) * 100) / 100; } best.push([i, x, d > 0 ? 'wechsel' : lz > 1 ? 'nein_' + welche(LI, m, i) : 'bleibt']); } }
  const g = E.gesehen || 1; E.gutP = Math.round(100 * E.gut / g); E.miesP = Math.round(100 * E.mies / g); best.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); for (const x of [best[Math.floor(r() * Math.min(14, best.length))], best.find(x => x[2] !== 'wechsel')]) if (x) E.stimmen.push({ i: x[0], w: x[2], p: id, gut: x[1] > 0 }); return E;
}
// Wen würden die Leute gerade wählen? Damit lässt sich die Wanderung seit der letzten Wahl berechnen
export function lieblinge(S) { const M = menschen(S), D = S.dyn, P = D.P, att = vorbereiten(S), u = new Float64Array(P), L = new Array(N); for (let i = 0; i < N; i++) { nutzen(S, M[i], i, u, att); let b = 0; for (let p = 1; p < P; p++) if (u[p] > u[b]) b = p; L[i] = u[b] < S.leer - .35 ? -1 : b; } aufraeumen(S); return L; }
export function wanderung(S, id) { const A = S.dyn.alt; if (!A) return []; const M = menschen(S), L = lieblinge(S), pi = S.parties.findIndex(p => p.id === id), Z = {}; for (let i = 0; i < N; i++) { if (A[i] === L[i]) continue; const n = M[i].n * 60500; if (L[i] === pi) { const k = S.parties[A[i]]?.id || 'nicht'; Z[k] = (Z[k] || 0) + n; } else if (A[i] === pi) { const k = S.parties[L[i]]?.id || 'nicht'; Z[k] = (Z[k] || 0) - n; } } const p = S.parties[pi], T = (p.poll - p.pct) * 605 * .8; let g = 0, v = 0; for (const k in Z) Z[k] > 0 ? g += Z[k] : v -= Z[k]; if (!g && T > 0) { Z.nicht = (Z.nicht || 0) + T; g = T; } if (!v && T < 0) { Z.nicht = (Z.nicht || 0) + T; v = -T; } if (g && v) { const a = (T + Math.sqrt(T * T + 4 * g * v)) / (2 * g); for (const k in Z) Z[k] *= Z[k] > 0 ? a : 1 / a; } else if (g && T > 0) for (const k in Z) Z[k] *= T / g; else if (v && T < 0) for (const k in Z) Z[k] *= -T / v; // passt immer zur Umfrage
  return Object.entries(Z).map(([k, n]) => [k, Math.round(n / 10) * 10]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); } // in Tausend Menschen
export const offenAnteil = S => { const M = menschen(S), a = { l: 0, r: 0 }; for (const m of M) { const o = offen(S, m); if (o) a[o] += m.n; } return { l: r1(100 * a.l), r: r1(100 * a.r) }; };
// Wie viele Menschen (oder wie viele aus einer Gruppe) schließen eine Partei wegen einer roten Linie aus? In Prozent. nur2: nur wegen Extremismus
export function ausschluss(S, p, g, nur2) { const M = menschen(S), A = grenzen(S, p); let a = 0, w = 0; for (let i = 0; i < M.length; i++) { const m = M[i]; if (g && m.g !== g) continue; w += m.n; if (linie(A, m, i) > (nur2 ? 1 : 0)) a += m.n; } return Math.round(100 * a / (w || 1)); }
export const grenze = (S, p, i) => { const m = menschen(S)[i], A = grenzen(S, p), w = welche(A, m, i); return w ? { w, li: linie(A, m, i), ...sagtNein(m, w, i + S.woche, p) } : null; };
// Eine Woche vergeht: Eindrücke verblassen, Menschen reden miteinander, Bindungen wachsen oder lösen sich
export function alltag(S, r) {
  const M = menschen(S), D = S.dyn, P = D.P, att = vorbereiten(S), u = new Float64Array(P), ST = S.parties.map(p => { if (!p.human || p.bot) return null; const s = stufeVon(S, p), frei = Math.max(0, 2 - p.proj.length) / 2, k = s.halt ?? .6, l = s.lang ?? .985; return { k: k + (.9 - k) * frei, l: l + (.998 - l) * frei, f: 0 }; }); // Wer nichts plant, dessen Team hält die Stellung: Eindrücke verblassen dann langsamer
  for (let i = 0; i < N; i++) {
    const m = M[i], j = Math.floor(i / JE_LAND) * JE_LAND + Math.floor(r() * JE_LAND), mj = M[j], f = .05 * mj.i * (mj.g === m.g ? 1.5 : 1);
    for (let p = 0; p < P; p++) { const o = i * P + p, oj = j * P + p, bk = S.parties[p].grund || 12; if (ST[p]) { ST[p].f += D.kurz[o] * (1 - ST[p].k) * m.n; D.kurz[o] = r1(D.kurz[o] * ST[p].k); } else D.kurz[o] = r1(D.kurz[o] * .6); D.lang[o] = r1(D.lang[o] * (ST[p] ? ST[p].l : .985) + (D.lang[oj] - D.lang[o]) * f); D.kennt[o] = r1(D.kennt[o] + (D.kennt[o] > bk ? (bk - D.kennt[o]) * .012 : (bk - D.kennt[o]) * .03)); }
    if ((i + S.woche) % 4 === 0) { nutzen(S, m, i, u, att); let b = 0; for (let p = 1; p < P; p++) if (u[p] > u[b]) b = p; const alt = D.bind[i]; if (b === alt) D.fest[i] = r1(Math.min(.9, D.fest[i] + .02 * (1 - m.k)) * 100) / 100; else { D.fest[i] = Math.round((D.fest[i] - .035 - .03 * m.k) * 100) / 100; if (D.fest[i] <= .02) { D.bind[i] = b; D.fest[i] = .08; } } }
  }
  S.parties.forEach((p, i) => { if (ST[i] && Math.abs(ST[i].f) > .12) (p.bil ??= []).push({ k: 'verblasst', s: r1(-ST[i].f) }); }); aufraeumen(S);
}

// ---------- Stimmen aus dem Volk ----------
const SAGT = {
  einig: ['Bei „{t}“ sprechen die mir aus der Seele.', 'Genau das fehlt beim Thema {t}.', 'Endlich redet mal jemand vernünftig über {t}.', 'Das würde bei uns wirklich etwas ändern.'],
  zweifel: ['Klingt richtig. Aber kriegen die das auch hin?', 'Beim Thema {t} traue ich denen noch nicht viel zu.', 'Gute Idee, aber wer soll das machen?'],
  dagegen: ['Das ist bei „{t}“ genau der falsche Weg.', 'Damit können die mich nicht holen.', 'Das geht an meinem Alltag vorbei.', 'So nicht. Das bezahlen am Ende wir.'],
  bleibt: ['Ich bleibe bei meiner Partei.', 'So leicht kriegt ihr mich nicht.', 'Netter Versuch. Nein.'],
  ok: ['Klingt vernünftig.', 'Hat mir gefallen, was ich da gehört habe.', 'Warum nicht. Das schaue ich mir an.', 'Da ist etwas dran.'], mies: ['Überzeugt mich nicht.', 'Nichts für mich.', 'Damit kann ich wenig anfangen.'], anstand: ['So stelle ich mir anständige Politik vor.', 'Das war richtig so.', 'Gut gelöst.'],
  egal: ['Hab ich gesehen. Ist mir aber nicht so wichtig.', 'Es gibt gerade Dringenderes.'],
  nah: ['Man merkt, dass die mal zugehört haben.', 'Die reden wenigstens wie normale Leute.'],
  versprechen: ['Versprechen kann man viel.', 'Und das soll ich glauben?', 'Das haben schon ganz andere versprochen.'],
  laut: ['Geht das auch ohne Geschrei?', 'Mir ist das zu dick aufgetragen.'],
  recht: ['Mit der Kritik haben sie recht.', 'Gut, dass das mal jemand anspricht.'],
  fies: ['Persönliche Angriffe brauche ich nicht.', 'Statt zu schimpfen, sollen sie sagen, was sie selbst tun.', 'Das war unter der Gürtellinie.'],
  skandal: ['Für unsereins würde das Folgen haben.', 'Das Vertrauen ist erst mal weg.', 'Ich will wissen, was da wirklich war.'], heuchelei: ['Wasser predigen und Wein trinken.', 'Ausgerechnet die!'],
  treu: ['Fehler machen alle. Ich bleibe dabei.', 'Das wird doch wieder nur aufgeblasen.'], geste: ['Dass die sich hier blicken lassen, rechne ich ihnen an.', 'Zuhören ist schon mal ein Anfang.'],
  sorry: ['Wer einen Fehler zugibt, hat Respekt verdient.', 'Entschuldigung angenommen. Aber nur einmal.'], kalt: ['Dazu hätte ich mehr erwartet.', 'Die ducken sich weg.'], show: ['Die sind doch nur für die Kameras da.', 'Kaum ist Wahlkampf, stehen sie in Gummistiefeln da.'], wut: ['Endlich sagt es mal einer!', 'Genau so ist es, mir reicht es auch.', 'Das trifft genau, was ich fühle.'], hetze: ['Da wird nur Angst gemacht.', 'So spaltet man ein Land.', 'Davon bekomme ich Bauchschmerzen.'],
  hoff: ['Da bekommt man wieder Lust auf Politik.', 'Das macht mir Mut.'], extrem: ['Das geht zu weit. Finger weg von unserer Demokratie.', 'Mit denen will ich nichts mehr zu tun haben.'], wechsel: ['Eigentlich wähle ich die anderen. Aber ihr habt mich überzeugt.', 'Die alten sind mir zu müde geworden, ich probiere es mal mit euch.', 'Bei „{t}“ seid ihr einfach besser.'],
  streit: ['Die sollen erst mal bei sich aufräumen.', 'Wenn die sich selbst nicht einig sind …'],
};
export function stimme(S, s, t) { const m = wer(S, s.i), M = menschen(S)[s.i]; if (s.w === 'lob' || s.w.startsWith('nein_')) { const z = s.w === 'lob' ? MARK[M.mark] : sagtNein(M, s.w.slice(5), s.i + S.woche, S.parties.find(q => q.id === s.p)); return { name: m.name, al: m.al, um: z.um && !/^Der /.test(z.um) ? z.um : m.um, l: m.l, gut: s.gut, text: s.w === 'lob' ? z.lob[0] : z.text }; } const A = SAGT[s.w] || SAGT.egal; return { name: m.name, al: m.al, um: m.um, l: m.l, gut: s.gut, text: A[(s.i + S.woche) % A.length].replace('{t}', t ? TOPICS[t].name : 'Politik') }; }
export function gruppenbild(S, g, id) { // Was eine eigene Umfrage über eine Gruppe verrät
  const M = menschen(S), D = S.dyn, pi = S.parties.findIndex(p => p.id === id), p = S.parties[pi], T = TK.map(() => 0), X = TK.map(() => 0); let n = 0, kn = 0, mg = 0;
  for (let i = 0; i < N; i++) if (M[i].g === g) { const w = M[i].n; n += w; TK.forEach((_, t) => { T[t] += M[i].s[t] * w; X[t] += M[i].x[t] * w; }); kn += D.kennt[i * D.P + pi] * w; mg += D.lang[i * D.P + pi] * w; }
  const th = TK.map((t, k) => ({ t, w: r1(T[k] / n), x: r1(X[k] / n) })).sort((a, b) => b.w - a.w).slice(0, 4), kenn = Math.round(kn / n), nah = th.reduce((a, x) => a + Math.abs(x.x - p.pos[x.t]), 0) / 4, ko = th.reduce((a, x) => a + p.komp[x.t], 0) / 4;
  return { g, th, kennt: kenn, meinung: r1(mg / n), grund: kenn < 35 ? 'kennt' : nah > 1.35 ? 'fern' : ko < 46 ? 'komp' : p.glaub < 45 ? 'glaub' : 'gut' };
}
