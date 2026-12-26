// Politivo – Regieren und Ausland (neu in 8). Wer im Amt ist, bekommt jede Woche Amtskraft und setzt sie für Maßnahmen im Land oder für Außenpolitik ein.
// Länder verhalten sich nur nach dem, was in der Partie passiert, und danach, ob sie zur EU oder zur NATO gehören. Wie echte Regierungen gerade zu Deutschland stehen, kommt nicht vor.
import { TOPICS, TOPIC_KEYS as TK, IND_KEYS as IK, INDICATORS, AMT, GROUP_KEYS as GK } from './data.js';
import { LAENDER } from './karte.js';
import { clamp, party, isGov, govSeats, rnd, H, post, meld, addRel, ereignis, thema8 } from './engine.js';
import { geste, wirke } from './volk.js';
import { fk } from './macht.js';
import { ausTabelle } from './ereignisse.js';
import { kriegWoche } from './krieg.js';

const r1 = x => Math.round(x * 10) / 10, mensch = p => p && p.human && !p.bot;
// ---------- Staaten ----------
const L = (name, ew, eu, nato, nb = '') => ({ name, ew, eu, nato, nb: nb ? nb.split(' ') : [] });
export const STAAT = {
  fr: L('Frankreich', 68, 1, 1, 'de be lu ch it es'), be: L('Belgien', 12, 1, 1, 'de fr nl lu'), nl: L('Niederlande', 18, 1, 1, 'de be'), lu: L('Luxemburg', .7, 1, 1, 'de fr be'), dk: L('Dänemark', 6, 1, 1, 'de se'), pl: L('Polen', 37, 1, 1, 'de cz sk lt'), cz: L('Tschechien', 11, 1, 1, 'de pl at sk'), at: L('Österreich', 9, 1, 0, 'de cz ch it hu si sk'), ch: L('Schweiz', 9, 0, 0, 'de fr at it'),
  it: L('Italien', 59, 1, 1, 'fr at ch si'), es: L('Spanien', 49, 1, 1, 'fr pt'), pt: L('Portugal', 11, 1, 1, 'es'), gb: L('Großbritannien', 69, 0, 1, 'ie'), ie: L('Irland', 5, 1, 0, 'gb'), se: L('Schweden', 11, 1, 1, 'no fi dk'), no: L('Norwegen', 6, 0, 1, 'se fi'), fi: L('Finnland', 6, 1, 1, 'se no ee'), ee: L('Estland', 1.4, 1, 1, 'lv fi'), lv: L('Lettland', 1.9, 1, 1, 'ee lt'), lt: L('Litauen', 2.9, 1, 1, 'lv pl'),
  sk: L('Slowakei', 5, 1, 1, 'cz at hu pl'), hu: L('Ungarn', 10, 1, 1, 'at sk ro si hr'), si: L('Slowenien', 2, 1, 1, 'at it hr hu'), hr: L('Kroatien', 4, 1, 1, 'si hu'), ro: L('Rumänien', 19, 1, 1, 'hu bg'), bg: L('Bulgarien', 6, 1, 1, 'ro gr tr'), gr: L('Griechenland', 10, 1, 1, 'bg tr'), tr: L('Türkei', 85, 0, 1, 'bg gr'),
  us: L('USA', 340, 0, 1), ca: L('Kanada', 41, 0, 1), jp: L('Japan', 124, 0, 0), in: L('Indien', 1440, 0, 0), cn: L('China', 1410, 0, 0), br: L('Brasilien', 212, 0, 0), au: L('Australien', 27, 0, 0), za: L('Südafrika', 63, 0, 0),
};
// Grammatik: manche Staaten brauchen einen Artikel
const ART = { ch: ['die Schweiz', 'der Schweiz'], tr: ['die Türkei', 'der Türkei'], sk: ['die Slowakei', 'der Slowakei'], nl: ['die Niederlande', 'den Niederlanden'], us: ['die USA', 'den USA'] };
export const akk = st => ART[st]?.[0] || STAAT[st].name, dat = st => ART[st]?.[1] || STAAT[st].name; // gegen wen, mit wem
export const STK = Object.keys(STAAT), WELTWEIT = ['us', 'ca', 'jp', 'in', 'cn', 'br', 'au', 'za'];
const gross = st => STAAT[st].ew > 40 ? 1.5 : STAAT[st].ew > 8 ? 1 : .6;
export const vText = v => v > 70 ? 'Enge Freunde' : v > 45 ? 'Gute Partner' : v > 20 ? 'Freundlich' : v > -10 ? 'Kühl' : v > -45 ? 'Angespannt' : 'Feindlich';
const T = (name, ico, ab, text, eff, x = {}) => ({ name, ico, ab, text, eff, ...x });
export const VERTRAG = { // läuft dauerhaft: eff je Woche
  jugend8: T('Jugendaustausch', 'jung', 15, 'Schulklassen, Studierende und Azubis lernen sich kennen. Das Verhältnis wächst jede Woche ein wenig.', {}, { v: .5, gut: ['jung', 'familien'] }),
  forsch: T('Gemeinsame Forschung', 'schulung', 35, 'Hochschulen und Firmen arbeiten zusammen. Das hilft der Wirtschaft langsam, aber lange.', { wirtschaft: .05 }, { gut: ['jung'] }),
  fach8: T('Fachkräfte-Abkommen', 'arbeit', 35, 'Ausgebildete Menschen dürfen leichter kommen. Betriebe finden Leute, manche Orte brauchen mehr Wohnungen.', { arbeit: .08, wohnen: -.02 }, { gut: ['industrie', 'selbst'] }),
  energie8: T('Energiepartnerschaft', 'klima', 45, 'Strom und Gas kommen zuverlässig und günstiger.', { wirtschaft: .05, soziales: .03 }, { gut: ['industrie', 'gering'] }),
  wirt: T('Wirtschaftspartnerschaft', 'wirtschaft', 45, 'Beide Seiten bauen Hürden ab und investieren mehr.', { wirtschaft: .09, haushalt: .03 }, { gut: ['selbst', 'industrie'] }),
  sich: T('Gemeinsam gegen Verbrechen', 'sicherheit', 50, 'Polizei und Zoll arbeiten über die Grenze zusammen.', { sicherheit: .08 }, { gut: ['rente', 'land'] }),
  pakt: T('Beistandspakt', 'verteidigung', 65, 'Ihr helft euch gegenseitig, wenn einer angegriffen wird. Das bindet euch.', { sicherheit: .04 }, { gut: ['rente'], bund: 1 }),
};
export const VTK = Object.keys(VERTRAG);

