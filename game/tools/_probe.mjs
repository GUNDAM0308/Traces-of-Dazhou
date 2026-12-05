import fs from 'node:fs';
const h = fs.readFileSync('index.html', 'utf8');
const kws = ['领书', '第三排靠窗', '座位表', 'const STORY', 'const SCN', 'const TXT', '"lines"', 'const TEXT_', 'NODE_LINES'];
for (const kw of kws) {
  let i = -1, c = 0;
  while ((i = h.indexOf(kw, i + 1)) >= 0 && c < 3) {
    console.log('##', kw, i);
    console.log(JSON.stringify(h.slice(Math.max(0, i - 300), i + 300)));
    c++;
  }
}
