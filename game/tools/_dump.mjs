import fs from "node:fs";
import vm from "node:vm";
const ch = process.argv[2] || "c5";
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
const ids = Object.keys(J.NODES).filter((id) => id.startsWith(ch + "_"));
let total = 0;
for (const id of ids) {
  const n = J.NODES[id];
  const t = J.STORY[id];
  const chars = t ? t.text.join("").length : 0;
  total += chars;
  console.log(`\n== ${id}  ch=${n.ch || n.chapter} scene=${n.scene} at=${JSON.stringify(n.at)} next=${n.next || "-"} nextWhen=${n.nextWhen ? JSON.stringify(n.nextWhen) : "-"} set=${n.set ? JSON.stringify(n.set) : "-"} fx=${n.fx ? JSON.stringify(n.fx) : "-"}`);
  console.log("choices:", JSON.stringify(n.choices || []));
  console.log(`STORY ${chars}字 / ${t ? t.text.length : 0}行, ch=${JSON.stringify(t ? t.ch : null)}`);
  if (t) t.text.forEach((s, i) => console.log(`  ${String(i + 1).padStart(2)}| ${s}`));
}
console.log(`\n### ${ch} 合计 ${total} 字 / ${ids.length} 节点`);
