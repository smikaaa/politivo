// Politivo – kleine Helfer, die mehrere Seiten brauchen
import { h, Fragment } from 'preact';
import * as E from './engine.js';
import { TOPICS, GROUPS, LAWS } from './data.js';
import { LAENDER, LAND_KEYS as LK } from './karte.js';
import { PIcon, hell, cx } from './teile.jsx';

export const ichBin = p => p.human && !p.bot;
export const mon = S => E.monatName(S).split(' ')[0];
export const naehe = d => Math.round(100 - d * 25);
export const verh = r => r > 35 ? 'sehr gut' : r > 12 ? 'gut' : r > -12 ? 'neutral' : r > -35 ? 'angespannt' : 'eisig';
export const P = (S, id) => E.party(S, id), wer = p => ichBin(p) ? p.player : p.short;
export const lawOf = b => LAWS[b.topic][b.lvl - 1];
export const Stufen = ({ n, v, voll }) => <span class="stufen" aria-label={`${v} von ${n}`}>{Array.from({ length: n }, (_, i) => <i key={i} class={cx(i < v && 'voll', voll && i === v && 'neu')} />)}</span>;
export const missionText = (S, m) => ({ laender: `Regiere ${m.n} Länder`, land: `Regiere ${LAENDER[m.l]?.name}`, gruppe: `Platz 1 bei: ${GROUPS[m.g]?.name}`, akte: 'Zünde eine Akte', bueros: `${m.n} Büros bauen`, kaempfe: `${m.n} Länderkämpfe gewinnen`, vor: `Überhole ${P(S, m.p)?.short}`, umfrage: `${m.n} % in der Umfrage`, volltreffer: `${m.n} Volltreffer mit Kampagnen`, streiche: `${m.n} Streiche spielen`, challenges: `${m.n} Challenges gewinnen` })[m.k];
export const fuehrung = (S, l) => { const L = [...S.parties].sort((a, b) => S.states[l].sup[b.id] - S.states[l].sup[a.id]); return [L[0], S.states[l].sup[L[0].id] - S.states[l].sup[L[1].id], L]; };
export const landFarbe = S => l => { const [p, d] = fuehrung(S, l); return [hell(p.color), .42 + Math.min(.5, d / 16)]; };
export const DICO = ['shitstorm', 'daten', 'herz'];
export const VoteErg = ({ S, v }) => { const W = w => Object.keys(v.v).filter(i => v.v[i] === w).map(i => <PIcon key={i} p={P(S, i)} s={30} />); return <div class="karte verg"><b>{v.typ === 'mv' ? 'Misstrauensvotum' : lawOf(v).name}</b><span class={v.ok ? 'gut' : 'schlecht'}>{v.ok ? 'angenommen' : v.br != null && v.br < 35 && v.sum.ja > v.sum.nein ? 'Bundesrat stoppt' : 'abgelehnt'}</span><span class="stim"><i style={{ flex: v.sum.ja || .001, background: 'var(--gruen)' }} /><i style={{ flex: v.sum.enth || .001, background: 'var(--fuell)' }} /><i style={{ flex: v.sum.nein || .001, background: 'var(--rot)' }} /></span>{v.br != null && <span class="stim duenn"><i style={{ flex: v.br || .001, background: 'var(--gruen)' }} /><i style={{ flex: 69 - v.br || .001, background: 'var(--rot)' }} /></span>}<div class="lager"><span>{W('ja')}</span><span>{W('nein')}</span></div></div>; };
