// Politivo – Spieldaten. Alles hier lässt sich ohne Programmierkenntnisse ändern.

// ---------- Themen ----------
// Jede Partei steht pro Thema auf einer Position von 1 bis 5.
export const TOPICS = {
  steuern: { name: 'Steuern', scale: [
    'Vermögensteuer einführen, hohe Einkommen deutlich stärker belasten',
    'Kleine und mittlere Einkommen entlasten, Spitzeneinkommen belasten',
    'Steuern stabil halten und das System vereinfachen',
    'Betriebe und Einkommen spürbar entlasten',
    'Steuern für alle kräftig senken, Staat verkleinern'] },
  sozial: { name: 'Soziales und Rente', scale: [
    'Leistungen stark ausbauen, Mindestrente einführen',
    'Renten und Leistungen sichern und schrittweise erhöhen',
    'Niveau halten und gezielter verteilen',
    'Mehr Arbeitsanreize und strengere Auflagen',
    'Sozialausgaben begrenzen, auf private Vorsorge setzen'] },
  klima: { name: 'Klima und Energie', scale: [
    'So schnell wie möglich klimaneutral, mit klaren Vorgaben',
    'Erneuerbare zügig ausbauen und sozial abfedern',
    'Klimaziele über Markt und Technik erreichen, ohne Verbote',
    'Bezahlbare Energie zuerst, Klimaziele strecken',
    'Klimavorgaben abschaffen, Kohle, Gas und Kernkraft nutzen'] },
  migration: { name: 'Migration', scale: [
    'Offene Aufnahme, legale Fluchtwege und Bleiberecht',
    'Asylrecht schützen und Integration fördern',
    'Fachkräfte anwerben, irreguläre Zuwanderung begrenzen',
    'Grenzen stärker kontrollieren, mehr zurückweisen und abschieben',
    'Zuwanderung weitgehend stoppen, Asylrecht stark einschränken'] },
  sicherheit: { name: 'Innere Sicherheit', scale: [
    'Bürgerrechte ausweiten, Überwachung abbauen',
    'Datenschutz wahren und auf Prävention setzen',
    'Polizei besser ausstatten, Rechte wahren',
    'Mehr Polizei und mehr Befugnisse',
    'Harte Strafen und umfassende Befugnisse'] },
  wohnen: { name: 'Wohnen', scale: [
    'Bundesweiten Mietendeckel einführen',
    'Mietpreisbremse verschärfen, Sozialwohnungen bauen',
    'Bauen fördern und Mieter schützen',
    'Bauvorschriften abbauen, Eigentum fördern',
    'Markt öffnen, Mietpreisbremse abschaffen'] },
  eu: { name: 'Europa', scale: [
    'Europäischen Bundesstaat mit starkem Parlament aufbauen',
    'EU vertiefen und mehr gemeinsam entscheiden',
    'EU erhalten, reformieren und Bürokratie abbauen',
    'Mehr Entscheidungen zurück an die Staaten geben',
    'EU verlassen oder durch losen Staatenbund ersetzen'] },
  verteidigung: { name: 'Verteidigung', scale: [
    'Abrüsten und keine Waffen exportieren',
    'Diplomatie vor Militär, Ausgaben begrenzen',
    'Bundeswehr solide ausstatten, Freiwillige gewinnen',
    'Bundeswehr deutlich vergrößern, Wehrpflicht einführen',
    'Zur stärksten Armee Europas ausbauen'] },
};
export const TOPIC_KEYS = Object.keys(TOPICS);

// ---------- Lage im Land ----------
export const INDICATORS = {
  wirtschaft: { name: 'Wirtschaft', min: 'Wirtschaft', kurz: 'Wirtschaft' },
  arbeit: { name: 'Arbeitsmarkt', min: 'Arbeit', kurz: 'Arbeit' },
  soziales: { name: 'Zusammenhalt', min: 'Soziales', kurz: 'Soziales' },
  sicherheit: { name: 'Sicherheitsgefühl', min: 'Inneres', kurz: 'Sicherheit' },
  klima: { name: 'Klima und Umwelt', min: 'Umwelt', kurz: 'Klima' },
  wohnen: { name: 'Wohnen', min: 'Bauen', kurz: 'Wohnen' },
  haushalt: { name: 'Staatskasse', min: 'Finanzen', kurz: 'Kasse' },
};
export const IND_KEYS = Object.keys(INDICATORS);

// ---------- Wählergruppen ----------
// ideal: Startwunsch je Thema (wird jede Partie leicht neu ausgewürfelt), sal: wie wichtig das Thema ist
const G = (name, w, ideal, sal, ind, kurz) => ({ name, kurz, w,
  ideal: Object.fromEntries(TOPIC_KEYS.map((t, i) => [t, ideal[i]])),
  sal: Object.fromEntries(TOPIC_KEYS.map((t, i) => [t, sal[i]])), ind });
