// Politivo – die Deutschlandkarte: 16 Länder mit ihren 299 Wahlkreisen
import { h, Fragment } from 'preact';
import { LAENDER, LAND_KEYS as LK, WAHLKREISE } from './karte.js';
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
export const regiert = S => l => { const st = S.states[l], F = id => hell(S.parties.find(p => p.id === id)?.color || '#555'); return st.koal?.length ? [`url(#ko_${l})`, .9, [st.holder, ...st.koal].map(F)] : [F(st.holder), .9]; }; // Streifen: Koalition, der breiteste stellt die Spitze
export function Karte({ farbe, land, zeichen, waehle, an, puls, namen = true }) {
  return <svg class="dkarte" viewBox="0 0 1200 1600" role="group" aria-label="Karte der Bundesländer">{land && <defs>{LK.map(l => { const f = land(l)?.[2]; if (!f) return null; const b = [58, 26, 20], w = f.reduce((a, _, i) => a + b[Math.min(i, 2)], 0); let x = 0; return <pattern key={l} id={'ko_' + l} patternUnits="userSpaceOnUse" width={w} height={w} patternTransform="rotate(45)">{f.map((c, i) => { const y = b[Math.min(i, 2)], r = <rect key={i} x={x} y="0" width={y + .6} height={w} fill={c} />; x += y; return r; })}</pattern>; })}</defs>}
    {LK.map(l => { const f = land?.(l); return <g key={l} class={cx('landg', an === l && 'an', puls?.(l) && 'puls')} onClick={waehle && (() => waehle(l))}>{f ? <path d={LAENDER[l].d} class="wk" fill-rule="evenodd" style={{ fill: f[0], fillOpacity: f[1] }} /> : JE[l].map(i => { const [c, o] = farbe(i); return <path key={i} d={WAHLKREISE[i][5]} class="wk" fill-rule="evenodd" style={{ fill: c, fillOpacity: o }} />; })}</g>; })}
    <g class="grenzen">{LK.map(l => <path key={l} d={LAENDER[l].d} />)}</g>{an && LAENDER[an] && <path d={LAENDER[an].d} class="rahmen" />}{LK.filter(l => puls?.(l)).map(l => <path key={'p' + l} d={LAENDER[l].d} class="pulsr" />)}
    {namen && LK.map(l => { const L = LAENDER[l], Z = zeichen?.(l) || {}; return <g key={l} class="schild" transform={`translate(${L.x} ${L.y})`} onClick={waehle && (() => waehle(l))} role={waehle ? 'button' : null} aria-label={L.name} tabIndex={waehle ? 0 : null} onKeyDown={waehle && (e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), waehle(l)))}>
      {waehle && <circle r="66" fill="transparent" />}<text y="16" class={an === l ? 'an' : ''}>{l.toUpperCase()}</text>{Z.zeit > 0 && <g transform="translate(58 -46)" class="zeit"><circle r="35" /><text y="17">{Z.zeit}</text></g>}{Z.hier > 0 && <g transform="translate(-56 -44)" class="hier"><circle r="27" /><path d="M-10 0h20M0 -10v20" /></g>}{Z.bueros > 0 && <g transform={`translate(${-(Z.bueros - 1) * 13} 42)`}>{Array.from({ length: Z.bueros }, (_, i) => <rect key={i} x={i * 26 - 9} y="-9" width="18" height="18" rx="5" class="bm" />)}</g>}</g>; })}
  </svg>;
}
// Ein Land groß, Wahlkreise zum Antippen
export function LandKarte({ S, l, an, setAn, farbe }) {
  const b = LAENDER[l].b, r = Math.max(b[2] - b[0], b[3] - b[1]), z = r * .035, f = farbe || (i => vorn(S, i)); return <svg class="lkarte" viewBox={`${b[0] - z} ${b[1] - z} ${b[2] - b[0] + 2 * z} ${b[3] - b[1] + 2 * z}`} style={{ '--s': r / 330 }} role="group" aria-label={`Wahlkreise in ${LAENDER[l].name}`}>{JE[l].map(i => { const [c, o] = f(i); return <path key={i} d={WAHLKREISE[i][5]} class="wk" fill-rule="evenodd" style={{ fill: c, fillOpacity: o }} onClick={() => setAn(an === i ? null : i)}><title>{WAHLKREISE[i][1]}</title></path>; })}<path d={LAENDER[l].d} class="rand" />{an != null && <path d={WAHLKREISE[an][5]} class="rahmen" />}</svg>;
}
export const kreisName = i => WAHLKREISE[i][1].replace(/ – /g, ' / ');
