// Politivo – alles, was Spaß macht: Stärken, Aktionen vor Ort, Kampagnen-Baukasten, Challenges

// ---------- Stärken ----------
// Jede Partei hat eine. Die KI bekommt ihre ausgelost, das hat nichts mit der Partei zu tun.
export const STAERKEN = {
  trick:  { name: 'Trickser', kann: 'Streiche kosten nur die Hälfte' },
  hart:   { name: 'Rabauke', kann: 'Streiche treffen 40 % härter' },
  schlau: { name: 'Schlaukopf', kann: 'Kennt von zwei Gruppen den Geschmack' },
  dieb:   { name: 'Langfinger', kann: 'Klaut bei jedem Streich 12 T€' },
  star:   { name: 'Showtalent', kann: 'Wird 30 % schneller bekannt' },
  bau:    { name: 'Baumeister', kann: 'Büros und Ausbau ein Drittel billiger' },
  stur:   { name: 'Dickkopf', kann: 'Streiche treffen euch nur halb' },
  zock:   { name: 'Zocker', kann: 'Challenges bringen 50 % mehr' },
};

// ---------- Aktionen vor Ort ----------
export const ARTEN = {
  tuer:   { name: 'Haustür', desc: 'Klappt immer, haut aber keinen um.' },
  buehne: { name: 'Kundgebung', desc: 'Riesig bei Sonne. Im Regen steht ihr allein da.' },
  grill:  { name: 'Grillfest', desc: 'Auf dem Land der Renner.' },
  party:  { name: 'Straßenparty', desc: 'In der Stadt der Hit.' },
  gegen:  { name: 'Gegendemo', desc: 'Bremst den stärksten Gegner hier aus.' },
};
export const WETTER = { sonne: 'Sonne', wolken: 'Wolken', regen: 'Regen', schnee: 'Schnee' };
export const EINSATZ = [0, 20, 40]; // Geld pro Team: mehr Geld, mehr Wucht

// ---------- Kampagnen-Baukasten ----------
// Jede Wählergruppe hat in jeder Partie einen geheimen Lieblingskanal und Lieblingston. Den findet man nur durch Ausprobieren heraus.
export const KANAL = { strasse: 'Straße', tv: 'Fernsehen', netz: 'Netz', plakat: 'Plakat', radio: 'Radio' };
export const TONART = { klar: 'Sachlich', witzig: 'Witzig', herz: 'Herzlich', wut: 'Wütend', irre: 'Verrückt' };
export const SPRUECHE = {
  klar: ['Wir haben einen Plan.', 'Erst denken, dann machen.', 'Zahlen lügen nicht.', 'Vernunft kann man wählen.', 'Weniger Gerede, mehr Ergebnis.'],
  witzig: ['Mehr Wumms, weniger Bumms.', 'Wir können auch Montag.', 'Deutschland, aber mit Käse überbacken.', 'Besser als dein WLAN.', 'Wählt uns, sonst singen wir.'],
  herz: ['Du zählst.', 'Gemeinsam ist es wärmer.', 'Für dich. Für uns. Für Oma.', 'Mit ganzem Herzen dabei.', 'Komm, wir machen das schön.'],
  wut: ['Jetzt reicht’s!', 'Schluss mit dem Quatsch!', 'So nicht, Freunde!', 'Wir haben die Nase voll.', 'Aufstehen! Sofort!'],
  irre: ['Freibier und Einhörner.', 'Der Mond gehört uns!', 'Pflicht zum Mittagsschlaf!', 'Rutschen statt Rolltreppen!', 'Dienstag wird abgeschafft.'],
};

