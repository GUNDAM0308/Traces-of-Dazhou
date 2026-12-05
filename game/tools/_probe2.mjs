import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
const re = /(?:^|\n)(?:const|let|function|var) ([A-Za-z_$][\w$]*)/g;
let m;
const rows = [];
while ((m = re.exec(h))) rows.push([m.index, m[1]]);
for (const [i, n] of rows) console.log(i, n);
