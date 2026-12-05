import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
let i = -1;
const pos = [];
while ((i = h.indexOf('STORY', i + 1)) >= 0) pos.push(i);
console.log('count', pos.length);
for (const p of pos.slice(0, 40)) console.log(p, JSON.stringify(h.slice(p - 60, p + 80)));
