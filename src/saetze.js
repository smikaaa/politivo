// Politivo – fertige Sätze zum Antippen. Für jede Partei gleich gebaut: Der Plan kommt wörtlich aus dem eigenen Programm, alles andere ist für alle gleich.
import { TOPICS } from './data.js';

// Fünf Arten zu reden. teile: Bausteine, wie sie bei den Menschen wirken. gut: wen das besonders anspricht
export const STIL = {
  nah: { name: 'Nahbar', ico: 'herz', teile: ['geschichte', 'fakten', 'wir'], kurz: 'Kommt fast überall an.' },
  klar: { name: 'Sachlich', ico: 'daten', teile: ['fakten', 'geschichte', 'fakten'], kurz: 'Stark bei Leuten, die sich auskennen.' },
  mut: { name: 'Mut machen', ico: 'glaub', teile: ['geschichte', 'hoffnung', 'versprechen'], kurz: 'Zieht viele mit. Versprechen merken sich die Leute.' },
  kampf: { name: 'Angreifen', ico: 'kritik', teile: ['geschichte', 'angriff', 'fakten'], kurz: 'Nimmt dem Gegner Stimmen, kostet etwas Sympathie.' },
  wut: { name: 'Wut', ico: 'stimmung', teile: ['sorge', 'angriff', 'versprechen'], kurz: 'Fans jubeln, andere werden zu Gegnern. Macht radikaler.' },
};

