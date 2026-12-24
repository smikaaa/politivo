// Politivo – was im Land passiert. Ereignisse werden aus der aktuellen Lage zusammengesetzt: Wo es hakt, kracht es eher.
// Wer erschöpft ist, macht Patzer. Wer zerstritten ist, bekommt Krach. Wie Antworten wirken, entscheidet die Bevölkerung (volk.js).
import { TOPICS, TOPIC_KEYS as TK, GROUPS, GROUP_KEYS as GK, ZEIGER } from './data.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { wirke, vorwurf, geste, polar, menschen, wer, N as LEUTE } from './volk.js';
import { exPlus, stufe, SAEULEN } from './staat.js';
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
// Ereignisse mit festen Antwortwegen. e: was eine Antwort bewirkt. geste: Eindruck bei den Leuten, pol: spaltet (macht Anhänger und Gegner härter), ex: Radikalisierung
// ton: welche Antwort zu eigenen Worten passt (a Angriff, n nahbar, f sachlich). ki: wie gern eine KI-Partei so antwortet
const EVT = {
  gegner: [
    { titel: 'Eure Plakate werden zerstört', text: 'In {l} sind über Nacht Hunderte beschmiert und abgerissen worden.', o: [['anzeige', 'Anzeige erstatten und ruhig bleiben', '', 0, { geste: 2, glaub: 1 }], ['neu', 'Sofort neue aufhängen', '15 T€', 0, { geld: -15, geste: 3, einig: 2 }], ['wut', 'Laut Alarm schlagen', 'Spaltet', 0, { geste: -1, pol: 3.5, hitze: 9, einig: 3 }]], ton: { a: 'wut', n: 'anzeige', f: 'anzeige' }, ki: { anzeige: 1.4, neu: 1, wut: .2 } },
    { titel: 'Störer bei eurem Auftritt', text: 'In {l} pfeifen und schreien Gegner so laut, dass kaum jemand etwas versteht.', o: [['reden', 'Mit ihnen das Gespräch suchen', '', 8, { geste: 5, glaub: 1.5 }], ['ruhig', 'Unbeirrt weiterreden', '', 0, { geste: 1.5 }], ['zurueck', 'Zurückbrüllen', 'Eure Fans feiern es, andere nicht', 0, { geste: -3.5, pol: 4, hitze: 12 }]], ton: { a: 'zurueck', n: 'reden', f: 'ruhig' }, ki: { reden: 1.4, ruhig: 1, zurueck: 0 } },
    { titel: 'Shitstorm gegen euch', text: 'Zehntausende wütende Kommentare, seit gestern Abend werden es immer mehr.', o: [['sach', 'Eine Sache nach der anderen erklären', '', 5, { geste: 2.5, glaub: 1 }], ['aus', 'Aussitzen', '', 0, { geste: -4 }], ['fans', 'Eure Fans dagegenhalten lassen', 'Kann ausarten', 0, { geste: 0, pol: 4, hitze: 14, ex: 2 }]], ton: { a: 'fans', n: 'sach', f: 'sach' }, ki: { sach: 1.6, aus: .4, fans: 0 } },
    { titel: 'Angriff auf euer Büro', text: 'In {l} sind Scheiben eingeworfen worden. Verletzt wurde niemand.', o: [['ruhe', 'Zur Ruhe aufrufen', '', 0, { geste: 6, glaub: 2.5, geld: -8 }], ['alle', 'Alle Parteien um Solidarität bitten', '', 4, { geste: 5, rel: 6, geld: -8 }], ['schuld', 'Der Konkurrenz die Schuld geben', 'Spaltet', 0, { geste: -5, pol: 4.5, rel: -6, hitze: 10, geld: -8 }]], ton: { a: 'schuld', n: 'ruhe', f: 'ruhe' }, ki: { ruhe: 1.4, alle: 1.2, schuld: -.5 } },
    { titel: 'Falsches Bild von euch geht um', text: 'Ein gefälschtes Foto eurer Spitze wird tausendfach geteilt.', o: [['klar', 'Die Fälschung nachweisen', '8 T€', 0, { geld: -8, geste: 4 }], ['lachen', 'Mit Humor nehmen', '', 0, { geste: 1, glueck: 6 }], ['nix', 'Nicht beachten', '', 0, { geste: -5 }]], ton: { a: 'klar', n: 'lachen', f: 'klar' }, ki: { klar: 1.6, lachen: .8, nix: 0 } },
  ],
  fans: [
    { titel: 'Eure Anhänger gehen zu weit', text: 'Im Netz bedrohen einige von ihnen Leute, die anders denken.', o: [['klar', 'Klar verurteilen', 'Kostet harte Anhänger', 0, { geste: 4, glaub: 2, pol: -3, hitze: -30, ex: -5 }], ['still', 'Nichts dazu sagen', '', 0, { geste: -5, ex: 7, hitze: 4 }], ['feuer', 'Sie sind eben wütend, und das zu Recht', 'Heizt weiter an', 0, { geste: -5, pol: 5, hitze: 18, ex: 15 }]], ton: { a: 'feuer', n: 'klar', f: 'klar' }, ki: { klar: 1.8, still: .3, feuer: -1 } },
    { titel: 'Treue Anhänger wollen helfen', text: 'Ein Fanclub sammelt für euch und fragt, was er damit machen soll.', o: [['geld', 'In den Wahlkampf stecken', '', 0, { geld: 45, hitze: 3 }], ['gut', 'An ein Kinderheim spenden', '', 0, { geste: 7, glaub: 1 }], ['demo', 'Eine große Fandemo planen', 'Bringt Stimmung, reizt aber Gegner', 0, { pol: 4, hitze: 10, einig: 4 }]], ton: { a: 'demo', n: 'gut', f: 'geld' }, ki: { geld: 1.2, gut: 1.2, demo: .3 } },
  ],
  fluegel: [
    { titel: 'Hetzrede in den eigenen Reihen', text: 'Ein Kreisvorsitzender aus {l} hat auf einer Feier die Demokratie verhöhnt. Es gibt ein Video.', o: [['raus', 'Aus der Partei ausschließen', 'Kostet Geschlossenheit', 0, { einig: -6, geste: 4, glaub: 2, ex: -7 }], ['ruege', 'Mit einer Rüge davonkommen lassen', '', 0, { einig: -1, geste: -3, ex: 5 }], ['decken', 'Sich vor ihn stellen', 'Der Verfassungsschutz sieht hin', 0, { einig: 4, geste: -8, pol: 4, hitze: 8, ex: 17 }]], ton: { a: 'decken', n: 'ruege', f: 'raus' }, ki: { raus: 1.8, ruege: .8, decken: -1 } },
    { titel: 'Radikaler Flügel macht Druck', text: 'Eine Gruppe in eurer Partei will härtere Töne und droht mit Abspaltung.', o: [['kante', 'Klare Grenze ziehen', 'Ein paar gehen', 0, { einig: -5, mitgl: -.03, glaub: 2, ex: -8 }], ['reden', 'Lange mit ihnen reden', '', 12, { einig: 4, ex: 1 }], ['nach', 'Ihnen nachgeben', 'Macht euch radikaler', 0, { einig: 9, pol: 4, hitze: 12, ex: 14, geste: -3 }]], ton: { a: 'nach', n: 'reden', f: 'kante' }, ki: { kante: 1.4, reden: 1.4, nach: -.8 } },
    { titel: 'Gewaltaufruf in einem Chat', text: 'In einer Gruppe eurer Mitglieder schreibt jemand von Umsturz. Journalisten haben die Nachrichten.', o: [['anzeige', 'Selbst zur Polizei gehen', '', 0, { geste: 6, glaub: 2.5, einig: -3, ex: -9 }], ['einzel', 'Von einem Einzelfall sprechen', '', 0, { geste: -5, glaub: -2, ex: 7 }], ['presse', 'Die Journalisten angreifen', 'Verschärft alles', 0, { geste: -9, pol: 5, hitze: 10, ex: 15 }]], ton: { a: 'presse', n: 'einzel', f: 'anzeige' }, ki: { anzeige: 1.8, einzel: .5, presse: -1 } },
  ],
  mp: [
    { titel: '{mp} widerspricht euch', text: 'Regierungschef in {l}, eure Partei, aber öffentlich gegen euren Kurs.', o: [['intern', 'Unter vier Augen klären', '', 9, { einig: 3 }], ['lassen', 'Laufen lassen, das Land kommt zuerst', '', 0, { mp: 6, einig: -4 }], ['hart', 'Öffentlich zurechtweisen', '', 0, { mp: -10, einig: 3, geste: -2 }]], ton: { a: 'hart', n: 'intern', f: 'lassen' }, ki: { intern: 1.4, lassen: .8, hart: 0 } },
    { titel: 'Alle loben {mp}', text: 'In {l} läuft es rund, und Zeitungen fragen, ob das nicht jemand fürs Kanzleramt wäre.', o: [['nutzen', 'Gemeinsam auftreten', '', 6, { geste: 6, mp: 3 }], ['danke', 'Sich freuen und weitermachen', '', 0, { mp: 2, einig: 2, geste: 1 }], ['neid', 'Kleinreden', '', 0, { einig: -6, mp: -5, geste: -3 }]], ton: { a: 'neid', n: 'nutzen', f: 'danke' }, ki: { nutzen: 1.6, danke: 1, neid: -2 } },
    { titel: 'Affäre um {mp}', text: 'In {l} geht es um einen Auftrag für einen alten Bekannten.', o: [['ruecktritt', 'Zum Rücktritt drängen', 'Jemand Neues muss sich beweisen', 0, { mpneu: 1, glaub: 2, einig: -3, geste: 1 }], ['auf', 'Erst einmal aufklären', '', 0, { mp: -9, geste: -2 }], ['schutz', 'Voll dahinterstellen', '', 0, { mp: -3, glaub: -4, geste: -5, einig: 3 }]], ton: { a: 'schutz', n: 'auf', f: 'ruecktritt' }, ki: { ruecktritt: .8, auf: 1.4, schutz: -.4 } },
  ],
};
// Was einzelnen Menschen auf der Seele liegt: links die Sicht mit Wunsch nach mehr Schutz und Staat, rechts die mit Wunsch nach weniger
const SORGE = {
  steuern: ['Ich arbeite voll, und am Monatsende bleibt nichts. Die mit den großen Vermögen merken davon gar nichts.', 'Von jedem Euro geht die Hälfte weg. Irgendwann lohnt sich das Arbeiten nicht mehr.'], sozial: ['Meine Rente reicht nicht bis zum Monatsende. Das kann doch nicht sein nach all den Jahren.', 'Ich stehe jeden Morgen um fünf auf. Andere bekommen fast das Gleiche, ohne zu arbeiten.'],
  klima: ['Mein Enkel fragt mich, ob es später noch Wälder gibt. Ich weiß nicht, was ich sagen soll.', 'Erst soll ich die Heizung tauschen, dann das Auto. Wer bezahlt mir das?'], migration: ['Meine Kollegin soll nach neun Jahren gehen. Dabei hält sie hier den Laden am Laufen.', 'In der Klasse meiner Tochter kommt keiner mehr hinterher. Das ist zu viel auf einmal.'],
  sicherheit: ['Überall Kameras. Ich will nicht, dass der Staat alles über mich weiß.', 'Abends nehme ich den Umweg, weil ich mich am Bahnhof nicht mehr sicher fühle.'], wohnen: ['Zweihundert Bewerbungen, keine Wohnung. Wir leben zu viert auf 55 Quadratmetern.', 'Ich würde ja bauen, aber bei den Vorschriften verliert man den Verstand.'],
  eu: ['Ohne Europa wären wir doch alle allein. Warum reden das immer alle schlecht?', 'Brüssel entscheidet, und wir im Betrieb dürfen dann Formulare ausfüllen.'], verteidigung: ['Mein Sohn ist achtzehn. Ich will nicht, dass er in einen Krieg muss.', 'Wir können uns nicht einmal selbst verteidigen. Das macht mir Sorgen.'],
};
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
export function ausTabelle(S, p, art, r, x = {}) { // Ereignis aus der Tabelle EVT
  const T = EVT[art], i = x.i ?? Math.floor(r() * T.length), V = T[i], l = x.l || w(r, LK), mp = S.states[l].mp?.name, f = t => t.replace('{l}', LAENDER[l].name).replace('{mp}', mp || '');
  return { id: id(S), art, i, l: /\{l\}|\{mp\}/.test(V.titel + V.text) ? l : null, titel: f(V.titel), text: f(V.text), frist: art === 'mp' ? 2 : 1, ki: V.ki, opts: V.o.map(([k, label, hin, kraft]) => O(k, label, { ...(hin ? { hin } : {}), ...(kraft ? { kraft } : {}) })) };
}
export function buerger(S, p, l, r) { // Ein einzelner Mensch aus der simulierten Bevölkerung spricht euch an
  const M = menschen(S), L = []; for (let i = 0; i < LEUTE; i++) if (M[i].l === l) L.push(i); const i = w(r, L), m = M[i], n = wer(S, i), ti = gew(r, TK.map((t, k) => [k, m.s[k] ** 2])), t = TK[ti], x = Math.round(m.x[ti] * 2) / 2;
  return { id: id(S), art: 'buerger', wer: i, t, x: Math.max(1, Math.min(5, Math.round(x))), l, titel: `${n.name}, ${n.al}, ${n.um}`, text: `„${SORGE[t][x > 3 ? 1 : 0]}“`, merk: m.k > .7 ? 'Wirkt misstrauisch' : m.k < .35 ? 'Hört offen zu' : m.i > .7 ? 'Kennt sich gut aus' : 'Schaut euch fragend an', frist: 1, ki: { zu: 1.4, plan: 1.2, ver: .4, ehrlich: .8 }, opts: [O('zu', 'Nachfragen und zuhören', { kraft: 5 }), O('plan', 'Den eigenen Plan erklären'), O('ver', 'Genau das versprechen, was gewünscht ist', { hin: Math.abs(x - p.pos[t]) >= 1 ? 'Widerspricht eurem Programm' : 'Passt zu eurem Programm' }), O('ehrlich', 'Ehrlich sagen, wo ihr anders denkt')] };
}
export function eigenes(S, p, r, nur) { // Ereignis nur für eine Partei. nur: genau diese Art
  const reg = S.gov && (S.gov.kanzler === p.id || S.gov.partner.includes(p.id)), R = S.parties.filter(q => q !== p), L = [];
  const reif = (p.leichen || []).find(x => S.woche >= x.ab);
  L.push(['patzer', p.kraft < 45 ? (45 - p.kraft) * .09 * (p.profil === 'medien' ? .4 : 1) : 0], ['vorwurf', reif ? 5 : .35], ['streit', Math.max(.2, (64 - p.einig) * .07)], ['zusage', 1.2], ['koal', S.restW < 16 && R.some(q => q.poll > 4 && !(p.aus || {})[q.id]) ? .9 : 0]);
  const land = LK.filter(l => S.states[l].holder === p.id && S.states[l].mp); L.push(['mp', land.length && !S.regime ? .5 + .12 * land.length : 0], ['fluegel', .4 + (p.hitze || 0) * .012 + (p.ex || 0) * .006], ['fans', (p.fans || 0) * .035 + Math.max(0, (p.hitze || 0) - 20) * .05]);
  const art = nur || gew(r, L), l = w(r, LK); if (EVT[art]) return ausTabelle(S, p, art, r, art === 'mp' ? { l: w(r, land) } : art === 'fans' && (p.hitze || 0) > 25 ? { i: 0 } : {});
  if (art === 'patzer') { const [titel, text] = w(r, PATZER); return { id: id(S), art, titel, text, frist: 1, opts: [O('zu', 'Offen korrigieren'), O('lachen', 'Mit Humor nehmen'), O('lenken', 'Schnell das Thema wechseln')] }; }
  if (art === 'vorwurf') { const V = reif?.v ? VORWURF[reif.v - 1] : w(r, VORWURF), wahr = reif ? true : r() < .6; if (reif) p.leichen = p.leichen.filter(x => x !== reif); return { id: id(S), art, titel: V[0], text: V[1].replace('{l}', LAENDER[l].name), t: V[2], schwer: Math.round((.35 + r() * .45 + (reif?.mal || 0) * .2) * 100) / 100, wahr, mal: reif?.mal || 0, frist: 1, opts: [O('sorry', 'Um Entschuldigung bitten'), O('klaeren', 'Aufklären und Konsequenzen ziehen', { hin: 'Kostet Geschlossenheit' }), O('leugnen', 'Alles abstreiten', { hin: 'Riskant, falls etwas dran ist' }), O('kampagne', 'Von einer Kampagne gegen euch sprechen')] }; }
  if (art === 'streit') { const t = w(r, [...p.focus, ...TK]), d = p.pos[t] >= 4 ? -1 : p.pos[t] <= 2 ? 1 : r() < .5 ? -1 : 1; return { id: id(S), art, t, l, neu: p.pos[t] + d, titel: `Krach um ${TOPICS[t].name}`, text: `Der Landesverband ${LAENDER[l].name} will einen anderen Kurs: „${TOPICS[t].scale[p.pos[t] + d - 1]}“.`, frist: 2, opts: [O('reden', 'Selbst hinfahren und reden', { kraft: 12 }), O('linie', 'Auf den Kurs einschwören'), O('komp', 'Dem Landesverband entgegenkommen', { hin: 'Ändert euer Programm' }), O('debatte', 'Offen darüber streiten')] }; }
  if (art === 'zusage') { const g = w(r, GK), G = GROUPS[g], t = gew(r, TK.map(t => [t, G.sal[t] ** 2])), x = Math.max(1, Math.min(5, r() < .5 ? p.pos[t] + Math.floor(r() * 3) - 1 : Math.round(G.ideal[t] + (r() - .5) * 1.4))); return { id: id(S), art, t, g, x, titel: `${VERBAND[g]} will eine Zusage`, text: `Gefordert wird: „${TOPICS[t].scale[x - 1]}“.`, frist: 2, opts: [O('ja', 'Zusagen', { hin: Math.abs(x - p.pos[t]) >= 1 ? 'Widerspricht eurem Programm' : 'Passt zu eurem Programm' }), O('nein', 'Ehrlich ablehnen'), O('vage', 'Freundlich ausweichen')] }; }
  const q = w(r, R.filter(q => q.poll > 4 && !(p.aus || {})[q.id])); return { id: id(S), art: 'koal', q: q.id, titel: `Mit ${q.short} regieren?`, text: 'Im Interview will man eine klare Antwort von euch.', frist: 1, opts: [O('aus', 'Klar ausschließen', { hin: 'Ein späterer Bruch kostet viel Vertrauen' }), O('offen', 'Offen lassen'), O('werben', 'Dafür werben')] };
}
export const kritikEreignis = (S, p, q, t) => ({ id: id(S), art: 'kritik', q: q.id, t, titel: `${q.short} kritisiert euch`, text: `Es geht um ${TOPICS[t].name}. Die Medien fragen nach eurer Antwort.`, frist: 1, opts: [O('sach', 'Sachlich richtigstellen'), O('konter', 'Zurückschlagen'), O('still', 'Nicht darauf eingehen')] });

