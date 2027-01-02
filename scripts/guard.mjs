// Warns on pull requests from outside that do more than add a city. Runs from main and only reads the pull request as data: nothing in it is executed.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { addresses, listed } from './safety.mjs';

const CITY = /^earths\/\d{3}-[a-z0-9-]+\/[a-z]{2}-[a-z0-9-]+\.json$/;
export const sort = f => !CITY.test(f.filename) || (f.previous_filename && !CITY.test(f.previous_filename)) ? 'other' : f.status === 'added' ? 'city' : 'entry';
const show = s => '`' + s.replace(/[^\w./ -]/g, '?').slice(0, 120) + '`';
const MARK = '<!-- every-earth guard ';

export function report(files, bad, unread) {
  const other = files.filter(f => sort(f) === 'other'), entry = files.filter(f => sort(f) === 'entry'), out = [];
  const list = (title, names) => names.length && out.push(`**${title}**\n${names.slice(0, 20).map(n => '- ' + show(n)).join('\n')}${names.length > 20 ? `\n- and ${names.length - 20} more` : ''}`);
  list('Changes files that are not city entries. Read every line before merging. / 도시 파일이 아닌 파일을 고칩니다. 합치기 전에 꼭 읽어 보세요.', other.map(f => f.filename));
  list('Changes or removes entries that already exist. Is this their maker? / 이미 등록된 작품을 고치거나 지웁니다. 만든 이가 맞는지 확인하세요.', entry.map(f => f.filename));
  list('Links to an address on a malware or phishing blocklist. Do not open it. / 악성 주소 목록에 있는 링크입니다. 열지 마세요.', bad);
  list('Could not be looked up. / 주소를 확인하지 못했습니다.', unread);
  return out.join('\n\n');
}

export async function guard(gh, repo, lookup = listed) {
  let n = 0;
  for (const pr of gh('GET', `repos/${repo}/pulls?state=open&per_page=100`)) {
    if (['OWNER', 'MEMBER', 'COLLABORATOR'].includes(pr.author_association)) continue;
    const sha = pr.head.sha, issue = `repos/${repo}/issues/${pr.number}`;
    if (gh('GET', `repos/${repo}/commits/${sha}/status`).statuses.some(s => s.context === 'guard')) continue; // this version was already read
    const files = []; for (let p = 1; p <= 30; p++) { const part = gh('GET', `repos/${repo}/pulls/${pr.number}/files?per_page=100&page=${p}`); files.push(...part); if (part.length < 100) break; }
    const urls = new Map(), unread = [];
    const json = files.filter(f => CITY.test(f.filename) && f.status !== 'removed');
    unread.push(...json.slice(60).map(f => f.filename));
    for (const f of json.slice(0, 60)) try { urls.set(f.filename, addresses(JSON.parse(Buffer.from(gh('GET', `repos/${repo}/contents/${f.filename}?ref=${sha}`).content, 'base64').toString()))); } catch { unread.push(f.filename); }
    let bad = [];
    try { const hit = urls.size ? await lookup([...urls.values()].flat()) : new Set(); bad = [...urls].filter(([, u]) => u.some(x => hit.has(x))).map(([f]) => f); } catch { unread.push(...urls.keys()); }
    const text = report(files, bad, unread), old = gh('GET', `${issue}/comments?per_page=100`).find(c => c.user.login === 'github-actions[bot]' && c.body.startsWith(MARK));
    const body = `${MARK}-->\n${text ? '⚠️ ' + text : 'Only adds cities now. / 이제 도시만 추가합니다.'}`;
    if (old) gh('PATCH', `repos/${repo}/issues/comments/${old.id}`, { body }); else if (text) gh('POST', `${issue}/comments`, { body });
    if (text) gh('POST', `${issue}/labels`, { labels: ['needs a look'] });
    gh('POST', `repos/${repo}/statuses/${sha}`, { context: 'guard', state: text ? 'failure' : 'success', description: text ? 'Does more than add a city, see the comment' : 'Only adds cities, no listed address' });
    n++;
  }
  return n;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const gh = (method, path, body) => JSON.parse(execFileSync('gh', ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])], { input: body ? JSON.stringify(body) : '', maxBuffer: 1e8, stdio: ['pipe', 'pipe', 'inherit'] }).toString());
  console.log(`${await guard(gh, process.env.GITHUB_REPOSITORY)} pull requests read`);
}
