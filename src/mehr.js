// Politivo – neu in 6.1: Regierung spalten, was ein Land gerade bewegt, Vorhaben mit Wiederholung und neue Vorhaben.
// Alles gilt für jede Partei gleich.
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK } from './data.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { VORHABEN } from './vorhaben.js';
import { wirke, geste, umwerben, menschen, vorwurf } from './volk.js';
import { clamp, party, isGov, rel, addRel, meld, post, rnd, H, austritt, kredit, starte, darf, kosten, plaetze, sichtbar, probe } from './engine.js';
import { vertr, schieb } from './welt.js';
import { m7Sicht, m7Darf, m7Botschaft, m7Schaetz, m7Umsetzen, fk } from './macht.js';

const r1 = x => Math.round(x * 10) / 10, zahl = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
export const mensch = p => !!p.human && !p.bot;

// ---------- Was ein Land gerade bewegt ----------
export const landThema = (S, l) => { const n = zahl(S.id + l); return TK[zahl(S.id + l + Math.floor((S.woche + n % 9) / 9)) % TK.length]; }; // wechselt alle neun Wochen, für alle gleich
export const ortBonus = (S, l, t) => l && l !== '*' && t && landThema(S, l) === t ? 1.3 : 1;

// ---------- Stimmung in der Koalition ----------
// Wie gern ein Partner noch mitregiert, 0 bis 100. Unter 20 ist nach zwei Wochen Schluss
export const launeStart = (S, a, k) => clamp(Math.round(64 + rel(S, a.id, k.id) * .12), 48, 82);
export function koalWoche(S) {
  const g = S.gov; if (!g || S.regime || S.neuwahl || !g.partner.length) return; const k = party(S, g.kanzler), L = g.laune ??= {};
  for (const id of [...g.partner]) { const p = party(S, id); L[id] ??= launeStart(S, p, k); const ziel = clamp(64 + rel(S, id, k.id) * .14 - S.druck * .18 + clamp((p.poll - p.pct) * 1.3, -9, 7) - (k.glaub < 40 ? (40 - k.glaub) * .5 : 0) + (fk(k, 'verh') >= 3 || fk(p, 'verh') >= 3 ? 9 : 0), 30, 88); L[id] = r1(clamp(L[id] + (ziel - L[id]) * .07 + (rnd(S) - .5) * 2));
    if (mensch(p)) continue; if (L[id] < 20) { (g.knick ??= {})[id] = (g.knick[id] || 0) + 1; if (g.knick[id] >= 2 && S.restW > 4) { delete L[id]; delete g.knick[id]; meld(S, 'bruch', `Es reicht: ${p.short} hat genug von der Koalition mit ${k.short}`, id, { q: k.id }); austritt(S, id); } } else if (g.knick?.[id]) g.knick[id] = 0; }
}
export function launeRunter(S, id, d) { const g = S.gov; if (!g || !g.partner.includes(id)) return 0; const L = g.laune ??= {}; L[id] ??= launeStart(S, party(S, id), party(S, g.kanzler)); L[id] = r1(clamp(L[id] - d)); return L[id]; }
export const launeVon = (S, id) => S.gov?.laune?.[id] ?? (S.gov?.partner.includes(id) ? launeStart(S, party(S, id), party(S, S.gov.kanzler)) : null);
export const launeText = v => v < 20 ? 'Kurz vor dem Bruch' : v < 38 ? 'Sehr angespannt' : v < 56 ? 'Es knirscht' : 'Hält zusammen';
export const streitpunkt = (S, id, t) => S.gov ? Math.abs(party(S, id).pos[t] - party(S, S.gov.kanzler).pos[t]) : 0; // 0: einig, 4: Welten auseinander
export const streitThema = (S, id) => [...TK].sort((a, b) => streitpunkt(S, id, b) * (party(S, id).focus.includes(b) ? 1.3 : 1) - streitpunkt(S, id, a) * (party(S, id).focus.includes(a) ? 1.3 : 1))[0];
const keilKraft = (S, p, id, t) => { const d = streitpunkt(S, id, t), q = party(S, id); return d < .5 ? -2 : (4 + 6 * d) * (q.focus.includes(t) ? 1.25 : 1) * clamp(.72 + (p.komp[t] - 48) / 90 + (p.glaub - 50) / 160 + S.druck / 260, .5, 1.45); };
// Wer den Kanzler bei einem Thema angreift, bei dem die Partner anders denken, trifft auch die Koalition
export function risse(S, p, t, k = 1) { const g = S.gov; if (!g || !t || isGov(S, p.id)) return; for (const id of g.partner) { const d = streitpunkt(S, id, t); if (d >= 2) launeRunter(S, id, d * .9 * k); } }

