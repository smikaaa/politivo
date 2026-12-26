// Politivo – Widerstand (neu in 8). Regime fallen selten durch einen Schlag, sondern weil ihre Stützen nachgeben: Menschen machen nicht mehr mit,
// Beamte und Soldaten zweifeln, die Wirtschaft steht still, das Ausland macht Druck. Friedlicher Widerstand hat dabei in echt öfter Erfolg als bewaffneter.
import { clamp, party, rnd, H, post, meld, neuwahl8 } from './engine.js';
import { fk } from './macht.js';
import { STURZ, aufstand } from './krieg.js';

const r1 = x => Math.round(x * 10) / 10, mensch = p => p && p.human && !p.bot;
export const HEBEL = {
  strasse: { name: 'Die Straße', ico: 'demo', text: 'Friedliche Proteste, bei denen immer mehr mitmachen. Je mehr es sind, desto weniger traut sich das Regime.', helfen: ['widerstand', 'demo'] },
  apparat: { name: 'Der Apparat', ico: 'stab', text: 'Beamte, Polizisten und Soldaten, die nicht mehr gehorchen. Ohne sie kann niemand herrschen.', helfen: ['ueberlauf'] },
  wirtschaft: { name: 'Die Arbeit', ico: 'streik', text: 'Streiks und Boykotte. Dem Regime geht das Geld aus.', helfen: ['genstreik'] },
  ausland: { name: 'Das Ausland', ico: 'eu', text: 'Andere Länder sperren Konten und nehmen Verfolgte auf.', helfen: ['exil'] },
};
export const HBK = Object.keys(HEBEL);
export const wbNeu = S => { S.wb ??= { weg: {}, h: { strasse: 6, apparat: 2, wirtschaft: 3, ausland: 6 } }; return S.wb; };
export const einig8 = S => { const O = S.parties.filter(q => q.id !== S.regime?.von && mensch(q)), W = O.map(q => S.wb?.weg[q.id]).filter(Boolean); return O.length > 1 && W.length === O.length && new Set(W).size === 1; };
export function wbTun(S, pid, k, x = {}) {
  const p = party(S, pid), R = S.regime; if (!p || !R || S.phase !== 'lauf') return false; if (k === 'weg') { if (R.von === pid || !HEBEL[x.h]) return false; wbNeu(S).weg[pid] = x.h; return true; }
  if (k === 'tisch') { // Runder Tisch: Angebot machen
    if (S.rt?.b || S.woche - (S.rtw ?? -9) < 4) return false; const b = { frei: x.frei ? 1 : 0, wahl: [6, 10, 16].includes(+x.wahl) ? +x.wahl : 10, partei: x.partei ? 1 : 0 }; S.rt = { w: S.woche, von: pid, b, ja: { [pid]: 1 } }; S.rtw = S.woche; meld(S, 'regime', `${p.short} schlägt einen Runden Tisch vor`, pid); for (const q of S.parties) if (q !== p && mensch(q) && (q.id === R.von || R.von === pid || true)) post(S, q, 'Einladung an den Runden Tisch', 'deal', { text: 'Seht euch das Angebot an und entscheidet.' }); return tischPruefen(S), true; }
  if (k === 'ja' || k === 'nein') { if (!S.rt?.b) return false; if (k === 'nein') { meld(S, 'regime', `${p.short} lehnt den Runden Tisch ab`, pid); S.rt = null; return true; } S.rt.ja[pid] = 1; return tischPruefen(S), true; } return false;
}
export const regimeWill = (S, b) => { const R = S.regime; return (S.druck - 58) * 1.4 + (45 - R.treue) * .8 + (R.isol - 55) * .3 + (b.frei ? 16 : -8) + (b.partei ? 18 : -14) + (b.wahl > 9 ? 5 : -4) + (S.welt?.krieg ? 8 : 0); }; // ab 0 sagt ein KI-Regime Ja
export const oppWill = (S, b) => 26 - (S.druck - 50) * .7 + (b.frei ? -9 : 6) + (b.partei ? -7 : 6) + (b.wahl < 12 ? 6 : -5);
function tischPruefen(S) {
  const T = S.rt, R = S.regime; if (!T?.b) return; const rp = party(S, R.von), O = S.parties.filter(q => q !== rp), M = O.filter(mensch); if (!T.ja[rp.id]) { if (mensch(rp)) return; if (regimeWill(S, T.b) < 0) { meld(S, 'regime', 'Das Regime lehnt den Runden Tisch ab', rp.id); for (const q of M) post(S, q, 'Das Regime sagt Nein', 'regime', { text: 'Noch fühlt es sich zu sicher. Mehr Widerstand oder ein milderes Angebot könnten helfen.' }); S.rt = null; return; } T.ja[rp.id] = 1; }
  if (M.some(q => !T.ja[q.id])) return; if (!M.length && oppWill(S, T.b) < 0) { meld(S, 'regime', 'Der Widerstand lehnt das Angebot ab'); post(S, rp, 'Der Widerstand sagt Nein', 'widerstand', { text: 'Das Angebot war zu wenig.' }); S.rt = null; return; } wechsel(S, T.b);
}
function wechsel(S, b) { // Geordneter Übergang ohne Gewalt
  const R = S.regime, p = party(S, R.von), h = H(S), w = S.woche - R.seit; S.rt = null; S.wb = null; S.bk = null; neuwahl8(S, p, b); p.glaub = b.partei ? 34 : 24; p.ex = b.frei ? 34 : 58; p.vs = b.frei ? 1 : 2; p.points += b.frei ? 14 : 4; h.einig(p, b.partei ? -6 : -20); for (const q of S.parties) if (q !== p) { q.points += 9; post(S, q, 'Der Wechsel ist geschafft', 'wahl', { text: `Ohne Gewalt, nach ${w} Wochen. In ${b.wahl} Wochen wird frei gewählt. +9 Einfluss` }); } post(S, p, 'Ihr gebt die Macht ab', 'offen', { text: b.frei ? 'Niemand muss ins Gefängnis. +14 Einfluss' : 'Ein Teil eurer Führung kommt vor Gericht. +4 Einfluss' }); meld(S, 'wahl', `Runder Tisch einigt sich: In ${b.wahl} Wochen wird frei gewählt`, p.id);
}
export function wbWoche(S) {
  const R = S.regime; if (!R) { S.wb = null; S.rt = null; return; } const W = wbNeu(S), rp = party(S, R.von), O = S.parties.filter(q => q.id !== R.von), M = O.filter(mensch), E = einig8(S), beliebt = HBK.map(k => [k, M.filter(q => W.weg[q.id] === k).length]).sort((a, b) => b[1] - a[1])[0], m = k => R.M?.[k] || 0;
  for (const q of O) { if (!mensch(q)) W.weg[q.id] = beliebt[1] && rnd(S) < .8 ? beliebt[0] : W.weg[q.id] || HBK[Math.floor(rnd(S) * 4)]; const k = W.weg[q.id]; if (!k) continue; W.h[k] = r1(clamp(W.h[k] + (mensch(q) ? 1.15 * viele(S, .4) : .32) * (E ? 1.4 : 1) * (q.haft > S.woche ? .4 : 1) * (.7 + Math.min(.6, q.poll / 40)) * STURZ(S))); }
  W.h.strasse = r1(clamp(W.h.strasse - .35 - .2 * m('demoverbot') - .12 * m('polizei') - (R.sperre > S.woche ? 1 : 0))); W.h.apparat = r1(clamp(W.h.apparat - .3 - (R.treue - 50) * .012 - .12 * m('ueberwach'))); W.h.wirtschaft = r1(clamp(W.h.wirtschaft - .3 - Math.max(0, S.land.wirtschaft - 45) * .01)); W.h.ausland = r1(clamp(W.h.ausland + (R.isol - 50) * .012 - .1 * m('medien')));
  R.treue = r1(clamp(R.treue - W.h.apparat * .011)); H(S).land({ wirtschaft: -W.h.wirtschaft * .006 }); R.isol = clamp(R.isol + W.h.ausland * .003);
  if (S.rt?.b && S.woche - S.rt.w > 3) { S.rt = null; meld(S, 'regime', 'Der Runde Tisch endet ohne Ergebnis'); } else if (S.rt && !S.rt.b && S.woche - S.rt.w > 8) S.rt = null;
  if (!M.length && S.settings.krieg !== 'aus' && !S.bk && !S.rt && S.druck > 70 && S.woche - (S.bkw ?? -99) > 24 && rnd(S) < .05) aufstand(S, null);
  if (!M.length && !S.rt && !S.bk && S.druck > 60 && S.woche - (S.rtw ?? -99) > 16 && rnd(S) < .07) { const o = S.parties.filter(q => q !== rp).sort((a, b) => b.poll - a.poll)[0]; wbTun(S, o.id, 'tisch', { frei: 1, wahl: 10, partei: 1 }); }
  if (!mensch(rp) && !S.rt && !S.bk && S.druck > 74 && rnd(S) < .16) wbTun(S, rp.id, 'tisch', { frei: 1, wahl: 10, partei: 1 });
}
export const viele = (S, s = .75) => 1 / (1 + s * Math.max(0, S.parties.filter(q => mensch(q) && q.id !== S.regime?.von).length - 1)); // Zu dritt soll es leichter sein als allein, aber nicht dreimal so leicht
export const hebelPlus = (S, k, d) => { if (S.regime && HEBEL[k]) { const W = wbNeu(S); W.h[k] = r1(clamp(W.h[k] + d * viele(S, .5) * (einig8(S) ? 1.25 : 1))); } };
