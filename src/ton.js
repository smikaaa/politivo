// Politivo – Musik und Geräusche. Hintergrund ist ein Lied („Away“ von Patrick Patrikios), in der Wahlnacht und bei den Geräuschen wird alles live erzeugt.
import { laden, sichern } from './speicher.js';

let ctx = null, aus = null, musikG, tonG, hall, echo, rausch, takt = null, schritt = 0, naechste = 0, stimmung = 'start', ziel = 'start';
export const ton = { musik: true, geraeusche: true, ...(laden('politivo.ton') || {}) };
// ---------- Das Lied ----------
let lied = null, blende = null;
const liedSoll = () => ton.musik && ziel !== 'wahl' && ctx?.state === 'running' && document.visibilityState !== 'hidden';
function liedStart() { // erst beim ersten Tippen auspacken, das spart Zeit beim Öffnen
  const M = globalThis.POLITIVO_MUSIK; if (lied || !M) return; const b = atob(M), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  lied = new Audio(URL.createObjectURL(new Blob([a], { type: 'audio/mp4' }))); lied.loop = true; lied.volume = 0; globalThis.POLITIVO_MUSIK = null;
}
function liedStand() { // weich ein- und ausblenden; vor der Wahl läuft es eine Spur schneller
  if (!lied) return; const an = liedSoll(); lied.playbackRate = ziel === 'heiss' ? 1.05 : 1; if (an && lied.paused) lied.play().catch(() => {}); if (blende) return;
  blende = setInterval(() => { const z = liedSoll() ? .85 : 0, v = lied.volume + Math.max(-.07, Math.min(.05, z - lied.volume)); lied.volume = Math.max(0, Math.min(1, v)); if (Math.abs(z - lied.volume) < .01 || lied.volume === 1 && z) { clearInterval(blende); blende = null; if (!z) lied.pause(); } }, 60);
}
const LAUT = .62, hz = n => 440 * 2 ** ((n - 69) / 12), rnd = Math.random;

export function setTon(x) { Object.assign(ton, x); sichern('politivo.ton', ton); if (ctx) { musikG.gain.setTargetAtTime(ton.musik ? LAUT : 0, ctx.currentTime, .15); tonG.gain.setTargetAtTime(ton.geraeusche ? 1.1 : 0, ctx.currentTime, .03); } liedStand(); }
export function start() { // Browser erlauben Ton erst nach dem ersten Tippen
  if (ctx) { if (ctx.state === 'suspended' && document.visibilityState !== 'hidden') ctx.resume().then(liedStand); else if (lied?.paused && liedSoll()) liedStand(); return; }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
  try { ctx = new AC({ latencyHint: 'playback' }); } catch { return; }
  aus = ctx.createDynamicsCompressor(); aus.threshold.value = -12; aus.ratio.value = 6; aus.attack.value = .004; aus.release.value = .18; aus.connect(ctx.destination);
  musikG = ctx.createGain(); musikG.gain.value = 0; musikG.connect(aus); tonG = ctx.createGain(); tonG.gain.value = ton.geraeusche ? 1.1 : 0; tonG.connect(aus);
  musikG.gain.setTargetAtTime(ton.musik ? LAUT : 0, ctx.currentTime + .1, .9);
  const L = ctx.sampleRate * 1.7, b = ctx.createBuffer(2, L, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (rnd() * 2 - 1) * (1 - i / L) ** 3; }
  hall = ctx.createConvolver(); hall.buffer = b; const hg = ctx.createGain(); hg.gain.value = .3; hall.connect(hg).connect(musikG);
  echo = ctx.createDelay(1); echo.delayTime.value = .36; const fb = ctx.createGain(); fb.gain.value = .3; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; echo.connect(lp).connect(fb).connect(echo); lp.connect(musikG);
  rausch = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  naechste = ctx.currentTime + .15; takt = setInterval(plane, 60); liedStart(); ctx.onstatechange = liedStand; liedStand();
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.visibilityState === 'hidden') { lied?.pause(); ctx.suspend(); } else ctx.resume().then(liedStand); });
export const setStimmung = s => { if (s === ziel) return; ziel = s; liedStand(); };

