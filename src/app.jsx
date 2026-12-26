// Politivo – Start, Lobby, Wahlprogramm und Rahmen der App
import { h, render, Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import * as E from './engine.js';
import { fensterStart, setGroesse, groesse, STUFEN_G } from './fenster.js';
import { TOPICS, TOPIC_KEYS as TK, REAL, EIGENE_FARBEN, LAENGEN, STUFEN, PROFIL, SZENEN } from './data.js';
import { LAENDER } from './karte.js';
import { start as tonStart, setStimmung, setTon, ton, sfx } from './ton.js';
import { Host, SAVE, EMOS, laden, sichern } from './host.js';
import { GuestNet, neuerCode, normCode, native, kannWebRTC, BUILD } from './net.js';
import { komma, Ico, PIcon, Zeile, Seg, Plenum, Blatt, Regler, Karte, auf as aufF, hell, cx, useBreit } from './teile.jsx';
import { Duell, Wahlabend, Koalition, NeueRegierung, Ende } from './abend.jsx';
import { Zentrale } from './zentrale.jsx';
import { Handbuch } from './handbuch.jsx';
import { Rundgang } from './rundgang.jsx';
import { Bild, Bilder } from './blaetter.jsx';
import { ichBin, P, wer } from './gemeinsam.jsx';
import { Urni, TOUR, Tour, Hallo } from './helfer.jsx';
import { Werkstatt, offen as werkOffen } from './werkstatt.jsx';

const GAST = 'politivo.gast', NAME = 'politivo.name', TOKEN = 'politivo.token', SEEN = 'politivo.gesehen', HILFE = 'politivo.helfer', AUTO = 'politivo.auto', VER = 9;
let geraet = laden(TOKEN); if (!geraet) { geraet = E.uid() + E.uid() + E.uid(); sichern(TOKEN, geraet); }
if (laden('politivo.neues') !== VER && !(laden(HILFE)?.v < VER)) sichern('politivo.neues', VER); // „Neu in dieser Version“ sehen nur Leute, die schon vorher gespielt haben
const partei = c => c?.kind === 'real' ? { ...REAL[c.key], key: c.key } : c, ECHTE = Object.entries(REAL).map(([key, p]) => ({ ...p, key }));
const EIGENE = 'politivo.partei', spielstand = () => { const x = laden(SAVE); try { return x?.S && E.migriere(x.S) ? x : null; } catch { return null; } }; // Partien aus der Version davor laufen weiter

function App() {
  const [ort, setOrt] = useState('start'), [V, setV] = useState(null), [ich, setIch] = useState(null), [uhr, setUhr] = useState(null), [, neu] = useState(0), [st, setSt] = useState(null), [fehler, setFehler] = useState(null);
  const breit = useBreit(), [blatt, setBlatt] = useState(null), [auf, setAuf] = useState([]), [seen, setSeen] = useState(() => laden(SEEN) || {}), [wlan, setWlan] = useState(null), [hilfe, setH] = useState(() => { const h = laden(HILFE); return h?.v >= 5 ? h : { an: true, ok: {}, v: VER, neu: 1 }; }), [upd, setUpd] = useState(0), [hinweis, setHinweis] = useState(''), [rund, setRund] = useState(null), [emos, setEmos] = useState([]);
  const ses = useRef({}), frag = useRef(new Map()), ref = useRef({}); ref.current = { V, ich, ort, blatt, auf, rund, auto: ses.current.auto };
  const setHilfe = x => { const n = { ...hilfe, ...x }; setH(n); sichern(HILFE, n); };
  const stand = (S, pid, u) => { setV(S); setIch(pid); setUhr({ ...u, am: performance.now() }); setOrt('spiel'); };

  useEffect(() => { // App-Hülle: läuft diese Version? Gibt es eine neue?
    try { const N = native(), i = N?.bereit && JSON.parse(N.bereit()); if (i && !i.adresse && globalThis.POLITIVO_ADRESSE) N.updateAdresse(globalThis.POLITIVO_ADRESSE); } catch { /* ältere Hülle */ }
    globalThis.politivoUpdate = n => { const r = ref.current; if (n > 0) { if (r.ort === 'start' || r.auto) native().neuLaden(); else setUpd(n); } else { setHinweis(n === 0 ? 'Alles aktuell' : 'Kein Update gefunden'); setTimeout(() => setHinweis(''), 2200); } };
    const a = laden(AUTO); if (a) { sichern(AUTO, null); if (Date.now() - a.zeit < 60000) { setOrt('beitreten'); trete(a.ziel, a.name); } }
  }, []);
  useEffect(() => { // Seite kommt vom WLAN-Server eines Gastgebers?
    if (location.protocol === 'http:') fetch('/politivo.json').then(r => r.json()).then(j => j.politivo && setWlan({ ws: `ws://${location.host}/play`, code: j.code })).catch(() => {});
    globalThis.politivoZurueck = () => { const r = ref.current; if (r.rund != null) { setRund(null); return true; } if (document.querySelector('.blattbg')) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; } if (r.ort === 'spiel') { setBlatt('menue'); return true; } if (r.ort !== 'start') { setOrt('start'); return true; } return false; };
    const vv = globalThis.visualViewport, passt = () => { const app = document.querySelector('.app'); if (app && vv.scale === 1) { app.style.height = vv.height < innerHeight - 80 ? vv.height + 'px' : ''; scrollTo(0, 0); } }; vv?.addEventListener('resize', passt); // Tastatur auf dem iPhone
    let lock; const wach = async () => { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* nicht erlaubt */ } }; wach(); document.addEventListener('visibilitychange', wach);
    const weg = () => { const h = ses.current.host; if (h?.solo && document.visibilityState === 'hidden' && h.S.phase === 'lauf' && !h.S.pause) h.handle('p1', { t: 'pause', on: true }); }; document.addEventListener('visibilitychange', weg); // App im Hintergrund: allein bleibt die Zeit stehen
    let en = 0; const emo = e => { const x = { ...e.detail, i: ++en, x: 12 + Math.random() * 70 }; setEmos(L => [...L.slice(-14), x]); sfx.emo(x.e); setTimeout(() => setEmos(L => L.filter(y => y !== x)), 2600); }; addEventListener('politivo-emo', emo);
    addEventListener('politivo-bild', () => neu(x => x + 1)); const los = () => tonStart(); addEventListener('pointerdown', los); addEventListener('keydown', los);
  }, []);
  const ab = m => { const s = ses.current; if (s.host) s.host.handle('p1', m); else if (s.net) { if (!s.net.send(m)) setSt('wieder'); } };
  const probe = (k, x) => { const s = ses.current; if (s.host) return Promise.resolve(s.host.probe('p1', k, x)); if (!s.net) return Promise.resolve(null); const nr = E.uid(); return new Promise(ok => { frag.current.set(nr, ok); if (!s.net.send({ t: 'probe', nr, k, x })) ok(null); setTimeout(() => { if (frag.current.delete(nr)) ok(null); }, 4000); }); };
  const ende = () => { ses.current.host?.close(); ses.current.net?.close(); ses.current = {}; };
  const raus = () => { ende(); setV(null); setBlatt(null); setAuf([]); setSt(null); setOrt('start'); };
  const starteHost = (solo, alt) => {
    ende(); setAuf([]); const S = alt?.S || Host.neu(laden('politivo.einst') || {}, laden(NAME), neuerCode(), solo); for (const p of S.players) p.on = p.id === 'p1';
    const host = ses.current.host = new Host({ S, tokens: alt?.tokens, solo, onState: stand, onStatus: () => neu(x => x + 1) }); if (!solo && !alt) S.settings.szenario = null; host.commit();
  };
  const trete = (ziel, name) => {
    ende(); setFehler(null); setSt('verbinde'); setAuf([]); const hallo = () => ({ t: 'hallo', token: geraet, name, v: VER, b: BUILD, app: !!native()?.updateInstallieren });
    const net = ses.current.net = new GuestNet(ziel, {
      auf: () => net.send(hallo()),
      status: (s, g) => { setSt(s); if (s === 'fehler') { setFehler(g === 'keine' ? 'Unter diesem Code ist gerade keine Lobby offen. Stimmt der Code, und hat der Gastgeber die App geöffnet?' : 'Keine Verbindung. Prüft das Internet oder spielt im selben WLAN über den QR-Code.'); net.close(); ses.current.net = null; } },
      msg: m => { if (m.t === 'emo') dispatchEvent(new CustomEvent('politivo-emo', { detail: m })); else if (m.t === 'probe') { frag.current.get(m.nr)?.(m.r); frag.current.delete(m.nr); } else if (m.t === 'wer') net.send(hallo()); else if (m.t === 'paket') { ref.current.auto = true; ses.current.auto = true; sichern(AUTO, { ziel, name, zeit: Date.now() }); native().updateInstallieren(m.p); } else if (m.t === 'stand') { stand(m.S, m.ich, m.uhr); sichern(GAST, m.S.phase === 'ende' ? null : { ziel, name, code: m.S.code, zeit: Date.now() }); } else if (m.t === 'nein') { net.close(); ses.current.net = null; sichern(GAST, null); setV(null); setSt(null); setFehler(m.text); setOrt('beitreten'); } },
    });
  };
  const gesehen = x => { const n = { ...(seen.sid === V.id ? seen : {}), sid: V.id, ...x }; setSeen(n); sichern(SEEN, n); };

  const solo = !!ses.current.host?.solo, host = !!ses.current.host, sn = V && seen.sid === V.id ? seen : {}, me = V?.parties && E.party(V, ich);
  let inhalt, wo = null, zentral = false; // wo: welcher Hinweis passt gerade
  if (ort === 'start') inhalt = <Start {...{ wlan, setOrt, starteHost, trete, setFehler, lernen: () => setRund(0), info: () => setBlatt('info') }} />;
  else if (ort === 'allein') inhalt = <Allein zurueck={() => setOrt('start')} los={z => { sichern('politivo.einst', { ...(laden('politivo.einst') || {}), szenario: z, ...(z ? { laenge: 'kurz' } : {}) }); starteHost(true); }} />;
  else if (ort === 'beitreten') inhalt = <Beitreten {...{ wlan, trete, st, fehler, zurueck: () => { ende(); setSt(null); setFehler(null); setOrt('start'); } }} />;
  else if (ort === 'eroeffnen') inhalt = <><Leiste titel="Lobby" zurueck={() => setOrt('start')} /><main class="inhalt"><Name knopf="Eröffnen" weiter={() => starteHost(false)} /></main></>;
  else if (V) {
    const props = { S: V, ich, ab, solo, host }, chatNeu = (V.chat.at(-1)?.n || 0) > (sn.chat || 0) && V.chat.at(-1)?.von !== ich;
    const kopf = mitte => <header class="leiste spielkopf">{mitte}{!solo && <button type="button" class="rund" aria-label={chatNeu ? 'Chat, neue Nachricht' : 'Chat'} onClick={() => setBlatt('chat')}><Ico n="chat" />{chatNeu && <i class="punkt" />}</button>}{V.phase === 'lauf' && <button type="button" class="urnik" aria-label="Rat von Urni" onClick={() => { sfx.tab(); setAuf([{ k: 'rat' }]); }}><Urni s={38} /></button>}<button type="button" class="rund" aria-label="Menü" onClick={() => setBlatt('menue')}><Ico n="mehr" /></button></header>;
    if (V.phase === 'lobby') { inhalt = <Lobby {...props} net={ses.current.host?.net} raus={raus} setBlatt={setBlatt} />; wo = V.tut ? null : solo ? ['lobby'] : host ? ['einladen', 'lobby'] : ['lobby']; }
    else if (V.phase === 'programm') inhalt = <Programm {...props} me={me} key={V.id} setBlatt={setBlatt} />;
    else if (V.phase === 'duell') inhalt = <Duell {...props} />;
    else if (V.election && (sn.wahl || 0) < V.election.nr) inhalt = <Wahlabend {...props} key={'w' + V.election.nr} zu={() => gesehen({ wahl: V.election.nr })} />;
    else if (V.phase === 'ende') inhalt = <Ende {...props} raus={raus} />;
    else if (V.phase === 'koalition') { inhalt = <>{kopf(<div class="kt"><h1>Koalition</h1><span>Nach der Wahl</span></div>)}<Koalition {...props} /></>; const o = V.koal.offer; wo = E.formateur(V) === ich && !o ? ['verhandeln'] : o?.partner.includes(ich) && !o.ans[ich] ? ['angebot'] : null; }
    else if (V.gov && V.wahlNr > 0 && (sn.gov || 0) < V.govNr) inhalt = <NeueRegierung {...props} zu={() => gesehen({ gov: V.govNr })} />;
    else { zentral = true; inhalt = <Zentrale {...props} uhr={{ ...uhr, war: Math.min(uhr.tempo, uhr.war + (uhr.an ? performance.now() - uhr.am : 0)) }} {...{ probe, auf, setAuf, kopf, sn, gesehen }} erster={!V.woche && !me.proj.length} />; if (V.wahlNr > 0) wo = [V.gov?.kanzler === ich && 'kanzler', V.gov && !E.isGov(V, ich) && me.seats > 0 && 'opposition'].filter(Boolean); }
  }
  // Allein: Die Zeit steht, solange man etwas liest oder entscheidet
  useEffect(() => { ses.current.host?.solo && ses.current.host.setHalt(!zentral || auf.length > 0 || !!blatt || rund != null); }, [zentral, auf.length, blatt, rund, V?.id]);
  useEffect(() => { if (V?.phase !== 'lauf' && auf.length) setAuf([]); }, [V?.phase]);
  useEffect(() => { setStimmung(!V || ort !== 'spiel' || V.phase === 'lobby' || V.phase === 'programm' ? 'start' : V.phase === 'ende' ? 'sieg' : V.election && (sn.wahl || 0) < V.election.nr ? 'wahl' : V.phase === 'lauf' && V.restW <= 6 || V.phase === 'duell' ? 'heiss' : 'spiel'); });
  const lobbyTut = V?.phase === 'lobby' && V.tut, zeig = !blatt && !auf.length && rund == null && !lobbyTut && (hilfe.an ? wo?.find(k => !hilfe.ok[k]) : null), wartet = useVerzug(zeig, 500), hallo = !!hilfe.neu && ort === 'spiel' && solo && zentral && !blatt && rund == null;
  const neues = ort === 'start' && laden('politivo.neues') !== VER;
  const rundEnde = ok => { setRund(null); if (hilfe.neu) setHilfe({ neu: 0 }); if (ok) sfx.tusch(); };
  return <div class={cx('app', zentral && breit && 'breit')}>{inhalt}
    {rund != null && <Rundgang i={rund} setI={setRund} ende={rundEnde} />}{lobbyTut && <Rundgang i={V.tut.i} setI={i => ab({ t: 'rundgang', i })} leitet={host} lobby ende={() => { ab({ t: 'rundgang', i: null }); if (hilfe.neu) setHilfe({ neu: 0 }); }} />}
    {emos.length > 0 && <div class="emoregen" aria-hidden="true">{emos.map(e => <span key={e.i} style={{ left: e.x + '%' }}><Ico n={'e_' + e.e} s={34} />{V?.parties && E.party(V, e.von) && <small>{wer(E.party(V, e.von))}</small>}</span>)}</div>}
    {V && ses.current.net && st === 'wieder' && <div class="band" role="status">Verbinde neu …</div>}
    {upd > 0 && <button type="button" class="band an" onClick={() => native().neuLaden()}>Update laden</button>}{hinweis && <div class="band" role="status">{hinweis}</div>}
    {blatt === 'chat' && V && <Chat S={V} ich={ich} ab={ab} zu={() => { gesehen({ chat: V.chat.at(-1)?.n || 0 }); setBlatt(null); }} />}
    {blatt === 'werkstatt' && <Werkstatt {...{ S: V, ich, zu: () => setBlatt(V ? 'menue' : 'info'), geben: host ? (k, n, x) => { const H = ses.current.host; if (E.werkstatt(H.S, 'p1', k, n, x || {})) H.commit(); } : null }} />}
    {blatt === 'menue' && V && <Menue {...{ S: V, host, solo, net: ses.current.host?.net, ab, raus, setBlatt }} />}
    {blatt === 'handbuch' && <Handbuch zu={() => setBlatt(null)} rundgang={() => { setBlatt(null); setRund(0); }} />}
    {blatt === 'bilder' && <Bilder parteien={V?.parties || ECHTE} zu={() => setBlatt(null)} geh={x => setBlatt({ bild: x.key })} />}
    {blatt?.bild && (() => { const p = V?.parties?.find(q => q.key === blatt.bild) || ECHTE.find(q => q.key === blatt.bild); return p && <Bild p={p} zu={() => setBlatt(null)} zurueck={() => setBlatt('bilder')} />; })()}
    {blatt === 'info' && <Info zu={() => setBlatt(null)} />}
    {neues && !blatt && rund == null && <Neues zu={() => { sichern('politivo.neues', VER); neu(x => x + 1); }} />}
    {hallo && <Hallo ja={() => setRund(0)} nein={() => setHilfe({ neu: 0 })} />}
    {!hallo && zeig && wartet === zeig && <Tour key={zeig} schritte={TOUR[zeig]} fertig={() => setHilfe({ ok: { ...hilfe.ok, [zeig]: 1 } })} aus={() => setHilfe({ an: false })} />}
  </div>;
}
function useVerzug(x, ms) { const [y, set] = useState(null); useEffect(() => { set(null); if (!x) return; const t = setTimeout(() => set(x), ms); return () => clearTimeout(t); }, [x]); return y; }

