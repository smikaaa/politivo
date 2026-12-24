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

// ---------- Aufträge für Teams ----------
// Jedes Team bekommt pro Monat einen Auftrag. wo: Bundesland, partei, thema oder nichts
export const AUFTRAG = {
  wk:     { name: 'Aktion vor Ort', wo: 'land' },
  buero:  { name: 'Büro bauen', wo: 'land', cost: 40, desc: 'Bleibt für immer und stärkt eure Aktionen dort. 3 T€ Miete im Monat.' },
  akte:   { name: 'Ermitteln', wo: 'partei', desc: 'Sammelt Material über einen Gegner.' },
  innen:  { name: 'Aufräumen', desc: 'Schwächt Akten, die andere über euch haben. Mehr Einheit.' },
  demo:   { name: 'Neuwahl-Demo', wer: 'opp', cost: 25, desc: 'Mehr Neuwahldruck, vor allem wenn das Land unzufrieden ist.' },
  mv:     { name: 'Misstrauensvotum', wer: 'mv', desc: 'Mit 316 Stimmen übernehmt ihr das Kanzleramt.' },
  gesetz: { name: 'Eigenes Gesetz', wer: 'bt', wo: 'gesetz', desc: 'Nächsten Monat wird abgestimmt.' },
  dialog: { name: 'Bürgerdialog', wer: 'reg', cost: 10, desc: 'Senkt den Neuwahldruck.' },
  ressort:{ name: 'Sofortprogramm', wer: 'ressort', wo: 'ressort', desc: 'Verbessert die Lage aus einem eurer Ministerien.' },
};

// ---------- Taktikkarten ----------
// typ: angriff, falle, plus. ziel: partei, land, gruppe, thema. n: wie oft im Stapel
const T = (typ, name, cost, desc, ziel, n = 3, wer) => ({ typ, name, cost, desc, ziel, n, wer });
export const TAKTIK = {
  bart:      T('angriff', 'Bart-Attacke', 10, 'Malt Bärte auf alle Plakate. Halbiert die Präsenz des Stärksten in einem Land.', 'land', 4),
  torte:     T('angriff', 'Tortenwurf', 10, 'Mitten ins Gesicht: 8 Vertrauen weg. Ihr werdet dafür bekannter.', 'partei', 4),
  remix:     T('angriff', 'Autotune-Remix', 15, 'Die Rede wird zum Sommerhit. Gegner −6 Vertrauen, ihr +6 Bekanntheit.', 'partei', 3),
  pizza:     T('angriff', '40 Pizzen bestellt', 5, 'Mit extra Ananas. Der Gegner zahlt 30 T€.', 'partei', 4),
  tresor:    T('angriff', 'Griff in den Tresor', 15, 'Klaut bis zu 45 T€.', 'partei', 3),
  shitstorm: T('angriff', 'Shitstorm', 15, 'Gegner −11 Vertrauen. Kann euch selbst treffen.', 'partei', 3),
  chat:      T('angriff', 'Gruppenchat-Leak', 20, 'Alle lesen mit. Gegner −15 Einheit.', 'partei', 3),
  schluessel:T('angriff', 'Autoschlüssel versteckt', 20, 'Der Gegner hat nächsten Monat ein Team weniger.', 'partei', 3),
  abwerben:  T('angriff', 'Überläufer', 20, 'Klaut ein Achtel der Mitglieder.', 'partei', 3),
  maulwurf:  T('angriff', 'Maulwurf', 15, 'Zeigt Karten und Mission des Gegners. Akte +1.', 'partei', 2),
  dementi:   T('falle', 'Dementi', 10, 'Wehrt den nächsten Streich ab.', null, 4),
  gegen:     T('falle', 'Spiegel', 20, 'Der nächste Streich trifft den, der ihn spielt.', null, 3),
  anwalt:    T('falle', 'Staranwalt', 15, 'Die nächste Akte gegen euch wirkt nur halb.', null, 3),
  viral:     T('plus', 'Tanzvideo', 10, 'Bekanntheit +10. Peinlich, aber es wirkt.', null, 4),
  prime:     T('plus', 'Primetime', 30, 'Bekanntheit +8, Vertrauen +5.', null, 3),
  konzert:   T('plus', 'Überraschungskonzert', 25, 'Präsenz +3 in einem Land.', 'land', 3),
  bus:       T('plus', 'Bustour', 20, 'Präsenz +1 in einem Land und allen Nachbarn.', 'land', 4),
  blitz:     T('plus', 'Blitzbüro', 25, 'Sofort ein Büro, ohne Team.', 'land', 3),
  extra:     T('plus', 'Nachtschicht', 0, 'Zwei Teams mehr in diesem Monat. Einheit −7.', null, 4),
  crowd:     T('plus', 'Flohmarkt', 0, 'Rund 40 T€ und neue Mitglieder.', null, 4),
  gross:     T('plus', 'Koffer voller Geld', 0, '95 T€. Fliegt es auf, kostet es 11 Vertrauen.', null, 3),
  partei:    T('plus', 'Teambuilding', 20, 'Einheit +18, Vertrauen +3.', null, 3),
  allianz:   T('plus', 'Kaffee trinken', 5, 'Das Verhältnis zu einer Partei wird viel besser.', 'partei', 2),
  nachschub: T('plus', 'Geistesblitz', 0, 'Nächsten Monat drei Karten mehr.', null, 2),
  endspurt:  T('plus', 'Endspurt', 30, 'Präsenz +0,7 in allen Ländern.', null, 3),
  wette:     T('plus', 'Frechheit siegt', 0, 'Münzwurf: +90 T€ oder −40 T€.', null, 3),
  strasse:   T('plus', 'Hupkonzert', 10, 'Neuwahldruck +12.', null, 3, 'opp'),
  bonus:     T('plus', 'Staatsbesuch', 0, 'Vertrauen +7, Neuwahldruck −12.', null, 3, 'reg'),
  geschenk:  T('plus', 'Wahlgeschenk', 0, 'Alle Gruppen mögen euch mehr, die Staatskasse leidet.', null, 3, 'reg'),
};