export const GROUPS = {
  //                                               St  So  Kl  Mi  Si  Wo  EU  Ve      Wichtigkeit
  jung:     G('Studierende und Azubis', .10,      [2.5,2.5,2.0,2.5,2.5,1.5,2.0,2.5], [.7,.8,1.4,.8,.6,1.5,.8,.8], { wohnen: 3, klima: 2, arbeit: 2 }, 'Junge'),
  familien: G('Familien', .17,                    [3.0,2.5,3.0,3.0,3.0,2.5,3.0,3.0], [1.2,1.1,.8,.8,1.0,1.4,.5,.6], { wohnen: 3, soziales: 2, wirtschaft: 2 }, 'Familien'),
  rente:    G('Rentnerinnen und Rentner', .20,    [3.0,2.0,3.0,3.5,3.5,3.0,3.0,3.0], [.7,1.7,.7,.9,1.2,.6,.6,.8], { soziales: 3, sicherheit: 2, haushalt: 1 }, 'Rentner'),
  industrie:G('Industrie und Handwerk', .14,      [3.0,3.0,3.5,3.5,3.0,3.0,3.0,3.0], [1.3,1.0,1.3,1.0,.7,.7,.6,.7], { arbeit: 3, wirtschaft: 3 }, 'Industrie'),
  selbst:   G('Selbstständige', .08,              [4.0,3.5,3.0,3.0,3.0,3.5,2.5,3.5], [1.7,.8,.9,.7,.7,.7,1.0,.5], { wirtschaft: 4, haushalt: 2 }, 'Selbstständige'),
  land:     G('Dörfer und Kleinstädte', .12,      [3.5,3.0,3.5,3.5,3.5,3.5,3.5,3.5], [1.0,.9,1.2,1.0,1.0,.7,.8,.7], { wirtschaft: 2, sicherheit: 2, arbeit: 2 }, 'Land'),
  stadt:    G('Großstädte', .09,                  [2.5,2.5,2.0,2.5,2.5,2.0,2.0,2.5], [.8,.9,1.2,.8,.9,1.7,.8,.6], { wohnen: 4, klima: 2, sicherheit: 1 }, 'Stadt'),
  oeffi:    G('Pflege, Schule und Verwaltung', .10,[2.5,2.0,2.5,2.5,2.5,2.5,2.5,2.5], [.9,1.4,.9,.8,.9,.8,.7,.8], { soziales: 3, haushalt: 2, arbeit: 1 }, 'Pflege'),
  gering:   G('Menschen mit wenig Geld', .10,     [2.0,2.0,3.0,3.0,3.0,1.5,3.0,2.5], [1.2,1.6,.7,.9,.8,1.6,.4,.6], { soziales: 3, wohnen: 3, arbeit: 2 }, 'Geringverdiener'),
};
export const GROUP_KEYS = Object.keys(GROUPS);

// ---------- Echte Parteien ----------
// Positionen stark vereinfacht nach den Wahlprogrammen zur Bundestagswahl 2025.
// Reihenfolge: Steuern, Soziales, Klima, Migration, Sicherheit, Wohnen, Europa, Verteidigung
const P = (short, name, color, pos, focus) => ({ short, name, color,
  pos: Object.fromEntries(TOPIC_KEYS.map((t, i) => [t, pos[i]])), focus });
export const REAL = {
  union:  P('CDU/CSU', 'Union aus CDU und CSU', '#2B2B2B', [4,4,3,4,4,4,3,4], ['steuern','migration','sicherheit']),
  afd:    P('AfD', 'Alternative für Deutschland', '#009EE0', [5,4,5,5,5,5,5,4], ['migration','klima','eu']),
  spd:    P('SPD', 'Sozialdemokratische Partei Deutschlands', '#E3000F', [2,2,2,3,3,2,2,3], ['sozial','steuern','wohnen']),
  gruene: P('Grüne', 'Bündnis 90/Die Grünen', '#409A3C', [2,2,1,2,2,2,2,3], ['klima','sozial','eu']),
  linke:  P('Linke', 'Die Linke', '#BE3075', [1,1,1,1,1,1,3,1], ['wohnen','sozial','steuern']),
  bsw:    P('BSW', 'Bündnis Soziale Gerechtigkeit und Wirtschaftliche Vernunft', '#7D254F', [2,2,4,4,4,1,4,1], ['verteidigung','sozial','migration']),
  fdp:    P('FDP', 'Freie Demokratische Partei', '#F5CC00', [5,5,3,3,2,5,3,5], ['steuern','sozial','wohnen']),
  fw:     P('FW', 'Freie Wähler', '#F29200', [4,4,4,4,4,4,3,4], ['steuern','sicherheit','wohnen']),
  volt:   P('Volt', 'Volt Deutschland', '#502379', [2,3,1,2,2,2,1,3], ['eu','klima','wohnen']),
  tier:   P('Tierschutz', 'Partei Mensch Umwelt Tierschutz', '#0F8B8D', [1,2,1,2,3,1,3,1], ['klima','wohnen','sozial']),
};

export const EIGENE_FARBEN = ['#D7263D','#E46A1A','#E0B400','#6B8E23','#2E8B57','#0E8C8C','#1C6DD0','#5B3FA8','#B0307C','#6D4C41','#33415C','#17162B'];

// ---------- Startvorteile ----------
export const TRAITS = {
  basis:   { name: 'Starke Basis', desc: 'Mehr Mitglieder, stärkere Teams' },
  medien:  { name: 'Medienprofis', desc: 'Alles, was bekannt macht, wirkt stärker' },
  finanz:  { name: 'Volle Kasse', desc: 'Mehr Geld, jeden Monat' },
  serioes: { name: 'Guter Ruf', desc: 'Mehr Vertrauen, Angriffe treffen halb' },
  daten:   { name: 'Datenteam', desc: 'Abteilung Daten gleich auf Stufe 1' },
};