// ---------- Wiederholen ----------
export const DAUERK = ['presse', 'talk', 'podcast', 'rede', 'stand', 'tuer', 'social', 'anzeige', 'zielwerb', 'spenden', 'frage', 'sprech', 'klausur', 'anfrage'];
export function dauerWoche(S, p) {
  if (!p.dauer?.length || !mensch(p)) return; for (const d of [...p.dauer]) { if (p.proj.length >= plaetze(p)) return; if (p.proj.some(v => v.x.imm === d.id)) continue; const x = { ...d.x }, V = VORHABEN[d.k];
    if (d.k === 'rede') { x.saat = (x.saat || 0) + 1; const L = [...LK].sort((a, b) => wert(b) - wert(a)); x.l = L[0]; if (d.k === 'rede' && x.frei) x.t = landThema(S, x.l); } if (d.k === 'klausur' && p.kraft > 45) continue;
    if ((V.kraft || 0) > p.kraft - 12 || kosten(S, p, d.k, x) > p.money + kredit(S, p) * .6 || darf(S, p, d.k, x)) continue; if (starte(S, p.id, d.k, { ...x, imm: d.id })) { d.x = x; d.n = (d.n || 0) + 1; } }
  function wert(l) { const s = S.states[l], war = (p.rwar || {})[l]; return LAENDER[l].ew * (s.lt <= 5 ? 1.8 : 1) * (war != null && S.woche - war < 9 ? .25 : 1); }
}
export function dauerSetzen(S, pid, m) { const p = party(S, pid); if (!p) return; p.dauer ??= []; if (m.weg) { p.dauer = p.dauer.filter(d => d.id !== m.weg); return; } const v = p.proj.find(v => v.id === m.id); if (!v || !DAUERK.includes(v.k) || v.x.imm || p.dauer.length >= 6) return; const id = 'a' + S.woche + '_' + Math.floor(rnd(S) * 1e6), { imm, ...x } = v.x; p.dauer.push({ id, k: v.k, x, n: 1 }); v.x.imm = id; }

