// Asks every play and source address whether it is still there, and records what is missing in data/status.json.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { load, root } from './registry.mjs';

// 'ok', 'down', or null when the answer proves nothing (blocked, rate limited, sign-in wall).
export const verdict = code => code >= 200 && code < 400 ? 'ok' : [402, 404, 410, 451].includes(code) || code >= 500 ? 'down' : code ? null : 'down';
// Keeps the date a problem was first seen, and forgets it once the address answers again.
export function merge(old = {}, now, today) {
  const out = {};
  for (const k of ['play', 'source']) { const v = now[k] === null ? old[k] : now[k] === 'ok' ? undefined : now[k]; if (v) out[k] = v; }
  if (old.unsafe) out.unsafe = true; // only a person clears this
  return Object.keys(out).length ? { ...out, since: old.since ?? today } : undefined;
}
async function play(url) {
  for (let i = 0; i < 2; i++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'follow' }); r.body?.cancel(); const v = verdict(r.status); if (v !== 'down') return v; } catch {}
    await new Promise(r => setTimeout(r, 3000));
  }
  return 'down';
}
const source = url => new Promise(done => execFile('git', ['-c', 'credential.helper=', 'ls-remote', url, 'HEAD'], { timeout: 40000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } },
  (e, out, err) => done(!e ? 'ok' : /not found|could not read Username|Authentication failed/i.test(err) ? 'gone' : null)));

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { works, status } = load(), today = new Date().toISOString().slice(0, 10), queue = [...works], next = {};
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let w; (w = queue.shift());) next[w.id] = merge(status[w.id], { play: w.play ? await play(w.play) : 'ok', source: w.source ? await source(w.source) : 'ok' }, today);
  }));
  const out = Object.fromEntries(Object.entries(next).filter(([, v]) => v).sort(([a], [b]) => a < b ? -1 : 1));
  writeFileSync(join(root, 'data/status.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`${works.length} works checked, ${Object.keys(out).length} with a problem`);
  for (const [id, s] of Object.entries(out)) console.log(id, JSON.stringify(s));
}
