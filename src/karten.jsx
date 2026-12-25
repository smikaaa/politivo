// Politivo – die Deutschlandkarte: 16 Länder mit ihren 299 Wahlkreisen
import { h, Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { LAENDER, LAND_KEYS as LK, WAHLKREISE } from './karte.js';
import { UMRISS } from './umriss.js';
import { hell, cx } from './teile.jsx';

const JE = Object.fromEntries(LK.map(l => [l, []])); WAHLKREISE.forEach(([l], i) => JE[l].push(i));
const DICHT = Object.fromEntries(LK.map(l => [l, JE[l].reduce((a, i) => a + WAHLKREISE[i][2], 0) / JE[l].length])), hz = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const merk = new Map(), eigen = (S, i, p) => { const k = S.id + i + p.key; if (merk.has(k)) return merk.get(k); if (merk.size > 9000) merk.clear(); const v = (hz(k) + hz(k + 'b') - 1) * .42; merk.set(k, v); return v; };
// Wie ein Wahlkreis denkt: Umfrage des Landes, dazu der Unterschied zwischen Stadt und Dorf und kleine örtliche Eigenheiten
export function kreis(S, i, sup) {
  const [l, , u] = WAHLKREISE[i], w = sup || S.states[l].sup, L = S.parties.map(p => { const sl = Math.max(-1.1, Math.min(1.1, Math.log(((S.sup?.stadt?.[p.id] ?? 5) + 2) / ((S.sup?.land?.[p.id] ?? 5) + 2)))); return [p, (w[p.id] || 0) * Math.exp((u - DICHT[l]) * sl * 1.1 + eigen(S, i, p))]; }), s = L.reduce((a, x) => a + x[1], 0) || 1; for (const x of L) x[1] = 100 * x[1] / s; return L.sort((a, b) => b[1] - a[1]);
}
const vorn = (S, i, sup) => { const L = kreis(S, i, sup); return [hell(L[0][0].color), .3 + Math.min(.7, (L[0][1] - L[1][1]) / 12)]; }; // knapp: blass, klar: kräftig
export const farbeVon = (S, art, ich) => art === 'wir' ? i => { const L = kreis(S, i), me = L.find(x => x[0].id === ich); return [hell(me[0].color), .1 + Math.min(.9, me[1] / 32)]; } : art === 'laender' ? i => [hell(S.parties.find(p => p.id === S.states[WAHLKREISE[i][0]].holder).color), .82] : i => vorn(S, i);

// farbe(i): Farbe und Deckkraft eines Wahlkreises, land(l): stattdessen für ein ganzes Land. zeichen(l): { zeit: Wochen bis zur Landtagswahl, bueros, hier: eigenes Vorhaben }
// Ruhige Flächen: jedes Land in einer Farbe, nämlich der Partei an der Spitze. Partner sind kleine Punkte unter dem Namen
const RGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ton = (c, o = 1) => { const a = RGB(c), g = [28, 28, 30]; return '#' + a.map((v, i) => Math.round(g[i] + (v - g[i]) * o).toString(16).padStart(2, '0')).join(''); }; // auf dunklem Grau statt auf Schwarz: knapp ist blass, klar ist kräftig
let nr = 0;
const punkt = c => { const [a, b, d] = RGB(c); return Math.max(a, b, d) - Math.min(a, b, d) < 14 ? '#b4b4ba' : c; }; // Grau auf Grau sähe man nicht
export const regiert = S => l => { const st = S.states[l], F = id => hell(S.parties.find(p => p.id === id)?.color || '#555555'); return [F(st.holder), .82, (st.koal || []).map(id => punkt(F(id)))]; };
// farbe(i): Farbe und Stärke eines Wahlkreises, land(l): stattdessen für ein ganzes Land. zeichen(l): { zeit: Wochen bis zur Landtagswahl, bueros, hier: eigenes Vorhaben }
export function Karte({ farbe, land, zeichen, waehle, an, puls, namen = true }) {
  const U = l => UMRISS[l], [id] = useState(() => 'c' + ++nr + '_'), stadt = l => { const z = {}; for (const i of JE[l]) { const [c, o] = farbe(i); z[c] = z[c] || [c, 0, 0]; z[c][1] += o; z[c][2]++; } const m = Object.values(z).sort((a, b) => b[2] - a[2] || b[1] - a[1])[0]; return [m[0], m[1] / m[2]]; }, klick = l => waehle && (() => waehle(l)), form = (l, x) => U(l).stadt ? <circle cx={U(l).o[0]} cy={U(l).o[1]} r="44" {...x} /> : <path d={U(l).d} {...x} />;
  return <svg class="dkarte" viewBox="0 0 1200 1600" role="group" aria-label="Karte der Bundesländer">{(!land || LK.some(l => !land(l))) && <defs>{LK.filter(l => !U(l).stadt).map(l => <clipPath key={l} id={id + l}><path d={U(l).d} /></clipPath>)}</defs>}
    {[0, 1].map(st => LK.filter(l => !!U(l).stadt === !!st).map(l => { const f = land?.(l) || (st ? stadt(l) : null); return <g key={l} class={cx('landg', an === l && 'an')} onClick={klick(l)}>{f ? form(l, { class: 'lf', style: { fill: ton(f[0], f[1]) } }) : <><g clip-path={`url(#${id + l})`}>{JE[l].map(i => { const [c, o] = farbe(i), t = ton(c, o); return <path key={'r' + i} d={WAHLKREISE[i][5]} style={{ fill: t, stroke: t }} class="wkr" />; })}{JE[l].map(i => { const [c, o] = farbe(i); return <path key={i} d={WAHLKREISE[i][5]} class="wk" fill-rule="evenodd" style={{ fill: ton(c, o) }} />; })}</g>{form(l, { class: 'lr' })}</>}</g>; }))}
    {LK.filter(l => puls?.(l)).map(l => form(l, { key: 'p' + l, class: 'pulsr' }))}{an && UMRISS[an] && form(an, { class: 'rahmen' })}
    {namen && LK.map(l => { const [x, y] = U(l).o, st = U(l).stadt, Z = zeichen?.(l) || {}, P = land?.(l)?.[2] || [], n = P.length || Z.bueros || 0, w = 32; return <g key={l} class={cx('schild', st && 'stadt')} transform={`translate(${x} ${y})`} onClick={klick(l)} role={waehle ? 'button' : null} aria-label={LAENDER[l].name} tabIndex={waehle ? 0 : null} onKeyDown={waehle && (e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), waehle(l)))}>
      {waehle && <circle r="66" fill="transparent" />}<text y={st || !n ? 14 : 4} class={an === l ? 'an' : ''}>{l.toUpperCase()}</text>
      {Array.from({ length: n }, (_, i) => <circle key={i} class={P.length ? 'pp' : 'bm'} cx={st ? 32 + i * 21 : (i - (n - 1) / 2) * w} cy={st ? 35 - i * 23 : 36} r="13" style={P.length ? { fill: P[i] } : null} />)}
      {Z.zeit > 0 && <g transform={st ? 'translate(44 -44)' : 'translate(70 -52)'} class="zeit"><rect x={Z.zeit > 9 ? -42 : -34} y="-26" width={Z.zeit > 9 ? 84 : 68} height="52" rx="26" /><text y="12.500">{Z.zeit}</text></g>}{Z.hier > 0 && <g transform={st ? 'translate(-42 -40)' : 'translate(-62 -50)'} class="hier"><circle r="21" /><path d="M-8 0h16M0 -8v16" /></g>}</g>; })}
  </svg>;
}
// Ein Land groß, Wahlkreise zum Antippen
export function LandKarte({ S, l, an, setAn, farbe }) {
  const b = LAENDER[l].b, r = Math.max(b[2] - b[0], b[3] - b[1]), z = r * .035, f = farbe || (i => vorn(S, i)); return <svg class="lkarte" viewBox={`${b[0] - z} ${b[1] - z} ${b[2] - b[0] + 2 * z} ${b[3] - b[1] + 2 * z}`} style={{ '--s': r / 330 }} role="group" aria-label={`Wahlkreise in ${LAENDER[l].name}`}>{JE[l].map(i => { const [c, o] = f(i); return <path key={i} d={WAHLKREISE[i][5]} class="wk" fill-rule="evenodd" style={{ fill: c, fillOpacity: o }} onClick={() => setAn(an === i ? null : i)}><title>{WAHLKREISE[i][1]}</title></path>; })}<path d={LAENDER[l].d} class="rand" />{an != null && <path d={WAHLKREISE[an][5]} class="rahmen" />}</svg>;
}
export const kreisName = i => WAHLKREISE[i][1].replace(/ – /g, ' / ');