// ---------- Aufträge für Teams ----------
// Jedes Team bekommt pro Monat einen Auftrag. wo: Bundesland, partei, thema oder nichts
export const AUFTRAG = {
  wk:     { name: 'Wahlkampf', wo: 'land', desc: 'Präsenz aufbauen. Sind andere auch da, gewinnt der Stärkere.' },
  buero:  { name: 'Büro bauen', wo: 'land', cost: 40, desc: 'Bleibt für immer und stärkt Teams vor Ort. Kostet 3 T€ Miete im Monat.' },
  stoer:  { name: 'Stören', wo: 'land', desc: 'Senkt die Präsenz eines Gegners. Ist er selbst vor Ort, geht es oft schief.' },
  akte:   { name: 'Ermitteln', wo: 'partei', desc: 'Sammelt Material über einen Gegner.' },
  innen:  { name: 'Aufräumen', desc: 'Schwächt Akten, die andere über euch haben. Mehr Einheit.' },
  demo:   { name: 'Neuwahl-Demo', wer: 'opp', cost: 25, desc: 'Mehr Neuwahldruck, vor allem wenn das Land unzufrieden ist.' },
  mv:     { name: 'Misstrauensvotum', wer: 'mv', desc: 'Mit 316 Stimmen übernehmt ihr das Kanzleramt.' },
  gesetz: { name: 'Eigenes Gesetz', wer: 'bt', wo: 'gesetz', desc: 'Nächsten Monat wird abgestimmt.' },
  dialog: { name: 'Bürgerdialog', wer: 'reg', cost: 10, desc: 'Senkt den Neuwahldruck.' },
  ressort:{ name: 'Sofortprogramm', wer: 'ressort', wo: 'ressort', desc: 'Verbessert die Lage aus einem eurer Ministerien.' },
};
export const VOLL = 20; // Aufpreis für ein Team mit voller Kraft (in Tausend Euro)

// ---------- Taktikkarten ----------
// typ: angriff, falle, plus. ziel: partei, land, gruppe, thema. n: wie oft im Stapel
const T = (typ, name, cost, desc, ziel, n = 3, wer) => ({ typ, name, cost, desc, ziel, n, wer });
export const TAKTIK = {
  schlamm:   T('angriff', 'Schlammschlacht', 10, 'Gegner verliert 8 Vertrauen, ihr 3.', 'partei', 4),
  entlarven: T('angriff', 'Entlarvt', 15, 'Kostet Vertrauen. Doppelt, wenn der Gegner gerade den Kurs gewechselt hat.', 'partei', 3),
  abwerben:  T('angriff', 'Überläufer', 20, 'Klaut ein Achtel der Mitglieder.', 'partei', 3),
  spender:   T('angriff', 'Spender abwerben', 10, 'Klaut bis zu 45 T€.', 'partei', 3),
  leak:      T('angriff', 'Chat-Leak', 25, 'Gegner verliert 15 Einheit.', 'partei', 3),
  shitstorm: T('angriff', 'Shitstorm', 15, 'Gegner verliert 11 Vertrauen. Kann euch selbst treffen.', 'partei', 3),
  klage:     T('angriff', 'Einstweilige Verfügung', 20, 'Gegner hat nächsten Monat ein Team weniger.', 'partei', 3),
  maulwurf:  T('angriff', 'Maulwurf', 15, 'Zeigt Hand und Mission des Gegners. Akte +1.', 'partei', 2),
  kleben:    T('angriff', 'Plakate überkleben', 10, 'Halbiert die Präsenz des stärksten Gegners in einem Land.', 'land', 4),
  dementi:   T('falle', 'Dementi', 10, 'Wehrt den nächsten Angriff ab.', null, 4),
  gegen:     T('falle', 'Gegenschlag', 20, 'Der nächste Angriff trifft den Angreifer.', null, 3),
  anwalt:    T('falle', 'Staranwalt', 15, 'Die nächste Akte gegen euch wirkt nur halb.', null, 3),
  viral:     T('plus', 'Viraler Clip', 10, 'Bekanntheit +10.', null, 4),
  prime:     T('plus', 'Primetime', 30, 'Bekanntheit +8, Vertrauen +5.', null, 3),
  konzert:   T('plus', 'Promi-Konzert', 25, 'Präsenz +3 in einem Land.', 'land', 3),
  bus:       T('plus', 'Bustour', 20, 'Präsenz +1 in einem Land und allen Nachbarn.', 'land', 4),
  blitz:     T('plus', 'Blitzbüro', 25, 'Sofort ein Büro, ohne Team.', 'land', 3),
  extra:     T('plus', 'Überstunden', 0, 'Zwei Teams mehr in diesem Monat. Einheit −7.', null, 4),
  crowd:     T('plus', 'Crowdfunding', 0, 'Rund 40 T€ und neue Mitglieder.', null, 4),
  gross:     T('plus', 'Großspender', 0, '95 T€. Fliegt es auf, kostet es 11 Vertrauen.', null, 3),
  verspr:    T('plus', 'Wahlversprechen', 10, 'Eine Wählergruppe steht fest zu euch.', 'gruppe', 3),
  kapern:    T('plus', 'Thema kapern', 15, 'Ein Thema wird für alle wichtig.', 'thema', 3),
  partei:    T('plus', 'Parteitag', 20, 'Einheit +18, Vertrauen +3.', null, 3),
  boykott:   T('plus', 'Boykott', 10, 'In einem Land zählt diesen Monat kein Wahlkampf.', 'land', 2),
  allianz:   T('plus', 'Geheime Absprache', 10, 'Ihr kämpft diesen Monat nicht gegeneinander. Verhältnis steigt.', 'partei', 3),
  nachschub: T('plus', 'Krisensitzung', 0, 'Nächsten Monat drei Karten mehr.', null, 2),
  endspurt:  T('plus', 'Endspurt', 30, 'Präsenz +0,7 in allen Ländern.', null, 3),
  strasse:   T('plus', 'Straßenprotest', 10, 'Neuwahldruck +12.', null, 3, 'opp'),
  bonus:     T('plus', 'Amtsbonus', 0, 'Vertrauen +7, Neuwahldruck −12.', null, 3, 'reg'),
  geschenk:  T('plus', 'Wahlgeschenk', 0, 'Alle Gruppen mögen euch mehr, die Staatskasse leidet.', null, 3, 'reg'),
};

