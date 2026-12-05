import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
console.log('len', h.length);
for (const kw of ['赵清和：', '何静：', 'c1_01"', "c1_01:", '.text']) {
  let i = -1, c = 0;
  const hits = [];
  while ((i = h.indexOf(kw, i + 1)) >= 0 && c < 5) { hits.push(i); c++; }
  console.log('##', kw, 'count>=', c, hits);
}
const j = JSON.parse(fs.readFileSync('data/project.json', 'utf8'));
const sizes = {};
for (const k of Object.keys(j)) sizes[k] = JSON.stringify(j[k]).length;
console.log(Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 10));
console.log('endings keys', Object.keys(j.endings));
console.log('ending_logic', JSON.stringify(j.ending_logic).slice(0, 800));
