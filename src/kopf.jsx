// Politivo – die Partei als Kachel (Farbe und Kürzel), auf Wunsch mit Torte drauf, und Urnis Kommentare
import { h, Fragment } from 'preact';
import { PIcon, cx } from './teile.jsx';
import { Urni } from './helfer.jsx';

const TORTE = <svg class="matsch" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 25c4-9 12-8 17-11 6-3 14 0 17 5 6 2 11 8 9 15 3 8-4 13-8 15-4 7-14 9-20 5-9 2-16-4-16-11-5-6-4-14 1-18z" fill="#fff" /><path d="M20 24c5-5 12-3 15-5 5 0 9 4 9 9 4 5 1 11-3 13-4 5-12 5-16 2-6-1-10-6-8-11-2-3 0-6 3-8z" fill="#ffd9e4" /><circle cx="26" cy="27" r="4" fill="#ff3b5c" /><circle cx="39" cy="37" r="3" fill="#ff3b5c" /></svg>;
export const Kopf = ({ p, s = 72, torte, klasse }) => <span class={cx('kopf', klasse)}><PIcon p={p} s={s} />{torte && TORTE}</span>;
export const UrniSagt = ({ text }) => <div class="blase"><Urni s={52} rede /><p>{text}</p></div>;

// Was Urni zu einem Ereignis einfällt. nr sorgt dafür, dass nicht immer dasselbe kommt
const SAGT = {
  treffer: ['Autsch. Das gibt eine Antwort, oder?', 'Das wäscht sich raus. Glaube ich.', 'Merk dir das Gesicht.'], sitzt: ['Volltreffer!', 'Das tat sogar mir weh.', 'Unschuldig gucken. Weitergehen.'], selbst: ['Äh. Das war dein Gesicht.', 'Falsche Richtung!'], abgeprallt: ['Abgeprallt! Schöne Falle.', 'Nicht mit uns.'], daneben: ['Die waren vorbereitet.', 'Verflixt.'],
  verraten: ['Dem würde ich nichts mehr leihen.', 'So viel zum Thema Handschlag.'], verrat: ['Du Schlitzohr.', 'Das haben jetzt alle gesehen.'], erobert: ['Fahne drauf, fertig!', 'Gehört jetzt uns.'], verloren: ['Das holen wir uns zurück.', 'Autsch. Ein ganzes Land.'], blamiert: ['Wir tun so, als wäre das Kunst.', 'Häng es schnell wieder ab.'], super: ['Rahm dir das ein!', 'Die Leute lieben es!'], nass: ['Immerhin war der Regen da.', 'Ich habe geklatscht. Allein.'],
};
export function urniMeint(x, ich, nr) {
  const k = x.k === 'angriff' || x.k === 'stoer' ? x.ziel === ich ? (x.erg === 'ok' || x.ok ? 'treffer' : 'abgeprallt') : x.von === ich ? (x.erg === 'zurueck' ? 'selbst' : x.erg === 'abgewehrt' ? 'daneben' : 'sitzt') : null
    : x.k === 'verrat' ? x.ziel === ich ? 'verraten' : x.von === ich ? 'verrat' : null : x.k === 'lt' && x.alt !== x.neu ? x.neu === ich ? 'erobert' : x.alt === ich ? 'verloren' : null
    : x.k === 'kampagne' && x.p === ich ? x.stern === 1 ? 'blamiert' : x.stern === 5 ? 'super' : null : x.k === 'pech' && x.p === ich ? 'nass' : null;
  return k && SAGT[k][nr % SAGT[k].length];
}