// ---------- Parteizentrale ----------
export const ABT = {
  basis:     { name: 'Basis', stufen: ['+1 Team', 'Teams sind stärker', '+1 Team'] },
  medien:    { name: 'Medien', stufen: ['Jeden Monat bekannter', 'Karten 30 % billiger', '3 Karten pro Monat'] },
  finanzen:  { name: 'Finanzen', stufen: ['+12 T€ pro Monat', '+15 T€ pro Monat', '+20 T€ pro Monat'] },
  daten:     { name: 'Daten', stufen: ['Siegchancen, 3 Wählergruppen', 'Alle Wählergruppen', 'Ihr seht gegnerische Teams'] },
  abwehr:    { name: 'Abwehr', stufen: ['Angriffe treffen schwächer', 'Alle 3 Monate ein Dementi', 'Angriffe treffen kaum noch'] },
  recherche: { name: 'Recherche', stufen: ['Akten wachsen schneller', 'Akten treffen härter', 'Akte über den Stärksten wächst allein'] },
};
export const ABT_KOSTEN = [60, 120, 220];

// ---------- Ministerien ----------
export const AMT = { haushalt: '+25 T€ pro Monat', wirtschaft: '+1 Karte pro Monat', arbeit: '+1 Team', soziales: 'Alle Gruppen mögen euch mehr', sicherheit: 'Akten über euch schrumpfen', klima: 'Jeden Monat bekannter', wohnen: 'Büros zum halben Preis' };

