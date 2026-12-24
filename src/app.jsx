// Politivo – Start, Lobby, Wahlprogramm und Rahmen der App
import { h, render, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import * as E from './engine.js';
import { TOPICS, TOPIC_KEYS as TK, REAL, FIKTIV, EIGENE_FARBEN, TRAITS, LAENGEN, STUFEN } from './data.js';
import { Host, SAVE, laden, sichern } from './host.js';
import { GuestNet, neuerCode, normCode, native, kannWebRTC, BUILD } from './net.js';
import { Ico, PIcon, Chip, Haken, Zeile, Seg, Plenum, Blatt, Regler, komma, geld, auf, hell, cx, useUhr } from './teile.jsx';
import { Monat, Bericht, Wahlabend, Koalition, NeueRegierung, Ende, ichBin, mon } from './spiel.jsx';
import { Urni, TOUR, Tour, Hallo, Rat } from './helfer.jsx';

const GAST = 'politivo.gast', NAME = 'politivo.name', TOKEN = 'politivo.token', SEEN = 'politivo.gesehen', DRAFT = 'politivo.entwurf', HILFE = 'politivo.helfer', AUTO = 'politivo.auto';
let geraet = laden(TOKEN); if (!geraet) { geraet = E.uid() + E.uid() + E.uid(); sichern(TOKEN, geraet); }
const partei = c => c?.kind === 'real' ? REAL[c.key] : c?.kind === 'fiktiv' ? FIKTIV[c.key] : c;

function App() {
  const [ort, setOrt] = useState('start'), [V, setV] = useState(null), [ich, setIch] = useState(null), [, neu] = useState(0), [st, setSt] = useState(null), [fehler, setFehler] = useState(null);
  const [bis, setBis] = useState(0), [blatt, setBlatt] = useState(null), [tab, setTab] = useState('monat'), [seen, setSeen] = useState(() => laden(SEEN) || {}), [entwurf, setE] = useState(() => laden(DRAFT)), [wlan, setWlan] = useState(null), [hilfe, setH] = useState(() => laden(HILFE) || { an: null, ok: {} }), [rat, setRat] = useState(false), [upd, setUpd] = useState(0), [hinweis, setHinweis] = useState('');
  const ses = useRef({}), ref = useRef({}); ref.current = { V, ich, entwurf, bis, ort, blatt, auto: ses.current.auto };
  const setHilfe = x => { const n = { ...hilfe, ...x }; setH(n); sichern(HILFE, n); };
  const setEntwurf = x => { const y = x && { ...x, sid: V.id }; setE(y); sichern(DRAFT, y); };
  const stand = (S, pid, rest) => { setV(S); setIch(pid); setBis(rest ? Date.now() + rest : 0); setOrt('spiel'); };

  useEffect(() => { // App-Hülle: läuft diese Version? Gibt es eine neue?
    try { const N = native(), i = N?.bereit && JSON.parse(N.bereit()); if (i && !i.adresse && globalThis.POLITIVO_ADRESSE) N.updateAdresse(globalThis.POLITIVO_ADRESSE); } catch { /* ältere Hülle */ }
    globalThis.politivoUpdate = n => { const r = ref.current; if (n > 0) { if (r.ort === 'start' || r.auto) native().neuLaden(); else setUpd(n); } else { setHinweis(n === 0 ? 'Alles aktuell' : 'Kein Update gefunden'); setTimeout(() => setHinweis(''), 2200); } };
    const a = laden(AUTO); if (a) { sichern(AUTO, null); if (Date.now() - a.zeit < 60000) { setOrt('beitreten'); trete(a.ziel, a.name); } }
  }, []);
  useEffect(() => { // Seite kommt vom WLAN-Server eines Gastgebers?
    if (location.protocol === 'http:') fetch('/politivo.json').then(r => r.json()).then(j => j.politivo && setWlan({ ws: `ws://${location.host}/play`, code: j.code })).catch(() => {});
    globalThis.politivoZurueck = () => { const r = ref.current; if (document.querySelector('.blattbg')) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; } if (r.ort === 'spiel') { setBlatt('menue'); return true; } if (r.ort !== 'start') { setOrt('start'); return true; } return false; };
    const vv = globalThis.visualViewport, passt = () => { const app = document.querySelector('.app'); if (app && vv.scale === 1) { app.style.height = vv.height < innerHeight - 80 ? vv.height + 'px' : ''; scrollTo(0, 0); } }; vv?.addEventListener('resize', passt); // Tastatur auf dem iPhone
    let lock; const wach = async () => { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* nicht erlaubt */ } }; wach(); document.addEventListener('visibilitychange', wach);
    const t = setInterval(() => { const r = ref.current; if (!r.bis || Date.now() < r.bis || r.V?.phase !== 'monat') return; const me = E.party(r.V, r.ich); if (me && !me.ready) { setBis(0); ab({ t: 'plan', plan: { ...(r.entwurf?.sid === r.V.id && r.entwurf.round === r.V.round ? r.entwurf : { acts: [] }), round: r.V.round } }); } }, 400);
    return () => clearInterval(t);
  }, []);
  const ab = m => { const s = ses.current; if (s.host) s.host.handle('p1', m); else if (s.net) { if (!s.net.send(m)) setSt('wieder'); } };
  const ende = () => { ses.current.host?.close(); ses.current.net?.close(); ses.current = {}; };
  const raus = () => { ende(); setV(null); setBlatt(null); setSt(null); setTab('monat'); setOrt('start'); };
  const starteHost = (solo, alt) => {
    ende(); setTab('monat'); const S = alt?.S || Host.neu(laden('politivo.einst') || {}, laden(NAME), neuerCode(), solo); for (const p of S.players) p.on = p.id === 'p1';
    const host = ses.current.host = new Host({ S, tokens: alt?.tokens, solo, onState: stand, onStatus: () => neu(x => x + 1) }); host.commit();
  };
  const trete = (ziel, name) => {
    ende(); setFehler(null); setSt('verbinde'); setTab('monat');
    const net = ses.current.net = new GuestNet(ziel, {
      auf: () => net.send({ t: 'hallo', token: geraet, name, v: 2, b: BUILD, app: !!native()?.updateInstallieren }),
      status: (s, g) => { setSt(s); if (s === 'fehler') { setFehler(g === 'keine' ? 'Unter diesem Code ist gerade keine Lobby offen. Stimmt der Code, und hat der Gastgeber die App geöffnet?' : 'Keine Verbindung. Prüft das Internet oder spielt im selben WLAN über den QR-Code.'); net.close(); ses.current.net = null; } },
      msg: m => { if (m.t === 'wer') net.send({ t: 'hallo', token: geraet, name, v: 2, b: BUILD, app: !!native()?.updateInstallieren }); else if (m.t === 'paket') { ref.current.auto = true; ses.current.auto = true; sichern(AUTO, { ziel, name, zeit: Date.now() }); native().updateInstallieren(m.p); } else if (m.t === 'stand') { stand(m.S, m.ich, m.rest); sichern(GAST, m.S.phase === 'ende' ? null : { ziel, name, code: m.S.code, zeit: Date.now() }); } else if (m.t === 'nein') { net.close(); ses.current.net = null; sichern(GAST, null); setV(null); setSt(null); setFehler(m.text); setOrt('beitreten'); } },
    });
  };
  const gesehen = x => { const n = { ...(seen.sid === V.id ? seen : {}), sid: V.id, ...x }; setSeen(n); sichern(SEEN, n); };

  let inhalt, wo = null; // wo: welcher Teil der Einführung passt gerade
  if (ort === 'start') inhalt = <Start {...{ wlan, setOrt, starteHost, trete, setFehler, info: () => setBlatt('info') }} />;
  else if (ort === 'beitreten') inhalt = <Beitreten {...{ wlan, trete, st, fehler, zurueck: () => { ende(); setSt(null); setFehler(null); setOrt('start'); } }} />;
  else if (ort === 'eroeffnen') inhalt = <><Leiste titel="Lobby" zurueck={() => setOrt('start')} /><main class="inhalt"><Name knopf="Eröffnen" weiter={() => starteHost(false)} /></main></>;
  else if (V) {
    const sn = seen.sid === V.id ? seen : {}, solo = !!ses.current.host?.solo, host = !!ses.current.host, me = V.parties && E.party(V, ich), props = { S: V, ich, ab, solo, host };
    const kopf = t => <Kopf {...{ S: V, me, solo, bis, setBlatt, sn, titel: t, helfer: () => setRat(true) }} />;
    if (V.phase === 'lobby') { inhalt = <Lobby {...props} net={ses.current.host?.net} raus={raus} setBlatt={setBlatt} />; wo = solo ? ['lobby'] : ['einladen', 'lobby']; }
    else if (V.phase === 'programm') { inhalt = <Programm {...props} me={me} key={V.id} setBlatt={setBlatt} />; wo = me.ready ? null : ['programm']; }
    else if (V.repRound && (sn.bericht || 0) < V.repRound) { inhalt = <Bericht {...props} zu={() => { gesehen({ bericht: V.repRound }); setTab('monat'); }} />; wo = ['bericht']; }
    else if (V.election && (sn.wahl || 0) < V.election.nr) { inhalt = <Wahlabend {...props} key={'w' + V.election.nr} zu={() => gesehen({ wahl: V.election.nr })} />; wo = ['wahl']; }
    else if (V.phase === 'ende') inhalt = <Ende {...props} raus={raus} />;
    else if (V.phase === 'koalition') { inhalt = <>{kopf('Koalition')}<Koalition {...props} /></>; const o = V.koal.offer; wo = E.formateur(V) === ich && !o ? ['verhandeln'] : o?.partner.includes(ich) && !o.ans[ich] ? ['angebot'] : null; }
    else if (V.gov && (sn.gov || 0) < V.govNr) inhalt = <NeueRegierung {...props} zu={() => gesehen({ gov: V.govNr })} />;
    else {
      const T = { monat: mon(V), volk: 'Wähler', staat: 'Land', parteien: 'Parteien' };
      inhalt = <>{kopf(T[tab])}<Monat {...props} entwurf={entwurf?.sid === V.id ? entwurf : null} setEntwurf={setEntwurf} tab={tab} berichtAuf={() => gesehen({ bericht: 0 })} /><nav class="tabs">{[['monat', 'Monat'], ['volk', 'Wähler'], ['staat', 'Land'], ['parteien', 'Parteien']].map(([k, t]) => <button type="button" key={k} aria-current={tab === k ? 'page' : null} onClick={() => setTab(k)}><Ico n={k} s={24} w={tab === k ? 2.3 : 1.9} />{t}</button>)}</nav></>;
      wo = tab === 'monat' ? ['monat', V.gov?.kanzler === ich && 'kanzler', V.gov && !E.isGov(V, ich) && 'opposition', me.seats > 0 && V.bills.length > 0 && 'abstimmung'].filter(Boolean) : [tab];
    }
  }
  const zeig = hilfe.an && !blatt && !rat && wo?.find(k => !hilfe.ok[k]), wartet = useVerzug(zeig, wo?.[0] === 'wahl' ? 1500 : 350);
  return <div class="app">{inhalt}
    {V && ses.current.net && st === 'wieder' && <div class="band" role="status">Verbinde neu …</div>}
    {upd > 0 && <button type="button" class="band an" onClick={() => native().neuLaden()}>Update laden</button>}{hinweis && <div class="band" role="status">{hinweis}</div>}
    {blatt === 'chat' && V && <Chat S={V} ich={ich} ab={ab} zu={() => { gesehen({ chat: V.chat.at(-1)?.n || 0 }); setBlatt(null); }} />}
    {blatt === 'menue' && V && <Menue {...{ S: V, ich, host: !!ses.current.host, solo: !!ses.current.host?.solo, net: ses.current.host?.net, ab, raus, setBlatt, nochmal: () => { setHilfe({ an: true, ok: {} }); setBlatt(null); setTab('monat'); } }} />}
    {blatt === 'info' && <Info zu={() => setBlatt(null)} />}
    {ort === 'start' && hilfe.an == null && <Hallo ja={() => setHilfe({ an: true, ok: {} })} nein={() => setHilfe({ an: false })} />}
    {zeig && wartet === zeig && !document.querySelector('.blattbg') && <Tour key={zeig} schritte={TOUR[zeig]} fertig={() => setHilfe({ ok: { ...hilfe.ok, [zeig]: 1 } })} aus={() => setHilfe({ an: false })} />}
    {rat && V?.parties && <Rat text={E.rat(V, E.party(V, ich))} zu={() => setRat(false)} nochmal={() => { setRat(false); setHilfe({ an: true, ok: {} }); setTab('monat'); }} />}
  </div>;
}
function useVerzug(x, ms) { const [y, set] = useState(null); useEffect(() => { set(null); if (!x) return; const t = setTimeout(() => set(x), ms); return () => clearTimeout(t); }, [x]); return y; }

