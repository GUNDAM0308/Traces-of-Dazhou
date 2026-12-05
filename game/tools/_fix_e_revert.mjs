import fs from 'node:fs';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { patch } from './_lib.mjs';

const P = 'D:/戛云旧迹/game/index.html';

function load(html) {
  const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const q = () => ({ style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, getAttribute() { return null; }, appendChild() {}, remove() {}, addEventListener() {}, dataset: {}, children: [], querySelector() { return q(); }, querySelectorAll() { return []; } });
  const doc = { documentElement: q(), head: q(), body: q(), createElement: () => q(), querySelector: () => q(), querySelectorAll: () => [], addEventListener() {}, getElementById: () => q(), title: '', cookie: '' };
  const ctx = vm.createContext({ document: doc, window: null, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, console, Date, Math, JSON });
  ctx.window = ctx;
  vm.runInContext(code, ctx, { filename: 'index.inline.js' });
  return ctx.__JIayun;
}

const oldHtml = fs.readFileSync('D:/戛云旧迹/.tmp_reading/old_index.html', 'utf8');
const Old = load(oldHtml);
const Now = load(fs.readFileSync(P, 'utf8'));

// 1) STORY 里的 E 节点整段恢复成「他」
const textMap = {};
for (const [id, n] of Object.entries(Old.STORY)) {
  if (!/_E\d$/.test(id)) continue;
  const oldT = n.text || [];
  const nowT = (Now.STORY[id] && Now.STORY[id].text) || [];
  if (JSON.stringify(oldT) !== JSON.stringify(nowT)) textMap[id] = oldT;
}
const ids = Object.keys(textMap);
if (ids.length) patch(textMap);

// 2) ENDING_TEXT 的 E 结局逐行恢复
let s = fs.readFileSync(P, 'utf8');
let hit = 0; const miss = [];
for (const [k, v] of Object.entries(Old.ENDING_TEXT)) {
  if (!/_E$/.test(k)) continue;
  const oldB = v.body || [];
  const nowB = (Now.ENDING_TEXT[k] && Now.ENDING_TEXT[k].body) || [];
  for (let i = 0; i < oldB.length; i++) {
    if (oldB[i] === nowB[i]) continue;
    if (!s.includes(nowB[i])) { miss.push(k + '#' + i); continue; }
    s = s.replace(nowB[i], oldB[i]);
    hit++;
  }
}
fs.writeFileSync(P, s, 'utf8');
console.log('restored nodes:', ids.join(','));
console.log('ending lines restored:', hit);
if (miss.length) console.log('MISS:', miss);
