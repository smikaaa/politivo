// Politivo – echte Ausgangslage und Landesregierungen.
// Zahlen: Bundeswahlleiterin, endgültiges Ergebnis der Bundestagswahl vom 23. Februar 2025. Landesregierungen: Stand Dezember 2026.
// Die Größe einer Partei am Anfang ist echt. Wie stark ihre Vorhaben wirken, ist trotzdem für alle gleich, und beim Einfluss zählt, was ihr aus eurer Lage macht.
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { clamp, party, affinity, rel, rnd, meld, post, addRel, sainteLague, ereignis } from './engine.js';
import { mpNeu } from './staat.js';

const r1 = x => Math.round(x * 10) / 10;
export const BTW25 = { union: 28.5, afd: 20.8, spd: 16.4, gruene: 11.6, linke: 8.8, bsw: 4.98, fdp: 4.3, fw: 1.5, tier: 1, volt: .7 };
export const EIGEN = 2; // eine neu gegründete Partei
// Zweitstimmen je Land in Prozent der Wahlberechtigten (Reihenfolge wie in SP)
const SP = ['sh', 'mv', 'hh', 'ni', 'hb', 'bb', 'st', 'be', 'nw', 'sn', 'he', 'th', 'rp', 'by', 'bw', 'sl'];
const Z = {
  spd: [13.5, 15.6, 9.8, 18.3, 19.1, 17.9, 12, 8.4, 12.1, 16.4, 6.8, 15.1, 7, 15.3, 9.7, 11.7, 17.9], union: [23.4, 22.9, 14.1, 16.7, 23.3, 15.9, 14.7, 14.8, 14.6, 24.6, 15.9, 23.8, 14.9, 25.2, 31.3, 26.2, 21.9],
  gruene: [9.5, 12.4, 4.2, 15.5, 9.5, 12, 5.3, 3.4, 13.4, 10.1, 5.2, 10.4, 3.4, 8.5, 10.1, 11.3, 5.9], fdp: [3.6, 3.9, 2.5, 3.6, 3.4, 2.7, 2.6, 2.4, 3, 3.6, 2.6, 4.2, 2.3, 3.8, 3.5, 4.7, 3.5],
  afd: [17.1, 13.5, 27.6, 8.7, 14.8, 11.7, 26.3, 28.6, 12.2, 13.7, 30.1, 14.7, 30.9, 16.5, 16, 16.4, 17.6], linke: [7.2, 6.5, 9.5, 11.6, 6.7, 11.4, 8.7, 8.3, 15.9, 6.8, 9.1, 7.2, 12.1, 5.4, 4.8, 5.6, 6],
  fw: [1.3, .6, .8, .3, .6, .4, 1.2, 1.1, .3, .4, 1.3, 1.1, 1.2, 1.7, 3.6, 1.1, 1.2], tier: [.8, .8, 1.2, .7, 1, .8, .8, .8, 1.2, 1, .9, 1, .8, 1, .7, .7, 1.7],
  volt: [.6, .7, .5, 1.2, .5, .9, .6, .5, .7, .5, .5, .7, .4, .6, .5, .6, .5], bsw: [4.1, 2.9, 8.3, 3.2, 3.1, 3.4, 8.7, 8.7, 5.3, 3.4, 7.3, 3.7, 7.5, 3.5, 2.6, 3.4, 5],
};
export const staerke = (key, l) => Z[key] ? Z[key][SP.indexOf(l) + 1] / Z[key][0] : 1; // 1: so stark wie im Bundesschnitt
// Wer regiert wo: zuerst die Partei an der Spitze
export const REGIERT = { bw: ['gruene', 'union'], by: ['union', 'fw'], be: ['union', 'spd'], bb: ['spd', 'union'], hb: ['spd', 'gruene', 'linke'], hh: ['spd', 'gruene'], he: ['union', 'spd'], mv: ['spd', 'linke', 'gruene'], ni: ['spd', 'gruene'], nw: ['union', 'gruene'], rp: ['union', 'spd'], sl: ['spd'], sn: ['union', 'spd'], st: ['afd'], sh: ['union', 'gruene'], th: ['union', 'spd'] };
const OHNE = new Set(['sn', 'st', 'th']); // regieren ohne eigene Mehrheit
export const FOLGE = ['sl', 'sh', 'nw', 'hb', 'ni', 'he', 'by', 'sn', 'th', 'bb', 'hh', 'bw', 'rp', 'st', 'mv', 'be']; // in dieser Reihenfolge wird in echt gewählt