// ---------- Gesetze ----------
// Jedes Gesetz hat Vor- und Nachteile. Die Summe aller Wirkungen ist bei jedem Gesetz gleich (+3).
const L = (name, desc, eff) => ({ name, desc, eff });
export const LAWS = {
  steuern: [
    L('Vermögensteuer', 'Große Vermögen zahlen jedes Jahr eine Abgabe.', { haushalt: 8, soziales: 3, wirtschaft: -5, arbeit: -3 }),
    L('Entlastung unten, Belastung oben', 'Tarif für kleine und mittlere Einkommen sinkt, Spitzensatz steigt.', { haushalt: 3, soziales: 4, wirtschaft: -2, arbeit: -2 }),
    L('Einfaches Steuerrecht', 'Weniger Ausnahmen, kürzere Steuererklärung.', { wirtschaft: 3, arbeit: 1, haushalt: -1 }),
    L('Entlastung für Betriebe', 'Unternehmensteuern sinken in drei Stufen.', { wirtschaft: 6, arbeit: 3, haushalt: -6 }),
    L('Große Steuersenkung', 'Einkommen- und Unternehmensteuern sinken deutlich.', { wirtschaft: 8, arbeit: 4, haushalt: -7, soziales: -2 })],
  sozial: [
    L('Mindestrente und Grundsicherung plus', 'Niemand im Alter unter einer festen Untergrenze.', { soziales: 10, wohnen: 2, haushalt: -7, wirtschaft: -2 }),
    L('Rentenniveau sichern', 'Das Rentenniveau wird langfristig festgeschrieben.', { soziales: 7, haushalt: -4 }),
    L('Leistungen aus einer Hand', 'Sozialleistungen werden gebündelt und digital beantragt.', { soziales: 3, haushalt: 1, arbeit: -1 }),
    L('Arbeit lohnt sich mehr', 'Höhere Freibeträge, strengere Pflichten beim Leistungsbezug.', { arbeit: 5, haushalt: 3, soziales: -5 }),
    L('Vorsorge am Kapitalmarkt', 'Ausgabenbremse und verpflichtende private Vorsorge.', { haushalt: 8, wirtschaft: 3, soziales: -8 })],
  klima: [
    L('Klimaneutral vorziehen', 'Früherer Kohleausstieg und verbindliche Jahresziele.', { klima: 11, wirtschaft: -5, arbeit: -2, haushalt: -1 }),
    L('Erneuerbare und Klimageld', 'Schneller Ausbau, Rückzahlung an alle pro Kopf.', { klima: 7, soziales: 2, haushalt: -6 }),
    L('Emissionshandel ausweiten', 'Der Preis steuert, die Technik bleibt offen.', { klima: 4, wirtschaft: 1, soziales: -2 }),
    L('Energiepreise senken', 'Abgaben auf Strom und Gas sinken, Zwischenziele entfallen.', { wirtschaft: 5, soziales: 3, klima: -3, haushalt: -2 }),
    L('Klimavorgaben streichen', 'Kraftwerke laufen länger, Auflagen entfallen.', { wirtschaft: 6, arbeit: 3, haushalt: 2, klima: -8 })],
  migration: [
    L('Bleiberecht und legale Wege', 'Mehr Aufnahme, schneller Zugang zu Arbeit und Sprache.', { arbeit: 5, soziales: 4, haushalt: -4, wohnen: -2 }),
    L('Integrationspaket', 'Sprachkurse ab Tag eins, Arbeitsverbote fallen.', { arbeit: 5, soziales: 2, haushalt: -4 }),
    L('Punktesystem für Fachkräfte', 'Klare Regeln für Zuzug, schnellere Verfahren.', { arbeit: 4, wirtschaft: 2, haushalt: -2, wohnen: -1 }),
    L('Grenzkontrollen und Rückführung', 'Dauerhafte Kontrollen, mehr Abschiebungen.', { sicherheit: 4, wohnen: 2, wirtschaft: -2, haushalt: -1 }),
    L('Aufnahmestopp', 'Kaum noch Zuzug, Asylverfahren stark eingeschränkt.', { sicherheit: 4, wohnen: 3, haushalt: 2, arbeit: -4, wirtschaft: -2 })],
  sicherheit: [
    L('Bürgerrechtspaket', 'Weniger Datenspeicherung, unabhängige Beschwerdestelle.', { soziales: 5, haushalt: 1, wirtschaft: 1, sicherheit: -4 }),
    L('Prävention vor Ort', 'Jugendarbeit, Beratung und sichere Plätze.', { soziales: 3, sicherheit: 2, haushalt: -2 }),
    L('Ausstattung für die Polizei', 'Neue Technik und bessere Wachen.', { sicherheit: 5, haushalt: -2 }),
    L('Mehr Polizei, mehr Befugnisse', 'Tausende neue Stellen und erweiterte Ermittlungsrechte.', { sicherheit: 9, haushalt: -4, soziales: -2 }),
    L('Null-Toleranz-Gesetz', 'Höhere Mindeststrafen und breite Überwachung.', { sicherheit: 11, haushalt: -3, soziales: -5 })],
  wohnen: [
    L('Bundesweiter Mietendeckel', 'Mieten werden eingefroren.', { wohnen: 6, soziales: 5, wirtschaft: -5, haushalt: -3 }),
    L('Sozialwohnungen und Mietbremse', 'Milliarden für den Bau, weniger Schlupflöcher.', { wohnen: 7, soziales: 3, haushalt: -5, wirtschaft: -2 }),
    L('Bauoffensive', 'Zuschüsse für alle, die neu bauen.', { wohnen: 6, arbeit: 1, haushalt: -4 }),
    L('Einfach bauen', 'Vorschriften fallen, Eigentum wird gefördert.', { wohnen: 5, wirtschaft: 3, arbeit: 1, klima: -4, soziales: -2 }),
    L('Freier Wohnungsmarkt', 'Mietpreisbremse läuft aus, Investoren bauen.', { wohnen: 4, wirtschaft: 5, haushalt: 2, soziales: -8 })],
  eu: [
    L('Initiative Bundesstaat Europa', 'Deutschland wirbt für eine europäische Verfassung.', { wirtschaft: 4, sicherheit: 2, klima: 2, haushalt: -5 }),
    L('Gemeinsame EU-Investitionen', 'Netze, Schienen und Forschung aus einem Topf.', { wirtschaft: 4, arbeit: 2, klima: 1, haushalt: -4 }),
    L('Bremse für EU-Bürokratie', 'Für jede neue Regel fallen zwei alte weg.', { wirtschaft: 4, klima: -1 }),
    L('Zuständigkeiten zurückholen', 'Mehr entscheidet wieder der Bundestag allein.', { soziales: 2, haushalt: 3, sicherheit: 1, wirtschaft: -3 }),
    L('Austrittsverhandlungen', 'Deutschland verhandelt über einen losen Staatenbund.', { haushalt: 10, sicherheit: 3, wirtschaft: -7, arbeit: -3 })],
  verteidigung: [
    L('Friedensinitiative', 'Abrüstung, Exportstopp und neue Gespräche.', { haushalt: 6, soziales: 3, sicherheit: -4, wirtschaft: -2 }),
    L('Mehr Diplomatie', 'Auswärtiger Dienst wächst, Wehretat wird gedeckelt.', { haushalt: 3, soziales: 2, sicherheit: -1, wirtschaft: -1 }),
    L('Solide Bundeswehr', 'Ersatzteile, Kasernen, gute Bezahlung.', { sicherheit: 5, haushalt: -2 }),
    L('Wehrpflicht und Aufwuchs', 'Mehr Soldatinnen und Soldaten, neue Standorte.', { sicherheit: 9, haushalt: -5, arbeit: -1 }),
    L('Stärkste Armee Europas', 'Großes Rüstungsprogramm mit Aufträgen im Inland.', { sicherheit: 11, wirtschaft: 3, haushalt: -9, soziales: -2 })],
};

