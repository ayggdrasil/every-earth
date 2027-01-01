// Records how many GitHub stars each source repository has in data/stars.json. Needs gh.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, root, repoOf } from './registry.mjs';

const { works, stars: old } = load(), repos = [...new Set(works.map(w => repoOf(w)?.toLowerCase()).filter(Boolean))].sort(), now = {};
const ask = list => new Promise((ok, no) => execFile('gh', ['api', '-X', 'GET', 'search/repositories', '-f', 'per_page=100', '-f', `q=${list.map(r => 'repo:' + r).join(' ')} fork:true`], { maxBuffer: 1e8 },
  (e, out) => e ? no(e) : ok(JSON.parse(out).items.forEach(r => now[r.full_name.toLowerCase()] = r.stargazers_count))));
const batches = []; for (let i = 0; i < repos.length; i += 12) batches.push(repos.slice(i, i + 12));
for (let i = 0; i < batches.length; i += 4) await Promise.all(batches.slice(i, i + 4).map(ask));
// A repository that no longer answers keeps the last number we saw.
const out = Object.fromEntries(repos.map(r => [r, now[r] ?? old[r]]).filter(([, n]) => n !== undefined));
writeFileSync(join(root, 'data/stars.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`${Object.keys(now).length} of ${repos.length} repositories answered`);
