// Politivo – Spielleitung. Läuft beim Gastgeber (oder allein im Einzelspieler) und ist die einzige Stelle, die den Spielstand ändert. Hier tickt auch die Uhr.
import * as E from './engine.js';
import { REAL, LAENGEN, STUFEN, SZENEN, TOPIC_KEYS } from './data.js';
import { HostNet, BUILD, native } from './net.js';
import { VORHABEN } from './vorhaben.js';
import { DICHTE } from './takt.js';
import { laden, sichern } from './speicher.js';
export { laden, sichern };

const txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
export const SAVE = 'politivo.spiel', EMOS = ['klatschen', 'lachen', 'heulen'];
export const TEMPO = { allein: [20, 13, 6], lobby: [30, 20, 12] }; // Sekunden pro Woche: ruhig, normal, schnell
const REGELN = { dichte: Object.keys(DICHTE), dikt: ['an', 'aus', 'ende'], krieg: ['an', 'aus'], sturz: ['leicht', 'normal', 'schwer'] }, regeln = (s, alt = {}) => Object.fromEntries(Object.entries(REGELN).map(([k, L]) => [k, L.includes(s?.[k]) ? s[k] : alt[k] || (L.includes('normal') ? 'normal' : 'an')]));
export class Host {
  constructor({ S, tokens, solo, onState, onStatus }) {
    this.S = S; this.solo = solo; this.tokens = tokens || {}; this.onState = onState; this.cids = new Map(); // cid -> Spieler
    this.halt = false; this.war = 0; this.t = performance.now(); // halt: Einzelspieler schaut sich gerade etwas an. war: vergangene Zeit in dieser Woche
    if (S.pause === undefined || S.phase === 'lauf') S.pause = 'start'; S.stufeT ??= 1;
    this.net = solo ? null : new HostNet(S.code, { msg: (c, m) => this.rx(c, m), weg: c => this.weg(c), status: () => onStatus?.() });
    this.tick = setInterval(() => this.uhr(), 200);
  }
  static neu(settings, name, code, solo) {
    const g = settings || {}, S = E.createLobby({ ...(LAENGEN[g.laenge] ? { laenge: g.laenge } : {}), ...(STUFEN[g.stufe] ? { stufe: g.stufe } : {}), ...(['echt', 'klein', 'gleich'].includes(g.start) ? { start: g.start } : {}), zahl: E.clamp(+g.zahl || 7, 3, 10), szenario: SZENEN[g.szenario] ? g.szenario : null, ...regeln(g) }, code); // gespeicherte Einstellungen können von einer älteren Version sein
    S.players.push({ id: 'p1', name: txt(name, 16) || (solo ? 'Du' : 'Spieler 1'), host: true, on: true, ready: false, choice: null });
    return S;
  }
  // ---------- Uhr ----------
  tempo() { return TEMPO[this.solo ? 'allein' : 'lobby'][this.S.stufeT ?? 1] * 1000 / (globalThis.POLITIVO_ZEIT || 1); } // POLITIVO_ZEIT: Zeitraffer nur für Tests
  laeuft() { return this.S.phase === 'lauf' && !this.S.pause && !this.halt; }
  uhr() { const j = performance.now(), d = Math.min(1000, j - this.t); this.t = j; if (!this.laeuft()) return; this.war += d; if (this.war < this.tempo()) return; this.war = 0; const S = this.S, ich = S.parties[0], frei0 = this.solo ? E.plaetze(ich) - ich.proj.length : 0; E.woche(S); if (this.solo && S.phase === 'lauf' && !S.pause && !ich.ereignis.length) { const frei = E.plaetze(ich) - ich.proj.length; if (!ich.proj.length || S.wart !== 0 && frei > 1 && frei > frei0) S.pause = 'leer'; } this.commit(); } // allein: Läuft gar nichts mehr, wartet die Zeit
 
  setHalt(on) { if (this.halt === !!on) return; this.halt = !!on; this.t = performance.now(); this.verteile(); }
  stand() { return { an: this.laeuft(), pause: this.S.pause || null, war: Math.round(this.war), tempo: this.tempo(), stufe: this.S.stufeT ?? 1 }; }

