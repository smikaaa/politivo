// Politivo – Verbindungen zwischen den Handys.
// Internet: WebRTC über PeerJS (nur die Vermittlung läuft über einen Server, das Spiel direkt zwischen den Handys).
// WLAN: Die Android-App des Gastgebers startet einen kleinen Server, alle anderen spielen per QR-Code im Browser.
import { Peer } from 'peerjs';

const PREFIX = 'politivo-v2-';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const neuerCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

const peerOpts = () => ({ debug: 0, ...(globalThis.POLITIVO_PEER || {}) }); // eigener Vermittlungsserver: window.POLITIVO_PEER = { host, port, path, secure }
export const native = () => globalThis.PolitivoNative || null;
export const BUILD = globalThis.POLITIVO_BUILD || 0;
export const kannWebRTC = () => typeof RTCPeerConnection !== 'undefined' && !globalThis.POLITIVO_OHNE_LOBBY;

// ---------- Gastgeber ----------
export class HostNet {
  constructor(code, cb) { this.code = code; this.cb = cb; this.conns = new Map(); this.zu = false; this.online = 'start'; this.lan = null; this.zuletzt = new Map(); this.openPeer(0); this.openLan(); this.puls = setInterval(() => this.herz(), 4000); }
  herz() { const j = Date.now(); if (j - (this.herzZeit || j) > 9000) { this.herzZeit = j; for (const c of this.conns.keys()) this.zuletzt.set(c, j); return; } this.herzZeit = j; for (const [cid, c] of [...this.conns]) if (j - (this.zuletzt.get(cid) || j) > 15000) { this.conns.delete(cid); this.zuletzt.delete(cid); try { c.close(); } catch { /* schon weg */ } this.cb.weg(cid); } }
  openPeer(n) {
    if (this.zu || !kannWebRTC()) { this.setOnline('aus'); return; }
    const peer = this.peer = new Peer(PREFIX + this.code, peerOpts());
    peer.on('open', () => this.setOnline('an'));
    peer.on('connection', c => {
      const cid = 'i' + c.connectionId;
      c.on('open', () => { this.conns.set(cid, { send: s => c.send(s), close: () => c.close() }); this.send(cid, { t: 'wer' }); });
      c.on('data', d => { if (!this.conns.has(cid)) this.conns.set(cid, { send: s => c.send(s), close: () => c.close() }); this.rx(cid, d); });
      const weg = () => { if (this.conns.delete(cid)) this.cb.weg(cid); };
      c.on('close', weg); c.on('error', weg);
      c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') weg(); });
    });
    const nochmal = () => { if (this.zu) return; this.setOnline('weg'); clearTimeout(this.t); this.t = setTimeout(() => { if (this.zu) return; if (peer.destroyed) this.openPeer(n + 1); else if (peer.disconnected) peer.reconnect(); }, Math.min(15000, 1500 * (n + 1))); };
    peer.on('disconnected', nochmal);
    peer.on('error', e => { if (e.type === 'unavailable-id' || ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { this.fehler = e.type; if (e.type === 'unavailable-id') peer.destroy(); nochmal(); } });
  }
  setOnline(x) { if (this.online !== x) { this.online = x; this.cb.status(); } }
  openLan() {
    const N = native(); if (!N?.startServer) return;
    let info; try { info = JSON.parse(N.startServer(this.code)); } catch { return; }
    if (!info.ok || !info.ips.length) { this.lan = null; this.cb.status(); return; }
    const ws = this.ws = new WebSocket(`ws://127.0.0.1:${info.port}/host?key=${info.key}`);
    ws.onopen = () => { this.lan = { url: `http://${info.ips[0]}:${info.port}`, ips: info.ips, port: info.port }; this.cb.status(); };
    ws.onmessage = e => {
      const i = e.data.indexOf('\n'), cid = 'w' + e.data.slice(0, i), body = e.data.slice(i + 1);
      if (body === '_auf') { this.conns.set(cid, { send: s => ws.readyState === 1 && ws.send(cid.slice(1) + '\n' + s), close: () => {} }); this.send(cid, { t: 'wer' }); }
      else if (body === '_zu') { if (this.conns.delete(cid)) this.cb.weg(cid); } else this.rx(cid, body);
    };
    ws.onclose = () => { this.lan = null; for (const cid of [...this.conns.keys()]) if (cid[0] === 'w') { this.conns.delete(cid); this.cb.weg(cid); } this.cb.status(); if (!this.zu) setTimeout(() => !this.zu && this.openLan(), 2500); };
  }
  rx(cid, d) { this.zuletzt.set(cid, Date.now()); if (typeof d !== 'string' || d.length > 60000) return; let m; try { m = JSON.parse(d); } catch { return; } if (m.t === 'ping') return this.send(cid, { t: 'pong' }); this.cb.msg(cid, m); }
  send(cid, o) { const c = this.conns.get(cid); if (c) try { c.send(JSON.stringify(o)); } catch { /* Verbindung schließt gerade */ } }
  close() { this.zu = true; clearTimeout(this.t); clearInterval(this.puls); this.peer?.destroy(); this.ws?.close(); native()?.stopServer?.(); }
}

// ---------- Mitspieler ----------
// ziel: { code } für Internet oder { ws: 'ws://…/play' } für WLAN
export class GuestNet {
  constructor(ziel, cb) { this.ziel = ziel; this.cb = cb; this.zu = false; this.n = 0; this.auf(); this.puls = setInterval(() => this.herz(), 4000); this.wach = () => { if (document.visibilityState === 'visible') this.herz(true); }; document.addEventListener('visibilitychange', this.wach); }
  status(s, info) { if (this.st !== s) { this.st = s; this.cb.status(s, info); } }
  auf() {
    if (this.zu) return; this.trenn(); this.status(this.war ? 'wieder' : 'verbinde'); const nr = ++this.n; this.seit = Date.now();
    const ok = send => { if (nr !== this.n) return; this.sendRaw = send; this.letzte = Date.now(); this.war = true; this.versuch = 0; this.status('da'); this.cb.auf(); };
    const rx = d => { this.letzte = Date.now(); let m; try { m = JSON.parse(d); } catch { return; } if (m.t !== 'pong') this.cb.msg(m); };
    const zu = grund => { if (nr === this.n) this.spaeter(grund); };
    if (this.ziel.ws) {
      const ws = new WebSocket(this.ziel.ws); this.stop = () => { ws.onclose = null; ws.close(); };
      ws.onopen = () => ok(s => ws.send(s)); ws.onmessage = e => rx(e.data); ws.onclose = () => zu('weg');
    } else {
      const peer = new Peer(peerOpts()); this.stop = () => peer.destroy();
      peer.on('open', () => { const c = peer.connect(PREFIX + this.ziel.code, { reliable: true }); c.on('open', () => ok(s => c.send(s))); c.on('data', rx); c.on('close', () => zu('weg')); c.on('error', () => zu('weg')); });
      peer.on('error', e => { if (e.type === 'peer-unavailable') zu('keine'); else if (!this.sendRaw) zu('netz'); });
    }
  }
  spaeter(grund) {
    this.trenn(); if (this.zu) return; this.versuch = (this.versuch || 0) + 1;
    if (!this.war && (grund === 'keine' || this.versuch >= 4)) { this.status('fehler', grund); return; }
    this.status(this.war ? 'wieder' : 'verbinde'); clearTimeout(this.t); this.t = setTimeout(() => this.auf(), Math.min(8000, 1200 * this.versuch));
  }
  herz(sofort) {
    if (this.zu) return;
    if (!this.sendRaw) { if (Date.now() - this.seit > 15000 && this.st !== 'fehler') this.spaeter('netz'); return; }
    if (Date.now() - this.letzte > 13000) return this.spaeter('weg');
    this.send({ t: 'ping' }); if (sofort) setTimeout(() => { if (this.sendRaw && Date.now() - this.letzte > 3000) this.spaeter('weg'); }, 3200);
  }
  trenn() { clearTimeout(this.t); this.sendRaw = null; const s = this.stop; this.stop = null; try { s?.(); } catch { /* egal */ } }
  send(o) { if (!this.sendRaw) return false; try { this.sendRaw(JSON.stringify(o)); return true; } catch { return false; } }
  close() { this.zu = true; this.n++; clearInterval(this.puls); document.removeEventListener('visibilitychange', this.wach); this.trenn(); }
}
