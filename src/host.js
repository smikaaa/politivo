// Politivo – Spielleitung. Läuft beim Gastgeber (oder allein im Einzelspieler) und ist die einzige Stelle, die den Spielstand ändert.
import * as E from './engine.js';
import { REAL, LAENGEN, STUFEN, TOPIC_KEYS } from './data.js';
import { SZENEN, showNeu, showWeiter, showAntwort } from './spass.js';
import { HostNet, BUILD, native } from './net.js';

const txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
export const SAVE = 'politivo.spiel';
// In der App liegt der Spielstand in eigenen Dateien, im Browser im Speicher der Seite
export const laden = k => { try { const N = native(); return JSON.parse(N?.lesen ? N.lesen(k) || 'null' : localStorage.getItem(k)); } catch { return null; } };
export const sichern = (k, v) => { try { const N = native(), x = v == null ? null : JSON.stringify(v); if (N?.schreiben) N.schreiben(k, x || ''); else if (x == null) localStorage.removeItem(k); else localStorage.setItem(k, x); } catch { /* Speicher gesperrt: dann eben ohne */ } };

export const EMOS = ['lachen', 'heulen', 'klatschen', 'tomate'];
export class Host {
  constructor({ S, tokens, solo, onState, onStatus }) {
    this.S = S; this.solo = solo; this.tokens = tokens || {}; this.onState = onState; this.cids = new Map(); // cid -> Spieler
    this.net = solo ? null : new HostNet(S.code, { msg: (c, m) => this.rx(c, m), weg: c => this.weg(c), status: () => onStatus?.() });
    this.tick = setInterval(() => this.uhr(), 500);
  }
  static neu(settings, name, code, solo) {
    const S = E.createLobby(settings, code);
    S.players.push({ id: 'p1', name: txt(name, 16) || (solo ? 'Du' : 'Spieler 1'), host: true, on: true, ready: false, choice: null });
    return S;
  }
  // Nachrichten von anderen Handys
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
    const pid = this.cids.get(cid); if (pid) this.handle(pid, m);
  }
  weg(cid) { const pid = this.cids.get(cid); this.cids.delete(cid); if (!pid || [...this.cids.values()].includes(pid)) return; const pl = this.S.players.find(p => p.id === pid); if (pl) { pl.on = false; this.commit(); } }

  handle(pid, m) {
    const S = this.S, pl = S.players.find(p => p.id === pid), host = pid === 'p1'; if (!pl) return;
    switch (m.t) {
      case 'wahl': if (S.phase !== 'lobby') return; { const c = this.wahl(pid, m.choice); if (c === undefined) return; pl.choice = c; pl.ready = false; break; }
      case 'bereit': if (S.phase !== 'lobby' || !pl.choice) return; pl.ready = !!m.on; break;
      case 'einst': if (!host || S.phase !== 'lobby') return; this.einst(m.s); break;
      case 'raus': if (!host || S.phase !== 'lobby' || m.id === 'p1') return; S.players = S.players.filter(p => p.id !== m.id); for (const t in this.tokens) if (this.tokens[t] === m.id) delete this.tokens[t]; for (const [c, p] of this.cids) if (p === m.id) { this.net?.send(c, { t: 'nein', text: 'Du wurdest aus der Lobby entfernt.' }); this.cids.delete(c); } break;
      case 'start': if (!host || S.phase !== 'lobby' || S.players.some(p => !p.choice)) return; delete S.tut; if (!this.solo) S.settings.szenario = null; E.startGame(S); S.runde = Date.now(); break;
      case 'programm': E.setProgramm(S, pid, m); break;
      case 'plan': if (!E.setPlan(S, pid, m.plan || {})) return; break;
      case 'offen': E.unPlan(S, pid); break;
      case 'deal': if (!E.deal(S, pid, m.x || {})) return; break;
      case 'dealja': E.dealAntwort(S, m.id, pid, !!m.ja); break;
      case 'emo': { const t = Date.now(); if (!EMOS.includes(m.e) || t - (this.emoZeit?.[pid] || 0) < 350) return; (this.emoZeit ??= {})[pid] = t; for (const c of this.cids.keys()) this.net?.send(c, { t: 'emo', von: pid, e: m.e }); globalThis.dispatchEvent?.(new CustomEvent('politivo-emo', { detail: { von: pid, e: m.e } })); return; }
      case 'show': { if (S.phase !== 'lobby') return; const da = S.players.filter(p => p.on).map(p => p.id); if (m.x === 'an') { if (!host) return; S.tut = showNeu(); } else if (m.x === 'aus') { if (!host) return; delete S.tut; } else if (!S.tut) return; else if (m.x === 'weiter') { if (!host) return; S.tut = showWeiter(S.tut, da) || undefined; if (!S.tut) delete S.tut; } else S.tut = showAntwort(S.tut, pid, m.a, da); break; }
      case 'angebot': E.koalOffer(S, pid, m.o || {}); break;
      case 'antwort': E.koalAnswer(S, pid, !!m.ja); break;
      case 'verzicht': E.koalPass(S, pid); break;
      case 'minder': E.koalMinder(S, pid); break;
      case 'ki': if (!host || m.id === 'p1') return; E.setBot(S, m.id, !!m.on); break;
      case 'chat': { const x = txt(m.text, 240); if (!x) return; S.chat.push({ n: (S.chat.at(-1)?.n || 0) + 1, von: pid, name: pl.name, text: x }); S.chat = S.chat.slice(-60); break; }
      case 'nochmal': if (!host || S.phase !== 'ende') return; { const N = E.createLobby(S.settings, S.code); N.players = S.players.map(p => ({ ...p, ready: false })); N.chat = S.chat; this.S = N; break; }
      default: return;
    }
    this.commit();
  }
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
    this.S.settings = { laenge: ok(s.laenge, Object.keys(LAENGEN), x.laenge), stufe: ok(s.stufe, Object.keys(STUFEN), x.stufe), start: ok(s.start, ['klein', 'gleich'], x.start), zahl: E.clamp(+s.zahl || x.zahl, 3, 9), timer: ok(+s.timer, [0, 90, 120, 180, 240], x.timer), szenario: SZENEN[s.szenario] ? s.szenario : null };
  }
  // Nach jeder Änderung: weiterspielen, wenn alle fertig sind, speichern, verteilen
  commit() {
    const S = this.S; if (E.allReady(S) && S.phase === 'monat') E.resolveMonth(S);
    const key = S.phase + S.round; if (this.key !== key) { this.key = key; this.ende = S.settings.timer && S.phase === 'monat' && !this.solo ? Date.now() + S.settings.timer * 1000 + (S.round > 1 ? 30000 : 30000) : 0; }
    sichern(SAVE, S.phase === 'ende' ? null : { S, tokens: this.tokens, solo: this.solo, zeit: Date.now() });
    this.verteile();
  }
  verteile() {
    for (const [cid, pid] of this.cids) this.net.send(cid, { t: 'stand', ich: pid, rest: this.rest(), S: sicht(this.S, pid) });
    this.onState(sicht(this.S, 'p1'), 'p1', this.rest());
  }
  rest() { return this.ende ? Math.max(0, this.ende - Date.now()) : 0; }
  uhr() { if (!this.ende || Date.now() < this.ende + 2500 || this.S.phase !== 'monat') return; this.ende = 0; for (const p of this.S.parties) p.ready = true; this.commit(); }
  close() { clearInterval(this.tick); this.net?.close(); }
}

