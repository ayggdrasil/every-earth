// Reads every earths/<earth>/*.json file, checks it, and returns one registry.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const root = new URL('..', import.meta.url).pathname;
export const OPEN = /^(MIT|ISC|Apache-2\.0|BSD-[23]-Clause|MPL-2\.0|CC0-1\.0|CC-BY(-SA)?-4\.0|Unlicense|0BSD|(A|L)?GPL-[23]\.0(-only|-or-later)?)$/;
const read = p => JSON.parse(readFileSync(join(root, p), 'utf8'));
const https = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const colour = /^#[0-9a-f]{6}$/;
const LOOK = ['ground', 'ink', 'ocean', 'land', 'built', 'tower', 'empty'];
const FIELDS = ['title', 'city', 'country', 'lat', 'lon', 'by', 'play', 'source', 'license', 'commit', 'note', 'years', 'scope', 'reaction', 'added', 'preserve'];

export function checkWork(w) {
  const e = [];
  const text = (k, max) => { if (typeof w[k] !== 'string' || !w[k].trim() || w[k].length > max) e.push(`"${k}" must be text of 1 to ${max} characters`); };
  text('title', 80); text('city', 80);
  if (!/^[A-Z]{2}$/.test(w.country)) e.push('"country" must be a two-letter code such as "KR"');
  if (typeof w.lat !== 'number' || Math.abs(w.lat) > 90) e.push('"lat" must be a number from -90 to 90');
  if (typeof w.lon !== 'number' || Math.abs(w.lon) > 180) e.push('"lon" must be a number from -180 to 180');
  if (!w.by?.name) e.push('"by.name" must name the maker');
  if (w.by?.url !== undefined && !https(w.by.url)) e.push('"by.url" must be an https address');
  for (const k of ['play', 'source']) if (w[k] !== undefined && !https(w[k])) e.push(`"${k}" must be an https address`);
  if (!w.play && !w.source) e.push('needs "play" or "source"');
  if (w.license !== undefined && w.license !== null && typeof w.license !== 'string') e.push('"license" must be an SPDX id such as "MIT", or null');
  if (w.commit !== undefined && !/^[0-9a-f]{40}$/.test(w.commit)) e.push('"commit" must be a full 40-character commit id');
  if (w.preserve !== undefined && typeof w.preserve !== 'boolean') e.push('"preserve" must be true or false');
  if (w.note !== undefined && (typeof w.note !== 'object' || !w.note?.en || Object.values(w.note).some(n => typeof n !== 'string' || n.length > 200))) e.push('"note" needs an "en" line, each line up to 200 characters');
  if (!/^\d{4}-\d\d-\d\d$/.test(w.added)) e.push('"added" must be a date such as "2027-01-01"');
  if (w.years !== undefined && !(Array.isArray(w.years) && w.years.length === 2 && w.years.every(y => Number.isInteger(y) && y !== 0 && y >= -10000 && y <= 2100) && w.years[0] <= w.years[1])) e.push('"years" must be the first and last year shown, such as [79, 79] or [-575, -575] for 575 BC');
  if (w.reaction !== undefined) { const r = w.reaction ?? {}; if (!Number.isInteger(r.count) || r.count < 1 || !['views', 'players', 'likes', 'points'].includes(r.unit) || !r.on || typeof r.on !== 'string' || !https(r.url) || !/^\d{4}-\d\d-\d\d$/.test(r.seen)) e.push('"reaction" needs a whole "count", a "unit" (views, players, likes or points), "on", an https "url" that shows the number, and the date "seen"'); }
  if (w.scope !== undefined && w.scope !== 'landmark') e.push('"scope" can only be "landmark", for one building or site rather than a city');
  if (/NAME OF THE WORK|WHERE-IT-OPENS|MAKER/.test(JSON.stringify([w.title, w.by, w.play, w.source]))) e.push('replace the words in capitals, or delete the lines you do not need');
  for (const k of Object.keys(w)) if (!FIELDS.includes(k)) e.push(`unknown field "${k}"`);
  return e;
}

// 'owner/name' of a GitHub source, or null.
export const repoOf = w => /^https:\/\/github\.com\/([^/]+\/[^/]+?)(?:\.git)?\/?$/.exec(w.source ?? '')?.[1] ?? null;

export function km(a, b, c, d) {
  const r = Math.PI / 180, s = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}

export function load() {
  const errors = [], earths = [], works = [], ids = new Map(), plays = new Map();
  for (const dir of readdirSync(join(root, 'earths')).sort()) {
    if (!existsSync(join(root, 'earths', dir, 'earth.json'))) { errors.push(`earths/${dir}: no earth.json`); continue; }
    const earth = read(`earths/${dir}/earth.json`);
    if (!/^\d{3}$/.test(earth.number) || !dir.startsWith(earth.number + '-')) errors.push(`earths/${dir}: the folder must start with its three-digit "number"`);
    if (earths.some(e => e.number === earth.number)) errors.push(`earths/${dir}: Earth-${earth.number} already exists`);
    for (const k of ['name', 'rule']) if (!earth[k]?.en) errors.push(`earths/${dir}: "${k}.en" is missing`);
    for (const k of LOOK) if (!colour.test(earth.look?.[k])) errors.push(`earths/${dir}: "look.${k}" must be a colour such as "#1d6fd8"`);
    earths.push({ dir, ...earth });
    for (const f of readdirSync(join(root, 'earths', dir)).sort()) {
      if (f === 'earth.json') continue;
      const at = `earths/${dir}/${f}`, id = f.replace(/\.json$/, '');
      if (!/^[a-z]{2}-[a-z0-9-]+\.json$/.test(f)) { errors.push(`${at}: name the file like kr-seoul-my-city.json`); continue; }
      let w; try { w = read(at); } catch (e) { errors.push(`${at}: not valid JSON (${e.message})`); continue; }
      errors.push(...checkWork(w).map(e => `${at}: ${e}`));
      if (earth.timeline && !w.years) errors.push(`${at}: a work on Earth-${earth.number} must name its "years"`);
      if (w.country && !f.startsWith(w.country.toLowerCase() + '-')) errors.push(`${at}: the file name must start with "${w.country.toLowerCase()}-"`);
      if (ids.has(id)) errors.push(`${at}: same file name as ${ids.get(id)}`);
      if (w.play && plays.has(w.play)) errors.push(`${at}: same play address as ${plays.get(w.play)}`);
      ids.set(id, at); if (w.play) plays.set(w.play, at);
      works.push({ id, earth: earth.number, ...w });
    }
  }
  const major = read('data/major-cities.json').map(([en, ko, country, lat, lon, pop]) => ({ en, ko, country, lat, lon, pop }));
  return { errors, earths, works, major, status: read('data/status.json'), stars: read('data/stars.json') };
}