// ---------- Wer regiert ein Land? ----------
// Im Landtag sitzt nur, wer fünf Prozent hat. Regieren kann, wer mehr als die Hälfte der Sitze zusammenbekommt. Umfragen ändern daran nichts.
export const sitzeAus = res => { const D = res.filter(x => x.v >= 5); return sainteLague(Object.fromEntries((D.length ? D : res.slice(0, 2)).map(x => [x.id, x.v])), 101); };
export const buendnis = st => [st.holder, ...(st.koal || [])];
export const mitLand = (S, id) => LK.filter(l => S.states[l].holder === id || S.states[l].koal?.includes(id));
export const hatMehrheit = st => !st.sitze || buendnis(st).reduce((a, id) => a + (st.sitze[id] || 0), 0) > 50;
export function buendnisse(S, sitze, { ohne = [], muss } = {}) { // alle Bündnisse mit Mehrheit, die besten zuerst
  const F = Object.keys(sitze).filter(id => sitze[id] && !ohne.includes(id)).sort((a, b) => sitze[b] - sitze[a]).slice(0, 7), top = Object.keys(sitze).sort((a, b) => sitze[b] - sitze[a])[0], L = [];
  for (let m = 1; m < 1 << F.length; m++) { const ids = F.filter((_, i) => m >> i & 1), s = ids.reduce((a, id) => a + sitze[id], 0); if (ids.length > 4 || s < 51 || muss && !ids.includes(muss) || ids.length > 1 && ids.some(id => s - sitze[id] >= 51)) continue;
    const k = party(S, ids[0]); let w = 0, min = 9; for (const id of ids.slice(1)) { const q = party(S, id), a = affinity(S, k, q) - ((k.aus || {})[id] || (q.aus || {})[k.id] ? 1.2 : 0); w += a; min = Math.min(min, a); for (const j of ids.slice(1)) if (j < id) min = Math.min(min, affinity(S, q, party(S, j)) + .35); } if (ids.length > 1) w /= ids.length - 1; else { w = 2; min = 2; }
    L.push({ ids, w: w - (ids.length - 1) * .13 + (ids.includes(top) ? .32 : 0) + (rnd(S) - .5) * .4, min }); } // Koalitionsverhandlungen gehen nicht immer gleich aus
  return L.sort((a, b) => b.w - a.w);
}
// Nach einer Landtagswahl oder einem Bruch: Wer findet zusammen? Findet niemand eine Mehrheit, regiert die stärkste Partei ohne
export function regieren(S, l, sitze, x = {}) {
  const st = S.states[l], A = buendnisse(S, sitze, x), L = A.filter(b => b.min > .02 && b.w > .05), Z = L[0] || (rnd(S) < .8 ? A.filter(b => b.min > -.6)[0] : null); if (Z) return { ids: Z.ids, min: false }; // wenn sonst nichts geht, raufen sich auch ungleiche Partner zusammen
  const R = Object.keys(sitze).filter(id => sitze[id] && !(x.ohne || []).includes(id)).sort((a, b) => sitze[b] - sitze[a]), k = R.find(id => id === st.holder && sitze[id] >= sitze[R[0]] * .7) || R[0], q = R.filter(id => id !== k && affinity(S, party(S, k), party(S, id)) > .3)[0]; return { ids: [k, q].filter(Boolean), min: true };
}
export function einsetzen(S, l, ids, min, name) { const st = S.states[l], neu = st.holder !== ids[0]; st.holder = ids[0]; st.koal = ids.slice(1); st.min = min ? 1 : 0; st.seit = S.woche; if (neu || !st.mp || name) st.mp = mpNeu(S, ids[0], l, name || null, rnd(S) - .4); return neu; }

export function laenderStart(S, echt, gleich) { // Regierungen am Anfang: in echt, sofern die Parteien mitspielen und keine davon künstlich klein startet
  for (const l of LK) {
    const st = S.states[l], id = k => S.parties.find(p => p.key === k)?.id, R = REGIERT[l].map(id), ok = R[0] && !gleich && (echt || !REGIERT[l].some(k => S.parties.some(p => p.key === k && p.human)));
    const res = S.parties.map(p => ({ id: p.id, v: st.sup[p.id] })).sort((a, b) => b.v - a.v); st.sitze = sitzeAus(res); st.kand = {}; const x = ok ? { ids: R.filter(Boolean), min: OHNE.has(l) } : regieren(S, l, st.sitze); einsetzen(S, l, x.ids, x.min); st.mp.pop = Math.round(clamp(47 + rnd(S) * 14, 30, 70)); st.fest = 1;
    if (ok) { const s = x.ids.reduce((a, id) => a + (st.sitze[id] || 0), 0); if (!x.min && s < 51) { const f = 53 * (101 - s) / (48 * Math.max(1, s)), W = Object.fromEntries(res.map(y => [y.id, (st.sitze[y.id] || 0)])); for (const id of x.ids) W[id] = Math.max(6, W[id]) * f; st.sitze = sainteLague(W, 101); } } // der Landtag wurde früher gewählt, als die Umfragen noch anders waren
  }
}

