// Builds dist/index.html: one self-contained page with the registry and the globe inside.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import { load, root, km, repoOf } from './registry.mjs';

const { errors, earths, works, major, status, stars } = load();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const atlas = s => JSON.parse(readFileSync(join(root, `node_modules/world-atlas/countries-${s}.json`), 'utf8'));
const lands = feature(atlas('50m'), 'countries').features;
const korean = JSON.parse(readFileSync(join(root, 'data/korean-names.json'), 'utf8'));
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));

// One place per city: a major city takes every work within 45 km, other works group by city name.
const places = major.map(m => ({ ...m, major: true, works: [] }));
for (const w of works) {
  const old = earths.find(e => e.number === w.earth).timeline; // Pompeii is not Naples: on a timeline only the same name counts
  let best, near = 45; // a landmark belongs to a major city only when it is really in it, or says it is
  for (const p of places) if (p.major && (!old || p.en === w.city)) { const d = km(w.lat, w.lon, p.lat, p.lon); if (d < near && (!w.scope || d < 15 || p.en === w.city)) { near = d; best = p; } }
  best ??= places.find(p => !p.major && p.country === w.country && p.en === w.city && km(w.lat, w.lon, p.lat, p.lon) < 45);
  if (!best) places.push(best = { en: w.city, ko: korean[w.city] ?? w.city, country: w.country, lat: w.lat, lon: w.lon, pop: 0, works: [] });
  best.works.push(w);
}
for (const p of places) {
  if (!p.works.length) continue;
  p.land = lands.find(l => geoContains(l, [p.lon, p.lat]))?.id;
  p.works.forEach(w => { w.status = status[w.id]; w.stars = stars[repoOf(w)?.toLowerCase()]; delete w.added; delete w.commit; });
}
const js = (await build({ entryPoints: [join(root, 'site/app.js')], bundle: true, minify: true, format: 'iife', write: false, legalComments: 'none' })).outputFiles[0].text;
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c');
const html = readFileSync(join(root, 'site/index.html'), 'utf8')
  .replace('/*css*/', () => readFileSync(join(root, 'site/style.css'), 'utf8'))
  .replace('/*data*/', () => safe({ earths, places, ...config, atlas: atlas('110m') }))
  .replace('/*js*/', () => js.replace(/<\/script/g, '<\\/script'));
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);
console.log(`dist/index.html, ${(html.length / 1024).toFixed(0)} KB, ${works.length} works, ${places.length} places`);
