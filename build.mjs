// Baut aus src/ eine einzige HTML-Datei: www/index.html. Aufruf: npm run build
import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'; import { createSign } from 'crypto';
const { build: BUILD, updateAdresse = '' } = JSON.parse(readFileSync('package.json', 'utf8')); // bei jedem Update um 1 erhöhen
const f = (pkg, name) => readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${name}-normal.woff2`).toString('base64');
const fonts = [400, 500, 600, 700].map(w => ['Inter', 'inter', w])
  .map(([fam, pkg, w]) => `@font-face{font-family:'${fam}';font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${f(pkg, w)}) format('woff2')}`).join('\n');
const r = await build({ entryPoints: ['src/app.jsx'], bundle: true, write: false, minify: true, format: 'iife', target: ['es2020', 'safari15', 'chrome87'], jsxFactory: 'h', jsxFragment: 'Fragment', loader: { '.js': 'js' }, legalComments: 'none' });
// Hintergrundmusik (nur als Teil des Spiels, die Datei selbst liegt nicht im öffentlichen Ordner)
const musik = existsSync('musik/hintergrund.m4a') ? readFileSync('musik/hintergrund.m4a').toString('base64') : ''; if (!musik) console.log('Achtung: musik/hintergrund.m4a fehlt, es läuft nur die eingebaute Musik');
const css = (await build({ entryPoints: ['src/style.css'], write: false, minify: true, target: ['safari15', 'chrome87'] })).outputFiles[0].text;
const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Politivo</title>
<meta name="claude:search" content="Politivo ist ein deutsches Politik-Strategiespiel fürs Handy, allein oder in der Lobby. Man führt eine echte oder eigene Partei Woche für Woche durch Wahlkampf, TV-Duell, Bundestagswahl, Koalition und Regierung. 800 simulierte Menschen reagieren auf Vorhaben und selbst geschriebene Aussagen. Dunkle, reduzierte Oberfläche mit Deutschlandkarte und dem Helfer Urni.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Politivo"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<style>${fonts}
${css}</style></head><body><div id="app"></div><script>window.POLITIVO_BUILD=${BUILD};window.POLITIVO_ADRESSE=${JSON.stringify(updateAdresse)};if(![].at)Array.prototype.at=function(i){return this[i<0?this.length+i:i]}</script>${musik ? `<script>window.POLITIVO_MUSIK="${musik}"</script>` : ''}<script>${r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
mkdirSync('www', { recursive: true }); writeFileSync('www/index.html', html); console.log('www/index.html', (html.length / 1024).toFixed(0) + ' KB');

// Unterschriebenes Update-Paket: update/version.txt und update/politivo.update auf den Update-Ordner im Netz legen
if (existsSync('schluessel/update-privat.pem')) {
  const kopf = `POLITIVO ${BUILD}\n`, sig = createSign('SHA256').update(kopf).update(html).sign(readFileSync('schluessel/update-privat.pem'), 'base64');
  mkdirSync('update', { recursive: true }); writeFileSync('update/politivo.update', kopf + sig + '\n' + html); writeFileSync('update/version.txt', String(BUILD)); writeFileSync('update/index.html', html);
  if (existsSync('ios/Politivo')) writeFileSync('ios/Politivo/politivo.update', kopf + sig + '\n' + html);
  console.log('update/ Version', BUILD);
}