// ---------- Start ----------
function Start({ wlan, setOrt, starteHost, trete, setFehler, info, lernen }) {
  const alt = spielstand(), gast = laden(GAST), lob = kannWebRTC() || native() || wlan, altP = alt?.S.parties?.[0], gastOk = gast && Date.now() - gast.zeit < 12 * 36e5;
  const bunt = useRef(null); if (!bunt.current) { const F = [...EIGENE_FARBEN].slice(0, 10).sort(() => Math.random() - .5).slice(0, 7), n = [60, 110, 90, 130, 80, 95, 65]; bunt.current = F.map((farbe, i) => ({ farbe: hell(farbe), sitze: n[i] })); }
  const geh = o => () => { setFehler(null); setOrt(o); };
  return <div class="start"><TonKnopf /><div class="held"><Plenum teile={bunt.current} anim="intro" label="Voll besetzter Plenarsaal" /><h1>Politivo</h1></div>
    <div class="stapel">{alt && <button type="button" class="weiterk" onClick={() => starteHost(alt.solo, alt)}>{altP ? <PIcon p={altP} s={46} /> : <span class="ik"><Ico n="play" /></span>}<span class="zt"><b>Weiterspielen</b><span>{alt.solo ? altP ? (alt.S.phase === 'programm' ? 'Wahlprogramm' : E.tagText(alt.S)) : 'Neue Partie' : 'Lobby ' + alt.S.code}</span></span><span class="pfeil"><Ico n="weiter" s={18} /></span></button>}
      {gastOk && lob && <button type="button" class="weiterk" onClick={() => { setOrt('beitreten'); trete(gast.ziel, gast.name); }}><span class="ik"><Ico n="play" /></span><span class="zt"><b>Zurück in die Lobby</b><span>{gast.code}</span></span><span class="pfeil"><Ico n="weiter" s={18} /></span></button>}
      <button type="button" class={cx('knopf', wlan && 'grau')} onClick={geh('allein')}>Allein spielen</button>
      {lob && (wlan ? <button type="button" class="knopf" onClick={geh('beitreten')}>Lobby beitreten</button> : <div class="paar"><button type="button" class="knopf grau" onClick={geh('eroeffnen')}>Lobby öffnen</button><button type="button" class="knopf grau" onClick={geh('beitreten')}>Beitreten</button></div>)}
      {!lob && <p class="leise mittig">Die Lobby für mehrere Geräte gibt es in der App.</p>}<div class="fusszeile"><button type="button" class="textknopf" onClick={lernen}>Rundgang</button><button type="button" class="textknopf version" onClick={info}>Version {BUILD}</button></div></div></div>;
}
const TonKnopf = () => { const [, n] = useState(0), an = ton.musik || ton.geraeusche; return <button type="button" class="rund tonk" aria-pressed={an} aria-label={an ? 'Ton ausschalten' : 'Ton einschalten'} onClick={() => { setTon({ musik: !an, geraeusche: !an }); n(x => x + 1); }}><Ico n={an ? 'laut' : 'stumm'} /></button>; };
const Leiste = ({ titel, zurueck, children }) => <header class="leiste">{zurueck && <button type="button" class="rund" aria-label="Zurück" onClick={zurueck}><Ico n="zurueck" s={20} w={2.4} /></button>}<h1>{titel}</h1>{children}</header>;