// ---------- Start ----------
function Start({ wlan, setOrt, starteHost, trete, setFehler, info }) {
  const alt = laden(SAVE), gast = laden(GAST), lob = kannWebRTC() || native() || wlan, altP = alt?.S.parties?.[0], gastOk = gast && Date.now() - gast.zeit < 12 * 36e5;
  const bunt = useRef(null); if (!bunt.current) { const F = Object.values(FIKTIV).map(p => p.color).sort(() => Math.random() - .5).slice(0, 7), n = [60, 110, 90, 130, 80, 95, 65]; bunt.current = F.map((farbe, i) => ({ farbe: hell(farbe), sitze: n[i] })); }
  const geh = o => () => { setFehler(null); setOrt(o); };
  return <div class="start"><div class="held"><Plenum teile={bunt.current} anim label="Voll besetzter Plenarsaal" /><h1>Politivo</h1></div>
    <div class="stapel">{alt && <button type="button" class="weiterk" onClick={() => starteHost(alt.solo, alt)}>{altP ? <PIcon p={altP} s={46} /> : <span class="ik"><Ico n="play" /></span>}<span class="zt"><b>Weiterspielen</b><span>{alt.solo ? altP ? (alt.S.round ? E.monatName(alt.S) : 'Wahlprogramm') : 'Neue Partie' : 'Lobby ' + alt.S.code}</span></span><span class="pfeil"><Ico n="weiter" s={18} /></span></button>}
      {gastOk && lob && <button type="button" class="weiterk" onClick={() => { setOrt('beitreten'); trete(gast.ziel, gast.name); }}><span class="ik"><Ico n="play" /></span><span class="zt"><b>Zurück in die Lobby</b><span>{gast.code}</span></span><span class="pfeil"><Ico n="weiter" s={18} /></span></button>}
      <button type="button" class={cx('knopf', wlan && 'grau')} onClick={() => starteHost(true)}>Allein spielen</button>
      {lob && (wlan ? <button type="button" class="knopf" onClick={geh('beitreten')}>Lobby beitreten</button> : <div class="paar"><button type="button" class="knopf grau" onClick={geh('eroeffnen')}>Lobby öffnen</button><button type="button" class="knopf grau" onClick={geh('beitreten')}>Beitreten</button></div>)}
      {!lob && <p class="leise mittig">Die Lobby für mehrere Handys gibt es in der App.</p>}<button type="button" class="textknopf version" onClick={info}>Version {BUILD}</button></div></div>;
}
const Leiste = ({ titel, zurueck, children }) => <header class="leiste">{zurueck && <button type="button" class="rund" aria-label="Zurück" onClick={zurueck}><Ico n="zurueck" s={20} w={2.4} /></button>}<h1>{titel}</h1>{children}</header>;

