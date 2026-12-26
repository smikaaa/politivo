// Politivo – Charakter einer Partei (neu in 8): was sie ausmacht, woher sie kommt, wer entscheidet, was sie nie tun würde. Jede Wahl hat eine starke und eine schwache Seite.
// w: Wirkung. k_<Kanal> und k_alle: Auftritte dort stärker, geld und spenden: Einnahmen, glaub/einig: wohin sich Vertrauen und Zusammenhalt einpendeln, kraft: Erholung je Woche, komp: wie schnell man euch mehr zutraut,
// mitgl: Mitglieder je Woche, g: bestimmte Gruppe, land: Aktionen vor Ort, feind: wie oft ihr angegriffen werdet, start: einmalig am Anfang
import { GROUPS, GROUP_KEYS as GK } from './data.js';
const C = (name, ico, text, gut, mies, w) => ({ name, ico, text, gut, mies, w });
export const CHAR = {
  art: { frage: 'Was für eine Partei seid ihr?', name: 'Art', o: {
    volk8: C('Volkspartei', 'leute', 'Ihr wollt für alle da sein.', 'Kommt überall etwas besser an', 'Viele Meinungen, mehr Streit', { k_alle: .035, einig: -7 }),
    beweg8: C('Bewegung', 'demo', 'Ihr kommt von der Straße.', 'Demos und Infostände wirken stärker, viele neue Mitglieder', 'Weniger Geld, im Fernsehen schwächer', { k_strasse: .14, k_stand: .1, mitgl: .003, geld: -.1, k_tv: -.05 }),
    prog8: C('Programmpartei', 'buch', 'Euch geht es um Inhalte.', 'Man traut euch schneller etwas zu', 'Im Internet und bei Show schwächer', { komp: .22, k_so: -.09, glaub: 1 }),
    protest8: C('Protestpartei', 'kritik', 'Ihr sagt, was euch nicht passt.', 'Im Netz stark, Fernsehauftritte sorgen für Aufsehen', 'Weniger Vertrauen, andere greifen euch öfter an', { k_so: .12, k_tv: .05, glaub: -3, feind: .3 }),
    region8: C('Heimatpartei', 'ort', 'Ihr denkt vom Ort her.', 'Alles vor Ort wirkt stärker', 'Bundesweit weniger sichtbar', { land: .12, k_tv: -.06, einig: 2 }),
  } },
  gruend: { frage: 'Woher kommt ihr?', name: 'Herkunft', o: {
    init8: C('Bürgerinitiative', 'verein', 'Angefangen hat alles mit einem Problem im Ort.', 'Menschen glauben euch eher', 'Anfangs kennt euch kaum jemand', { glaub: 2.5, start: { bekannt: -4 } }),
    abspalt8: C('Abspaltung', 'streit', 'Ihr wart einmal Teil einer anderen Partei.', 'Von Anfang an bekannt und mit Geld', 'Alte Streitereien gehen weiter', { einig: -5, start: { bekannt: 9, geld: 120 } }),
    werk8: C('Betriebe', 'industrie', 'Eure ersten Mitglieder standen am Band.', 'Industrie und Handwerk hören euch zu', 'Selbstständige sind vorsichtig', { g: { industrie: .14, selbst: -.1 } }),
    uni8: C('Hochschule', 'schulung', 'Ihr habt in einem Seminarraum angefangen.', 'Studierende mögen euch, man traut euch etwas zu', 'Auf dem Dorf wirkt ihr fremd', { g: { jung: .14, land: -.1 }, komp: .05 }),
    firma8: C('Unternehmen', 'selbst', 'Gegründet von Leuten mit eigenen Firmen.', 'Mehr Geld, Selbstständige hören zu', 'Menschen mit wenig Geld sind misstrauisch', { geld: .1, g: { selbst: .08, gering: -.1 } }),
  } },
  fuehr: { frage: 'Wer entscheidet bei euch?', name: 'Führung', o: {
    alle8: C('Alle Mitglieder', 'mitglieder', 'Wichtige Fragen entscheidet die Basis.', 'Starker Zusammenhalt', 'Die Spitze ist schneller erschöpft', { einig: 8, kraft: -1.4 }),
    stark8: C('Eine starke Spitze', 'stern', 'Eine Person gibt die Richtung vor.', 'Mehr Kraft für Auftritte', 'Weniger Zusammenhalt, wenn es schlecht läuft', { kraft: 2, einig: -6 }),
    team8: C('Ein Team', 'koepfe', 'Mehrere teilen sich die Arbeit.', 'Etwas mehr Kraft und mehr Können', 'Im Fernsehen fehlt das eine Gesicht', { kraft: 1, komp: .08, k_tv: -.05 }),
    land8: C('Die Landesverbände', 'karte', 'Jedes Land macht vieles selbst.', 'Vor Ort stärker', 'Es dauert, bis sich alle einig sind', { land: .09, einig: -4 }),
  } },
  geldq: { frage: 'Woher kommt euer Geld?', name: 'Geld', o: {
    beitr8: C('Beiträge', 'mitglieder', 'Eure Mitglieder zahlen, sonst niemand.', 'Mehr Vertrauen', 'Etwas weniger Geld', { glaub: 2, geld: -.05 }),
    klein8: C('Kleine Spenden', 'spenden', 'Viele geben wenig.', 'Im Netz stärker', 'Kommt nur, wenn ihr sichtbar seid', { k_so: .06, geld: .02, kraft: -.3 }),
    gross8: C('Große Spenden', 'gross', 'Wenige geben viel.', 'Deutlich mehr Geld', 'Weniger Vertrauen', { geld: .2, glaub: -4 }),
    offen8: C('Alles offen', 'offen', 'Jeder Euro steht im Internet.', 'Viel mehr Vertrauen', 'Mancher Spender bleibt weg', { glaub: 4.5, geld: -.12 }),
  } },
};
export const CK = Object.keys(CHAR);
// Rote Linien: Versprechen an euch selbst. Sie bringen Vertrauen, solange ihr euch daran haltet
export const LINIE = {
  spende8: { name: 'Nie Geld von Großspendern', bricht: ['gross', 'lobby', 'kauf'] }, fair8: { name: 'Nie unter die Gürtellinie', bricht: ['geruecht', 'belege', 'leak', 'spion', 'ruecktritt'] }, wut8: { name: 'Nie mit Wut werben', bricht: ['stimmung', 'mikro'] },
  schuld8: { name: 'Nie Schulden machen', bricht: ['darlehen', 'geschenk', 'nach8'] }, wahr8: { name: 'Nie Zahlen schönen', bricht: ['schoen', 'mikro', 'geschenk'] }, demo8: { name: 'Nie gegen die Demokratie', bricht: ['umbau', 'vorber', 'kauf'] },
};
// Ausrichtung der Ideologie: drei Entscheidungen, die mit ihrer Tiefe dazukommen
export const RICHT = [
  { ab: 10, frage: 'Wie wollt ihr etwas ändern?', o: { reform9: C('Schritt für Schritt', 'uhr', 'Ihr überzeugt, statt zu überrumpeln.', 'Mehr Vertrauen', 'Weniger Aufsehen', { glaub: 2, k_so: -.04 }), bruch9: C('Mit einem Ruck', 'trend', 'Ihr wollt alles auf einmal.', 'Mehr Aufsehen im Netz', 'Weniger Vertrauen', { k_so: .08, glaub: -2 }) } },
  { ab: 30, frage: 'Für wen macht ihr das?', o: { breit9: C('Für alle', 'leute', 'Ihr sucht die Mitte des Landes.', 'Kommt überall etwas besser an', 'Weniger Zusammenhalt', { k_alle: .025, einig: -4 }), kern9: C('Für unsere Leute', 'herz', 'Ihr kümmert euch zuerst um die, die euch schon glauben.', 'Mehr Zusammenhalt und mehr Mitglieder', 'Neue Wähler tun sich schwerer', { einig: 6, mitgl: .003, k_alle: -.015 }) } },
  { ab: 55, frage: 'Wo fängt es an?', o: { unten9: C('Vor Ort', 'ort', 'Erst das Rathaus, dann das Kanzleramt.', 'Vor Ort stärker', 'Im Fernsehen schwächer', { land: .09, k_tv: -.05 }), oben9: C('In Berlin', 'staat', 'Wer etwas ändern will, muss regieren.', 'Man traut euch schneller etwas zu', 'Vor Ort schwächer', { komp: .16, land: -.06 }) } },
];
export const alleW = p => [...CK.map(c => CHAR[c].o[p.char?.[c]]?.w), ...(p.richt || []).map((k, i) => RICHT[i]?.o[k]?.w)].filter(Boolean);
export const cw = (p, k) => p.char || p.richt ? alleW(p).reduce((a, w) => a + (w[k] || 0), 0) : 0; // Summe einer Wirkung
export const cg = (p, g) => p.char ? alleW(p).reduce((a, w) => a + (w.g?.[g] || 0), 0) + (p.char.ziel === g ? .1 : p.char.ziel ? -.012 : 0) : 0;
export const cLinien = p => (p.char?.linien || []).filter(l => LINIE[l]);
export const glaubZiel = p => 50 + cw(p, 'glaub') + cLinien(p).length * 1.6;
export const einigZiel = p => 62 + cw(p, 'einig');
const KANALK = { so: 'k_so', tv: 'k_tv', stand: 'k_stand', tuer: 'k_stand', strasse: 'k_strasse', print: 'k_print' };
export const charKanal = (p, b) => p.char || p.richt ? 1 + cw(p, 'k_alle') + cw(p, KANALK[b.kanal] || 'k_x') + (b.l && b.l !== '*' ? cw(p, 'land') : 0) : 1;
export function charSetzen(p, c) { // nur erlaubte Werte übernehmen
  const n = {}; for (const k of CK) if (CHAR[k].o[c?.[k]]) n[k] = c[k]; if (GK.includes(c?.ziel)) n.ziel = c.ziel; const L = [...new Set(c?.linien || [])].filter(l => LINIE[l]).slice(0, 2); if (L.length) n.linien = L; p.char = Object.keys(n).length ? n : null; }
export const linieBruch = (p, k) => cLinien(p).find(l => LINIE[l].bricht.includes(k)) || null;
