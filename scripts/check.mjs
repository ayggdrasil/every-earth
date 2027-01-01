import { load } from './registry.mjs';
const { errors, earths, works } = load();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${works.length} works on ${earths.length} Earths, all good`);