  // ---------- Nachrichten von anderen Handys ----------
  rx(cid, m) {
    if (m.t === 'hallo') {
      // Mitspieler mit älterer App bekommen die neue Version direkt von hier
      const neu = m.app && +m.b < BUILD && native()?.paket?.(); if (neu) return this.net.send(cid, { t: 'paket', p: neu });
      const tok = txt(m.token, 40), S = this.S; let pid = this.tokens[tok];
      if (!pid) {
        if (S.phase !== 'lobby') return this.net.send(cid, { t: 'nein', text: 'Diese Partie läuft schon.' });
        if (S.players.length >= 8) return this.net.send(cid, { t: 'nein', text: 'Die Lobby ist voll.' });
        if (m.v !== S.v) return this.net.send(cid, { t: 'nein', text: 'Eure Versionen passen nicht zusammen. Öffnet beide die App kurz neu.' });
        let n = 2; while (S.players.some(p => p.id === 'p' + n)) n++; pid = 'p' + n; this.tokens[tok] = pid;
        S.players.push({ id: pid, name: txt(m.name, 16) || 'Spieler ' + n, on: true, ready: false, choice: null });
      }
      for (const [c, p] of this.cids) if (p === pid && c !== cid) this.cids.delete(c);
      this.cids.set(cid, pid); const pl = S.players.find(p => p.id === pid); if (pl) { pl.on = true; if (S.phase === 'lobby' && m.name) pl.name = txt(m.name, 16) || pl.name; }
      return this.commit();
    }
    const pid = this.cids.get(cid); if (!pid) return;
    if (m.t === 'probe') return this.net.send(cid, { t: 'probe', nr: m.nr, r: this.probe(pid, m.k, m.x) });
    this.handle(pid, m);
  }
  weg(cid) { const pid = this.cids.get(cid); this.cids.delete(cid); if (!pid || [...this.cids.values()].includes(pid)) return; const pl = this.S.players.find(p => p.id === pid); if (pl) { pl.on = false; this.commit(); } }
  probe(pid, k, x) { try { const r = this.S.phase === 'lauf' && E.party(this.S, pid) && E.probe(this.S, pid, String(k), x || {}); if (!r) return null; const { sum, ...rest } = r; return rest; } catch { return null; } }

