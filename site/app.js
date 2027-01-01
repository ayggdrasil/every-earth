import * as T from 'three';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';

const $ = id => document.getElementById(id);
const { earths, places, repo, atlas } = JSON.parse($('data').textContent);
const lands = feature(atlas, atlas.objects.countries).features;
const borders = mesh(atlas, atlas.objects.countries, (a, b) => a !== b);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* words */
const josa = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 ? '이' : '가' : '이(가)'; };
const W = {
  en: { lang: '한국어', of: (n, c) => `of ${n} major cities built`, lands: (l, w) => `${w} works in ${l} countries and territories`, q: 'Find a city', built: n => `Built (${n})`, empty: n => `Still empty (${n})`, works: n => n > 1 ? `${n} works` : '', back: 'All cities', by: 'By', open: 'Open city', src: 'Source', lic: l => l ? `${l} licence` : 'No licence stated, so link only', gone: 'The source repository has disappeared.', down: 'The site did not answer at the last check.', none: (c, e) => `Nobody has put ${c} on Earth-${e} yet.`, claim: 'Add this city', add: 'Add another version', also: 'The same city on other Earths', nothing: 'No city matches.' },
  ko: { lang: 'English', of: n => `/ 주요 도시 ${n}곳`, lands: (l, w) => `${l}개 나라와 지역, 작품 ${w}개`, q: '도시 찾기', built: n => `지어진 도시 (${n})`, empty: n => `비어 있는 도시 (${n})`, works: n => n > 1 ? `작품 ${n}개` : '', back: '도시 목록', by: '만든 이', open: '도시 들어가기', src: '소스 코드', lic: l => l ? `${l} 라이선스` : '라이선스 표기가 없어 링크만 둡니다', gone: '소스 저장소가 사라졌습니다.', down: '지난 점검 때 사이트가 응답하지 않았습니다.', none: (c, e) => `Earth-${e}에는 아직 ${c}${josa(c)} 없습니다.`, claim: '이 도시 등록하기', add: '다른 버전 등록하기', also: '다른 지구의 같은 도시', nothing: '맞는 도시가 없습니다.' }
};
let lang = (navigator.language || 'en').startsWith('ko') ? 'ko' : 'en';
try { lang = localStorage.getItem('lang') || lang; } catch {}
const t = () => W[lang], say = o => o?.[lang] || o?.en || '';
const nameOf = p => p[lang] || p.en;
const land = c => { try { return new Intl.DisplayNames([lang], { type: 'region' }).of(c); } catch { return c; } };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* state */
let cur = Math.max(0, earths.findIndex(e => '#earth-' + e.number === location.hash));
let picked = null, tab = 'built';
const on = (p, e = earths[cur]) => p.works.filter(w => w.earth === e.number);

/* globes */
const canvas = $('globe');
const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 60);
scene.add(new T.HemisphereLight(0xffffff, 0xb8c4d6, 2.1));
const sun = new T.DirectionalLight(0xffffff, 1.7); sun.position.set(-3, 4, 5); scene.add(sun);

const spot = (lat, lon, r = 1) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return new T.Vector3(Math.cos(a) * Math.cos(o) * r, Math.sin(a) * r, -Math.cos(a) * Math.sin(o) * r); };
const ball = new T.SphereGeometry(1, 96, 64), box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), dot = new T.CircleGeometry(1, 12);
const up = new T.Vector3(0, 1, 0), front = new T.Vector3(0, 0, 1);