// Antwort auswerten. H: {r, glaub(p,d), einig(p,d), komp(p,t,d), kraft(p,d), land(ind), macht(p)}
export function antworte(S, p, ev, { k, text }, H) {
  const r = H.r, B = (x = {}, t = ev.t) => wirke(S, { p: p.id, t, kanal: 'tv', reich: .55 * H.macht(p) + .1, r, ...x }, false, r), kanzler = S.gov && S.parties.find(q => q.id === S.gov.kanzler), reg = S.gov && (S.gov.kanzler === p.id || S.gov.partner.includes(p.id));
  let v = null; if (k === 'text') { v = verstehe(text, S.parties, p.id); if (v.leer) k = ev.opts?.at(-1)?.k || 'still'; }
  const zu = (E, titel) => ({ E, titel }); if (v?.ex) { exPlus(S, p, 24 * v.ex, 'Eigene Worte'); H.glaub(p, -5 * v.ex); polar(S, p.id, 5 * v.ex); p.hitze = Math.min(100, (p.hitze || 0) + 20 * v.ex); }
  if (EVT[ev.art]) {
    const V = EVT[ev.art][ev.i]; if (v) k = v.ex || v.art.angriff > .3 || v.art.persoenlich || v.art.laut > .5 ? V.ton.a : v.art.naehe > .3 || v.sorry ? V.ton.n : V.ton.f; const o = V.o.find(x => x[0] === k), e = o ? o[4] : { geste: -5 }, st = S.states[ev.l], gutw = v ? 1 + .3 * v.art.naehe + .2 * v.art.fakten : 1;
    if (e.geld) p.money += e.geld; if (e.glaub) H.glaub(p, e.glaub); if (e.einig) H.einig(p, e.einig); if (e.mitgl) p.members = Math.round(p.members * (1 + e.mitgl)); if (e.pol) polar(S, p.id, e.pol); if (e.hitze) p.hitze = Math.max(0, Math.min(100, (p.hitze || 0) + e.hitze)); if (e.ex) exPlus(S, p, e.ex, ev.art === 'fans' ? 'Eigene Anhänger' : 'Radikale in der Partei'); if (e.rel) for (const q of S.parties) if (q !== p) H.rel(p, q, e.rel); if (st?.mp && st.holder === p.id) { if (e.mp) st.mp.pop = Math.max(12, Math.min(88, st.mp.pop + e.mp)); if (e.mpneu) H.mpneu(p, ev.l); }
    let g = (e.geste || 0) * (e.geste > 0 ? gutw : 1); if (e.glueck) g = r() < .55 ? e.glueck : -4; return zu(geste(S, p.id, g || .01, { r, l: ev.art === 'mp' ? ev.l : undefined, w: g < -.5 ? (e.pol ? 'hetze' : 'kalt') : e.pol > 2 ? 'wut' : e.pol < 0 ? 'recht' : 'geste' }), o ? o[1] : 'Keine Reaktion');
  }
  if (ev.art === 'buerger') {
    const m = menschen(S)[ev.wer], d = Math.abs(m.x[TK.indexOf(ev.t)] - (v?.pos ?? p.pos[ev.t])), ko = p.komp[ev.t] / 55; let x; if (k === 'nix') return zu(geste(S, p.id, -3, { l: ev.l, w: 'kalt', r }), 'Stehen gelassen');
    if (v) { x = 5 * (v.art.naehe * .8 + v.art.fakten * (m.i - .1) + v.art.versprechen * (.7 - 1.3 * m.k) - v.art.angriff * .5 - v.art.persoenlich * 3 - v.art.laut) + 5 * (.7 - d / 1.7) * (v.pos != null ? 1 : .4) * v.kraft; if (v.t && v.t !== ev.t) x -= 3; }
    else if (k === 'zu') { x = 7.5 * (1.25 - m.k * .8); H.komp(p, ev.t, 1.2); } else if (k === 'plan') x = 10 * (1 - d / 1.5) * ko * (.6 + m.i * .6); else if (k === 'ver') { x = 11 * (1 - m.k * 1.35); const u = Math.abs(ev.x - p.pos[ev.t]); if (u >= 1) H.glaub(p, -2 * u); p.wort = [...(p.wort || []), { t: ev.t, pos: ev.x, text: `${TOPICS[ev.t].scale[ev.x - 1]}`, w: S.woche, v: 1 }].slice(-10); } else { x = d < 1 ? 3 : -3 + 9 * m.k; H.glaub(p, 1.4); }
    x = Math.max(-10, Math.min(12, x)); const E = geste(S, p.id, x * 1.5, { l: ev.l, halt: .5, reich: .75, r, w: x > 0 ? 'nah' : 'kalt' }); geste(S, p.id, x * .55, { g: m.g, halt: .4, r }); if (r() < .3) { geste(S, p.id, x * .5, { r }); E.netz = 1; } const n = wer(S, ev.wer), L = x > 5 ? ['Das hätte ich nicht gedacht. Ihr habt meine Stimme.', 'So hat mir noch keiner zugehört.'] : x > 1 ? ['Na gut, ich denke darüber nach.', 'Das klingt zumindest vernünftig.'] : x > -2 ? ['Aha. Überzeugt hat mich das nicht.', 'Das sagen alle.'] : ['Ihr habt mir gar nicht zugehört.', 'Genau deshalb wähle ich euch nicht.']; E.zitat = { name: n.name, al: n.al, um: n.um, l: n.l, gut: x > 1, text: L[Math.floor(r() * 2)] }; E.sum = x / 6; return zu(E, x > 5 ? 'Überzeugt!' : x > 1 ? 'Ein gutes Gespräch' : x > -2 ? 'Nicht überzeugt' : 'Das ging schief');
  }
  if (ev.art === 'vs') {
    if (v) k = v.ex || v.art.angriff > .3 ? 'opfer' : v.sorry || /ausschließ|rauswerf|keinen platz|trennen uns|distanz/i.test(text) ? 'kante' : /klag|gericht/i.test(text) ? 'klage' : 'still';
    if (k === 'kante') { exPlus(S, p, -20); H.einig(p, -7); polar(S, p.id, -4); p.members = Math.round(p.members * .97); p.hitze = 0; return zu(geste(S, p.id, 7, { r, w: 'sorry' }), 'Klare Grenze gezogen'); }
    if (k === 'klage') { H.klage(p); return zu(geste(S, p.id, 1, { r, w: 'zweifel' }), 'Klage eingereicht'); }
    if (k === 'opfer') { exPlus(S, p, 9, 'Eigene Worte'); H.glaub(p, -3); H.einig(p, 5); p.hitze = Math.min(100, (p.hitze || 0) + 15); polar(S, p.id, 6); return zu(geste(S, p.id, -3, { r, w: 'hetze' }), 'Von Verfolgung gesprochen'); }
    H.glaub(p, -2); return zu(geste(S, p.id, -5, { r, w: 'kalt' }), 'Geschwiegen');
  }
  if (ev.art === 'regbild' || ev.art === 'junior') { if (v || k === 'nix' || k === 'still') k = ev.opts[0].k; return zu(H.regbild(p, ev, k), ev.art === 'junior' ? k === 'ja' ? 'Ihr regiert mit' : 'Ihr bleibt draußen' : 'Landesregierung steht'); }
  if (ev.art === 'bruchk') { if (v) k = v.art.angriff > .3 ? 'mahnen' : 'mit'; if (k === 'raus') { H.austritt(p); H.glaub(p, 4); return zu(geste(S, p.id, 7, { r, w: 'recht' }), 'Aus Protest gegangen'); } if (k === 'mahnen') { H.druck(5); return zu(geste(S, p.id, 2, { r, w: 'recht' }), 'Öffentlich gewarnt'); } exPlus(S, p, 6, 'Angriff auf den Rechtsstaat mitgetragen'); H.glaub(p, -5); return zu(geste(S, p.id, -8, { r, w: 'extrem' }), 'Weiter mitgemacht'); }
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
