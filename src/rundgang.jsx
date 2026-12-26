// Politivo – der Rundgang: Urni zeigt an einer Beispielpartie, wo alles ist und wie es funktioniert. Keine Fragen, nur Erklärungen.
// In der Lobby blättert der Gastgeber, und alle Handys zeigen denselben Schritt.
import { rechteck } from './fenster.js';
import { h, Fragment } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPIC_KEYS as TK } from './data.js';
import { krisenOptionen } from './ereignisse.js';
import { sicht } from './host.js';
import { Zentrale } from './zentrale.jsx';
import { Ico, Zeile, Blatt, cx } from './teile.jsx';
import { Urni, Sprich } from './helfer.jsx';
import { sfx } from './ton.js';
import { laden, sichern } from './speicher.js';

function beispiel() {
  const S = E.createLobby({ laenge: 'normal', stufe: 'normal', start: 'echt', zahl: 7 }, 'DEMO'); S.rng = 4711;
  S.players = [{ id: 'p1', name: 'Ihr', choice: { kind: 'eigen', short: 'Ihr', name: 'Eure Partei', color: '#5e5ce6', pos: Object.fromEntries(TK.map((t, i) => [t, [3, 2, 2, 3, 3, 2, 3, 3][i]])), focus: ['wohnen', 'klima', 'sozial'] } }]; E.startGame(S);
  const me = S.parties[0]; E.setProgramm(S, 'p1', { pos: me.pos, focus: me.focus, profil: 'nah', heimat: 'nw' }); me.money = 900; me.erf = 9; me.stab.kampagne = 1; E.starte(S, 'p1', 'werben', { n: 0 }); E.starte(S, 'p1', 'stand', { l: 'nw', t: 'wohnen' }); E.starte(S, 'p1', 'presse', { t: 'wohnen', ton: 'nah' });
  for (let i = 0; i < 3; i++) { me.ereignis = []; E.woche(S); } me.ereignis = []; E.starte(S, 'p1', 'social', { t: 'klima', n: 0, ton: 'nah' }); E.starte(S, 'p1', 'buero', { l: 'ni' }); E.starte(S, 'p1', 'talk', { t: 'wohnen', ton: 'nah' }); E.woche(S); me.ereignis = [];
  const x = me.post.find(p => p.E?.stimmen?.length > 1 && p.E.gut > p.E.mies) || me.post.find(p => p.E?.stimmen?.length) || me.post.at(-1), ev = { id: 'demo', art: 'krise', t: 'klima', l: 'nw', not: 1, titel: 'Hochwasser in Nordrhein-Westfalen', text: 'Orte sind abgeschnitten, Helfer sind im Dauereinsatz.', bis: S.woche + 1 }; ev.opts = krisenOptionen(S, me, ev);
  const gegner = [...S.parties].sort((a, b) => b.poll - a.poll)[0].id; return { S, V: sicht(S, 'p1'), x, ev, gegner };
}
// Kapitel: [Name, Symbol, Schritte]. Ein Schritt: [Ziel auf dem Bildschirm, was dabei geöffnet ist, was Urni sagt]
const HA = { k: 'planen' }, Z = kat => ({ k: 'ziel', kat }), V = (v, vor, x) => ({ k: 'vorhaben', v, vor, ...x }), RV = id => ({ k: 'rivale', id });
const kapitel = D => [
  ['Worum es geht', 'mission', [
    ['.ichk', [], 'Das seid ihr. Die Zahl zeigt, wie viele euch heute wählen würden.'],
    ['.geldk', [], 'Das ist eure Kasse. Fast alles, was ihr tut, kostet Geld.'],
    ['.uhrz', [], 'Die Zeit läuft Woche für Woche bis zur Wahl. Hier haltet ihr sie an. Wie schnell sie läuft, stellt ihr im Menü ein.'],
    ['.blatt .liste', [{ k: 'ueberblick' }, { k: 'rang' }], 'Am Ende gewinnt, wer den meisten Einfluss hat. Den gibt es für Wahlergebnisse, Länder, Ministerien, Gesetze und erreichte Ziele. Wer klein anfängt, bekommt für jeden Erfolg mehr.'],
    ['.jetzt', [], 'Hier steht immer genau eine Sache: das, was gerade am wichtigsten ist. Mehr müsst ihr nicht im Blick haben.']] ],
  ['Überblick', 'raster', [
    ['.ueberk', [], 'Alles zum Nachschauen findet ihr unter diesem Knopf.'],
    ['.blatt .tafel', [{ k: 'ueberblick' }], 'Oben geht es um das Land, unten um euch. Unter jedem Namen steht schon das Wichtigste.'],
    ['.blatt .liste', [{ k: 'ueberblick' }, { k: 'umfrage' }], 'Die Umfrage. Tippt eine Partei an, dann seht ihr, was ihr mit ihr machen könnt.'],
    ['.blatt .liste', [{ k: 'ueberblick' }, { k: 'themen' }], 'Darüber redet das Land. Das kleine Zeichen rechts zeigt, wem man bei dem Thema am meisten zutraut.'],
    ['.ebk', [], 'Die Karte hat drei Ansichten: wer welches Land regiert, wer in Umfragen vorn liegt und wo ihr stark seid.']] ],
  ['Die Länder', 'land', [
    ['.gk', [], 'Alle 16 Länder starten mit ihren echten Regierungen. Die Farbe zeigt, wer an der Spitze steht, die kleinen Punkte sind die Partner. Eine weiße Zahl heißt: So viele Wochen sind es noch bis zur Landtagswahl.'],
    ['.landreg', [{ k: 'land', l: 'nw' }], 'Regieren kann nur, wer im Landtag eine Mehrheit findet. Das bleibt so bis zur nächsten Landtagswahl, auch wenn die Umfragen fallen.'],
    ['.blatt .laenderl', [{ k: 'ueberblick' }, { k: 'bundesrat' }], 'Hier stehen alle Länder und wann dort gewählt wird. Mitregieren lohnt sich, auch als kleiner Partner.'],
    ['.blatt .tafel', [{ k: 'land', l: 'nw' }, { k: 'landtun', l: 'nw' }], 'Und das könnt ihr direkt vor Ort tun.']] ],
  ['Handeln', 'planen', [
    ['.planenk', [], 'Der wichtigste Knopf. Die Striche zeigen, wie viele Plätze in eurem Team belegt sind.'],
    ['.enge', [HA], 'Hier steht, was euch gerade am meisten schadet. Tippt es an, dann seht ihr, was dagegen hilft.'],
    ['.blatt .vierer', [HA], 'Oder ihr sucht selbst aus, was ihr tun wollt.'],
    ['.blatt .liste', [HA, Z('auftritt')], 'Unter jedem Namen steht, was es bringt. Grüne Pfeile helfen, rote schaden. Drei Pfeile sind stark, einer ist schwach.'],
    ['.felder', [HA, Z('auftritt'), V('presse', { t: 'wohnen' })], 'Ihr legt fest, worum es geht und wie ihr klingt. Alles ist schon sinnvoll ausgefüllt.'],
    ['.folgen', [HA, Z('auftritt'), V('presse', { t: 'wohnen' })], 'Das bringt euch dieses Vorhaben. Nichts hilft gegen alles: Wem die Leute nicht glauben, dem nützt mehr Werbung wenig.'],
    ['.prognose', [HA, Z('auftritt'), V('presse', { t: 'wohnen' })], 'Die Sterne sind eine Schätzung. Unter „Genauer“ seht ihr, wem es gefällt und wem nicht.'],
    ['.blatt .laufz', [HA], 'Das läuft gerade. Die kleine Zahl sind die Wochen, die es noch dauert. Tippt etwas an, um es zu ändern oder abzubrechen.']] ],
  ['Fähigkeiten', 'stern', [
    ['.kontok', [HA, { k: 'faehig' }], 'Für alles, was ihr tut, bekommt ihr Erfahrung.'],
    ['.blatt .liste', [HA, { k: 'faehig' }], 'Damit baut ihr aus, was ihr besonders gut können wollt. Alles schafft niemand, also entscheidet euch früh.'],
    ['.blatt .liste', [HA, { k: 'faehig', wahl: 'orga' }], 'Jede Stufe hilft ein bisschen. Die dritte und die fünfte bringen etwas Besonderes.']] ],
  ['Ideologie', 'buch', [
    ['.ideok', [HA, { k: 'ideo' }], 'Woran glaubt eure Partei? Je tiefer die Überzeugung, desto treuer eure Anhänger.'],
    ['.blatt .liste', [HA, { k: 'ideo' }], 'Bei Themen, die dazu passen, glaubt man euch mehr. Bei anderen weniger. Deshalb sollten Ideologie und Programm zusammenpassen.'],
    [null, [], 'Ihr könnt sie wechseln: öffentlich oder nur intern. Intern merkt es niemand, aber es darf dann auch nie herauskommen.']] ],
  ['Führungskreis', 'umbau', [
    ['.geheim', [HA, { k: 'kreis' }], 'Manches klärt man besser hinter verschlossenen Türen. Alles Heimliche hinterlässt aber Spuren. Je mehr Spuren, desto eher fliegt es auf.'],
    ['.blatt .liste', [HA, { k: 'kreis' }], 'Ihr könnt Leute einweihen, heimlich mit anderen Parteien reden, einen Sturz vorbereiten oder Spuren verwischen.'],
    [null, [], 'Wer mitwisst, hilft euch. Aber jeder kann auch reden. Haltet den Kreis klein und eure Partei zufrieden.']] ],
  ['Eigene Ideen', 'idee', [
    ['.ideek', [HA], 'Ihr habt etwas anderes im Kopf? Schreibt es einfach auf.'],
    ['.blatt .liste', [HA, { k: 'idee', text: 'Wir holen uns die Wähler der Konkurrenz beim Thema Wohnen' }], 'Ich suche dann das passende Vorhaben heraus und fülle es für euch aus.'],
    ['.schaetz', [HA, { k: 'idee', text: 'Unsere Spitze arbeitet eine Schicht im Pflegeheim mit' }], 'Gibt es nichts Passendes, macht ihr eure eigene Aktion daraus. Je genauer die Idee, desto besser. Wiederholungen langweilen.'],
    [null, [], 'Ehrlich gesagt verstehe ich nicht jeden Satz. Ich suche nach Orten, Themen, Gruppen und Parteien. Schreibt sie also dazu.']] ],
  ['Reden', 'rede', [
    ['.redek', [HA, Z('auftritt'), V('rede', { t: 'wohnen' })], 'Reden bewegen am meisten. Und das Beste: Die Rede steht schon da. Ihr entscheidet nur, wie sie klingt.'],
    ['.bausteine', [HA, Z('auftritt'), V('rede', { t: 'wohnen' })], 'Nahbar kommt fast überall an. Angreifen nimmt dem Gegner Stimmen, kostet aber Sympathie. Wut bringt Fans zum Jubeln und macht andere zu Gegnern.'],
    ['.redek .paar', [HA, Z('auftritt'), V('rede', { t: 'wohnen' })], 'Gefällt euch der Text nicht? Holt euch andere Worte oder ändert ihn selbst. Müssen müsst ihr das nie.'],
    ['.ortz', [HA, Z('auftritt'), V('rede', { t: 'wohnen' })], 'Hier steht, was das Land gerade bewegt. Trefft ihr das Thema, wirkt die Rede stärker. Danach seht ihr live, wie die Leute auf jeden Satz reagieren.']] ],
  ['Abwerben', 'wechsler', [
    ['.blatt .liste', [HA, Z('wechsler')], 'Ihr seid besser als die anderen? Dann holt euch deren Wähler. Oder gleich ihre Leute.'],
    ['.felder', [HA, Z('wechsler'), V('zielwerb', {})], 'Wähler wechseln, wenn ihr bei einem Thema mehr könnt und sie nicht mehr fest zu ihrer Partei stehen.'],
    ['.grundl', [HA, Z('wechsler'), V('abwerben', {})], 'Bei Politikern seht ihr, was für einen Wechsel spricht und was dagegen. Wer kommt, bringt den Sitz im Bundestag mit.'],
    ['.blatt .liste', [{ k: 'partei' }, { k: 'koepfe' }], 'Das sind eure eigenen Köpfe. Sie helfen jede Woche mit. Wer unzufrieden ist, wird von anderen angesprochen.'],
    ['.blatt .tafel', [{ k: 'ueberblick' }, { k: 'wanderung' }], 'Unter Wanderung seht ihr, von wem Wähler zu euch kommen und an wen ihr welche verliert.']] ],
  ['Wenn etwas passiert', 'ev_krise', [
    ['.blatt .wege', [{ k: 'ereignis', id: 'demo', ev: D.ev }], 'Manchmal müsst ihr sofort antworten. Es gibt nicht die eine richtige Antwort, und Fehler gehören dazu.'],
    ['.raete', [{ k: 'ereignis', id: 'demo', ev: D.ev, rat: 1 }], 'Fragt euer Team. Lena achtet auf Zahlen, Omar auf das Gewissen, Ruth will kämpfen. Recht hat mal die eine, mal der andere.'],
    ['.selbst2', [{ k: 'ereignis', id: 'demo', ev: D.ev }], 'Oder ihr antwortet mit eigenen Worten. Überlegt gut, denn was ihr sagt, merken sich die Leute.'],
    ['.blatt .stimmenl', [{ k: 'ergebnis', x: D.x }], 'So kam es an. Im Spiel leben 800 simulierte Menschen, und jeder reagiert für sich.']] ],
  ['Stimmung und rote Linien', 'geist', [
    ['.gkarte', [{ k: 'ueberblick' }, { k: 'stimmung' }], 'Sind viele enttäuscht, kippt die Stimmung. Dann finden radikale Parolen Zulauf, von links wie von rechts.'],
    ['.blatt .tafel', [{ k: 'ueberblick' }, { k: 'stimmung' }], 'Ihr könnt dagegenhalten oder mitmachen. Radikale Töne bringen neue Anhänger und vertreiben Gemäßigte.'],
    [null, [], 'Jeder Mensch hat eine rote Linie. Wer selbst eingewandert ist, lobt keine Partei, die gegen Zugewanderte hetzt. Wer sich ein Haus gebaut hat, lobt niemanden, der es enteignen will.'],
    ['.blatt .liste', [{ k: 'ueberblick' }, { k: 'waehler' }], 'Auch Verbände und Prominente sagen ab, wenn ihr nicht zu ihnen passt. Hier seht ihr, wer euch wählt und wer euch ausschließt.']] ],
  ['Eure Partei', 'partei', [
    ['.blatt .wirz', [{ k: 'partei' }], 'Glaubt man euch? Haltet ihr zusammen? Hat eure Spitze noch Kraft? Fällt einer der drei Werte tief, gibt es Ärger.'],
    ['.blatt .tafel', [{ k: 'partei' }], 'Von hier kommt ihr zu allem, was euch gehört: Köpfe, Geld, Personal, Programm und großer Plan.'],
    ['.blatt .lage3', [{ k: 'partei' }, { k: 'finanzen' }], 'Geld kommt und geht jede Woche. Spart genug an, denn die letzten sechs Wochen vor der Wahl sind die teuersten.'],
    ['.blatt .stabk', [{ k: 'partei' }, { k: 'personal' }], 'Mehr Personal heißt mehr Plätze, bessere Presse oder genauere Schätzungen. Es kostet aber jede Woche Lohn.'],
    ['.blatt .themen', [{ k: 'partei' }, { k: 'programm' }], 'Euer Programm. Der Balken zeigt, wie viel man euch zutraut. Ändern könnt ihr es nur auf einem Parteitag.']] ],
  ['Die anderen', 'gegner', [
    ['.blatt .tafel', [{ k: 'umfrage' }, RV(D.gegner)], 'Bei jeder Partei stehen vier schnelle Möglichkeiten. Unter „Weitere“ warten noch mehr.'],
    ['.blatt .lage3', [{ k: 'umfrage' }, RV(D.gegner)], 'Hier seht ihr, wie gut ihr euch versteht und ob es bei denen gerade kracht. Dann lohnt sich das Abwerben besonders.'],
    ['.blatt .liste', [{ k: 'umfrage' }, RV(D.gegner), { k: 'rvreden', id: D.gegner }], 'Ihr könnt Absprachen treffen. Wer sein Wort bricht, verliert viel Vertrauen.']] ],
  ['Regierung und Bundestag', 'staat', [
    ['.blatt .regkarte', [{ k: 'ueberblick' }, { k: 'staat' }], 'Das ist die Regierung. Der Balken zeigt den Druck auf sie. Ist er voll, gibt es Neuwahlen.'],
    ['.blatt .tafel', [{ k: 'ueberblick' }, { k: 'staat' }], 'Hier findet ihr Gesetze, Bundesrat und Ministerien. Eine rote Zahl heißt: Eure Stimme fehlt noch.'],
    ['.blatt .liste', [HA, Z('politik')], 'In der Opposition macht ihr Druck. Regiert ihr mit, stehen hier Gesetze, Gipfel und Sofortprogramme.'],
    ['.blatt .vsk', [{ k: 'ueberblick' }, { k: 'schutz' }], 'Der Verfassungsschutz achtet darauf, ob eine Partei die Demokratie angreift. Meinungen allein zählen nie, und alle fangen bei null an.']] ],
  ['Der Weg nach oben', 'hundert', [
    ['.blatt .liste', [{ k: 'ueberblick' }, { k: 'aufstieg' }], 'Das ist euer Weg nach oben. Jede Stufe hat drei Ziele, zwei davon genügen. Unter jedem Ziel steht, wie es geht.'],
    [null, [], 'Erst kennt man euch kaum. Dann kommt ein Parlament, dann eine Regierung, dann vielleicht das Kanzleramt. Und danach geht es noch weiter.']] ],
  ['Regieren und Ausland', 'ausland', [
    [null, [], 'Regiert ihr mit, bekommt ihr Amtskraft. Damit beschließt ihr Dinge, die im Land wirklich etwas ändern: Schulen sanieren, Strom billiger machen, mehr Polizei. Es wirkt nach und nach.'],
    ['.ekarte', [{ k: 'ueberblick' }, { k: 'ausland' }], 'Das Kanzleramt macht auch Außenpolitik. Grün sind Freunde, Rot sind Gegner. Tippt ein Land an, um es zu besuchen oder einen Vertrag zu schließen.'],
    ['.blatt .prognose', [{ k: 'ueberblick' }, { k: 'staatl', st: 'fr' }], 'Bei jedem Land steht, wie gut ihr euch versteht. Je besser, desto mehr Verträge sind möglich, und die helfen euch jede Woche.']] ],
  ['Der große Plan', 'plan2', [
    ['.blatt .liste', [{ k: 'plan' }], 'Mit einem großen Plan ändert ihr das ganze Land, vom Politikwechsel bis zum neuen Grundgesetz.'],
    ['.blatt .schr', [{ k: 'plan', wahl: 'volk' }], 'Hier steht Schritt für Schritt, wie ihr dahin kommt. Für alle Parteien ist es gleich schwer.'],
    [null, [], 'Wer die Demokratie abschaffen will, braucht sehr viel Vorbereitung. Klappt es, regiert ihr mit Befehlen, und der Widerstand wächst. Klappt es nicht, ist eure Partei verboten.'],
    [null, [], 'Alle anderen können sich dann zusammentun. Am stärksten seid ihr, wenn alle denselben Weg wählen: Straße, Beamte, Streik oder Ausland. Am Ende hilft oft ein Runder Tisch.']] ],
  ['Riskante Wege', 'tricks', [
    ['.blatt .liste', [HA, Z('tricks')], 'Hetzen, schummeln, bestechen: Das alles geht. Es wirkt schnell, aber es kann auffliegen.'],
    [null, [], 'Je öfter ihr trickst, desto eher erwischt man euch. Dann verliert ihr Vertrauen, Leute und manchmal alles.']] ],
  ['Die Wahl', 'wahl', [
    [null, [], 'Drei Wochen vor der Wahl kommt das TV-Duell mit drei Fragen vor Millionen Zuschauern. Ruht eure Spitze vorher aus.'],
    [null, [], 'Am Wahlabend füllt sich die Karte. Wer unter fünf Prozent bleibt, sitzt nicht im Bundestag.'],
    [null, [], 'Danach wird verhandelt, wer mit wem regiert. Ministerien und Zugeständnisse machen ein Ja wahrscheinlicher. Dann geht es weiter bis zur nächsten Wahl.'],
    ['.urnik', [], 'Wenn ihr nicht weiterwisst, tippt mich an. Dieses Kapitel und alle anderen findet ihr im Handbuch. Viel Erfolg!']] ],
];
const flach = K => K.flatMap(([n, ico, L], k) => L.map(([z, auf, t], i) => ({ n, ico, k, i, von: L.length, z, auf, t })));
export function Rundgang({ i, setI, leitet = true, ende, lobby }) {
  const D = useMemo(beispiel, []), K = useMemo(() => kapitel(D), [D]), L = useMemo(() => flach(K), [K]), n = Math.max(0, Math.min(i, L.length - 1)), { z: ziel, auf, t: text, n: kap } = L[n], [liste, setListe] = useState(leitet && i === 0 && !lobby && (laden('politivo.kapitel') || []).length > 0), [r, setR] = useState(null), box = useRef(), wurzel = useRef(), letzter = n === L.length - 1;
  const uhr = { an: false, pause: 'start', war: 5200, tempo: 9000, stufe: 1 }, probe = async (k, x) => E.probe(D.S, 'p1', k, x);
  useLayoutEffect(() => { // Lichtkegel folgt dem Ziel, auch wenn sich noch etwas bewegt
    let t, z = 0; const mess = () => { const W = wurzel.current; if (!W) return; const e = ziel && W.querySelector(ziel); if (!e) { setR(null); if (ziel && z++ < 30) t = setTimeout(mess, 60); return; } if (z === 0 || z === 6) { const sc = e.closest('.blattin'); if (sc) { const b = rechteck(e), s = rechteck(sc); if (b.top < s.top || b.bottom > s.bottom - 40) sc.scrollTop += b.top - s.top - 10; } } const a = rechteck(W), b = rechteck(e), y0 = Math.max(b.top - a.top - 7, 6), y1 = Math.min(b.bottom - a.top + 7, a.height - 6); setR({ x: Math.max(4, b.left - a.left - 7), y: y0, w: Math.min(a.width - 8, b.width + 14), h: Math.max(24, y1 - y0), H: a.height }); if (z++ < 14) t = setTimeout(mess, 60); }; mess(); addEventListener('resize', mess); return () => { clearTimeout(t); removeEventListener('resize', mess); };
  }, [n]);
  useEffect(() => { box.current?.focus({ preventScroll: true }); if (L[n].i === L[n].von - 1) { const g = laden('politivo.kapitel') || []; if (!g.includes(L[n].k)) sichern('politivo.kapitel', [...g, L[n].k]); } }, [n]);
  const vor = () => { if (!leitet) return; sfx.tipp(); letzter ? ende(true) : setI(n + 1); }, zur = () => { sfx.tab(); setI(Math.max(0, n - 1)); }, platz = r && (r.y > r.H - r.y - r.h), pos = !r ? { top: '34%' } : r.h > r.H * .55 ? { bottom: '12px' } : platz ? { bottom: Math.min(r.H - 236, Math.max(12, r.H - r.y + 12)) + 'px' } : { top: Math.min(r.H - 238, r.y + r.h + 12) + 'px' };
  return <div class="rundgang" ref={wurzel}><div class="demo" aria-hidden="true"><Zentrale S={D.V} ich="p1" uhr={uhr} solo probe={probe} demo ab={() => {}} auf={auf} setAuf={() => {}} kopf={u => <header class="leiste spielkopf">{u}<span class="urnik"><Urni s={38} /></span><span class="rund"><Ico n="mehr" /></span></header>} /></div>
    <div class="tour" onClick={vor}>{r ? <i class="loch" style={{ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }} /> : <i class="dunkel" />}<div class="spruch" style={pos} role="dialog" aria-live="polite" tabIndex="-1" ref={box} onClick={e => e.stopPropagation()}><Urni s={56} rede key={n} /><div><small class="kapz">{kap}<span>{L[n].i + 1} von {L[n].von}</span></small><Sprich text={text} key={n} />{leitet ? <footer><button type="button" class="textknopf" onClick={() => { sfx.tab(); setListe(true); }}>Kapitel</button><span class="rk">{n > 0 && <button type="button" class="rund gross" aria-label="Zurück" onClick={zur}><Ico n="zurueck" s={20} w={2.4} /></button>}<button type="button" class="knopf klein" onClick={vor}>{letzter ? 'Fertig' : 'Weiter'}</button></span></footer> : <p class="leise warteg">Der Gastgeber blättert weiter.</p>}<i class="fortb"><i style={{ width: 100 * (n + 1) / L.length + '%' }} /></i></div></div></div>
    {liste && <Blatt titel="Rundgang" voll zu={() => setListe(false)} unten={<button type="button" class="knopf grau" onClick={() => ende(false)}>Rundgang beenden</button>}><p>Alles am Stück oder nur, was euch gerade interessiert.</p><div class="karte liste">{K.map(([t, ico, S1], k) => <Zeile key={t} pfeil klasse={L[n].k === k ? 'selbst' : ''} onClick={() => { sfx.an(); setListe(false); setI(L.findIndex(x => x.k === k)); }} links={<span class="ik"><Ico n={ico} /></span>} titel={t} rechts={(laden('politivo.kapitel') || []).includes(k) ? <span class="gut"><Ico n="ok" s={18} w={3} /></span> : <span class="wertr"><small>{S1.length}</small></span>} />)}</div></Blatt>}</div>;
}
