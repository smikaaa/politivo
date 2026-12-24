// Politivo – kleine Helfer, die mehrere Seiten brauchen
import { h, Fragment } from 'preact';
import * as E from './engine.js';
import { TOPICS, GROUPS, LAWS } from './data.js';
import { LAENDER } from './karte.js';
import { Ico, PIcon, hell, cx, vz } from './teile.jsx';

export const ichBin = p => p.human && !p.bot;
export const naehe = d => Math.round(100 - d * 25);
export const verh = r => r > 35 ? 'sehr gut' : r > 12 ? 'gut' : r > -12 ? 'neutral' : r > -35 ? 'gereizt' : 'eisig';
export const P = (S, id) => E.party(S, id), wer = p => ichBin(p) ? p.player : p.short;
export const lawOf = b => b.typ === 'plan' ? { name: E.PLAENE[b.plan].name, desc: E.PLAENE[b.plan].kurz, eff: E.PLAENE[b.plan].eff } : LAWS[b.topic][b.lvl - 1];
export const wochen = n => n === 1 ? '1 Woche' : `${n} Wochen`;
export const zielText = (S, z) => ({ umfrage: () => `${z.n} % in der Umfrage`, gruppe: () => `Stärkste Kraft bei: ${GROUPS[z.g].name}`, laender: () => z.n === 1 ? 'Ein Land regieren' : `${z.n} Länder regieren`, land: () => `${LAENDER[z.l].name} gewinnen`, komp: () => `Beim Thema ${TOPICS[z.t].name} traut man euch am meisten zu`, vor: () => `Mehr Zustimmung als ${P(S, z.p)?.short}`, mitglieder: () => `${z.n}.000 Mitglieder` })[z.k]();
export const fuehrung = (S, l) => { const L = [...S.parties].sort((a, b) => S.states[l].sup[b.id] - S.states[l].sup[a.id]); return [L[0], S.states[l].sup[L[0].id] - S.states[l].sup[L[1].id], L]; };
export const Trend = ({ d, s = 17 }) => <span class={cx('trend', Math.abs(d) < .05 ? 'leise' : d > 0 ? 'gut' : 'schlecht')} style={{ fontSize: s + 'px' }}>{Math.abs(d) < .05 ? '±0' : vz(d, 1)}</span>;
export const Sterne = ({ n, von = 5, s = 18 }) => <span class="sterne" aria-label={`${n} von ${von} Sternen`}>{Array.from({ length: von }, (_, i) => <i key={i} class={i < n ? 'an' : ''}><Ico n="stern" s={s} /></i>)}</span>;
export const Stufen = ({ n, v }) => <span class="stufen" aria-label={`${v} von ${n}`}>{Array.from({ length: n }, (_, i) => <i key={i} class={cx(i < v && 'voll')} />)}</span>;
// Wie etwas ankam: grün Zustimmung, rot Ablehnung, dazwischen egal
export const Echo = ({ gut, mies }) => <div class="echo"><span class="echob"><i class="g" style={{ flex: Math.max(.5, gut) }} /><i class="m" style={{ flex: Math.max(.5, 100 - gut - mies) }} /><i class="r" style={{ flex: Math.max(.5, mies) }} /></span><span class="echol"><span class="gut"><Ico n="daumen" s={15} w={2.4} />{gut} %</span><span class="schlecht">{mies} %<Ico n="daumenab" s={15} w={2.4} /></span></span></div>;
export const Stimmen = ({ L }) => <div class="stimmenl">{L.map((s, i) => <figure key={i} class={s.gut ? 'plus' : 'minus'} style={{ '--n': i }}><blockquote>{s.text}</blockquote><figcaption>{s.name}, {s.al}, {s.um}<span>{LAENDER[s.l].name}</span></figcaption></figure>)}</div>;
export const VoteErg = ({ S, v }) => { const W = w => Object.keys(v.v).filter(i => v.v[i] === w).map(i => <PIcon key={i} p={P(S, i)} s={30} />); return <div class="karte verg"><b>{v.typ === 'mv' ? 'Misstrauensvotum' : lawOf(v).name}</b><span class={v.ok ? 'gut' : 'schlecht'}>{v.ok ? 'angenommen' : v.br != null && v.br < E.brNoetig(v) && v.sum.ja >= (v.typ === 'plan' ? E.noetig(v) : v.sum.nein + 1) ? 'Bundesrat stoppt' : 'abgelehnt'}</span><span class="stim"><i style={{ flex: v.sum.ja || .001, background: 'var(--gruen)' }} /><i style={{ flex: v.sum.enth || .001, background: 'var(--fuell)' }} /><i style={{ flex: v.sum.nein || .001, background: 'var(--rot)' }} /></span>{v.br != null && <span class="stim duenn"><i style={{ flex: v.br || .001, background: 'var(--gruen)' }} /><i style={{ flex: 69 - v.br || .001, background: 'var(--rot)' }} /></span>}<div class="lager"><span>{W('ja')}</span><span>{W('nein')}</span></div></div>; };
export function Verlauf({ S, ids }) { // Umfragekurve
  const H = S.history.slice(-60), n = H.length; if (n < 3) return null; const max = Math.max(10, ...H.flatMap(x => ids.map(i => x.p[i] || 0))) * 1.08, X = i => 320 * i / (n - 1), Y = v => 116 - 112 * v / max;
  return <svg class="verlauf" viewBox="0 -4 320 124" preserveAspectRatio="none" role="img" aria-label="Umfrageverlauf"><line x1="0" x2="320" y1={Y(5)} y2={Y(5)} class="huerde" />{ids.map((id, k) => <path key={id} pathLength="1" d={'M' + H.map((x, i) => `${X(i).toFixed(1)} ${Y(x.p[id] || 0).toFixed(1)}`).join('L')} stroke={hell(P(S, id).color)} class={cx('linie', k === ids.length - 1 && 'ich')} />)}</svg>;
}