function paint(earth) {
  const c = document.createElement('canvas'), w = c.width = Math.min(4096, gl.capabilities.maxTextureSize); c.height = w / 2;
  const x = c.getContext('2d'), L = earth.look;
  const path = geoPath(geoEquirectangular().translate([w / 2, w / 4]).scale(w / 2 / Math.PI).precision(.2), x);
  const lit = new Set(places.filter(p => p.land && on(p, earth).length).map(p => p.land));
  x.fillStyle = L.ocean; x.fillRect(0, 0, w, w / 2);
  for (const f of lands) { x.beginPath(); path(f); x.fillStyle = f.id && lit.has(f.id) ? L.built : L.land; x.fill(); }
  x.beginPath(); path(borders); x.strokeStyle = L.ocean; x.globalAlpha = .45; x.lineWidth = w / 2600; x.stroke();
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
// Every built city is a clump of towers, every missing one a flat dot.
const plan = [[0, 0, 1], [1.15, .2, .62], [-1.1, .35, .74], [.25, 1.15, .5], [-.3, -1.15, .6], [1.2, -1, .36], [-1.25, -.85, .42], [1, 1.3, .3], [-1, 1.4, .34]];
const globes = earths.map(earth => {
  const tilt = new T.Group(), spin = new T.Group(); tilt.add(spin); scene.add(tilt);
  const built = places.filter(p => on(p, earth).length), empty = places.filter(p => p.major && !on(p, earth).length);
  const body = new T.Mesh(ball, new T.MeshStandardMaterial({ roughness: .85, map: paint(earth) })); spin.add(body);
  const towers = new T.InstancedMesh(box, new T.MeshStandardMaterial({ color: earth.look.tower, roughness: .6 }), built.length * plan.length); towers.frustumCulled = false;
  const dots = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color: earth.look.empty, transparent: true, opacity: .55 }), Math.max(1, empty.length)); dots.frustumCulled = false; dots.count = empty.length;
  spin.add(towers, dots);
  return { earth, tilt, spin, towers, dots, built, empty, size: 0, at: null };
});
const o = new T.Object3D();
function grow(g, size) { // towers shrink as you come closer, so dense regions open up
  if (Math.abs(g.size - size) < size * .03) return; g.size = size;
  let i = 0;
  for (const p of g.built) {
    const n = on(p, g.earth).length, v = spot(p.lat, p.lon), q = new T.Quaternion().setFromUnitVectors(up, v);
    plan.forEach(([x, z, h]) => { o.position.set(x * size * .5, 0, z * size * .5).applyQuaternion(q).add(v); o.quaternion.copy(q); o.scale.set(size * .42, h * size * (2.1 + Math.min(n, 5) * .55), size * .42); o.updateMatrix(); g.towers.setMatrixAt(i++, o.matrix); });
  }
  g.empty.forEach((p, j) => { const v = spot(p.lat, p.lon, 1.002); o.position.copy(v); o.quaternion.setFromUnitVectors(front, v.clone().normalize()); o.scale.setScalar(size * .2); o.updateMatrix(); g.dots.setMatrixAt(j, o.matrix); });
  g.towers.instanceMatrix.needsUpdate = g.dots.instanceMatrix.needsUpdate = true;
}