// ---------- Maßnahmen im Land ----------
const M = (z, name, text, eff, gut, mies, w = 4) => ({ z, name, text, eff, gut, mies, w });
export const REG = {
  gruend8: M('wirtschaft', 'Gründen erleichtern', 'Weniger Formulare, schnellere Genehmigungen.', { wirtschaft: 5, haushalt: -1 }, ['selbst', 'jung'], ['oeffi']), strom8: M('wirtschaft', 'Strom billiger machen', 'Der Staat übernimmt einen Teil der Kosten.', { wirtschaft: 4, soziales: 3, klima: -2, haushalt: -4 }, ['industrie', 'gering'], ['stadt']), zukunft8: M('wirtschaft', 'Zukunftsfonds', 'Geld für neue Technik. Zahlt sich spät aus, aber stark.', { wirtschaft: 8, haushalt: -5 }, ['industrie', 'jung'], ['rente'], 10),
  weiter8: M('arbeit', 'Weiterbildung bezahlen', 'Wer umlernt, bekommt weiter Lohn.', { arbeit: 6, haushalt: -2 }, ['industrie', 'jung'], ['selbst'], 6), kurz8: M('arbeit', 'Kurzarbeit verlängern', 'Betriebe behalten ihre Leute, auch wenn wenig zu tun ist.', { arbeit: 6, haushalt: -4 }, ['industrie', 'familien'], ['selbst'], 3), lohn8: M('arbeit', 'Mindestlohn erhöhen', 'Wer wenig verdient, hat mehr. Kleine Betriebe rechnen neu.', { soziales: 4, arbeit: -1 }, ['gering', 'oeffi'], ['selbst'], 3),
  pflege8: M('soziales', 'Mehr Geld für die Pflege', 'Bessere Löhne und mehr Personal.', { soziales: 7, haushalt: -4 }, ['oeffi', 'rente'], ['selbst']), kita8: M('soziales', 'Neue Kitaplätze', 'Eltern können arbeiten, Kinder lernen früher.', { soziales: 5, arbeit: 2, haushalt: -4 }, ['familien', 'jung'], ['rente'], 7), schule8: M('soziales', 'Schulen sanieren', 'Dichte Dächer, schnelles Netz, saubere Toiletten.', { soziales: 6, haushalt: -4 }, ['familien', 'oeffi'], ['selbst'], 7),
  polizei8: M('sicherheit', 'Mehr Polizei einstellen', 'Mehr Streifen, kürzere Wartezeiten.', { sicherheit: 6, haushalt: -3 }, ['rente', 'land'], ['jung'], 6), cyber8: M('sicherheit', 'Schutz vor Hackern', 'Ämter und Kliniken werden sicherer.', { sicherheit: 5, wirtschaft: 1, haushalt: -3 }, ['selbst', 'oeffi'], ['gering'], 5), praev8: M('sicherheit', 'Vorbeugen statt strafen', 'Jugendzentren, Sozialarbeit, helle Plätze.', { sicherheit: 4, soziales: 3, haushalt: -3 }, ['stadt', 'jung'], ['land'], 7),
  wind8: M('klima', 'Windräder schneller bauen', 'Genehmigungen dauern Monate statt Jahre.', { klima: 6, wirtschaft: 1 }, ['jung', 'stadt'], ['land'], 6), bahn8: M('klima', 'Bahn ausbauen', 'Mehr Züge, neue Strecken. Erst einmal viele Baustellen.', { klima: 6, arbeit: 2, haushalt: -5 }, ['stadt', 'oeffi'], ['selbst'], 9), deich8: M('klima', 'Schutz vor Hochwasser und Hitze', 'Deiche, Schatten und bessere Warnungen.', { klima: 4, sicherheit: 2, haushalt: -3 }, ['land', 'rente'], ['selbst'], 6),
  bau8: M('wohnen', 'Schneller bauen', 'Mehr Bauland, weniger Vorschriften.', { wohnen: 6, klima: -2 }, ['familien', 'selbst'], ['land'], 7), sozw8: M('wohnen', 'Sozialwohnungen bauen', 'Der Staat baut selbst, mit fester Miete.', { wohnen: 7, haushalt: -5 }, ['gering', 'stadt'], ['selbst'], 9), miete8: M('wohnen', 'Mieten einfrieren', 'Zwei Jahre lang darf keine Miete steigen. Gebaut wird dann aber weniger.', { wohnen: 3, soziales: 4, wirtschaft: -3 }, ['stadt', 'gering'], ['selbst'], 2),
  spar8: M('haushalt', 'Beim Staat sparen', 'Weniger Stellen, weniger Dienstwagen, längere Wartezeiten.', { haushalt: 7, soziales: -2 }, ['selbst', 'industrie'], ['oeffi'], 3), betrug8: M('haushalt', 'Steuerbetrug jagen', 'Mehr Prüfer, bessere Computer.', { haushalt: 5, sicherheit: 1 }, ['gering', 'oeffi'], ['selbst'], 6), subv8: M('haushalt', 'Zuschüsse streichen', 'Wer lange Geld vom Staat bekam, bekommt es nicht mehr.', { haushalt: 7, wirtschaft: -2 }, ['jung', 'stadt'], ['land'], 3),
};
export const REGK = Object.keys(REG);
const K = (name, ico, cd, text, gut, mies, x = {}) => ({ name, ico, cd, text, gut, mies, ...x });
export const KANZ = {
  erkl8: K('Regierungserklärung', 'rede', 7, 'Ihr sprecht im Bundestag und sagt, wohin es geht. Das ganze Land schaut zu.', 'Alle, die eure Haltung bei diesem Thema teilen', 'Läuft es im Land schlecht, klingt es hohl', { feld: 't' }),
  richt8: K('Machtwort sprechen', 'kurs', 10, 'Ihr legt als Kanzler fest, was jetzt Vorrang hat. Das Land redet darüber, und man traut euch dort mehr zu.', 'Wer klare Führung will', 'Eure Partner fühlen sich übergangen', { feld: 't' }),
  verord8: K('Verordnung erlassen', 'gesetz', 9, 'Eine Regel ohne Abstimmung im Bundestag. Schnell, aber nur ein kleiner Schritt.', 'Alle, denen das Gesetz bisher zu langsam kam', 'Ein Gericht kann sie kippen, Partner ärgern sich', { feld: 't' }),
  koal8: K('Koalitionsrunde', 'deal', 5, 'Alle Partner an einem Tisch, bis nachts um drei. Danach ist wieder Ruhe.', 'Eure Partner', 'Wer lieber Streit sieht als Lösungen', { braucht: 'partner' }),
  ort8: K('Kanzler vor Ort', 'ort', 3, 'Ein Tag in einem Land: Betrieb, Marktplatz, Rathaus.', 'Die Menschen dort', 'Alle anderen merken davon nichts', { feld: 'l' }),
  nach8: K('Nachtragshaushalt', 'kasse', 14, 'Ihr macht Schulden und könnt sofort mehr anpacken: drei Amtskraft dazu.', 'Alle, bei denen das Geld ankommt', 'Die Staatskasse leidet lange', {}),
  bilanz8: K('Zwischenbilanz ziehen', 'warum', 15, 'Ihr zeigt, was ihr geschafft habt.', 'Fast alle, wenn es dem Land gut geht', 'Geht es dem Land schlecht, lachen die Leute', {}),
};
export const AUSL = {
  besuch: K('Staatsbesuch', 'reise', 7, 'Roter Teppich, lange Gespräche. Das Verhältnis wird besser.', 'Dieses Land und Menschen, die Diplomatie schätzen', 'Wer meint, zu Hause gäbe es genug zu tun'),
  hilfe8: K('Hilfe schicken', 'herz', 9, 'Geld, Technik oder Ärzte. Das vergisst man euch dort nicht.', 'Dieses Land, das Ansehen in der Welt', 'Wer das Geld lieber hier ausgeben würde'),
  kritik8: K('Offen kritisieren', 'kritik', 6, 'Ihr sagt öffentlich, was euch dort nicht passt.', 'Menschen, die klare Worte mögen', 'Dieses Land ist beleidigt'),
  sank: K('Sanktionen verhängen', 'verbot', 12, 'Weniger Handel, gesperrte Konten. Tut beiden Seiten weh.', 'Wer Härte sehen will', 'Betriebe, die dorthin verkaufen', { schalt: 1 }),
  versoe: K('Streit beilegen', 'deal', 8, 'Vertrauliche Gespräche, dann ein Handschlag.', 'Beide Länder', 'Eure härtesten Fans', { nur: v => v < 15 }),
};
export const WELTK = {
  gipfel8: K('EU-Gipfel in Berlin', 'eu', 16, 'Alle Regierungen der EU kommen zu euch. Gelingt es, steigt euer Ansehen überall.', 'Alle Länder der EU', 'Wer mit der EU wenig anfangen kann', { eu: 1 }),
  einsatz: K('Friedenseinsatz', 'verteidigung', 10, 'Soldaten sichern einen Waffenstillstand. Der Bundestag muss zustimmen, und es kann gefährlich werden.', 'Das Ansehen in der Welt', 'Wer Einsätze im Ausland ablehnt', { schalt: 1 }),
  ruest: K('Bundeswehr ausbauen', 'verteidigung', 5, 'Mehr Material, mehr Leute. Das dauert und kostet viel.', 'Wer sich Sorgen um die Sicherheit macht', 'Wer das Geld lieber für Schulen hätte'),
  abruest: K('Abrüsten', 'offen', 8, 'Weniger Waffen, mehr Geld für anderes.', 'Wer Frieden ohne Waffen will', 'Verbündete sind besorgt'),
};
export const weltNeu8 = S => { if (!S.parties) return; S.welt ??= { L: {}, ruf: 50, eu: 1, nato: 1, ruest: 34, krieg: null, bes: {} }; for (const k of STK) S.welt.L[k] ??= { v: r1((STAAT[k].eu ? 42 : STAAT[k].nato ? 34 : 22) + (rnd(S) - .5) * 10), vt: {}, cd: {} }; for (const p of S.parties) p.amt ??= 1; S.regw ??= []; };

