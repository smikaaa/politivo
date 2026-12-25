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

// ---------- Spitzenkandidatur ----------
export const PROFIL = {
  rede:    { name: 'Redetalent', kann: 'Reden und Talkshows wirken stärker' },
  fach:    { name: 'Fachkopf', kann: 'Baut Kompetenz schneller auf' },
  nah:     { name: 'Nah bei den Leuten', kann: 'Haustür und Infostände bringen mehr' },
  medien:  { name: 'Medienprofi', kann: 'Presse wirkt stärker, weniger Patzer' },
  orga:    { name: 'Organisationstalent', kann: 'Ein Vorhaben mehr gleichzeitig' },
  netz:    { name: 'Netzwerker', kann: 'Mehr Spenden, leichtere Verhandlungen' },
  digital: { name: 'Digital zu Hause', kann: 'Social Media wirkt stärker' },
  ruhe:    { name: 'Krisenfest', kann: 'Vorwürfe schaden weniger' },
};
// ---------- Wahlkampfzentrale ----------
// Personal kostet jede Woche Geld. lohn: T€ pro Woche und Stufe
export const STAB = {
  kampagne:  { name: 'Kampagnenteam', lohn: 6, stufen: ['Vier Vorhaben gleichzeitig', 'Fünf Vorhaben gleichzeitig', 'Sechs Vorhaben gleichzeitig'] },
  presse:    { name: 'Pressestelle', lohn: 5, stufen: ['Presse wirkt 15 % stärker', '30 % stärker, schnellere Krisenhilfe', '45 % stärker'] },
  digital:   { name: 'Digitalteam', lohn: 5, stufen: ['Social Media wirkt 20 % stärker', '40 % stärker', '60 % stärker'] },
  analyse:   { name: 'Analyse', lohn: 5, stufen: ['Genauere Prognosen', 'Eigene Umfragen halten doppelt so lang', 'Ihr seht, was Gegner planen'] },
  spenden:   { name: 'Fundraising', lohn: 4, stufen: ['25 % mehr Spenden', '50 % mehr Spenden', '75 % mehr Spenden'] },
};
// Ministerien: Läuft es im eigenen Bereich gut, traut man euch dort mehr zu. Läuft es schlecht, weniger
export const AMT = { haushalt: 'steuern', wirtschaft: 'steuern', arbeit: 'sozial', soziales: 'sozial', sicherheit: 'sicherheit', klima: 'klima', wohnen: 'wohnen' };
// Woran man merkt, ob es bei einem Thema im Land hakt
export const ZEIGER = { steuern: ['haushalt', 'wirtschaft'], sozial: ['soziales', 'arbeit'], klima: ['klima'], migration: ['soziales', 'arbeit'], sicherheit: ['sicherheit'], wohnen: ['wohnen'], eu: ['wirtschaft'], verteidigung: ['sicherheit'] };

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

export const BR_THEMEN = ['steuern', 'sozial', 'wohnen', 'klima'];
// wochen: bis zur ersten Wahl, amt: Wochen einer (verkürzten) Legislatur
export const LAENGEN = {
  kurz:   { name: 'Kurz', info: 'etwa 20 Minuten', wochen: 20, amt: 34, wahlen: 2 },
  normal: { name: 'Normal', info: 'etwa 45 Minuten', wochen: 30, amt: 48, wahlen: 3 },
  lang:   { name: 'Lang', info: 'ein ganzer Abend', wochen: 38, amt: 56, wahlen: 5 },
  endlos: { name: 'Endlos', info: 'bis ihr aufhört', wochen: 30, amt: 48, wahlen: 999 },
};
// ki: wie oft und wie gründlich KI-Parteien planen, streu: wie sehr sie danebenliegen, geld: ihre Einnahmen
// zug: wie viele Vorhaben eine KI-Partei pro Woche anstoßen darf. feind: wie oft euch Gegner das Leben schwer machen
export const STUFEN = {
  leicht: { name: 'Leicht', ki: .36, zug: 1, streu: 1.3, geld: .75, eig: 1.4, feind: .4, wirk: 1.45, halt: .75, lang: .993, info: 'Zum Reinkommen. Vieles gelingt, die anderen machen Fehler.' }, normal: { name: 'Normal', ki: .53, zug: 1, streu: .75, geld: .95, eig: 1.2, feind: .8, wirk: 1, halt: .68, lang: .99, info: 'Mit einem guten Plan gewinnt ihr. Fehler kosten Stimmen.' },
  schwer: { name: 'Schwer', ki: .82, zug: 1.12, streu: .35, geld: 1.2, eig: 1, feind: 1.4, wirk: .96, halt: .65, lang: .988, info: 'Starke Gegner, viel Gegenwind. Ihr müsst vorausplanen.' }, hart: { name: 'Hart', ki: 1, zug: 1.5, streu: .15, geld: 1.5, eig: .92, feind: 1.9, wirk: .9, halt: .63, lang: .987, info: 'Alle nehmen euch ins Visier, sobald ihr wachst.' } };
export const STARTS = { echt: ['Wie in echt', 'Größe wie bei der Wahl 2025'], klein: ['Alle klein', 'ihr fangt bei etwa 4 Prozent an'], gleich: ['Alle gleich', 'gleiche Ausgangslage'] };
export const SZENEN = {
  keller: { name: 'Bei null anfangen', desc: 'Unter einem Prozent, kaum Geld, kein Büro.', ico: 'keller' },
  blitz:  { name: 'Vorgezogene Neuwahl', desc: 'Die Regierung ist geplatzt. Zehn Wochen Zeit.', ico: 'uhr' },
  schuld: { name: 'Verschuldet', desc: 'Der letzte Wahlkampf ist noch nicht bezahlt.', ico: 'money' },
  krise:  { name: 'Krisenjahr', desc: 'Dem Land geht es schlecht. Ständig passiert etwas.', ico: 'achtung' },
  affaere:{ name: 'Nach der Affäre', desc: 'Das Vertrauen ist weg. Holt es zurück.', ico: 'glaub' },
  kanzler:{ name: 'Das Kanzleramt verteidigen', desc: 'Ihr regiert. Und die Stimmung kippt.', ico: 'staat' },
};
export const SITZE = 630;

// ---------- Fragen im TV-Duell ----------
export const FRAGEN = {
  steuern: ['Wer soll mehr Steuern zahlen, und wer weniger?', 'Woher nehmen Sie das Geld für Ihre Pläne?'],
  sozial: ['Wie sichern Sie die Renten in zwanzig Jahren?', 'Viele kommen mit ihrem Geld nicht mehr aus. Was tun Sie?'],
  klima: ['Wie bleibt Energie bezahlbar, und was wird aus dem Klima?', 'Was sagen Sie Menschen, die Angst vor hohen Heizkosten haben?'],
  migration: ['Wer darf kommen, und wer muss gehen?', 'Städte und Gemeinden sind am Limit. Was ändern Sie?'],
  sicherheit: ['Viele fühlen sich abends nicht mehr sicher. Was tun Sie?', 'Wie viel Überwachung verträgt die Freiheit?'],
  wohnen: ['Wie finden Familien wieder eine bezahlbare Wohnung?', 'Bauen, deckeln oder den Markt machen lassen?'],
  eu: ['Was soll Europa entscheiden und was nicht?', 'Wie schützen Sie unsere Betriebe vor neuen Zöllen?'],
  verteidigung: ['Wie viel Geld braucht die Bundeswehr?', 'Brauchen wir die Wehrpflicht zurück?'],
};
