// Urni, der kleine Helfer: führt beim ersten Mal durch jeden Bildschirm und gibt auf Tippen Rat.
import { h, Fragment } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cx } from './teile.jsx';

export const Urni = ({ s = 64, rede }) => <svg class={cx('urni', rede && 'rede')} width={s} height={s} viewBox="0 0 64 64" aria-hidden="true">
  <g class="zettelchen"><rect x="22" y="3" width="20" height="24" rx="2.500" fill="#fff" /><path d="M27.500 8.500l9 9M36.500 8.500l-9 9" stroke="#5e5ce6" stroke-width="3" stroke-linecap="round" /></g>
  <rect x="7" y="22" width="50" height="37" rx="11" fill="#7d7aff" /><rect x="4" y="18" width="56" height="13" rx="6.500" fill="#a5a3ff" /><rect x="18" y="22.500" width="28" height="4" rx="2" fill="#2b2a6b" />
  <g class="augen" fill="#17163f"><ellipse cx="24" cy="42" rx="3.600" ry="4.600" /><ellipse cx="40" cy="42" rx="3.600" ry="4.600" /></g><circle cx="25.300" cy="40.300" r="1.200" fill="#fff" /><circle cx="41.300" cy="40.300" r="1.200" fill="#fff" />
  <path class="mund" d="M27.500 49.500c2.600 2.900 6.400 2.900 9 0" stroke="#17163f" stroke-width="2.600" stroke-linecap="round" fill="none" /><circle cx="17" cy="48" r="2.800" fill="#ff8fb1" opacity=".75" /><circle cx="47" cy="48" r="2.800" fill="#ff8fb1" opacity=".75" /></svg>;

// Für jeden Bildschirm: [Ziel auf dem Bildschirm, was Urni sagt]
export const TOUR = {
  lobby: [['.pgitter', 'Such dir zuerst eine Partei aus. Echt, erfunden oder deine eigene.'], ['.optz', 'Hier stellst du ein, wie lang und wie schwer es wird.'], ['.cta', 'Fertig? Dann weiter.']],
  einladen: [['.einladung', 'Schick deinen Freunden diesen Code. Im selben WLAN reicht der QR-Code, auch fürs iPhone.']],
  programm: [['.themen', 'Dein Wahlprogramm. Zieh die Regler, bis es zu dir passt.'], ['.themen .stern', 'Mit dem Stern markierst du drei Schwerpunkte. Die zählen mehr.'], ['.staerken', 'Und eine Stärke für den Start.']],
  monat: [['.hero', 'So viele würden euch wählen. Ab 5 Prozent kommt ihr in den Bundestag.'], ['.rl', 'Die drei Ringe: Wie bekannt seid ihr, wie sehr vertraut man euch, wie einig seid ihr? Volle Ringe bringen Stimmen.'], ['.kasse', 'Euer Geld. Mehr Mitglieder bringen jeden Monat mehr.'], ['.nachricht', 'Das ist gerade im Land los.'], ['.entscheid', 'Hier musst du dich entscheiden. Grün hilft, Rot schadet.'], ['.aktionen', 'Drei Aktionen pro Monat. Am Anfang lohnen sich Plakate, Talkshows und Infostände.'], ['.cta', 'Alles geplant? Monat beenden. Wenn du nicht weiterweißt, tipp mich oben an.']],
  bericht: [['.hz', 'Das hat euer Monat gebracht.'], ['.liste', 'Tipp auf eine Zeile, wenn du wissen willst, was passiert ist.']],
  volk: [['.zufr', 'So zufrieden sind die Leute. Sinkt das, will das Land eine neue Regierung.'], ['.gruppen', 'Jede Gruppe will etwas anderes. Mach Umfragen, dann siehst du genau was.']],
  staat: [['.regkarte', 'Hier siehst du, wer regiert.'], ['.tachos', 'So geht es dem Land. Gute Gesetze heben die Werte.']],
  parteien: [['.seg', 'Umfrage oder Einfluss: Wer am Ende den meisten Einfluss hat, gewinnt das Spiel.'], ['.ptliste', 'Tipp auf eine Partei, um sie auszuspähen.']],
  wahl: [['.saeulen', 'Wahlabend! Die Linie ist die Fünfprozenthürde.']],
  verhandeln: [['.mehrheit', 'Ihr dürft die Regierung bilden. Dafür braucht ihr 316 Sitze.'], ['.liste', 'Wähl Partner aus, die nah an eurem Programm sind.'], ['.stapel', 'Verteil Ministerien und mach Zugeständnisse, dann sagen sie eher Ja.']],
  angebot: [['.angebot', 'Ihr sollt mitregieren. Das bringt jeden Monat Einfluss. Läuft es schlecht im Land, trifft es euch aber auch.']],
  kanzler: [['.kanzgesetz', 'Ihr regiert! Legt jeden Monat ein Gesetz vor. Nächsten Monat wird abgestimmt.']],
  opposition: [['.aktionen', 'Ihr seid Opposition. Unter „Macht“ könnt ihr eine Neuwahl fordern oder die Regierung stürzen.']],
  abstimmung: [['.abstimmung', 'Der Bundestag stimmt ab, und ihr seid dabei. Eure Wähler merken sich, was ihr sagt.']],
};