// ---------- Klänge ----------
function huelle(t, a, d, v, nach) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(nach); return g; }
function osz(typ, f, t, d, v, nach, f2, a = .004) { const o = ctx.createOscillator(); o.type = typ; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(huelle(t, a, d, v, nach)); o.start(t); o.stop(t + a + d + .05); }
function zisch(t, d, v, nach, art, f, q = .7, f2) { const s = ctx.createBufferSource(); s.buffer = rausch; const b = ctx.createBiquadFilter(); b.type = art; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; s.connect(b).connect(huelle(t, .003, d, v, nach)); s.start(t, rnd() * .5); s.stop(t + d + .1); }
function piano(n, t, d, v) { // weiches E-Piano
  const f = hz(n), g = huelle(t, .006, d, v, musikG), h = ctx.createGain(); h.gain.value = .5; g.connect(hall); const o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(); o.frequency.value = f; m.frequency.value = f * 2; mg.gain.setValueAtTime(f * 1.1, t); mg.gain.exponentialRampToValueAtTime(f * .06, t + .35); m.connect(mg).connect(o.frequency); o.connect(g); o.start(t); m.start(t); o.stop(t + d + .1); m.stop(t + d + .1);
}
function flaeche(n, t, d, v) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(420, t); l.frequency.linearRampToValueAtTime(1100, t + d * .5); l.frequency.linearRampToValueAtTime(420, t + d); const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(.0001, t + d * 1.08); l.connect(g).connect(musikG); g.connect(hall); for (const x of [-6, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = x; o.connect(l); o.start(t); o.stop(t + d * 1.1); } }
function bass(n, t, d, v) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(700, t); l.frequency.exponentialRampToValueAtTime(180, t + d); l.connect(musikG); osz('triangle', hz(n), t, d, v * .75, l); osz('sine', hz(n), t, d, v * .45, l); osz('triangle', hz(n + 12), t, d * .8, v * .4, musikG); }
const zupf = (n, t, v) => { const g = ctx.createGain(); g.gain.value = 1; g.connect(musikG); g.connect(echo); osz('triangle', hz(n), t, .22, v, g); osz('sine', hz(n + 12), t, .12, v * .35, g); };
const kick = (t, v) => { osz('sine', 165, t, .19, v * .8, musikG, 46, .002); zisch(t, .025, v * .35, musikG, 'bandpass', 1500, .8); }, klatsch = (t, v) => { zisch(t, .15, v, musikG, 'bandpass', 1900, .8); osz('triangle', 190, t, .07, v * .5, musikG, 130); }, hut = (t, v, d = .035) => zisch(t, d, v, musikG, 'highpass', 8200);

// ---------- Musik ----------
// Akkorde als Halbtöne: Grundton Bass, dann vier Töne. Drei Teile wechseln sich ab, damit es nicht leiert.
const A = [[45, 57, 60, 64, 71], [41, 57, 60, 64, 67], [48, 55, 60, 64, 71], [43, 55, 59, 62, 69]], B = [[38, 57, 60, 65, 69], [45, 55, 60, 64, 67], [41, 57, 60, 65, 69], [40, 56, 59, 64, 71]], C = [[41, 57, 60, 64, 67], [43, 59, 62, 67, 71], [45, 57, 60, 64, 72], [48, 55, 60, 64, 67]];
const MOTIV = [[76, , , 72, , 74, , , 71, , , , , , , ,], [, , 69, , 72, , 76, , , 74, , 72, , , , ,], [79, , 76, , , 74, , , 72, , 74, , 71, , , ,], [, , , , 72, , 74, 76, , , 79, , 76, , , ,]];
const ART = { start: { bpm: 74, teile: [A, C] }, spiel: { bpm: 88, teile: [A, A, B, C] }, heiss: { bpm: 104, teile: [B, A] }, wahl: { bpm: 112, teile: [B] }, sieg: { bpm: 96, teile: [C, C] } };
let teilNr = 0, motiv = null;
function plane() {
  if (!ctx || ctx.state !== 'running') return; if (naechste < ctx.currentTime - .5) naechste = ctx.currentTime + .1;
  while (naechste < ctx.currentTime + .28) {
    if (schritt % 16 === 0 && stimmung !== ziel) { stimmung = ziel; schritt = 0; teilNr = 0; }
    if (ton.musik && (!lied || stimmung === 'wahl')) spiele(schritt, naechste); const s = 60 / ART[stimmung].bpm / 4; naechste += schritt % 2 ? s * .92 : s * 1.08; schritt++; if (schritt >= 128) { schritt = 0; teilNr++; }
  }
}
function spiele(i, t) {
  const M = ART[stimmung], T = M.teile[teilNr % M.teile.length], takt = Math.floor(i / 16) % 4, k = i % 16, c = T[takt], s = 60 / M.bpm / 4, zweite = i >= 64;
  if (stimmung === 'start') {
    if (k === 0) { for (const n of c.slice(1)) flaeche(n, t, s * 16, .06); bass(c[0], t, s * 12, .26); }
    if (k % 2 === 0 && (zweite || k % 4 === 0)) zupf(c[1 + (k / 2 + takt) % 4] + 12, t, .16 + rnd() * .05);
    return;
  }
  if (k === 0) motiv = rnd() < .55 ? MOTIV[Math.floor(rnd() * 4)] : null;
  if (stimmung === 'wahl') { // Spannung: Puls, Ticken, tiefe Fläche
    if (k === 0) { flaeche(c[1] - 12, t, s * 16, .07); flaeche(c[3], t, s * 16, .05); }; if (k % 2 === 0) bass(c[0], t, s * 1.6, k % 8 === 0 ? .3 : .17); if (k % 4 === 0) kick(t, .5); hut(t, k % 4 === 2 ? .09 : .035); if (k % 4 === 3 && (zweite || k > 8)) zupf(c[3] + 12, t, .12); return;
  }
  const h = stimmung === 'heiss', S = stimmung === 'sieg';
  if (k === 0 || k === (h ? 6 : 10)) c.slice(1).forEach((n, j) => piano(n, t + j * .012, s * (k ? 5 : 9), k ? .15 : .2));
  if (h ? k % 2 === 0 : [0, 3, 8, 11].includes(k) && !(k === 11 && takt % 2)) bass(c[0] + (k === 11 || h && k % 8 === 6 ? 12 : 0), t, s * (h ? 1.5 : 2.6), .3);
  if (k === 0 || k === 8 && h || k === 7 || k === 10 && !h) kick(t, k === 7 ? .4 : .62);
  if (k === 4 || k === 12) klatsch(t, .42); if (k % 2 === 0 || h) hut(t, (k % 4 === 2 ? .2 : .1) * (.7 + rnd() * .5), k === 14 ? .12 : .03);
  if (i % 64 > 60) klatsch(t, .1 + (i % 4) * .03);
  if (motiv?.[k] && (zweite || S)) zupf(motiv[k] + (S ? 0 : -0), t, S ? .24 : .19);
  if (h && k % 2 === 1 && zweite) zupf(c[1 + ((k - 1) / 2) % 4] + 12, t, .1);
}