// ---------- Parteizentrale ----------
export const ABT = {
  basis:     { name: 'Basis', stufen: ['+1 Team', 'Teams sind stärker', '+1 Team'] },
  medien:    { name: 'Medien', stufen: ['Jeden Monat bekannter', 'Karten 30 % billiger', '3 Karten pro Monat'] },
  finanzen:  { name: 'Finanzen', stufen: ['+12 T€ pro Monat', '+15 T€ pro Monat', '+20 T€ pro Monat'] },
  daten:     { name: 'Daten', stufen: ['Siegchancen, 3 Geschmäcker', 'Alle Geschmäcker', 'Ihr seht gegnerische Teams'] },
  abwehr:    { name: 'Abwehr', stufen: ['Streiche treffen schwächer', 'Alle 3 Monate ein Dementi', 'Streiche treffen kaum noch'] },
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
  koffer: { title: 'Ein Koffer vor der Tür', text: 'Darin: ein Haufen Geld und ein Zettel. „Viel Glück!“', opts: [
    O('Behalten', { money: 110 }, { p: .4, text: 'Der Koffer war geklaut', eff: { trust: -13 } }), O('Zur Polizei bringen', { trust: 7 }), O('Öffentlich verlosen', { aw: 8, members: 900 }), O('Den Koffer beim Rivalen abstellen', { aw: 2, unity: 4 }, { p: .45, text: 'Die Kamera hat alles gefilmt', eff: { trust: -10 } }), O('Im Garten vergraben', { money: 55, unity: -4 })] },
  foto: { title: 'Dein Partyfoto ist im Netz', text: 'Mit Krawatte um den Kopf. Halb Deutschland lacht.', opts: [
    O('Als Plakat drucken', { aw: 10, money: -20 }, { p: .3, text: 'Die Älteren sind entsetzt', eff: { trust: -7 } }), O('„Das war mein Zwilling“', { aw: 5 }, { p: .6, text: 'Glaubt dir keiner', eff: { trust: -9 } }), O('Ehrlich dazu stehen', { trust: 4, aw: 2 }), O('Ein noch schlimmeres Foto vom Rivalen suchen', { aw: 4, trust: -3, unity: 3 }), O('Offline gehen', { trust: -4, unity: 2 })] },
  strom: { title: 'Stromausfall bei deiner Rede', text: 'Kein Mikro, kein Licht, 800 Leute im Dunkeln.', opts: [
    O('Einfach brüllen', { trust: 6 }, { p: .4, text: 'Stimme weg, eine Woche lang', eff: { trust: -10, aw: 4 } }), O('Alle Handys an, Lichtermeer', { aw: 9, bond: { jung: .5 } }), O('Ein Lied anstimmen', { aw: 7, bond: { rente: .6 } }, { p: .3, text: 'Falscher Text, falscher Ton', eff: { trust: -5 } }), O('Nach Hause schicken', { trust: -4 }), O('Freibier im Dunkeln', { money: -15, bond: { familien: .3, land: .6 }, aw: 3 })] },
  jugend: { title: 'Deine Jugend rebelliert', text: 'Sie haben dein Büro besetzt und Pizza bestellt. Auf deine Rechnung.', opts: [
    O('Mitessen und zuhören', { unity: 6, money: -10 }), O('Ihnen das Mikro geben', { aw: 7, bond: { jung: .8 } }, { p: .35, text: 'Sie beleidigen alle Rentner', eff: { bondNeg: { rente: -1 }, trust: -4 } }), O('Rauswerfen', { unity: -9, trust: 2 }), O('Eigenes Budget geben', { money: -35, unity: 9, members: 700 }), O('Zurückbesetzen', { aw: 5, unity: -3 })] },
  interview: { title: 'Live im Radio', text: '„Was kostet eigentlich ein Döner?“', opts: [
    O('„Drei Euro“', { aw: 3 }, { p: .7, text: 'Das Land lacht dich aus', eff: { trust: -8 } }), O('„Zu viel!“', { trust: 4, bond: { gering: .5 } }), O('Eine Runde Döner fürs Studio', { money: -10, aw: 6, trust: 2 }), O('„Ich koche selbst“', { trust: 1, bond: { familien: .4 } }), O('So tun, als wäre die Leitung tot', { aw: 4, trust: -5 })] },
  hack: { title: 'Eure Website spielt nur noch Schlager', text: 'Hacker. Sie wollen 40 T€.', opts: [
    O('Zahlen', { money: -40 }), O('Laut aufdrehen', { aw: 8, bond: { rente: .5 } }, { p: .35, text: 'Mitgliederdaten geklaut', eff: { trust: -9, members: -900 } }), O('Selbst zurückhacken', { unity: 5 }, { p: .5, text: 'Ihr habt aus Versehen euer Konto gelöscht', eff: { money: -60 } }), O('Profis holen', { money: -25, trust: 3 }), O('Den Rivalen beschuldigen', { aw: 4, trust: -3 })] },
  promi: { title: 'Ein Schlagerstar will dir helfen', text: 'Er bringt Glitzer, Nebel und eine sehr laute Meinung mit.', opts: [
    O('Volle Show', { aw: 11, money: -30 }, { p: .3, text: 'Er lästert auf der Bühne über euch', eff: { unity: -9, trust: -3 } }), O('Nur ein Duett', { aw: 5, bond: { rente: .5 } }), O('Lieber den Star vom Rivalen abwerben', { aw: 6, money: -15 }), O('Absagen', { trust: 2 }), O('Als Kandidat aufstellen', { aw: 8, members: 1200, unity: -6 })] },
  oma: { title: 'Deine Oma wird interviewt', text: 'Sie erzählt ALLES.', opts: [
    O('Laufen lassen', { trust: 7, bond: { rente: .7 } }, { p: .4, text: 'Auch die Sache mit dem Schulverweis', eff: { trust: -9 } }), O('Dazusetzen und Kuchen essen', { trust: 4, bond: { rente: .6, familien: .4 } }), O('Stecker ziehen', { trust: -6 }), O('Oma ins Wahlkampfteam holen', { unity: 6, bond: { rente: .9 }, money: -10 })] },
  bauern: { title: 'Traktoren vor der Zentrale', text: 'Hundert Stück. Und einer davon steht auf deinem Fahrrad.', opts: [
    O('Mitfahren', { bond: { land: .9 }, aw: 4 }, { p: .3, text: 'Du fährst in ein Blumenbeet', eff: { trust: -4, aw: 3 } }), O('Kaffee für alle', { money: -12, bond: { land: .6 }, trust: 2 }), O('Klima erklären', { bond: { jung: .6, stadt: .5 }, bondNeg: { land: -.9 } }), O('Neues Fahrrad verlangen', { aw: 4, trust: -3 }), O('Durch den Hinterausgang', { trust: -5 })] },
  wette2: { title: 'Wette im Livestream', text: 'Wenn du 10.000 Likes bekommst, färbst du dir die Haare.', opts: [
    O('In Parteifarbe', { aw: 8, unity: 5 }), O('Regenbogen', { aw: 10, bond: { jung: .7 }, bondNeg: { land: -.4 } }), O('Glatze', { aw: 9, trust: 3 }), O('Perücke tragen', { aw: 6 }, { p: .5, text: 'Sie fliegt im Interview davon', eff: { trust: -7, aw: 3 } }), O('Kneifen', { trust: -6 })] },
  streik: { title: 'Pflegekräfte streiken', text: 'Sie wollen wissen, auf wessen Seite du stehst.', opts: [
    O('Mitstreiken', { bond: { oeffi: 1, gering: .4 }, bondNeg: { selbst: -.6 } }), O('Einen Tag mitarbeiten', { trust: 6, bond: { oeffi: .6 } }, { p: .25, text: 'Du fällst in Ohnmacht', eff: { aw: 5, trust: -3 } }), O('Vermitteln', { trust: 4 }), O('Geld sammeln', { money: -25, bond: { oeffi: .8 }, trust: 3 }), O('Zur Arbeit rufen', { bond: { selbst: .7, industrie: .3 }, bondNeg: { oeffi: -1 } })] },
  tattoo: { title: 'Ein Fan hat dein Gesicht tätowiert', text: 'Leider auf dem Hintern. Leider mit Tippfehler.', opts: [
    O('Zum Essen einladen', { trust: 3, aw: 5 }), O('Korrektur bezahlen', { money: -8, trust: 2, unity: 3 }), O('Tattoo-Aktion für alle', { aw: 9, money: -25, members: 1100 }, { p: .3, text: 'Alle haben den Tippfehler', eff: { trust: -6 } }), O('Selbst eins stechen lassen', { unity: 8, aw: 5 }), O('Nie davon gehört', { trust: -2 })] },
  liste: { title: 'Zwei wollen auf Platz eins', text: 'Im Flur wird schon geschubst.', opts: [
    O('Abstimmen lassen', { unity: 6, money: -15 }), O('Armdrücken', { aw: 7, unity: 3 }, { p: .3, text: 'Ein Arm ist gebrochen', eff: { unity: -8, trust: -3 } }), O('Beide nehmen', { unity: 4, trust: -3 }), O('Selbst auf Platz eins', { unity: -7, aw: 4 }), O('Losen', { unity: 1, trust: -1 }, { p: .5, text: 'Der Falsche gewinnt', eff: { unity: -6 } })] },
  drohne: { title: 'Eine Drohne filmt eure Sitzung', text: 'Ihr esst gerade Kuchen. Sehr viel Kuchen.', opts: [
    O('Winken', { aw: 5, trust: 1 }), O('Abschießen', { aw: 6 }, { p: .5, text: 'Es war die vom Fernsehen', eff: { money: -40, trust: -4 } }), O('Kuchen an alle Haustüren', { money: -30, bond: { familien: .5, rente: .5, gering: .5 } }), O('Vorhang zu', { trust: -3 }), O('Rausfinden, wem sie gehört', { money: -10, trust: 2, unity: 2 })] },
  kopfueber: { title: 'Alle Plakate hängen kopfüber', text: 'Fünftausend Stück. Die Druckerei sagt: „Ups.“', opts: [
    O('War Absicht! Neue Perspektive', { aw: 9 }, { p: .35, text: 'Glaubt dir keiner', eff: { trust: -6 } }), O('Kopfstand-Aktion für alle', { aw: 6, bond: { familien: .5 } }), O('Alle umdrehen', { money: -20, trust: 3 }), O('Druckerei verklagen', { money: 25, trust: -4 }), O('So lassen', { unity: -3, aw: 4 })] },
  memo: { title: 'Dein Einkaufszettel wird geleakt', text: '„Chips, Schaumbad, Mut.“', opts: [
    O('Mut zum Motto machen', { aw: 7, unity: 5 }), O('Schaumbad erklären', { trust: 4 }), O('Einen seriösen Zettel nachreichen', { trust: 2 }, { p: .5, text: 'Kauft dir keiner ab', eff: { trust: -8 } }), O('Chips an alle', { money: -20, bond: { jung: .6 }, members: 600 })] },
  schule: { title: 'Dreihundert Azubis', text: 'Keine Lehrer im Raum. Einer hat eine Wasserpistole.', opts: [
    O('Diskutieren', { trust: 4, bond: { jung: .5 } }), O('Wasserschlacht', { aw: 8, bond: { jung: .9 } }, { p: .3, text: 'Du rutschst aus. In Zeitlupe.', eff: { trust: -4, aw: 4 } }), O('Praktikum anbieten', { members: 1300, money: -10, bond: { industrie: .5 } }), O('Handyverbot fordern', { bondNeg: { jung: -.9 }, bond: { rente: .5, familien: .4 } }), O('Schulfrei versprechen', { bond: { jung: .8 }, trust: -5 })] },
  leak_gov: { wann: 'oppbt', title: 'Post aus einem Ministerium', text: 'Ein Umschlag ohne Absender. Darin: peinliche Sachen über die Regierung.', opts: [
    O('Sofort an die Presse', { aw: 5, pressure: 11 }, { p: .35, text: 'Alles gefälscht', eff: { trust: -12 } }), O('Erst prüfen', { trust: 3, pressure: 5 }), O('Der Regierung zurückverkaufen', { money: 80 }, { p: .4, text: 'Das Gespräch wurde aufgenommen', eff: { trust: -13 } }), O('Häppchenweise veröffentlichen', { pressure: 7, aw: 3 }), O('Zurückgeben', { trust: 5 })] },
  angebot: { wann: 'opp', title: 'Das Kanzleramt braucht dich', text: 'Sie kommen heimlich. Durch die Küche.', opts: [
    O('Helfen', { trust: 6, pressure: -7 }), O('Helfen, aber teuer', { money: 60, trust: -3, pressure: -4 }), O('Zusagen und dann nicht kommen', { pressure: 9, trust: -5, aw: 3 }), O('Alles live streamen', { pressure: 12, aw: 6 }, { p: .4, text: 'Du wirkst ziemlich fies', eff: { trust: -8 } })] },
  krach: { wann: 'reg', title: 'Zwei Minister prügeln sich', text: 'Um den letzten Parkplatz.', opts: [
    O('Nachtsitzung', { pressure: -5, unity: -3 }), O('Beide zu Fuß schicken', { trust: 4, unity: -2 }), O('Livestream laufen lassen', { aw: 7, pressure: 8 }), O('Mehr Parkplätze', { money: -25, pressure: -5, unity: 4 }), O('Selbst dort parken', { aw: 4, pressure: 3, unity: -4 })] },
  notlage: { wann: 'reg', title: 'Unwetter zerstört Ortschaften', text: 'Die Menschen warten auf Hilfe.', opts: [
    O('Milliarden sofort', { ind: { haushalt: -7, soziales: 5 }, trust: 6 }), O('Selbst mit anpacken', { trust: 4, aw: 4 }), O('Beides, ohne Kameras', { ind: { haushalt: -5, soziales: 4 }, trust: 5, unity: 3 }), O('Auf Versicherungen verweisen', { ind: { haushalt: 2 }, trust: -9, pressure: 6 }), O('Einen Krisenstab gründen', { pressure: -2, trust: -1 })] },
  sparen: { wann: 'reg', title: 'Die Staatskasse ist leer', text: 'Im Tresor liegt nur noch ein Pfandbon.', opts: [
    O('Bei der Verwaltung sparen', { ind: { haushalt: 6, soziales: -2 }, bondNeg: { oeffi: -.6 } }), O('Schulden machen', { ind: { haushalt: -5, wirtschaft: 5 }, trust: -2 }), O('Lotterie für alle', { ind: { haushalt: 4 }, aw: 5 }, { p: .35, text: 'Der Hauptgewinn geht an deinen Cousin', eff: { trust: -10, pressure: 6 } }), O('Dienstwagen verkaufen', { ind: { haushalt: 3 }, trust: 5, unity: -5 }), O('Nichts sagen', { trust: -4, pressure: 3 })] },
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