// ---------- Neue Vorhaben ----------
export function mehrSicht(S, p, k) {
  if (VORHABEN[k].m7) return m7Sicht(S, p, k);
  switch (k) { case 'keil': return !!S.gov && !S.regime && !S.neuwahl && !isGov(S, p.id) && S.gov.partner.length > 0; case 'darlehen': return p.money < 150 && !p.rate; case 'sparen': return p.money < 0; case 'entschuld': return p.glaub < 47 || p.poll < p.pct - 1.5; case 'schatten': return !isGov(S, p.id) && !S.regime && S.restW <= 26; case 'hundert': return !S.regime && S.restW <= 12; case 'buergerrat': return !S.regime; } return null;
}
export function mehrDarf(S, p, k, x) { if (VORHABEN[k].m7) return m7Darf(S, p, k, x); if (k === 'keil' && x.q && !S.gov?.partner.includes(x.q)) return 'Regiert gerade nicht mit'; return null; }
export function mehrBotschaft(S, p, k, x, B, dig, m) {
  if (VORHABEN[k].m7) return m7Botschaft(S, p, k, x, B, m);
  switch (k) { case 'brief': return [B({ kanal: null, g: x.g, reich: .4, art: { naehe: .5, fakten: .6 }, halt: .5 }, 1.5)]; case 'frage': return [B({ kanal: 'so', reich: .3 * Math.min(1.5, dig), art: { naehe: .9, fakten: .5 }, halt: .35 }, 1.3)];
    case 'hundert': return p.focus.map(t => B({ kanal: 'tv', t, reich: .42 * m + .1, art: { fakten: 1, versprechen: .3 }, halt: .35 }, .95)); case 'tour': return nachbarn(x.l).map((l, i) => B({ l, kanal: null, reich: i ? .4 : .62, art: { naehe: .8, fakten: .3 }, halt: .5 }, i ? 1.1 : 1.6)); } return null;
}
const nachbarn = l => { const a = LAENDER[l]; return [l, ...LK.filter(b => b !== l).sort((b, c) => Math.hypot(LAENDER[b].x - a.x, LAENDER[b].y - a.y) - Math.hypot(LAENDER[c].x - a.x, LAENDER[c].y - a.y)).slice(0, 2)]; };
export function mehrSchaetz(S, p, k, x) {
  if (VORHABEN[k].m7) return m7Schaetz(S, p, k, x);
  const q = x.q && party(S, x.q);
  switch (k) {
    case 'keil': { if (!q || !x.t || !S.gov) return null; const d = streitpunkt(S, q.id, x.t), n = party(S, S.gov.kanzler); return ['brandmauer', d < 1 ? `Bei ${TOPICS[x.t].name} sind sich ${q.short} und ${n.short} einig. Das verpufft` : d < 2 ? 'Kleine Unterschiede. Das tut kaum weh' : d < 3.5 ? `Hier denken ${q.short} und ${n.short} verschieden. Das sitzt` : `Hier trennen ${q.short} und ${n.short} Welten. Das tut richtig weh`, d < 1 ? -1 : d < 2 ? 0 : 1]; }
    case 'mithelf': return x.g ? ['herz', `Kommt gut an bei: ${GROUPS[x.g].name}`, 1] : null; case 'schule': return ['volk', 'Junge Leute hören euch zu', 1]; case 'fest': return ['herz', 'Neue Mitglieder, gute Laune und etwas Geld', 1]; case 'experten': return x.t ? ['schulung', `Bei ${TOPICS[x.t].name} traut man euch danach mehr zu`, 1] : null; case 'entscheid': return ['wahl', 'Schweißt die Partei zusammen', 1];
    case 'darlehen': return ['money', '260 T€ sofort, danach 26 Wochen lang 12 T€ pro Woche zurück', 0]; case 'sparen': return ['money', `Bringt etwa ${Math.round(55 + p.members * .003)} T€, kostet aber gute Laune`, 0]; case 'entschuld': return ['glaub', p.glaub < 47 ? 'Der Zeitpunkt passt. Viele geben euch noch eine Chance' : 'Zeigt, dass ihr verstanden habt', 1];
    case 'buergerrat': return ['volk', 'Stärkt das Vertrauen und zeigt, was die Menschen wollen', 1]; case 'schatten': return ['staat', 'Zeigt, dass ihr regieren könnt', 1];
    case 'faktencheck': { if (!q || !x.t) return null; const d = p.komp[x.t] - q.komp[x.t]; return ['belege', d > 8 ? `Bei ${TOPICS[x.t].name} seid ihr klar besser. Das wird unangenehm für ${q.short}` : d > -6 ? 'Ihr seid etwa gleich gut. Kann klappen' : `${q.short} kennt sich hier besser aus. Das geht nach hinten los`, d > 8 ? 1 : d > -6 ? 0 : -1]; }
  } return null;
}
export function mehrUmsetzen(S, p, V, { sag, fertig, thema, h }) { // letzte Woche eines Vorhabens
  if (VORHABEN[V.k].m7) return m7Umsetzen(S, p, V, { sag, fertig, thema, h });
  const { k, x } = V, r = h.r, q = x.q && party(S, x.q), g = (w, o) => geste(S, p.id, w, { r, ...o }), nm = VORHABEN[k].name;
  switch (k) {
    case 'keil': { if (!S.gov || !S.gov.partner.includes(q.id)) { fertig(nm, null, { text: 'Hat sich erledigt.' }); return true; } const n = party(S, S.gov.kanzler), d = keilKraft(S, p, q.id, x.t), v = launeRunter(S, q.id, d); addRel(S, q.id, n.id, -d * .5); addRel(S, p.id, n.id, -5); thema(x.t, 2.5); h.druck(Math.max(0, d * .22)); if (d > 6) meld(S, 'kritik', `Streit in der Regierung: ${q.short} und ${n.short} sind sich bei ${TOPICS[x.t].name} uneinig`, p.id, { q: q.id }); const E = d > 6 ? wirke(S, { p: p.id, t: x.t, kanal: 'tv', reich: .25, art: { fakten: .6, angriff: .3 }, q: n.id }, false, r) : g(-1.5, { w: 'show' }); fertig(d > 6 ? 'Der Keil sitzt' : 'Verpufft', E, { text: d > 6 ? `${q.short}: ${launeText(v)}` : `${q.short} und ${n.short} lachen darüber.` }); return true; }
    case 'frage': { const E = sag(); h.komp(p, x.t, 1.2); const gl = rnd(S); if (gl < .22) { g(5, { w: 'nah' }); fertig('Fragestunde im Netz', E, { text: 'Eine eurer Antworten geht gerade überall herum.' }); } else fertig(nm, E, { text: gl > .9 ? 'Ein paar Störer waren auch da, sonst lief es gut.' : 'Viele haben zum ersten Mal mit euch geredet.' }); return true; }
    case 'mithelf': { const E = g(11, { g: x.g, halt: .4, reich: .75, w: 'nah' }); g(1.2); fertig(nm, E, { text: `Vor allem ${GROUPS[x.g].name} rechnen euch das an.` }); return true; }
    case 'tour': { const E = sag(); h.komp(p, x.t, 2.5); for (const l of nachbarn(x.l)) { const M = S.states[l].mob; M[p.id] = Math.round(clamp((M[p.id] || 0) + .1, 0, 1) * 100) / 100; } fertig(nm, E, { text: `Drei Länder, ${22 + Math.floor(rnd(S) * 14)} Orte: ${nachbarn(x.l).map(l => LAENDER[l].name).join(', ')}` }); return true; }
    case 'schule': { const E = g(8, { g: 'jung', halt: .45, reich: .8, w: 'nah' }); vertr(S, .7); fertig(nm, E, { text: 'Gute Fragen, volle Aula und ein paar neue Gesichter bei euch.' }); return true; }
    case 'brief': { const E = sag(); h.komp(p, x.t, 1.5); fertig(nm, E, { text: 'Der Brief liegt heute in Millionen Briefkästen.' }); return true; }
    case 'fest': { const n = Math.round((160 + p.members * .012) * (.8 + rnd(S) * .4)); p.members += n; p.money = r1(p.money + 22); h.einig(p, 4.5); fertig(nm, g(6, { l: x.l, w: 'nah' }), { text: `${n.toLocaleString('de-DE')} neue Mitglieder in ${LAENDER[x.l].name}, und 22 T€ sind auch übrig.` }); return true; }
    case 'experten': h.komp(p, x.t, 7.5); h.glaub(p, 1.5); fertig(nm, null, { text: `Bei ${TOPICS[x.t].name} arbeiten jetzt Leute aus der Praxis mit.` }); return true;
    case 'entscheid': { h.einig(p, 11); p.members = Math.round(p.members * 1.02); thema(x.t, 2.5); h.komp(p, x.t, 2.5); fertig(nm, g(2.5, { w: 'recht' }), { text: `${58 + Math.floor(rnd(S) * 24)} % haben mitgemacht. Danach ziehen alle mit.` }); return true; }
    case 'darlehen': p.money = r1(p.money + 260); p.rate = { bis: S.woche + 26, r: 12 }; fertig(nm, null, { text: '260 T€ sind auf dem Konto.' }); return true;
    case 'sparen': { const m = Math.round(55 + p.members * .003); p.money = r1(p.money + m); h.einig(p, -4); fertig(nm, null, { text: `${m} T€ gespart. Begeistert ist niemand.` }); return true; }
    case 'entschuld': h.glaub(p, p.glaub < 47 ? 6.5 : 3); fertig(nm, g(p.glaub < 47 ? 6 : 4, { w: 'sorry' }), { text: 'Selten sagt jemand in der Politik so klar: Das war falsch.' }); return true;
    case 'buergerrat': { const i = TK.indexOf(x.t), M = menschen(S), w = M.reduce((a, m) => a + m.x[i] * m.n, 0) / M.reduce((a, m) => a + m.n, 0), l = clamp(Math.round(w), 1, 5); vertr(S, 2.6); h.komp(p, x.t, 3); schieb(S, x.t, p.pos[x.t], .8); fertig(nm, g(5, { w: 'recht' }), { text: `160 ausgeloste Menschen wollen am ehesten: ${TOPICS[x.t].scale[l - 1]}` }); return true; }
    case 'schatten': for (const t of p.focus) h.komp(p, t, 3.5); h.glaub(p, 1); meld(S, 'staat', `${p.short} stellt ein eigenes Kabinett vor`, p.id); fertig(nm, g(4.5, { w: 'recht' }), { text: 'Jetzt weiß jeder, wer bei euch welches Ministerium führen würde.' }); return true;
    case 'hundert': { const E = sag(); for (const t of p.focus) h.komp(p, t, 1.5); fertig(nm, E, { text: 'Drei Themen, hundert Tage, ein klarer Plan.' }); return true; }
    case 'faktencheck': { const d = p.komp[x.t] - q.komp[x.t] + (rnd(S) - .5) * 14, gut = d > -2; addRel(S, p.id, q.id, -4); if (gut) { h.komp(q, x.t, -3.5); h.komp(p, x.t, 2); const E = wirke(S, { p: p.id, t: x.t, kanal: 'tv', reich: .34, art: { fakten: 1, angriff: .35 }, q: q.id }, false, r); if (S.gov?.kanzler === q.id) risse(S, p, x.t, 1); fertig(nm, E, { text: `Mehrere Aussagen von ${q.short} halten nicht stand.` }); post(S, q, `Faktencheck von ${p.short}`, 'belege', { text: `Es ging um ${TOPICS[x.t].name}.` }); } else { h.glaub(p, -2); fertig('Faktencheck geht daneben', g(-4, { w: 'zweifel' }), { text: `Zwei eurer eigenen Zahlen waren falsch. ${q.short} freut sich.` }); } return true; }
  } return false;
}

