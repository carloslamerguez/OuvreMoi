// Assemble l'export web Expo (dist/) en UN seul fichier HTML autonome (aperçu navigateur) :
// le JS est intégré, les images/polices sont converties en data URI.
// Usage : node scripts/inline-web.mjs <dossier-export> <fichier-sortie.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const [dir, out] = process.argv.slice(2);
if (!dir || !out) {
  console.error('Usage : node scripts/inline-web.mjs <export> <sortie.html>');
  process.exit(1);
}

const MIME = { '.png': 'image/png', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const html = readFileSync(join(dir, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);

let js = scripts.map((src) => readFileSync(join(dir, src), 'utf8')).join('\n;\n');
js = js.replace(/"(\/assets\/[^"]+)"/g, (_, p) => {
  const mime = MIME[extname(p)] ?? 'application/octet-stream';
  return JSON.stringify(`data:${mime};base64,${readFileSync(join(dir, p)).toString('base64')}`);
});
js = js.replace(/<\/script/gi, '<\\/script');

const page = `<title>Carnet de pêche</title>
<meta name="theme-color" content="#0B0F14" />
<style>
  /* Aperçu de l'appli : une seule « application écran », thème sombre de l'appli. */
  :root { color-scheme: dark; --bg: #0B0F14; --frame: #05080B; }
  html, body { height: 100%; margin: 0; }
  body { overflow: hidden; background: var(--frame); color: #E8EEF4; -webkit-tap-highlight-color: transparent; }
  /* Sur grand écran : format téléphone centré. Sur iPhone : plein écran. */
  #root { display: flex; height: 100%; flex: 1; max-width: 430px; margin: 0 auto; background: var(--bg); }
  @media (min-width: 600px) { #root { height: min(932px, 100%); box-shadow: 0 0 0 1px #1E2833; } }
</style>
<noscript>JavaScript est nécessaire.</noscript>
<div id="root"></div>
<script>
  // Fichier unique hébergé tel quel : la navigation reste en mémoire et l'adresse de la page ne change
  // jamais, pour qu'un rechargement rouvre toujours l'appli.
  (function () {
    try {
      var keep = location.pathname + location.search + location.hash;
      ['pushState', 'replaceState'].forEach(function (m) {
        var orig = history[m].bind(history);
        history[m] = function (state, title) { return orig(state, title, keep); };
      });
    } catch (e) {}
  })();
</script>
<script>${js}</script>
`;
writeFileSync(out, page);
console.log(`${out} : ${(page.length / 1024 / 1024).toFixed(2)} Mo`);
