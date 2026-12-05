import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
for (const kw of ['STORY[', 'STORY =', 'STORY,', 'Object.assign(STORY']) {
  let i = -1, c = 0;
  while ((i = h.indexOf(kw, i + 1)) >= 0 && c < 10) {
    console.log('##', kw, i, JSON.stringify(h.slice(Math.max(0, i - 160), i + 200)));
    c++;
  }
}
