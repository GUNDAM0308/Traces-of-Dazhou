import fs from 'node:fs';
import vm from 'node:vm';

const P = 'D:/戛云旧迹/game/index.html';
const html = fs.readFileSync(P, 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const q = () => ({ style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, getAttribute() { return null; }, appendChild() {}, remove() {}, addEventListener() {}, dataset: {}, children: [], querySelector() { return q(); }, querySelectorAll() { return []; } });
const doc = { documentElement: q(), head: q(), body: q(), createElement: () => q(), querySelector: () => q(), querySelectorAll: () => [], addEventListener() {}, getElementById: () => q(), title: '', cookie: '' };
const ctx = vm.createContext({ document: doc, window: null, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, console, Date, Math, JSON });
ctx.window = ctx;
vm.runInContext(code, ctx, { filename: 'index.inline.js' });
const J = ctx.__JIayun;

let s = fs.readFileSync(P, 'utf8');
let hit = 0, miss = [];
const rep = (a, b) => { if (!s.includes(a)) { miss.push(a.slice(0, 30)); return; } s = s.replace(a, b); hit++; };

/* 1. E 线性别：他 -> 她（跳过「其他」） */
const conv = (t) => t.replace(/(?<!其)他/g, '她');
for (const [id, n] of Object.entries(J.STORY)) {
  if (!/_E\d$/.test(id)) continue;
  for (const line of n.text || []) {
    if (!/(?<!其)他/.test(line)) continue;
    rep(line, conv(line));
  }
}
for (const [k, v] of Object.entries(J.ENDING_TEXT)) {
  if (!/_E$/.test(k)) continue;
  for (const line of v.body || []) {
    if (!/(?<!其)他/.test(line)) continue;
    rep(line, conv(line));
  }
}

/* 2. 其余单点修正 */
rep('何静：我带过八届高三。每一届都有人说，老师，就这一次。', '何静：我带班这些年，什么样的没见过。总有人说，老师，就这一次。');
rep('周雨桐：还有十天。', '周雨桐：还有一天。');
rep('陈小满：还有十天。', '陈小满：还有一天。');
rep('（我写了：电影院，一次。广场，一次。）', '（我写了：剧院，一次。广场，一次。）');

fs.writeFileSync(P, s, 'utf8');
console.log('replacements:', hit);
if (miss.length) console.log('MISS:', miss);