const G = { // Was jemand vor Ort erzählt. Beschreibt nur das Problem, keine Richtung
  steuern: ['Ein Handwerksmeister in {l} hat mir seine Abrechnung gezeigt. Am Monatsende bleibt kaum etwas übrig.', 'Eine Verkäuferin aus {l} sagte mir: Ich arbeite voll, und trotzdem wird es jeden Monat knapp.', 'In {l} traf ich ein junges Paar mit einem kleinen Café. Die Steuererklärung kostet sie ganze Wochenenden.', 'Ein Familienvater aus {l} hat mir vorgerechnet, was von seiner Lohnerhöhung übrig bleibt: fast nichts.'],
  sozial: ['Eine Rentnerin aus {l} hat 41 Jahre gearbeitet. Am Monatsende muss sie trotzdem jeden Einkauf durchrechnen.', 'In {l} habe ich eine Pflegerin nach ihrer Nachtschicht getroffen. Sie war allein für 30 Menschen da.', 'Ein Vater aus {l} hat mir erzählt, wie lange er auf einen Kitaplatz wartet.', 'In {l} sagte mir ein Mann, der seine Mutter pflegt: Ich schaffe das nicht mehr allein.'],
  klima: ['Eine Bäckerin aus {l} hat mir ihre Stromrechnung gezeigt. Sie hat sich in zwei Jahren verdoppelt.', 'In {l} sagte mir eine Familie, dass sie im Winter nur noch ein Zimmer heizt.', 'Ein Landwirt aus {l} zeigte mir seine Felder. Erst kam die Dürre, dann das Hochwasser.', 'Ein Betriebsleiter aus {l} fragte mich, ob er 2030 noch bezahlbaren Strom bekommt.'],
  migration: ['Eine Bürgermeisterin aus {l} sagte mir: Uns fehlen Plätze, Lehrkräfte und vor allem ein Plan.', 'In {l} habe ich einen Betrieb besucht, der seit einem Jahr niemanden findet.', 'Eine Lehrerin aus {l} hat mir von ihrer Klasse erzählt. Sie macht das großartig, aber sie ist allein.', 'Ein Ehrenamtlicher aus {l} sagte mir: Seit Jahren warten wir auf klare Regeln.'],
  sicherheit: ['Eine Verkäuferin aus {l} geht nach der Spätschicht nicht mehr gern allein nach Hause.', 'Ein Polizist aus {l} hat mir seine Überstunden gezeigt. Es sind mehr als 400.', 'In {l} ist bei einem älteren Ehepaar eingebrochen worden. Sie schlafen seitdem schlecht.', 'Eine Ladenbesitzerin aus {l} hat in diesem Jahr schon drei Anzeigen geschrieben. Gehört hat sie nichts.'],
  wohnen: ['In {l} traf ich eine junge Frau, die seit zwei Jahren eine Wohnung sucht.', 'Eine Familie aus {l} lebt zu viert auf 55 Quadratmetern. Auf 200 Bewerbungen kam keine Zusage.', 'Ein Rentner aus {l} würde gern kleiner wohnen. Aber jede kleinere Wohnung wäre teurer.', 'Ein Bauleiter aus {l} hat mir einen Antrag gezeigt. Er wartet seit 14 Monaten auf den Stempel.'],
  eu: ['Eine Spediteurin aus {l} hat mir erzählt, wie viele Formulare sie für eine einzige Fahrt braucht.', 'In {l} habe ich einen Betrieb besucht, der jede zweite Maschine ins Ausland verkauft.', 'Ein Student aus {l} fragte mich: Wer entscheidet das eigentlich alles, und wo?', 'Ein Landwirt aus {l} sagte mir: Die Regeln ändern sich schneller, als ich säen kann.'],
  verteidigung: ['Eine Soldatin aus {l} hat mir gesagt, worauf ihre Einheit seit Monaten wartet: auf einfachstes Material.', 'In {l} fragte mich eine Mutter, ob ihre Kinder in Frieden aufwachsen.', 'Ein Feuerwehrmann aus {l} sagte mir: Für den Ernstfall sind wir nicht vorbereitet.', 'In {l} habe ich mit Schülern gesprochen. Der Krieg in Europa macht ihnen Sorgen.'],
};
const P = ['Unser Weg ist klar: {plan}.', 'Wir wissen, was zu tun ist: {plan}.', 'So steht es in unserem Programm: {plan}.', 'Unser Vorschlag liegt auf dem Tisch: {plan}.'];
const F = ['Drei Schritte, ein fester Zeitplan, und jedes halbe Jahr legen wir offen, was erledigt ist.', 'Der erste Schritt kommt noch in diesem Jahr, und wir sagen auch, was er kostet.', 'Das ist durchgerechnet. Die Zahlen stehen für alle offen im Netz.', 'Wir fangen dort an, wo es am meisten bringt, und prüfen nach zwölf Monaten, ob es wirkt.'];
const H = ['Ich habe hier so viele Menschen getroffen, die anpacken. Damit können wir viel schaffen.', 'Es geht besser. Andere Länder haben es vorgemacht, und wir können das auch.', 'Wer hier zuhört, merkt schnell: Die Ideen sind da. Es fehlt nur der Mut, anzufangen.', 'Dieses Land hat schon Schwierigeres geschafft. Darauf dürfen wir ruhig stolz sein.'];
const V = ['Wir versprechen nicht alles. Aber das hier versprechen wir: Wir bleiben dran, bis es erledigt ist.', 'Darauf könnt ihr uns festlegen. Kommt in einem Jahr wieder und fragt nach.', 'Mein Wort gilt: Das wird eines unserer ersten Gesetze.', 'Wir werden das umsetzen. Und wenn es hakt, erfahrt ihr es von uns zuerst.'];
const W = ['Schön, dass ihr da seid, {l}. Lasst uns das gemeinsam anpacken.', 'Redet mit euren Nachbarn, geht wählen und macht mit. Zusammen bekommen wir das hin.', 'Dafür brauchen wir eure Stimme, {l}. Packen wir es an.', 'Wir hören zu, wir kommen wieder, und wir halten zusammen. Danke, {l}.'];
const A = ['{q} hatte lange genug Zeit. Passiert ist bei diesem Thema viel zu wenig.', '{q} redet viel über dieses Problem. Gelöst hat es das bisher nicht.', '{q} sagt bis heute nicht, wann sich hier endlich etwas ändert.', '{q} schiebt das seit Monaten vor sich her. So kann es nicht weitergehen.'];
const S = ['Viele hier haben es satt, immer nur vertröstet zu werden. Und sie haben recht damit.', 'Seit Jahren wird geredet, und es wird nur schlimmer. Irgendwann reicht es.', 'Wer morgens früh aufsteht, fühlt sich hier im Stich gelassen. Das macht wütend, zu Recht.'];
const BAU = { geschichte: null, fakten: null, wir: W, hoffnung: H, versprechen: V, angriff: A, sorge: S };

const zahl = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
const nimm = (L, saat) => L[zahl(saat) % L.length];
const plan = (t, pos) => TOPICS[t].scale[Math.max(1, Math.min(5, Math.round(pos))) - 1];
const setze = (s, o) => s.replaceAll('{l}', o.land || 'der Region').replaceAll('{q}', o.gegen || 'Die Regierung').replaceAll('{plan}', o.plan);