function Allein({ zurueck, los }) { // freies Spiel oder Herausforderung mit Sternen
  const st = laden('politivo.sterne') || {}, ges = Object.values(st).reduce((a, b) => a + b, 0);
  return <><Leiste titel="Allein" zurueck={zurueck}><span class="pille sternz"><Ico n="stern" s={16} />{ges}/18</span></Leiste><main class="inhalt allein"><button type="button" class="freies" onClick={() => { sfx.an(); los(null); }}><span class="minisaal"><Plenum teile={[['#ffffff', 200], ['#ffffffb0', 230], ['#ffffff70', 200]].map(([farbe, sitze]) => ({ farbe, sitze }))} /></span><b>Freies Spiel</b></button><h2>Herausforderungen</h2><div class="szenen">{Object.entries(SZENEN).map(([k, z], i) => <button type="button" key={k} class="kachel" style={{ '--n': i }} onClick={() => { sfx.an(); los(k); }}><Ico n={z.ico} s={30} w={1.8} /><b>{z.name}</b><small>{z.desc}</small><span class="sterne">{[1, 2, 3].map(n => <i key={n} class={n <= (st[k] || 0) ? 'an' : ''}><Ico n="stern" s={16} /></i>)}</span></button>)}</div></main></>;
}
function Name({ knopf, weiter, code, setCode, zeigCode, warte }) {
  const [n, setN] = useState(laden(NAME) || ''); const ok = n.trim() && (!zeigCode || normCode(code).length === 5) && !warte;
  return <form class="formular" onSubmit={e => { e.preventDefault(); if (!ok) return; sichern(NAME, n.trim().slice(0, 16)); weiter(n.trim().slice(0, 16)); }}>{zeigCode && <input id="code" class="code" aria-label="Code" value={code} onInput={e => setCode(normCode(e.target.value))} autocomplete="off" autocapitalize="characters" spellcheck={false} maxLength="6" placeholder="Code" />}<input id="name" aria-label="Dein Name" value={n} onInput={e => setN(e.target.value)} maxLength="16" autocomplete="nickname" placeholder="Dein Name" /><button type="submit" class="knopf" disabled={!ok}>{warte ? 'Verbinde …' : knopf}</button></form>;
}
function Beitreten({ wlan, trete, st, fehler, zurueck }) {
  const [code, setCode] = useState('');
  return <><Leiste titel="Beitreten" zurueck={zurueck} /><main class="inhalt">{fehler && <p class="fehler" role="alert">{fehler}</p>}<Name zeigCode={!wlan} code={code} setCode={setCode} knopf="Beitreten" warte={st === 'verbinde'} weiter={n => trete(wlan ? { ws: wlan.ws } : { code: normCode(code) }, n)} /></main></>;
}

