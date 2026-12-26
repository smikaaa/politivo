// Politivo – Landesregierungen, Verfassungsschutz, große Pläne und Systemwechsel. Für jede Partei gelten dieselben Regeln: Alle fangen bei null an,
// alle Pläne stehen allen offen, haben gleich viele Schritte und kosten gleich viel. Wie echte Parteien eingestuft sind, kommt absichtlich nicht vor.
import { TOPICS, TOPIC_KEYS as TK, LAWS, IND_KEYS as IK, SITZE, STUFEN } from './data.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { geste, vorwurf, polar, menschen } from './volk.js';
import { hakt } from './ereignisse.js';
import { clamp, party, isGov, rel, zufrieden, H, meld, post, addRel, ereignis, neuwahl, setGov, autoMin, rnd, affinity, sainteLague, govIds, addPlan, MEHRHEIT } from './engine.js';
import { brJa, ohnePartei } from './laender.js';
import { fk, vorber, IDEO, ideoStufe, ISTUFE, regimeNeu, naheIdeo } from './macht.js';

const r1 = x => Math.round(x * 10) / 10, hz = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };

// ---------- Kandidaturen und Ministerpräsidenten ----------
// Alle Namen sind erfunden.
const VOR = ['Marlene', 'Henning', 'Aylin', 'Torben', 'Cornelia', 'Falk', 'Janina', 'Ruben', 'Friederike', 'Arne', 'Selma', 'Volker', 'Miriam', 'Konrad', 'Yasmin', 'Ansgar', 'Dörte', 'Leander', 'Svenja', 'Gregor', 'Ilka', 'Malte', 'Rosalie', 'Bastian', 'Helga', 'Timur', 'Annegret', 'Jasper', 'Wiebke', 'Lorenz'];
const NACH = ['Brandhoff', 'Dierksen', 'Feldkamp', 'Hollmann', 'Kolberg', 'Lüdersen', 'Marquart', 'Nolden', 'Overbeck', 'Reimerts', 'Sandkühler', 'Terhorst', 'Ulmerich', 'Vossberg', 'Wendlandt', 'Zeidler', 'Baumgarth', 'Cramme', 'Eichhorst', 'Falkner', 'Grunewaldt', 'Hartwigsen', 'Isenbeck', 'Jahnsen', 'Kaltenbach', 'Mohnfeldt', 'Osterkamp', 'Petershagen', 'Rautenberg', 'Sievering', 'Tannhof'];
export const neuerName = x => { const z = hz(x); return VOR[z % VOR.length] + ' ' + NACH[(z >>> 9) % NACH.length]; };
export const KAND = {
  nah: { name: 'Volksnah', ico: 'herz', plus: .1, pop: 4, kosten: 18, desc: 'Kennt im Land fast jeden.' },
  fach: { name: 'Erfahren', ico: 'schulung', plus: .055, pop: 10, kosten: 18, desc: 'Weniger Glanz, regiert später aber beliebter.' },
  star: { name: 'Prominent', ico: 'stern', plus: .17, pop: -1, kosten: 45, desc: 'Zieht viele an, sorgt aber für Ärger.' },
};
export const kandidaten = (S, pid, l) => Object.keys(KAND).map((art, i) => { const x = hz(S.id + pid + l + (S.states[l].nr || 0) + i); return { name: VOR[x % VOR.length] + ' ' + NACH[(x >>> 9) % NACH.length], art }; });
export const mpNeu = (S, pid, l, k, z = 0) => { const c = k || kandidaten(S, pid, l)[1]; return { name: c.name, art: c.art, pop: Math.round(clamp(45 + (k ? KAND[c.art].pop : 0) + z * 8, 25, 75)), seit: S.woche }; };
export function mpWoche(S) { // Beliebtheit der Ministerpräsidenten
  const lage = IK.reduce((a, k) => a + S.land[k], 0) / IK.length; for (const l of LK) { const m = S.states[l].mp; if (m) m.pop = r1(clamp(m.pop + (47 + (m.art === 'fach' ? 5 : 0) - m.pop) * .03 + (rnd(S) - .5) * (m.art === 'star' ? 3.4 : 1.8) + (lage - 45) * .012, 15, 88)); }
}
// ---------- Verfassungsschutz ----------
// Stufen wie im echten Leben (Bundeszentrale für politische Bildung): Prüffall, Verdachtsfall, gesichert extremistisch. Radikale Meinungen allein zählen nie.
export const VS = ['Nicht im Blick', 'Prüffall', 'Verdachtsfall', 'Gesichert extremistisch'];
export const richtung = p => { const m = TK.reduce((a, t) => a + p.pos[t], 0) / 8; return p.plan?.k === 'kommunismus' || m < 2.2 ? 'linksextremistisch' : m > 3.8 ? 'rechtsextremistisch' : 'verfassungsfeindlich'; };
export const exPlus = (S, p, d, grund) => { if (d > 0 && fk(p, 'geheim') >= 5 && /[Gg]eheim|Angriff auf/.test(grund || '')) d *= .5; p.ex = r1(clamp((p.ex || 0) + d * (d > 0 ? 1 - (p.ex || 0) / 220 : 1))); if (d > 2 && grund) p.exg = [...(p.exg || []).filter(g => g[0] !== grund), [grund, S.woche]].slice(-4); };
export function vsWoche(S, p) {
  p.ex = r1(clamp((p.ex || 0) - .8)); p.hitze = r1(clamp((p.hitze || 0) * .93)); if (p.hitze > 55) exPlus(S, p, (p.hitze - 50) * .05, 'Aufgeheizte Anhänger'); if (S.regime) return; const soll = p.ex >= 78 ? 3 : p.ex >= 54 ? 2 : p.ex >= 32 ? 1 : 0;
  if (soll > p.vs) { p.vsw = Math.max(0, p.vsw || 0) + 1; if (p.vsw >= [0, 1, 3, 5][p.vs + 1]) stufe(S, p, p.vs + 1); } else if (p.vs && p.ex < [0, 22, 40, 60][p.vs]) { p.vsw = Math.min(0, p.vsw || 0) - 1; if (p.vsw <= -7) stufe(S, p, p.vs - 1); } else p.vsw = 0;
  if (p.vs === 3 && S.woche - p.vss > 9 && !(p.ohneGeld > S.woche) && rnd(S) < .06) { p.ohneGeld = S.woche + 60; meld(S, 'vs', `${p.short} bekommt kein Geld mehr vom Staat`, p.id); post(S, p, 'Kein Geld mehr vom Staat', 'vs', { text: 'Das Bundesverfassungsgericht streicht euch die staatlichen Mittel.' }); }
  if (p.vs === 3 && (p.umst || kontrolle(p) >= 40) && S.woche - p.vss > 5 && S.restW > 9 && rnd(S) < .1) verbot(S, p, 'Das Bundesverfassungsgericht verbietet die Partei');
}
export function stufe(S, p, n) {
  const auf = n > p.vs, h = H(S); p.vs = n; p.vsw = 0; p.vss = S.woche; if (!auf) { if (n > 0) meld(S, 'vs', n === 2 ? `Verfassungsschutz: ${p.short} nur noch Verdachtsfall` : `Verfassungsschutz: ${p.short} ist kein Verdachtsfall mehr`, p.id); post(S, p, n ? 'Zurückgestuft' : 'Nicht mehr im Blick', 'vs', { text: n ? 'Eure Abgrenzung zeigt Wirkung.' : 'Der Verfassungsschutz schaut nicht mehr auf euch.' }); if (n) geste(S, p.id, 7, { r: h.r }); return; }
  if (n === 1) { post(S, p, 'Ihr seid ein Prüffall', 'vs', { text: 'Das erfahrt nur ihr. Der Verfassungsschutz sieht sich eure Reden und Beiträge genauer an.' }); return; }
  const r = richtung(p); vorwurf(S, p.id, n === 2 ? .42 : .8, { r: h.r, reich: .85 }); polar(S, p.id, n === 2 ? 3 : 5); p.members = Math.round(p.members * (n === 2 ? .95 : .86)); h.glaub(p, n === 2 ? -4 : -9); for (const q of S.parties) if (q !== p) addRel(S, p.id, q.id, n === 2 ? -8 : -22);
  meld(S, 'vs', n === 2 ? `Verfassungsschutz: ${p.short} ist ${r === 'verfassungsfeindlich' ? 'ein' : r === 'linksextremistisch' ? 'ein linksextremistischer' : 'ein rechtsextremistischer'} Verdachtsfall` : `Verfassungsschutz: ${p.short} gilt als gesichert ${r}`, p.id);
  ereignis(S, p, { id: 'vs' + S.woche + p.id, art: 'vs', n, titel: n === 2 ? 'Ihr seid jetzt ein Verdachtsfall' : `Als gesichert ${r} eingestuft`, text: n === 2 ? 'Der Verfassungsschutz darf euch jetzt auch mit geheimen Mitteln beobachten. Alle wollen wissen, was ihr dazu sagt.' : 'Gemäßigte Leute gehen, Beamte unter euren Mitgliedern bekommen Ärger, andere Parteien rücken ab.', frist: 1, opts: [{ k: 'kante', label: 'Extremisten rauswerfen', hin: 'Kostet harte Anhänger und Geschlossenheit' }, { k: 'klage', label: 'Vor Gericht dagegen klagen', hin: '40 T€, dauert sechs Wochen' }, { k: 'opfer', label: 'Von politischer Verfolgung sprechen', hin: 'Schweißt Anhänger zusammen, macht es schlimmer' }, { k: 'still', label: 'Nichts sagen' }], ki: { kante: 2.4, klage: 1, opfer: -.5, still: 0 } }, true);
}
export function verbot(S, p, text) { // Neuanfang nach einem Verbot oder einem gescheiterten Umsturz
  const h = H(S); meld(S, 'vs', `${text}: ${p.short}`, p.id); geste(S, p.id, -46, { r: h.r, halt: .8, reich: 1, w: 'extrem' }); p.members = Math.round(p.members * .3); p.money = Math.min(p.money, 90); p.proj = []; p.plan = null; p.umst = 0; p.kon = null; p.ex = 12; p.vs = 0; p.vsw = 0; p.hitze = 0; p.exg = []; p.glaub = 22; p.einig = 40; p.points = Math.round(p.points * .8);
  const weg = p.seats; if (weg) { p.seats = 0; const R = S.parties.filter(q => q.seats), s = sainteLague(Object.fromEntries(R.map(q => [q.id, q.seats])), SITZE); for (const q of R) q.seats = s[q.id]; } ohnePartei(S, p.id);
  post(S, p, 'Eure Partei ist verboten', 'vs', { text: 'Ihr gründet euch neu, ohne die alten Ziele. Fast alles ist weg.' });
  if (S.gov && govIds(S).includes(p.id)) { if (S.gov.kanzler === p.id) uebergang(S, p); else { S.gov.partner = S.gov.partner.filter(x => x !== p.id); for (const k in S.gov.min) if (S.gov.min[k] === p.id) S.gov.min[k] = S.gov.kanzler; } }
}
function uebergang(S, ohne) { // Nach einem Sturz führt eine Übergangsregierung das Land zur Neuwahl
  const L = S.parties.filter(q => q !== ohne && q.seats).sort((a, b) => b.seats - a.seats), k = L[0]; if (!k) return; const pa = []; let s = k.seats; for (const q of L.slice(1)) if (s < MEHRHEIT && pa.length < 3) { pa.push(q.id); s += q.seats; } setGov(S, k.id, pa, autoMin(S, k.id, pa), {}, s < MEHRHEIT); if (S.restW > 8) neuwahl(S, 8, 'In acht Wochen wird neu gewählt.');
}

