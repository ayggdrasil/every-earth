import * as T from 'three';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { ages, inAge, span, ageSpan } from './ages.js';
import { ranked, top, best, RATE } from './rank.js';

const $ = id => document.getElementById(id);
const { earths, places, repo, threads, atlas } = JSON.parse($('data').textContent);
const lands = feature(atlas, atlas.objects.countries).features;
const borders = mesh(atlas, atlas.objects.countries, (a, b) => a !== b);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* words */
const josa = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 ? '이' : '가' : '이(가)'; };
const W = {
  en: { lang: '한국어', pc: 'of the major cities', pcn: (a, b) => `${a} of ${b} built`, pp: 'of their people', ppn: (a, b) => `${a} of ${b} million`, next: (c, n) => `Next challenge: ${c}, ${n} million people`, all: 'All of history', era: 'Choose a time', ranks: n => `No. ${n}`, star: n => `★ ${n}`, nostar: 'No reactions counted yet', views: n => `${n} views`, players: n => `${n} players`, likes: n => `${n} likes`, points: n => `${n} upvotes`, tally: (w, l) => `${w} works in ${l} countries and territories`, one: 'One landmark, not the whole city', shows: y => `Shows ${y}`, first: 'Long ago', last: 'Today', q: 'Find a city', built: n => `Built (${n})`, empty: n => `Still empty (${n})`, works: n => n > 1 ? `${n} works` : '', back: 'All cities', by: 'By', open: 'Open', src: 'Source', lic: l => l ? `${l} licence` : 'No licence stated, so link only', gone: 'The source repository has disappeared.', down: 'The site did not answer at the last check.', none: (c, e) => `Nobody has put ${c} on Earth-${e} yet.`, claim: 'Add by pull request', add: 'Add another by pull request', dm: 'Ask on Threads', leave: 'You are leaving Every Earth', care: 'This site belongs to its maker, not to us. Do not sign in, pay, connect a wallet or install anything there.', go: 'Open', stay: 'Stay here', quiet: 'Do not ask again on this device', report: 'Report', wrong: 'Report this work', tell: 'A harmful site, a wrong entry, or your own work you want changed or removed. Reports on GitHub are public.', viaGit: 'Report on GitHub', viaDm: 'Report by Threads DM', id: i => `Put this in the DM: ${i}`, unsafe: 'This address is on a malware or phishing list, so its links are off.', how: a => `The first button opens a filled-in file on GitHub. No GitHub account? Send the link by DM to @${a} on Threads.`, ask: 'Add a city', also: 'The same city on other Earths', nothing: 'No city matches.' },
  ko: { lang: 'English', pc: '주요 도시', pcn: (a, b) => `${b}곳 중 ${a}곳`, pp: '그 도시의 인구', ppn: (a, b) => `${(b / 100).toFixed(1)}억 명 중 ${(a / 100).toFixed(1)}억 명`, next: (c, n) => `다음 도전: ${c}, 인구 ${people(n)}`, all: '전체 시대', era: '시대 고르기', ranks: n => `${n}위`, star: n => `★ ${n}`, nostar: '아직 집계된 반응 없음', views: n => `조회 ${n}회`, players: n => `${n}명 플레이`, likes: n => `좋아요 ${n}개`, points: n => `추천 ${n}개`, tally: (w, l) => `${l}개 나라와 지역, 작품 ${w}개`, one: '도시 전체가 아니라 한 장소', shows: y => `${y}의 모습`, first: '먼 옛날', last: '현대', q: '도시 찾기', built: n => `지어진 도시 (${n})`, empty: n => `비어 있는 도시 (${n})`, works: n => n > 1 ? `작품 ${n}개` : '', back: '도시 목록', by: '만든 이', open: '들어가기', src: '소스 코드', lic: l => l ? `${l} 라이선스` : '라이선스 표기가 없어 링크만 둡니다', gone: '소스 저장소가 사라졌습니다.', down: '지난 점검 때 사이트가 응답하지 않았습니다.', none: (c, e) => `Earth-${e}에는 아직 ${c}${josa(c)} 없습니다.`, claim: 'PR로 등록하기', add: 'PR로 다른 버전 등록', dm: 'Threads로 요청', leave: '외부 사이트로 나갑니다', care: 'Every Earth가 아니라 만든 이가 운영하는 사이트입니다. 로그인, 결제, 지갑 연결, 설치는 하지 마세요.', go: '열기', stay: '취소', quiet: '이 기기에서 다시 묻지 않기', report: '신고', wrong: '이 작품 신고하기', tell: '악성 사이트, 잘못된 정보, 내 작품의 수정이나 삭제 요청을 알려 주세요. GitHub 신고는 누구나 볼 수 있습니다.', viaGit: 'GitHub으로 신고', viaDm: 'Threads DM으로 신고', id: i => `DM에 이 번호를 적어 주세요: ${i}`, unsafe: '악성 주소 목록에 올라 링크를 내렸습니다.', how: a => `PR 버튼은 미리 채워진 GitHub 파일을 엽니다. GitHub이 없으면 Threads @${a}에 DM으로 링크를 보내 주세요.`, ask: '추가 요청', also: '다른 지구의 같은 도시', nothing: '맞는 도시가 없습니다.' }
};
let lang = (navigator.language || 'en').startsWith('ko') ? 'ko' : 'en';
try { lang = localStorage.getItem('lang') || lang; } catch {}
const people = m => m >= 100 ? `${Math.floor(m / 100)}억${Math.round(m % 100) ? ` ${Math.round(m % 100) * 100}만` : ''} 명` : `${Math.round(m * 100).toLocaleString()}만 명`;
const t = () => W[lang], say = o => o?.[lang] || o?.en || '';
const nameOf = p => p[lang] || p.en;
const land = c => { try { return new Intl.DisplayNames([lang], { type: 'region' }).of(c); } catch { return c; } };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* state */
let cur = Math.max(0, earths.findIndex(e => '#earth-' + e.number === location.hash));
let picked = null, tab = 'built', era = 0; // era 0 is all of history, then one per slice
const on = (p, e = earths[cur], a = era) => p.works.filter(w => w.earth === e.number && (!e.timeline || !a || inAge(w, ages[a - 1])));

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
  // Today's borders mean nothing in the past, so a timeline Earth is drawn as bare land.
  const lit = new Set(earth.timeline ? [] : places.filter(p => p.land && on(p, earth).length).map(p => p.land));
  x.fillStyle = L.ocean; x.fillRect(0, 0, w, w / 2);
  for (const f of lands) { x.beginPath(); path(f); x.fillStyle = f.id && lit.has(f.id) ? L.built : L.land; x.fill(); if (earth.timeline) { x.strokeStyle = L.land; x.lineWidth = w / 2600; x.stroke(); } }
  if (!earth.timeline) { x.beginPath(); path(borders); x.strokeStyle = L.ocean; x.globalAlpha = .45; x.lineWidth = w / 2600; x.stroke(); }
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
// Every built city is a clump of towers, every missing one a flat dot.
const plan = [[0, 0, 1], [1.15, .2, .62], [-1.1, .35, .74], [.25, 1.15, .5], [-.3, -1.15, .6], [1.2, -1, .36], [-1.25, -.85, .42], [1, 1.3, .3], [-1, 1.4, .34]];
function fill(g) {
  g.built = places.filter(p => on(p, g.earth).length); g.empty = places.filter(p => p.major && !on(p, g.earth).length);
  g.towers.count = g.built.length * plan.length; g.dots.count = g.empty.length; g.size = 0;
}
const globes = earths.map(earth => {
  const tilt = new T.Group(), spin = new T.Group(); tilt.add(spin); scene.add(tilt);
  const most = places.filter(p => on(p, earth, 0).length).length;
  const body = new T.Mesh(ball, new T.MeshStandardMaterial({ roughness: .85, map: paint(earth) })); spin.add(body);
  const towers = new T.InstancedMesh(box, new T.MeshStandardMaterial({ color: earth.look.tower, roughness: .6 }), most * plan.length); towers.frustumCulled = false;
  const dots = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color: earth.look.empty, transparent: true, opacity: .55 }), places.length); dots.frustumCulled = false;
  spin.add(towers, dots);
  const g = { earth, tilt, spin, towers, dots, at: null }; fill(g); return g;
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
  const left = X0, roof = canvas.offsetTop, bottom = roof + H0;
  const order = [picked, hover, ...g.built.slice().sort((a, b) => top(on(b)) - top(on(a)) || b.pop - a.pop)];
  const seen = new Set;
  for (const p of settled ? order : []) {
    if (!p || seen.has(p) || n >= (wide ? 14 : 6)) continue; seen.add(p);
    const s = project(p); if (!s || s.x < left || s.y > bottom || s.y < roof + 30 || s.x > X0 + W0 - 50) continue;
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
const short = n => n < 10000 ? n.toLocaleString() : new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const told = r => t()[r.unit](short(r.count));
// The one number that counted most for a work.
const loudest = w => !w ? '' : w.reaction && w.reaction.count / RATE[w.reaction.unit] > (w.stars ?? 0) ? told(w.reaction) : w.stars ? t().star(w.stars.toLocaleString()) : '';
function pick(p, fly = true) {
  picked = p; idle = false;
  if (fly && p) { aim.lat = clamp(p.lat - 9, -85, 85); aim.lon = p.lon + Math.round((view.lon - p.lon) / 360) * 360; aim.zoom = Math.max(aim.zoom, 2.6); }
  if (!p) aim.zoom = 1;
  draw();
}
function go(i) { if (i === cur) return; cur = i; hover = null; if (!picked) aim.zoom = 1; history.replaceState(null, '', '#earth-' + earths[i].number); draw(); }
// GitHub's own "new file" page, filled in. Without write access GitHub makes the fork and offers the pull request itself.
const slug = s => s.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
const propose = p => {
  const e = earths[cur], years = e.timeline ? { years: era ? [ages[era - 1][0], ages[era - 1][0]] : [1900, 1900] } : {};
  const work = { title: 'NAME OF THE WORK', city: p.en, country: p.country, lat: p.lat, lon: p.lon, by: { name: 'MAKER', url: 'https://github.com/MAKER' }, play: 'https://WHERE-IT-OPENS', source: 'https://github.com/MAKER/REPOSITORY', license: null, ...years, added: new Date().toISOString().slice(0, 10) };
  return `https://github.com/${repo}/new/main/earths/${e.dir}?` + new URLSearchParams({ filename: `${p.country.toLowerCase()}-${slug(p.en) || 'city'}-my-work.json`, value: JSON.stringify(work, null, 2) + '\n' }).toString().replace(/\+/g, '%20');
};
const dm = `https://www.threads.com/@${threads}`;
const link = (href, text, cls = '') => el('a', { href, textContent: text, className: cls, target: '_blank', rel: 'noopener' });
const sheet = $('box'), shut = () => sheet.close();
sheet.onclick = ev => { if (ev.target === sheet) shut(); };
function ask(title, ...body) { sheet.replaceChildren(el('h3', { id: 'box-title', textContent: title }), ...body); sheet.showModal(); }
// Links that came with an entry lead to sites nobody here runs, so say so first. These few hosts are known to everyone.
const KNOWN = ['github.com', 'x.com', 'www.threads.com', 'news.ycombinator.com'];
function away(href, text, cls) {
  const a = link(href, text, cls), host = new URL(href).hostname;
  const stop = ev => {
    let quiet; try { quiet = localStorage.getItem('quiet'); } catch {}
    if (quiet || KNOWN.includes(host) || ev.button > 1) return;
    ev.preventDefault();
    const tick = el('input', { type: 'checkbox' }), yes = link(href, t().go, 'main'), no = el('button', { type: 'button', textContent: t().stay });
    yes.onclick = () => { if (tick.checked) try { localStorage.setItem('quiet', 1); } catch {} shut(); }; no.onclick = shut;
    ask(t().leave, el('p', { className: 'host', textContent: host }), el('p', { textContent: t().care }), el('div', { className: 'go' }, yes, no), el('label', {}, tick, t().quiet));
  };
  a.onclick = a.onauxclick = stop;
  return a;
}
function report(x) {
  const no = el('button', { type: 'button', textContent: t().stay }); no.onclick = shut;
  const git = `https://github.com/${repo}/issues/new?` + new URLSearchParams({ template: 'report.yml', title: `Report: ${x.id}`, work: x.id }).toString().replace(/\+/g, '%20');
  ask(t().wrong, el('p', { textContent: x.title }), el('p', { textContent: t().tell }), el('div', { className: 'go' }, link(git, t().viaGit, 'main'), link(dm, t().viaDm), no), el('p', { className: 'how', textContent: t().id(x.id) }));
}
const plain = (_, text) => el('span', { textContent: text });
function card() {
  const p = picked, e = earths[cur], c = $('card'), w = on(p), others = earths.filter(x => x !== e && on(p, x, 0).length);
  const back = el('button', { className: 'back', textContent: t().back, type: 'button' }); back.onclick = () => pick(null);
  c.replaceChildren(back, el('h3', { textContent: nameOf(p) }), el('p', { textContent: land(p.country) }));
  const order = ranked(w), many = order.length > 1;
  for (const { w: x, place } of order) {
    const s = x.status || {}, d = el('div', { className: 'work' }, el('p', { className: 'rank' }, ...(many && place ? [el('b', { textContent: t().ranks(place) })] : []), el('span', {}, ...(x.stars === undefined ? (x.reaction || e.goal === false ? [] : [t().nostar]) : [t().star(x.stars.toLocaleString())]), ...(x.reaction ? [x.stars === undefined ? '' : ', ', (s.unsafe ? plain : away)(x.reaction.url, `${told(x.reaction)} (${x.reaction.on})`)] : []))), el('h4', { textContent: x.title }), el('p', {}, `${t().by} `, x.by.url && !s.unsafe ? away(x.by.url, x.by.name) : x.by.name));
    if (x.years) d.append(el('p', { textContent: t().shows(span(x.years, lang)) }));
    if (x.scope) d.append(el('p', { textContent: t().one }));
    if (x.note) d.append(el('p', { textContent: say(x.note) }));
    if (x.source) d.append(el('p', { textContent: t().lic(x.license) }));
    if (s.source === 'gone') d.append(el('p', { className: 'gone', textContent: t().gone }));
    if (s.play === 'down') d.append(el('p', { className: 'gone', textContent: t().down }));
    if (s.unsafe) d.append(el('p', { className: 'gone', textContent: t().unsafe }));
    const g = el('div', { className: 'go' }), flag = el('button', { type: 'button', className: 'flag', textContent: t().report }); flag.onclick = () => report(x);
    if (x.play && s.play !== 'down' && !s.unsafe) g.append(away(x.play, t().open, 'main')); if (x.source && s.source !== 'gone' && !s.unsafe) g.append(away(x.source, t().src)); g.append(flag); d.append(g); c.append(d);
  }
  if (!w.length) c.append(el('div', { className: 'work' }, el('p', { textContent: t().none(nameOf(p), e.number) })));
  c.append(el('div', { className: 'go' }, link(propose(p), w.length ? t().add : t().claim, w.length ? '' : 'main'), link(dm, t().dm)), el('p', { className: 'how', textContent: t().how(threads) }));
  if (others.length) {
    const a = el('div', { className: 'also' }, el('p', { textContent: t().also }));
    others.forEach(x => { const b = el('button', { type: 'button', textContent: `Earth-${x.number}` }); b.onclick = () => go(earths.indexOf(x)); a.append(b); }); c.append(a);
  }
  c.scrollTop = 0;
}
function list() {
  const q = $('q').value.trim().toLowerCase(), g = globes[cur];
  const hit = p => !q || [p.en, p.ko, land(p.country), ...on(p).flatMap(w => [w.title, w.by.name])].some(s => s.toLowerCase().includes(q));
  const rows = (tab === 'built' ? g.built.slice().sort((a, b) => top(on(b)) - top(on(a)) || on(b).length - on(a).length || nameOf(a).localeCompare(nameOf(b), lang)) : g.empty).filter(hit);
  $('list').replaceChildren(...rows.map(p => { const b = el('button', { type: 'button' }, el('b', { textContent: nameOf(p) }), el('span', { textContent: [land(p.country), t().works(on(p).length), loudest(best(on(p)))].filter(Boolean).join(', ') })); b.onclick = () => pick(p); return el('li', {}, b); }));
  if (!rows.length) $('list').append(el('li', { textContent: t().nothing }));
}
function draw() {
  const e = earths[cur], g = globes[cur], L = e.look, r = document.documentElement;
  for (const k of ['ground', 'ink', 'built', 'tower']) r.style.setProperty('--' + k, L[k]);
  r.lang = lang; r.style.setProperty('color-scheme', 'light'); $('lang').textContent = t().lang; $('ask').textContent = t().ask;
  $('number').textContent = 'Earth-' + e.number; $('name').textContent = say(e.name); $('rule').textContent = say(e.rule);
  const race = !e.timeline && e.goal !== false; // scans are of single places, so that Earth has no city challenge
  $('goal').hidden = !race; $('time').hidden = !e.timeline; $('tally').hidden = race;
  $('tally').textContent = t().tally(g.built.reduce((n, p) => n + on(p).length, 0), new Set(g.built.map(p => p.country)).size);
  if (e.timeline) {
    const text = era ? ageSpan(ages[era - 1], lang) : t().all;
    $('year').textContent = text; $('era').max = ages.length; $('era').value = era; $('era').setAttribute('aria-label', t().era); $('era').setAttribute('aria-valuetext', text);
    const counts = ages.map(a => places.reduce((n, p) => n + p.works.filter(w => w.earth === e.number && inAge(w, a)).length, 0)), high = Math.max(...counts);
    $('ages').replaceChildren(...[0, ...counts].map((n, k) => { const b = el('i'); b.style.height = n ? 20 + n / high * 80 + '%' : '3px'; if (k === era || !era) b.className = 'on'; return b; }));
    $('first').textContent = t().first; $('last').textContent = t().last;
  } else if (race) {
    const full = p => on(p).some(w => !w.scope), all = places.filter(p => p.major), done = all.filter(full), sum = l => l.reduce((n, p) => n + p.pop, 0) / 1e6, share = (a, b) => (a / b * 100).toFixed(1) + '%', m = n => lang === 'ko' ? n : Math.round(n).toLocaleString();
    $('pc').textContent = share(done.length, all.length); $('pc-of').textContent = t().pc; $('pc-bar').style.width = share(done.length, all.length); $('pc-n').textContent = t().pcn(done.length, all.length);
    $('pp').textContent = share(sum(done), sum(all)); $('pp-of').textContent = t().pp; $('pp-bar').style.width = share(sum(done), sum(all)); $('pp-n').textContent = t().ppn(m(sum(done)), m(sum(all)));
    const n = all.filter(p => !full(p)).sort((a, b) => b.pop - a.pop)[0];
    $('next').hidden = !n; if (n) { $('next').textContent = t().next(nameOf(n), lang === 'ko' ? n.pop / 1e6 : (n.pop / 1e6).toFixed(1)); $('next').onclick = () => pick(n); }
  }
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
$('repo').href = `https://github.com/${repo}`; $('ask').href = dm;
$('era').oninput = () => { era = +$('era').value; const g = globes.find(g => g.earth.timeline); if (g) fill(g); if (picked && !on(picked).length) picked = null; draw(); };
$('t-built').onclick = () => { tab = 'built'; draw(); }; $('t-empty').onclick = () => { tab = 'empty'; draw(); };
addEventListener('hashchange', () => { const i = earths.findIndex(e => '#earth-' + e.number === location.hash); if (i >= 0) go(i); });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') go((cur + 1) % earths.length); if (e.key === 'ArrowLeft') go((cur + earths.length - 1) % earths.length); if (e.key === 'Escape' && picked) pick(null); });
size(); draw(); frame();