// ---------- Was zwischen den Wahlen passiert ----------
export function landWoche(S) { // Koalitionen können zerbrechen, das ist aber selten. Schlechte Umfragen allein reichen nie
  if (S.regime) return; for (const l of LK) { const st = S.states[l]; if (!st.mp || st.lt < 7 || S.woche - (st.seit || 0) < 10) continue; const K = st.koal || [], k = party(S, st.holder); if (!k) continue;
    const streit = K.map(id => [id, rel(S, k.id, id)]).sort((a, b) => a[1] - b[1])[0], risk = (streit && streit[1] < -35 ? .035 : 0) + (st.min ? .006 : 0) + (st.mp.pop < 24 ? .02 : 0); if (rnd(S) > risk) continue;
    if (streit && streit[1] < -35) { bruch(S, l, streit[0]); } else if (st.mp.pop < 24) { const alt = st.mp.name; st.mp = mpNeu(S, st.holder, l, null, .2); st.mp.pop = 46; meld(S, 'mp', `${LAND(l)}: ${alt} tritt zurück, ${st.mp.name} übernimmt`, k.id, { l }); } else { st.lt = Math.min(st.lt, 6); meld(S, 'lt', `${LAND(l)}: Die Regierung findet keine Mehrheit mehr. In sechs Wochen wird gewählt`, k.id, { l }); }
  }
}
const LAND = l => LAENDER[l].name;
export function bruch(S, l, weg) { // Eine Partei verlässt die Landesregierung. Erst wird neu verhandelt, sonst gewählt
  const st = S.states[l], k = party(S, st.holder), q = party(S, weg); if (!q) return; addRel(S, k.id, q.id, -12); meld(S, 'bruch', `Koalition in ${LAND(l)} zerbrochen: ${q.short} geht`, q.id, { l, q: k.id }); const L = buendnisse(S, st.sitze || {}, { ohne: weg === st.holder ? [] : [weg] }).filter(b => b.min > .12 && b.w > .2 && b.ids.includes(weg === st.holder ? '' : st.holder) && !b.ids.some(id => mensch(party(S, id)) && !buendnis(st).includes(id)));
  if (L[0]) { einsetzen(S, l, [st.holder, ...L[0].ids.filter(id => id !== st.holder)], false); meld(S, 'lt', `${LAND(l)}: ${L[0].ids.map(id => party(S, id).short).join(' und ')} regieren jetzt zusammen`, st.holder, { l }); } else { st.koal = st.koal.filter(id => id !== weg); st.min = 1; st.lt = Math.min(st.lt, 7); meld(S, 'lt', `${LAND(l)}: Neuwahl in sieben Wochen`, k.id, { l }); }
}
const mensch = p => p && p.human && !p.bot;
export function ohnePartei(S, pid) { // Eine Partei fällt weg, zum Beispiel nach einem Verbot
  for (const l of LK) { const st = S.states[l]; if (st.sitze) delete st.sitze[pid]; if (st.holder === pid) { const s = st.sitze && Object.keys(st.sitze).length ? st.sitze : sitzeAus(S.parties.filter(q => q.id !== pid).map(q => ({ id: q.id, v: st.sup[q.id] })).sort((a, b) => b.v - a.v)), g = Object.values(s).reduce((a, b) => a + b, 0) || 1; st.sitze = sainteLague(s, 101); const x = regieren(S, l, st.sitze, { ohne: [pid] }); einsetzen(S, l, x.ids, x.min); st.lt = Math.min(st.lt, 10); } else if (st.koal?.includes(pid)) { st.koal = st.koal.filter(x => x !== pid); st.min = hatMehrheit(st) ? 0 : 1; } }
}
// Bundesrat: Ein Land stimmt nur mit Ja, wenn sich die Regierung dort einig ist. Sonst enthält es sich, und das zählt wie Nein
export const brJa = (S, ja) => LK.reduce((a, l) => a + (buendnis(S.states[l]).every(id => ja(id)) ? LAENDER[l].br : 0), 0);
export const brStimmen = (S, id) => mitLand(S, id).reduce((a, l) => a + LAENDER[l].br, 0); // Länder, in denen diese Partei mitentscheidet
