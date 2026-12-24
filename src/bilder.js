// Politivo – eigene Bilder für Parteien. Sie bleiben auf diesem Gerät und werden nie verschickt.
import { laden, sichern } from './speicher.js';
import { native } from './net.js';
let B = null; export const bilder = () => B ??= laden('politivo.bilder') || {};
export function setBild(key, url) { B = { ...bilder() }; if (url) B[key] = url; else delete B[key]; sichern('politivo.bilder', B); dispatchEvent(new CustomEvent('politivo-bild')); }
export const kannBild = () => !native() || !!native().bildWaehlen || !!native().dateiwahl; // ältere App-Hülle kann noch keine Bilder öffnen
// Bild aussuchen: in der App über Android, sonst über den Dateidialog. Gibt eine Daten-URL zurück oder null
export const waehleBild = () => new Promise(ok => {
  if (native()?.bildWaehlen) { globalThis.politivoBild = u => { globalThis.politivoBild = null; ok(u || null); }; native().bildWaehlen(); return; }
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const f = i.files[0]; if (!f) return ok(null); const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(f); }; i.click();
});
// Quadratisch zuschneiden: füllen oder ganz zeigen, mit Hintergrundfarbe
export const zuschnitt = (url, { fuellen, grund }) => new Promise((ok, nein) => { const b = new Image(); b.onload = () => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = grund; x.fillRect(0, 0, S, S); const bw = b.naturalWidth || S, bh = b.naturalHeight || S, f = (fuellen ? Math.max : Math.min)(S / bw, S / bh) * (fuellen ? 1 : .84), w = bw * f, h = bh * f; x.imageSmoothingQuality = 'high'; x.drawImage(b, (S - w) / 2, (S - h) / 2, w, h); ok(c.toDataURL('image/jpeg', .9)); }; b.onerror = () => nein(new Error('Bild')); b.src = url; });
