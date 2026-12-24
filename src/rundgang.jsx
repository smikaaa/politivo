// Politivo – der Rundgang: Urni zeigt an einer Beispielpartie, wo alles ist und wie es funktioniert. Keine Fragen, nur Erklärungen.
// In der Lobby blättert der Gastgeber, und alle Handys zeigen denselben Schritt.
import { h, Fragment } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as E from './engine.js';
import { TOPIC_KEYS as TK } from './data.js';
import { krisenOptionen } from './ereignisse.js';
import { sicht } from './host.js';
import { Zentrale } from './zentrale.jsx';
import { Ico, cx } from './teile.jsx';
import { Urni, Sprich } from './helfer.jsx';
import { sfx } from './ton.js';

function beispiel() {
  const S = E.createLobby({ laenge: 'normal', stufe: 'normal', start: 'klein', zahl: 7 }, 'DEMO'); S.rng = 4711;
  S.players = [{ id: 'p1', name: 'Ihr', choice: { kind: 'eigen', short: 'Ihr', name: 'Eure Partei', color: '#5e5ce6', pos: Object.fromEntries(TK.map((t, i) => [t, [3, 2, 2, 3, 3, 2, 3, 3][i]])), focus: ['wohnen', 'klima', 'sozial'] } }]; E.startGame(S);
  const me = S.parties[0]; E.setProgramm(S, 'p1', { pos: me.pos, focus: me.focus, profil: 'nah', heimat: 'nw' }); me.money = 900; me.stab.kampagne = 1; E.starte(S, 'p1', 'werben', { n: 0 }); E.starte(S, 'p1', 'stand', { l: 'nw', t: 'wohnen' }); E.starte(S, 'p1', 'presse', { t: 'wohnen', ton: 'nah' });
  for (let i = 0; i < 3; i++) { me.ereignis = []; E.woche(S); } me.ereignis = []; E.starte(S, 'p1', 'social', { t: 'klima', n: 0, ton: 'nah' }); E.starte(S, 'p1', 'buero', { l: 'ni' }); E.starte(S, 'p1', 'talk', { t: 'wohnen', ton: 'nah' }); E.woche(S); me.ereignis = [];
  const x = me.post.find(p => p.E?.stimmen?.length > 1 && p.E.gut > p.E.mies) || me.post.find(p => p.E?.stimmen?.length) || me.post.at(-1), ev = { id: 'demo', art: 'krise', t: 'klima', l: 'nw', not: 1, titel: 'Hochwasser in Nordrhein-Westfalen', text: 'Orte sind abgeschnitten, Helfer sind im Dauereinsatz.', bis: S.woche + 1 }; ev.opts = krisenOptionen(S, me, ev);
  const gegner = [...S.parties].sort((a, b) => b.poll - a.poll)[0].id; return { S, V: sicht(S, 'p1'), x, ev, gegner };
}
// [Kapitel, Ziel auf dem Bildschirm, was dabei geöffnet ist, was Urni sagt]
const schritte = D => [
  ['Start', '.ichz', [], 'Das seid ihr. Links eure Umfrage, rechts eure Kasse. Ihr fangt klein an. Am Ende gewinnt, wer den meisten Einfluss im Land hat.'],
  ['Start', '.uhrz', [], 'Hier läuft die Zeit, Woche für Woche bis zur Wahl. Links haltet ihr sie an, mit den Strichen ändert ihr das Tempo.'],
  ['Überblick', '.umfz', [], 'So stehen alle Parteien gerade. Tippt drauf für die ganze Umfrage.'],
  ['Überblick', '.blatt .liste', [{ k: 'umfrage' }], 'Von hier kommt ihr zu jeder anderen Partei.'],
  ['Überblick', '.themz', [], 'Darüber redet das Land. Je mehr über euer bestes Thema geredet wird, desto leichter gewinnt ihr Stimmen.'],
  ['Überblick', '.nz', [], 'Hier steht die neueste Nachricht. Tippt drauf, dann seht ihr alle und auch eure eigenen Ergebnisse.'],
  ['Überblick', '.feld', [], 'Die Karte zeigt, wer wo vorn liegt. Rote Zahlen sind die Wochen bis zur Landtagswahl.'],
  ['Überblick', '.ebenen', [], 'Damit schaltet ihr um: wer vorn liegt, wo ihr stark seid und wer welches Land regiert.'],
  ['Überblick', '.blatt .lage3', [{ k: 'land', l: 'nw' }], 'Tippt ein Land an. Jedes hat eine eigene Umfrage, eigene Aktive und Stimmen im Bundesrat.'],
  ['Überblick', '.blatt .lkfeld', [{ k: 'land', l: 'nw' }], 'Oben seht ihr die Wahlkreise. Darunter steht, wer das Land regiert. Das könnt ihr mit eigenen Leuten werden.'],
  ['Planen', '.planenk', [], 'Der wichtigste Knopf. Hier plant ihr alles, was eure Partei tut.'],
  ['Planen', '.katw', [{ k: 'planen', kat: 'medien' }], 'Sechs Bereiche. Die Tricks ganz rechts wirken stark, können aber auffliegen.'],
  ['Planen', '.blatt .liste', [{ k: 'planen', kat: 'medien' }], 'Jedes Vorhaben braucht Geld und ein paar Wochen, und es belegt einen Platz in eurem Team.'],
  ['Planen', '.felder', [{ k: 'planen' }, { k: 'vorhaben', v: 'presse', vor: { t: 'wohnen' } }], 'Ihr legt selbst fest, worum es geht und wie ihr auftretet. Auch die eigenen Worte könnt ihr schreiben.'],
  ['Planen', '.prognose', [{ k: 'planen' }, { k: 'vorhaben', v: 'presse', vor: { t: 'wohnen' } }], 'So schätzt euer Team, wie es ankommt. Grün ist Zustimmung, Rot ist Ablehnung. Darunter steht, bei wem.'],
  ['Planen', '.gehoert', [{ k: 'planen' }, { k: 'vorhaben', v: 'presse', sub: 'text', fest: { text: 'Wir bauen 400.000 Wohnungen im Jahr und begrenzen die Mieten.' } }], 'Schreibt ihr selbst, sage ich euch vorher, was die Leute heraushören.'],
  ['Planen', '.redek', [{ k: 'planen', kat: 'ort' }, { k: 'vorhaben', v: 'rede', vor: { t: 'wohnen' } }], 'Reden bewegen am meisten. Sucht drei Bausteine aus oder schreibt sie selbst. Danach seht ihr Satz für Satz, wie die Leute reagieren.'],
  ['Planen', '.laufz', [], 'Das läuft gerade. Die kleine Zahl sind die Wochen, die es noch dauert. Ein Plus ist ein freier Platz.'],
  ['Was passiert', '.blatt .wege', [{ k: 'ereignis', id: 'demo', ev: D.ev }], 'Manchmal passiert etwas im Land oder in eurer Partei. Dann müsst ihr antworten. Es gibt nicht die eine richtige Antwort.'],
  ['Was passiert', '.blatt .stimmenl', [{ k: 'ergebnis', x: D.x }], 'So kam es an. Im Spiel leben 800 simulierte Menschen, und jeder reagiert für sich. Ein paar davon sagen euch hier ihre Meinung.'],
  ['Eure Partei', '.blatt .wirz', [{ k: 'partei' }], 'Tippt oben auf euer Zeichen. Glaubt man euch? Haltet ihr zusammen? Hat eure Spitze noch Kraft? Fällt einer der drei Werte tief, gibt es Ärger.'],
  ['Eure Partei', '.blatt .lagerk', [{ k: 'partei' }], 'Links eure treuen Fans, rechts Leute, die euch schaden wollen. Wer mit Wut arbeitet, bekommt von beiden mehr.'],
  ['Eure Partei', '.blatt .liste', [{ k: 'partei' }], 'Hier stellt ihr Personal ein und seht euer Programm. Ganz oben sucht ihr euch einen großen Plan aus, der das ganze Land verändert.'],
  ['Eure Partei', '.blatt .lage3', [{ k: 'partei' }, { k: 'finanzen' }], 'Geld kommt und geht jede Woche. Spart genug an, denn die letzten sechs Wochen vor der Wahl sind die teuersten.'],
  ['Die anderen', '.blatt .kacheln', [{ k: 'umfrage' }, { k: 'rivale', id: D.gegner }], 'Andere Parteien könnt ihr beobachten, kritisieren oder mit Belegen unter Druck setzen. Beleidigungen fallen auf euch zurück.'],
  ['Die anderen', '.blatt .liste', [{ k: 'umfrage' }, { k: 'rivale', id: D.gegner }], 'Und ihr könnt verhandeln. Wer sein Wort bricht, verliert viel Glaubwürdigkeit.'],
  ['Der Staat', '.staatk', [], 'Das ist die Regierung. Der Balken zeigt den Druck auf sie. Ist er voll, gibt es Neuwahlen.'],
  ['Der Staat', '.blatt .regkarte', [{ k: 'staat' }], 'Regiert ihr mit, macht ihr Gesetze und tragt die Verantwortung. In der Opposition setzt ihr die Regierung unter Druck.'],
  ['Der Staat', '.blatt .vsk', [{ k: 'staat' }, { k: 'schutz' }], 'Der Verfassungsschutz achtet darauf, ob eine Partei die Demokratie angreift. Meinungen allein zählen nie, und alle fangen bei null an.'],
  ['Die Wahl', null, [], 'Drei Wochen vor der Wahl kommt das TV-Duell. Dann der Wahlabend, und danach verhandelt ihr, wer mit wem regiert.'],
  ['Die Wahl', '.urnik', [], 'Wenn ihr nicht weiterwisst, tippt mich an. Alles zum Nachlesen steht im Handbuch. Viel Erfolg!'],
];
export function Rundgang({ i, setI, leitet = true, ende, lobby }) {
  const D = useMemo(beispiel, []), L = useMemo(() => schritte(D), [D]), n = Math.min(i, L.length - 1), [kap, ziel, auf, text] = L[n], [r, setR] = useState(null), box = useRef(), wurzel = useRef(), letzter = n === L.length - 1;
  const uhr = { an: false, pause: 'start', war: 5200, tempo: 9000, stufe: 1 }, probe = async (k, x) => E.probe(D.S, 'p1', k, x);
  useLayoutEffect(() => { // Lichtkegel folgt dem Ziel, auch wenn sich noch etwas bewegt
    let t, z = 0; const mess = () => { const W = wurzel.current; if (!W) return; const e = ziel && W.querySelector(ziel); if (!e) { setR(null); if (ziel && z++ < 30) t = setTimeout(mess, 60); return; } if (z === 0 || z === 6) { const sc = e.closest('.blattin'); if (sc) { const b = e.getBoundingClientRect(), s = sc.getBoundingClientRect(); if (b.top < s.top || b.bottom > s.bottom - 40) sc.scrollTop += b.top - s.top - 10; } } const a = W.getBoundingClientRect(), b = e.getBoundingClientRect(), y0 = Math.max(b.top - a.top - 7, 6), y1 = Math.min(b.bottom - a.top + 7, a.height - 6); setR({ x: Math.max(4, b.left - a.left - 7), y: y0, w: Math.min(a.width - 8, b.width + 14), h: Math.max(24, y1 - y0), H: a.height }); if (z++ < 14) t = setTimeout(mess, 60); }; mess(); addEventListener('resize', mess); return () => { clearTimeout(t); removeEventListener('resize', mess); };
  }, [n]);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [n]);
  const vor = () => { if (!leitet) return; sfx.tipp(); letzter ? ende(true) : setI(n + 1); }, zur = () => { sfx.tab(); setI(Math.max(0, n - 1)); }, platz = r && (r.y > r.H - r.y - r.h), pos = !r ? { top: '34%' } : r.h > r.H * .55 ? { bottom: '12px' } : platz ? { bottom: Math.min(r.H - 210, Math.max(12, r.H - r.y + 12)) + 'px' } : { top: Math.min(r.H - 214, r.y + r.h + 12) + 'px' };
  return <div class="rundgang" ref={wurzel}><div class="demo" aria-hidden="true"><Zentrale S={D.V} ich="p1" uhr={uhr} solo probe={probe} demo ab={() => {}} auf={auf} setAuf={() => {}} kopf={u => <header class="leiste spielkopf">{u}<span class="urnik"><Urni s={38} /></span><span class="rund"><Ico n="mehr" /></span></header>} /></div>
    <div class="tour" onClick={vor}>{r ? <i class="loch" style={{ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }} /> : <i class="dunkel" />}<div class="spruch" style={pos} role="dialog" aria-live="polite" tabIndex="-1" ref={box} onClick={e => e.stopPropagation()}><Urni s={56} rede key={n} /><div><small class="kapz">{kap}<span>{n + 1} von {L.length}</span></small><Sprich text={text} key={n} />{leitet ? <footer><button type="button" class="textknopf" onClick={() => ende(false)}>{lobby ? 'Beenden' : 'Schließen'}</button><span class="rk">{n > 0 && <button type="button" class="rund gross" aria-label="Zurück" onClick={zur}><Ico n="zurueck" s={20} w={2.4} /></button>}<button type="button" class="knopf klein" onClick={vor}>{letzter ? 'Fertig' : 'Weiter'}</button></span></footer> : <p class="leise warteg">Der Gastgeber blättert weiter.</p>}</div></div></div></div>;
}