// ---------- Warum bewegt sich unsere Umfrage? ----------
export const merke = (p, k, s, x = {}) => { if (!mensch(p) || !Number.isFinite(s) || Math.abs(s) < .12) return; (p.bil ??= []).push({ w: 0, k, s: r1(s), ...x }); };
export function bilanzWoche(S, p) { // Alles, was die Umfrage bewegt hat, dazu, wer sonst gerade gewinnt
  if (!mensch(p)) return; const d = r1(p.poll - p.last), L = [...(p.bil || [])], g = isGov(S, p.id), zu = S.zufr ? Object.keys(GROUPS).reduce((a, k) => a + GROUPS[k].w / 1.1 * S.zufr[k], 0) : 50;
  if (g && zu < 45 && !S.regime) L.push({ k: 'lage', s: -r1((46 - zu) * .06) }); if (g && S.gov && S.woche - S.gov.seit > 16 && d < -.2) L.push({ k: 'amt', s: -.3 });
  const auf = S.parties.filter(q => q !== p && q.poll - q.last > .25).sort((a, b) => (b.poll - b.last) - (a.poll - a.last))[0]; if (d < -.25 && auf) { const f = [...S.feed].reverse().find(f => f.p === auf.id && S.woche - f.w < 3); L.push({ k: 'andere', s: -r1(Math.min(1.5, (auf.poll - auf.last) * .6)), von: auf.id, d: r1(auf.poll - auf.last), n: f?.text || null }); }
  p.bilanz = { w: S.woche, d, L: L.sort((a, b) => Math.abs(b.s) - Math.abs(a.s)).slice(0, 6) }; p.bil = [];
}