// Eine ganze Rede als Liste von Sätzen: [Art, Satz]. saat: andere Zahl, andere Worte
const NAMEN = { union: 'Die Union', afd: 'Die AfD', spd: 'Die SPD', gruene: 'Die Partei der Grünen', linke: 'Die Linke', bsw: 'Das BSW', fdp: 'Die FDP', fw: 'Die Partei der Freien Wähler', volt: 'Volt', tier: 'Die Tierschutzpartei' };
export const mitArtikel = q => q ? NAMEN[q.key] || `Die Partei ${q.short}` : null;
export function redeSaetze({ stil, teile, t, pos, land, gegen, saat = 0 }) {
  const T = STIL[stil]?.teile || teile || STIL.nah.teile, o = { land, gegen, plan: plan(t, pos) }, L = []; let hatPlan = false;
  T.forEach((typ, i) => { const s = `${saat}|${t}|${typ}|${i}|${land}`; if (typ === 'geschichte') L.push([typ, setze(nimm(G[t], s), o)]); else if (typ === 'fakten') { L.push([typ, hatPlan ? nimm(F, s) : setze(nimm(P, s), o)]); hatPlan = true; } else L.push([typ, setze(nimm(BAU[typ], s), o)]); });
  if (!hatPlan) L.splice(L.length - 1, 0, ['plan', setze(nimm(P, saat + t), o)]); if (T.at(-1) !== 'wir') L.push(['schluss', setze(nimm(W, saat + 'x' + land), o)]); return L;
}
// Ein Satz für Presse, Talkshow und Netz
export function kernsatz({ ton = 'sach', t, pos, gegen, saat = 0 }) {
  const o = { land: 'Deutschland', gegen, plan: plan(t, pos) }, s = saat + '|' + t + ton;
  return ton === 'kritik' ? `${setze(nimm(A, s), o)} Wir wollen: ${o.plan}.` : ton === 'nah' ? `Wir haben den Menschen zugehört. ${setze(nimm(P, s), o)}` : `${setze(nimm(P, s), o)} ${nimm(F.slice(0, 2), s)}`;
}
// Vorschläge für alles, was man selbst schreiben kann. t: Thema der Frage, art: Art des Ereignisses
const R = {
  vorwurf: ['Das war unser Fehler, dafür entschuldigen wir uns. Wir legen jetzt alles offen.', 'Das stimmt nicht. Wir legen alle Unterlagen auf den Tisch, damit sich jeder selbst ein Bild machen kann.', 'Wir klären das bis Freitag auf und sagen dann offen, was passiert ist.'],
  krise: ['Unsere Gedanken sind bei den Menschen vor Ort. Sie brauchen jetzt schnelle Hilfe, keine Reden.', 'Wir fahren hin, hören zu und helfen, wo wir können.', 'Jetzt zählen drei Dinge: helfen, aufklären und dafür sorgen, dass es nicht wieder passiert.'],
  streit: ['Wir streiten in der Sache, aber wir gehen gemeinsam weiter.', 'Beide Seiten haben gute Gründe. Wir entscheiden das zusammen und halten uns dann daran.', 'Darüber reden wir intern, und zwar noch diese Woche.'],
  patzer: ['Das war mein Fehler. Danke für den Hinweis, richtig ist es natürlich anders.', 'Darüber muss ich selbst lachen. Weiter geht es mit der Sache.'],
  buerger: ['Danke, dass Sie mir das erzählen. Ich verstehe Ihre Sorgen und nehme das mit.', 'Ich will ehrlich sein: Da denken wir anders. Aber ich höre Ihnen gern zu.'],
  bewegung: ['Respekt, dass ihr auf die Straße geht. Wir hören euch zu, auch wenn wir nicht in allem einig sind.', 'Wir setzen uns mit euch an einen Tisch und sagen offen, was geht und was nicht.'],
  wort: ['Dafür brauchen wir mehr Stimmen. Der Plan steht und ist konkret.', 'Das dauert länger, als wir dachten. Das sagen wir offen.'],
  sonst: ['Wir hören zu, prüfen das genau und melden uns mit einer klaren Antwort.', 'Das nehmen wir ernst und kümmern uns gemeinsam darum.', 'Dazu haben wir eine klare Haltung und stehen dazu.'],
};
export function vorschlaege({ art, t, pos, saat = 0 }) {
  const L = [...(R[art] || R.sonst)]; if (t && pos && !['vorwurf', 'streit', 'patzer', 'wort'].includes(art)) { const o = { plan: plan(t, pos) }, p = setze(nimm(P, saat + t), o); L.unshift(art === 'buerger' ? `Ich verstehe Sie gut. ${p}` : `${p} ${nimm(F.slice(0, 2), saat + t)}`); if (!art) L.splice(1, 0, `Wir haben den Menschen zugehört. ${p}`); } return L.slice(0, 3);
}