export function Tour({ schritte, fertig, aus }) {
  const [i, setI] = useState(0), [r, setR] = useState(null), box = useRef();
  const da = useRef(schritte.filter(([s]) => document.querySelector('.app ' + s))).current, st = da[i];
  const mess = () => { if (!st) return; const app = document.querySelector('.app').getBoundingClientRect(), e = document.querySelector('.app ' + st[0]); if (!e) return; const b = e.getBoundingClientRect(), y0 = Math.max(b.top - app.top - 8, 6), y1 = Math.min(b.bottom - app.top + 8, app.height - 6); setR({ x: b.left - app.left - 8, y: y0, w: b.width + 16, h: Math.max(20, y1 - y0), H: app.height }); };
  useLayoutEffect(() => { if (!st) { fertig(); return; } const e = document.querySelector('.app ' + st[0]); const f = e.closest('.cta,header') ? null : 'smooth'; if (f) { const b = e.getBoundingClientRect(), sc = e.closest('.inhalt,.vollin'); if (sc) { const sb = sc.getBoundingClientRect(), hoch = Math.min(b.height, sb.height * .5); sc.scrollBy({ top: b.top - sb.top - Math.max(12, (sb.height - hoch) / 2 - 60), behavior: 'instant' }); } } mess(); const t = setTimeout(mess, 60); addEventListener('resize', mess); return () => { clearTimeout(t); removeEventListener('resize', mess); }; }, [i]);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, [i]);
  if (!st || !r) return null;
  const unten = r.y + r.h / 2 < r.H * .5 && r.y + r.h < r.H - 170, weiter = () => i + 1 < da.length ? setI(i + 1) : fertig(), klemm = unten ? { top: r.y + r.h + 14 + 'px' } : r.y > 190 ? { bottom: r.H - r.y + 14 + 'px' } : { bottom: '110px' };
  return <div class="tour" onClick={weiter}><i class="loch" style={{ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }} /><div class="spruch" style={klemm} role="dialog" aria-live="polite" tabIndex="-1" ref={box} onClick={e => e.stopPropagation()}><Urni s={62} rede key={i} /><div><p>{st[1]}</p><footer><button type="button" class="textknopf" onClick={aus}>Überspringen</button><button type="button" class="knopf klein" onClick={weiter}>{i + 1 < da.length ? 'Weiter' : 'Alles klar'}</button></footer></div></div></div>;
}
export const Hallo = ({ ja, nein }) => <div class="tour hallo"><div class="spruch mitte" role="dialog" aria-label="Urni"><Urni s={104} rede /><h2>Hi, ich bin Urni!</h2><p>Soll ich dir zeigen, wie du ins Kanzleramt kommst?</p><button type="button" class="knopf" onClick={ja}>Ja, zeig’s mir</button><button type="button" class="textknopf" onClick={nein}>Kann ich schon</button></div></div>;
export const Rat = ({ text, zu, nochmal }) => <div class="tour rat" onClick={zu}><div class="spruch" style={{ top: 'calc(64px + env(safe-area-inset-top))' }} onClick={e => e.stopPropagation()} role="dialog" aria-label="Tipp von Urni"><Urni s={62} rede /><div><p>{text}</p><footer><button type="button" class="textknopf" onClick={nochmal}>Alles nochmal erklären</button><button type="button" class="knopf klein" onClick={zu}>Danke</button></footer></div></div></div>;
