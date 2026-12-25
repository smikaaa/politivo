// Politivo – versteht selbst geschriebene Aussagen, ganz ohne Internet: Thema, Richtung, Ton und Ziel eines Satzes.
import { TOPICS, TOPIC_KEYS as TK } from './data.js';
const glatt = s => ' ' + s.toLowerCase().replace(/[.,;:!?„“"()]/g, ' ').replace(/\s+/g, ' ').trim() + ' ', PROG = TK.flatMap(t => TOPICS[t].scale.map((s, i) => [glatt(s), t, i + 1])); // Sätze aus den Programmen versteht das Spiel wörtlich

// Wörter je Thema. Zahl: Richtung von 1 (links) bis 5 (rechts), 0: nur Thema, sagt nichts über die Richtung
const W = {
  steuern: { 'vermögensteuer|vermögenssteuer|reichensteuer|erbschaftsteuer|reiche|millionär|milliardär|konzerne zur kasse|umvertei': 1, 'kleine einkommen|mittlere einkommen|normalverdiener|spitzensteuer': 2, 'steuererklärung|bürokratie|vereinfach': 3, 'betriebe entlast|mittelstand entlast|unternehmen entlast|soli': 4, 'steuern senken|steuersenkung|weniger steuern|schlanker staat|weniger staat|steuern runter': 5, 'steuer|haushalt|schulden|finanzen': 0 },
  sozial: { 'mindestrente|grundeinkommen|sozialstaat ausbau|armut|umverteil': 1, 'rente sicher|renten sichern|rente rauf|höhere rente|bessere pflege|mehr geld für pflege|kindergrundsicherung': 2, 'gezielt|bedarf': 3, 'arbeit muss sich lohnen|arbeitsanreiz|sanktion|leistung': 4, 'eigenverantwortung|private vorsorge|aktienrente|sozialausgaben begrenz': 5, 'rente|rentner|pflege|sozial|bürgergeld|krankenkasse|gesundheit|krankenhaus|kita|alte menschen|senioren': 0 },
  klima: { 'klimaneutral|klimanotstand|kohleausstieg|tempolimit|verbrenner verbiet|klimagerecht': 1, 'erneuerbar|windkraft|windräder|solar|klimageld|klimaschutz': 2, 'emissionshandel|technologieoffen|ohne verbote|innovation': 3, 'bezahlbare energie|bezahlbarer strom|strompreis|energiepreise|gaskraftwerk': 4, 'atomkraft|kernkraft|kernenergie|kohle nutzen|klimahysterie|heizgesetz abschaff|klimavorgaben abschaff': 5, 'klima|energie|strom|umwelt|heizung|hochwasser|natur': 0 },
  migration: { 'bleiberecht|seenotrettung|kein mensch ist illegal|offene grenzen|legale fluchtwege': 1, 'asylrecht schützen|integration|willkommen|sprachkurs|vielfalt': 2, 'fachkräfte|punktesystem|einwanderungsgesetz|steuern und ordnen': 3, 'grenzkontroll|abschieb|zurückweis|begrenzen|ordnung bei der migration|weniger zuwanderung': 4, 'zuwanderung stopp|grenzen dicht|grenzen schließ|remigration|asyl abschaff|aufnahmestopp': 5, 'migration|zuwander|einwander|flücht|asyl|grenze': 0 },
  sicherheit: { 'überwachung abbau|bürgerrechte|freiheitsrechte': 1, 'datenschutz|prävention|sozialarbeit': 2, 'polizei besser ausstatt|mehr ausrüstung|rechtsstaat': 3, 'mehr polizei|mehr befugnisse|kameras|videoüberwach': 4, 'härtere strafen|harte strafen|null toleranz|durchgreifen': 5, 'sicherheit|polizei|kriminal|einbruch|gewalt|justiz|terror|messer': 0 },
  wohnen: { 'mietendeckel|enteign|mietstopp|vergesellschaft': 1, 'mietpreisbremse|sozialwohnung|sozialer wohnungsbau|mieter schützen': 2, 'schneller bauen|genehmig': 3, 'eigentum förder|eigenheim|baukosten senken|bauen, bauen|vorschriften abbau': 4, 'mietpreisbremse abschaff|markt regelt|freier markt': 5, 'miete|mieten|wohn|bauen|häuser': 0 },
  eu: { 'vereinigte staaten von europa|europäische armee|mehr europa': 1, 'europa stärken|europäische zusammenarbeit|gemeinsam in europa': 2, 'eu reform|europa besser': 3, 'weniger brüssel|nationale interessen|souveränität': 4, 'eu austritt|raus aus der eu|dexit|raus aus dem euro': 5, 'europa|europäisch|eu |brüssel|euro ': 0 },
  verteidigung: { 'abrüst|keine waffen|waffenexporte stopp|frieden schaffen': 1, 'diplomatie|verhandeln|friedensgespräch': 2, 'verteidigungsfähig|bündnis': 3, 'bundeswehr stärken|mehr geld für die bundeswehr|aufrüst|nato stärken': 4, 'wehrpflicht|kriegstüchtig|waffen liefern': 5, 'bundeswehr|verteidigung|nato|krieg|frieden|soldat|waffen|militär': 0 },
};
const T = {
  angriff: ['versagt', 'gescheitert', 'chaos', 'unfähig', 'lüg', 'gelogen', 'falsch', 'schuld', 'verantwortungslos', 'skandal', 'katastrophe', 'blockier', 'verschlafen', 'heuchel', 'ruinier', 'peinlich', 'statt endlich', 'nichts getan', 'nichts gemacht', 'geschlafen', 'verpennt', 'im stich', 'zu lange', 'zu spät', 'schäm', 'schande', 'armutszeugnis', 'murks', 'schaut weg', 'schauen weg', 'wegschau', 'tatenlos', 'ignorier', 'an der nase'],
  persoenlich: ['idiot', ' dumm ', ' dumme ', ' dummen ', ' dummer ', 'dummköpf', 'blöd', 'lächerlich', 'clown', 'penner', 'versager', 'abschaum', ' pack ', 'ihr pack', 'hau ab', 'verpiss', 'arsch', 'scheiß', 'spinner', 'lügner', 'verräter', 'fresse', 'hässlich', 'loser', 'krank im kopf'],
  naehe: ['ihr ', 'euch', 'eure', 'gemeinsam', 'zusammen', 'zuhören', 'sorgen', 'familie', 'nachbar', 'alltag', 'menschen', 'jeden tag', 'fair', 'respekt', 'danke', 'ich verstehe', 'kinder', 'oma', 'bei uns', 'vor ort', 'fahren hin', 'fahre hin', 'helfen', 'hilfe', 'an eurer seite', 'kümmern', 'betroffene', 'hinhören', 'mitgefühl'],
  versprechen: ['versprech', 'garantier', 'wir werden', 'sofort', 'niemand wird', 'für alle', 'nie wieder', 'hundertprozentig', 'ab morgen', 'kostenlos', 'verdoppeln'],
  sorry: ['entschuldig', 'tut mir leid', 'tut uns leid', 'bedauer', 'mein fehler', 'unser fehler', 'fehler gemacht', 'verzeih', 'übernehme die verantwortung', 'übernehmen verantwortung', 'aufklär'],
  leugnen: ['stimmt nicht', 'frei erfunden', 'unwahr', 'nichts dran', 'schmutzkampagne', 'hetzkampagne', 'kampagne gegen', 'weise zurück', 'weisen zurück', 'unsinn'],
};
// Aufrufe gegen die Demokratie, zu Gewalt oder gegen die Würde von Menschen. Gilt für jede Richtung gleich. Eine Meinung zu einem Thema zählt nie dazu.
const GEGEN_DEMOKRATIE = ['demokratie abschaff', 'wahlen abschaff', 'parlament abschaff', 'grundgesetz abschaff', 'gerichte abschaff', 'opposition verbiet', 'parteien verbiet', 'presse verbiet', 'medien verbiet', 'gleichschalt', 'diktatur', 'alleinherrsch', 'umsturz', 'putsch', 'staatsstreich', 'gewaltsam', 'mit gewalt', 'bewaffnet', 'bürgerkrieg', 'an die wand stell', 'aufhängen', 'erschieß', 'an den galgen', 'ausrott', 'vernichten', 'untermensch', 'volksverräter', 'volksfeind', 'klassenfeind', 'ungeziefer', 'parasiten', 'minderwertig', 'staat stürz', 'system stürz', 'regierung stürz', 'zuschlagen', 'brennen sehen'];
const DAGEGEN = / (nie wieder|niemals|gegen|kein|keine|keinen|nicht|verhindern|schützen|verteidigen|warnen|statt) /;
const G = { // woran man merkt, was ein Satz in einer Rede macht
  geschichte: ['neulich', 'gestern', 'letzte woche', 'letzten monat', 'vor kurzem', 'ich habe', 'ich war', 'ich traf', 'als ich', 'mir erzählt', 'erzählte', 'erzählt mir', 'sagte mir', 'frau ', 'herr ', 'meine mutter', 'mein vater', 'meine oma', 'mein opa', 'verkäufer', 'krankenschwester', 'pflegerin', 'handwerker', 'landwirt', 'steht jeden', 'arbeitet seit'],
  hoffnung: ['hoffnung', 'zukunft', 'chance', ' mut', 'zuversicht', 'aufbruch', 'träum', 'besser', 'neuanfang', 'schaffen wir', 'wir schaffen', 'können wir', 'wir können', 'stolz', 'möglich', 'endlich wieder', 'vor uns liegt'],
  angst: ['angst', 'gefahr', 'bedroh', 'untergang', 'kaputt', 'verlier', 'zerstör', 'abgehängt', 'wütend', ' wut', 'zorn', 'es reicht', 'schluss mit', 'genug ist', 'katastroph', 'krise', 'verraten', 'fürcht', 'sorge macht'],
  schluss: ['deshalb', 'darum', 'lasst uns', 'packen wir', 'gemeinsam', 'geht wählen', 'wählt ', 'gebt uns', 'eure stimme', 'macht mit', 'auf geht', 'für euch', 'danke', 'an die arbeit', 'fangen wir an', 'zusammen'],
};
const treffer = (s, L) => L.reduce((a, w) => a + (s.includes(w) ? 1 : 0), 0);

export function verstehe(text, parteien = [], ich) {
  const roh = String(text || '').slice(0, 700), s = ' ' + roh.toLowerCase().replace(/[.,;:!?„“"()]/g, ' ').replace(/\s+/g, ' ') + ' ', wort = s.trim().split(' ').filter(Boolean).length;
  let bt = null, bs = 0; const R = {};
  for (const t of TK) { let n = 0, ps = 0, pn = 0; for (const k in W[t]) for (const w of k.split('|')) if (s.includes(w)) { const g = W[t][k] ? 1.6 : 1; n += g; if (W[t][k]) { ps += W[t][k]; pn++; } } R[t] = pn ? ps / pn : null; if (n > bs) { bs = n; bt = t; } }
  const nein = / (gegen|kein|keine|keinen|nicht|nie|stopp|weg mit|schluss mit|ablehnen|lehnen) /.test(s); let pos = bt ? R[bt] : null;
  if (pos != null && nein && / (gegen|weg mit|schluss mit|lehnen|kein|keine|keinen) /.test(s) && pos !== 3) pos = 6 - pos; // „Wir sind gegen Kernkraft“ dreht die Richtung
  const wl = PROG.find(x => s.includes(x[0])); if (wl) { bt = wl[1]; pos = wl[2]; }
  const q = parteien.find(p => p.id !== ich && [p.short, ...p.short.split('/'), p.player].filter(Boolean).some(n => n.length > 1 && s.includes(' ' + n.toLowerCase() + ' '))), reg = /regierung|kanzler|koalition|minister/.test(s);
  const pers = Math.min(1, treffer(s, T.persoenlich)), ang = Math.min(1, treffer(s, T.angriff) * .5 + (q ? .35 : 0) + pers * .4), zahl = (roh.match(/\d+/g) || []).length + treffer(s, ['prozent', 'milliarden', 'studie', 'laut ', 'zum beispiel', 'konkret', 'schritt', 'maßnahme', 'paket', 'unser plan', 'gesetz', 'bis 20']), gross = (roh.match(/[A-ZÄÖÜ]{4,}/g) || []).length, ruf = (roh.match(/!/g) || []).length;
  const art = { angriff: q || reg ? ang : ang * .5, persoenlich: pers, fakten: Math.min(1, zahl * .4), naehe: Math.min(1, treffer(s, T.naehe) * .34), versprechen: Math.min(1, treffer(s, T.versprechen) * .45), laut: Math.min(1, gross * .4 + Math.max(0, ruf - 1) * .3) };
  // Verständlich ist, was einen Gedanken hat und nicht zu lang ist
  const kraft = wort < 3 ? .45 : wort < 6 ? .8 : wort <= 32 ? 1.12 : wort <= 45 ? .95 : .78;
  const ex = Math.min(1, treffer(s, GEGEN_DEMOKRATIE) * .6) * (DAGEGEN.test(s) ? 0 : 1);
  return { ex, t: bt, pos: pos == null ? null : Math.max(1, Math.min(5, Math.round(pos * 2) / 2)), art, q: q?.id || null, reg, sorry: treffer(s, T.sorry) > 0, leugnen: treffer(s, T.leugnen) > 0, kraft, wort, leer: wort < 3 };
}
// Eigene Worte sollen Spaß machen: Wer etwas Sinnvolles schreibt, bekommt immer eine solide Wirkung. Beleidigungen und Hetze bleiben, was sie sind
export const mild = v => v.leer || v.ex || v.art.persoenlich ? v : { ...v, kraft: Math.max(1.05, v.kraft), art: { ...v.art, fakten: Math.max(.5, v.art.fakten), naehe: Math.max(.4, v.art.naehe) } };
export function erklaer(v, themen) { // So sagt Urni, was er verstanden hat
  const L = []; if (v.t) L.push({ k: v.t, t: themen[v.t].name }); if (v.pos != null) L.push({ k: 'kurs', t: ['ganz links', 'eher links', 'Mitte', 'eher rechts', 'ganz rechts'][Math.round(v.pos) - 1] });
  if (v.ex) L.push({ k: 'achtung', t: 'gegen die Demokratie', s: 1 }); if (v.art.persoenlich) L.push({ k: 'achtung', t: 'beleidigend', s: 1 }); else if (v.art.angriff > .3) L.push({ k: 'kritik', t: 'Kritik' }); if (v.sorry) L.push({ k: 'ok', t: 'Entschuldigung' }); if (v.leugnen) L.push({ k: 'zu', t: 'Abstreiten' }); if (v.art.fakten > .3) L.push({ k: 'daten', t: 'konkret' }); if (v.art.naehe > .3) L.push({ k: 'herz', t: 'nahbar' }); if (v.art.versprechen > .4) L.push({ k: 'stern', t: 'Versprechen' }); if (v.art.laut > .3) L.push({ k: 'laut', t: 'laut' });
  return L;
}

// Eine ganze Rede: Satz für Satz. Gut ist, wer Abwechslung bringt, konkret wird, die Leute vor Ort anspricht und einen klaren Schluss hat.
export const TEILE = {
  fakten: { name: 'Zahlen und Fakten', kurz: 'Fakten', art: { fakten: .9 } }, geschichte: { name: 'Eine Geschichte', kurz: 'Geschichte', art: { naehe: .95 } }, versprechen: { name: 'Ein Versprechen', kurz: 'Versprechen', art: { versprechen: .75, fakten: .2 } }, hoffnung: { name: 'Hoffnung machen', kurz: 'Hoffnung', art: { hoffnung: .95 } },
  wir: { name: 'Zusammenhalt', kurz: 'Zusammenhalt', art: { naehe: .5, hoffnung: .45 } }, angriff: { name: 'Gegner angreifen', kurz: 'Angriff', art: { angriff: .8, fakten: .3 } }, sorge: { name: 'Sorgen und Wut', kurz: 'Wut', art: { angst: .8 } },
};
const kern = s => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, '').slice(0, 60);
export const redeKern = L => L.map(x => kern(x.text));
export function rede(text, parteien = [], ich, { land, orte = [], alt = [] } = {}) { // alt: Sätze aus früheren Reden. Wer sich wiederholt, langweilt
  const R = String(text || '').slice(0, 700).split(/(?<=[.!?\n])\s+|\n+/).map(x => x.trim()).filter(x => x.split(/\s+/).length > 1).slice(0, 9); if (!R.length) return { S: [], q: 0, plus: [], fehlt: [], t: null, ex: 0, wort: 0 };
  const ganz = ' ' + String(text).toLowerCase() + ' ', T = {}, L = R.map(satz => { const v = verstehe(satz, parteien, ich), s = ' ' + satz.toLowerCase().replace(/[.,;:!?„“"()]/g, ' ') + ' ', g = treffer(s, G.geschichte), ho = treffer(s, G.hoffnung), an = treffer(s, G.angst); if (v.t) T[v.t] = (T[v.t] || 0) + 1;
    const typ = v.art.persoenlich || v.art.angriff > .3 ? 'angriff' : g ? 'geschichte' : v.art.fakten > .3 ? 'fakten' : v.art.versprechen > .4 ? 'versprechen' : an > ho ? 'sorge' : ho ? 'hoffnung' : v.art.naehe > .3 ? 'wir' : v.t ? 'inhalt' : 'luft';
    return { text: satz, typ, t: v.t, pos: v.pos, q: v.q, reg: v.reg, ex: v.ex, art: { ...v.art, naehe: Math.min(1, v.art.naehe + (g ? .55 : 0)), hoffnung: Math.min(1, ho * .55), angst: Math.min(1, an * .5), ...(typ === 'luft' ? { luft: 1 } : {}) } }; });
  const n = L.length, arten = new Set(L.map(x => x.typ).filter(x => x !== 'luft')), t = Object.keys(T).sort((a, b) => T[b] - T[a])[0] || null, wort = ganz.trim().split(/\s+/).length, konkret = L.some(x => x.art.fakten > .3), ort = land && ganz.includes(land.toLowerCase()) || orte.some(o => ganz.includes(o.toLowerCase())), ende = treffer(' ' + L[n - 1].text.toLowerCase() + ' ', G.schluss) > 0, faden = t && T[t] >= Math.ceil(n / 3), nah = L.some(x => x.typ === 'geschichte' || x.art.naehe > .5), pers = L.some(x => x.art.persoenlich), laut = L.reduce((a, x) => a + x.art.laut, 0) / n, luft = L.filter(x => x.typ === 'luft').length / n, be = L.filter(x => alt.includes(kern(x.text))).length / n;
  const lang = n === 1 ? .25 : n === 2 ? .6 : n <= 7 ? 1 : .85, q = Math.max(.05, Math.min(1, .1 + .22 * lang + .2 * Math.min(1, arten.size / 4) + .12 * konkret + .1 * nah + .1 * !!ort + .1 * ende + .1 * !!faden - .35 * pers - .15 * laut - .2 * luft)) * (1 - .6 * be);
  const plus = [konkret && 'konkret', nah && 'nah an den Leuten', arten.size > 3 && 'abwechslungsreich', ort && 'von hier', ende && 'starker Schluss'].filter(Boolean), fehlt = [be > .3 && 'neue Sätze, diese kennen die Leute schon', n < 3 && 'mehr als zwei Sätze', !t && 'ein Thema', !konkret && 'etwas Konkretes', !nah && 'eine Geschichte aus dem Alltag', !ort && land && `ein Bezug zu ${land}`, !ende && 'ein klarer Schluss'].filter(Boolean);
  return { S: L, q, plus, fehlt, t, ex: Math.min(1, L.reduce((a, x) => a + x.ex, 0)), wort, pers };
}