// Was ein Spieler sehen darf: Pläne, Berichte und Karten der anderen bleiben geheim
export function sicht(S, pid) {
  const V = { ...S }; delete V.rng; delete V.evLast; delete V.kiPlan;
  if (S.parties && S.phase !== 'ende') {
    const me = E.party(S, pid), sieht = me?.abt.daten >= 3;
    V.parties = S.parties.map(p => p.id === pid ? p : { ...p, plan: null, card: null, cards: undefined, knows: [], money: null, hand: [], fallen: [], akten: {}, mission: null, wissen: {}, letzte: {}, buero: p.buero,
      spaeh: sieht && S.phase === 'monat' ? (S.kiPlan?.[p.id] || (p.ready && p.plan) || {}).teams?.filter(t => t.s).map(t => ({ o: t.o, s: t.s })) : undefined });
    V.groups = S.groups?.map(({ mag, ...g }) => g); V.deals = S.deals?.filter(d => d.von === pid || d.an === pid); V.frei = S.frei?.filter(d => d.p === pid || d.fuer === pid); V.zusagen = S.zusagen?.filter(d => d.p === pid || d.fuer === pid);
    V.reports = { [pid]: S.reports[pid] || [] }; V.bedroht = E.bedroht(S, pid);
  } else if (S.parties) V.reports = {};
  return JSON.parse(JSON.stringify(V));
}
