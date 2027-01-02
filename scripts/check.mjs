import { load } from './registry.mjs';
const { errors, earths, works } = load();
if (errors.length) {
  // On GitHub the message also lands on the file itself, so a newcomer sees what to change in the pull request.
  const plain = s => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  for (const e of errors) { const f = /^(earths\/[\w./-]+): /.exec(e)?.[1]; console.error(process.env.GITHUB_ACTIONS && f ? `::error file=${f}::${plain(e.slice(f.length + 2))}` : plain(e)); }
  process.exit(1);
}
console.log(`${works.length} works on ${earths.length} Earths, all good`);