function Name({ knopf, weiter, code, setCode, zeigCode, warte }) {
  const [n, setN] = useState(laden(NAME) || ''); const ok = n.trim() && (!zeigCode || normCode(code).length === 5) && !warte;
  return <form class="formular" onSubmit={e => { e.preventDefault(); if (!ok) return; sichern(NAME, n.trim().slice(0, 16)); weiter(n.trim().slice(0, 16)); }}>{zeigCode && <input id="code" class="code" aria-label="Code" value={code} onInput={e => setCode(normCode(e.target.value))} autocomplete="off" autocapitalize="characters" spellcheck={false} maxLength="6" placeholder="Code" />}<input id="name" aria-label="Dein Name" value={n} onInput={e => setN(e.target.value)} maxLength="16" autocomplete="nickname" placeholder="Dein Name" /><button type="submit" class="knopf" disabled={!ok}>{warte ? 'Verbinde …' : knopf}</button></form>;
}
function Beitreten({ wlan, trete, st, fehler, zurueck }) {
  const [code, setCode] = useState('');
  return <><Leiste titel="Beitreten" zurueck={zurueck} /><main class="inhalt">{fehler && <p class="fehler" role="alert">{fehler}</p>}<Name zeigCode={!wlan} code={code} setCode={setCode} knopf="Beitreten" warte={st === 'verbinde'} weiter={n => trete(wlan ? { ws: wlan.ws } : { code: normCode(code) }, n)} /></main></>;
}

