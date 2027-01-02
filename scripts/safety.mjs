// Looks every address up in two public blocklists that need no account: Cloudflare's malware-blocking DNS and the OpenPhish community feed.
// A hit is recorded in data/status.json as "unsafe", which takes the links off the globe until a person removes that line.
import { writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, root } from './registry.mjs';

const FEED = 'https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt';
// On these hosts many strangers share one domain, so one bad page says nothing about the others.
const SHARED = new Set(['github.com', 'x.com', 'claude.ai', 'huggingface.co', 'sketchfab.com', 'superspl.at', 'news.ycombinator.com', 'www.threads.com', 'dev.to', 'raw.githack.com', 'sites.google.com']);
const parse = u => { try { return new URL(u); } catch { return null; } };
const bare = h => h.replace(/^www\./, '');

export const addresses = w => [w.play, w.source, w.by?.url, w.reaction?.url].filter(u => typeof u === 'string' && parse(u)?.protocol === 'https:');
export function inFeed(url, feed) {
  const u = parse(url); if (!u) return false;
  return feed.some(f => { f = parse(f); return f && bare(f.hostname) === bare(u.hostname) && (!SHARED.has(u.hostname) || (f.pathname.length > 1 && u.pathname.startsWith(f.pathname))); });
}
async function again(job) { for (let i = 0; ; i++) try { return await job(); } catch (e) { if (i === 2) throw e; await new Promise(r => setTimeout(r, 1500)); } }
const blocked = host => again(async () => {
  const r = await fetch(`https://security.cloudflare-dns.com/dns-query?type=A&name=${encodeURIComponent(host)}`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`DNS lookup answered ${r.status}`);
  return ((await r.json()).Answer ?? []).some(a => a.data === '0.0.0.0');
});
export async function pool(items, size, job) { const q = [...items]; await Promise.all(Array.from({ length: size }, async () => { while (q.length) await job(q.shift()); })); }

// Returns the listed ones among the given addresses. Throws rather than calling something safe that it could not look up.
export async function listed(urls) {
  if (!await blocked('malware.testcategory.com')) throw new Error('the DNS blocklist did not catch its own test address');
  const feed = await again(async () => { const r = await fetch(FEED, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`feed answered ${r.status}`); return (await r.text()).split('\n').map(s => s.trim()).filter(parse); });
  if (feed.length < 20) throw new Error('the phishing feed is empty');
  const hosts = new Set(urls.map(u => parse(u)?.hostname).filter(Boolean)), bad = new Set();
  await pool(hosts, 12, async h => { if (await blocked(h)) bad.add(h); });
  return new Set(urls.filter(u => bad.has(parse(u)?.hostname) || inFeed(u, feed)));
}
const landing = async u => { try { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); r.body?.cancel(); return r.url; } catch { return u; } };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { works, status } = load(), all = new Map(works.map(w => [w.id, addresses(w)]));
  await pool(works.filter(w => w.play), 25, async w => { all.get(w.id).push(await landing(w.play)); }); // an address can be sold and sent elsewhere
  const bad = await listed([...new Set([...all.values()].flat())]), today = new Date().toISOString().slice(0, 10), fresh = [];
  for (const [id, urls] of all) if (urls.some(u => bad.has(u)) && !status[id]?.unsafe) { status[id] = { ...status[id], unsafe: true, since: status[id]?.since ?? today }; fresh.push(id); }
  if (fresh.length) writeFileSync(join(root, 'data/status.json'), JSON.stringify(Object.fromEntries(Object.entries(status).sort(([a], [b]) => a < b ? -1 : 1)), null, 2) + '\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `unsafe=${fresh.join(' ')}\n`);
  console.log(`${works.length} works looked up, ${fresh.length} newly unsafe${fresh.length ? ': ' + fresh.join(' ') : ''}`);
}
