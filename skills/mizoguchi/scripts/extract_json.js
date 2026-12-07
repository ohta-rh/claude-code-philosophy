#!/usr/bin/env node
// Pull the largest JSON array whose items have a given key out of a subagent transcript
// (the .output JSONL file), so results are never copied by hand.
//   node extract_json.js <agent-output-file> <out.json> [requiredKey=aspect]
const fs = require('fs');
const [src, out, keyName = 'aspect'] = process.argv.slice(2);
let best = null;
function consider(raw) {
  try {
    const a = JSON.parse(raw);
    if (Array.isArray(a) && a.length && a[0] && a[0][keyName] !== undefined && (!best || a.length >= best.length)) best = a;
  } catch { /* not JSON */ }
}
function walk(v) {
  if (typeof v === 'string') {
    if (!v.includes(`"${keyName}"`)) return;
    const fence = v.match(/```json\s*([\s\S]*?)```/);
    if (fence) consider(fence[1]);
    const i = v.indexOf('['), j = v.lastIndexOf(']');
    if (i >= 0 && j > i) consider(v.slice(i, j + 1));
  } else if (v && typeof v === 'object') for (const k in v) walk(v[k]);
}
for (const line of fs.readFileSync(src, 'utf8').split('\n')) { try { walk(JSON.parse(line)); } catch { /* skip */ } }
if (!best) { console.error(`no JSON array with "${keyName}" found in ${src}`); process.exit(1); }
fs.writeFileSync(out, JSON.stringify(best, null, 1) + '\n');
console.log(`ok ${best.length} items → ${out}`);
