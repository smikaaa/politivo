// Politivo – Werkstatt: privates Testmenü. Öffnet sich nur mit einem Code, im Projekt steht nur dessen Prüfwert. Wirkt nur auf dem Gerät, das die Partie leitet.
import { h, Fragment } from 'preact';
import { useState } from 'preact/hooks';
import * as E from './engine.js';
import { laden, sichern } from './speicher.js';
import { sfx } from './ton.js';
import { Ico, Zeile, Blatt, komma } from './teile.jsx';

const PRUEF = 'knyj9unx3k02', MERK = 'politivo.werkstatt';
export function pruefwert(t) { let a = 0xdeadbeef ^ 77, b = 0x41c6ce57 ^ 77; const s = 'politivo|' + String(t).toLowerCase().replace(/[^a-z0-9]/g, ''); for (let n = 0; n < 4000; n++) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) + n; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); a ^= b >>> 15; b ^= a >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
export const offen = () => laden(MERK) === PRUEF;

const GIB = [['stimmen', 'Stimmen', 'trend', [-5, 1, 5, 10], p => komma(p.poll) + ' %', '%'], ['geld', 'Geld', 'kasse', [500, 2000, 10000], p => komma(p.money / 1000) + ' Mio. €', 'Mio'], ['kraft', 'Kraft der Spitze', 'kraft', [100], p => Math.round(p.kraft) + ' von 100', 'voll'], ['glaub', 'Vertrauen', 'glaub', [10, 100], p => Math.round(p.glaub) + ' von 100', 'pkt'], ['einig', 'Zusammenhalt', 'einig', [100], p => Math.round(p.einig) + ' von 100', 'voll'], ['erf', 'Erfahrung', 'stern', [10, 50], p => Math.floor(p.erf || 0) + ' Punkte', 'pkt']];
export function Werkstatt({ S, ich, geben, zu }) {
  const [auf, setAuf] = useState(offen()), [t, setT] = useState(''), [x, setX] = useState(''), [, neu] = useState(0), p = S?.parties && E.party(S, ich), kann = p && geben && S.phase === 'lauf';
  if (!auf) return <Blatt titel="Code" zu={zu} unten={<form class="chatform" onSubmit={e => { e.preventDefault(); if (pruefwert(t) === PRUEF) { sichern(MERK, PRUEF); sfx.an(); setAuf(true); } else { sfx.ab(); setX('Falscher Code'); setT(''); } }}><input aria-label="Code" value={t} maxLength="40" onInput={e => { setT(e.target.value); setX(''); }} placeholder="Code" autocomplete="off" autocapitalize="off" /><button type="submit" class="rund gross an" aria-label="Öffnen"><Ico n="weiter" w={2.6} /></button></form>}><p class="leise mittig">{x || 'Nur mit deinem Code.'}</p></Blatt>;
  const T = (n, art) => (n > 0 ? '+' : '−') + (art === 'Mio' ? komma(Math.abs(n) / 1000) : Math.abs(n));
  return <Blatt titel="Werkstatt" zu={zu}>{!kann ? <p class="leise mittig">{geben ? 'Geht, sobald die Partie läuft.' : 'Geht nur auf dem Gerät, das die Partie leitet.'}</p> : <div class="karte liste">{GIB.map(([k, name, ico, stufen, wert, art]) => <div key={k} class="zeile werkz"><span class="ik"><Ico n={ico} /></span><span class="zt"><b>{name}</b><span>{wert(p)}</span></span><span class="werkk">{stufen.map(n => <button type="button" key={n} class="chip" aria-label={`${name} ${T(n, art)}`} onClick={() => { sfx.an(); geben(k, n); neu(z => z + 1); }}>{art === 'voll' ? 'Voll' : T(n, art)}</button>)}</span></div>)}</div>}<button type="button" class="knopf grau" onClick={() => { sichern(MERK, null); zu(); }}>Wieder sperren</button></Blatt>;
}
