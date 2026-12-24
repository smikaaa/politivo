// Politivo – was im Land passiert. Ereignisse werden aus der aktuellen Lage zusammengesetzt: Wo es hakt, kracht es eher.
// Wer erschöpft ist, macht Patzer. Wer zerstritten ist, bekommt Krach. Wie Antworten wirken, entscheidet die Bevölkerung (volk.js).
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK, ZEIGER } from './data.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { wirke, vorwurf, geste, menschen, N as LEUTE } from './volk.js';
import { verstehe } from './sprache.js';

// [Titel, Text, Wirkung auf die Lage, not: Notlage, bei der Menschen Hilfe brauchen]
const KRISE = {
  klima: [['Hochwasser in {l}', 'Orte sind abgeschnitten, Helfer sind im Dauereinsatz.', { klima: -5, haushalt: -3 }, 1], ['Dürre in {l}', 'Felder vertrocknen, erste Gemeinden rationieren Wasser.', { klima: -4, wirtschaft: -2 }], ['Strom wird deutlich teurer', 'Haushalte und Betriebe bekommen neue Abschläge.', { klima: -2, wirtschaft: -4 }], ['Waldbrände in {l}', 'Tausende müssen ihre Häuser verlassen.', { klima: -4, sicherheit: -2 }, 1]],
  wohnen: [['Mieten auf Rekordhoch', 'In vielen Städten finden selbst Gutverdienende nichts mehr.', { wohnen: -6 }], ['Große Wohnungsfirma ist pleite', 'In {l} bangen Tausende um ihre Wohnung.', { wohnen: -5, arbeit: -1 }], ['Kaum noch neue Wohnungen', 'Der Wohnungsbau bricht ein, Baufirmen entlassen Leute.', { wohnen: -5, arbeit: -3 }]],
  sozial: [['Streik in Kliniken', 'Pflegekräfte legen in {l} die Arbeit nieder.', { soziales: -5 }], ['Rentenkasse schlägt Alarm', 'Die Reserven schmelzen schneller als geplant.', { soziales: -4, haushalt: -3 }], ['Krankenhaus in {l} schließt', 'Der Weg zur nächsten Notaufnahme dauert jetzt 50 Minuten.', { soziales: -5 }, 1], ['Kitas müssen zumachen', 'Es fehlt überall Personal, Eltern sind verzweifelt.', { soziales: -4, arbeit: -2 }]],
  steuern: [['Werk in {l} soll schließen', 'Tausende Beschäftigte bangen um ihre Stelle.', { arbeit: -6, wirtschaft: -3 }, 1], ['Milliardenloch im Haushalt', 'Der Streit ums Sparen beginnt.', { haushalt: -7 }], ['Preise steigen wieder', 'Der Einkauf wird jede Woche teurer.', { wirtschaft: -4, soziales: -2 }], ['Pleitewelle im Mittelstand', 'So viele Insolvenzen gab es lange nicht.', { wirtschaft: -5, arbeit: -3 }]],
  migration: [['Kommunen schlagen Alarm', 'In {l} fehlen Unterkünfte, Lehrkräfte und Geld.', { soziales: -3, haushalt: -2 }], ['Streit um Asylregeln', 'Die Länder finden keine gemeinsame Linie.', { soziales: -2 }], ['Handwerk findet niemanden', 'Betriebe in {l} werben jetzt weltweit um Fachkräfte.', { arbeit: -4 }]],
  sicherheit: [['Hackerangriff auf Behörden', 'In {l} sind Ämter und Kliniken tagelang offline.', { sicherheit: -6 }], ['Mehr Einbrüche gemeldet', 'Neue Zahlen sorgen für Unruhe.', { sicherheit: -5 }], ['Schwerer Anschlag vereitelt', 'Die Polizei nimmt in {l} mehrere Personen fest.', { sicherheit: -5 }], ['Polizei klagt über Überstunden', 'Reviere in {l} sind nachts nicht mehr besetzt.', { sicherheit: -4 }]],
  eu: [['EU-Gipfel endet im Streit', 'Die Mitgliedsstaaten finden keine gemeinsame Linie.', { wirtschaft: -2 }], ['Neue Zölle treffen Exporte', 'Betriebe in {l} fahren die Produktion herunter.', { wirtschaft: -5, arbeit: -2 }], ['Brüssel verklagt Deutschland', 'Es geht um Regeln, die seit Jahren nicht umgesetzt sind.', { haushalt: -3 }]],
  verteidigung: [['Spannungen an Europas Grenzen', 'Die Bündnispartner beraten in Sondersitzungen.', { sicherheit: -5 }], ['Drohnen über Militäranlagen', 'In {l} werden mehrere Flughäfen gesperrt.', { sicherheit: -5 }], ['Bundeswehr fehlt Material', 'Ein interner Bericht beschreibt große Lücken.', { sicherheit: -3, haushalt: -2 }]],
};
const GUT = [['Exporte ziehen an', { wirtschaft: 6, haushalt: 3 }, 'steuern'], ['Weniger Arbeitslose als erwartet', { arbeit: 6 }, 'steuern'], ['Steuereinnahmen über Plan', { haushalt: 7 }, 'steuern'], ['Weniger Straftaten gemeldet', { sicherheit: 6 }, 'sicherheit'], ['Rekord bei Wind- und Solarstrom', { klima: 5 }, 'klima'], ['Mehr Wohnungen fertig als geplant', { wohnen: 6 }, 'wohnen'], ['Tarifabschluss: Löhne steigen', { soziales: 5, arbeit: 2 }, 'sozial'], ['Neues Handelsabkommen', { wirtschaft: 5 }, 'eu']];
const VORWURF = [['Spende falsch verbucht', 'Laut Medienberichten fehlen Angaben zu 80.000 Euro.', 'steuern'], ['Nebeneinkünfte nicht gemeldet', 'Ein führendes Mitglied soll Honorare verschwiegen haben.', 'steuern'], ['Altes Zitat taucht auf', 'Ein Video von vor zehn Jahren macht die Runde.', null], ['Zweifel an Abschlussarbeit', 'Ein Prüfportal findet auffällige Stellen.', null], ['Verwandte im Abgeordnetenbüro', 'Mehrere Familienmitglieder standen auf der Gehaltsliste.', 'sozial'], ['Luxusreise auf Firmenkosten', 'Ein Unternehmen hat Flug und Hotel bezahlt.', 'klima'], ['Interne Chats veröffentlicht', 'Der Ton gegenüber den eigenen Leuten ist rau.', null], ['Funktionär fällt mit Entgleisung auf', 'Ein Kreisvorsitzender in {l} hat sich im Ton vergriffen.', null]];
const PATZER = [['Falsche Zahl im Interview', 'Eure Spitze hat Millionen und Milliarden verwechselt.'], ['Eingenickt auf der Bühne', 'Das Video hat schon zwei Millionen Aufrufe.'], ['Name vergessen', 'Eure Spitze kommt nicht auf den Namen der eigenen Kandidatin vor Ort.'], ['Mikro war noch an', 'Ein genervter Satz nach dem Termin landet in den Nachrichten.']];
const VERBAND = { jung: 'Eine Studierendenvertretung', familien: 'Ein Familienverband', rente: 'Ein Sozialverband', industrie: 'Ein Industrieverband', selbst: 'Ein Verband der Selbstständigen', oeffi: 'Eine Gewerkschaft', gering: 'Ein Wohlfahrtsverband', stadt: 'Ein Bündnis von Großstädten', land: 'Ein Landwirtschaftsverband' };
const w = (r, a) => a[Math.floor(r() * a.length)], gew = (r, L) => { let z = r() * L.reduce((a, x) => a + x[1], 0); for (const x of L) if ((z -= x[1]) <= 0) return x[0]; return L[0][0]; };
const O = (k, label, x = {}) => ({ k, label, ...x });
let nr = 0; const id = S => 'e' + S.woche + '_' + (nr = (nr + 1) % 9999);

