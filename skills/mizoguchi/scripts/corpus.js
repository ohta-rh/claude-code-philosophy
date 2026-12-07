#!/usr/bin/env node
// corpus.json (the single source of truth for real 溝口勇児 lines) — merge, split, and render.
//
//   node corpus.js add <entries.json>   merge entries [{aspect, observation, quote, url, posted_at, source?}]
//   node corpus.js train [--max N]      print train entries as markdown (what personas may see)
//   node corpus.js holdout [--max N]    print holdout entries as markdown (judge only)
//   node corpus.js stats                counts by split / aspect, latest posted_at
//   node corpus.js latest               latest posted_at among X posts (for the next refresh window)
//
// Split is deterministic so a line never moves between train and holdout across runs:
// X posts use the last digit of the status id (0-2 => holdout, ~30%); other sources use a
// character-code hash of the url+quote. No randomness.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'references', 'corpus.json');
const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : []);
const save = a => fs.writeFileSync(FILE, JSON.stringify(a, null, 1) + '\n');

function split(e) {
  const m = /status\/(\d+)/.exec(e.url || '');
  const d = m ? Number(m[1].slice(-1)) : [...(e.url || '') + e.quote].reduce((s, c) => s + c.charCodeAt(0), 0) % 10;
  return d <= 2 ? 'holdout' : 'train';
}
const key = e => `${e.url}\u0000${e.quote}`;

function render(list, max) {
  const rows = [...list].sort((a, b) => (b.posted_at || '').localeCompare(a.posted_at || '')).slice(0, max || list.length);
  return rows.map(e => `- ${e.posted_at || '日付不明'} · ${e.aspect} · ${e.source || 'X'} · ${e.url}\n  ${e.observation ? '（' + e.observation + '）\n  ' : ''}> ${e.quote.split(' / ').join('\n  > ')}`).join('\n\n');
}

const [cmd, arg] = process.argv.slice(2);
const maxIdx = process.argv.indexOf('--max');
const max = maxIdx > 0 ? Number(process.argv[maxIdx + 1]) : 0;
const all = load();

if (cmd === 'add') {
  const incoming = JSON.parse(fs.readFileSync(arg, 'utf8'));
  const seen = new Set(all.map(key));
  let added = 0, rejected = 0;
  for (const e of incoming) {
    if (!e || !e.quote || !e.url || !e.aspect) { rejected++; continue; }
    if (seen.has(key(e))) continue;
    e.split = split(e);
    all.push(e); seen.add(key(e)); added++;
  }
  save(all);
  console.log(`added ${added} / duplicate ${incoming.length - added - rejected} / rejected ${rejected} → total ${all.length}`);
} else if (cmd === 'train' || cmd === 'holdout') {
  console.log(render(all.filter(e => e.split === cmd), max));
} else if (cmd === 'stats') {
  const by = {};
  for (const e of all) { const k = `${e.split}\t${e.aspect}`; by[k] = (by[k] || 0) + 1; }
  console.log(Object.entries(by).sort().map(([k, v]) => `${k}\t${v}`).join('\n'));
  // Rows are excerpts and one post can yield many rows, so also count distinct posts,
  // and short posts (longest excerpt ≤ 40 chars) — the casual register the persona needs most.
  for (const s of ['train', 'holdout']) {
    const longest = {};
    for (const e of all.filter(x => x.split === s)) longest[e.url] = Math.max(longest[e.url] || 0, e.quote.length);
    const lens = Object.values(longest);
    console.log(`${s}\tposts ${lens.length}\tshort(≤40) ${lens.filter(n => n <= 40).length}`);
  }
  console.log(`total ${all.length}, latest ${all.map(e => e.posted_at || '').sort().pop()}`);
} else if (cmd === 'latest') {
  console.log(all.filter(e => /x\.com/.test(e.url)).map(e => e.posted_at || '').sort().pop() || '');
} else {
  console.error('usage: corpus.js add <file> | train | holdout | stats | latest');
  process.exit(2);
}
