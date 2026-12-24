// Politivo – das Kampagnen-Plakat. Der Ton bestimmt den Stil, der Kanal den Rahmen (Straße, Fernsehen, Handy, Plakatwand, Radio).
import { h, Fragment } from 'preact';
import { GROUPS, TOPICS } from './data.js';
import { KANAL } from './spass.js';
import { Ico, auf, cx } from './teile.jsx';

export const Sterne = ({ n, s = 22 }) => <span class="sterne" role="img" aria-label={`${n} von 5 Sternen`}>{[1, 2, 3, 4, 5].map(i => <i key={i} class={i <= n ? 'an' : ''} style={{ '--n': i }}><Ico n="stern" s={s} /></i>)}</span>;
export function Plakat({ p, K, klasse, klein }) {
  const ton = K.ton || 'leer', kanal = K.k || 'roh', text = K.text || 'Euer Spruch', gr = text.length > 30 ? 'l' : text.length > 18 ? 'm' : 's';
  const wort = ton === 'irre' ? text.split(' ').map((w, i) => <span key={i} style={{ '--r': [-7, 5, -3, 8, -5, 4][i % 6] + 'deg', '--hue': i * 67 + 'deg' }}>{w} </span>) : text;
  return <div class={cx('pk', 'k-' + kanal, klasse, klein && 'klein')}>
    <div class={cx('pkbild', 't-' + ton)} style={{ '--p': p.color, '--pt': auf(p.color) }}>
      {ton === 'herz' && <span class="deko">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--n': i }}><Ico n="herz" s={18} /></i>)}</span>}
      <b class={'pktext ' + gr}>{wort}</b>
      <span class={cx('pkmotiv', !K.t && 'leer')}><Ico n={K.t || 'kampagne'} w={1.7} /></span>
      <span class="pkpartei">{p.short}</span>
    </div>
    {kanal === 'netz' && <span class="herzen"><Ico n="herz" s={20} /><Ico n="chat" s={20} /><Ico n="teilen" s={20} /></span>}
    {kanal === 'tv' && <span class="live">LIVE</span>}
    {kanal === 'radio' && <span class="wellen">{Array.from({ length: 13 }, (_, i) => <i key={i} style={{ '--n': i }} />)}</span>}
  </div>;
}
export const kampZeile = K => `${GROUPS[K.g].kurz}, ${TOPICS[K.t].name}, ${KANAL[K.k]}`;