/* view */
const view = { lat: 24, lon: 60, zoom: 1 }, aim = { ...view };
let idle = !still, wide = true, W0 = 0, H0 = 0, X0 = 0;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function size() {
  wide = innerWidth > 860; W0 = canvas.clientWidth; H0 = canvas.clientHeight; X0 = canvas.offsetLeft;
  gl.setSize(W0, H0, false); camera.aspect = W0 / H0;
  camera.updateProjectionMatrix();
}
const reach = () => 4.6 * Math.max(1, H0 / W0 * .95);
function goal(i) { let d = (i - cur + earths.length) % earths.length; if (d === earths.length - 1) d = -1; return new T.Vector3(d < 0 ? -5.5 : d * 2.75, d > 0 ? .25 * d : 0, -Math.abs(d) * 1.5); }
function frame() {
  if (idle && !picked) aim.lon -= .045;
  const k = still ? 1 : .11;
  view.lat += (aim.lat - view.lat) * k; view.lon += (aim.lon - view.lon) * k; view.zoom += (aim.zoom - view.zoom) * k;
  const R = reach(); camera.position.set(0, 0, 1 + (R - 1) / view.zoom);
  globes.forEach((g, i) => {
    const to = goal(i); g.at ? g.at.lerp(to, still ? 1 : .09) : g.at = to.clone(); g.tilt.position.copy(g.at);
    g.tilt.visible = Math.abs(g.at.x) < 5.3 && (i === cur || view.zoom < 1.5);
    g.tilt.rotation.x = view.lat * Math.PI / 180; g.spin.rotation.y = -(view.lon + 90) * Math.PI / 180;
    grow(g, .027 / Math.pow(i === cur ? view.zoom : 1, .8));
  });
  gl.render(scene, camera); label(); requestAnimationFrame(frame);
}
function project(p) {
  const g = globes[cur], v = spot(p.lat, p.lon, 1.01).applyMatrix4(g.spin.matrixWorld), n = v.clone().sub(g.tilt.position).normalize();
  if (n.dot(camera.position.clone().sub(v).normalize()) < .12) return null;
  v.project(camera); return { x: (v.x + 1) / 2 * W0 + X0, y: (1 - v.y) / 2 * H0 + canvas.offsetTop };
}
const pool = Array.from({ length: 14 }, () => $('labels').appendChild(el('span', { hidden: true })));
let hover = null;
function label() {
  const g = globes[cur], used = []; let n = 0;
  const settled = g.at.length() < .2;
  const left = X0, top = canvas.offsetTop, bottom = top + H0;
  const order = [picked, hover, ...g.built.slice().sort((a, b) => on(b).length - on(a).length || b.pop - a.pop)];
  const seen = new Set;
  for (const p of settled ? order : []) {
    if (!p || seen.has(p) || n >= (wide ? 14 : 6)) continue; seen.add(p);
    const s = project(p); if (!s || s.x < left || s.y > bottom || s.y < top + 30 || s.x > X0 + W0 - 50) continue;
    const text = nameOf(p), w = text.length * (lang === 'ko' ? 13 : 8) + 22, b = { x: s.x + 10, y: s.y - 30, w, h: 26 };
    if (p !== picked && used.some(u => b.x < u.x + u.w && u.x < b.x + b.w && b.y < u.y + u.h && u.y < b.y + b.h)) continue;
    used.push(b); const e = pool[n++]; e.hidden = false; if (e.textContent !== text) e.textContent = text;
    e.className = p === picked || p === hover ? 'on' : ''; e.style.transform = `translate(${b.x}px,${b.y}px)`;
  }
  for (; n < pool.length; n++) pool[n].hidden = true;
}
function nearest(x, y, r) {
  let best = null, d = r; const g = globes[cur];
  for (const p of g.built.concat(g.empty)) { const s = project(p); if (!s) continue; const k = Math.hypot(s.x - x, s.y - y) * (on(p).length ? .7 : 1); if (k < d) { d = k; best = p; } }
  return best;
}
const ptr = new Map; let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; idle = false; canvas.classList.add('drag'); });
canvas.addEventListener('pointermove', e => {
  const was = ptr.get(e.pointerId);
  if (!was) { hover = nearest(e.clientX, e.clientY, 16); canvas.style.cursor = hover ? 'pointer' : ''; return; }
  const dx = e.clientX - was[0], dy = e.clientY - was[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) aim.zoom = clamp(aim.zoom * d / pinch, 1, 9); pinch = d; moved = 99; return; }
  moved += Math.abs(dx) + Math.abs(dy); const s = .27 / aim.zoom;
  aim.lon -= dx * s; aim.lat = clamp(aim.lat + dy * s, -85, 85);
});
const lift = e => { const had = ptr.delete(e.pointerId); if (!ptr.size) canvas.classList.remove('drag'); if (had && e.type === 'pointerup' && moved < 6) { const p = nearest(e.clientX, e.clientY, e.pointerType === 'touch' ? 28 : 16); if (p) pick(p); } };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { e.preventDefault(); idle = false; aim.zoom = clamp(aim.zoom * Math.exp(-e.deltaY * .0014), 1, 9); }, { passive: false });
addEventListener('resize', size);

