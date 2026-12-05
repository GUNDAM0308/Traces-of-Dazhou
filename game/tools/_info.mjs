// 紧凑打印某前缀节点的结构：scene/at/next/fx/set、每个选项的 to/fx/set/ch/reply、正文行数与字数
import fs from "node:fs";
import vm from "node:vm";
const p = "D:/戛云旧迹/game/index.html";
const html = fs.readFileSync(p, "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const q = () => ({ innerHTML: "", style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, appendChild() {}, removeChild() {}, setAttribute() {}, removeAttribute() {}, querySelector: () => null, querySelectorAll: () => [] });
const ctx = {
  console,
  window: {},
  document: { getElementById: () => null, querySelector: q, querySelectorAll: () => [], addEventListener: () => {}, createElement: q, body: q(), documentElement: q() },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  setTimeout: () => 0,
  clearTimeout: () => {},
  matchMedia: () => ({ matches: false, addEventListener() {} })
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(script, ctx);
const J = ctx.__JIayun;
const pre = process.argv[2] || "c7_B";
for (const id of Object.keys(J.NODES).filter((k) => k.startsWith(pre)).sort()) {
  const n = J.NODES[id];
  const s = J.STORY[id] || { text: [], ch: {} };
  const chars = s.text.join("").length;
  console.log(`\n== ${id} | scene=${n.scene} | at=${JSON.stringify(n.at || [])} | next=${n.next || "-"} | fx=${JSON.stringify(n.fx || {})} | set=${JSON.stringify(n.set || {})} | 正文=${s.text.length}行/${chars}字`);
  for (const c of n.choices || []) {
    console.log(`   - ${c.id} -> ${c.to} fx=${JSON.stringify(c.fx || {})} set=${JSON.stringify(c.set || {})} ch=${s.ch[c.id] ? JSON.stringify(s.ch[c.id]) : "缺失"} reply=${c.reply ? c.reply.length + "条" : "无"}`);
  }
}
