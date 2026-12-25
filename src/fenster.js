// Politivo – großes Fenster am PC: Auf breiten Bildschirmen wächst alles mit, statt winzig zu bleiben. Dazu Tasten, die am PC stören oder fehlen
import { laden, sichern } from './speicher.js';

const KEY = 'politivo.groesse', PC = () => matchMedia('(min-width:980px) and (min-height:540px)').matches;
let eigen = 1, jetzt = 1; const W = document.documentElement;
export const STUFEN_G = [[.85, 'Klein'], [1, 'Normal'], [1.15, 'Groß'], [1.3, 'Riesig']];
export const groesse = () => eigen;
export function passen() {
  const b = innerWidth, h = innerHeight; let f = 1; if (PC()) { f = 1 + (Math.max(1, Math.min(b / 1440, h / 800, 2.8)) - 1) * .88; f = Math.max(.7, Math.min(f * eigen, b / 1080, h / 545)); } // unter 1080 mal 545 Punkte passt die PC-Ansicht nicht mehr
  f = Math.round(f * 100) / 100; if (f !== jetzt) { jetzt = f; W.style.zoom = f === 1 ? '' : f; } for (const [n, v] of [['--vh', h], ['--dvh', h], ['--vw', b]]) f === 1 ? W.style.removeProperty(n) : W.style.setProperty(n, v / 100 / f + 'px'); globalThis.dispatchEvent(new Event('politivo-groesse'));
}
export const breitePunkte = () => innerWidth / jetzt;
export function setGroesse(x) { eigen = Math.max(.7, Math.min(1.6, Math.round(x * 100) / 100)); sichern(KEY, eigen); passen(); }
export function rechteck(e) { const r = e.getBoundingClientRect(), z = jetzt === 1 ? 1 : (document.body.getBoundingClientRect().width / document.body.offsetWidth) || 1; return z === 1 ? r : { left: r.left / z, right: r.right / z, top: r.top / z, bottom: r.bottom / z, width: r.width / z, height: r.height / z }; } // Maße in der Einheit, in der auch CSS rechnet
export function fensterStart() {
  eigen = +laden(KEY) || 1; passen(); addEventListener('resize', passen);
  const vollbild = () => { const N = globalThis.PolitivoNative; if (N?.vollbild) N.vollbild(); else if (!globalThis.POLITIVO_PC && PC()) document.fullscreenElement ? document.exitFullscreen?.() : W.requestFullscreen?.().catch(() => {}); };
  addEventListener('keydown', e => { const k = e.key, c = e.ctrlKey || e.metaKey; if (k === 'F11') { e.preventDefault(); if (!e.repeat) vollbild(); } if (!PC()) return;
    if (c && (k === '+' || k === '=' || k === '-' || k === '0')) { e.preventDefault(); setGroesse(k === '0' ? 1 : eigen + (k === '-' ? -.05 : .05)); }
    if (globalThis.POLITIVO_PC && (k === 'F5' || c && /^[rpgfsu]$/i.test(k) || e.altKey && /^Arrow(Left|Right)$/.test(k) || k === 'F3' || k === 'F7')) e.preventDefault(); }); // Neu laden, Drucken und Suchen gehören in einen Browser, nicht ins Spiel
  addEventListener('wheel', e => { if (!e.ctrlKey || !PC()) return; e.preventDefault(); setGroesse(eigen + (e.deltaY > 0 ? -.05 : .05)); }, { passive: false });
  addEventListener('dragstart', e => e.preventDefault()); // sonst klebt beim Ziehen ein Bild am Mauszeiger
  addEventListener('mouseup', e => { if (e.button === 3 || e.button === 4) { e.preventDefault(); if (e.button === 3 && document.querySelector('.blatt')) dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); } }); // Zurück-Taste der Maus schließt das offene Blatt
  addEventListener('click', e => { if (e.detail > 0 && PC()) e.target.closest?.('button')?.blur(); }); // nach einem Mausklick soll die Leertaste anhalten und nicht noch einmal klicken
}