// ---------- Geräusche ----------
const G = f => (...a) => { if (!ctx || !ton.geraeusche || ctx.state !== 'running') return; try { f(ctx.currentTime + .005, ...a); } catch { /* Ton ist nie wichtig genug für einen Absturz */ } };
const folge = (t, N, d, v, typ = 'triangle', l = .16) => N.forEach((n, i) => osz(typ, hz(n), t + i * d, l, v, tonG));
export const sfx = {
  tipp: G(t => osz('sine', 880, t, .035, .1, tonG, 640)),
  an: G(t => { osz('triangle', 620, t, .05, .16, tonG); osz('triangle', 930, t + .045, .07, .14, tonG); }),
  ab: G(t => { osz('triangle', 700, t, .05, .13, tonG); osz('triangle', 470, t + .045, .07, .12, tonG); }),
  tab: G(t => osz('sine', 520, t, .05, .1, tonG, 700)),
  blatt: G(t => zisch(t, .13, .11, tonG, 'bandpass', 700, .9, 2400)),
  team: G(t => { osz('sine', 210, t, .12, .5, tonG, 88); zisch(t, .05, .16, tonG, 'lowpass', 1500); }),
  karte: G(t => { zisch(t, .14, .2, tonG, 'bandpass', 1200, .8, 4200); osz('triangle', 740, t + .1, .12, .16, tonG, 1100); }),
  ziehen: G((t, i = 0) => zisch(t + i * .09, .07, .15, tonG, 'bandpass', 2600, 1.2, 1400)),
  bau: G(t => { for (let i = 0; i < 3; i++) { osz('square', 170 + i * 25, t + i * .1, .05, .1, tonG, 120); zisch(t + i * .1, .05, .15, tonG, 'highpass', 3000); } folge(t + .32, [72, 76, 79], .07, .15); }),
  geld: G(t => { osz('square', 1180, t, .05, .06, tonG); osz('square', 1570, t + .06, .16, .07, tonG); }),
  eil: G(t => { for (let i = 0; i < 2; i++) { osz('sawtooth', 660, t + i * .26, .11, .1, tonG); osz('sawtooth', 880, t + i * .26 + .12, .12, .1, tonG); } }),
  treffer: G(t => { zisch(t, .32, .5, tonG, 'lowpass', 1800, .7, 160); osz('sine', 150, t, .34, .6, tonG, 38); osz('sawtooth', 220, t, .12, .12, tonG, 90); }),
  abwehr: G(t => { osz('triangle', 1250, t, .22, .2, tonG, 1210); osz('triangle', 1870, t, .16, .12, tonG); zisch(t, .06, .22, tonG, 'highpass', 5000); }),
  falle: G(t => { osz('sawtooth', 300, t, .1, .14, tonG, 900); zisch(t + .1, .28, .45, tonG, 'lowpass', 2400, .7, 200); osz('sine', 170, t + .1, .3, .5, tonG, 40); }),
  akte: G(t => { osz('sawtooth', 110, t, .8, .2, tonG, 55, .02); zisch(t + .28, .6, .5, tonG, 'lowpass', 2600, .8, 120); osz('sine', 95, t + .28, .6, .7, tonG, 30); folge(t + .3, [63, 62, 57], .1, .12, 'sawtooth', .3); }),
  kampf: G(t => { for (let i = 0; i < 5; i++) zisch(t + i * .07, .05, .1 + i * .04, tonG, 'bandpass', 900 + i * 300, 1); }),
  sieg: G(t => folge(t, [67, 72, 76, 79], .075, .2)), verlust: G(t => folge(t, [67, 63, 60], .12, .17, 'triangle', .22)),
  wechsel: G((t, n = 0) => { osz('sine', 420 + n * 60, t, .11, .3, tonG, 840 + n * 60); zisch(t, .06, .1, tonG, 'highpass', 4000); }),
  mission: G(t => { folge(t, [72, 76, 79, 84, 88], .08, .17); osz('sine', hz(96), t + .42, .5, .1, tonG); }),
  hammer: G(t => { for (const d of [0, .19]) { osz('square', 190, t + d, .05, .22, tonG, 90); zisch(t + d, .06, .4, tonG, 'lowpass', 1400); } }),
  trommel: G((t, d = 1.4) => { for (let i = 0; i < d * 22; i++) zisch(t + i / 22, .045, .05 + .16 * i / (d * 22), tonG, 'bandpass', 420, 1.4); }),
  punkt: G((t, n = 0) => osz('triangle', hz(60 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36][n % 16]), t, .09, .13, tonG)),
  tusch: G(t => { [[60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 72, 76]].forEach((c, i) => c.forEach(n => osz('sawtooth', hz(n), t + [0, .16, .32, .56][i], i === 3 ? .9 : .13, .075, tonG, null, .01))); zisch(t + .56, .9, .14, tonG, 'highpass', 6000); }),
  buh: G(t => folge(t, [58, 57, 56, 51], .26, .15, 'sawtooth', .3)),
  buhkurz: G(t => { osz('sawtooth', 220, t, .14, .13, tonG, 130); }),
  klatschen: G(t => { for (let i = 0; i < 16; i++) zisch(t + i * .055 + rnd() * .03, .035, .16 + rnd() * .1, tonG, 'bandpass', 1300 + rnd() * 1300, 1.1); folge(t, [72, 76, 79], .07, .1); }),
  platsch: G(t => { zisch(t, .09, .5, tonG, 'bandpass', 700, .8, 300); osz('sine', 260, t, .13, .5, tonG, 70); zisch(t + .1, .22, .16, tonG, 'highpass', 2600); }),
  stempel: G(t => { osz('sine', 130, t, .12, .6, tonG, 55); zisch(t, .07, .4, tonG, 'lowpass', 900); osz('triangle', 880, t + .16, .1, .12, tonG, 1175); }),
  emo: G((t, e) => e === 'lachen' ? folge(t, [79, 76, 79, 76], .08, .12) : e === 'heulen' ? osz('triangle', 700, t, .5, .14, tonG, 300) : e === 'klatschen' ? folge(t, [84, 88], .06, .1) : (zisch(t, .08, .35, tonG, 'bandpass', 600, .8, 250), osz('sine', 240, t, .1, .35, tonG, 80))),
  tick: G(t => osz('square', 1400, t, .02, .07, tonG)),
  // Urni „spricht“: ein kurzer Piep pro Silbe, die Tonhöhe hängt vom Buchstaben ab
  urni: G((t, z = 'a') => { const n = 74 + [0, 2, 4, 7, 9, 12][(z.charCodeAt(0) || 0) % 6]; osz('square', hz(n), t, .045, .05, tonG, hz(n + 1.500)); osz('triangle', hz(n), t, .06, .13, tonG, hz(n + 2)); }),
};
