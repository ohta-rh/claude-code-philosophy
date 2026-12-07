#!/usr/bin/env node
// Fail (exit 1) if a persona file contains any holdout quote fragment of 8+ characters.
//   node leakcheck.js <persona.md>
const fs = require('fs');
const path = require('path');
const persona = fs.readFileSync(process.argv[2], 'utf8');
const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'references', 'corpus.json'), 'utf8'));
// Wording that also appears in a train line is legitimately visible to the persona
// (e.g. a stock thank-you he uses in many posts) and is not a leak.
const trainText = corpus.filter(x => x.split === 'train').map(x => x.quote).join('\n');
const hits = [];
for (const e of corpus.filter(x => x.split === 'holdout')) {
  for (const part of e.quote.split(/ \/ |[。、？！?!\n「」]/).map(s => s.trim()).filter(s => s.length >= 8)) {
    if (persona.includes(part) && !trainText.includes(part)) hits.push(`${part}  (${e.url})`);
  }
}
if (hits.length) { console.error('LEAK — holdout wording found in persona:\n' + hits.join('\n')); process.exit(1); }
console.log('ok — no holdout wording');