// ---------- Ereignisse im Land ----------
// ind: Wirkung auf die Lage, heat: Thema wird für einige Monate wichtiger
// mon: nur in diesen Monaten (1 = Januar)
const E = (title, text, ind, heat, mon) => ({ title, text, ind, heat, mon });
export const EVENTS = {
  energie: E('Strom und Gas werden teurer', 'Betriebe und Haushalte bekommen höhere Rechnungen.', { wirtschaft: -5, soziales: -3 }, { klima: .7 }),
  export: E('Exporte ziehen an', 'Volle Auftragsbücher in vielen Branchen.', { wirtschaft: 6, haushalt: 3 }, { steuern: .4 }),
  werk: E('Großes Werk soll schließen', 'Tausende Beschäftigte bangen um ihre Stelle.', { arbeit: -6, wirtschaft: -3 }, { steuern: .6 }),
  flut: E('Hochwasser in drei Bundesländern', 'Orte müssen geräumt werden, Helfer sind im Dauereinsatz.', { klima: -4, haushalt: -4 }, { klima: .9 }),
  hitze: E('Rekordsommer', 'Wochenlang über 35 Grad, Felder vertrocknen.', { klima: -5 }, { klima: .8 }, [6, 7, 8]),
  miete: E('Mieten steigen auf Höchststand', 'In den Städten finden selbst Gutverdienende kaum noch etwas.', { wohnen: -6, soziales: -2 }, { wohnen: 1 }),
  bau: E('Bauzahlen brechen ein', 'So wenige neue Wohnungen wie lange nicht.', { wohnen: -5, arbeit: -2 }, { wohnen: .7 }),
  cyber: E('Hackerangriff auf Behörden', 'Ämter bleiben tagelang geschlossen.', { sicherheit: -5 }, { sicherheit: .8 }),
  polizei: E('Weniger Einbrüche gemeldet', 'Die Zahlen sinken das zweite Jahr in Folge.', { sicherheit: 5 }, {}),
  pflege: E('Streik in Kliniken und Heimen', 'Pflegekräfte fordern mehr Personal und Lohn.', { soziales: -5 }, { sozial: .8 }),
  rente: E('Rentenkasse schlägt Alarm', 'Die Reserven schmelzen schneller als geplant.', { haushalt: -4, soziales: -2 }, { sozial: .9 }),
  steuerplus: E('Steuerschätzung über Plan', 'Der Staat nimmt mehr ein als erwartet.', { haushalt: 7 }, { steuern: .6 }),
  loch: E('Loch im Haushalt', 'Es fehlen Milliarden, der Streit ums Sparen beginnt.', { haushalt: -7 }, { steuern: .7 }),
  asyl: E('Streit um Verteilung von Geflüchteten', 'Kommunen und Länder ringen um Geld und Unterkünfte.', { soziales: -2, haushalt: -2 }, { migration: .9 }),
  fachkraft: E('Zu wenige Fachkräfte', 'Handwerk, Pflege und Gastronomie suchen händeringend.', { arbeit: -3, wirtschaft: -3 }, { migration: .5, sozial: .3 }),
  eugipfel: E('EU-Gipfel endet im Streit', 'Die Mitgliedsstaaten finden keine gemeinsame Linie.', { wirtschaft: -2 }, { eu: .9 }),
  handel: E('Neues Handelsabkommen', 'Zölle fallen, Betriebe planen neue Stellen.', { wirtschaft: 4, arbeit: 3 }, { eu: .5 }),
  grenzkrise: E('Spannungen an Europas Grenzen', 'Die Bündnispartner beraten in Sondersitzungen.', { sicherheit: -5 }, { verteidigung: 1 }),
  frieden: E('Friedensgespräche beginnen', 'Erste Treffen machen vorsichtig Hoffnung.', { sicherheit: 4 }, { verteidigung: .7 }),
  startup: E('Gründerwelle', 'So viele neue Firmen wie seit Jahren nicht.', { wirtschaft: 4, arbeit: 3 }, {}),
  bahn: E('Bahn wird pünktlicher', 'Das neue Netz zahlt sich aus.', { klima: 3, soziales: 2 }, {}),
  kaltland: E('Viele fühlen sich abgehängt', 'Eine große Studie zeigt wachsende Unterschiede.', { soziales: -5 }, { sozial: .7, steuern: .4 }),
  ruhig: E('Ein ruhiger Monat', 'Keine großen Schlagzeilen. Zeit für Sacharbeit.', {}, {}),
};

