// Politivo – Takt: sorgt dafür, dass nicht alles auf einmal passiert. Ereignisse kommen nacheinander, große Krisen kündigen sich an.
export const DICHTE = { ruhig: { name: 'Ruhig', luft: 4, krise: .11, info: 'Selten kommt etwas dazwischen. Gut zum Lernen.' }, normal: { name: 'Normal', luft: 2, krise: .16, info: 'Alle paar Wochen passiert etwas.' }, viel: { name: 'Turbulent', luft: 1, krise: .24, info: 'Ständig ist etwas los.' } };
export const dichte8 = S => DICHTE[S.settings?.dichte] || DICHTE.normal;
const WICHTIG = { krise: 3, bewegung: 2, kippt: 2, vs: 3, leck: 3, wort: 1 };
// Zu früh nach dem letzten Ereignis? Dann wartet das nächste. Rückgabe true: es wartet
export function warten(S, p, ev) {
  const luft = dichte8(S).luft; if (!p.ereignis.length && S.woche - (p.evw ?? -9) >= luft) { p.evw = S.woche; return false; }
  const W = p.warte ??= []; if (W.some(x => x.ev.art === ev.art && x.ev.titel === ev.titel) || ev.art === 'krise' && W.some(x => x.ev.art === 'krise')) return true;
  W.push({ ev, w: S.woche }); if (W.length > 3) { const i = W.reduce((a, x, j) => (WICHTIG[x.ev.art] || 0) < (WICHTIG[W[a].ev.art] || 0) ? j : a, 0); W.splice(i, 1); } return true;
}
export function nachschub(S, p, gib) { // jede Woche höchstens ein wartendes Ereignis
  if (!p.warte?.length) return; p.warte = p.warte.filter(x => S.woche - x.w < 6); if (p.ereignis.length || S.woche - (p.evw ?? -9) < dichte8(S).luft || S.restW < 2) return;
  const x = [...p.warte].sort((a, b) => (WICHTIG[b.ev.art] || 0) - (WICHTIG[a.ev.art] || 0) || a.w - b.w)[0]; if (!x) return; p.warte = p.warte.filter(y => y !== x); p.evw = S.woche; gib(x.ev);
}