export const hakt = (S, t) => 100 - ZEIGER[t].reduce((a, k) => a + S.land[k], 0) / ZEIGER[t].length; // je höher, desto schlechter läuft es
export function lage(S, r) { // Ereignis fürs ganze Land
  if (r() < (S.settings.szenario === 'krise' ? .12 : .3)) { const [titel, ind, t] = w(r, GUT); return { gut: 1, titel, ind, t }; }
  const t = gew(r, TK.map(t => [t, Math.pow(Math.max(5, hakt(S, t) - 25), 1.5) * ((S.letzte || []).includes(t) ? .1 : 1)])), K = w(r, KRISE[t].filter(x => !(S.gewesen || []).includes(x[0])).concat(KRISE[t].slice(0, 1))), l = w(r, LK), f = x => x.replace('{l}', LAENDER[l].name);
  return { id: id(S), art: 'krise', t, l: /\{l\}/.test(K[0] + K[1]) ? l : null, titel: f(K[0]), kern: K[0], text: f(K[1]), ind: K[2], not: K[3] ? 1 : 0, frist: 2 };
}
export function krisenOptionen(S, p, ev) {
  const reg = S.gov && (S.gov.kanzler === p.id || S.gov.partner.includes(p.id));
  return [ev.l && O('ort', 'Selbst hinfahren', { kraft: 14 }), reg && O('hilfe', ev.not ? 'Schnelle Hilfe beschließen' : 'Ein Maßnahmenpaket beschließen', { hin: 'Kostet die Staatskasse' }), O('kurs', 'Eigene Lösung vorstellen', { kraft: 4 }), !reg && S.gov && O('kritik', 'Die Regierung kritisieren'), O('still', 'Nichts sagen')].filter(Boolean);
}
const WER = { stadt: 'aus Großstädten', land: 'aus Dörfern und Kleinstädten', oeffi: 'aus Pflege, Schule und Verwaltung', industrie: 'aus Industrie und Handwerk', familien: 'Eltern mit Kindern', gering: 'mit wenig Geld' };
// Eine Bewegung entsteht von unten: Wo viele der simulierten Menschen dasselbe Problem haben und die geltende Politik weit weg von ihnen ist, gehen sie von selbst auf die Straße.
export function bewegung(S, r) {
  const M = menschen(S); let best = null; for (const l of LK) TK.forEach((t, ti) => { let n = 0, ps = 0, ges = 0; const g = {}; for (let i = 0; i < LEUTE; i++) { const m = M[i]; if (m.l !== l) continue; ges++; if (m.s[ti] * (Math.abs(m.x[ti] - S.policy[t]) - .8) * hakt(S, t) / 50 > 1.05) { n++; ps += m.x[ti]; g[m.g] = (g[m.g] || 0) + 1; } } const sc = n / ges * (S.themen[t] / 12.5) ** .7 * (.75 + r() * .5); if (n && (!best || sc > best.sc)) best = { sc, l, t, x: ps / n, ant: n / ges, g: Object.keys(g).sort((a, b) => g[b] - g[a])[0] }; });
  if (!best || best.sc < .13) return null; const L = LAENDER[best.l], x = Math.max(1, Math.min(5, Math.round(best.x))), zahl = Math.max(300, Math.round(L.ew * 1000 * best.ant * (.8 + r() * 1.6) / 100) * 100);
  return { id: id(S), art: 'bewegung', t: best.t, l: best.l, g: best.g, x, zahl, titel: `Protest in ${L.name}`, text: `${zahl.toLocaleString('de-DE')} Menschen gehen auf die Straße, viele davon ${WER[best.g] || GROUPS[best.g].name}. Sie fordern: „${TOPICS[best.t].scale[x - 1]}“.`, frist: 2, opts: [O('mit', 'Sich hinter sie stellen', {}), O('reden', 'Hinfahren und zuhören', { kraft: 10 }), O('gegen', 'Offen widersprechen'), O('still', 'Nicht einmischen')] };
}
// Eigene Worte bleiben im Gedächtnis: Versprechen und Widersprüche holen die Partei später ein
export function wortEreignis(S, p, w, alt) {
  return { id: id(S), art: 'wort', t: w.t, x: w.pos, gegen: alt ? 1 : 0, titel: alt ? 'Früher klang das anders' : 'Was ist aus eurem Versprechen geworden?', text: `Vor ${S.woche - w.w} Wochen habt ihr gesagt: „${w.text}“ ${alt ? 'Jetzt sagt ihr etwas anderes, und das fällt auf.' : 'Jetzt haken die Medien nach.'}`, frist: 1, opts: alt ? [O('zu', 'Den Kurswechsel erklären'), O('lenken', 'Keinen Widerspruch sehen')] : [O('dran', S.gov && (S.gov.kanzler === p.id || S.gov.partner.includes(p.id)) ? 'Auf die laufende Arbeit verweisen' : 'Dafür brauchen wir mehr Stimmen'), O('zu', 'Offen sagen, dass es länger dauert'), O('lenken', 'Ausweichen')] };
}
export function eigenes(S, p, r) { // Ereignis nur für eine Partei
  const reg = S.gov && (S.gov.kanzler === p.id || S.gov.partner.includes(p.id)), R = S.parties.filter(q => q !== p), L = [];
  const reif = (p.leichen || []).find(x => S.woche >= x.ab);
  L.push(['patzer', p.kraft < 45 ? (45 - p.kraft) * .09 * (p.profil === 'medien' ? .4 : 1) : 0], ['vorwurf', reif ? 5 : .35], ['streit', Math.max(.2, (64 - p.einig) * .07)], ['zusage', 1.2], ['koal', S.restW < 16 && R.some(q => q.poll > 4 && !(p.aus || {})[q.id]) ? .9 : 0]);
  const art = gew(r, L), l = w(r, LK);
  if (art === 'patzer') { const [titel, text] = w(r, PATZER); return { id: id(S), art, titel, text, frist: 1, opts: [O('zu', 'Offen korrigieren'), O('lachen', 'Mit Humor nehmen'), O('lenken', 'Schnell das Thema wechseln')] }; }
  if (art === 'vorwurf') { const V = reif?.v ? VORWURF[reif.v - 1] : w(r, VORWURF), wahr = reif ? true : r() < .6; if (reif) p.leichen = p.leichen.filter(x => x !== reif); return { id: id(S), art, titel: V[0], text: V[1].replace('{l}', LAENDER[l].name), t: V[2], schwer: Math.round((.35 + r() * .45 + (reif?.mal || 0) * .2) * 100) / 100, wahr, mal: reif?.mal || 0, frist: 1, opts: [O('sorry', 'Um Entschuldigung bitten'), O('klaeren', 'Aufklären und Konsequenzen ziehen', { hin: 'Kostet Geschlossenheit' }), O('leugnen', 'Alles abstreiten', { hin: 'Riskant, falls etwas dran ist' }), O('kampagne', 'Von einer Kampagne gegen euch sprechen')] }; }
  if (art === 'streit') { const t = w(r, [...p.focus, ...TK]), d = p.pos[t] >= 4 ? -1 : p.pos[t] <= 2 ? 1 : r() < .5 ? -1 : 1; return { id: id(S), art, t, l, neu: p.pos[t] + d, titel: `Krach um ${TOPICS[t].name}`, text: `Der Landesverband ${LAENDER[l].name} will einen anderen Kurs: „${TOPICS[t].scale[p.pos[t] + d - 1]}“.`, frist: 2, opts: [O('reden', 'Selbst hinfahren und reden', { kraft: 12 }), O('linie', 'Auf den Kurs einschwören'), O('komp', 'Dem Landesverband entgegenkommen', { hin: 'Ändert euer Programm' }), O('debatte', 'Offen darüber streiten')] }; }
  if (art === 'zusage') { const g = w(r, GK), G = GROUPS[g], t = gew(r, TK.map(t => [t, G.sal[t] ** 2])), x = Math.max(1, Math.min(5, Math.round(G.ideal[t] + (r() - .5) * 1.4))); return { id: id(S), art, t, g, x, titel: `${VERBAND[g]} will eine Zusage`, text: `Gefordert wird: „${TOPICS[t].scale[x - 1]}“.`, frist: 2, opts: [O('ja', 'Zusagen', { hin: Math.abs(x - p.pos[t]) >= 1 ? 'Widerspricht eurem Programm' : 'Passt zu eurem Programm' }), O('nein', 'Ehrlich ablehnen'), O('vage', 'Freundlich ausweichen')] }; }
  const q = w(r, R.filter(q => q.poll > 4 && !(p.aus || {})[q.id])); return { id: id(S), art: 'koal', q: q.id, titel: `Mit ${q.short} regieren?`, text: 'Im Interview will man eine klare Antwort von euch.', frist: 1, opts: [O('aus', 'Klar ausschließen', { hin: 'Ein späterer Bruch kostet viel Vertrauen' }), O('offen', 'Offen lassen'), O('werben', 'Dafür werben')] };
}
export const kritikEreignis = (S, p, q, t) => ({ id: id(S), art: 'kritik', q: q.id, t, titel: `${q.short} kritisiert euch`, text: `Es geht um ${TOPICS[t].name}. Die Medien fragen nach eurer Antwort.`, frist: 1, opts: [O('sach', 'Sachlich richtigstellen'), O('konter', 'Zurückschlagen'), O('still', 'Nicht darauf eingehen')] });