// ---------- Große Pläne ----------
// q: nötige Stimmen im Bundestag, lohn: Einfluss, eff: Wirkung aufs Land (bei allen Plänen gleich viel Gutes wie Schlechtes), gegen: bricht das Grundgesetz
export const PLAENE = {
  wechsel: { name: 'Politikwechsel', ico: 'kurs', q: 316, lohn: 45, kurz: 'Eure drei Schwerpunkte werden Gesetz, genau wie in eurem Programm.', eff: {} },
  sozial: { name: 'Starker Sozialstaat', ico: 'sozial', q: 316, lohn: 45, ziel: { steuern: 1, sozial: 1, wohnen: 1 }, kurz: 'Hohe Steuern oben, sichere Renten, gedeckelte Mieten.', eff: { soziales: 12, wohnen: 7, haushalt: -8, wirtschaft: -5 } },
  markt: { name: 'Schlanker Staat', ico: 'steuern', q: 316, lohn: 45, ziel: { steuern: 5, sozial: 5, wohnen: 5 }, kurz: 'Niedrige Steuern, private Vorsorge, freier Markt.', eff: { wirtschaft: 12, arbeit: 7, soziales: -9, haushalt: -4 } },
  volk: { name: 'Direkte Demokratie', ico: 'wahl', q: 420, lohn: 75, ziel: {}, kurz: 'Die Menschen stimmen bundesweit selbst über Gesetze ab.', eff: { soziales: 9, sicherheit: 2, haushalt: -5 } },
  europa: { name: 'Bundesstaat Europa', ico: 'eu', q: 420, lohn: 75, ziel: { eu: 1 }, kurz: 'Deutschland wird Teil eines europäischen Staates.', eff: { wirtschaft: 8, klima: 4, haushalt: -6 } },
  austritt: { name: 'Raus aus der EU', ico: 'austritt', q: 420, lohn: 75, ziel: { eu: 5 }, kurz: 'Deutschland verlässt die EU und entscheidet allein.', eff: { haushalt: 11, sicherheit: 5, wirtschaft: -8, arbeit: -2 } },
  kommunismus: { name: 'Kommunismus', ico: 'betriebe', gegen: 1, lohn: 45, ziel: { steuern: 1, sozial: 1, wohnen: 1 }, kurz: 'Betriebe gehören dem Staat, eine Partei bestimmt alles.', eff: { wohnen: 6, soziales: 2, wirtschaft: -12, haushalt: -6 }, woche: { wirtschaft: -.5, haushalt: -.4 } },
  diktatur: { name: 'Diktatur', ico: 'regime', gegen: 1, lohn: 45, ziel: { sicherheit: 5 }, kurz: 'Ihr regiert allein, ohne freie Wahlen und Gerichte.', eff: { sicherheit: 6, haushalt: 2, wirtschaft: -8, soziales: -10 }, woche: { wirtschaft: -.4, soziales: -.5 } },
};
export const SAEULEN = {
  gerichte: { name: 'Gerichte', ico: 'recht', desc: 'Eigene Leute auf wichtige Richterstellen' }, medien: { name: 'Medien', ico: 'medien', desc: 'Sender und Zeitungen auf Linie bringen' },
  behoerden: { name: 'Polizei und Behörden', ico: 'sicherheit', desc: 'Nur wer zu euch hält, bekommt Posten' }, opposition: { name: 'Opposition', ico: 'gegner', desc: 'Andere Parteien klein halten' },
};
export const planZiel = p => p.plan ? p.plan.k === 'wechsel' ? Object.fromEntries(p.focus.map(t => [t, p.pos[t]])) : PLAENE[p.plan.k].ziel : {};
export const kontrolle = p => Object.values(p.kon || {}).reduce((a, n) => a + n, 0) * 22;
export const planName = k => PLAENE[k].name;
export function planLaune(S, q, by) { // Wie gern eine andere Partei zustimmt. Wer mitmacht, hängt vom Programm ab, wie viele mitmachen, aber nicht: Der Durchschnitt wird herausgerechnet, getrennt für Regierung und Opposition
  const Z = planZiel(by), T = Object.keys(Z), d = x => T.length ? T.reduce((a, t) => a + Math.abs(x.pos[t] - Z[t]), 0) / T.length : hz(S.id + x.id + by.plan?.k) % 1000 / 500, A = S.parties.filter(x => x !== by && x.seats && isGov(S, x.id) === isGov(S, q.id)), g = Math.max(1, A.reduce((a, x) => a + x.seats, 0)), m = A.reduce((a, x) => a + d(x) * x.seats, 0) / g, sd = Math.sqrt(A.reduce((a, x) => a + (d(x) - m) ** 2 * x.seats, 0) / g) || 1, r = by.plan?.r || 0; // sd: Auch die Streuung ist bei jedem Plan gleich
  return (r - (PLAENE[by.plan?.k]?.q > 400 ? 59 : 63)) / 15 + rel(S, q.id, by.id) / 120 + (isGov(S, q.id) && isGov(S, by.id) ? .6 : -.1) + clamp((m - d(q)) / sd, -1.8, 1.8) * .5 - ((by.vs || 0) > 1 ? 1.2 : 0) + .05 * fk(by, 'verh') + (fk(by, 'verh') >= 5 ? .3 : 0) + ((S.zusagen || []).some(z => z.p === q.id && z.fuer === by.id) ? 1.6 : 0);
}
export const planStimmen = (S, p) => S.parties.filter(q => q.seats).reduce((a, q) => a + (q === p || planLaune(S, q, p) > 0 ? q.seats : 0), 0);
export const planLand = (S, p) => { const J = Object.fromEntries(S.parties.map(q => [q.id, q === p || planLaune(S, q, p) > 0])); return brJa(S, id => J[id]); };
export function planStand(S, p) { // Drei Schritte, die jeder Plan hat
  if (!p.plan) return null; const P = PLAENE[p.plan.k], k = S.gov?.kanzler === p.id, zeit = S.neuwahl || S.restW < 5, li = S.bills.some(b => b.typ === 'plan' && b.by === p.id) || S.abst?.von === p.id;
  if (P.gegen) { const ko = kontrolle(p), vo = vorber(p), c = putschChance(S, p), pi = IDEO[p.ideo?.k]?.gegen === p.plan.k, is = ideoStufe(p); return { P, S: [['Überzeugung in der Partei', pi ? `Ideologie: ${ISTUFE[is]}. Nötig ist Stufe 2` : `Erst die passende Ideologie wählen: ${IDEO[p.plan.k === 'diktatur' ? 'autor' : 'kommun'].name}`, pi && is > 1, pi ? is * 50 : 0], ['Heimlich vorbereiten', `${vo} von 60 Punkten, im Führungskreis`, vo >= 60, vo / .6], ['Kanzleramt', 'Ihr müsst die Regierung führen', k, k ? 100 : 0], ['Kontrolle über den Staat', `${Math.min(100, ko)} von 66 Punkten`, ko >= 66, ko / .66], ['Die Macht ergreifen', c < .35 ? 'Aussicht: schlecht' : c < .58 ? 'Aussicht: offen' : 'Aussicht: gut', false, c * 100]], kann: k && ko >= 66 && vo >= 60 && pi && S.phase === 'lauf' && !S.regime, knopf: 'Die Macht ergreifen', nein: !pi ? 'Erst die passende Ideologie' : vo < 60 ? 'Erst heimlich vorbereiten' : !k ? 'Erst ins Kanzleramt' : 'Erst mehr Kontrolle' }; }
  const st = planStimmen(S, p), g = isGov(S, p.id), br = planLand(S, p), brn = P.q > 400 ? 46 : 35, r = p.plan.r, gw = g || r >= 65;
  return { P, S: [['Rückhalt bei den Menschen', `${Math.round(r)} Punkte, 50 sind nötig`, r >= 50, r * 2], ['Mitregieren', g ? 'Ihr sitzt in der Regierung' : 'Oder so viel Rückhalt, dass niemand an euch vorbeikommt: 65 Punkte', gw, gw ? 100 : r / .65], [P.q > 400 ? 'Zwei Drittel überzeugen' : 'Mehrheit überzeugen', `${st} von ${P.q} Stimmen, Bundesrat ${br} von ${brn}`, st >= P.q && br >= brn, st / P.q * 100]], kann: r >= 50 && gw && !li && !zeit && S.phase === 'lauf' && !S.regime, li, knopf: 'Zur Abstimmung stellen', nein: li ? S.abst ? 'Bald ist Volksabstimmung' : 'Liegt im Bundestag' : zeit ? 'So kurz vor der Wahl nicht' : r < 50 ? 'Erst mehr Rückhalt' : 'Erst in die Regierung' };
}
export function planWahl(S, pid, k) {
  const p = party(S, pid), P = PLAENE[k]; if (!p || S.phase !== 'lauf' || k && !P || P?.gegen && S.settings.dikt === 'aus' || (p.planw || 0) > S.woche || S.regime || S.bills.some(b => b.typ === 'plan' && b.by === pid) || S.abst?.von === pid || k && p.plan?.k === k || k && (S.system?.k === k || (p.erfolge || []).includes(k))) return false; const h = H(S); if (p.plan) { h.einig(p, -5); p.kon = null; if (PLAENE[p.plan.k].gegen) exPlus(S, p, -8); }
  p.planw = S.woche + 6; p.plan = k ? { k, w: S.woche, r: r1(clamp(13 + p.poll * .55, 13, 34)) } : null; if (k && !P.gegen) meld(S, 'plan', `${p.short} will: ${P.name}`, pid); if (k && P.gegen) exPlus(S, p, 9, 'Geheime Pläne'); return true;
}
export const planMuehe = p => [1, .72, .5][Math.min(2, (p.erfolge || []).length)]; // Jeder weitere Plan ist schwerer, die Leute sind der Veränderung müde
export function planSchub(S, p, t, x) { if (!p.plan || PLAENE[p.plan.k].gegen) return; const Z = Object.keys(planZiel(p)); if (Z.length && !Z.includes(t)) x *= .65; p.plan.r = r1(clamp(p.plan.r + x * planMuehe(p) * (1 - p.plan.r / 118))); }
export function planSchritt(S, pid) { const p = party(S, pid), st = planStand(S, p); if (!st?.kann) return false; if (st.P.gegen) { machtergreifung(S, p); return true; } addPlan(S, p); return true; }
export function planWoche(S, p) { if (!p.plan || PLAENE[p.plan.k].gegen) return; p.plan.r = r1(clamp(p.plan.r - .5 - Math.max(0, p.plan.r - 40) * .022 + (p.glaub - 50) * .008 + (rnd(S) - .5) * .8)); }
export function volksabstimmung(S) { const A = S.abst; if (!A || S.woche < A.w) return; S.abst = null; const p = party(S, A.von); if (!p.plan || p.plan.k !== A.k) return; const ja = r1(clamp(50 + (p.plan.r - 51) * .55 + (rnd(S) - .5) * 9, 12, 88)), ok = ja > 50; meld(S, 'plan', `Volksabstimmung „${PLAENE[A.k].name}“: ${String(ja).replace('.', ',')} % sagen Ja`, p.id); if (ok) erreicht(S, p); else { p.plan.r = r1(p.plan.r * .6); H(S).glaub(p, -4); post(S, p, 'Volksabstimmung verloren', 'plan', { text: `Nur ${String(ja).replace('.', ',')} % Ja. Euer Plan ist damit vom Tisch, bis ihr mehr Rückhalt habt.` }); } }
export function erreicht(S, p) {
  const k = p.plan.k, P = PLAENE[k], h = H(S), Z = planZiel(p); for (const t in Z) { S.policy[t] = Z[t]; S.laws.push({ topic: t, lvl: Z[t], by: p.id, w: S.woche }); if (k === 'wechsel') h.land(LAWS[t][Z[t] - 1].eff); } h.land(P.eff); const lohn = Math.round(P.lohn * [1, .7, .5][Math.min(2, (p.erfolge || []).length)]); p.points += lohn; p.erfolge = [...(p.erfolge || []), k]; p.stats.plan = (p.stats.plan || 0) + 1; if (P.q > 400) S.system = { k, von: p.id, w: S.woche }; p.plan = null; h.einig(p, 12); h.glaub(p, 5); geste(S, p.id, 11, { r: h.r, w: 'recht', halt: .5 }); polar(S, p.id, 4);
  meld(S, 'plan', k === 'wechsel' ? `Politikwechsel: ${p.short} setzt das eigene Programm um` : `Deutschland verändert sich: ${P.name}`, p.id); post(S, p, `Geschafft: ${P.name}`, 'plan', { text: `+${lohn} Einfluss. Das steht jetzt im Geschichtsbuch.` });
}