// ---------- Lobby (auch Vorbereitung im Einzelspieler) ----------
function Lobby({ S, ich, ab, solo, host, net, raus, setBlatt }) {
  const me = S.players.find(p => p.id === ich), c = me?.choice, set = S.settings, [art, setArt] = useState(c?.kind || (set.pool === 'fiktiv' ? 'fiktiv' : 'real')), [eig, setEig] = useState(c?.kind === 'eigen' ? c : { name: '', short: '', color: EIGENE_FARBEN[6] }), [opt, setOpt] = useState(false);
  const einst = x => { sichern('politivo.einst', { ...set, ...x }); ab({ t: 'einst', s: { ...set, ...x } }); }, weg = k => S.players.find(p => p.id !== ich && p.choice?.kind === art && p.choice.key === k);
  const fehlt = S.players.filter(p => !p.choice || (p.id !== 'p1' && !p.ready)), src = art === 'real' ? REAL : FIKTIV, meine = partei(c);
  const eigen = x => { const n = { ...eig, ...x }; setEig(n); if (n.name.trim() && n.short.trim()) ab({ t: 'wahl', choice: { kind: 'eigen', ...n } }); };
  return <><Leiste titel={solo ? 'Deine Partei' : 'Lobby'} zurueck={raus}>{!solo && <button type="button" class="rund" aria-label="Chat" onClick={() => setBlatt('chat')}><Ico n="chat" /></button>}</Leiste><main class="inhalt">
    {!solo && <Einladung S={S} host={host} net={net} />}
    {!solo && <section class="karte liste leute">{S.players.map(p => { const x = partei(p.choice); return <Zeile key={p.id} klasse={!p.on && 'weg'} links={x ? <PIcon p={x} s={40} /> : <span class="ik"><Ico n="hilfe" /></span>} titel={p.name} text={!p.on ? 'offline' : x ? null : 'wählt noch'} rechts={<>{(p.ready || p.host) && <span class={p.ready ? 'gut' : 'leise'}><Ico n={p.host ? 'staat' : 'ok'} /></span>}{host && p.id !== 'p1' && <button type="button" class="rund" aria-label={`${p.name} entfernen`} onClick={() => ab({ t: 'raus', id: p.id })}><Ico n="zu" s={15} w={2.6} /></button>}</>} />; })}</section>}
    <Seg label="Art der Partei" wert={art} set={setArt} opts={[['real', 'Echt'], ['fiktiv', 'Fiktiv'], ['eigen', 'Eigene']]} />
    {art === 'eigen' ? <section class="karte eigene"><PIcon p={{ short: eig.short || '?', color: eig.color }} s={84} /><input id="pname" aria-label="Name der Partei" value={eig.name} maxLength="32" placeholder="Name der Partei" onInput={e => eigen({ name: e.target.value })} /><input id="pkurz" aria-label="Kürzel" value={eig.short} maxLength="8" placeholder="Kürzel" onInput={e => eigen({ short: e.target.value })} /><div class="farben" role="group" aria-label="Farbe">{EIGENE_FARBEN.map(f => <button type="button" key={f} aria-label={'Farbe ' + f} aria-pressed={eig.color === f} style={{ background: f, color: auf(f) }} onClick={() => eigen({ color: f })}>{eig.color === f && <Ico n="ok" w={3} />}</button>)}</div></section>
      : <section class="pgitter">{Object.entries(src).map(([k, p]) => { const w = weg(k), an = c?.kind === art && c.key === k; return <button type="button" key={k} class={cx('ptaste', an && 'an')} disabled={!!w} aria-pressed={an} aria-label={p.name} onClick={() => ab({ t: 'wahl', choice: { kind: art, key: k } })}><PIcon p={p} s={68} />{(w || art === 'fiktiv') && <small>{w ? w.name : p.name}</small>}</button>; })}</section>}
    <section class="karte liste"><Zeile klasse="optz" pfeil={host} onClick={host ? () => setOpt(true) : null} links={<span class="ik"><Ico n="optionen" /></span>} titel={host ? 'Optionen' : 'Spiel'} rechts={<span class="wertr">{STUFEN[set.stufe].name}</span>} /></section>
    {opt && <Blatt titel="Optionen" zu={() => setOpt(false)}><div class="einst"><h3>Länge</h3><Seg label="Länge" wert={set.laenge} set={v => einst({ laenge: v })} opts={Object.entries(LAENGEN).map(([k, l]) => [k, l.name])} /><h3>Schwierigkeit</h3><Seg label="Schwierigkeit" wert={set.stufe} set={v => einst({ stufe: v })} opts={Object.entries(STUFEN).map(([k, l]) => [k, l.name])} /><h3>Gegner</h3><Seg label="Gegner" wert={set.pool} set={v => einst({ pool: v })} opts={[['real', 'Echt'], ['fiktiv', 'Fiktiv'], ['mix', 'Mix']]} />
      <h3>Start</h3><Seg label="Start" wert={set.start} set={v => einst({ start: v })} opts={[['klein', 'Kleinpartei'], ['gleich', 'Alle gleich']]} /><h3>Parteien</h3><Seg label="Parteien" wert={set.zahl} set={v => einst({ zahl: v })} opts={[5, 6, 7, 8, 9].map(n => [n, String(n)])} />{!solo && <><h3>Zeit pro Monat</h3><Seg label="Zeit pro Monat" wert={set.timer} set={v => einst({ timer: v })} opts={[[0, 'Ohne'], [60, '1 min'], [120, '2 min'], [180, '3 min']]} /></>}</div></Blatt>}
  </main><div class="cta">{host ? <button type="button" class="knopf" disabled={fehlt.length > 0} onClick={() => ab({ t: 'start' })}>{!c ? 'Partei wählen' : fehlt.length ? `Warten auf ${fehlt.map(p => p.name).join(', ')}` : solo ? `Weiter mit ${meine.short}` : 'Starten'}</button> : <button type="button" class={cx('knopf', me?.ready && 'grau')} disabled={!c} onClick={() => ab({ t: 'bereit', on: !me.ready })}>{!c ? 'Partei wählen' : me.ready ? 'Warten auf den Start …' : 'Bereit'}</button>}</div></>;
}
function Einladung({ S, host, net }) {
  const [kop, setKop] = useState(false), lan = net?.lan, text = `Spiel mit mir Politivo! Code: ${S.code}`;
  const teilen = async () => { try { if (native()?.share) return native().share(text); if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); setKop(true); setTimeout(() => setKop(false), 1800); } catch { setKop(false); } };
  const qr = lan && (() => { const q = qrcode(0, 'M'); q.addData(lan.url); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return <svg class="qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={'QR-Code für ' + lan.url} shape-rendering="crispEdges"><rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" /><path d={d} fill="#000" /></svg>; })();
  return <section class="karte einladung"><div class="codezeile"><strong>{S.code}</strong><button type="button" class="rund gross" aria-label="Code teilen" onClick={teilen}><Ico n={kop ? 'ok' : 'teilen'} /></button></div>{host && net?.online !== 'an' && <p class="leise">{net?.online === 'aus' ? 'Online nicht möglich' : net?.online === 'weg' ? 'Kein Internet, neuer Versuch …' : 'Geht online …'}</p>}{lan && <div class="wlan">{qr}<p>Gleiches WLAN? Scannen und losspielen, ohne App.<br /><span class="leise">{lan.url.replace('http://', '')}</span></p></div>}</section>;
}

