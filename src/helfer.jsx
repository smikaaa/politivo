// Urni, der kleine Helfer: führt beim ersten Mal durch jeden Bildschirm und gibt auf Tippen Rat.
import { h, Fragment } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cx } from './teile.jsx';
import { sfx } from './ton.js';

export const Urni = ({ s = 64, rede }) => <svg class={cx('urni', rede && 'rede')} width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
  <g class="zettelchen"><rect x="22" y="3" width="20" height="24" rx="2.500" fill="#fff" /><path d="M27.500 8.500l9 9M36.500 8.500l-9 9" stroke="#5e5ce6" stroke-width="3" stroke-linecap="round" /></g>
  <rect x="7" y="22" width="50" height="37" rx="11" fill="#7d7aff" /><rect x="4" y="18" width="56" height="13" rx="6.500" fill="#a5a3ff" /><rect x="18" y="22.500" width="28" height="4" rx="2" fill="#2b2a6b" />
  <g class="augen" fill="#17163f"><ellipse cx="24" cy="42" rx="3.600" ry="4.600" /><ellipse cx="40" cy="42" rx="3.600" ry="4.600" /></g><circle cx="25.300" cy="40.300" r="1.200" fill="#fff" /><circle cx="41.300" cy="40.300" r="1.200" fill="#fff" />
  <path class="mund" d="M27.500 49.500c2.600 2.900 6.400 2.900 9 0" stroke="#17163f" stroke-width="2.600" stroke-linecap="round" fill="none" /><circle cx="17" cy="48" r="2.800" fill="#ff8fb1" opacity=".75" /><circle cx="47" cy="48" r="2.800" fill="#ff8fb1" opacity=".75" /></svg>;

// Für jeden Bildschirm: [Ziel auf dem Bildschirm, was Urni sagt]
export const TOUR = {
  lobby: [['.pgitter,.eigene', 'Such dir eine Partei aus. Oder bau dir unter „Eigene Partei“ deine ganz eigene.'], ['.optz', 'Hier stellst du ein, wie lang und wie schwer es wird.']],
  einladen: [['.einladung', 'Schick deinen Freunden diesen Code. Im selben WLAN reicht der QR-Code, auch fürs iPhone.']],
  programm: [['.themen', 'Dein Wahlprogramm. Links bis rechts, wie du willst.'], ['.themen .stern', 'Drei Sterne für deine Schwerpunkte. Die zählen mehr.'], ['.staerken', 'Und eine Stärke. Danach suchst du dir eine Hochburg aus.']],
  karte: [['.feld', 'Das ist dein Schlachtfeld. Jedes Land hat die Farbe der Partei, die dort vorn liegt.'], ['.dock', 'Das sind deine Teams. Tipp auf ein Land und schick sie los. Alle planen geheim und gleichzeitig!'], ['.schild.puls', 'Blinkt ein Land, wird dort bald gewählt. Wer gewinnt, regiert es und kassiert.'], ['.hand', 'Deine Karten. Zwei darfst du pro Monat spielen: Angriffe, Tricks und Fallen.'], ['.stimm', 'So viele würden dich gerade wählen. Ab 5 Prozent kommst du in den Bundestag.'], ['.mknopf', 'Deine geheime Mission. Die kennt sonst keiner.'], ['.cta', 'Alles geplant? Dann decken wir auf. Und wenn du nicht weiterweißt, tipp mich an!']],
  karte2: [['.tabs', 'Neu: In der Zentrale baust du dauerhaft aus. Mehr Teams, mehr Geld, bessere Karten. Früh lohnt sich das am meisten.']],
  bericht: [['.hz', 'Das hat dein Monat gebracht.'], ['.strom', 'Und hier siehst du, wem du Stimmen geklaut hast. Oder wer dir.']],
  zentrale: [['.abt', 'Ein Ausbau pro Monat. „Basis“ gibt dir ein Team mehr, das ist ein guter Anfang.'], ['.inhalt > .liste', 'Schickst du ein Team zum Ermitteln, wächst hier eine Geheimakte. Je dicker, desto lauter der Knall.']],
  staat: [['.regkarte', 'Hier siehst du, wer regiert.'], ['.brat', 'Der Bundesrat! Wer viele Länder regiert, kann Gesetze der Regierung stoppen.'], ['.tachos', 'So geht es dem Land. Geht es ihm schlecht, will es Neuwahlen.']],
  parteien: [['.ptliste', 'Deine Rivalen. Tipp drauf und such ihre schwache Stelle.']],
  wahl: [['.wahlreihe', 'Wahlabend! Land für Land wird ausgezählt. Daumen drücken!']],
  verhandeln: [['.mehrheit', 'Du darfst die Regierung bilden. Dafür brauchst du 316 Sitze.'], ['.liste', 'Wähl Partner, die nah an deinem Programm sind.'], ['.stapel', 'Gib ihnen Ministerien und Zugeständnisse, dann sagen sie eher Ja. Jedes Ministerium bringt aber auch dir Vorteile.']],
  angebot: [['.angebot', 'Mitregieren? Das bringt Einfluss und starke Ministerien. Läuft es schlecht im Land, trifft es aber auch dich.']],
  kanzler: [['.post', 'Du regierst! Leg jeden Monat ein Gesetz vor und halte das Land zufrieden.']],
  opposition: [['.dock', 'Du bist Opposition. Tipp auf deine Teams: Mit Demos erzwingst du eine Neuwahl, mit genug Stimmen stürzt du die Regierung.']],
};

