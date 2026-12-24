// Politivo – die Erklär-Show mit Urni. In der Lobby sehen alle Handys dasselbe Bild, der Gastgeber blättert weiter und alle raten mit.
import { h, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { SHOW } from './spass.js';
import { LAENDER } from './karte.js';
import { Ico, Karte, Plenum, cx } from './teile.jsx';
import { Kopf } from './kopf.jsx';
import { Plakat, Sterne } from './plakat.jsx';
import { Urni, Sprich } from './helfer.jsx';
import { sfx } from './ton.js';

const F1 = { color: '#5e5ce6', short: 'Du' }, F2 = { color: '#ff9f0a', short: 'Ben' }, F3 = { color: '#30b0c7', short: 'Mia' };
function useTakt(n, ms) { const [i, s] = useState(0); useEffect(() => { const t = setInterval(() => s(x => (x + 1) % n), ms); return () => clearInterval(t); }, []); return i; }
const SZENE = {
  ziel: () => { const i = useTakt(4, 1300); return <div class="sz sz-ziel"><Plenum teile={[{ farbe: '#ff9f0a', sitze: 240 }, { farbe: '#30b0c7', sitze: 190 }, { farbe: '#5e5ce6', sitze: i > 1 ? 200 : 0 }]} /><div class="huerdez"><Kopf p={F1} s={54} /><span class="hb"><i style={{ width: [8, 22, 52, 78][i] + '%' }} /><u /></span><b>{[1, 3, 7, 12][i]} %</b></div></div>; },
  karte: () => { const i = useTakt(5, 1100), f = { he: '#5e5ce6', ni: '#ff9f0a', by: '#30b0c7', nw: i > 3 ? '#5e5ce6' : '#ff9f0a' }; return <div class="sz sz-karte"><Karte farbe={l => [f[l] || '#48484a', f[l] ? .85 : .6]} an={i > 1 ? 'nw' : null} zeichen={l => ({ teams: l === 'nw' ? (i > 0 ? 2 : 0) : l === 'he' ? 1 : 0, fremd: l === 'nw' && i > 1 ? ['#ff9f0a'] : [] })} />{i > 1 && <div class="duellz" key={i > 3 ? 'e' : 'k'}><Kopf p={F1} s={58} /><Ico n="kampf" s={26} /><Kopf p={F2} s={58} /></div>}</div>; },
  kampagne: () => { const i = useTakt(4, 1700), K = [{ k: 'strasse', ton: 'wut', t: 'wohnen', text: 'Jetzt reicht’s!' }, { k: 'tv', ton: 'klar', t: 'klima', text: 'Wir haben einen Plan.' }, { k: 'radio', ton: 'herz', t: 'sozial', text: 'Für Oma.' }, { k: 'netz', ton: 'irre', t: 'steuern', text: 'Freibier und Einhörner.' }][i]; return <div class="sz"><Plakat key={i} p={F1} K={K} klasse="zeig" /><Sterne n={[1, 3, 5, 2][i]} s={24} /></div>; },
  streich: () => { const i = useTakt(4, 1200); return <div class="sz sz-torte"><Kopf p={F1} s={96} />{i === 1 && <span class="fliegt"><Ico n="torte" s={44} /></span>}<Kopf p={F2} s={96} torte={i > 1} /></div>; },
  deal: () => { const i = useTakt(4, 1400); return <div class="sz sz-torte"><Kopf p={F1} s={96} /><span class={cx('dz', i === 0 ? 'offen' : i < 3 ? 'ja' : 'nein')} key={i > 2 ? 1 : 0}><Ico n={i === 0 ? 'reden' : i < 3 ? 'deal' : 'verrat'} s={36} /></span><Kopf p={F3} s={96} /></div>; },
  challenge: () => { const i = useTakt(4, 1200); return <div class="sz sz-ch">{['sturm', 'rede', 'regen', 'quiz'].map((k, j) => <span key={k} class={cx('chico', k, i === j && 'an')}><Ico n={'ch_' + k} s={34} /></span>)}</div>; },
  macht: () => { const i = useTakt(4, 1500); return <div class="sz sz-macht"><Plenum teile={[{ farbe: i > 2 ? '#5e5ce6' : '#ff9f0a', sitze: 230 }, { farbe: '#30b0c7', sitze: 110 }, { farbe: '#48484a', sitze: 290 }]} /><div class="thron"><span class="krone2" style={{ transform: `translateX(${i > 2 ? -62 : 62}px)` }}><Ico n="points" s={30} /></span><Kopf p={F1} s={72} /><Kopf p={F2} s={72} /></div></div>; },
};
function Tippen({ T, ich, send }) { // fünf Sekunden so schnell wie möglich tippen
  const [n, setN] = useState(0), [z, setZ] = useState(null), r = useRef(0), da = T.antw[ich] != null; r.current = n;
  useEffect(() => { if (z == null || da) return; if (z <= 0) { send({ x: 'a', a: r.current }); return; } const t = setTimeout(() => setZ(z - 1), 1000); return () => clearTimeout(t); }, [z]);
  return <button type="button" class="buzzer" disabled={da} onPointerDown={e => { e.preventDefault(); if (da || z === 0) return; if (z == null) setZ(5); sfx.punkt(n % 16); setN(n + 1); }} onClick={e => { if (!e.detail && !da) { if (z == null) setZ(5); setN(n + 1); } }}><b>{da ? T.antw[ich] : n}</b><small>{da ? 'Fertig' : z == null ? 'Tipp los!' : `Noch ${z}`}</small></button>;
}
export function Show({ T, ich, leute, leitet, send, aus }) { // leute: [{id, name}]
  const K = SHOW[T.n], allein = leute.length < 2, ein = T.antw[ich], fertig = leute.filter(p => T.antw[p.id] != null).length; const box = useRef(); useEffect(() => { box.current?.scrollTo(0, 0); }, [T.n]);
  useEffect(() => { if (T.st === 0) sfx.karte(); if (T.st === 1) sfx.tab(); if (T.st === 2 && K) (K.tippen ? ein === Math.max(...Object.values(T.antw)) : ein === K.r) ? sfx.klatschen() : sfx.buhkurz(); if (!K) sfx.tusch(); }, [T.n, T.st]);
  const weiter = leitet ? <button type="button" class="knopf" onClick={() => { sfx.tipp(); send({ x: 'weiter' }); }}>{!K ? 'Los geht’s' : T.st === 0 ? 'Alles klar' : T.st === 1 ? 'Auflösen' : 'Weiter'}</button> : <p class="mittig leise">Der Gastgeber blättert weiter.</p>;
  if (!K) { const R = [...leute].sort((a, b) => (T.punkte[b.id] || 0) - (T.punkte[a.id] || 0)), top = T.punkte[R[0]?.id] || 0; return <div class="voll show"><div class="vollin mittig"><Urni s={120} rede /><h1>{allein ? 'Du bist bereit!' : 'Ihr seid bereit!'}</h1>{allein ? <><Sprich text={`${top} von ${SHOW.length} richtig. ${top > 5 ? 'Das Kanzleramt zittert schon.' : 'Den Rest lernst du beim Spielen.'}`} /></> : <><p>Urnis Zeugnis</p><div class="karte liste zeugnis">{R.map((p, i) => <div class="zeile" key={p.id}><span class="platz">{i + 1}</span><span class="zt"><b>{p.name}{(T.punkte[p.id] || 0) === top && top > 0 && <Ico n="points" s={17} />}</b></span><span class="wertr">{T.punkte[p.id] || 0} richtig</span></div>)}</div></>}</div><div class="vollfuss">{weiter}</div></div>; }
  const Sz = SZENE[K.k];
  return <div class="voll show"><header class="leiste"><span class="fortz" aria-label={`Teil ${T.n + 1} von ${SHOW.length}`}>{SHOW.map((_, i) => <i key={i} class={cx(i < T.n && 'da', i === T.n && 'an')} />)}</span>{leitet && <button type="button" class="rund" aria-label="Erklärung beenden" onClick={aus}><Ico n="zu" s={17} w={2.6} /></button>}</header>
    <div class="vollin" ref={box}><h1>{K.t}</h1><div class="buehne"><Sz key={K.k} /></div>
      {T.st === 0 && <div class="urnisagt" key={K.k}><Urni s={64} rede /><Sprich text={K.text} /></div>}
      {T.st > 0 && <div class="fragebox" key={'f' + K.k}><h2>{K.f}</h2>{K.tippen ? T.st === 1 ? <Tippen T={T} ich={ich} send={send} /> : <div class="karte liste zeugnis">{leute.map(p => ({ p, n: T.antw[p.id] || 0 })).sort((a, b) => b.n - a.n).map(({ p, n }, i) => <div class="zeile" key={p.id}><span class="platz">{i + 1}</span><span class="zt"><b>{p.name}</b></span><span class="wertr">{n} Tipper</span></div>)}</div> : <div class="antworten">{K.o.map((o, i) => <button type="button" key={i} class={cx(T.st === 2 && (i === K.r ? 'richtig' : ein === i ? 'falsch' : 'blass'), ein === i && 'mein2')} disabled={ein != null || T.st === 2} onClick={() => { sfx.an(); send({ x: 'a', a: i }); }}><b>{o}</b>{T.st === 2 && <span>{leute.filter(p => T.antw[p.id] === i).map(p => <em key={p.id}>{allein ? 'Du' : p.name}</em>)}</span>}</button>)}</div>}
        {T.st === 2 && !K.tippen && <div class="urnisagt"><Urni s={54} rede /><Sprich text={K.w} /></div>}{T.st === 1 && !allein && ein != null && <p class="mittig leise">{fertig} von {leute.length} haben geantwortet</p>}</div>}
    </div><div class="vollfuss">{T.st === 1 && allein ? <button type="button" class="textknopf breit" onClick={() => send({ x: 'weiter' })}>Überspringen</button> : weiter}</div></div>;
}