// ---------- Wahlprogramm ----------
function Programm({ S, me, ab, solo, setBlatt }) {
  const [pos, setPos] = useState(me.pos), [focus, setF] = useState(me.focus), [trait, setT] = useState('basis');
  const chat = !solo && <button type="button" class="rund" aria-label="Chat" onClick={() => setBlatt('chat')}><Ico n="chat" /></button>;
  if (me.ready) return <><Leiste titel="Programm">{chat}</Leiste><main class="inhalt"><section class="karte leerzustand"><PIcon p={me} s={72} /><p>Warten auf {S.parties.filter(p => ichBin(p) && !p.ready).map(p => p.player).join(', ')}</p></section></main></>;
  return <><Leiste titel="Programm">{chat}<PIcon p={me} s={40} /></Leiste><main class="inhalt"><section class="karte themen">{TK.map(t => { const an = focus.includes(t); return <div key={t} class="themaz"><div class="tk"><Ico n={t} /><b>{TOPICS[t].name}</b><button type="button" class={cx('stern', an && 'an')} aria-pressed={an} aria-label={`${TOPICS[t].name} als Schwerpunkt`} onClick={() => setF(an ? focus.filter(x => x !== t) : [...focus, t].slice(-3))}><Ico n="stern" s={22} /></button></div><Regler wert={pos[t]} set={v => setPos({ ...pos, [t]: v })} label={TOPICS[t].name} /><p>{TOPICS[t].scale[pos[t] - 1]}</p></div>; })}</section>
    <section class="staerken"><h2>Eure Stärke</h2><div class="karte liste">{Object.entries(TRAITS).map(([k, x]) => <Zeile key={k} wahl an={trait === k} onClick={() => setT(k)} links={<span class="ik"><Ico n={k} /></span>} titel={x.name} text={x.desc} />)}</div></section></main>
    <div class="cta"><button type="button" class="knopf" disabled={focus.length < 3} onClick={() => ab({ t: 'programm', pos, focus, trait })}>{focus.length < 3 ? `Noch ${3 - focus.length} ${focus.length === 2 ? 'Stern' : 'Sterne'}` : 'Los geht’s'}</button></div></>;
}