// Antwort auswerten. H: {r, glaub(p,d), einig(p,d), komp(p,t,d), kraft(p,d), land(ind), macht(p)}
export function antworte(S, p, ev, { k, text }, H) {
  const r = H.r, B = (x = {}, t = ev.t) => wirke(S, { p: p.id, t, kanal: 'tv', reich: .55 * H.macht(p) + .1, r, ...x }, false, r), kanzler = S.gov && S.parties.find(q => q.id === S.gov.kanzler), reg = S.gov && (S.gov.kanzler === p.id || S.gov.partner.includes(p.id));
  let v = null; if (k === 'text') { v = verstehe(text, S.parties, p.id); if (v.leer) k = ev.opts?.at(-1)?.k || 'still'; }
  const zu = (E, titel) => ({ E, titel });
  if (ev.art === 'krise') {
    if (v) { const art = { ...v.art }, q = v.q || (v.reg && art.angriff > .3 && !reg ? kanzler?.id : null); if (ev.not && art.angriff > .3) art.persoenlich = Math.max(art.persoenlich, .5); const E = B({ pos: v.pos ?? p.pos[ev.t], t: v.t || ev.t, art, q, kraft: v.kraft }, v.t || ev.t); if (ev.not && art.naehe > .3 && ev.l) geste(S, p.id, 12, { l: ev.l, r }); H.komp(p, ev.t, art.fakten * 1.5); if (E.bruch) H.glaub(p, -3); return zu(E, 'Eure Worte'); }
    if (k === 'ort') { const nah = S.restW < 7, E = geste(S, p.id, reg ? (S.gov.kanzler === p.id ? 40 : 26) : 17, { l: ev.l, halt: .3, reich: .8, r }), F = geste(S, p.id, nah && !ev.not ? -4 : ev.not ? 5 : 2.5, { r, w: nah && !ev.not ? 'show' : 'geste' }); E.stimmen.push(...F.stimmen); H.komp(p, ev.t, 1.5); return zu(E, 'Besuch vor Ort'); }
    if (k === 'hilfe') { H.land({ haushalt: ev.not ? -6 : -4, ...Object.fromEntries(ZEIGER[ev.t].map(z => [z, 4])) }); const E = B({ kraft: 1.15, art: { fakten: .6, naehe: ev.not ? .7 : .3 } }); if (ev.l) geste(S, p.id, 22, { l: ev.l, halt: .3, r }); H.komp(p, ev.t, 3); H.druck(-5); return zu(E, 'Hilfe beschlossen'); }
    if (k === 'kurs') { H.komp(p, ev.t, 2.2); return zu(B({ kraft: 1.05, art: { fakten: .8 } }), 'Eure Lösung'); }
    if (k === 'kritik') { const E = B({ q: kanzler?.id, art: { angriff: .8, fakten: hakt(S, ev.t) > 55 ? .6 : .1, persoenlich: ev.not ? .55 : 0 } }); H.druck(3); return zu(E, 'Kritik an der Regierung'); }
    if (reg) H.glaub(p, -2.5); return zu(geste(S, p.id, reg ? -11 : -2.5, { w: 'kalt', r }), 'Keine Reaktion');
  }
  if (ev.art === 'bewegung') {
    if (v) k = v.pos != null && Math.abs(v.pos - ev.x) < 1 ? 'mit' : v.art.naehe > .3 ? 'reden' : v.pos != null || v.art.angriff > .3 ? 'gegen' : 'still';
    const kr = v?.kraft ?? 1, art = v ? v.art : null, d = Math.abs(ev.x - p.pos[ev.t]);
    if (k === 'mit') { if (d >= 1) H.glaub(p, -2.2 * d); H.druck(reg ? 3 : 1.5); const E = B({ pos: ev.x, kraft: .95 * kr, art: art || { naehe: .5 } }); geste(S, p.id, 17, { l: ev.l, halt: .4, r }); return zu(E, 'An ihrer Seite'); }
    if (k === 'reden') { const E = geste(S, p.id, 15, { l: ev.l, halt: .45, reich: .7, r }); H.komp(p, ev.t, 1.5); if (reg) H.druck(-4); return zu(E, 'Gespräch mit den Protestierenden'); }
    if (k === 'gegen') { geste(S, p.id, -11, { l: ev.l, w: 'dagegen', r }); return zu(B({ pos: v?.pos ?? p.pos[ev.t], kraft: kr, art: art || { fakten: .6 } }), 'Widerspruch'); }
    return zu(geste(S, p.id, reg ? -8 : -2, { l: reg ? undefined : ev.l, w: 'kalt', r }), 'Nicht eingemischt');
  }
  if (ev.art === 'wort') {
    if (v) k = v.sorry || v.art.naehe > .3 ? 'zu' : v.art.fakten > .3 ? (ev.gegen ? 'zu' : 'dran') : 'lenken'; const gutw = v ? .5 * v.art.fakten + .5 * v.art.naehe : 0;
    if (k === 'zu') { H.glaub(p, (ev.gegen ? -2.5 : -1.5) + 2 * gutw); return zu(geste(S, p.id, (ev.gegen ? -4 : -3) + 4 * gutw, { w: 'sorry', r }), ev.gegen ? 'Kurswechsel erklärt' : 'Ehrliche Antwort'); }
    if (k === 'dran') { const nah = reg ? Math.abs(S.policy[ev.t] - ev.x) < 1.4 : true; H.glaub(p, nah ? .5 : -4); return zu(geste(S, p.id, nah ? 2 : -6, { w: nah ? 'geste' : 'kalt', r }), nah ? 'Glaubhafte Antwort' : 'Leere Worte'); }
    H.glaub(p, ev.gegen ? -5 : -4); return zu(geste(S, p.id, -8, { w: 'kalt', r }), 'Ausgewichen');
  }
  if (ev.art === 'vorwurf') {
    if (v) k = v.sorry ? 'sorry' : v.leugnen ? 'leugnen' : v.art.angriff > .4 || v.art.persoenlich ? 'kampagne' : 'still';
    const gutw = v ? .8 + .25 * v.art.naehe + .15 * v.art.fakten - .3 * v.art.laut : 1, heu = ev.t && p.focus.includes(ev.t) ? 1 : 0, ab = (p.profil === 'ruhe' ? .65 : 1) * (1 - .1 * (p.stab.presse || 0)), S0 = ev.schwer * ab;
    if (k === 'sorry') { const E = vorwurf(S, p.id, S0 * .55, { heuchelei: heu, r }), F = geste(S, p.id, 7 * gutw, { w: 'sorry', r }); E.stimmen.push(...F.stimmen); H.glaub(p, -4 * S0); return zu(E, 'Entschuldigung'); }
    if (k === 'klaeren') { const E = vorwurf(S, p.id, S0 * .45, { heuchelei: heu, r }), F = geste(S, p.id, 6, { w: 'sorry', halt: .45, r }); E.stimmen.push(...F.stimmen); H.einig(p, -7); H.glaub(p, 1.5); return zu(E, 'Aufklärung'); }
    if (k === 'leugnen') { const E = vorwurf(S, p.id, S0 * (ev.wahr ? .5 : .28), { heuchelei: heu, r }); H.glaub(p, ev.wahr ? -2 : 1); if (ev.wahr && r() < .3 + .35 * S0 + (ev.mal ? .2 : 0)) p.leichen = [...(p.leichen || []), { ab: S.woche + 2 + Math.floor(r() * 4), v: VORWURF.findIndex(x => x[0] === ev.titel) + 1, mal: (ev.mal || 0) + 1 }]; return zu(E, 'Abgestritten'); }
    if (k === 'kampagne') { const E = vorwurf(S, p.id, S0 * 1.02, { heuchelei: heu, r }); H.einig(p, 5); H.glaub(p, -5 * S0); return zu(E, 'Gegenangriff'); }
    H.glaub(p, -6 * S0); return zu(vorwurf(S, p.id, S0 * 1.25, { heuchelei: heu, r }), 'Keine klare Antwort');
  }
  if (ev.art === 'streit') {
    if (v) k = v.art.persoenlich || v.art.laut > .5 ? 'grob' : v.art.naehe > .3 || v.sorry ? 'reden' : v.art.fakten > .3 ? 'linie' : 'debatte';
    if (k === 'reden') { H.einig(p, 9); return zu(geste(S, p.id, 2, { l: ev.l, r }), 'Aussprache'); }
    if (k === 'linie') { const ok = r() * 100 < p.einig + p.glaub * .4 - 18; H.einig(p, ok ? 5 : -8); H.glaub(p, 1); return zu(geste(S, p.id, ok ? 1 : -5, { w: 'streit', r }), ok ? 'Die Partei folgt' : 'Der Streit geht weiter'); }
    if (k === 'komp') { p.pos[ev.t] = ev.neu; p.wandel = { t: ev.t, w: S.woche }; H.einig(p, 9); H.glaub(p, -4); return zu(B({ pos: ev.neu, kraft: .8 }), 'Neuer Kurs'); }
    if (k === 'grob') { H.einig(p, -12); return zu(geste(S, p.id, -7, { w: 'streit', r }), 'Der Streit eskaliert'); }
    H.einig(p, k === 'debatte' ? -5 : -9); if (k === 'debatte') H.komp(p, ev.t, 3); return zu(geste(S, p.id, -4, { w: 'streit', r }), k === 'debatte' ? 'Offene Debatte' : 'Ausgesessen');
  }
  if (ev.art === 'zusage') {
    if (v) { const nah = v.pos != null && Math.abs(v.pos - ev.x) < 1; k = nah ? 'ja' : v.pos != null || v.art.fakten > .4 ? 'nein' : 'vage'; }
    if (k === 'ja') { const d = Math.abs(ev.x - p.pos[ev.t]); if (d >= 1) H.glaub(p, -2.5 * d); const E = B({ g: ev.g, pos: ev.x, kanal: null, reich: .6, kraft: 1.1, art: { versprechen: .4, naehe: .3 } }); return zu(E, 'Zusage'); }
    if (k === 'nein') { H.glaub(p, 2.5); const E = geste(S, p.id, -7, { g: ev.g, w: 'dagegen', r }); return zu(E, 'Ehrliche Absage'); }
    H.glaub(p, -1); return zu(geste(S, p.id, -4, { g: ev.g, w: 'kalt', r }), 'Ausgewichen');
  }
  if (ev.art === 'koal') {
    const q = S.parties.find(x => x.id === ev.q); if (v) k = v.art.angriff > .3 || v.pos != null && /nicht|kein|nie/.test(text) || /(ausschlie|niemals|auf keinen fall)/i.test(text) ? 'aus' : /(gern|gute zusammenarbeit|vorstellen|partner)/i.test(text) ? 'werben' : 'offen';
    const t = [...TK].sort((a, b) => Math.abs(p.pos[b] - q.pos[b]) - Math.abs(p.pos[a] - q.pos[a]))[0];
    if (k === 'aus') { p.aus = { ...(p.aus || {}), [q.id]: 1 }; H.rel(p, q, -14); return zu(B({ q: q.id, art: { angriff: .3, fakten: .3 } }, t), 'Klare Absage'); }
    if (k === 'werben') { p.wunsch = q.id; H.rel(p, q, 12); const g = [...TK].sort((a, b) => Math.abs(p.pos[a] - q.pos[a]) - Math.abs(p.pos[b] - q.pos[b]))[0]; return zu(B({ art: { naehe: .3 } }, g), 'Koalitionswunsch'); }
    return zu(geste(S, p.id, -1.5, { w: 'kalt', r }), 'Alles offen');
  }
  if (ev.art === 'kritik') {
    const q = S.parties.find(x => x.id === ev.q); if (v) k = v.art.angriff > .3 || v.art.persoenlich ? 'konter' : 'sach';
    if (k === 'sach') { H.komp(p, ev.t, 1.5); return zu(B({ pos: v?.pos ?? undefined, kraft: v?.kraft ?? 1, art: v ? v.art : { fakten: .9 } }), 'Richtigstellung'); }
    if (k === 'konter') { H.rel(p, q, -10); return zu(B({ q: q.id, kraft: v?.kraft ?? 1, art: v ? { ...v.art, angriff: Math.max(.6, v.art.angriff) } : { angriff: .9, fakten: .2, persoenlich: .15 } }), 'Gegenkritik'); }
    return zu(geste(S, p.id, -3, { w: 'kalt', r }), 'Nicht reagiert');
  }
  // Patzer
  if (v) k = v.sorry ? 'zu' : v.art.angriff > .3 ? 'lenken' : 'lachen';
  if (k === 'zu') { H.glaub(p, 1); return zu(geste(S, p.id, -1.5, { w: 'sorry', r }), 'Korrektur'); }
  if (k === 'lachen') { const ok = r() < .35 + p.einig / 300 + (p.profil === 'rede' || p.profil === 'nah' ? .2 : 0); return zu(geste(S, p.id, ok ? 5 : -7, { w: ok ? 'nah' : 'kalt', r }), ok ? 'Sympathisch' : 'Kam nicht gut an'); }
  return zu(geste(S, p.id, -6, { w: 'kalt', r }), 'Abgelenkt');
}
