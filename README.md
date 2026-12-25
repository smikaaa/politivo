# Politivo

Politik-Strategiespiel für Handy und PC, allein gegen KI oder mit bis zu acht Leuten. Ihr führt eine Partei durch Wahlkampf, Bundestag und Regierung. Die Zeit läuft Woche für Woche, und 800 simulierte Menschen reagieren auf alles, was ihr tut.

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| `src/data.js` | Parteien, Themen, Wählergruppen, Personal, Gesetze, Fragen im TV-Duell. Hier lässt sich am leichtesten etwas ändern |
| `src/vorhaben.js` | alles, was eine Partei tun kann, mit Kosten und Dauer |
| `src/volk.js` | die simulierte Bevölkerung: wer wie reagiert, woran sich Menschen erinnern, wen sie wählen |
| `src/sprache.js` | versteht selbst geschriebene Aussagen: Thema, Richtung, Ton, Ziel |
| `src/logik.js` | rote Linien: was für welchen Menschen gar nicht geht. An jedem Ende eines Themas gleich viele |
| `src/welt.js` | Stimmung im Land, bekannte Köpfe, Abwerben, Berater und die neuen Vorhaben |
| `src/saetze.js` | fertige Sätze für Reden, Presse und Antworten. Der Plan kommt immer wörtlich aus dem Programm der Partei |
| `src/mehr.js` | Koalitionen spalten, was ein Land bewegt, Wiederholen, Vorschläge des Teams, „Warum?“ und die Vorhaben aus 6.1 |
| `src/laender.js` | echte Ausgangslage und Landesregierungen: Größe und Hochburgen der Parteien, Mehrheiten im Landtag, Koalitionen, Bundesrat. Zahlen: Die Bundeswahlleiterin, endgültiges Ergebnis der Bundestagswahl 2025, Zweitstimmen. Landesregierungen: Stand Dezember 2026. Alle Personen im Spiel sind erfunden |
| `src/macht.js`, `src/lagen.js` | Fähigkeiten, Ideologien, Führungskreis mit geheimen Vorhaben, Befehle im Regime und die Situationen dazu |
| `src/wirkung.js` | was welches Vorhaben bringt und woran es gerade hakt |
| `src/idee.js` | macht aus einer eingetippten Idee ein Vorhaben oder eine eigene Aktion |
| `src/ereignisse.js` | Krisen, Vorwürfe, Proteste, Streit und wie Antworten wirken |
| `src/engine.js` | Spielregeln, KI-Parteien, Wahlen, Koalitionen |
| `src/staat.js` | Ministerpräsidenten, Verfassungsschutz, große Pläne und Regime |
| `src/karte.js`, `karten.jsx` | Deutschlandkarte mit 299 Wahlkreisen. © Die Bundeswahlleiterin, Statistisches Bundesamt, Wiesbaden 2024, Wahlkreiskarte für die Wahl zum 21. Deutschen Bundestag. Grundlage der Geoinformationen © Geobasis-DE / BKG 2024. [Datenlizenz Deutschland Namensnennung 2.0](https://www.govdata.de/dl-de/by-2-0), Umrisse vereinfacht |
| `src/ton.js` | Hintergrundlied, Wahlnacht-Musik und Geräusche |
| `musik/hintergrund.m4a` | „Away“ von Patrick Patrikios (YouTube Audio Library). Steckt nur im fertigen Spiel, die Datei selbst liegt nicht im öffentlichen Ordner |
| `src/zentrale.jsx`, `planen.jsx`, `fuehrung.jsx`, `seiten.jsx`, `blaetter.jsx`, `abend.jsx`, `rundgang.jsx`, `handbuch.jsx`, `app.jsx`, `helfer.jsx`, `style.css` | Oberfläche, Rundgang und Helfer Urni |
| `src/fenster.js` | Größe am PC, Tasten, Vollbild |
| `src/bilder.js` | eigene Bilder für Parteien. Sie bleiben auf dem Gerät |
| `src/net.js`, `host.js` | Lobby, Uhr und Verbindung zwischen den Handys |
| `test/` | `sim.js` spielt ganze Partien durch, `spieler.js` vergleicht Spielertypen, `abgleich.mjs` prüft, ob alle Parteien gleich oft gewinnen, `plaene.mjs` prüft die großen Pläne, `gelegen.mjs` spielt wie jemand, der nebenbei spielt, und zeigt, wie schwer jede Stufe ist, `echt.mjs` prüft die echte Ausgangslage, `klasse.mjs` und `tempo.mjs`, wie gut man mit jeder Partei vorankommt, `macht.mjs` Fähigkeiten, Führungskreis und Regime. Die `.mjs`-Dateien erst mit esbuild bündeln |
| `android/` | Android-App |
| `ios/` | iPhone-App als Xcode-Projekt |
| `windows/` | Windows-Programm in Go. `npm run pc` baut `Politivo.exe` |
| `update/` | fertiges, unterschriebenes Update |
| `schluessel/`, `android/politivo.keystore` | geheime Schlüssel. Nie veröffentlichen, nie verlieren: Ohne sie gibt es keine Updates mehr |

## Neue Version veröffentlichen

1. In `package.json` die Zahl bei `build` um 1 erhöhen.
2. `npm install` (nur beim ersten Mal), dann `npm run build`.
3. Den Ordner `update/` ins Netz stellen. Alle Apps laden die neue Version beim nächsten Start.

Die Adresse des Ordners steht in `package.json` bei `updateAdresse`. In der App lässt sie sich auch von Hand eintragen: Startbildschirm, unten auf „Version“ tippen.

Ohne Netz geht es auch: `politivo.update` aufs Handy schicken und in der App „Update aus Datei“ wählen. Wer einer Lobby mit neuerer Version beitritt, bekommt sie vom Gastgeber.

Eine neue APK braucht es nur, wenn sich etwas in `android/` ändert: `npm run apk`. Dasselbe gilt für `Politivo.exe` und den Ordner `windows/`: `npm run pc`. Das Programm holt sich neue Spielversionen über dieselbe Adresse und prüft dieselbe Unterschrift.

## iPhone

`ios/Politivo.xcodeproj` auf einem Mac mit Xcode öffnen, unter „Signing“ das eigene Apple-Konto wählen, iPhone anschließen, starten. Ohne Mac baut GitHub die App über `.github/workflows/iphone.yml`, sie muss danach aber noch signiert werden.

## Lobby

Im selben WLAN läuft alles direkt über das Handy des Gastgebers. Übers Internet finden sich die Handys über den kostenlosen Vermittlungsserver von PeerJS. Ein eigener lässt sich in `src/net.js` eintragen.

## Zu den Parteien

Die Positionen echter Parteien sind auf acht Themen vereinfacht, nach den Wahlprogrammen zur Bundestagswahl 2025. Alle Startprogramme haben im Spiel dieselbe Zugkraft bei den Wählern, und für alle gelten dieselben Regeln. Wie echte Menschen zu echten Parteien stehen, kommt absichtlich nicht vor. Auch beim Verfassungsschutz fangen alle Parteien bei null an, Meinungen allein zählen nie, und wie echte Parteien eingestuft sind, kommt nicht vor. Jeder große Plan steht jeder Partei offen und ist für alle gleich schwer. Ein Feinausgleich (`FEIN` in `src/engine.js`) sorgt dafür, dass in Testpartien jede Partei ungefähr gleich oft gewinnt.