// ---------- Lobby (auch Vorbereitung im Einzelspieler) ----------
const RICHTUNG = ['Ganz links', 'Eher links', 'Mitte', 'Eher rechts', 'Ganz rechts'];
function Lobby({ S, ich, ab, solo, host, net, raus, setBlatt }) {
  const me = S.players.find(p => p.id === ich), c = me?.choice, set = S.settings, [art, setArt] = useState(c?.kind || 'real'), [opt, setOpt] = useState(false);
  const [eig, setEig] = useState(() => c?.kind === 'eigen' ? c : { name: '', short: '', color: EIGENE_FARBEN[6], pos: Object.fromEntries(TK.map(t => [t, 3])), focus: [], ...(laden(EIGENE) || {}) }), [alles, setAlles] = useState(3);
  const einst = x => { sichern('politivo.einst', { ...set, ...x }); ab({ t: 'einst', s: { ...set, ...x } }); }, weg = k => S.players.find(p => p.id !== ich && p.choice?.kind === 'real' && p.choice.key === k);
  const fehlt = S.players.filter(p => !p.choice || (p.id !== 'p1' && !p.ready)), meine = partei(c), gut = eig.name.trim() && eig.short.trim();
  const eigen = x => { const n = { ...eig, ...x }; setEig(n); sichern(EIGENE, n); if (n.name.trim() && n.short.trim()) ab({ t: 'wahl', choice: { ...n, kind: 'eigen' } }); };
  const zeig = a => { setArt(a); if (a === 'eigen' && gut) eigen({}); };
  return <><Leiste titel={solo ? SZENEN[set.szenario]?.name || 'Deine Partei' : 'Lobby'} zurueck={raus}>{!solo && <button type="button" class="rund" aria-label="Chat" onClick={() => setBlatt('chat')}><Ico n="chat" /></button>}</Leiste><main class="inhalt">
    {!solo && <Einladung S={S} host={host} net={net} />}
    {!solo && host && <button type="button" class="karte showruf" onClick={() => { sfx.an(); ab({ t: 'rundgang', i: 0 }); }}><Urni s={52} /><span class="zt"><b>Zusammen den Rundgang machen</b><span>Läuft auf allen Geräten gleichzeitig</span></span><span class="pfeil"><Ico n="play" s={20} /></span></button>}
    {!solo && <section class="karte liste leute">{S.players.map(p => { const x = partei(p.choice); return <Zeile key={p.id} klasse={!p.on && 'weg'} links={x ? <PIcon p={x} s={40} /> : <span class="ik"><Ico n="hilfe" /></span>} titel={p.name} text={!p.on ? 'offline' : x ? null : 'wählt noch'} rechts={<>{(p.ready || p.host) && <span class={p.ready ? 'gut' : 'leise'}><Ico n={p.host ? 'staat' : 'ok'} /></span>}{host && p.id !== 'p1' && <button type="button" class="rund" aria-label={`${p.name} entfernen`} onClick={() => ab({ t: 'raus', id: p.id })}><Ico n="zu" s={15} w={2.6} /></button>}</>} />; })}</section>}
    <Seg label="Art der Partei" wert={art} set={zeig} opts={[['real', 'Echte Partei'], ['eigen', 'Eigene Partei']]} />
    {art === 'eigen' ? <><section class="karte eigene"><PIcon p={{ short: eig.short || '?', color: eig.color, key: 'x' + ich }} s={84} /><input id="pname" aria-label="Name der Partei" value={eig.name} maxLength="32" placeholder="Name der Partei" onInput={e => eigen({ name: e.target.value })} /><input id="pkurz" aria-label="Kürzel" value={eig.short} maxLength="8" placeholder="Kürzel" onInput={e => eigen({ short: e.target.value })} /><div class="farben" role="group" aria-label="Farbe">{EIGENE_FARBEN.map(f => <button type="button" key={f} aria-label={'Farbe ' + f} aria-pressed={eig.color === f} style={{ background: f, color: aufF(f) }} onClick={() => { sfx.tipp(); eigen({ color: f }); }}>{eig.color === f && <Ico n="ok" w={3} />}</button>)}</div></section>
        <section class="karte themen"><div class="themaz richtung"><div class="tk"><b>Richtung</b><span class="leise">{RICHTUNG[alles - 1]}</span></div><Regler wert={alles} set={v => { setAlles(v); eigen({ pos: Object.fromEntries(TK.map(t => [t, v])) }); }} label="Richtung" /><div class="enden"><span>Links</span><span>Rechts</span></div></div>{TK.map(t => <div key={t} class="themaz"><div class="tk"><Ico n={t} /><b>{TOPICS[t].name}</b></div><Regler wert={eig.pos[t]} set={v => eigen({ pos: { ...eig.pos, [t]: v } })} label={TOPICS[t].name} /><p>{TOPICS[t].scale[eig.pos[t] - 1]}</p></div>)}</section></>
      : <section class="pgitter">{Object.entries(REAL).map(([k, p], i) => { const w = weg(k), an = c?.kind === 'real' && c.key === k; return <button type="button" key={k} class={cx('ptaste', an && 'an')} style={{ '--n': i }} disabled={!!w} aria-pressed={an} aria-label={p.name} onClick={() => { sfx.an(); ab({ t: 'wahl', choice: { kind: 'real', key: k } }); }}><PIcon p={{ ...p, key: k }} s={68} /><small>{w ? w.name : p.short}{!w && set.start === 'echt' && !set.szenario && <em>{komma(E.BTW25[k], E.BTW25[k] % 1 ? 1 : 0)} %</em>}</small></button>; })}</section>}
    {c && set.start === 'echt' && !set.szenario && <p class="leise mittig">{(v => v > 15 ? 'Groß, bekannt und schon mitten in der Verantwortung.' : v > 7 ? 'Im Bundestag, aber noch weit weg vom Kanzleramt.' : v > 3 ? 'An der Fünf-Prozent-Hürde. Jede Stimme zählt.' : 'Ganz klein. Das wird schwer, dafür zählt jeder Erfolg mehr.')(E.BTW25[c.key] || 2)}</p>}
    <section class="karte liste"><Zeile klasse="optz" pfeil={host} onClick={host ? () => setOpt(true) : null} links={<span class="ik"><Ico n="optionen" /></span>} titel={host ? 'Optionen' : 'Spiel'} rechts={<span class="wertr">{LAENGEN[set.laenge].info.replace('etwa ', '~ ').replace('Minuten', 'min')}</span>} /><Zeile pfeil onClick={() => setBlatt('bilder')} links={<span class="ik"><Ico n="bild" /></span>} titel="Bilder der Parteien ändern" /></section>
    {opt && <Blatt titel="Optionen" zu={() => setOpt(false)}><div class="einst"><h3>Länge</h3><Seg label="Länge" wert={set.laenge} set={v => einst({ laenge: v })} opts={Object.entries(LAENGEN).map(([k, l]) => [k, l.name])} /><p class="leise">{LAENGEN[set.laenge].info}</p><h3>Schwierigkeit</h3><Seg label="Schwierigkeit" wert={set.stufe} set={v => einst({ stufe: v })} opts={Object.entries(STUFEN).map(([k, l]) => [k, l.name])} /><p class="leise">{STUFEN[set.stufe].info}</p>
      <h3>Start</h3><Seg label="Start" wert={set.start} set={v => einst({ start: v })} opts={[['echt', 'Wie in echt'], ['klein', 'Ihr klein'], ['gleich', 'Alle gleich']]} /><p class="leise">{{ echt: 'Alle Parteien so stark wie bei der Wahl 2025, mit ihren echten Hochburgen und Landesregierungen.', klein: `Ihr fangt bei etwa ${set.laenge === 'kurz' ? 8 : 4} Prozent an, die anderen sind so groß wie in echt.`, gleich: 'Alle fangen gleich groß an.' }[set.start]}</p><h3>Parteien</h3><Seg label="Parteien" wert={set.zahl} set={v => einst({ zahl: v })} opts={[5, 6, 7, 8, 10].map(n => [n, String(n)])} /></div></Blatt>}
  </main><div class="cta">{host ? <button type="button" class="knopf" disabled={fehlt.length > 0} onClick={() => { sfx.sieg(); ab({ t: 'start' }); }}>{!c ? (art === 'eigen' ? 'Name und Kürzel fehlen' : 'Partei wählen') : fehlt.length ? `Warten auf ${fehlt.map(p => p.name).join(', ')}` : solo ? `Weiter mit ${meine.short}` : 'Starten'}</button> : <button type="button" class={cx('knopf', me?.ready && 'grau')} disabled={!c} onClick={() => ab({ t: 'bereit', on: !me.ready })}>{!c ? 'Partei wählen' : me.ready ? 'Warten auf den Start …' : 'Bereit'}</button>}</div></>;
}
function Einladung({ S, host, net }) {
  const [kop, setKop] = useState(false), lan = net?.lan, text = `Spiel mit mir Politivo! Code: ${S.code}`;
  const teilen = async () => { try { if (native()?.share) return native().share(text); if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); setKop(true); setTimeout(() => setKop(false), 1800); } catch { setKop(false); } };
  const qr = lan && (() => { const q = qrcode(0, 'M'); q.addData(lan.url); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return <svg class="qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={'QR-Code für ' + lan.url} shape-rendering="crispEdges"><rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" /><path d={d} fill="#000" /></svg>; })();
  return <section class="karte einladung"><div class="codezeile"><strong>{S.code}</strong><button type="button" class="rund gross" aria-label="Code teilen" onClick={teilen}><Ico n={kop ? 'ok' : 'teilen'} /></button></div>{host && net?.online !== 'an' && <p class="leise">{net?.online === 'aus' ? 'Online nicht möglich' : net?.online === 'weg' ? 'Kein Internet, neuer Versuch …' : 'Geht online …'}</p>}{lan && <div class="wlan">{qr}<p>Gleiches WLAN? Scannen und losspielen, ohne App.<br /><span class="leise">{lan.url.replace('http://', '')}</span></p></div>}</section>;
}