// ---------- Vorschläge vom eigenen Team: was sich gerade wirklich lohnt, durchgerechnet und mit Grund ----------
export function tipps(S, p) {
  const R = [], T = [...TK].sort((a, b) => S.themen[b] * (p.komp[b] - 20) - S.themen[a] * (p.komp[a] - 20)).slice(0, 3), rahmen = p.money + kredit(S, p) * (S.restW < 8 ? .7 : .3), nahW = S.restW, name = t => TOPICS[t].name;
  const add = (k, x, g, fest, gew = 1) => { if (!sichtbar(S, p, k) || darf(S, { ...p, proj: [] }, k, x)) return; if (['social', 'anzeige', 'zielwerb'].includes(k) && p.proj.some(v => v.k === k && (v.x.t === x.t || v.x.q === x.q))) return; const c = kosten(S, p, k, x), w = VORHABEN[k].w || 1; if (c > rahmen) return; const e = fest == null ? probe(S, p.id, k, x) : null, v = fest ?? (e?.sum || 0) * gew / Math.sqrt(w) / Math.pow((c + 30) / 40, .35); if (v > .25) R.push({ k, x, g, v: r1(v), s: e?.sterne }); };
  if (p.kraft < 30) add('klausur', {}, 'Eure Spitze ist erschöpft', 9); if (p.einig < 42) add('klausur', {}, 'In der Partei kracht es', 7);
  if (p.money < 60) add('gross', { n: 2 }, 'Die Kasse ist fast leer', 8); if (p.money < 260) add('spenden', {}, 'Bringt Geld, ohne Ärger', 3.2); if (p.money < -120) add('darlehen', {}, 'Holt euch Luft zum Handeln', nahW < 12 ? 5 : 2);
  const L = [...LK].sort((a, b) => lw(b) - lw(a)).slice(0, 3), sat = S.woche % 97;
  for (const l of L) { const lt = landThema(S, l), s = S.states[l]; for (const t of new Set([T[0], lt])) add('rede', { l, t, ort: 'platz', stil: 'nah', saat: sat }, s.lt <= 5 ? `In ${LAENDER[l].name} wird in ${s.lt} ${s.lt === 1 ? 'Woche' : 'Wochen'} gewählt` : t === lt ? `In ${LAENDER[l].name} reden alle über ${name(t)}` : `${LAENDER[l].name}: viele Menschen, euer bestes Thema`, null, s.lt <= 5 ? 1.3 : 1); }
  for (const t of T.slice(0, 2)) { const g = t === [...TK].sort((a, b) => S.themen[b] - S.themen[a])[0] ? `Das Land redet gerade über ${name(t)}` : `Bei ${name(t)} traut man euch viel zu`; add('presse', { t, ton: 'sach' }, g); add('talk', { t, ton: 'nah' }, g); add('podcast', { t }, g); add('frage', { t }, 'Kostet fast nichts'); if (p.money > 150) { add('social', { t, n: p.money > 1200 ? 1 : 0, ton: 'nah' }, g); add('brief', { t }, 'Erreicht vor allem Ältere'); } }
  if (nahW < 10 && nahW > 3 && !p.spot) add('spot', { t: T[0], ton: 'nah' }, 'Muss bis drei Wochen vor der Wahl fertig sein', nahW < 8 ? 6 : 3.4); if (nahW <= 7) add('plakate', { l: '*', t: T[0], n: p.money > 1500 ? 1 : 0 }, 'Jetzt hängen alle Plakate', 2.2); if (nahW <= 6 && nahW > 3 && !(p.prep > S.woche)) add('training', {}, 'Das TV-Duell kommt bald', 2.4); if (nahW <= 6) add('hundert', {}, 'Kurz vor der Wahl zählt ein klarer Plan', 3.4);
  const Q = S.parties.filter(q => q !== p && !((S.pakte?.[p.id < q.id ? p.id + '|' + q.id : q.id + '|' + p.id] ?? -1) >= S.woche) && p.wunsch !== q.id && !(isGov(S, p.id) && isGov(S, q.id))); for (const q of [...Q].sort((a, b) => b.poll * (75 - b.einig) - a.poll * (75 - a.einig)).slice(0, 2)) { const t = [...TK].sort((a, b) => (p.komp[b] - q.komp[b]) - (p.komp[a] - q.komp[a]))[0]; if (p.money > 60) add('zielwerb', { q: q.id, t, n: p.money > 900 ? 1 : 0 }, `Bei ${name(t)} seid ihr stärker als ${q.short}`, null, .8); if (p.komp[t] - q.komp[t] > 14) add('faktencheck', { q: q.id, t }, `Bei ${name(t)} macht euch ${q.short} nichts vor`, 1.7); }
  if (S.gov && !isGov(S, p.id) && !S.neuwahl && nahW > 9) { const K = S.gov.partner.map(id => { const t = streitThema(S, id); return { id, t, d: streitpunkt(S, id, t), v: launeVon(S, id) }; }).filter(z => z.d >= 2).sort((a, b) => b.d * 12 - b.v - a.d * 12 + a.v)[0]; if (K) add('keil', { q: K.id, t: K.t }, `${party(S, K.id).short} und ${party(S, S.gov.kanzler).short} sind bei ${name(K.t)} weit auseinander`, 1.6 + K.d * .5 + (K.v < 45 ? 1.5 : 0)); }
  if (p.glaub < 44) add('entschuld', {}, 'Viele glauben euch gerade nicht', 4); if (p.komp[p.focus[0]] < 52) add('experten', { t: p.focus[0] }, `Bei ${name(p.focus[0])} traut man euch wenig zu`, 2);
  const seen = {}, O = R.sort((a, b) => b.v - a.v).filter(z => { const n = (seen[z.k] = (seen[z.k] || 0) + 1); return n < 2; }); return O.slice(0, 5);
  function lw(l) { const s = S.states[l], war = (p.rwar || {})[l]; return LAENDER[l].ew * (s.lt <= 5 ? 2.2 : 1) * (war != null && S.woche - war < 9 ? .2 : 1); }
}