// ---------- Challenges: alle spielen dasselbe Minispiel ----------
export const CHALLENGE = {
  sturm: { name: 'Shitstorm!', desc: 'Tipp die Hasskommentare weg. Die Herzen bleiben!' },
  rede:  { name: 'Die große Rede', desc: 'Tipp genau dann, wenn der Zeiger im Grünen ist.' },
  regen: { name: 'Spendenregen', desc: 'Fang das Geld. Finger weg von den Rechnungen!' },
  quiz:  { name: 'Stimmt das?', desc: 'Acht Behauptungen, schnell entscheiden.' },
};
export const PREISE = { geld: { name: 'Geld', desc: '60 T€' }, bekannt: { name: 'Ruhm', desc: 'Bekanntheit +9' }, karten: { name: 'Streiche', desc: 'Zwei Karten' }, denkzettel: { name: 'Denkzettel', desc: 'Jemand verliert 35 T€ und 6 Vertrauen' } };
export const QUIZ = [
  ['Bremen ist das kleinste Bundesland.', 1], ['Berlin hat mehr Fläche als das Saarland.', 0], ['Der Adler im Plenarsaal wird „Fette Henne“ genannt.', 1], ['Das Kanzleramt hat den Spitznamen „Waschmaschine“.', 1], ['Das Volk wählt den Kanzler direkt.', 0], ['Die Zugspitze liegt in Bayern.', 1], ['Deutschland hat 17 Bundesländer.', 0], ['Der Bundesrat tagt in Berlin.', 1],
  ['Bei der Bundestagswahl hat man zwei Stimmen.', 1], ['Der Bundespräsident wird alle vier Jahre gewählt.', 0], ['Hamburg hat mehr Brücken als Venedig.', 1], ['Das Brandenburger Tor steht in Brandenburg.', 0], ['Baden-Württemberg grenzt an die Schweiz.', 1], ['Sachsen liegt am Meer.', 0], ['Thüringen grenzt an Bayern.', 1], ['Die Wartburg steht in Thüringen.', 1],
  ['Rügen gehört zu Schleswig-Holstein.', 0], ['Das Reichstagsgebäude hat eine Glaskuppel.', 1], ['Das Saarland gehört erst seit 1957 zur Bundesrepublik.', 1], ['Helgoland gehört zu Niedersachsen.', 0], ['Die Elbe fließt durch Dresden.', 1], ['Stuttgart ist die Hauptstadt von Bayern.', 0], ['Der Bodensee liegt komplett in Deutschland.', 0], ['Mainz ist die Hauptstadt von Rheinland-Pfalz.', 1],
  ['Frankfurt ist die Hauptstadt von Hessen.', 0], ['Bonn war vor Berlin Regierungssitz.', 1], ['Der Brocken ist der höchste Berg im Harz.', 1], ['München liegt an der Donau.', 0], ['Niedersachsen grenzt an die Nordsee.', 1], ['Köln ist die Hauptstadt von Nordrhein-Westfalen.', 0],
];

// ---------- Deals ----------
export const DEALS = {
  ruhe:   { name: 'Waffenruhe', desc: 'Drei Monate keine Streiche gegeneinander.' },
  land:   { name: 'Land abkaufen', desc: 'Der andere macht dort diesen Monat keinen Wahlkampf.' },
  stimme: { name: 'Ja-Stimme kaufen', desc: 'Der andere stimmt eurem Gesetz zu.' },
};