// Wer darf was? Kanzler alles, Partner nur im eigenen Ministerium, ein Regime alles im Ausland
export const imAmt = (S, p) => !S.gov || S.phase !== 'lauf' ? null : S.gov.kanzler === p.id ? 'kanzler' : S.gov.partner.includes(p.id) ? 'partner' : null;
export function amtDarf(S, p, art, k, x = {}) { // Grund, warum es gerade nicht geht, sonst null
  const wer = imAmt(S, p), W = S.welt; if (!wer || !W) return 'Nur für die Regierung'; const cd = (p.amtcd || {})[k + (x.st || '')] || 0; if (cd > S.woche) return `Erst wieder in ${cd - S.woche} ${cd - S.woche === 1 ? 'Woche' : 'Wochen'}`; if ((p.amt || 0) < 1) return 'Keine Amtskraft übrig. Nächste Woche gibt es neue';
  if (art === 'reg') { const R = REG[k]; if (!R) return 'Gibt es nicht'; if (wer !== 'kanzler' && S.gov.min[R.z] !== p.id) return `Dafür braucht ihr das Ministerium: ${INDICATORS[R.z].min}`; if ((R.eff.haushalt || 0) < -1 && S.land.haushalt < 14) return 'Die Staatskasse ist leer'; if (S.regw.some(r => r.k === k)) return 'Läuft gerade'; return null; }
  if (wer !== 'kanzler') return 'Das darf nur das Kanzleramt'; if (art === 'kanz') { if (S.regime) return 'In einer Diktatur gibt es dafür Befehle'; if (KANZ[k]?.braucht === 'partner' && !S.gov.partner.length) return 'Ihr regiert ohne Partner'; return KANZ[k] ? null : 'Gibt es nicht'; }
  if (art === 'welt') { if (!WELTK[k]) return 'Gibt es nicht'; if (WELTK[k].eu && !W.eu) return 'Deutschland ist nicht mehr in der EU'; if (k === 'einsatz' && W.einsatz) return null; if (k === 'einsatz' && W.ruest < 25) return 'Die Bundeswehr ist zu schwach'; if (k === 'ruest' && S.land.haushalt < 14) return 'Die Staatskasse ist leer'; if (k === 'ruest' && W.ruest >= 100) return 'Voll ausgebaut'; return null; }
  const A = W.L[x.st]; if (!A) return 'Such dir ein Land aus'; if (W.bes[x.st]) return 'Dieses Land habt ihr besetzt'; if (W.krieg?.st === x.st) return 'Ihr führt dort Krieg';
  if (art === 'vert') { const V = VERTRAG[k]; if (!V) return 'Gibt es nicht'; if (A.vt[k]) return null; if (A.sank) return 'Erst die Sanktionen beenden'; if (Object.keys(A.vt).length >= 5) return 'Mehr als fünf Verträge gehen nicht'; if (A.v < V.ab) return `Erst besseres Verhältnis nötig (${Math.round(A.v)} von ${V.ab})`; if (V.bund && W.nato && STAAT[x.st].nato) return 'Ihr seid schon zusammen in der NATO'; return null; }
  if (art === 'aus') { const V = AUSL[k]; if (!V) return 'Gibt es nicht'; if (V.nur && !V.nur(A.v)) return 'Es gibt keinen Streit'; return null; } return 'Gibt es nicht';
}
const los = (S, p, k, cd, x) => { p.amt = r1(p.amt - 1); (p.amtcd ??= {})[k + (x.st || '')] = S.woche + cd; p.stats.aktionen++; };
const vAlle = (S, d, f = () => true) => { for (const k of STK) if (f(STAAT[k], k)) S.welt.L[k].v = r1(clamp(S.welt.L[k].v + d, -100, 100)); };
const ruf = (S, d) => { S.welt.ruf = r1(clamp(S.welt.ruf + d)); };
export function amtTun(S, pid, art, k, x = {}) {
  const p = party(S, pid); if (!p || amtDarf(S, p, art, k, x)) return false; const h = H(S), W = S.welt, A = W.L[x.st], sag = (titel, text, ico) => post(S, p, titel, ico, { text }), g = (d, y = {}) => geste(S, pid, d, { r: h.r, ...y });
  if (art === 'reg') { const R = REG[k]; los(S, p, k, 16, x); S.regw.push({ k, von: pid, bis: S.woche + R.w, ab: S.woche, w: R.w }); const f8 = mensch(p) ? 1 : .35; for (const z of R.gut) g(2.4 * f8, { g: z, halt: .5 }); for (const z of R.mies) g(-3.2 * f8, { g: z, halt: .5 }); h.komp(p, AMT[R.z], 1.6); if (mensch(p) || rnd(S) < .3) meld(S, 'politik', `Regierung beschließt: ${R.name}`, pid); sag(R.name, `Wirkt nach und nach, in ${R.w} Wochen ist es fertig.`, R.z); return true; }
  if (art === 'kanz') { const V = KANZ[k]; if (V.feld === 't' && !TK.includes(x.t) || V.feld === 'l' && !LAENDER[x.l]) return false; los(S, p, k, V.cd, x); const z = GK.reduce((a, q) => a + S.zufr[q], 0) / GK.length;
    if (k === 'erkl8') { thema8(S, x.t, 8); const E = wirke(S, { p: pid, t: x.t, kanal: 'tv', reich: .6, kraft: z > 48 ? 1.15 : .75, art: { fakten: .6, naehe: .4 } }, false, h.r); meld(S, 'rede', `Regierungserklärung zu ${TOPICS[x.t].name}`, pid); sag('Regierungserklärung', E.sum > 0 ? 'Ihr wirkt, als hättet ihr einen Plan.' : 'Viele fragen sich, warum es dann nicht besser läuft.', 'rede'); }
    if (k === 'richt8') { thema8(S, x.t, 11); h.komp(p, x.t, 4); for (const q of S.gov.partner) addRel(S, pid, q, -6); g(2.5); meld(S, 'politik', `Machtwort aus dem Kanzleramt: ${TOPICS[x.t].name} hat Vorrang`, pid); sag('Machtwort gesprochen', 'Alle wissen jetzt, was euch wichtig ist.', 'kurs'); }
    if (k === 'verord8') { const d = p.pos[x.t] - S.policy[x.t]; if (Math.abs(d) < .3) return p.amt = r1(p.amt + 1), delete p.amtcd[k], false; if (rnd(S) < .24) { h.glaub(p, -3); meld(S, 'recht', `Gericht kippt Verordnung zu ${TOPICS[x.t].name}`, pid); sag('Verordnung gekippt', 'Das Gericht sagt: Das hätte der Bundestag entscheiden müssen.', 'recht'); } else { S.policy[x.t] = r1(S.policy[x.t] + Math.sign(d) * Math.min(.5, Math.abs(d))); h.komp(p, x.t, 2); for (const q of S.gov.partner) addRel(S, pid, q, -3); wirke(S, { p: pid, t: x.t, kanal: 'tv', reich: .25, kraft: .8, art: { fakten: .5 } }, false, h.r); meld(S, 'gesetz', `Verordnung zu ${TOPICS[x.t].name} gilt ab sofort`, pid); sag('Verordnung gilt', 'Ein kleiner Schritt in eure Richtung, ohne lange Debatte.', 'gesetz'); } }
    if (k === 'koal8') { for (const q of S.gov.partner) addRel(S, pid, q, 9); h.druck(-6); sag('Einigung nach langer Nacht', 'Die Partner sind wieder zufrieden.', 'deal'); }
    if (k === 'ort8') { g(9, { l: x.l }); sag(`Kanzler in ${LAENDER[x.l].name}`, 'Das Lokalfernsehen zeigt den ganzen Tag nichts anderes.', 'ort'); }
    if (k === 'nach8') { h.land({ haushalt: -10 }); p.amt = Math.min(6, p.amt + 4); meld(S, 'kasse', 'Nachtragshaushalt beschlossen', pid); sag('Mehr Geld, mehr Schulden', 'Drei zusätzliche Amtskraft. Die Staatskasse braucht lange, um sich zu erholen.', 'kasse'); }
    if (k === 'bilanz8') { const d = (z - 50) * .55; g(clamp(d, -7, 9)); sag('Zwischenbilanz', d > 0 ? 'Den meisten geht es besser. Sie danken es euch.' : 'Vielen geht es nicht besser. Die Bilanz geht nach hinten los.', 'warum'); }
    return true; }
  if (art === 'welt') { const V = WELTK[k];
    if (k === 'einsatz' && W.einsatz) { W.einsatz = null; ruf(S, -4); meld(S, 'ausland', 'Die Bundeswehr kommt nach Hause', pid); sag('Einsatz beendet', 'Alle sind zurück. Im Ausland hätte man euch gern länger dabei gehabt.', 'verteidigung'); return true; }
    los(S, p, k, V.cd, x);
    if (k === 'gipfel8') { const ok = rnd(S) < .45 + W.ruf / 200 + p.komp.eu / 400; vAlle(S, ok ? 7 : -2, z => z.eu); ruf(S, ok ? 7 : -3); h.komp(p, 'eu', ok ? 4 : -1); g(ok ? 4 : -2); meld(S, 'eu', ok ? 'EU-Gipfel in Berlin endet mit einer Einigung' : 'EU-Gipfel in Berlin endet ohne Ergebnis', pid); sag('EU-Gipfel', ok ? 'Alle reisen zufrieden ab. Euer Ansehen steigt.' : 'Viele Fotos, keine Einigung.', 'eu'); }
    if (k === 'einsatz') { const ja = govSeats(S) + S.parties.filter(q => q.seats && !isGov(S, q.id) && q.pos.verteidigung >= 4).reduce((a, q) => a + q.seats, 0); if (!S.regime && ja < 316) { h.glaub(p, -3); sag('Der Bundestag sagt Nein', `Nur ${ja} Stimmen dafür, 316 sind nötig.`, 'verteidigung'); meld(S, 'verteidigung', 'Bundestag lehnt Auslandseinsatz ab', pid); } else { W.einsatz = { seit: S.woche }; ruf(S, 6); vAlle(S, 3, z => z.nato || z.eu); meld(S, 'verteidigung', 'Bundeswehr sichert einen Waffenstillstand', pid); sag('Der Einsatz beginnt', 'Euer Ansehen wächst jede Woche. Es kann aber etwas passieren.', 'verteidigung'); } }
    if (k === 'ruest') { W.ruest = Math.min(100, W.ruest + 7); h.land({ haushalt: -5, arbeit: 1, sicherheit: 2 }); h.komp(p, 'verteidigung', 2); vAlle(S, S.regime ? -4 : 1, z => z.nato); wirke(S, { p: pid, t: 'verteidigung', pos: 5, kanal: 'tv', reich: .22, kraft: .8 }, false, h.r); sag('Neues Material bestellt', `Stärke der Bundeswehr: ${Math.round(W.ruest)} von 100.`, 'verteidigung'); }
    if (k === 'abruest') { W.ruest = Math.max(5, W.ruest - 8); h.land({ haushalt: 5, sicherheit: -2 }); vAlle(S, -2, z => z.nato); wirke(S, { p: pid, t: 'verteidigung', pos: 1, kanal: 'tv', reich: .22, kraft: .8 }, false, h.r); sag('Waffen werden verschrottet', `Stärke der Bundeswehr: ${Math.round(W.ruest)} von 100.`, 'offen'); }
    return true; }
  if (art === 'vert') { const V = VERTRAG[k]; if (A.vt[k]) { delete A.vt[k]; A.v = r1(clamp(A.v - 16, -100, 100)); ruf(S, -3); sag('Vertrag gekündigt', `In ${dat(x.st)} ist man verärgert. ${V.name} endet.`, V.ico); return true; } los(S, p, 'v' + k, 2, x); A.vt[k] = S.woche; A.v = r1(clamp(A.v + 6, -100, 100)); ruf(S, 1.5); for (const z of V.gut || []) g(2.2, { g: z, halt: .5 }); h.komp(p, 'eu', 1); p.stats.vertr = (p.stats.vertr || 0) + 1; if (mensch(p) || rnd(S) < .5) meld(S, 'ausland', `Neuer Vertrag mit ${dat(x.st)}: ${V.name}`, pid); sag(`Vertrag mit ${dat(x.st)}`, V.text, V.ico); return true; }
  const V = AUSL[k]; los(S, p, k, V.cd, x);
  if (k === 'besuch') { const d = 7 + W.ruf / 20 + 1.5 * fk(p, 'verh'); A.v = r1(clamp(A.v + d, -100, 100)); ruf(S, 1); h.komp(p, 'eu', STAAT[x.st].eu ? 1.6 : .6); if (gross(x.st) > 1) g(1.6); if (gross(x.st) > 1 && (mensch(p) || rnd(S) < .5)) meld(S, 'reise', `Staatsbesuch in ${dat(x.st)}`, pid); sag(`Staatsbesuch in ${dat(x.st)}`, `Verhältnis jetzt: ${vText(A.v)}.`, 'reise'); }
  if (k === 'hilfe8') { A.v = r1(clamp(A.v + 15, -100, 100)); ruf(S, 4); h.land({ haushalt: -2.5 }); g(-1.2, { g: 'gering' }); g(1.6, { g: 'jung' }); sag(`Hilfe für ${akk(x.st)}`, 'Man bedankt sich im Fernsehen bei euch.', 'herz'); }
  if (k === 'kritik8') { A.v = r1(clamp(A.v - 13, -100, 100)); g(A.v < 10 ? 3.5 : -1.5); ruf(S, A.v < 0 ? 1.5 : -2); if (gross(x.st) > 1) meld(S, 'kritik', `Scharfe Worte aus Berlin gegen ${akk(x.st)}`, pid); sag('Klare Worte', `Botschafter einbestellt. Verhältnis jetzt: ${vText(A.v)}.`, 'kritik'); }
  if (k === 'sank') { if (A.sank) { delete A.sank; A.v = r1(clamp(A.v + 14, -100, 100)); sag('Sanktionen beendet', `Der Handel mit ${dat(x.st)} läuft wieder an.`, 'deal'); } else { A.sank = S.woche; A.vt = {}; A.v = r1(clamp(A.v - 34, -100, 100)); ruf(S, A.v < -40 ? 2 : -7); g(A.v < -40 ? 3 : -2); meld(S, 'ausland', `Deutschland verhängt Sanktionen gegen ${akk(x.st)}`, pid); sag('Sanktionen verhängt', 'Alle Verträge mit diesem Land ruhen.', 'verbot'); } }
  if (k === 'versoe') { A.v = r1(clamp(A.v + 20, -100, 100)); ruf(S, 2.5); g(1.5); sag('Streit beigelegt', `Verhältnis zu ${dat(x.st)}: ${vText(A.v)}.`, 'deal'); }
  return true;
}
// ---------- Jede Woche ----------
export const partner8 = S => S.welt ? STK.filter(k => S.welt.L[k].v >= 45).length : 0;
export const vertraege = S => S.welt ? STK.reduce((a, k) => a + Object.keys(S.welt.L[k].vt).length, 0) : 0;
export function amtWoche(S) {
  if (!S.welt) weltNeu8(S); const W = S.welt, h = H(S), R = S.regime, kanzler = S.gov && party(S, S.gov.kanzler);
  for (const p of S.parties) { const a = imAmt(S, p); if (a) p.amt = r1(Math.min(4, (p.amt || 0) + (a === 'kanzler' ? 1 : .5))); else p.amt = 1; }
  for (const r of [...S.regw]) { const V = REG[r.k]; h.land(Object.fromEntries(Object.entries(V.eff).map(([k, v]) => [k, v / r.w * (v > 0 ? 1.15 : 1)]))); if (S.woche >= r.bis) { S.regw = S.regw.filter(x => x !== r); const p = party(S, r.von); if (p && isGov(S, p.id)) { for (const z of V.gut) geste(S, p.id, mensch(p) ? 1.8 : .5, { g: z, halt: .6, r: h.r }); h.komp(p, AMT[V.z], 1.4); if (mensch(p)) post(S, p, `Fertig: ${V.name}`, V.z, { text: 'Die Menschen spüren jetzt, dass sich etwas geändert hat.' }); } } }
  const euD = W.eu ? (3 - S.policy.eu) * 7 : -22; for (const k of STK) { const A = W.L[k], Z = STAAT[k]; if (W.bes[k]) continue; let b = (Z.eu ? 42 : Z.nato ? 34 : 22) + (Z.eu ? euD : 0) + (Z.nato && !W.nato ? -14 : 0) + Object.keys(A.vt).length * 7 + (W.ruf - 50) * .25; if (R) b -= (Z.eu || Z.nato ? 52 : 14) + Math.max(0, R.isol - 40) * .3; if (W.krieg) b -= W.krieg.st === k ? 200 : Z.eu || Z.nato ? 55 : 25; if (A.sank) b -= 45; A.v = r1(clamp(A.v + (b - A.v) * .035 + (rnd(S) - .5) * .8 + Object.keys(A.vt).reduce((a, x) => a + (VERTRAG[x].v || 0), 0), -100, 100));
    const e = {}; for (const x in A.vt) { if (A.v < VERTRAG[x].ab - 45) { delete A.vt[x]; if (kanzler && mensch(kanzler)) post(S, kanzler, `Vertrag mit ${dat(k)} gekündigt`, 'ausland', { text: `${VERTRAG[x].name} endet. Das Verhältnis war zu schlecht.` }); continue; } for (const i in VERTRAG[x].eff) e[i] = (e[i] || 0) + VERTRAG[x].eff[i] * gross(k); } if (A.sank) e.wirtschaft = (e.wirtschaft || 0) - .07 * gross(k); W.sum ??= {}; for (const i in e) W.sum[i] = (W.sum[i] || 0) + e[i]; }
  { const e = W.sum || {}; for (const i in e) e[i] = clamp(e[i], -.6, .5); h.land(e); W.sum = {}; }
  W.ruf = r1(clamp(W.ruf + ((R ? 24 : 50) - W.ruf) * .02 + (W.einsatz ? .45 : 0))); W.ruest = r1(clamp(W.ruest - .08)); if (W.einsatz) { h.land({ haushalt: -.12 }); if (S.woche - W.einsatz.seit > 3 && rnd(S) < .035 && kanzler) { meld(S, 'verteidigung', 'Angriff auf deutsche Soldaten im Einsatz', kanzler.id); if (mensch(kanzler)) ereignis(S, kanzler, ausTabelle(S, kanzler, 'einsatz8', h.r), true); else geste(S, kanzler.id, -4, { r: h.r }); } }
  if (R && W.nato && (W.krieg || R.isol > 82)) { W.nato = 0; meld(S, 'ausland', 'Die NATO schließt Deutschland aus', R.von); } if (R && W.eu && (W.krieg || R.isol > 90)) { W.eu = 0; meld(S, 'ausland', 'Deutschland verliert alle Rechte in der EU', R.von); h.land({ wirtschaft: -6 }); } if (!R && !W.krieg && S.system?.k !== 'austritt' && (!W.nato || !W.eu) && S.woche - (S.system?.w || 0) > 12) { W.nato = 1; W.eu = 1; meld(S, 'ausland', 'EU und NATO nehmen Deutschland wieder auf'); } if (S.system?.k === 'austritt') W.eu = 0;
  if (kanzler && !R && mensch(kanzler) && S.restW > 2 && rnd(S) < .09) { const b = S.settings.krieg !== 'aus' && W.nato && S.woche - (W.buend ?? -99) > 60 && rnd(S) < .22; if (b) W.buend = S.woche; ereignis(S, kanzler, weltEv(S, kanzler, h.r, b ? 'buend8' : 'welt8')); }
  if (kanzler && !mensch(kanzler)) kiAmt(S, kanzler); for (const id of S.gov?.partner || []) { const p = party(S, id); if (p && !mensch(p) && p.amt >= 1.5) kiAmt(S, p); }
  kriegWoche(S);
}
export function weltEv(S, p, r, art = 'welt8') { const T = STK.filter(k => S.welt.L[k].v > -30 && !S.welt.bes[k] && STAAT[k].ew > 3 && (art !== 'buend8' || STAAT[k].nato && !STAAT[k].nb.includes('de') && !WELTWEIT.includes(k))), st = T[Math.floor(r() * T.length)], ev = ausTabelle(S, p, art, r); ev.st = st; for (const k of ['titel', 'text']) ev[k] = ev[k].replace(/\{dat\}/g, dat(st)).replace(/\{akk\}/g, akk(st)); return ev; }
export function weltFolgen(S, p, ev, e) { if (!S.welt) return; if (e.ruf) ruf(S, e.ruf); if (e.ruest) S.welt.ruest = clamp(S.welt.ruest + e.ruest); if (e.v && ev.st) S.welt.L[ev.st].v = r1(clamp(S.welt.L[ev.st].v + e.v, -100, 100)); if (e.vnato) vAlle(S, e.vnato, z => z.nato); if (e.heim) S.welt.einsatz = null; if (e.eins) S.welt.einsatz ??= { seit: S.woche }; }
function kiAmt(S, p) { // KI regiert auch: Sie kümmert sich um das, was am schlechtesten läuft
  if (p.amt < 1) return; const wer = imAmt(S, p), z = [...IK].filter(m => wer === 'kanzler' || S.gov.min[m] === p.id).sort((a, b) => S.land[a] - S.land[b])[0]; if (!z || S.regime && rnd(S) < .5) return; if (wer === 'kanzler' && rnd(S) < .3) { const st = STK[Math.floor(rnd(S) * STK.length)], V = VTK.filter(k => !amtDarf(S, p, 'vert', k, { st })); if (V.length && rnd(S) < .5) amtTun(S, p.id, 'vert', V[Math.floor(rnd(S) * V.length)], { st }); else amtTun(S, p.id, 'aus', 'besuch', { st }); return; }
  const X = REGK.filter(k => REG[k].z === z && !amtDarf(S, p, 'reg', k)); if (X.length) amtTun(S, p.id, 'reg', X[Math.floor(rnd(S) * X.length)]);
}