  handle(pid, m) {
    const S = this.S, pl = S.players.find(p => p.id === pid), host = pid === 'p1'; if (!pl) return;
    switch (m.t) {
      case 'wahl': if (S.phase !== 'lobby') return; { const c = this.wahl(pid, m.choice); if (c === undefined) return; pl.choice = c; pl.ready = false; break; }
      case 'bereit': if (S.phase !== 'lobby' || !pl.choice) return; pl.ready = !!m.on; break;
      case 'einst': if (!host || S.phase !== 'lobby') return; this.einst(m.s); break;
      case 'raus': if (!host || S.phase !== 'lobby' || m.id === 'p1') return; S.players = S.players.filter(p => p.id !== m.id); for (const t in this.tokens) if (this.tokens[t] === m.id) delete this.tokens[t]; for (const [c, p] of this.cids) if (p === m.id) { this.net?.send(c, { t: 'nein', text: 'Du wurdest aus der Lobby entfernt.' }); this.cids.delete(c); } break;
      case 'start': if (!host || S.phase !== 'lobby' || S.players.some(p => !p.choice)) return; delete S.tut; if (!this.solo) S.settings.szenario = null; S.mehr = !this.solo; E.startGame(S); S.pause = 'start'; this.war = 0; break;
      case 'programm': E.setProgramm(S, pid, m); break;
      // Zeit
      case 'pause': if (S.phase !== 'lauf') return; S.pause = m.on ? pid : null; if (!this.solo) this.sage(m.on ? `${pl.name} hat angehalten` : `${pl.name} lässt weiterlaufen`); break;
      case 'tempo': if (!host || ![0, 1, 2].includes(m.n)) return; S.stufeT = m.n; this.war = Math.min(this.war, this.tempo() * .9); break;
      // Spielzüge
      case 'starte': if (!E.starte(S, pid, String(m.k), m.x || {})) return this.verteile(); if (m.dauer) E.dauerSetzen(S, pid, { id: E.party(S, pid).proj.at(-1)?.id }); if (S.pause === 'leer') S.pause = null; if (S.pause === 'start' && !S.woche && S.parties.every(p => !p.human || p.bot || p.proj.length)) S.pause = null; break;
      case 'dauer': E.dauerSetzen(S, pid, m); break;
      case 'wart': if (host) S.wart = m.an ? 1 : 0; break;
      case 'abbrechen': E.abbrechen(S, pid, m.id); break;
      case 'aendern': if (!E.aendern(S, pid, m.id, m.x || {})) return this.verteile(); break;
      case 'plan': if (!E.planWahl(S, pid, m.k ? String(m.k) : null)) return this.verteile(); break;
      case 'schritt': if (!E.planSchritt(S, pid)) return this.verteile(); break;
      case 'lernen': if (!E.lernen(S, pid, String(m.k))) return this.verteile(); break;
      case 'ideo': if (!E.ideoWahl(S, pid, String(m.k), !!m.geheim)) return this.verteile(); break;
      case 'befehl': if (!E.befehl(S, pid, String(m.k), m.x || {})) return this.verteile(); break;
      // Regieren, Ausland, Krieg und Widerstand (neu in 8)
      case 'amt': { const x = m.x || {}, art = String(m.art), y = ['vert', 'aus'].includes(art) ? { st: String(x.st) } : art === 'kanz' ? { t: x.t, l: x.l } : {}; if (!E.amtTun(S, pid, art, String(m.k), y)) return this.verteile(); break; }
      case 'krieg': { if (S.phase !== 'lauf') return; const k = String(m.k), x = m.x || {}, ok = k === 'aufstand' ? E.aufstand(S, pid) : ['ziel', 'ruhe'].includes(k) ? E.bkTun(S, pid, k, x) : E.kriegTun(S, pid, k, x); if (!ok) return this.verteile(); break; }
      case 'richt': if (!E.richtSetzen(S, pid, +m.i, String(m.k))) return this.verteile(); break;
      case 'wb': if (!E.wbTun(S, pid, String(m.k), m.x || {})) return this.verteile(); break;
      case 'weiter': if (!host || !E.verlaengern(S)) return; S.pause = 'start'; this.war = 0; break;
      case 'stab': E.setStab(S, pid, m.k, +m.n); break;
      case 'ev': if (!E.antwort(S, pid, m.id, m.a || {})) return this.verteile(); break;
      case 'stimme': E.stimme_(S, pid, m.id, m.v); break;
      case 'austritt': E.austritt(S, pid); break;
      case 'deal': if (!E.deal(S, pid, m.x || {})) return; break;
      case 'dealja': E.dealAntwort(S, m.id, pid, !!m.ja); break;
      case 'duell': E.duellAntwort(S, pid, m.a || {}); break;
      case 'duellok': E.duellWeiter(S, pid); break;
      case 'emo': { const t = Date.now(); if (!EMOS.includes(m.e) || t - (this.emoZeit?.[pid] || 0) < 350) return; (this.emoZeit ??= {})[pid] = t; for (const c of this.cids.keys()) this.net?.send(c, { t: 'emo', von: pid, e: m.e }); globalThis.dispatchEvent?.(new CustomEvent('politivo-emo', { detail: { von: pid, e: m.e } })); return; }
      case 'rundgang': if (!host || S.phase !== 'lobby') return; if (m.i == null) delete S.tut; else S.tut = { i: Math.max(0, Math.round(+m.i) || 0) }; break; // alle Handys zeigen denselben Schritt
      case 'angebot': E.koalOffer(S, pid, m.o || {}); break;
      case 'antwort': E.koalAnswer(S, pid, !!m.ja); break;
      case 'verzicht': E.koalPass(S, pid); break;
      case 'minder': E.koalMinder(S, pid); break;
      case 'ki': if (!host || m.id === 'p1') return; E.setBot(S, m.id, !!m.on); break;
      case 'chat': { const x = txt(m.text, 240); if (!x) return; S.chat.push({ n: (S.chat.at(-1)?.n || 0) + 1, von: pid, name: pl.name, text: x }); S.chat = S.chat.slice(-60); break; }
      case 'nochmal': if (!host || S.phase !== 'ende') return; { const N = E.createLobby(S.settings, S.code); N.players = S.players.map(p => ({ ...p, ready: false })); N.chat = S.chat; N.stufeT = S.stufeT; N.pause = 'start'; this.S = N; break; }
      default: return;
    }
    this.commit();
  }
  sage(text) { const S = this.S; S.chat.push({ n: (S.chat.at(-1)?.n || 0) + 1, von: null, text }); S.chat = S.chat.slice(-60); }
  wahl(pid, c) {
    if (!c) return null; const S = this.S;
    if (c.kind === 'eigen') {
      const name = txt(c.name, 32), short = txt(c.short, 8), color = /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#33415C'; if (!name || !short) return undefined;
      return { kind: 'eigen', key: 'x' + pid, name, short, color, pos: Object.fromEntries(TOPIC_KEYS.map(t => [t, E.clamp(Math.round(+c.pos?.[t] || 3), 1, 5)])), focus: (c.focus || []).filter(t => TOPIC_KEYS.includes(t)).slice(0, 3) };
    }
    if (c.kind !== 'real' || !REAL[c.key] || S.players.some(p => p.id !== pid && p.choice?.kind === 'real' && p.choice.key === c.key)) return undefined; // unbekannt oder vergeben
    return { kind: 'real', key: c.key };
  }
  einst(s) {
    const x = this.S.settings, ok = (v, l, d) => l.includes(v) ? v : d;
    this.S.settings = { laenge: ok(s.laenge, Object.keys(LAENGEN), x.laenge), stufe: ok(s.stufe, Object.keys(STUFEN), x.stufe), start: ok(s.start, ['echt', 'klein', 'gleich'], x.start), zahl: E.clamp(+s.zahl || x.zahl, 3, 10), szenario: SZENEN[s.szenario] ? s.szenario : null, ...regeln(s, x) };
  }
  // Nach jeder Änderung: speichern und verteilen
  commit() {
    const S = this.S; if (this.phase !== S.phase) { if (S.phase === 'lauf' && this.phase === 'koalition') { this.war = 0; if (this.solo) S.pause = 'start'; } this.phase = S.phase; }
    sichern(SAVE, S.phase === 'ende' ? null : { S, tokens: this.tokens, solo: this.solo, zeit: Date.now() }); this.verteile();
  }
  verteile() { const uhr = this.stand(); for (const [cid, pid] of this.cids) this.net.send(cid, { t: 'stand', ich: pid, uhr, S: sicht(this.S, pid) }); this.onState(sicht(this.S, 'p1'), 'p1', uhr); }
  close() { clearInterval(this.tick); this.net?.close(); }
}

