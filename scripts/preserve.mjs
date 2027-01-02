// Keeps a copy of each openly licensed work, so a city survives when its repository is deleted.
// Usage: node scripts/preserve.mjs [id ...]   Needs git and an authenticated gh. Copies go to the "archive" release.
// Without an id it takes every work whose licence allows copies, except those with "preserve": false.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, OPEN } from './registry.mjs';

const MAX = 1.9e9; // a release file may not pass 2 GB
export const allowed = w => Boolean(w.source && w.commit && w.license && OPEN.test(w.license) && w.preserve !== false);
export const fileName = w => `earth-${w.earth}--${w.id}--${w.commit.slice(0, 8)}.tar.gz`;
export function pack(w, dir) {
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  git('init', '-q', '--bare', 'repo.git'); const at = ['--git-dir', join(dir, 'repo.git')];
  git(...at, 'fetch', '-q', '--depth', '1', w.source, w.commit);
  const out = join(dir, fileName(w));
  git(...at, 'archive', '--format=tar.gz', `--prefix=${w.id}/`, '-o', out, w.commit);
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' });
  const only = process.argv.slice(2), { works } = load();
  let have; try { have = JSON.parse(gh('release', 'view', 'archive', '--json', 'assets')).assets.map(a => a.name); }
  catch { gh('release', 'create', 'archive', '--title', 'Archive', '--notes', 'Copies of openly licensed works, each under its own licence, kept in case the original disappears.'); have = []; }
  const failed = [];
  for (const w of works.filter(w => allowed(w) && (!only.length || only.includes(w.id)))) {
    if (have.some(n => n.endsWith(`--${w.commit.slice(0, 8)}.tar.gz`))) continue; // several works can share one repository
    const dir = mkdtempSync(join(tmpdir(), 'keep-'));
    try { const f = pack(w, dir), mb = statSync(f).size / 1e6; if (mb * 1e6 > MAX) throw new Error(`too large, ${mb.toFixed(0)} MB`); gh('release', 'upload', 'archive', f); have.push(fileName(w)); console.log(`kept ${w.id}, ${mb.toFixed(1)} MB`); }
    catch (e) { failed.push(w.id); console.error(`${w.id}: ${String(e.stderr || e.message).trim()}`); }
    finally { rmSync(dir, { recursive: true, force: true }); }
  }
  if (failed.length) process.exit(1);
}
