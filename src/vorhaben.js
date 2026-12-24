// Politivo – alles, was eine Partei im echten Leben tun kann. Kosten in Tausend Euro (T€).
// felder: was man festlegt (l Land, t Thema, g Zielgruppe, q Partei, n Umfang, ton, ort, gesetz, m Ministerium, kurs, text)
// akt: Anteil der Aktiven im Land, die gebunden sind. kraft: was es die Spitzenkandidatin oder den Spitzenkandidaten an Energie kostet
import { LAENDER } from './karte.js';

export const KATS = { ort: 'Vor Ort', medien: 'Medien', partei: 'Partei', gegner: 'Gegner', politik: 'Politik' };
export const UMFANG = ['Klein', 'Mittel', 'Groß'], TON = { sach: 'Sachlich', nah: 'Nahbar', kritik: 'Kritisch' }, ORTE = { platz: 'Marktplatz', halle: 'Halle' };
export const LK_SUMME = Object.values(LAENDER).reduce((a, l) => a + l.ew, 0);
const lf = l => l === '*' ? 13 : LAENDER[l] ? .35 + LAENDER[l].ew / 9 : 1; // '*' heißt bundesweit
export const VORHABEN = {
  // ---- Vor Ort
  stand:   { kat: 'ort', name: 'Infostände', w: 3, akt: .25, felder: ['l', 't'], kosten: x => 7 * lf(x.l), desc: 'Tische in Fußgängerzonen, Flyer und Gespräche. Gut die Hälfte der Leute bekommt so etwas mit.', gut: 'Wenn man euch in einem Land noch kaum kennt.' },
  tuer:    { kat: 'ort', name: 'Haustür\u00ADwahlkampf', w: 4, akt: .5, felder: ['l', 't'], kosten: x => 5 * lf(x.l), desc: 'Eure Aktiven klingeln. Das ändert selten Meinungen, bringt aber eigene Leute zur Wahl.', gut: 'In den letzten Wochen, dort wo ihr schon stark seid.' },
  rede:    { kat: 'ort', name: 'Kundgebung', w: 2, akt: .2, kraft: 20, felder: ['l', 't', 'ort'], kosten: x => 26 + 14 * lf(x.l) + (x.ort === 'halle' ? 30 : 0), desc: 'Großer Auftritt eurer Spitze. Begeistert Anhänger und bringt Lokalpresse.', gut: 'Vor einer Landtagswahl. Auf dem Marktplatz kommen mehr, aber das Wetter muss mitspielen.' },
  plakate: { kat: 'ort', name: 'Plakate', w: 0, akt: .35, felder: ['l', 'n', 't'], kosten: x => 14 * (x.l === '*' ? LK_SUMME : LAENDER[x.l]?.ew || 5) * [.5, 1, 2.2][x.n ?? 1] + 4, desc: 'Fast alle sehen sie. Erlaubt sind sie erst in den letzten acht Wochen vor der Wahl, dann hängen sie bis zum Schluss.', gut: 'Um kurz vor der Wahl präsent zu bleiben. Überzeugen allein tun sie nicht.' },
  buero:   { kat: 'ort', name: 'Regionalbüro', w: 5, felder: ['l'], kosten: x => 28 + 22 * lf(x.l), desc: 'Bleibt dauerhaft und kostet 3 T€ Miete pro Woche. Mehr Aktive, stärkere Aktionen im Land.', gut: 'Früh. Bis es sich lohnt, vergehen Monate.' },
  // ---- Medien
  presse:  { kat: 'medien', name: 'Pressekonferenz', w: 1, kraft: 8, felder: ['t', 'ton', 'q?', 'text'], kosten: () => 5, desc: 'Ihr setzt ein Thema. Je größer die Partei, desto mehr Medien kommen.', gut: 'Wenn das Land noch nicht über euer bestes Thema redet.' },
  talk:    { kat: 'medien', name: 'Talkshow', w: 1, kraft: 18, felder: ['t', 'ton', 'q?', 'text'], kosten: () => 2, desc: 'Ein Millionenpublikum, live. Eingeladen wird nur, wer bekannt genug ist.', gut: 'Wenn eure Spitze ausgeruht und vorbereitet ist.' },
  social:  { kat: 'medien', name: 'Social Media', w: 4, felder: ['t', 'g?', 'n', 'ton', 'q?'], kosten: x => [40, 130, 420][x.n ?? 1], desc: 'Erreicht acht von zehn Jüngeren, aber kaum Menschen über 75.', gut: 'Für junge Zielgruppen und um Bekanntheit aufzubauen.' },
  anzeige: { kat: 'medien', name: 'Anzeigen', w: 2, felder: ['t', 'g?', 'n'], kosten: x => [60, 190, 600][x.n ?? 1], desc: 'In Regionalzeitungen im ganzen Land. Lesen vor allem Ältere.', gut: 'Für Rentnerinnen, Rentner und ländliche Regionen.' },
  spot:    { kat: 'medien', name: 'Wahlwerbespot', w: 3, felder: ['t', 'ton'], kosten: () => 160, desc: 'Den Dreh bezahlt ihr, ARD und ZDF senden ihn in den letzten vier Wochen kostenlos. Wirkt stark, verpufft aber schnell.', gut: 'Rechtzeitig fertig, spätestens vier Wochen vor der Wahl.' },
  umfrage: { kat: 'medien', name: 'Eigene Umfrage', w: 2, felder: [], kosten: () => 35, desc: 'Zeigt je Gruppe, was ihr wichtig ist und warum sie euch noch nicht wählt.', gut: 'Bevor ihr viel Geld ausgebt.' },
  // ---- Partei
  spenden: { kat: 'partei', name: 'Spendenaktion', w: 3, felder: [], kosten: () => 8, desc: 'Viele kleine Spenden von Mitgliedern und Fans. Der Staat legt 45 Cent je Euro drauf.', gut: 'Wenn die Stimmung gerade gut ist.' },
  gross:   { kat: 'partei', name: 'Großspende', w: 2, kraft: 10, felder: ['n'], kosten: () => 0, desc: 'Gespräche mit Unternehmen und Vermögenden. Ab 35.000 € wird die Spende veröffentlicht.', gut: 'Wenn die Kasse leer ist. Misstrauische nehmen es euch übel.' },
  werben:  { kat: 'partei', name: 'Mitglieder werben', w: 4, felder: ['n'], kosten: x => [15, 35, 75][x.n ?? 1], desc: 'Mehr Mitglieder heißt mehr Beiträge und mehr Aktive vor Ort.', gut: 'Am Anfang. Es zahlt sich über Monate aus.' },
  schulung:{ kat: 'partei', name: 'Aktive schulen', w: 3, felder: [], kosten: () => 22, desc: 'Gesprächstraining für alle, die vor Ort unterwegs sind. Hält ein halbes Jahr.', gut: 'Vor dem Haustürwahlkampf.' },
  training:{ kat: 'partei', name: 'Medientraining', w: 2, kraft: 4, felder: [], kosten: () => 15, desc: 'Bereitet eure Spitze auf Talkshow und TV-Duell vor.', gut: 'Zwei bis acht Wochen vor dem TV-Duell.' },
  klausur: { kat: 'partei', name: 'Klausurtagung', w: 1, felder: [], kosten: () => 14, desc: 'Tür zu, Handys aus. Bringt Geschlossenheit und neue Energie.', gut: 'Nach Streit oder anstrengenden Wochen.' },
  parteitag:{ kat: 'partei', name: 'Parteitag', w: 5, kraft: 10, felder: ['t', 'kurs'], kosten: (x, p) => 70 + (p?.poll || 5) * 6, desc: 'Schließt die Reihen und bringt ein Thema groß in die Medien. Nur hier könnt ihr das Programm ändern.', gut: 'Etwa drei Monate vor der Wahl.' },
  // ---- Gegner
  beob:    { kat: 'gegner', name: 'Gegner beobachten', w: 3, felder: ['q'], kosten: () => 18, desc: 'Reden, Abstimmungen und Finanzen auswerten. Findet Widersprüche und zeigt die Strategie.', gut: 'Bevor ihr jemanden kritisiert. Belege machen Kritik glaubwürdig.' },
  kontrast:{ kat: 'gegner', name: 'Kontrast\u00ADkampagne', w: 2, felder: ['q', 't', 'n'], kosten: x => [50, 160, 480][x.n ?? 1], desc: 'Stellt eure Position der des Gegners gegenüber. Sachlich, aber deutlich.', gut: 'Bei einem Thema, bei dem man euch mehr zutraut.' },
  belege:  { kat: 'gegner', name: 'Belege veröffentlichen', w: 1, felder: ['q'], kosten: () => 0, desc: 'Gebt der Presse, was ihr gefunden habt. Ist es dünn, fällt es auf euch zurück.', gut: 'Erst mit genug Material.' },
  // ---- Politik
  anfrage: { kat: 'politik', name: 'Kleine Anfrage', w: 2, felder: ['t'], kosten: () => 0, desc: 'Die Regierung muss schriftlich antworten. Läuft es bei dem Thema schlecht, wird das jetzt sichtbar.', gut: 'Wo es im Land gerade hakt.' },
  stunde:  { kat: 'politik', name: 'Aktuelle Stunde', w: 1, kraft: 5, felder: ['t', 'ton', 'q?', 'text'], kosten: () => 0, desc: 'Eine Debatte im Bundestag zu einem Thema eurer Wahl.', gut: 'Um ein Thema auf die Tagesordnung zu setzen.' },
  entwurf: { kat: 'politik', name: 'Gesetzentwurf', w: 3, felder: ['gesetz'], kosten: () => 0, desc: 'Nach drei Wochen stimmt der Bundestag ab, bei manchen Themen auch der Bundesrat.', gut: 'Wenn ihr eine Mehrheit habt oder zeigen wollt, wer dagegen ist.' },
  ausschuss:{ kat: 'politik', name: 'Untersuchungsausschuss', w: 10, felder: [], kosten: () => 10, desc: 'Ein Viertel der Abgeordneten muss ihn wollen. Zehn Wochen lang steht die Regierung unter Druck.', gut: 'Wenn die Regierung schon wackelt.' },
  petition:{ kat: 'politik', name: 'Unterschriften sammeln', w: 4, akt: .3, felder: ['l', 't'], kosten: x => 6 * lf(x.l), desc: 'Eine Petition zu eurem Thema. Geht auch ohne Sitze im Bundestag und zwingt andere, darüber zu reden.', gut: 'Bei einem Thema, das vielen auf den Nägeln brennt.' },
  verband: { kat: 'politik', name: 'Verband treffen', w: 2, kraft: 8, felder: ['g'], kosten: () => 4, desc: 'Gespräche mit Gewerkschaften, Kammern oder Sozialverbänden. Ihr erfahrt, was der Gruppe wichtig ist. Oft wollen sie danach eine Zusage.', gut: 'Bevor ihr eine Gruppe gezielt ansprecht.' },
  demo:    { kat: 'politik', name: 'Demonstration', w: 2, akt: .4, felder: ['l', 't'], kosten: () => 24, desc: 'Je unzufriedener die Menschen, desto mehr kommen. Setzt die Regierung unter Druck.', gut: 'Bei einem Thema, das gerade viele wütend macht.' },
  misstrauen:{ kat: 'politik', name: 'Misstrauensvotum', w: 2, felder: [], kosten: () => 0, desc: 'Mit 316 Stimmen übernehmt ihr sofort das Kanzleramt. Scheitert es, schadet es euch.', gut: 'Nur wenn ihr die Stimmen wirklich habt.' },
  dialog:  { kat: 'politik', name: 'Bürgerdialog', w: 2, kraft: 8, felder: ['l'], kosten: () => 20, desc: 'Minister stellen sich den Fragen vor Ort. Nimmt Druck von der Regierung.', gut: 'Wenn die Unzufriedenheit steigt.' },
  sofort:  { kat: 'politik', name: 'Sofortprogramm', w: 4, felder: ['m'], kosten: () => 0, desc: 'Euer Ministerium packt ein Problem an. Kostet die Staatskasse.', gut: 'Wo die Werte am schlechtesten sind.' },
  vertrauen:{ kat: 'politik', name: 'Vertrauensfrage', w: 1, felder: [], kosten: () => 0, desc: 'Ihr löst den Bundestag auf. In acht Wochen wird neu gewählt.', gut: 'Wenn eure Umfragen besser sind als eure Mehrheit.' },
};
