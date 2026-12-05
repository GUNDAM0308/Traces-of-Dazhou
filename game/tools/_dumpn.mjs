import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('D:/戛云旧迹/game/index.html', 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const q = () => ({ style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, getAttribute() { return null; }, appendChild() {}, remove() {}, addEventListener() {}, dataset: {}, children: [], querySelector() { return q(); }, querySelectorAll() { return []; } });
const doc = { documentElement: q(), head: q(), body: q(), createElement: () => q(), querySelector: () => q(), querySelectorAll: () => [], addEventListener() {}, getElementById: () => q(), title: '', cookie: '' };
const ctx = vm.createContext({ document: doc, window: null, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, cancelAnimationFrame() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, console, Date, Math, JSON });
ctx.window = ctx;
vm.runInContext(code, ctx, { filename: 'index.inline.js' });
const J = ctx.__JIayun;
const ids = (process.argv[2] || '').split(',').filter(Boolean);
const filter = process.argv[3] ? new RegExp(process.argv[3]) : null;
if (filter && (process.argv[2] === 'ALL' || !process.argv[2])) {
  for (const [id, n] of Object.entries(J.STORY)) {
    (n.text || []).forEach((t, i) => { if (filter.test(t)) console.log(id, i, t); });
  }
  process.exit(0);
}
for (const id of ids) {
  if (id.startsWith('E:')) {
    const k = id.slice(2);
    console.log('==== ENDING_TEXT.' + k + ' ====');
    console.log((J.ENDING_TEXT[k].body || []).map((l, i) => `  ${i} ${l}`).join('\n'));
  } else {
    console.log('==== STORY.' + id + ' (' + (J.STORY[id].text || []).length + ' lines) ====');
    console.log((J.STORY[id].text || []).map((l, i) => `  ${i} ${l}`).join('\n'));
  }
}
