import fs from "node:fs";
import vm from "node:vm";

const p = "D:/戛云旧迹/game/index.html";
const src = fs.readFileSync(p, "utf8");
const script = src.slice(src.indexOf("<script>") + 8, src.lastIndexOf("</script>"));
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

const prefix = process.argv[2];
const out = process.argv[3];
const ids = Object.keys(J.STORY).filter((id) => id.startsWith(prefix));
const lines = [];
for (const id of ids) {
  for (const t of J.STORY[id].text) lines.push(t.replace(/\{[a-z]+\}/g, "").trim());
}
fs.writeFileSync(out, lines.join("\n") + "\n", "utf8");
console.log(ids.join(" "), lines.length, "lines");
