import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('index.html', 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
function el() {
  return {
    dataset: {}, style: { cssText: '', setProperty() {} },
    classList: { add() {}, remove() {}, contains() { return false; } },
    children: [], attributes: {},
    set innerHTML(v) { this._html = String(v); }, get innerHTML() { return this._html || ''; },
    set textContent(v) { this._text = String(v); }, get textContent() { return this._text || ''; },
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; }, removeChild() {},
    addEventListener() {}, removeEventListener() {}, select() {}, focus() {}, click() {},
    querySelector() { return null; }, querySelectorAll() { return []; },
  };
}
const store = new Map();
const ctx = {
  window: {}, console, setTimeout, clearTimeout, Math, JSON, Date, parseInt, parseFloat, isNaN,
  Number, String, Object, Array, Error, RegExp, Promise, structuredClone, navigator: {},
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
  document: { documentElement: el(), body: el(), activeElement: null, querySelector() { return el(); }, querySelectorAll() { return []; }, addEventListener() {}, createElement() { return el(); }, execCommand() { return true; } },
  matchMedia: () => ({ matches: false, addEventListener() {} }), confirm: () => true,
};
ctx.globalThis = ctx; ctx.self = ctx.window;
vm.createContext(ctx);
vm.runInContext(script, ctx, { filename: 'index.inline.js' });
const J = ctx.window.__JIayun;
const STORY = J.STORY, NODES = J.NODES;
let total = 0, lines = 0;
const per = [];
for (const [id, st] of Object.entries(STORY)) {
  const t = (st.text || []).join('');
  total += t.length; lines += (st.text || []).length;
  per.push({ id, ch: NODES[id]?.chapter ?? NODES[id]?.ch, chars: t.length, lines: (st.text || []).length, keys: Object.keys(st) });
}
console.log('nodes with story', per.length, 'total chars', total, 'lines', lines);
const byCh = {};
for (const p of per) { const c = p.ch; byCh[c] = byCh[c] || { chars: 0, lines: 0, nodes: [] }; byCh[c].chars += p.chars; byCh[c].lines += p.lines; byCh[c].nodes.push(p.id + '(' + p.chars + '/' + p.lines + ')'); }
for (const c of Object.keys(byCh).sort((a, b) => a - b)) console.log('ch' + c, byCh[c].chars + '字', byCh[c].lines + '行', byCh[c].nodes.join(' '));
console.log('--- routes ---');
console.log(JSON.stringify(J.ROUTES || null));
console.log('--- achievements total', JSON.stringify(J.DATA.achievements.total));
