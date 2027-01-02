import test from 'node:test';
import assert from 'node:assert/strict';
import { load, checkWork, km } from '../scripts/registry.mjs';
import { verdict, merge } from '../scripts/links.mjs';
import { ages, inAge, ageSpan, span } from '../site/ages.js';
import { ranked } from '../site/rank.js';
import { inFeed, addresses } from '../scripts/safety.mjs';
import { guard } from '../scripts/guard.mjs';
import { allowed } from '../scripts/preserve.mjs';

const good = { title: 'Slop Seoul', city: 'Seoul', country: 'KR', lat: 37.5, lon: 127, by: { name: 'a' }, play: 'https://a.example/', added: '2027-01-01' };
test('the registry is valid', () => assert.deepEqual(load().errors, []));
test('a good work passes', () => assert.deepEqual(checkWork(good), []));
test('bad works are refused', () => {
  for (const bad of [{ country: 'Korea' }, { lat: 120 }, { lon: '127' }, { by: {} }, { play: 'http://a.example/' }, { play: 'javascript:alert(1)' }, { play: undefined }, { commit: 'abc' }, { note: { ko: '안녕' } }, { extra: 1 }, { scope: 'city' }, { reaction: { count: 5 } }, { reaction: { count: 5, unit: 'views', on: 'X', url: 'http://x.com/', seen: '2027-01-02' } }, { title: 'NAME OF THE WORK' }, { source: 'https://github.com/MAKER/REPOSITORY' }])
    assert.ok(checkWork({ ...good, ...bad }).length, JSON.stringify(bad));
});
test('a landmark passes', () => assert.deepEqual(checkWork({ ...good, scope: 'landmark' }), []));
test('distance', () => assert.ok(Math.abs(km(37.5665, 126.978, 35.1796, 129.0756) - 325) < 5));
test('link verdicts', () => assert.deepEqual([200, 301, 403, 429, 402, 404, 503, 0].map(verdict), ['ok', 'ok', null, null, 'down', 'down', 'down', 'down']));
test('status keeps the first date and clears on recovery', () => {
  assert.deepEqual(merge({ play: 'down', since: '2027-01-01' }, { play: 'down', source: 'ok' }, '2027-02-01'), { play: 'down', since: '2027-01-01' });
  assert.equal(merge({ play: 'down', since: '2027-01-01' }, { play: 'ok', source: 'ok' }, '2027-02-01'), undefined);
  assert.deepEqual(merge({ source: 'gone', since: '2027-01-01' }, { play: 'ok', source: null }, '2027-02-01'), { source: 'gone', since: '2027-01-01' });
});
test('copies are kept only where the licence allows it', () => {
  const w = { source: 'https://github.com/a/b', commit: 'a'.repeat(40), license: 'MIT' };
  assert.ok(allowed(w)); assert.ok(!allowed({ ...w, license: null })); assert.ok(!allowed({ ...w, preserve: false }));
});
test('time slices join up and never widen towards today', () => {
  for (let i = 1; i < ages.length; i++) { assert.equal(ages[i][0], ages[i - 1][1]); const wide = ([a, b]) => b - (a === 1 ? 0 : a) - (b === 1 ? 1 : 0); assert.ok(wide(ages[i]) <= wide(ages[i - 1]), String(ages[i])); }
});
test('a work falls in every slice it touches', () => {
  const hit = y => ages.filter(a => inAge({ years: y }, a)).map(a => a[0]);
  assert.deepEqual(hit([79, 79]), [1]); assert.deepEqual(hit([-49, -49]), [-1000]); assert.deepEqual(hit([1950, 1960]), [1950, 1960]); assert.deepEqual(hit([1500, 1500]), [1500]);
});
test('years read well', () => {
  assert.equal(ageSpan([-1000, 1], 'en'), '1000 to 1 BC'); assert.equal(ageSpan([-3000, -1000], 'ko'), '기원전 3000~1001년');
  assert.equal(span([-575, -575], 'ko'), '기원전 575년'); assert.equal(span([79, 79], 'en'), 'AD 79'); assert.equal(ageSpan([1950, 1960], 'ko'), '1950~1959년');
});
test('ranking: most stars first, ties share a place, no count comes last', () => {
  assert.deepEqual(ranked([{ title: 'a' }, { title: 'b', stars: 0 }, { title: 'c', stars: 9 }, { title: 'd', stars: 9 }, { title: 'e', stars: 2 }]).map(r => r.w.title + r.place), ['c1', 'd1', 'e3', 'anull', 'bnull']);
  const r = (count, unit) => ({ reaction: { count, unit } });
  assert.deepEqual(ranked([{ title: 'seen', ...r(4000, 'views') }, { title: 'played', ...r(4000, 'players') }, { title: 'starred', stars: 9 }]).map(x => x.w.title), ['played', 'starred', 'seen']);
});
test('blocklist: whole site, but only the same page on a shared host', () => {
  const feed = ['https://bad.example/login', 'https://github.com/evil/kit'];
  assert.ok(inFeed('https://www.bad.example/', feed)); assert.ok(inFeed('https://github.com/evil/kit/tree', feed));
  assert.ok(!inFeed('https://github.com/good/city', feed)); assert.ok(!inFeed('https://notbad.example/', feed));
});
test('an unsafe mark stays until a person clears it', () => assert.ok(merge({ unsafe: true, since: '2027-01-01' }, { play: 'ok', source: 'ok' }, '2027-02-01').unsafe));
const visit = async (files, entry, extra = {}) => {
  const sent = [], gh = (m, path, body) => {
    if (m !== 'GET') { sent.push([m, path, body]); return {}; }
    if (path.includes('/pulls?')) return [{ number: 7, author_association: 'NONE', head: { sha: 'abc' }, ...extra }];
    if (path.endsWith('/status')) return { statuses: [] };
    if (path.includes('/files?')) return files;
    if (path.includes('/contents/')) return { content: Buffer.from(JSON.stringify(entry)).toString('base64') };
    return [];
  };
  await guard(gh, 'o/r', async urls => new Set(urls.filter(u => u.includes('bad')))); return sent;
};
const city = { filename: 'earths/001-real/kr-seoul-a.json', status: 'added' }, state = sent => sent.at(-1)[2].state;
test('guard: a plain new city passes without a comment', async () => { const s = await visit([city], good); assert.equal(s.length, 1); assert.equal(state(s), 'success'); });
test('guard: code, edited entries and listed addresses are flagged', async () => {
  for (const [f, w] of [[[city, { filename: 'site/app.js', status: 'modified' }], good], [[{ ...city, status: 'modified' }], good], [[{ ...city, status: 'renamed', previous_filename: 'site/app.js' }], good], [[city], { ...good, play: 'https://bad.example/' }]]) {
    const s = await visit(f, w); assert.equal(state(s), 'failure'); assert.ok(s.some(([, p]) => p.endsWith('/comments')) && s.some(([, p]) => p.endsWith('/labels')));
  }
  const s = await visit([{ filename: 'x`@gun\n](http://e)', status: 'added' }], good); assert.ok(!/@|\]\(/.test(s[0][2].body));
});
test('guard: the owner is left alone', async () => assert.equal((await visit([{ filename: 'site/app.js', status: 'modified' }], good, { author_association: 'OWNER' })).length, 0));