// ---------- Wahlprogramm ----------
const PICO = { rede: 'rede', fach: 'schulung', nah: 'herz', medien: 'talk', orga: 'lagen', netz: 'deal', digital: 'digital', ruhe: 'verteidigung' };
function Programm({ S, me, ab, solo, setBlatt }) {
  const [pos, setPos] = useState(me.pos), [focus, setF] = useState(me.focus), [stil, setT] = useState(() => { const x = laden('politivo.profil'); return PROFIL[x] ? x : null; }), [heim, setHeim] = useState(null), [seite, setSeite] = useState(0), oben = useRef();
  const chat = !solo && <button type="button" class="rund" aria-label="Chat" onClick={() => setBlatt('chat')}><Ico n="chat" /></button>; useEffect(() => { oben.current?.scrollTo(0, 0); }, [seite]);
  if (me.ready) return <><Leiste titel="Programm">{chat}</Leiste><main class="inhalt"><section class="karte leerzustand"><PIcon p={me} s={72} /><p>Warten auf {S.parties.filter(p => ichBin(p) && !p.ready).map(p => p.player).join(', ')}</p></section></main></>;
  if (seite === 0) return <><Leiste titel="Eure Spitze">{chat}<PIcon p={me} s={40} /></Leiste><main class="inhalt" ref={oben}><p>Wer führt euch in den Wahlkampf? Das begleitet euch die ganze Partie.</p><div class="kacheln staerken2">{Object.entries(PROFIL).map(([k, t], i) => <button type="button" key={k} class={cx('kachel', stil === k && 'an')} aria-pressed={stil === k} style={{ '--n': i }} onClick={() => { sfx.an(); setT(k); sichern('politivo.profil', k); }}><Ico n={PICO[k]} s={28} w={1.8} /><b>{t.name}</b><small>{t.kann}</small></button>)}</div></main><div class="cta"><button type="button" class="knopf" disabled={!stil} onClick={() => { sfx.an(); setSeite(1); }}>{stil ? 'Weiter' : 'Such dir eine aus'}</button></div></>;
  if (seite === 2) return <><Leiste titel="Eure Hochburg" zurueck={() => setSeite(1)}>{chat}</Leiste><main class="brett heimat"><p class="leise mittig">Hier kennt man euch schon, und hier steht euer erstes Büro.</p><div class="feld"><Karte land={l => heim === l ? [hell(me.color), 1] : ['#3a3a3c', 1]} waehle={l => { sfx.team(); setHeim(l); }} an={heim} /></div></main><div class="cta"><button type="button" class="knopf" disabled={!heim} onClick={() => { sfx.tusch(); ab({ t: 'programm', pos, focus, profil: stil, heimat: heim }); }}>{heim ? LAENDER[heim].name : 'Land antippen'}</button></div></>;
  return <><Leiste titel="Programm" zurueck={() => setSeite(0)}>{chat}<PIcon p={me} s={40} /></Leiste><main class="inhalt" ref={oben}><p>Wofür steht ihr? Gebt drei Themen einen Stern, dort traut man euch von Anfang an mehr zu.</p><section class="karte themen">{TK.map(t => { const an = focus.includes(t); return <div key={t} class="themaz"><div class="tk"><Ico n={t} /><b>{TOPICS[t].name}</b><button type="button" class={cx('stern', an && 'an')} aria-pressed={an} aria-label={`${TOPICS[t].name} als Schwerpunkt`} onClick={() => { sfx.tipp(); setF(an ? focus.filter(x => x !== t) : [...focus, t].slice(-3)); }}><Ico n="stern" s={22} /></button></div><Regler wert={pos[t]} set={v => setPos({ ...pos, [t]: v })} label={TOPICS[t].name} /><p>{TOPICS[t].scale[pos[t] - 1]}</p></div>; })}</section></main>
    <div class="cta"><button type="button" class="knopf" disabled={focus.length < 3} onClick={() => { sfx.an(); setSeite(2); }}>{focus.length < 3 ? `Noch ${3 - focus.length} ${focus.length === 2 ? 'Stern' : 'Sterne'}` : 'Weiter'}</button></div></>;
}