// ---------- Systemwechsel gegen das Grundgesetz ----------
export const putschChance = (S, p) => Math.min(.95, (p.glueck || 0) + clamp(-.02 + vorber(p) * .0048 + (kontrolle(p) - 66) / 95 + (p.poll - 26) / 110 - S.druck / 230 + (p.einig - 60) / 260 + ((p.fans || 0) - 8) / 130, .06, .85));
export function umbau(S, p, s, leise) { // Eine Säule des Rechtsstaats unter Kontrolle bringen. Leise dauert länger und hinterlässt Spuren, dafür merken es erst einmal nur wenige
  const h = H(S), z = p.kon ??= {}, stopp = !z.gerichte && rnd(S) < (leise ? .22 : .38) - vorber(p) * .0012; if (leise) { exPlus(S, p, 5, `Angriff auf: ${SAEULEN[s].name}`); h.druck(2); if (p.kreis) p.kreis.spur = r1(clamp(p.kreis.spur + 13)); if (stopp) { post(S, p, 'Ein Gericht hat es gemerkt', 'recht', { text: 'Der stille Umbau ist gescheitert. Noch weiß die Öffentlichkeit wenig davon.' }); return; } z[s] = (z[s] || 0) + 1; post(S, p, `Still übernommen: ${SAEULEN[s].name}`, 'regime', { text: `${kontrolle(p)} von 66 Punkten. Es stand nur eine kleine Meldung in der Zeitung.` }); if (rnd(S) < .3) meld(S, 'staat', `Neue Leute auf wichtigen Posten: ${SAEULEN[s].name}`, p.id); return; }
  exPlus(S, p, 15, `Angriff auf: ${SAEULEN[s].name}`); h.druck(stopp ? 4 : 9); geste(S, p.id, -7, { r: h.r, w: 'extrem', halt: .4 }); polar(S, p.id, 3); for (const q of S.parties) if (q !== p) addRel(S, p.id, q.id, -10);
  if (stopp) { meld(S, 'vs', `Bundesverfassungsgericht stoppt ${p.short}: Eingriff bei „${SAEULEN[s].name}“ verboten`, p.id); post(S, p, 'Vom Gericht gestoppt', 'recht', { text: 'Das Bundesverfassungsgericht erklärt den Eingriff für verfassungswidrig.' }); } else { z[s] = (z[s] || 0) + 1; meld(S, 'vs', `${p.short} greift nach der Kontrolle: ${SAEULEN[s].name}`, p.id); post(S, p, `Kontrolle ausgebaut: ${SAEULEN[s].name}`, 'regime', { text: `${kontrolle(p)} von 66 Punkten. Der Widerstand wächst.` }); }
  for (const id of [...S.gov.partner]) { const q = party(S, id); if (q.human && !q.bot) { ereignis(S, q, { id: 'pa' + S.woche + id, art: 'bruchk', q: p.id, titel: `${p.short} höhlt den Rechtsstaat aus`, text: 'Ihr regiert mit. Macht ihr das weiter mit?', frist: 1, opts: [{ k: 'raus', label: 'Die Regierung verlassen' }, { k: 'mahnen', label: 'Öffentlich warnen' }, { k: 'mit', label: 'Weiter mitmachen', hin: 'Fällt auch auf euch zurück' }], ki: { raus: 1, mahnen: 0, mit: -2 } }, true); } else if (rnd(S) < .3 + .16 * (kontrolle(p) / 22)) austrittKI(S, q); }
}
function austrittKI(S, q) { S.gov.partner = S.gov.partner.filter(x => x !== q.id); addRel(S, q.id, S.gov.kanzler, -30); for (const k in S.gov.min) if (S.gov.min[k] === q.id) S.gov.min[k] = S.gov.kanzler; const s = govIds(S).reduce((a, id) => a + party(S, id).seats, 0); if (s < MEHRHEIT && !S.gov.minderheit) { S.gov.minderheit = true; H(S).druck(14); } geste(S, q.id, 5, { r: H(S).r, w: 'recht' }); meld(S, 'austritt', `${q.short} verlässt aus Protest die Regierung`, q.id); }
export function ergreifen(S, p, d) { if (S.gov?.kanzler !== p.id || S.regime) return; if (!p.plan || !PLAENE[p.plan.k].gegen) p.plan = { k: IDEO[p.ideo?.k]?.gegen || 'diktatur', w: S.woche, r: 0 }; machtergreifung(S, p, d); }
function machtergreifung(S, p, extra = 0) {
  const h = H(S), ok = rnd(S) < putschChance(S, p) + extra, P = PLAENE[p.plan.k];
  if (!ok) { p.umst = S.woche; p.ex = 100; p.vs = 3; p.vss = S.woche; meld(S, 'regime', `Umsturz gescheitert: ${p.short} wollte die Demokratie abschaffen`, p.id); for (const q of S.parties) if (q !== p) q.points += 8; verbot(S, p, 'Nach dem Umsturzversuch verboten'); return; }
  S.regime = { k: p.plan.k, von: p.id, seit: S.woche }; regimeNeu(S); S.regime.treue = Math.round(clamp(42 + vorber(p) * .25 + kontrolle(p) * .1)); if (p.kreis) { p.kreis.spur = 0; p.kreis.leck = 0; p.kreis.maul = null; } if (p.ideo?.alt) delete p.ideo.alt; S.system = { k: p.plan.k, von: p.id, w: S.woche }; S.gov = { kanzler: p.id, partner: [], min: Object.fromEntries(IK.map(m => [m, p.id])), minderheit: false, seit: S.woche }; S.neuwahl = false; S.bills = []; S.abst = null; S.druck = r1(clamp(26 + (p.gegner || 10) * .5, 26, 52)); for (const t in P.ziel) S.policy[t] = P.ziel[t]; h.land(P.eff); p.points += P.lohn; p.stats.plan = (p.stats.plan || 0) + 1; p.vs = 0; p.vsw = 0;
  for (const q of S.parties) { q.proj = q.proj.filter(v => !['misstrauen', 'ausschuss', 'anfrage', 'stunde', 'entwurf', 'brinit', 'kandidat', 'vertrauen', 'umbau', 'klage', 'werbe'].includes(v.k)); if (q !== p) { addRel(S, p.id, q.id, -60); if (q.plan) q.plan.r = r1(q.plan.r * .7); post(S, q, 'Die Demokratie ist abgeschafft', 'regime', { text: `${p.short} regiert allein. Organisiert den Widerstand: Bei 100 fällt das Regime.` }); } }
  p.plan = null; meld(S, 'regime', P === PLAENE.kommunismus ? `Umsturz: ${p.short} verstaatlicht alles und regiert allein` : `Umsturz: ${p.short} schaltet Bundestag und Gerichte aus`, p.id); post(S, p, 'Ihr habt die Macht ergriffen', 'regime', { text: `+${P.lohn} Einfluss. Die Zeitungen sind still, viele gehen ins Ausland. Bei 100 Widerstand fallt ihr.` });
}
export function regimeWoche(S) {
  const R = S.regime, p = party(S, R.von), h = H(S), ko = kontrolle(p); S.druck = r1(clamp(S.druck + 1 + clamp((47 - zufrieden(S)) * .06, -.4, 1.8) + (p.gegner || 0) * .022 - Math.min(1.1, Math.max(0, ko - 66) * .018))); h.land(PLAENE[R.k].woche); if ((S.woche - R.seit) % 4 === 0) p.points += 8;
  if (S.druck >= 100) sturz(S);
}
export function sturz(S) {
  const p = party(S, S.regime.von), w = S.woche - S.regime.seit; S.regime = null; S.system = { k: 'republik', w: S.woche }; for (const q of S.parties) { delete q.haft; delete q.verb; } for (const l of LK) delete S.states[l].statt; p.kreis = null; p.ideo = { k: naheIdeo(p), t: 12, w: S.woche }; for (const q of S.parties) if (q !== p) { q.points += 10; post(S, q, 'Das Regime ist gestürzt', 'wahl', { text: '+10 Einfluss. In acht Wochen gibt es wieder freie Wahlen.' }); } meld(S, 'regime', `Nach ${w} ${w === 1 ? 'Woche' : 'Wochen'}: Das Regime von ${p.short} ist gestürzt`, p.id);
  const drin = S.parties.filter(q => q !== p && q.poll >= 3), s = sainteLague(Object.fromEntries((drin.length ? drin : S.parties.filter(q => q !== p)).map(q => [q.id, q.poll])), SITZE); for (const q of S.parties) q.seats = s[q.id] || 0; S.gov = { ...S.gov, kanzler: p.id }; verbot(S, p, 'Verboten nach dem Sturz des Regimes'); if (S.gov?.kanzler === p.id) uebergang(S, p);
}
export function systemWoche(S) { // Ein neues System bleibt spürbar, solange es gilt
  const k = S.system?.k, w = S.woche - (S.system?.w || 0), h = H(S); if (S.regime || !w) return; if (k === 'europa') h.land({ wirtschaft: .12, haushalt: -.08 }); if (k === 'austritt') h.land({ haushalt: .12, wirtschaft: -.08 });
  if (k === 'volk' && w % 9 === 0) { // Volksentscheid: Beim drängendsten Thema gilt, was die Menschen im Schnitt wollen
    const t = [...TK].sort((a, b) => hakt(S, b) * S.themen[b] - hakt(S, a) * S.themen[a]).find(t => !(S.volkT || []).includes(t)) || TK[0], ti = TK.indexOf(t), M = menschen(S), x = M.reduce((a, m) => a + m.x[ti] * m.n, 0), lvl = clamp(Math.round(x + (rnd(S) - .5) * .8), 1, 5); S.volkT = [...(S.volkT || []), t].slice(-4); S.policy[t] = r1(S.policy[t] + (lvl - S.policy[t]) * .7); h.land(LAWS[t][lvl - 1].eff); S.laws.push({ topic: t, lvl, by: null, w: S.woche }); for (const p of S.parties) if (p.pos[t] === lvl) p.points += 2; meld(S, 'wahl', `Volksentscheid zu ${TOPICS[t].name}: Mehrheit für „${LAWS[t][lvl - 1].name}“`); }
}
export const systemText = S => S.regime ? PLAENE[S.regime.k].name : S.system && PLAENE[S.system.k] ? PLAENE[S.system.k].name : 'Bundesrepublik';
export const feind = S => STUFEN[S.settings.stufe]?.feind ?? 1;