// ---------- Herausforderungen für Einzelspieler ----------
export const SZENEN = {
  keller: { name: 'Aus dem Keller', desc: 'Kein Geld, kein Büro, keiner kennt euch.', ico: 'keller' },
  blitz:  { name: 'Blitzwahl', desc: 'Nur drei Monate bis zur ersten Wahl.', ico: 'uhr' },
  pleite: { name: 'Pleite', desc: 'Leere Kasse, halbes Einkommen.', ico: 'money' },
  halunken: { name: 'Nur Halunken', desc: 'Lauter Trickser, Langfinger und Rabauken.', ico: 'streich' },
  alle:   { name: 'Alle gegen dich', desc: 'Jeder Streich landet bei dir.', ico: 'ziel' },
  chaos:  { name: 'Chaos-Republik', desc: 'Jeden Monat Challenge, vier Karten für alle.', ico: 'wuerfel' },
};
// ---------- Erklär-Show: läuft auf allen Handys gleichzeitig ----------
export const SHOW = [
  { k: 'ziel', t: 'Das Ziel', text: 'Bring deine Partei in den Bundestag, am besten gleich ins Kanzleramt. Wer am Ende den meisten Einfluss hat, gewinnt.', f: 'Ab wie viel Prozent bist du drin?', o: ['1 Prozent', '5 Prozent', '50 Prozent'], r: 1, w: 'Ab 5 Prozent gibt es Sitze. Darunter keinen einzigen.' },
  { k: 'karte', t: 'Die Karte', text: 'Schick deine Teams in die Länder. Alle planen heimlich und gleichzeitig. Treffen sich zwei, wird gekämpft.', f: 'In Hamburg regnet es. Was geht schief?', o: ['Kundgebung', 'Haustür', 'Straßenparty'], r: 0, w: 'Kundgebung im Regen? Da steht ihr allein.' },
  { k: 'kampagne', t: 'Kampagnen', text: 'Wen willst du erreichen, worüber, wo und wie? Jede Gruppe hat einen geheimen Geschmack. Ausprobieren und merken!', f: 'Bei den Rentnern kam „Radio“ super an, „wütend“ gar nicht. Was änderst du?', o: ['Den Kanal', 'Beides', 'Den Ton'], r: 2, w: 'Ändere nur, was schiefging. So findest du den Volltreffer.' },
  { k: 'streich', t: 'Streiche', text: 'Torten, Shitstorms, versteckte Autoschlüssel: Mit Karten machst du den anderen das Leben schwer. Und mit Fallen wehrst du dich.', f: 'Ben hat heimlich einen Spiegel ausgelegt. Du wirfst die Torte. Wer hat sie im Gesicht?', o: ['Ben', 'Du', 'Urni'], r: 1, w: 'Der Spiegel wirft den Streich zurück. Lecker.' },
  { k: 'deal', t: 'Deals und Verrat', text: 'Handelt miteinander: Frieden, Länder, Stimmen. Du darfst dein Wort brechen. Aber alle sehen es.', f: 'Ihr habt Frieden, du wirfst trotzdem eine Torte. Was passiert?', o: ['Sie trifft härter, kostet dich aber Vertrauen', 'Gar nichts', 'Du fliegst raus'], r: 0, w: 'Verrat lohnt sich manchmal. Einmal.' },
  { k: 'challenge', t: 'Challenges', text: 'Alle zwei Monate spielt ihr dasselbe Mini-Spiel. Wer gewinnt, kassiert oder wischt jemandem eins aus.', f: 'Kleiner Test: Tipp so schnell du kannst!', tippen: 1, w: 'Schnelle Finger!' },
  { k: 'macht', t: 'Wahl und Macht', text: 'Der Wahlsieger sucht sich Partner und regiert. Wer draußen ist, macht Krawall: Demos, Misstrauensvotum, Neuwahl!', f: 'Du bist Opposition und willst sofort ins Kanzleramt. Was hilft?', o: ['Abwarten', 'Misstrauensvotum', 'Kuchen backen'], r: 1, w: 'Mit 316 Stimmen stürzt du die Regierung und übernimmst.' },
];
// Ablauf der Show. T: {n: Kapitel, st: 0 Szene, 1 Frage, 2 Auflösung, antw, punkte}
export const showNeu = () => ({ n: 0, st: 0, antw: {}, punkte: {} });
export function showWeiter(T, ids) {
  const K = SHOW[T.n]; if (!K) return null;
  if (T.st === 0) return { ...T, st: 1, antw: {} };
  if (T.st === 1) { const P = { ...T.punkte }, best = K.tippen ? Math.max(1, ...ids.map(i => T.antw[i] || 0)) : null; for (const i of ids) if (K.tippen ? T.antw[i] === best : T.antw[i] === K.r) P[i] = (P[i] || 0) + 1; return { ...T, st: 2, punkte: P }; }
  return { ...T, n: T.n + 1, st: 0, antw: {} };
}
export function showAntwort(T, id, x, ids) { // wenn alle geantwortet haben, wird aufgelöst
  if (T.st !== 1 || T.antw[id] != null || !SHOW[T.n]) return T; const N = { ...T, antw: { ...T.antw, [id]: Math.max(0, Math.min(200, Math.round(+x || 0))) } };
  return ids.every(i => N.antw[i] != null) ? showWeiter(N, ids) : N;
}
