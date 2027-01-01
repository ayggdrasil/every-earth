import test from 'node:test';
import assert from 'node:assert/strict';
import { load, checkWork, km } from '../scripts/registry.mjs';
import { verdict, merge } from '../scripts/links.mjs';
import { allowed } from '../scripts/preserve.mjs';

const good = { title: 'Slop Seoul', city: 'Seoul', country: 'KR', lat: 37.5, lon: 127, by: { name: 'a' }, play: 'https://a.example/', added: '2027-01-01' };
test('the registry is valid', () => assert.deepEqual(load().errors, []));
test('a good work passes', () => assert.deepEqual(checkWork(good), []));
test('bad works are refused', () => {
  for (const bad of [{ country: 'Korea' }, { lat: 120 }, { lon: '127' }, { by: {} }, { play: 'http://a.example/' }, { play: 'javascript:alert(1)' }, { play: undefined }, { commit: 'abc' }, { note: { ko: '안녕' } }, { extra: 1 }])
    assert.ok(checkWork({ ...good, ...bad }).length, JSON.stringify(bad));
});
test('distance', () => assert.ok(Math.abs(km(37.5665, 126.978, 35.1796, 129.0756) - 325) < 5));
test('link verdicts', () => assert.deepEqual([200, 301, 403, 429, 404, 503, 0].map(verdict), ['ok', 'ok', null, null, 'down', 'down', 'down']));
test('status keeps the first date and clears on recovery', () => {
  assert.deepEqual(merge({ play: 'down', since: '2027-01-01' }, { play: 'down', source: 'ok' }, '2027-02-01'), { play: 'down', since: '2027-01-01' });
  assert.equal(merge({ play: 'down', since: '2027-01-01' }, { play: 'ok', source: 'ok' }, '2027-02-01'), undefined);
  assert.deepEqual(merge({ source: 'gone', since: '2027-01-01' }, { play: 'ok', source: null }, '2027-02-01'), { source: 'gone', since: '2027-01-01' });
});
test('copies are kept only where the licence allows it', () => {
  const w = { source: 'https://github.com/a/b', commit: 'a'.repeat(40), license: 'MIT' };
  assert.ok(allowed(w)); assert.ok(!allowed({ ...w, license: null })); assert.ok(!allowed({ ...w, preserve: false }));
});
