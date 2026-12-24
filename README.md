# Politivo

Politik-Strategiespiel fürs Handy, allein gegen KI oder mit bis zu acht Leuten: Kampagnen bauen, Streiche spielen, Deals schließen und brechen, Mini-Spiele gewinnen, regieren.

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| `src/data.js` | Parteien, Themen, Taktikkarten, Zentrale, Gesetze, Ereignisse. Hier lässt sich am leichtesten etwas ändern |
| `src/karte.js` | Deutschlandkarte (nach „Germany“ von Victor Cazanave, CC BY 4.0) |
| `src/spass.js` | Stärken, Aktionen vor Ort, Kampagnen-Baukasten, Mini-Spiele, Herausforderungen, Erklär-Show |
| `src/ton.js` | Hintergrundlied, Wahlnacht-Musik und Geräusche |
| `musik/hintergrund.m4a` | „Away“ von Patrick Patrikios (YouTube Audio Library). Steckt nur im fertigen Spiel, die Datei selbst liegt nicht im öffentlichen Ordner |
| `src/engine.js` | Spielregeln und KI |
| `src/monat.jsx`, `spiel.jsx`, `spiele.jsx`, `show.jsx`, `plakat.jsx`, `app.jsx`, `helfer.jsx`, `style.css` | Oberfläche, Mini-Spiele, Erklär-Show und Helfer Urni |
| `src/net.js`, `host.js` | Lobby und Verbindung zwischen den Handys |
| `android/` | Android-App |
| `ios/` | iPhone-App als Xcode-Projekt |
| `update/` | fertiges, unterschriebenes Update |
| `schluessel/`, `android/politivo.keystore` | geheime Schlüssel. Nie veröffentlichen, nie verlieren: Ohne sie gibt es keine Updates mehr |

## Neue Version veröffentlichen

1. In `package.json` die Zahl bei `build` um 1 erhöhen.
2. `npm install` (nur beim ersten Mal), dann `npm run build`.
3. Den Ordner `update/` ins Netz stellen. Alle Apps laden die neue Version beim nächsten Start.

Die Adresse des Ordners steht in `package.json` bei `updateAdresse`. In der App lässt sie sich auch von Hand eintragen: Startbildschirm, unten auf „Version“ tippen.

Ohne Netz geht es auch: `politivo.update` aufs Handy schicken und in der App „Update aus Datei“ wählen. Wer einer Lobby mit neuerer Version beitritt, bekommt sie vom Gastgeber.

Eine neue APK braucht es nur, wenn sich etwas in `android/` ändert: `npm run apk`.

## iPhone

`ios/Politivo.xcodeproj` auf einem Mac mit Xcode öffnen, unter „Signing“ das eigene Apple-Konto wählen, iPhone anschließen, starten. Ohne Mac baut GitHub die App über `.github/workflows/iphone.yml`, sie muss danach aber noch signiert werden.

## Lobby

Im selben WLAN läuft alles direkt über das Handy des Gastgebers. Übers Internet finden sich die Handys über den kostenlosen Vermittlungsserver von PeerJS. Ein eigener lässt sich in `src/net.js` eintragen.

## Zu den Parteien

Die Positionen echter Parteien sind auf acht Themen vereinfacht, nach den Wahlprogrammen zur Bundestagswahl 2025. Alle Startprogramme haben im Spiel dieselbe Zugkraft bei den Wählern. Ein Feinausgleich (`FEIN` in `src/engine.js`) sorgt dafür, dass in Testpartien jede Partei ungefähr gleich oft gewinnt.