// ---------- Rahmen im Spiel ----------
let tipp = [0, 0]; const fuenfmal = f => () => { const j = Date.now(); tipp = j - tipp[1] < 700 ? [tipp[0] + 1, j] : [1, j]; if (tipp[0] >= 5) { tipp = [0, 0]; f(); } }; // fünfmal schnell tippen
function Menue({ S, host, solo, net, ab, raus, setBlatt }) {
  const breit = useBreit(), [, neu] = useState(0); return <Blatt titel="Menü" zu={() => setBlatt(null)}>{!solo && <><div class="codezeile"><strong>{S.code}</strong></div>{net?.lan && <p class="leise mittig">{net.lan.url.replace('http://', '')}</p>}<div class="karte liste leute">{S.players.map(p => { const x = S.parties && E.party(S, p.id); return <Zeile key={p.id} klasse={!p.on && 'weg'} links={x && <PIcon p={x} s={40} />} titel={p.name} text={x?.bot ? 'KI spielt' : p.on ? null : 'offline'} rechts={host && x && p.id !== 'p1' && S.phase !== 'ende' && <button type="button" class={cx('rund', x.bot && 'an')} aria-pressed={x.bot} aria-label={x.bot ? `${p.name} spielt wieder selbst` : `KI übernimmt für ${p.name}`} onClick={() => ab({ t: 'ki', id: p.id, on: !x.bot })}><Ico n="bot" /></button>} />; })}</div></>}
    {host && S.phase === 'lauf' && <><h3 class="absatz">Tempo</h3><Seg label="Tempo" wert={S.stufeT ?? 1} set={n => ab({ t: 'tempo', n })} opts={[[0, 'Ruhig'], [1, 'Normal'], [2, 'Schnell']]} />{solo && <div class="karte liste"><button type="button" class="zeile" role="switch" aria-checked={S.wart !== 0} onClick={() => { sfx.tab(); ab({ t: 'wart', an: S.wart === 0 }); }}><span class="ik"><Ico n="pause" /></span><span class="zt"><b>Auf mich warten</b><span>Hält an, wenn mehrere Plätze frei werden</span></span><i class={cx('sch', S.wart !== 0 && 'an')} /></button></div>}</>}<TonZeilen />{breit && <><h3 class="absatz">Größe</h3><Seg label="Größe" wert={STUFEN_G.reduce((a, x) => Math.abs(x[0] - groesse()) < Math.abs(a - groesse()) ? x[0] : a, 1)} set={g => { setGroesse(g); neu(x => x + 1); }} opts={STUFEN_G} /></>}<div class="karte liste"><Zeile pfeil onClick={() => setBlatt('handbuch')} links={<Urni s={34} />} titel="Handbuch und Rundgang" /><Zeile pfeil onClick={() => setBlatt('bilder')} links={<span class="ik"><Ico n="bild" /></span>} titel="Bilder der Parteien" /><Zeile pfeil onClick={() => setBlatt('info')} links={<span class="ik"><Ico n="hilfe" /></span>} titel="Über das Spiel" />{werkOffen() && <Zeile pfeil onClick={() => setBlatt('werkstatt')} links={<span class="ik"><Ico n="umbau" /></span>} titel="Werkstatt" />}</div><button type="button" class="knopf grau" onClick={raus}>Zum Startbildschirm</button><p class="leise mittig" onClick={fuenfmal(() => setBlatt('werkstatt'))}>Der Spielstand bleibt gespeichert.</p></Blatt>;
}
function TonZeilen() { const [, n] = useState(0), T = (k, t, i) => <button type="button" class="zeile" aria-pressed={ton[k]} onClick={() => { setTon({ [k]: !ton[k] }); sfx.tab(); n(x => x + 1); }}><span class="ik"><Ico n={i} /></span><span class="zt"><b>{t}</b></span><i class={cx('sch', ton[k] && 'an')} /></button>; return <div class="karte liste">{T('musik', 'Musik', 'musik')}{T('geraeusche', 'Geräusche', 'laut')}</div>; }
const NEU = [['land', 'Wie in echt', 'Echte Größen, echte Hochburgen, echte Landesregierungen. Regieren kann nur, wer eine Mehrheit findet.'], ['hoch', 'Ihr seht, was es bringt', 'Bei jedem Vorhaben. Und oben steht, woran es gerade hakt.'], ['stern', 'Fähigkeiten', 'Acht Stück, je fünf Stufen.'], ['buch', 'Ideologien', '14 Weltbilder mit eigenen Stärken und Leitprojekten.'], ['umbau', 'Führungskreis', 'Heimlich vorbereiten, was niemand wissen darf.'], ['regime', 'Macht', 'Nach einem Umsturz regiert ihr mit über 20 Befehlen. Der Weg dahin ist viel schwerer.'], ['groesse', 'Am PC', 'Alles wächst mit dem Bildschirm. Größe im Menü.']];
const Neues = ({ zu }) => <Blatt titel="Neu in Politivo 7" zu={zu} unten={<button type="button" class="knopf" onClick={zu}>Alles klar</button>}><div class="karte liste neuz">{NEU.map(([i, t, x]) => <Zeile key={t} links={<span class="ik"><Ico n={i} /></span>} titel={t} text={x} />)}</div><p class="leise mittig">Eure laufende Partie geht einfach weiter. Die echte Ausgangslage gilt für neue Partien.</p></Blatt>;
function Info({ zu }) {
  const N = native(), [a, setA] = useState(() => { try { return JSON.parse(N.bereit()).adresse; } catch { return ''; } }), [zeig, setZeig] = useState(false);
  return <Blatt titel="Politivo" zu={zu}>{N?.updateSuchen && <div class="karte liste"><Zeile pfeil onClick={() => a ? N.updateSuchen() : setZeig(true)} links={<span class="ik"><Ico n="update" /></span>} titel="Nach Update suchen" rechts={<span class="wertr">Version {BUILD}</span>} />{(zeig || !a) && <label class="zeile"><span class="ik"><Ico n="link" /></span><span class="zt"><b>Update-Adresse</b></span><input id="adr" class="kurzfeld" type="url" value={a} placeholder="https://" onInput={e => setA(e.target.value)} onBlur={() => N.updateAdresse(a)} /></label>}<label class="zeile"><span class="ik"><Ico n="datei" /></span><span class="zt"><b>Update aus Datei</b></span><span class="pfeil"><Ico n="weiter" s={18} /></span><input type="file" class="unsichtbar" onChange={e => e.target.files[0]?.text().then(t => N.updateInstallieren(t))} /></label></div>}
    <p>Echte Parteien sind stark vereinfacht, Grundlage sind die Wahlprogramme zur Bundestagswahl 2025. Alles, was im Spiel passiert, ist erfunden: Vorwürfe, Krisen und Ergebnisse werden ausgelost und treffen alle nach denselben Regeln.</p><p>Die Menschen im Spiel sind simuliert. Wie sie reagieren, folgt Ergebnissen der Wahlforschung. Wie echte Menschen zu echten Parteien stehen, kommt absichtlich nicht vor. Ein kleiner Ausgleich sorgt dafür, dass keine Partei im Vorteil ist.</p><p>Rote Linien, Extremismus und seine Folgen gelten links und rechts gleich. Das Programm entscheidet, wen eine Partei abschreckt, aber nicht, wie viele.</p><p>Was ein Gesetz bewirkt, ist eine Spielregel und keine Vorhersage. Politivo gehört zu keiner Partei.</p><p>Der Verfassungsschutz im Spiel bewertet nur, was in eurer Partie passiert. Alle Parteien fangen bei null an, für alle gilt dasselbe, und Meinungen allein zählen nie. Wie echte Parteien eingestuft sind, kommt nicht vor. Umstürze und Regime sind erfunden. Alle Namen von Kandidatinnen und Kandidaten auch.</p><p>Karte: © Die Bundeswahlleiterin, Statistisches Bundesamt, Wiesbaden 2024, Wahlkreiskarte für die Wahl zum 21. Deutschen Bundestag. Grundlage der Geoinformationen © Geobasis-DE / BKG 2024. Datenlizenz Deutschland Namensnennung 2.0, Umrisse vereinfacht.</p><p>Musik: „Away“ von Patrick Patrikios, YouTube Audio Library.</p></Blatt>;
}
function Chat({ S, ich, ab, zu }) {
  const [t, setT] = useState(''), end = useRef(); useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [S.chat.length]);
  return <Blatt titel="Chat" zu={zu} unten={<form class="chatform" onSubmit={e => { e.preventDefault(); if (t.trim()) { ab({ t: 'chat', text: t }); setT(''); } }}><input id="chat" aria-label="Nachricht" value={t} maxLength="240" onInput={e => setT(e.target.value)} placeholder="Nachricht" autocomplete="off" /><button type="submit" class="rund gross an" aria-label="Senden"><Ico n="weiter" w={2.6} /></button></form>}><div class="emos">{EMOS.map(e => <button type="button" key={e} aria-label={e} onClick={() => ab({ t: 'emo', e })}><Ico n={'e_' + e} s={24} /></button>)}</div><ul class="chat">{S.chat.map(m => m.von ? <li key={m.n} class={m.von === ich ? 'ich' : ''}>{m.von !== ich && <small>{m.name}</small>}<p>{m.text}</p></li> : <li key={m.n} class="sys">{m.text}</li>)}</ul><div ref={end} /></Blatt>;
}

fensterStart();
if (!laden('politivo.echt7')) { sichern('politivo.echt7', 1); if (laden('politivo.einst')) sichern('politivo.einst', { ...laden('politivo.einst'), start: 'echt' }); } // die echte Ausgangslage ist ab Version 7 der Normalfall
render(<App />, document.getElementById('app'));