// Text erscheint Buchstabe für Buchstabe, dazu piepst Urni
function Sprich({ text, fertig }) {
  const [n, setN] = useState(0), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
  useEffect(() => { if (ruhig) { setN(text.length); return; } setN(0); let i = 0; const t = setInterval(() => { i++; setN(i); const z = text[i - 1]; if (z && /[a-zäöüß]/i.test(z) && i % 3 === 1) sfx.urni(z.toLowerCase()); if (i >= text.length) { clearInterval(t); fertig?.(); } }, 24); return () => clearInterval(t); }, [text]);
  return <p aria-label={text} onClick={e => { if (n < text.length) { e.stopPropagation(); setN(text.length); } }}><span aria-hidden="true">{text.slice(0, n)}<span class="unsicht">{text.slice(n)}</span></span></p>;
}

export function Tour({ schritte, fertig, aus }) {
  const [i, setI] = useState(0), [r, setR] = useState(null), box = useRef();
  const da = useRef(schritte.filter(([s]) => document.querySelector('.app ' + s))).current, st = da[i];
  const mess = () => { if (!st) return; const app = document.querySelector('.app').getBoundingClientRect(), e = document.querySelector('.app ' + st[0]); if (!e) return; const b = e.getBoundingClientRect(), y0 = Math.max(b.top - app.top - 8, 6), y1 = Math.min(b.bottom - app.top + 8, app.height - 6); setR({ x: b.left - app.left - 8, y: y0, w: b.width + 16, h: Math.max(20, y1 - y0), H: app.height }); };
  useLayoutEffect(() => { if (!st) { fertig(); return; } const e = document.querySelector('.app ' + st[0]); const f = e.closest(".cta,header,.brett") ? null : 'smooth'; if (f) { const b = e.getBoundingClientRect(), sc = e.closest('.inhalt,.vollin,.hand'); if (sc) { const sb = sc.getBoundingClientRect(), hoch = Math.min(b.height, sb.height * .5); sc.scrollBy({ top: b.top - sb.top - Math.max(12, (sb.height - hoch) / 2 - 60), behavior: 'instant' }); } } mess(); const t = setTimeout(mess, 60); addEventListener('resize', mess); return () => { clearTimeout(t); removeEventListener('resize', mess); }; }, [i]);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [i]);
  if (!st || !r) return null;
  const unten = r.y + r.h / 2 < r.H * .5 && r.y + r.h < r.H - 170, weiter = () => (sfx.tipp(), i + 1 < da.length) ? setI(i + 1) : fertig(), klemm = unten ? { top: r.y + r.h + 14 + 'px' } : r.y > 190 ? { bottom: r.H - r.y + 14 + 'px' } : { bottom: '110px' };
  return <div class="tour" onClick={weiter}><i class="loch" style={{ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }} /><div class="spruch" style={klemm} role="dialog" aria-live="polite" tabIndex="-1" ref={box} onClick={e => e.stopPropagation()}><Urni s={62} rede key={i} /><div><Sprich text={st[1]} /><footer><button type="button" class="textknopf" onClick={aus}>Überspringen</button><button type="button" class="knopf klein" onClick={weiter}>{i + 1 < da.length ? 'Weiter' : 'Alles klar'}</button></footer></div></div></div>;
}
export const Hallo = ({ ja, nein }) => <div class="tour hallo"><div class="spruch mitte" role="dialog" aria-label="Urni"><Urni s={104} rede /><h2>Hi, ich bin Urni!</h2><Sprich text="Soll ich dir zeigen, wie du ins Kanzleramt kommst?" /><button type="button" class="knopf" onClick={ja}>Ja, zeig’s mir</button><button type="button" class="textknopf" onClick={nein}>Kann ich schon</button></div></div>;
export const Rat = ({ text, zu, nochmal }) => <div class="tour rat" onClick={zu}><div class="spruch" style={{ top: 'calc(64px + env(safe-area-inset-top))' }} onClick={e => e.stopPropagation()} role="dialog" aria-label="Tipp von Urni"><Urni s={62} rede /><div><Sprich text={text} /><footer><button type="button" class="textknopf" onClick={nochmal}>Alles nochmal erklären</button><button type="button" class="knopf klein" onClick={zu}>Danke</button></footer></div></div></div>;