// ---------- Rahmen im Spiel ----------
function Kopf({ S, me, solo, bis, setBlatt, sn, titel, helfer }) {
  useUhr(1000); const rest = bis && S.phase === 'monat' ? Math.max(0, Math.ceil((bis - Date.now()) / 1000)) : null, neu = (S.chat.at(-1)?.n || 0) > (sn.chat || 0) && S.chat.at(-1)?.von !== me.id;
  return <header class="leiste spielkopf"><div class="kt"><h1>{titel}</h1><span>{rest != null ? <b class={cx('zeit', rest < 15 && 'schlecht')}>{Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}</b> : S.phase === 'koalition' ? 'Nach der Wahl' : S.restMonate === 1 ? 'Wahl am Monatsende' : `${S.neuwahl ? 'Neuwahl' : 'Wahl'} in ${S.restMonate} Monaten`}</span></div><span class="pille kasse">{geld(me.money)}</span>{!solo && <button type="button" class="rund" aria-label={neu ? 'Chat, neue Nachricht' : 'Chat'} onClick={() => setBlatt('chat')}><Ico n="chat" />{neu && <i class="punkt" />}</button>}<button type="button" class="urnik" aria-label="Tipp von Urni" onClick={helfer}><Urni s={38} /></button><button type="button" class="rund" aria-label="Menü" onClick={() => setBlatt('menue')}><Ico n="mehr" /></button></header>;
}
function Menue({ S, host, solo, net, ab, raus, setBlatt, nochmal }) {
  return <Blatt titel="Menü" zu={() => setBlatt(null)}>{!solo && <><div class="codezeile"><strong>{S.code}</strong></div>{net?.lan && <p class="leise mittig">{net.lan.url.replace('http://', '')}</p>}<div class="karte liste leute">{S.players.map(p => { const x = S.parties && E.party(S, p.id); return <Zeile key={p.id} klasse={!p.on && 'weg'} links={x && <PIcon p={x} s={40} />} titel={p.name} text={x?.bot ? 'KI spielt' : p.on ? null : 'offline'} rechts={host && x && p.id !== 'p1' && S.phase !== 'ende' && <button type="button" class={cx('rund', x.bot && 'an')} aria-pressed={x.bot} aria-label={x.bot ? `${p.name} spielt wieder selbst` : `KI übernimmt für ${p.name}`} onClick={() => ab({ t: 'ki', id: p.id, on: !x.bot })}><Ico n="bot" /></button>} />; })}</div></>}
    <div class="karte liste"><Zeile pfeil onClick={nochmal} links={<Urni s={34} />} titel="Einführung wiederholen" /><Zeile pfeil onClick={() => setBlatt('info')} links={<span class="ik"><Ico n="hilfe" /></span>} titel="Über das Spiel" /></div><button type="button" class="knopf grau" onClick={raus}>Zum Startbildschirm</button><p class="leise mittig">Der Spielstand bleibt gespeichert.</p></Blatt>;
}
function Info({ zu }) {
  const N = native(), [a, setA] = useState(() => { try { return JSON.parse(N.bereit()).adresse; } catch { return ''; } }), [zeig, setZeig] = useState(false);
  return <Blatt titel="Politivo" zu={zu}>{N?.updateSuchen && <div class="karte liste"><Zeile pfeil onClick={() => a ? N.updateSuchen() : setZeig(true)} links={<span class="ik"><Ico n="update" /></span>} titel="Nach Update suchen" rechts={<span class="wertr">Version {BUILD}</span>} />{(zeig || !a) && <label class="zeile"><span class="ik"><Ico n="link" /></span><span class="zt"><b>Update-Adresse</b></span><input id="adr" class="kurzfeld" type="url" value={a} placeholder="https://" onInput={e => setA(e.target.value)} onBlur={() => N.updateAdresse(a)} /></label>}<label class="zeile"><span class="ik"><Ico n="datei" /></span><span class="zt"><b>Update aus Datei</b></span><span class="pfeil"><Ico n="weiter" s={18} /></span><input type="file" class="unsichtbar" onChange={e => e.target.files[0]?.text().then(t => N.updateInstallieren(t))} /></label></div>}
    <p>Echte Parteien sind stark vereinfacht, Grundlage sind die Wahlprogramme zur Bundestagswahl 2025. Stärke, Ereignisse und Affären werden ausgelost und treffen alle nach denselben Regeln.</p><p>Was ein Gesetz bewirkt, ist eine Spielregel und keine Vorhersage. Politivo gehört zu keiner Partei.</p></Blatt>;
}
function Chat({ S, ich, ab, zu }) {
  const [t, setT] = useState(''), end = useRef(); useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [S.chat.length]);
  return <Blatt titel="Chat" zu={zu} unten={<form class="chatform" onSubmit={e => { e.preventDefault(); if (t.trim()) { ab({ t: 'chat', text: t }); setT(''); } }}><input id="chat" aria-label="Nachricht" value={t} maxLength="240" onInput={e => setT(e.target.value)} placeholder="Nachricht" autocomplete="off" /><button type="submit" class="rund gross an" aria-label="Senden"><Ico n="weiter" w={2.6} /></button></form>}><ul class="chat">{S.chat.map(m => <li key={m.n} class={m.von === ich ? 'ich' : ''}>{m.von !== ich && <small>{m.name}</small>}<p>{m.text}</p></li>)}</ul><div ref={end} /></Blatt>;
}

render(<App />, document.getElementById('app'));