// Ein Prüffall ist nicht öffentlich, Pläne gegen das Grundgesetz erst recht nicht.
// Was ein Spieler sehen darf: Kasse, laufende Vorhaben, Personal und Ergebnisse der anderen bleiben geheim. Das Innenleben der Bevölkerung kennt niemand.
export function sicht(S, pid) {
  const V = { ...S }; if (S.geist) V.geist = { l: S.geist.l, r: S.geist.r, v: S.geist.v }; for (const k of ['rng', 'dyn', 'volkSeed', 'ideal', 'letzte', 'gewesen', 'leer', 'reg', 'volkT', 'schub', 'kippt', 'kn', 'trend']) delete V[k];
  if (S.trend) V.trend = Object.fromEntries(Object.entries(S.trend).map(([t, x]) => [t, Math.round(x * 10) / 10]));
  if (S.parties && S.phase !== 'ende') {
    const me = E.party(S, pid);
    V.parties = S.parties.map(p => { const { _aus, grund, groll, leichen, frech, nul, promi, skandal, bil, rwar, ...q } = p; if (p.id === pid) return q; delete q.bilanz; delete q.dauer; delete q.rate; delete q.tipps; for (const k of ['erf', 'fk', 'kreis', 'stu', 'wende', 'strat', 'notf', 'pschule', 'ideow', 'basis', 'ptv', 'ptr', 'regw', 'leit', 'schub', 'schubL', 'mehr', 'glueck', 'warte', 'evw', 'amt', 'amtcd', 'stu8', 'herr']) delete q[k]; q.ideo = p.ideo ? { k: p.ideo.alt || p.ideo.k, t: p.ideo.alt ? 20 : p.ideo.t } : null; q.koepfe = (p.koepfe || []).map(({ treu, ...k }) => ({ ...k, laune: E.launeVon({ treu }) })); Object.assign(q, { ex: 0, hitze: 0, exg: undefined, kon: undefined, tricks: [], fans: 0, gegner: 0, vs: p.vs === 1 ? 0 : p.vs, vsw: 0, plan: p.plan && !E.PLAENE[p.plan.k].gegen ? p.plan : null }); const s = me && ((me.sieht[p.id] || 0) >= S.woche || me.stab.analyse >= 3 || E.fk(me, 'recherche') >= 3) && S.woche; return { ...q, money: s ? p.money : null, proj: s ? p.proj.filter(v => !VORHABEN[v.k]?.intern && v.x.weg !== 'intern').map(v => ({ id: v.id, k: v.k, x: { l: v.x.l, t: v.x.t, q: v.x.q }, w: v.w, rest: v.rest })) : [], belegt: p.proj.length, stab: null, mat: {}, sieht: {}, ereignis: [], post: [], daten: null, ziel: null, spot: null, prep: 0, kraft: null, einig: Math.round(p.einig / 10) * 10, schulung: 0, sperre: {}, wort: undefined, reden: undefined, nahg: undefined, ideen: undefined, wand: undefined, nein: undefined, raus: undefined, skandal: S.woche - (skandal || -99) < 9 ? skandal : undefined, durchblick: !!s }; });
    if (S.regime && S.regime.von !== pid) V.regime = { k: S.regime.k, von: S.regime.von, seit: S.regime.seit, isol: S.regime.isol }; if (S.wb && S.regime?.von === pid) V.wb = { h: S.wb.h, weg: {} }; if (S.bk) { const s = E.bkSeite(S, pid), f = o => Object.fromEntries(Object.entries(o).filter(([id]) => E.bkSeite(S, id) === s)); V.bk = { ...S.bk, ziel: f(S.bk.ziel), ruhe: f(S.bk.ruhe) }; } V.deals = S.deals?.filter(d => d.von === pid || d.an === pid); V.zusagen = S.zusagen?.filter(d => d.p === pid || d.fuer === pid);
  } else if (S.parties) V.parties = S.parties.map(({ _aus, grund, groll, leichen, frech, nul, promi, ideen, ...q }) => q);
  return JSON.parse(JSON.stringify(V));
}