/* words on the page */
function pick(p, fly = true) {
  picked = p; idle = false;
  if (fly && p) { aim.lat = clamp(p.lat - 9, -85, 85); aim.lon = p.lon + Math.round((view.lon - p.lon) / 360) * 360; aim.zoom = Math.max(aim.zoom, 2.6); }
  if (!p) aim.zoom = 1;
  draw();
}
function go(i) { if (i === cur) return; cur = i; hover = null; if (!picked) aim.zoom = 1; history.replaceState(null, '', '#earth-' + earths[i].number); draw(); }
const issue = p => `https://github.com/${repo}/issues/new?` + new URLSearchParams({ template: 'add-city.yml', title: `[Earth-${earths[cur].number}] ${p.en}`, earth: `Earth-${earths[cur].number}`, city: p.en, country: p.country, coords: `${p.lat}, ${p.lon}` });
const link = (href, text, cls = '') => el('a', { href, textContent: text, className: cls, target: '_blank', rel: 'noopener' });
function card() {
  const p = picked, e = earths[cur], c = $('card'), w = on(p), others = earths.filter(x => x !== e && on(p, x).length);
  const back = el('button', { className: 'back', textContent: t().back, type: 'button' }); back.onclick = () => pick(null);
  c.replaceChildren(back, el('h3', { textContent: nameOf(p) }), el('p', { textContent: land(p.country) }));
  for (const x of w) {
    const s = x.status || {}, d = el('div', { className: 'work' }, el('h4', { textContent: x.title }), el('p', {}, `${t().by} `, x.by.url ? link(x.by.url, x.by.name) : x.by.name));
    if (x.note) d.append(el('p', { textContent: say(x.note) }));
    if (x.source) d.append(el('p', { textContent: t().lic(x.license) }));
    if (s.source === 'gone') d.append(el('p', { className: 'gone', textContent: t().gone }));
    if (s.play === 'down') d.append(el('p', { className: 'gone', textContent: t().down }));
    const g = el('div', { className: 'go' }); if (x.play) g.append(link(x.play, t().open, 'main')); if (x.source && s.source !== 'gone') g.append(link(x.source, t().src)); d.append(g); c.append(d);
  }
  if (!w.length) c.append(el('div', { className: 'work' }, el('p', { textContent: t().none(nameOf(p), e.number) })));
  c.append(el('div', { className: 'go' }, link(issue(p), w.length ? t().add : t().claim, w.length ? '' : 'main')));
  if (others.length) {
    const a = el('div', { className: 'also' }, el('p', { textContent: t().also }));
    others.forEach(x => { const b = el('button', { type: 'button', textContent: `Earth-${x.number}` }); b.onclick = () => go(earths.indexOf(x)); a.append(b); }); c.append(a);
  }
  c.scrollTop = 0;
}
function list() {
  const q = $('q').value.trim().toLowerCase(), g = globes[cur];
  const hit = p => !q || [p.en, p.ko, land(p.country), ...on(p).flatMap(w => [w.title, w.by.name])].some(s => s.toLowerCase().includes(q));
  const rows = (tab === 'built' ? g.built.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b), lang)) : g.empty).filter(hit);
  $('list').replaceChildren(...rows.map(p => { const b = el('button', { type: 'button' }, el('b', { textContent: nameOf(p) }), el('span', { textContent: [land(p.country), t().works(on(p).length)].filter(Boolean).join(', ') })); b.onclick = () => pick(p); return el('li', {}, b); }));
  if (!rows.length) $('list').append(el('li', { textContent: t().nothing }));
}
function draw() {
  const e = earths[cur], g = globes[cur], L = e.look, r = document.documentElement;
  for (const k of ['ground', 'ink', 'built', 'tower']) r.style.setProperty('--' + k, L[k]);
  r.lang = lang; $('lang').textContent = t().lang;
  $('number').textContent = 'Earth-' + e.number; $('name').textContent = say(e.name); $('rule').textContent = say(e.rule);
  const total = places.filter(p => p.major).length, done = g.built.filter(p => p.major).length;
  $('done').textContent = done; $('of').textContent = t().of(total); $('bar').style.width = Math.max(.6, done / total * 100) + '%';
  $('lands').textContent = t().lands(new Set(g.built.map(p => p.country)).size, g.built.reduce((n, p) => n + on(p).length, 0));
  $('q').placeholder = t().q; $('q').setAttribute('aria-label', t().q);
  $('t-built').textContent = t().built(g.built.length); $('t-empty').textContent = t().empty(g.empty.length);
  $('t-built').setAttribute('aria-pressed', tab === 'built'); $('t-empty').setAttribute('aria-pressed', tab === 'empty');
  $('find').hidden = $('list').hidden = !!picked; $('card').hidden = !picked;
  picked ? card() : list();
  $('earths').replaceChildren(...earths.map((x, i) => {
    const b = el('button', { type: 'button' }); b.setAttribute('aria-current', i === cur);
    b.innerHTML = `<svg viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="18" fill="${x.look.ocean}" stroke="${L.ink}"/><path d="M6 13c5-7 12-6 14-2s-5 5-4 10-6 4-8 0-4-4-2-8zM24 18c4-3 9-1 9 3s-5 9-8 7-4-8-1-10z" fill="${x.look.land}"/><path d="M12 16v-7h3v3h3v4z" fill="${x.look.tower}"/></svg>`;
    b.append(el('span', {}, el('b', { textContent: x.number }), say(x.name))); b.onclick = () => go(i); return b;
  }));
  $('earths').children[cur].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('lang').onclick = () => { lang = lang === 'ko' ? 'en' : 'ko'; try { localStorage.setItem('lang', lang); } catch {} draw(); };
$('q').oninput = list;
$('t-built').onclick = () => { tab = 'built'; draw(); }; $('t-empty').onclick = () => { tab = 'empty'; draw(); };
addEventListener('hashchange', () => { const i = earths.findIndex(e => '#earth-' + e.number === location.hash); if (i >= 0) go(i); });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') go((cur + 1) % earths.length); if (e.key === 'ArrowLeft') go((cur + earths.length - 1) % earths.length); if (e.key === 'Escape' && picked) pick(null); });
size(); draw(); frame();