// ---------- Entscheidungen für einzelne Parteien ----------
// wann: immer | opp | reg | kanzler | bt. risk: Wahrscheinlichkeit p, dass eff zusätzlich eintritt
const O = (label, eff, risk) => ({ label, eff, risk });
export const CARDS = {
  spender: { title: 'Ein Konzern will spenden', text: 'Er bietet eine große Summe an und erwartet nichts. Sagt er.', opts: [
    O('Annehmen und offenlegen', { money: 70, trust: -3 }), O('Still annehmen', { money: 110 }, { p: .4, text: 'Die Spende wird bekannt', eff: { trust: -13 } }), O('Ablehnen und darüber reden', { trust: 6 })] },
  foto: { title: 'Peinliches Foto aus dem Ortsverband', text: 'Es geht gerade durch alle Netzwerke.', opts: [
    O('Sofort entschuldigen', { trust: 2, unity: -4 }), O('Mit Humor kontern', { aw: 5 }, { p: .4, text: 'Der Witz kommt nicht an', eff: { trust: -7 } }), O('Aussitzen', { trust: -4 })] },
  jugend: { title: 'Die Jugendorganisation rebelliert', text: 'Sie will einen mutigeren Auftritt und droht mit Boykott.', opts: [
    O('Mehr Plätze auf der Liste geben', { unity: 6, bond: { jung: .7 }, bondNeg: { rente: -.3 } }), O('Ein Budget für eigene Aktionen', { money: -25, unity: 4, aw: 3 }), O('Hart bleiben', { unity: -7, trust: 2 })] },
  interview: { title: 'Schwieriges Interview', text: 'Die Moderation fragt dreimal nach einer Zahl aus eurem Programm.', opts: [
    O('Zugeben, dass ihr nachschauen müsst', { trust: 4, aw: 1 }), O('Eine Zahl schätzen', { trust: 1, aw: 3 }, { p: .5, text: 'Die Zahl war falsch', eff: { trust: -9 } }), O('Das Thema wechseln', { aw: 3, trust: -3 })] },
  hack: { title: 'Eure Website wurde gehackt', text: 'Mitgliederdaten könnten offen im Netz stehen.', opts: [
    O('Alle sofort informieren', { trust: 4, members: -400 }), O('Fachfirma beauftragen', { money: -30, trust: 1 }), O('Erst einmal abwarten', {}, { p: .55, text: 'Die Daten tauchen auf', eff: { trust: -11, members: -800 } })] },
  bauern: { title: 'Traktoren vor der Parteizentrale', text: 'Landwirte wollen wissen, wo ihr steht.', opts: [
    O('Rausgehen und zuhören', { bond: { land: .8 }, trust: 1 }), O('Zum runden Tisch einladen', { bond: { land: .4 }, trust: 3, money: -8 }), O('Auf Klimaziele verweisen', { bond: { jung: .5, stadt: .4 }, bondNeg: { land: -.7 } })] },
  streik: { title: 'Pflegekräfte bitten um Unterstützung', text: 'Sie streiken seit zwei Wochen.', opts: [
    O('Am Streik teilnehmen', { bond: { oeffi: .8, gering: .3 }, bondNeg: { selbst: -.5 } }), O('Als Vermittler auftreten', { trust: 4, aw: 2 }), O('Zur Rückkehr an die Arbeit mahnen', { bond: { selbst: .6, rente: .3 }, bondNeg: { oeffi: -.8 } })] },
  promi: { title: 'Ein Musiker will für euch werben', text: 'Millionen folgen ihm. Er sagt allerdings immer, was er denkt.', opts: [
    O('Gemeinsames Konzert', { aw: 9, money: -20 }, { p: .3, text: 'Er lästert über euer Programm', eff: { unity: -8, trust: -3 } }), O('Nur ein kurzes Video', { aw: 4 }), O('Freundlich absagen', { trust: 2 })] },
  austritt: { title: 'Bekanntes Mitglied droht zu gehen', text: 'Es kritisiert euren Kurs öffentlich.', opts: [
    O('Persönlich umstimmen', { unity: 5, trust: -1 }), O('Ziehen lassen', { unity: -3, members: -500, trust: 3 }), O('Ein Amt anbieten', { unity: 7, trust: -5 })] },
  faktencheck: { title: 'Faktencheck zu eurer Kampagne', text: 'Eine Redaktion findet einen Fehler auf euren Plakaten.', opts: [
    O('Plakate austauschen', { money: -25, trust: 5 }), O('Fehler online korrigieren', { trust: 1 }), O('Den Medien Parteilichkeit vorwerfen', { trust: -6, unity: 5, aw: 3 })] },
  schule: { title: 'Einladung in eine Berufsschule', text: '300 Azubis, keine vorbereiteten Fragen.', opts: [
    O('Hingehen, ohne Kameras', { bond: { jung: .7, industrie: .3 }, trust: 2 }), O('Hingehen, mit Kameras', { bond: { jung: .3 }, aw: 5 }), O('Termin absagen', { money: 5, bondNeg: { jung: -.4 } })] },
  mittelstand: { title: 'Handwerkskammer lädt ein', text: 'Alle klagen über Papierkram.', opts: [
    O('Bürokratieabbau versprechen', { bond: { selbst: .7, industrie: .4 }, trust: -1 }), O('Ehrlich sagen, was geht', { trust: 5 }), O('Nur ein Grußwort schicken', { bondNeg: { selbst: -.3 } })] },
  meme: { title: 'Ein Versprecher wird zum Hit', text: 'Das halbe Netz macht Witze über euch.', opts: [
    O('Selbst mitlachen', { aw: 6, trust: 1 }), O('Als T-Shirt verkaufen', { money: 25, aw: 4, unity: -3 }), O('Löschen lassen', { trust: -5, aw: 5 })] },
  leiter: { title: 'Zwei wollen auf Listenplatz eins', text: 'Beide Lager sammeln Unterschriften.', opts: [
    O('Mitglieder abstimmen lassen', { unity: 6, money: -20, members: 500 }), O('Doppelspitze', { unity: 4, trust: -2 }), O('Der Vorstand entscheidet', { unity: -6, trust: 1, money: 5 })] },
  kita: { title: 'Kita vor dem Aus', text: 'Eltern bitten alle Parteien um Hilfe.', opts: [
    O('Spendenlauf organisieren', { money: -15, bond: { familien: .8 }, members: 300 }), O('Im Netz bekannt machen', { bond: { familien: .4 }, aw: 3 }), O('An die Stadt verweisen', { bondNeg: { familien: -.4 } })] },
  tafel: { title: 'Die Tafel sucht Freiwillige', text: 'So viele Menschen standen noch nie an.', opts: [
    O('Mitglieder packen mit an', { bond: { gering: .8 }, unity: 3 }), O('Geld geben', { money: -20, bond: { gering: .5 }, trust: 2 }), O('Eine Pressemitteilung schreiben', { aw: 2, trust: -2 })] },
  senioren: { title: 'Seniorenbeirat lädt zum Kaffee', text: 'Es geht um Rente, Bus und Bankfilialen.', opts: [
    O('Einen Nachmittag Zeit nehmen', { bond: { rente: .7 } }), O('Sprechstunden bundesweit starten', { money: -25, bond: { rente: .9 }, trust: 2 }), O('Kurzes Video schicken', { bondNeg: { rente: -.3 }, aw: 1 })] },
  leck: { title: 'Internes Strategiepapier ist öffentlich', text: 'Darin stehen wenig schmeichelhafte Sätze über Wähler.', opts: [
    O('Um Entschuldigung bitten', { trust: -2, unity: -2 }), O('Echtheit bestreiten', { trust: 0 }, { p: .5, text: 'Die Echtheit wird belegt', eff: { trust: -14 } }), O('Verantwortliche entlassen', { trust: 2, unity: -8 })] },
  pakt: { title: 'Fairnessabkommen', text: 'Eine Stiftung schlägt allen Parteien Regeln für den Wahlkampf vor.', opts: [
    O('Unterschreiben', { trust: 5, aw: -1 }), O('Unterschreiben und bewerben', { trust: 4, aw: 3, money: -20 }), O('Ablehnen', { trust: -3, unity: 3 })] },
  // Opposition
  leak_gov: { wann: 'oppbt', title: 'Hinweis aus einem Ministerium', text: 'Jemand gibt euch vertrauliche Unterlagen über die Regierung.', opts: [
    O('An die Presse geben', { aw: 5, pressure: 9 }, { p: .3, text: 'Die Unterlagen waren gefälscht', eff: { trust: -10 } }), O('Im Ausschuss vorlegen', { trust: 4, pressure: 4 }), O('Zurückgeben', { trust: 3 })] },
  angebot: { wann: 'opp', title: 'Die Regierung bietet Zusammenarbeit an', text: 'Bei einem wichtigen Vorhaben braucht sie eure Hilfe.', opts: [
    O('Mitmachen', { trust: 6, pressure: -6 }), O('Bedingungen stellen', { trust: 2, aw: 3 }), O('Ablehnen und Neuwahl fordern', { pressure: 8, trust: -3 })] },
  // Regierung
  krach: { wann: 'reg', title: 'Streit in der Regierung', text: 'Zwei Ministerien arbeiten gegeneinander.', opts: [
    O('Nachtsitzung bis zur Einigung', { pressure: -5, unity: -3 }), O('Den Streit öffentlich austragen', { aw: 4, unity: 4, pressure: 7 }), O('Nachgeben', { pressure: -4, trust: -3, unity: -3 })] },
  notlage: { wann: 'reg', title: 'Unwetter zerstört Ortschaften', text: 'Die Menschen erwarten schnelle Hilfe.', opts: [
    O('Milliarden-Soforthilfe', { ind: { haushalt: -6, soziales: 5 }, trust: 5 }), O('Vor Ort anpacken', { trust: 3, aw: 3 }), O('Auf Versicherungen verweisen', { ind: { haushalt: 2 }, trust: -8, pressure: 5 })] },
  sparen: { wann: 'reg', title: 'Der Haushalt geht nicht auf', text: 'Irgendwo muss gekürzt werden.', opts: [
    O('Bei der Verwaltung sparen', { ind: { haushalt: 5, soziales: -2 }, bondNeg: { oeffi: -.6 } }), O('Investitionen verschieben', { ind: { haushalt: 5, wirtschaft: -3 } }), O('Neue Schulden aufnehmen', { ind: { haushalt: -4, wirtschaft: 3 }, trust: -2 })] },
  ruecktritt: { wann: 'reg', title: 'Vorwürfe gegen euer Kabinettsmitglied', text: 'Es geht um Reisen auf Staatskosten.', opts: [
    O('Rücktritt', { trust: 4, unity: -6 }), O('Untersuchung einleiten', { trust: 1 }, { p: .45, text: 'Die Vorwürfe stimmen', eff: { trust: -9, pressure: 5 } }), O('Vertrauen aussprechen', { unity: 4, trust: -5, pressure: 3 })] },
};
// TV-Duell (Angriff schlägt Gefühl, Fakten schlagen Angriff, Gefühl schlägt Fakten): kommt im letzten Monat vor jeder Wahl für alle gleichzeitig
export const DUELL = { opts: ['Angriff', 'Fakten', 'Gefühl'] };

export const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
// Gesetze zu diesen Themen brauchen auch eine Mehrheit im Bundesrat (35 von 69 Stimmen)
export const BR_THEMEN = ['steuern', 'sozial', 'wohnen', 'klima'];
export const LAENGEN = {
  kurz:   { name: 'Kurz', info: 'etwa 30 Minuten', kampagne: 7, amt: 7, wahlen: 2 },
  normal: { name: 'Normal', info: 'etwa eine Stunde', kampagne: 9, amt: 11, wahlen: 3 },
  lang:   { name: 'Lang', info: 'ein ganzer Abend', kampagne: 10, amt: 13, wahlen: 5 },
  endlos: { name: 'Endlos', info: 'bis ihr aufhört', kampagne: 8, amt: 10, wahlen: 999 },
};
// du: Wirkung eurer Aktionen, ki: Wirkung der KI-Aktionen, start: Anfangsbekanntheit der KI-Parteien
export const STUFEN = { leicht: { name: 'Leicht', du: 1.35, ki: .7, start: .8 }, normal: { name: 'Normal', du: 1.12, ki: .9, start: .95 }, schwer: { name: 'Schwer', du: 1, ki: 1.15, start: 1.05 } };
export const SITZE = 630;
