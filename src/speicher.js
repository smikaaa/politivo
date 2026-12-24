// Politivo – Speichern auf dem Gerät. In der App in eigenen Dateien, im Browser im Speicher der Seite
import { native } from './net.js';
export const laden = k => { try { const N = native(); return JSON.parse(N?.lesen ? N.lesen(k) || 'null' : localStorage.getItem(k)); } catch { return null; } };
export const sichern = (k, v) => { try { const N = native(), x = v == null ? null : JSON.stringify(v); if (N?.schreiben) N.schreiben(k, x || ''); else if (x == null) localStorage.removeItem(k); else localStorage.setItem(k, x); } catch { /* Speicher gesperrt: dann eben ohne */ } };
